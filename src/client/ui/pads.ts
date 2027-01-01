// The pad in the menus: up and down, A takes, B goes back, Start opens and closes the pause. In the game itself core/input.ts has it.

/** View is held down, or was pressed a moment ago: what is there to do, as with Tab. */
export const pad = { asks: false };

const A = 1, BACK = 2, UP = 4, DOWN = 8, LEFT = 16, RIGHT = 32, START = 64;
/** What is held, as one number. */
export function heldOn(p: Pick<Gamepad, 'buttons' | 'axes'>) {
  const on = (i: number) => !!p.buttons[i]?.pressed, x = p.axes[0] ?? 0, y = p.axes[1] ?? 0;
  return (on(0) ? A : 0) | (on(1) ? BACK : 0) | (on(12) || y < -0.6 ? UP : 0) | (on(13) || y > 0.6 ? DOWN : 0) | (on(14) || x < -0.6 ? LEFT : 0) | (on(15) || x > 0.6 ? RIGHT : 0) | (on(9) ? START : 0);
}
/** What counts now: what is newly pressed, and a direction that stays down again after a while. */
export function pressed(held: number, state: { was: number; since: number }, now: number) {
  const fresh = held & ~state.was;
  if (held !== state.was) { state.was = held; state.since = now + 420; return fresh; }
  if (now < state.since) return 0;
  state.since = now + 110;
  return held & (UP | DOWN | LEFT | RIGHT);
}

const standard = () => navigator.getGamepads?.().find((p) => p?.mapping === 'standard');
const state = { was: 0, since: 0 };
let runs = false, asked = 0, until = 0;
function look() {
  const p = standard();
  if (!p) { runs = pad.asks = false; state.was = 0; return; }
  requestAnimationFrame(look);
  if (!p.buttons[8]?.pressed) asked = 0; else asked ||= performance.now();
  if (asked) until = asked + 4000;
  pad.asks = !!asked || performance.now() < until;
  const now = pressed(heldOn(p), state, performance.now());
  if (!now || document.hidden) return;
  const open = [...document.querySelectorAll<HTMLElement>('#ui .screen:not([hidden]):not(.off)')].at(-1), key = (name: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: name, cancelable: true }));
  if (!open) { if (now & START) window.dispatchEvent(new Event('kom-pause')); return; }
  const at = document.activeElement as HTMLElement | null, mine = !!at && open.contains(at) && at.matches('button, input');
  // The same keys as on the keyboard, see menu.ts.
  if (now & UP) key('ArrowUp');
  if (now & DOWN) key('ArrowDown');
  if (now & (BACK | START)) key('Escape');
  if (now & A) { if (mine) at.click(); else key('ArrowDown'); }
  if (now & (LEFT | RIGHT)) {
    if (mine && at instanceof HTMLInputElement && at.type === 'range') { if (now & LEFT) at.stepDown(5); else at.stepUp(5); at.dispatchEvent(new Event('input', { bubbles: true })); }
    else key(now & LEFT ? 'ArrowLeft' : 'ArrowRight');
  }
}
export function padMenus() {
  const start = () => { if (!runs && standard()) { runs = true; look(); } };
  addEventListener('gamepadconnected', start);
  start();
}
