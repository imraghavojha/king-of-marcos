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
import { closing, friends, invitation } from './friends.ts';
import { typed } from './refusals.ts';
import { VERSION } from '../../shared/version.ts';
import { ACROSS, codeField } from './code.ts';
import { dates, drawn, el, go, leaving, light, opened, pages, pick } from './dom.ts';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function who(): HTMLElement {
  const row = el('div', 'row');
  const draw = () => redraw(row, CHARACTERS.map((c) => pick(cap(c), () => { keep({ character: c }); draw(); }, save.character === c)));
  draw();
  return row;
}

/** Quiet, in the lower corner. */
const version = () => el('small', 'version', VERSION);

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
  return el('div', 'menu', running ? null : el('div', 'field', 'Graphics', tier), whole(), slide('Volume', 'volume', 0, 1, 0.01), slide('Music', 'music', 0, 1, 0.01), slide('Effects', 'effects', 0, 1, 0.01), slide('Voices', 'voices', 0, 1, 0.01), tick('Softer loud sounds', 'night'), tick('Mono sound', 'mono'), slide('Look', 'sensitivity', 0.2, 3, 0.05),
    slide('Aim', 'aimSensitivity', 0.2, 1.5, 0.05), slide('Field of view', 'fov', 45, 75, 1), slide('Camera shake', 'shake', 0, 1, 0.05), tick('Motion blur', 'motionBlur'), tick('Invert look', 'invertY'), pick('Back', back));
}

/**
 * Up, down and Tab go from line to line, left and right along a line, Escape goes back. A line of choices is a radio group as the W3C describes it
 * (https://www.w3.org/WAI/ARIA/apg/patterns/radio/): it is entered at what is chosen, and moving along it chooses.
 */
window.addEventListener('keydown', (e) => {
  const open = opened();
  if (!open || e.metaKey || e.ctrlKey || e.altKey) return;
  const now = document.activeElement as HTMLElement, items = [...open.querySelectorAll<HTMLElement>('button:not([disabled]), input')].filter(drawn), at = items.indexOf(now);
  const typing = now instanceof HTMLInputElement && now.type === 'text', row = now?.closest?.('.row') ?? null;
  const text = open.querySelector<HTMLElement>('.credits');
  const tab = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : 0, letters = now?.matches?.('.letter') ? items.filter((i) => i.matches('.letter')) : null, letter = letters?.indexOf(now) ?? 0;
  const way = tab || (e.key === 'ArrowDown' || (!typing && e.code === 'KeyS') ? 1 : e.key === 'ArrowUp' || (!typing && e.code === 'KeyW') ? -1 : 0);
  const side = typing || (now instanceof HTMLInputElement && now.type === 'range' && e.key.startsWith('Arrow')) ? 0 : e.key === 'ArrowRight' || e.code === 'KeyD' ? 1 : e.key === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 0;
  if (e.key === 'Escape') (open.querySelector<HTMLElement>('[data-back]') ?? items.findLast((i) => i.textContent === 'Back' || i.textContent === 'Resume'))?.click();
  // A text to read has one line below it, and that one keeps the light. Up and down move the text.
  else if (text && !tab && (way || /^(Page|Home|End)/.test(e.key))) text.scrollBy({ top: e.key === 'Home' ? -1e6 : e.key === 'End' ? 1e6 : e.key === 'PageDown' ? text.clientHeight * 0.9 : e.key === 'PageUp' ? -text.clientHeight * 0.9 : way * 110, behavior: e.repeat ? 'auto' : 'smooth' });
  // The hand that walks with W and S takes with the key it takes things with in the game.
  else if (e.code === 'KeyE' && !typing && !e.repeat && now?.matches?.('.pick') && open.contains(now)) now.click();
  else if (letters && !tab && way && letters[letter + way * ACROSS]) letters[letter + way * ACROSS].focus();
  else if (letters && side) { const line = letter - (letter % ACROSS); letters[line + ((letter - line + side + ACROSS) % ACROSS)]?.focus(); }
  else if (way && !tab && now?.parentElement?.matches('.dates') && items[at + way]?.parentElement === now.parentElement) { const to = items[at + way]; to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest' }); to.click(); }
  else if (way) {
    // A line counts as one stop, and so do the letters for the pad: from below he comes to the last line of them.
    const stop = letters?.[0] ?? now, all = items.filter((i) => i.matches('.letter')), stops = items.filter((i) => { const r = i.closest('.row, .dates'); return (!i.matches('.letter') || i === all[0]) && (!r || i === (r.querySelector('.pick.on') ?? r.querySelector('.pick'))); });
    const here = stops.findIndex((i) => i === stop || (row && i.closest('.row') === row));
    let to = stops[here < 0 ? (way > 0 ? 0 : stops.length - 1) : (here + way + stops.length) % stops.length];
    if (to?.matches('.letter') && way < 0) to = all[all.length - ACROSS];
    to?.focus(); to?.scrollIntoView({ block: 'nearest' });
  } else if (side && row && at >= 0) {
    const line = [...row.querySelectorAll<HTMLElement>('.pick:not([disabled])')], to = line[line.indexOf(now) + side];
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
  // Over the dates it only passes: there the light is on the chosen one, and the mouse chooses by a click.
  if (to?.matches('.dates > :not(.on)')) return;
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
  const turn = pages(screen), show = (page: string, ...nodes: (Node | null)[]) => turn(page, el('div', 'menu', ...nodes));
  const desktop = (globalThis as { desktop?: { quit(): void } }).desktop;
  const preferences = () => turn('settings', settingsPanel(() => home())), thanks = () => turn('credits', credits(() => home())), controls = () => turn('controls', controlsPanel(() => home()));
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
      show('home', title, onward(), pick('Play alone', () => void play()), pick('Play with friends', () => friends(screen, home)),
        pick('Settings', preferences), pick('Controls', controls), pick('Credits', thanks), pick('Quit', () => desktop.quit()), version());
      return;
    }
    show('home', title, onward(), pick('Play', () => void play()), pick('Explore', explore), pick('Join', () => join()), pick('Settings', preferences), pick('Controls', controls), pick('Credits', thanks),
      /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? pick('Lab', () => { location.search = '?lab'; }) : null, version());
  };
  const play = async (day?: string) => {
    const slot = await continuation().catch(() => undefined);
    let chosen = day ?? slot?.mission ?? standsAt();
    const resume = slot ? pick('Continue', () => goOn(slot)) : null, name = desktop ? 'Start mission' : 'Start solo';
    const begin = () => go({ mission: chosen }), start = pick(name, () => {
      if (!slot) return begin();
      show('lose', el('p', '', `You lose your checkpoint in ${TITLES[slot.mission].place}.`), pick('Back', () => void play(chosen)), pick(name, begin));
    });
    const goes = () => { if (resume) resume.hidden = chosen !== slot?.mission; }; goes();
    const list = dates(CAMPAIGN.filter(isOpen).map((id) => ({ id, words: [TITLES[id].date, TITLES[id].place] })), chosen, (id) => { chosen = id; goes(); }, () => (resume && !resume.hidden ? resume : start));
    show('play', list, resume, who(), howHard(), start,
      save.done.length ? pick('New campaign', anew) : null, desktop ? pick('Explore', explore) : pick('With friends', () => go({ host: chosen })), pick('Back', home));
  };
  const anew = () => show('anew', el('p', '', 'You begin again on December 29. What you decided before is forgotten. The missions you have finished stay open.'),
    pick('Back', () => void play()), pick('Begin again', () => { beginAgain(); void forgetSlot().catch(() => {}).then(() => go({ mission: CAMPAIGN[0] })); }));
  /** Any part of town, any hour, any weather, and no goal. */
  const HOURS = [['Dawn', 7], ['Noon', 12.5], ['Evening', 17.4], ['Night', 21.5]] as const, SKIES = [['Clear', 'clear'], ['Mist', 'mist'], ['Fog', 'fog'], ['Rain', 'rain'], ['Storm', 'storm'], ['Snow', 'lightSnow']] as const;
  const explore = () => {
    const at = { area: PLACES[0].id, hour: 12.5 as number, weather: 'clear' as (typeof SKIES)[number][1] };
    const hours = el('div', 'row'), skies = el('div', 'row');
    const draw = () => {
      redraw(hours, HOURS.map(([name, hour]) => pick(name, () => { at.hour = hour; draw(); }, hour === at.hour)));
      redraw(skies, SKIES.map(([name, weather]) => pick(name, () => { at.weather = weather; draw(); }, weather === at.weather)));
    };
    draw();
    const start = pick('Start solo', () => go({ mission: exploreId(at) })), list = dates(PLACES.map((p) => ({ id: p.id, words: [p.name, p.about] })), at.area, (id) => { at.area = id as typeof at.area; }, () => start);
    show('explore', list, hours, skies, who(), start, desktop ? null : pick('With friends', () => go({ host: exploreId(at) })), pick('Back', desktop ? () => void play() : home));
  };
  const join = (was?: string | null) => {
    const code = codeField((text) => {
      const invite = parseInvite(text);
      if (!invite) return 'That code does not look right.';
      go(invite.url ? { join: invite.code, server: invite.url } : { join: invite.code });
    });
    if (was) code.input.value = was;
    show('join', code.node, who(), code.join, pick('Back', home));
  };
  ui.append(screen);
  const was = typed();
  if (!was) home(); else if (desktop) friends(screen, home, was); else join(was);
  // The save lies in a store that answers a moment later. Whoever has gone on to another page meanwhile is left in peace.
  const first = was ? null : screen.firstChild;
  void continuation().then((slot) => { kept = slot; if (!slot || screen.firstChild !== first) return; const moved = document.activeElement?.textContent !== screen.querySelector('.pick')?.textContent, at = document.activeElement?.textContent ?? ''; home(); light(screen, moved ? at : undefined); }, () => {});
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

export function pauseScreen(ui: HTMLElement, options: { resume(): void; code(): string | null; leave(): void; /** With friends: what ends when he leaves. */ ends?(): 'alone' | 'others' | null; /** Alone only: with friends it would take everybody back. */ again?(): void }) {
  const screen = el('div', 'screen shade');
  screen.hidden = true;
  const turn = pages(screen);
  const draw = () => {
    const code = options.code();
    const copy = code ? invitation(code, false) : null, ends = options.ends?.();
    const ask = () => {
      const no = pick('Cancel', draw); no.dataset.back = '';
      turn('again', el('div', 'menu', el('p', '', 'Go back to the last checkpoint?'), no, pick('Restart checkpoint', options.again!)));
    };
    turn('pause', el('div', 'menu', pick('Resume', options.resume), copy, options.again ? pick('Last checkpoint', ask) : null, pick('Settings', () => turn('settings', settingsPanel(draw, true))),
      pick('Controls', () => turn('controls', controlsPanel(draw))), pick(ends ? 'Close game' : 'Leave', ends === 'others' ? () => turn('close', closing(draw, options.leave)) : options.leave), version()));
  };
  ui.append(screen);
  return { show(on: boolean) { screen.hidden = !on; ui.classList.toggle('paused', on); if (on) { draw(); light(screen, 'Resume'); } }, get open() { return !screen.hidden; } };
}

export function endScreen(ui: HTMLElement, next: string | undefined, proceed: () => void, leave: () => void, ends: () => 'alone' | 'others' | null = () => null) {
  const title = next ? TITLES[next] : undefined;
  const onward = title ? pick(`${title.date}, ${title.place}`, () => {
    // With friends the host's computer builds the mission first. Until then the button has been pressed, and pressing it again does nothing. It keeps the light, or the next press would leave.
    if (onward!.ariaDisabled) return;
    const name = onward!.textContent;
    onward!.ariaDisabled = 'true';
    const long = setTimeout(() => { onward!.textContent = 'Starting…'; }, 700);
    setTimeout(() => { clearTimeout(long); onward!.textContent = name; onward!.ariaDisabled = null; }, 8000);
    proceed();
  }) : null;
  const waiting = el('div', '', 'Waiting for the host to start the next mission…');
  const out = pick(ends() ? 'Close game' : 'Leave', () => {
    if (ends() !== 'others') return leave();
    screen.replaceChildren(closing(() => { screen.replaceChildren(menu); light(screen, out.textContent!); }, leave)); light(screen);
  });
  const menu = next ? el('div', 'menu', out)
    : el('div', 'menu', el('h1', 'name', 'KING OF', el('br'), 'MARCOS'), pick('Credits', () => { screen.replaceChildren(credits(() => { screen.replaceChildren(menu); light(screen, 'Credits'); })); light(screen); }), out);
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
