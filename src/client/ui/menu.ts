import './style.css';
import { exploreId, PLACES, readExplore } from '../../../content/missions/explore.ts';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { TITLES } from '../../../content/missions/titles.ts';
import { CHARACTERS } from '../../shared/constants.ts';
import { DIFFICULTIES, isOpen, keep, save } from '../core/save.ts';
import { pickTier, saveSettings, settings, type Settings } from '../core/settings.ts';
import { parseInvite } from '../core/transport.ts';
import { el, pick } from './dom.ts';

const go = (query: Record<string, string>) => { location.search = new URLSearchParams(query).toString(); };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function who(): HTMLElement {
  const row = el('div', 'row');
  const draw = () => redraw(row, CHARACTERS.map((c) => pick(cap(c), () => { keep({ character: c }); draw(); }, save.character === c)));
  draw();
  return row;
}

function howHard(): HTMLElement {
  const row = el('div', 'row');
  const draw = () => redraw(row, DIFFICULTIES.map((d) => pick(cap(d), () => { keep({ difficulty: d }); draw(); }, save.difficulty === d)));
  draw();
  return row;
}

/** Graphics are chosen before a mission, because the game loads for one quality. */
export function settingsPanel(back: () => void, running = false): HTMLElement {
  const slide = (text: string, key: keyof Settings, min: number, max: number, step: number) => {
    const input = el('input');
    Object.assign(input, { type: 'range', min, max, step, value: String(settings[key]) });
    const shown = el('output'), show = () => { shown.textContent = max <= 1 ? `${Math.round(Number(input.value) * 100)}` : String(Number(input.value)); };
    input.oninput = () => { saveSettings({ [key]: Number(input.value) }); show(); };
    show();
    return el('label', '', text, input, shown);
  };
  const tick = (text: string, key: 'invertY' | 'night' | 'mono' | 'motionBlur') => {
    const box = el('input');
    box.type = 'checkbox';
    box.checked = settings[key];
    box.onchange = () => saveSettings({ [key]: box.checked });
    return el('label', '', text, box);
  };
  const tier = el('div', 'row'), tiers = ['low', 'medium', 'high'] as const;
  const draw = () => redraw(tier, tiers.map((t) => pick(cap(t), () => { saveSettings({ tier: t }); draw(); }, pickTier() === t)));
  draw();
  return el('div', 'menu', running ? null : el('div', 'field', 'Graphics', tier), slide('Volume', 'volume', 0, 1, 0.01), slide('Music', 'music', 0, 1, 0.01), slide('Effects', 'effects', 0, 1, 0.01), slide('Voices', 'voices', 0, 1, 0.01), tick('Quiet nights', 'night'), tick('Mono', 'mono'), slide('Mouse', 'sensitivity', 0.2, 3, 0.05),
    slide('Mouse, aiming', 'aimSensitivity', 0.2, 1.5, 0.05), slide('Field of view', 'fov', 45, 75, 1), slide('Camera shake', 'shake', 0, 1, 0.05), tick('Motion blur', 'motionBlur'), tick('Invert look', 'invertY'), pick('Back', back));
}

/** Arrow keys move, Escape goes back. Works for every menu because each has its choices in reading order. */
window.addEventListener('keydown', (e) => {
  const open = [...document.querySelectorAll<HTMLElement>('#ui .screen:not([hidden]):not(.off)')].at(-1);
  if (!open) return;
  const items = [...open.querySelectorAll<HTMLElement>('button, input')], at = items.indexOf(document.activeElement as HTMLElement);
  if (e.key === 'Escape') items.findLast((i) => i.textContent === 'Back' || i.textContent === 'Resume')?.click();
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') items[at < 0 ? (e.key === 'ArrowDown' ? 0 : items.length - 1) : (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  else return;
  e.preventDefault();
});

/** Redraws a group of choices without losing the player's place in it. */
function redraw(group: HTMLElement, choices: HTMLElement[]) {
  const at = [...group.children].indexOf(document.activeElement as Element);
  group.replaceChildren(...choices);
  if (at >= 0) choices[at]?.focus();
}

/** The army on the interstate, from the end of the first day. Missing until it has been recorded, and then the menu is plain. */
const PICTURE = import.meta.glob<string>('/assets/built/menu/title.{mp4,jpg}', { query: '?url', import: 'default', eager: true });

function backdrop(): HTMLElement | null {
  const film = PICTURE['/assets/built/menu/title.mp4'], still = PICTURE['/assets/built/menu/title.jpg'];
  if (!film && !still) return null;
  if (!film || pickTier() === 'low' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const image = el('img', 'backdrop');
    Object.assign(image, { src: still ?? '', alt: '' });
    return image;
  }
  const video = el('video', 'backdrop');
  Object.assign(video, { src: film, poster: still ?? '', muted: true, loop: true, autoplay: true, playsInline: true });
  return video;
}

export function showMenu(ui: HTMLElement) {
  const behind = backdrop();
  if (behind) ui.append(behind);
  const screen = el('div', 'screen shade');
  const show = (...nodes: (Node | null)[]) => { screen.replaceChildren(el('div', 'menu', ...nodes)); screen.querySelector<HTMLElement>('input[type=text], .pick')?.focus({ preventScroll: true }); };
  const home = () => show(el('h1', 'name', 'KING OF', el('br'), 'MARCOS'), pick('Play', play), pick('Explore', explore), pick('Join', join), pick('Settings', () => { screen.replaceChildren(settingsPanel(home)); screen.querySelector<HTMLElement>('.pick')?.focus(); }), /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? pick('Lab', () => { location.search = '?lab'; }) : null);
  const play = () => {
    let chosen = CAMPAIGN.findLast(isOpen) ?? CAMPAIGN[0];
    const list = el('div', 'days');
    const draw = () => redraw(list, CAMPAIGN.filter(isOpen).map((id) => {
      const row = pick('', () => { chosen = id; draw(); }, id === chosen);
      row.append(el('span', '', TITLES[id].date), el('span', '', TITLES[id].place));
      return row;
    }));
    draw();
    show(list, who(), howHard(), pick('Alone', () => go({ mission: chosen })), pick('With friends', () => go({ host: chosen })), pick('Back', home));
  };
  /** Any part of town, any hour, any weather, and no goal. */
  const HOURS = [['Dawn', 7], ['Noon', 12.5], ['Evening', 17.4], ['Night', 21.5]] as const, SKIES = [['Clear', 'clear'], ['Mist', 'mist'], ['Fog', 'fog'], ['Rain', 'rain'], ['Storm', 'storm'], ['Snow', 'lightSnow']] as const;
  const explore = () => {
    const at = { area: PLACES[0].id, hour: 12.5 as number, weather: 'clear' as (typeof SKIES)[number][1] };
    const list = el('div', 'days'), hours = el('div', 'row'), skies = el('div', 'row');
    const draw = () => {
      redraw(list, PLACES.map((p) => { const row = pick('', () => { at.area = p.id; draw(); }, p.id === at.area); row.append(el('span', '', p.name), el('span', '', p.about)); return row; }));
      redraw(hours, HOURS.map(([name, hour]) => pick(name, () => { at.hour = hour; draw(); }, hour === at.hour)));
      redraw(skies, SKIES.map(([name, weather]) => pick(name, () => { at.weather = weather; draw(); }, weather === at.weather)));
    };
    draw();
    show(list, hours, skies, who(), pick('Alone', () => go({ mission: exploreId(at) })), pick('With friends', () => go({ host: exploreId(at) })), pick('Back', home));
  };
  const join = () => {
    const input = el('input'), bad = el('p', 'bad');
    bad.role = 'alert';
    Object.assign(input, { type: 'text', maxLength: 200, spellcheck: false, autocomplete: 'off', ariaLabel: 'Room code' });
    const enter = () => {
      const invite = parseInvite(input.value);
      if (!invite) { bad.textContent = 'That code does not look right.'; return; }
      go(invite.url ? { join: invite.code, server: invite.url } : { join: invite.code });
    };
    input.onkeydown = (e) => { if (e.key === 'Enter') enter(); };
    show(input, bad, who(), pick('Join', enter), pick('Back', home));
  };
  ui.append(screen);
  home();
  // Browsers allow sound only after a click.
  addEventListener('pointerdown', () => { void music().catch((error) => console.warn('No menu music:', error)); }, { once: true });
}

async function music() {
  const [{ playTitle }, { openAssets }] = await Promise.all([import('../audio/title.ts'), import('../core/assets.ts')]);
  const tier = pickTier();
  await playTitle(await openAssets(tier), tier);
}

/** Covers loading, then waits for a click, which the browser needs before it allows sound and mouse capture. */
export function titleCard(ui: HTMLElement, mission: string) {
  const place = readExplore(mission), title = place ? { date: '', place: PLACES.find((p) => p.id === place.area)!.name } : TITLES[mission], bar = el('div', 'bar'), text = el('div', '', title?.date ?? '', el('b', '', title?.place ?? '')), card = el('div', 'screen card', text, bar);
  ui.append(card);
  return {
    progress(part: number) { bar.style.width = `${part * 100}%`; },
    /** `again`: the same address may work in a moment, and with no connection it opens the game that is already here. */
    fail(message: string, again = false) { bar.remove(); const back = again ? pick('Try again', () => { location.reload(); }) : pick('Back', () => { location.search = ''; }), said = el('b', '', message); said.role = 'alert'; text.replaceChildren(said, back); back.focus(); },
    async open(wait: boolean) {
      bar.style.width = '100%';
      if (wait) { bar.style.opacity = '0'; await new Promise<void>((r) => { const start = pick('Start', r); text.append(start); start.focus(); }); }
      card.classList.add('off');
      setTimeout(() => card.remove(), 1000);
    },
  };
}

export function pauseScreen(ui: HTMLElement, options: { resume(): void; code(): string | null }) {
  const screen = el('div', 'screen shade');
  screen.hidden = true;
  const draw = () => {
    const code = options.code();
    const link = code ? `${location.origin}/?join=${code}` : '';
    const copy: HTMLButtonElement | null = code ? pick(code, () => { if (!navigator.clipboard) { copy!.textContent = link; return; } void navigator.clipboard.writeText(link).then(() => { copy!.textContent = 'Link copied'; setTimeout(() => { copy!.textContent = code; }, 1500); }, () => {}); }) : null;
    screen.replaceChildren(el('div', 'menu', pick('Resume', options.resume), copy, pick('Settings', () => { screen.replaceChildren(settingsPanel(draw, true)); screen.querySelector<HTMLElement>('input')?.focus(); }), pick('Leave', () => { location.search = ''; })));
  };
  ui.append(screen);
  return { show(on: boolean) { if (on) draw(); screen.hidden = !on; if (on) screen.querySelector<HTMLElement>('.pick')?.focus(); }, get open() { return !screen.hidden; } };
}

export function endScreen(ui: HTMLElement, next: string | undefined, proceed: (() => void) | null) {
  const title = next ? TITLES[next] : undefined;
  ui.append(el('div', 'screen shade', el('div', 'menu', next && proceed ? pick(`${title!.date}, ${title!.place}`, proceed) : null, pick('Leave', () => { location.search = ''; }))));
}
