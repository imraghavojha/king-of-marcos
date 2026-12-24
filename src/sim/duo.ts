import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { doing, gesture } from './gesture.ts';
import type { State } from './state.ts';

// Two men who stand in a line for hours, and a story of half a minute between them: a bet, a quarrel over the better place, one who
// sleeps on his spear and one who sees it. The mission says who and when. Everything else is here: they step towards each other, do it,
// and go back to where they stood. Nobody goes further than a metre from his place, and nothing is taken from the shared dice.

export const STORIES = ['bet', 'place', 'kick'] as const;
export type Story = (typeof STORIES)[number];
interface Duo {
  what: Story;
  /** Slot and number of both. */
  men: [slot: number, id: number][];
  /** Where they stood, and which way they looked. */
  home: Vec3[];
  yaw: number;
  /** How far the story has come, and since when. */
  step: number;
  at: number;
}
const duos = (g: Game): Record<string, Duo> => ((g.s as State & { duos?: Record<string, Duo> }).duos ??= {});
const GUARD = 3,
  /** Metres between two who quarrel or bet, and from a boot to a shin: gestures.py. */
  FACE = 1.15,
  BOOT = 0.95,
  /** Nobody goes further from his place. */
  MOST = 0.95,
  /** Ticks from the beginning of the kick until it lands. */
  LANDS = 30;

/** Does nobody want anything else of him? */
export function idles(g: Game, i: number) {
  const a = g.s.army,
    v = a.view;
  return a.hp[i] >= a.max[i] && v.pose[i] === GUARD && !a.startle[i] && !a.flinch[i] && a.wits[i] < 25 && !a.dazed[i] && !a.thrown[i] && a.steady[i] < g.s.time + 300;
}
export const telling = (g: Game, name: string): Story | '' => duos(g)[name]?.what ?? '';

/** The first of the two is the one who sleeps, or who has the better place. False if one of them has something else to do. */
export function tell(g: Game, name: string, what: Story, one: number, other: number, yaw: number) {
  const v = g.s.army.view,
    men = [one, other];
  if (duos(g)[name] || men.some((i) => !idles(g, i) || doing(g, i))) return false;
  if (Math.hypot(v.x[one] - v.x[other], v.z[one] - v.z[other]) > 3) return false;
  duos(g)[name] = { what, men: men.map((i) => [i, v.id[i]]), home: men.map((i): Vec3 => [v.x[i], v.y[i], v.z[i]]), yaw, step: 0, at: g.s.time };
  return true;
}
/** It is over at once: their hands are free, and they go back when they can. */
export function hushed(g: Game, name: string) {
  const d = duos(g)[name];
  if (d && d.step < HOME) next(g, d, HOME);
}
const HOME = 9;
function next(g: Game, d: Duo, step = d.step + 1) {
  d.step = step;
  d.at = g.s.time;
}
/** Metres from his place on the way to the other's. */
function towards(d: Duo, k: 0 | 1, metres: number): Vec3 {
  const [x, y, z] = d.home[k],
    [X, , Z] = d.home[1 - k],
    far = Math.max(0.01, Math.hypot(X - x, Z - z));
  return [x + ((X - x) / far) * metres, y, z + ((Z - z) / far) * metres];
}

/** Call it in every tick. False when there is nothing more to tell. */
export function duo(g: Game, name: string): boolean {
  const all = duos(g),
    d = all[name];
  if (!d) return false;
  const { army: a, time } = g.s,
    v = a.view,
    t = time - d.at,
    [[A], [B]] = d.men,
    there = d.men.every(([i, id]) => v.id[i] === id && a.hp[i] > 0 && v.pose[i]),
    // On his way he has the pose of somebody who walks.
    fine = there && d.men.every(([i]) => idles(g, i) || doing(g, i)?.to) && d.men.every(([i]) => doing(g, i)?.stage !== 'late' && !a.startle[i]);
  if (!there || (!fine && d.step < HOME)) {
    // Whoever has noticed something gets up out of it by himself, gesture.ts.
    for (const [i, id] of d.men) if (v.id[i] === id) gesture(g, i, null);
    delete all[name];
    return false;
  }
  const far = Math.hypot(d.home[0][0] - d.home[1][0], d.home[0][2] - d.home[1][2]),
    yawTo = Math.atan2(d.home[0][0] - d.home[1][0], d.home[0][2] - d.home[1][2]),
    look = [yawTo, yawTo + Math.PI] as const,
    /** Longer for one, shorter for the other, always the same for these two in this moment. */
    some = (n: number) => (Math.imul(d.men[0][1] + n * 7, 0x9e3779b1) >>> 0) / 4294967296;
  if (d.step >= HOME) {
    // Back to his place, his weapon in his hand, and his eyes where they belong.
    let left = false;
    d.men.forEach(([i], k) => {
      const off = Math.hypot(v.x[i] - d.home[k][0], v.z[i] - d.home[k][2]),
        now = doing(g, i);
      if (off > 0.12 && t < 150) {
        left = true;
        if (now?.does !== 'stare' || !now.to) gesture(g, i, 'stare', { to: d.home[k], yaw: d.yaw });
      } else if (now) {
        left = true;
        gesture(g, i, null);
      }
    });
    if (left && t < 240) return true;
    delete all[name];
    return false;
  }
  if (d.what !== 'kick') {
    if (d.step === 0) {
      const step = Math.max(0, (far - FACE) / 2);
      d.men.forEach(([i], k) => gesture(g, i, d.what === 'bet' ? 'bet' : k ? 'answer' : 'argue', { to: towards(d, k as 0 | 1, step), yaw: look[k] }));
      next(g, d);
    } else if (d.step === 1 && t > 420 + 300 * some(1)) {
      // It was his place after all. The other one takes a step back, and that settles it.
      if (d.what === 'place') gesture(g, B, 'back', { yaw: look[1] });
      next(g, d);
    } else if (d.step === 2 && t > (d.what === 'place' ? 50 : 0)) next(g, d, HOME);
    return true;
  }
  if (d.step === 0) {
    // A little closer to the other one, who has less far to go then.
    gesture(g, A, 'doze', { to: towards(d, 0, Math.max(0, far - BOOT - MOST)), yaw: d.yaw });
    next(g, d);
  } else if (d.step === 1 && t > 330 + 330 * some(2)) {
    // He comes over quietly. The sleeper sleeps.
    gesture(g, B, 'stare', { to: towards(d, 1, Math.min(MOST, Math.max(0, far - BOOT))), yaw: look[1] });
    next(g, d);
  } else if (d.step === 2 && t > 12 && !doing(g, B)?.to) {
    gesture(g, B, 'kick', { yaw: look[1] });
    next(g, d);
  } else if (d.step === 3 && t >= LANDS) {
    gesture(g, A, 'back', { yaw: d.yaw });
    next(g, d);
  } else if (d.step === 4 && t > 112 - LANDS) {
    gesture(g, A, 'argue', { yaw: look[0] });
    gesture(g, B, 'answer', { yaw: look[1] });
    next(g, d);
  } else if (d.step === 5 && t > 210 + 90 * some(3)) next(g, d, HOME);
  return true;
}
