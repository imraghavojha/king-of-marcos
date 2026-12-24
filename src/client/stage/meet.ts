import type { Vec3 } from '../../shared/types.ts';
import { face, mix, type Frame, type Note } from './score.ts';

/**
 * Two people who go to each other. The simulation leaves them wherever it stopped them, often metres apart, and an embrace needs both in
 * one place. Everything here moves only what is drawn. It remembers when a scene began, and forgets it when the clock goes back.
 */
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const began = new Map<string, { t: number; a: Vec3; b: Vec3 }>();
/** Every picture, from people.ts, whether a scene is on or not: what began later than now belongs to a run that is over. Without a time, everything does. */
export function forget(now = -1) {
  for (const [id, e] of began) if (e.t > now) began.delete(id);
}
/** Metres between two who hold each other, as people.ts places them. */
export const HELD = 0.34;

/** Seconds since `now` was true for the first time, or -1. */
export function since(f: Frame, key: string, now: boolean) {
  const e = event(f, key, () => (now ? [[0, 0, 0], [0, 0, 0]] : null));
  return e ? f.t - e.t : -1;
}
function event(f: Frame, key: string, start: () => [Vec3, Vec3] | null) {
  const id = f.m.id + '/' + key;
  let e = began.get(id);
  if (!e) {
    const places = start();
    if (!places) return null;
    began.set(id, (e = { t: f.t, a: [...places[0]], b: [...places[1]] }));
  }
  return e;
}
/** Walks both to their middle from where they were at the first call, until `gap` metres are left. Returns the seconds since they got there, negative on the way. */
export function approach(f: Frame, key: string, a: Note, b: Note, gap = HELD, pace = 1.4) {
  const s = event(f, key, () => [a.position, b.position])!, far = flat(s.a, s.b), need = Math.max(0, far - gap) / 2, there = need / pace, u = f.t - s.t,
    k = far > 0.01 ? Math.min(need, u * pace) / far : 0;
  a.position = mix(s.a, s.b, k);
  b.position = mix(s.b, s.a, k);
  if (far > 0.05) { a.yaw = face(s.a, s.b); b.yaw = face(s.b, s.a); }
  a.pose = b.pose = u < there ? 'walk' : 'wait';
  return u - there;
}
/** The same, and then they hold each other for `hold` seconds. 0 for as long as it lasts, afterwards the seconds since they let go. */
export function embrace(f: Frame, key: string, a: Note, b: Note, hold = Infinity, pace = 1.4) {
  const t = approach(f, key, a, b, HELD, pace);
  // The arms go up a step before they touch.
  if (t > -0.25) a.pose = b.pose = 'hug';
  return Math.max(0, t - hold);
}
/** The place `metres` along a way, where it leads there, and whether that is its end. */
export function along(way: readonly Vec3[], metres: number): { at: Vec3; yaw: number; end: boolean } {
  let left = Math.max(0, metres), k = 0;
  while (k < way.length - 2 && left > flat(way[k], way[k + 1])) left -= flat(way[k], way[k + 1]), k++;
  const long = Math.max(0.01, flat(way[k], way[k + 1]));
  return { at: mix(way[k], way[k + 1], Math.min(1, left / long)), yaw: face(way[k], way[k + 1]), end: k === way.length - 2 && left >= long };
}
