import './style.css';
import { continuation, forgetSlot } from '../core/solo-save.ts';
import { exploreId, PLACES, readExplore } from '../../../content/missions/explore.ts';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { TITLES } from '../../../content/missions/titles.ts';
import { CHARACTERS } from '../../shared/constants.ts';
import { beginAgain, DIFFICULTIES, isOpen, keep, save, standsAt } from '../core/save.ts';
import { pickTier, saveSettings, settings, type Settings } from '../core/settings.ts';
import { parseInvite } from '../core/transport.ts';
import { controlsPanel, firstKeys } from './controls.ts';
import { credits } from './credits.ts';
import { padMenus } from './pads.ts';
import { friends, invitation } from './friends.ts';
import { el, go, leaving, pick } from './dom.ts';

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
  // Only the app has a window of its own. F11, or the green button of a Mac, does the same, so it asks how things are.
  const app = (globalThis as { desktop?: { fullscreen?(on?: boolean): Promise<boolean> } }).desktop;
  const whole = () => {
    if (!app?.fullscreen) return null;
    const box = el('input');
    box.type = 'checkbox'; box.checked = true;
    void app.fullscreen().then((on) => { box.checked = on; }, () => {});
    box.onchange = () => { void app.fullscreen!(box.checked); };
    return el('label', '', 'Full screen', box);
  };
  const tier = el('div', 'row'), tiers = ['low', 'medium', 'high'] as const;
  const draw = () => redraw(tier, tiers.map((t) => pick(cap(t), () => { saveSettings({ tier: t }); draw(); }, pickTier() === t)));
  draw();
  return el('div', 'menu', running ? null : el('div', 'field', 'Graphics', tier), whole(), slide('Volume', 'volume', 0, 1, 0.01), slide('Music', 'music', 0, 1, 0.01), slide('Effects', 'effects', 0, 1, 0.01), slide('Voices', 'voices', 0, 1, 0.01), tick('Softer loud sounds', 'night'), tick('Mono sound', 'mono'), slide('Mouse', 'sensitivity', 0.2, 3, 0.05),
    slide('Mouse, aiming', 'aimSensitivity', 0.2, 1.5, 0.05), slide('Field of view', 'fov', 45, 75, 1), slide('Camera shake', 'shake', 0, 1, 0.05), tick('Motion blur', 'motionBlur'), tick('Invert look', 'invertY'), pick('Back', back));
}

/**
 * Up and down go from line to line, left and right along a line, Escape goes back. A line of choices is a radio group as the W3C describes it
 * (https://www.w3.org/WAI/ARIA/apg/patterns/radio/): it is entered at what is chosen, and moving along it chooses.
 */
window.addEventListener('keydown', (e) => {
  const open = [...document.querySelectorAll<HTMLElement>('#ui .screen:not([hidden]):not(.off)')].at(-1);
  if (!open || e.metaKey || e.ctrlKey || e.altKey) return;
  const now = document.activeElement as HTMLElement, items = [...open.querySelectorAll<HTMLElement>('button:not([hidden]):not([disabled]), input')], at = items.indexOf(now);
  const typing = now instanceof HTMLInputElement && now.type === 'text', row = now?.closest?.('.row') ?? null;
  const way = e.key === 'ArrowDown' || (!typing && e.code === 'KeyS') ? 1 : e.key === 'ArrowUp' || (!typing && e.code === 'KeyW') ? -1 : 0;
  const side = typing || (now instanceof HTMLInputElement && now.type === 'range' && e.key.startsWith('Arrow')) ? 0 : e.key === 'ArrowRight' || e.code === 'KeyD' ? 1 : e.key === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 0;
  if (e.key === 'Escape') (open.querySelector<HTMLElement>('[data-back]') ?? items.findLast((i) => i.textContent === 'Back' || i.textContent === 'Resume'))?.click();
  else if (way) {
    // A line counts as one stop.
    const stops = items.filter((i) => { const r = i.closest('.row'); return !r || i === (r.querySelector('.pick.on') ?? r.querySelector('.pick')); });
    const here = stops.findIndex((i) => i === now || (row && i.closest('.row') === row));
    const to = stops[here < 0 ? (way > 0 ? 0 : stops.length - 1) : (here + way + stops.length) % stops.length];
    to?.focus(); to?.scrollIntoView({ block: 'nearest' });
  } else if (side && row && at >= 0) {
    const line = [...row.querySelectorAll<HTMLElement>('.pick')], to = line[line.indexOf(now) + side];
    // The choice draws its line anew and keeps the place, see redraw().
    if (to) { to.focus(); to.click(); }
  } else if (side && now instanceof HTMLInputElement && now.type === 'range') { if (side > 0) now.stepUp(); else now.stepDown(); now.dispatchEvent(new Event('input', { bubbles: true })); }
  else return;
  e.preventDefault();
});

/** The mouse carries the focus with it, so there is never one line lit for the hand and another one for the keys. */
window.addEventListener('mousemove', (e) => {
  if (!e.movementX && !e.movementY) return;
  const on = (e.target as Element | null)?.closest?.<HTMLElement>('#ui .screen button, #ui .screen label');
  const to = on instanceof HTMLLabelElement ? on.control : on;
  if (to && to !== document.activeElement && !(document.activeElement instanceof HTMLInputElement && (document.activeElement.type === 'text' || e.buttons))) to.focus({ preventScroll: true });
});

padMenus();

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
  const desktop = (globalThis as { desktop?: { quit(): void } }).desktop;
  const preferences = () => {
    screen.replaceChildren(settingsPanel(home));
    screen.querySelector<HTMLElement>('.pick')?.focus();
  };
  const thanks = () => { screen.replaceChildren(credits(home)); screen.querySelector<HTMLElement>('.pick')?.focus(); };
  const controls = () => { screen.replaceChildren(controlsPanel(home)); screen.querySelector<HTMLElement>('.pick')?.focus(); };
  let kept: Awaited<ReturnType<typeof continuation>> | undefined;
  const goOn = (slot: NonNullable<typeof kept>) => { keep({ character: slot.character, difficulty: slot.difficulty }); go({ mission: slot.mission, resume: '1' }); };
  /** The first line for whoever has been here before: one key, and he is where he was. */
  const onward = () => {
    if (!kept) return null;
    const title = TITLES[kept.mission], button = pick('Continue', () => goOn(kept!));
    if (title) button.append(el('small', '', `${title.date}, ${title.place}`));
    return button;
  };
  const home = () => {
    const title = el('h1', 'name', 'KING OF', el('br'), 'MARCOS');
    if (desktop) {
      show(title, onward(), pick('Play alone', play), pick('Play with friends', () => friends(screen, home)),
        pick('Settings', preferences), pick('Controls', controls), pick('Credits', thanks), pick('Quit', () => desktop.quit()));
      return;
    }
    show(title, onward(), pick('Play', play), pick('Explore', explore), pick('Join', join), pick('Settings', preferences), pick('Controls', controls), pick('Credits', thanks),
      /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? pick('Lab', () => { location.search = '?lab'; }) : null);
  };
  const play = async () => {
    const slot = await continuation().catch(() => undefined);
    let chosen = slot?.mission ?? standsAt();
    const resume = slot ? pick('Continue', () => goOn(slot)) : null;
    const list = el('div', 'days');
    const draw = () => redraw(list, CAMPAIGN.filter(isOpen).map((id) => {
      const row = pick('', () => { chosen = id; if (resume) resume.hidden = chosen !== slot?.mission; draw(); }, id === chosen);
      row.append(el('span', '', TITLES[id].date), el('span', '', TITLES[id].place));
      return row;
    }));
    draw();
    show(list, resume, who(), howHard(), pick(desktop ? 'Start mission' : 'Alone', () => go({ mission: chosen })),
      save.done.length ? pick('New campaign', anew) : null, desktop ? pick('Explore', explore) : pick('With friends', () => go({ host: chosen })), pick('Back', home));
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  };
  const anew = () => show(el('p', '', 'You begin again on December 29. What you decided before is forgotten. The missions you have finished stay open.'),
    pick('Begin again', () => { beginAgain(); void forgetSlot().catch(() => {}).then(() => go({ mission: CAMPAIGN[0] })); }), pick('Back', () => void play()));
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
    show(list, hours, skies, who(), pick('Alone', () => go({ mission: exploreId(at) })), desktop ? null : pick('With friends', () => go({ host: exploreId(at) })), pick('Back', desktop ? play : home));
  };
  const join = () => {
    const input = el('input'), bad = el('p', 'bad');
    bad.role = 'alert';
    Object.assign(input, { type: 'text', maxLength: 200, spellcheck: false, autocomplete: 'off', ariaLabel: 'Code' });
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
  // The save lies in a store that answers a moment later. Whoever has gone on to another page meanwhile is left in peace.
  const first = screen.firstChild;
  void continuation().then((slot) => { kept = slot; if (slot && screen.firstChild === first) home(); }, () => {});
  // Browsers allow sound only after a click or a key. The app allows it at once, and there the title is not silent.
  let plays = false;
  const sound = () => { if (plays) return; plays = true; void music().catch((error) => console.warn('No menu music:', error)); };
  if (desktop) sound();
  else for (const type of ['pointerdown', 'keydown']) addEventListener(type, sound, { once: true });
}

async function music() {
  const [{ playTitle }, { openAssets }] = await Promise.all([import('../audio/title.ts'), import('../core/assets.ts')]);
  const tier = pickTier();
  leaving.add(await playTitle(await openAssets(tier), tier));
}

/** Covers loading, then waits for a click, which the browser needs before it allows sound and mouse capture. */
export function titleCard(ui: HTMLElement, mission: string, comes = false) {
  const place = readExplore(mission), title = place ? { date: '', place: PLACES.find((p) => p.id === place.area)!.name } : TITLES[mission], bar = el('div', 'bar'), text = el('div', '', title?.date ?? '', el('b', '', title?.place ?? '')), card = el('div', comes ? 'screen card comes' : 'screen card', text, bar);
  let line: HTMLElement | undefined;
  ui.append(card);
  return {
    progress(part: number) { bar.style.width = `${part * 100}%`; },
    /** `again`: the same address may work in a moment, and with no connection it opens the game that is already here. */
    fail(message: string, again = false, hints: string[] = []) {
      bar.remove();
      const retry = again ? pick('Try again', () => { location.reload(); }) : null, back = pick('Back', () => { location.search = ''; }), said = el('b', '', message);
      said.role = 'alert';
      text.replaceChildren(said, ...hints.map((hint) => el('div', 'hint', hint)), ...(retry ? [retry] : []), back);
      (retry ?? back).focus();
    },
    /** The first mission of somebody who has never played. */
    teach() {
      const table = el('div', 'hint controls');
      for (const [does, key] of firstKeys(!!navigator.getGamepads?.().some((p) => p?.mapping === 'standard'))) table.append(el('span', '', key), el('span', '', does));
      text.append(table);
    },
    /** One line under the name: whom everybody is waiting for. */
    say(message: string) {
      if (!line) { if (!message) return; text.append(line = el('div', 'hint')); line.role = 'status'; }
      if (line.textContent !== message) line.textContent = message;
    },
    /** Until he has pressed Start. The card stays. */
    async start() {
      bar.style.width = '100%';
      bar.style.opacity = '0';
      const start = pick('Start', () => {});
      text.append(start);
      start.focus();
      await new Promise<void>((r) => { start.onclick = () => r(); });
      start.remove();
    },
    open() {
      bar.style.opacity = '0';
      card.classList.add('off');
      setTimeout(() => card.remove(), 1000);
    },
  };
}

export function pauseScreen(ui: HTMLElement, options: { resume(): void; code(): string | null; leave(): void; /** Alone only: with friends it would take everybody back. */ again?(): void }) {
  const screen = el('div', 'screen shade');
  screen.hidden = true;
  // Out of a page of its own the first choice has the focus again, or the keys and the pad would point at nothing.
  const back = () => { draw(); screen.querySelector<HTMLElement>('.pick')?.focus(); };
  const draw = () => {
    const code = options.code();
    const copy = code ? invitation(code) : null;
    screen.replaceChildren(el('div', 'menu', pick('Resume', options.resume), copy, options.again ? pick('Last checkpoint', () => { screen.replaceChildren(el('div', 'menu', el('p', '', 'Go back to the last checkpoint?'), pick('Go back', options.again!), pick('Cancel', back))); const [yes, no] = screen.querySelectorAll<HTMLElement>('.pick'); no.dataset.back = ''; yes.focus(); }) : null, pick('Settings', () => { screen.replaceChildren(settingsPanel(back, true)); screen.querySelector<HTMLElement>('input')?.focus(); }), pick('Controls', () => { screen.replaceChildren(controlsPanel(back)); screen.querySelector<HTMLElement>('.pick')?.focus(); }), pick('Leave', options.leave)));
  };
  ui.append(screen);
  return { show(on: boolean) { if (on) draw(); screen.hidden = !on; ui.classList.toggle('paused', on); if (on) screen.querySelector<HTMLElement>('.pick')?.focus(); }, get open() { return !screen.hidden; } };
}

export function endScreen(ui: HTMLElement, next: string | undefined, proceed: () => void, leave: () => void) {
  const title = next ? TITLES[next] : undefined;
  const onward = title ? pick(`${title.date}, ${title.place}`, () => {
    // With friends the host's computer builds the mission first. Until then the button has been pressed, and does not ask to be pressed again.
    onward!.disabled = true;
    setTimeout(() => { onward!.disabled = false; }, 8000);
    proceed();
  }) : null;
  const waiting = el('div', '', 'Waiting for the host to start the next mission…');
  const menu = next ? el('div', 'menu', pick('Leave', leave))
    : el('div', 'menu', el('h1', 'name', 'KING OF', el('br'), 'MARCOS'), pick('Credits', () => { screen.replaceChildren(credits(() => { screen.replaceChildren(menu); menu.querySelector<HTMLElement>('.pick')?.focus(); })); screen.querySelector<HTMLElement>('.pick')?.focus(); }), pick('Leave', leave));
  const screen = el('div', 'screen shade comes', menu);
  ui.append(screen);
  menu.querySelector<HTMLElement>('.pick')?.focus({ preventScroll: true });
  return Object.assign((leads: boolean, hostAway = false) => {
    if (!onward) return;
    waiting.textContent = hostAway ? 'The host has lost the connection. The game waits two minutes.' : 'Waiting for the host to start the next mission…';
    const current = leads ? onward : waiting;
    if (menu.firstChild === current) return;
    (leads ? waiting : onward).remove();
    menu.prepend(current);
    if (leads) onward.focus({ preventScroll: true });
  }, { remove: () => screen.remove() });
}
