// What the tests of the answers share: a player with a habit, and what he sees and hears.
import assert from 'node:assert/strict';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { HABITS, army, defend, inside, run, taste, town, type Game as Played } from './choice-world.ts';

export const HABIT = { roof: 0, blast: 1, far: 2, still: 3, run: 4, officer: 5, wheels: 6, indoors: 7 } as const;
export const had = (id: keyof typeof HABIT) => Object.keys(HABIT).map((k) => (k === id ? 100 : 0));
export interface Told {
  at: number;
  phase: string;
  place?: Vec3;
}
/** Plays until `stop` says so. Returns what was heard. */
export function play(g: Played, seconds: number, stop: (log: Told[]) => boolean, each?: (events: readonly SimEvent[]) => void) {
  const log: Told[] = [];
  run(g, seconds * 30, (events) => {
    for (const e of events) {
      if (e.type === 'mission') log.push({ at: g.s.time, phase: e.phase, place: e.at as Vec3 | undefined });
      if (e.type === 'line') log.push({ at: g.s.time, phase: 'says ' + e.id });
    }
    each?.(events);
    return !stop(log);
  });
  return log;
}
export const has = (log: Told[], phase: string) => log.find((l) => l.phase === phase);
/** The first seed in which this answer has come with a group. */
export function answered(habit: keyof typeof HABIT, more: Parameters<typeof town>[0] = {}, seconds = 120, ok: (g: Played) => boolean = () => true) {
  const id = habit;
  for (let seed = 1; seed <= 20; seed++) {
    const g = town({ habits: [had(habit)], seed, ...more }),
      log = play(g, seconds, () => army(g).bearers.some((b) => b.id === id));
    const b = army(g).bearers.find((o) => o.id === id);
    if (b && ok(g)) return { g, log, b, id };
  }
  return assert.fail('nobody ever answered ' + habit);
}
/** Puts him where he sees this man from 14 to 26 m, as if he had walked on. */
export function meet(g: Played, i: number) {
  const { view: v } = g.s.army,
    p = g.s.players[0];
  if (Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 27) return;
  for (let r = 14; r < 27; r += 3)
    for (let a = 0; a < 16; a++) {
      const x = v.x[i] + r * Math.sin((a * Math.PI) / 8),
        z = v.z[i] + r * Math.cos((a * Math.PI) / 8);
      if (g.land.near([x, 0, z], 1) >= 0 && !g.world.covered(x, 1.6, z, v.x[i], 1.4, v.z[i])) return void (p.position = [x, p.position[1], z]);
    }
}
export const men = (g: Played, slots: number[]) => slots.filter((i) => g.s.army.hp[i] > 0);

/** What this mission showed, for as long as it lasts: [phase, tick]. */
export const answers = (log: Told[]) => log.filter((l) => l.phase.startsWith('answer/'));
/** Turns on the spot where he can see all four ways, and goes to look at those who wait. */
export function look(g: Played, id: string) {
  g.s.kit[0].frame.yaw = g.s.time * 0.03;
  // He goes on as before, otherwise they would give it up.
  taste(g, 0).share[HABITS.indexOf(id as never)] = 1;
  const post = army(g).bearers.find((b) => b.id === id && (id === 'run' || id === 'wheels') && g.s.army.hp[b.slots[0]] > 0);
  if (post && !army(g).said.includes(id as never)) meet(g, post.slots[0]);
  if (g.s.time % 60 === 0) inside(g, () => defend(g, 1, 14));
}
