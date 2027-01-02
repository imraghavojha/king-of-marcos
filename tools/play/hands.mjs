export const KEYS = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', shift: 'ShiftLeft', space: 'Space', c: 'KeyC', x: 'KeyX', r: 'KeyR', b: 'KeyB', f: 'KeyF', e: 'KeyE', g: 'KeyG', q: 'KeyQ', p: 'KeyP', tab: 'Tab', esc: 'Escape', enter: 'Enter', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, `Digit${n}`])) }, MOUSE = { lmb: 'left', rmb: 'right' };
export const FRAME = 1000 / 30, IDLE = 12 * 60_000, LONGEST = 30, FILMED = 12, PIXEL = 0.0021;
/** The clock of the page is ours, and a hidden browser may not capture the mouse. Everything else is as in a visible one. */
export const before = (page) => page.addInitScript(() => {
  const real = performance.now.bind(performance), native = window.requestAnimationFrame.bind(window); let on = false, fixed = false, at = 0, queue = new Map(), next = 1e6, held = null;
  performance.now = () => (fixed ? at : real());
  window.requestAnimationFrame = (f) => { if (!on) return native((t) => { if (on) queue.set(++next, f); else f(fixed ? at : t); }); queue.set(++next, f); return next; };
  window.cancelAnimationFrame = (n) => { queue.delete(n); };
  window.__clock = { hold() { at = real(); fixed = true; }, start() { if (!fixed) this.hold(); on = true; }, set(ms) { at = ms; }, step(ms) { at += ms; const now = [...queue.values()]; queue.clear(); for (const f of now) f(at); } };
  Object.defineProperty(document, 'pointerLockElement', { get: () => held });
  const tell = () => document.dispatchEvent(new Event('pointerlockchange'));
  Element.prototype.requestPointerLock = async function () { held = this; tell(); };
  document.exitPointerLock = () => { if (held) { held = null; tell(); } };
  // A browser takes Escape for itself while it holds the mouse: it gives the mouse back, and the page hears only of that. So the pause opens here as it does for people.
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && held) { e.stopImmediatePropagation(); e.preventDefault(); document.exitPointerLock(); } }, true);
});
/** A pad as the browser shows it. Buttons by their number, and the sticks: l and r, and the way they are pushed. */
export const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, view: 8, menu: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15 }, STICK = { lleft: [0, -1], lright: [0, 1], lup: [1, -1], ldown: [1, 1], rleft: [2, -1], rright: [2, 1], rup: [3, -1], rdown: [3, 1] };
export const withPad = (page) => page.addInitScript(() => {
  const pad = { mapping: 'standard', connected: true, index: 0, id: 'pad', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
  navigator.getGamepads = () => [pad];
  window.__hold = (buttons, axes) => { pad.axes = axes; pad.buttons.forEach((b, i) => { b.pressed = b.touched = buttons.includes(i); b.value = +b.pressed; }); };
});
/** `pads`: this session has a pad (--pad), so an order may begin with `pad`. */
export const read = (text, pads = false) => text.split(';').map((part) => part.trim()).filter(Boolean).flatMap((part) => {
  const words = part.split(/\s+/), i = words.indexOf('turn'), by = i < 0 ? [0, 0] : words.splice(i, 3).slice(1).map(Number);
  if (words[0] === 'click') return { click: words.slice(1, 3).map(Number), seconds: Number(words[3] ?? 0.4), by: [0, 0], keys: [] };
  if (words[0] === 'wheel') return { wheel: Number(words[1] ?? 1), seconds: Number(words[2] ?? 0.2), by: [0, 0], keys: [] };
  if (words[0] === 'pad') {
    const held = (words[1] ?? '').toLowerCase().split('+'), wrong = held.find((k) => !(k in PAD) && !(k in STICK)), seconds = Number(words[2] ?? 0.12), axes = [0, 0, 0, 0];
    if (!pads) throw new Error('This session has no pad. Begin it with --pad');
    if (wrong !== undefined || !(seconds > 0 && seconds <= LONGEST)) throw new Error(`Not understood: "${part}". On the pad: ${[...Object.keys(PAD), ...Object.keys(STICK)].join(' ')}`);
    for (const k of held) if (k in STICK) axes[STICK[k][0]] = STICK[k][1];
    // Let go for a moment, or the same button twice is one long press.
    return [{ pad: [held.filter((k) => k in PAD).map((k) => PAD[k]), axes], seconds, by: [0, 0], keys: [] }, { pad: [[], [0, 0, 0, 0]], seconds: 0.07, by: [0, 0], keys: [] }];
  }
  const keys = !words.length || words[0] === 'wait' ? [] : words[0].toLowerCase().split('+'), wrong = keys.find((k) => !(k in KEYS) && !(k in MOUSE));
  if (wrong) throw new Error(`"${wrong}" is no key. Keys: ${Object.keys(KEYS).join(' ')} lmb rmb. Also: wait 1 · click x y · wheel 1 · turn <degrees right> <degrees up>`);
  const seconds = Number(words[1] ?? (i < 0 ? 0.12 : 0.3)); if (!(seconds > 0 && seconds <= LONGEST) || by.some((v) => !Number.isFinite(v)) || by.length !== 2) throw new Error(`Not understood: "${part}"`);
  return { keys, seconds, by };
});
