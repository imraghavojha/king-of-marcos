// A field for trying groups on, and players who behave like people.
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type SimEvent, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { formBand, type BandState } from '../../src/sim/bands.ts';
import { explode, wound } from '../../src/sim/combat.ts';
import { card, men } from '../../src/sim/groups/list.ts';
import type { GroupId } from '../../src/sim/groups/types.ts';
import type { Difficulty } from '../../src/sim/pressure.ts';
import { arena, building, config, wall } from './arenas.ts';
export { ANIMS, B, Game, UNITS, arena, building, card, config, men, explode, formBand, wall, wound };
export type { Vec3 };

export interface Setup {
  kind: GroupId;
  /** Metres to the middle of the group. They stand at -z and look at him. */
  far?: number;
  players?: number;
  seed?: number;
  level?: Difficulty;
  weapons?: Mission['weapons'];
  walls?: ReturnType<typeof wall>[];
  units?: readonly UnitId[];
  mission?: Partial<Mission>;
  band?: Parameters<typeof formBand>[3];
}
export function field({ kind, far = 24, players = 1, seed = 3, level = 'regular', weapons = ['carbine'], walls = [], units, mission, band }: Setup) {
  const all = units ?? men(kind, players);
  const g = new Game({ ...config(seed, players), difficulty: level }, {
    capacity: 96,
    mission: arena({
      weapons,
      setup: [...all.map((unit, i) => ({ spawn: { unit, at: [((i % 5) - 2) * 1.3, 0, -far - Math.floor(i / 5) * 1.5] as Vec3, yaw: Math.PI, fixed: true, group: 'group' } })), { band: 'group', plan: kind, ...band }, { alert: true }],
      ...mission,
    }),
    buildings: walls.length ? [building(...walls)] : [],
  });
  return { g, men: all };
}
/** The band as it is now, or undefined once it is broken. After a restore it is another object. */
export const band = (g: Game): BandState | undefined => g.s.bands[0];
/** Its middle and where it looks. */
export const middle = (g: Game) => band(g)?.state as { x: number; z: number; yaw: number } | undefined;
export const has = (g: Game, unit: UnitId) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.view.unit[i] === UNITS.indexOf(unit) && g.s.army.hp[i] > 0 && !g.s.army.view.engine[i]);
export const turnTo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Turns a player's eyes to a place, like a hand that needs a moment. */
export function look(g: Game, k: number, x: number, z: number, y = 1.2, speed = 0.17) {
  const p = g.s.players[k].position,
    f = g.s.kit[k].frame,
    dx = x - p[0],
    dz = z - p[2],
    off = turnTo(Math.atan2(-dx, -dz) - f.yaw);
  f.yaw += Math.max(-speed, Math.min(speed, off));
  f.pitch += (Math.atan2(y - p[1] - 1.6, Math.hypot(dx, dz)) - f.pitch) * 0.5;
  return Math.abs(off);
}
/** Walks towards a place without turning his eyes. */
export function go(g: Game, k: number, x: number, z: number) {
  const p = g.s.players[k].position,
    f = g.s.kit[k].frame,
    dx = x - p[0],
    dz = z - p[2],
    d = Math.hypot(dx, dz);
  if (d < 0.4) {
    f.moveX = f.moveY = 0;
    return true;
  }
  f.moveX = (dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw)) / d;
  f.moveY = (-dx * Math.sin(f.yaw) - dz * Math.cos(f.yaw)) / d;
  return false;
}
/** Does smoke hang between his eyes and that place? */
export function smoked(g: Game, k: number, x: number, z: number) {
  const p = g.s.players[k].position,
    dx = x - p[0],
    dz = z - p[2],
    l = Math.max(0.01, dx * dx + dz * dz);
  return g.s.smoke.some((c) => {
    const t = Math.max(0, Math.min(1, ((c.position[0] - p[0]) * dx + (c.position[2] - p[2]) * dz) / l));
    return Math.hypot(p[0] + dx * t - c.position[0], p[2] + dz * t - c.position[2]) < c.radius * 0.8;
  });
}
export type Step = (t: number, g: Game, k: number) => void;
/** Runs the game. Every player does what `hands` says. Returns everything that happened. */
export function run(g: Game, seconds: number, hands?: Step, until?: (events: SimEvent[], t: number) => boolean | void) {
  const all: (SimEvent & { t: number })[] = [];
  for (let t = 0; t < seconds * 30; t++) {
    if (hands) for (let k = 0; k < g.s.players.length; k++) hands(t, g, k);
    const { events } = g.tick();
    all.push(...events.map((e) => ({ ...structuredClone(e), t })));
    if (until?.(events, t)) break;
  }
  return all;
}
export const alive = (g: Game) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.hp[i] > 0 && !g.s.army.view.engine[i]);
export const phases = (events: (SimEvent & { t: number })[], start: string) => events.filter((e) => e.type === 'mission' && e.phase.startsWith(start)) as (SimEvent & { type: 'mission'; t: number })[];

/** Shoots better than most: a third of a second for the next man, and he guesses where somebody stands behind a shield. */
export const GOOD = { wait: 10, sway: 1 };
/** An ordinary shot: slower, less steady, and he aims at those he can see. */
export const PLAIN = { wait: 18, sway: 1.6, eyes: true };
/** Somebody with a big shield stands right before this man. */
function behind(g: Game, i: number, p: Vec3) {
  const v = g.s.army.view,
    x = v.x[i] - p[0],
    z = v.z[i] - p[2],
    d = Math.hypot(x, z);
  return has(g, 'pavise').some((j) => j !== i && v.shield[j] && ((v.x[j] - p[0]) * x + (v.z[j] - p[2]) * z) / d < d - 0.2 && Math.abs((v.x[j] - p[0]) * z - (v.z[j] - p[2]) * x) / d < 0.35);
}
/**
 * Somebody who can shoot, but no machine: a third of a second to find the next man, a turn that takes time, a hand that
 * sways and lags behind, short bursts, he reloads, and he backs away from whoever comes close. `round`: he walks round them while he shoots. `pick` says whom he would rather hit, lower first.
 */
/** The nearest, but nobody wastes bullets on a big shield while somebody stands beside it. */
const open = (g: Game, i: number, d: number) => d + (g.s.army.view.unit[i] === UNITS.indexOf('pavise') && g.s.army.view.shield[i] ? 15 : 0);
export function gunner(seed: number, pick: (g: Game, i: number, d: number) => number = open, fires: (g: Game) => boolean = () => true, round = false, hand: { wait: number; sway: number; eyes?: boolean } = GOOD) {
  let target = -1,
    ready = 0;
  const was: [Float32Array, Float32Array][] = [];
  return (t: number, g: Game, k: number) => {
    const p = g.s.players[k],
      f = g.s.kit[k].frame,
      a = g.s.army,
      v = a.view;
    was.push([v.x.slice(0, v.count), v.z.slice(0, v.count)]);
    if (was.length > 6) was.shift();
    let best = -1,
      cost = Infinity;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.engine[i] || g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.35, v.z[i]) || smoked(g, k, v.x[i], v.z[i])) continue;
      const dx = v.x[i] - p.position[0],
        dz = v.z[i] - p.position[2],
        d = Math.hypot(dx, dz),
        c = pick(g, i, d) + Math.abs(turnTo(Math.atan2(-dx, -dz) - f.yaw)) * 5 - (i === target ? 3 : 0);
      if (hand.eyes && c < cost && behind(g, i, p.position)) continue;
      if (c < cost) [best, cost] = [i, c];
    }
    if (best !== target) {
      target = best;
      ready = t + hand.wait;
    }
    f.buttons = 0;
    f.moveX = 0;
    f.moveY = alive(g).some((i) => !a.panic[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 8) ? -1 : 0;
    const m = middle(g);
    if (round && m && !f.moveY) {
      const x = p.position[0] - m.x,
        z = p.position[2] - m.z,
        a = Math.atan2(x, z) + 0.25,
        d = Math.max(9, Math.min(15, Math.hypot(x, z)));
      go(g, k, m.x + Math.sin(a) * d, m.z + Math.cos(a) * d);
    }
    if (target < 0) return;
    const d = Math.hypot(v.x[target] - p.position[0], v.z[target] - p.position[2]),
      sway = Math.sin(t * 0.13 + seed) * 0.022 + Math.sin(t * 0.031 * (1 + seed * 0.1)) * 0.012,
      side = sway * d * hand.sway,
      off = look(g, k, was[0][0][target] + side, was[0][1][target], v.y[target] + 1.15);
    f.buttons = B.aim;
    if (!p.ammo) f.buttons = t % 20 ? 0 : B.reload;
    else if (fires(g) && t > ready && off < 0.05 + 0.2 / d && t % 12 < 5) f.buttons |= B.fire;
  };
}
/** What hurt somebody, in all. */
export const pain = (events: SimEvent[]) => events.reduce((n, e) => n + (e.type === 'playerHurt' ? e.amount : 0), 0);

/** Men who have turned their backs or gone down on their knees. */
export const beaten = (g: Game) => alive(g).filter((i) => g.s.army.panic[i] > 0 || ANIMS[g.s.army.view.anim[i]] === 'flee').length;
/** A mission that sets something off by itself, so that it happens inside a tick as in the game. */
export const bang = (after: number, x: number, z: number, kind: 'dynamite' | 'firework' = 'dynamite', radius = 5): Partial<Mission> => ({
  objectives: [{ id: 'x', kind: 'survive', seconds: 999, triggers: [{ after, actions: [{ blast: 'there', radius, kind, damage: 145 }] }] }],
  areas: { there: { center: [x, 0.4, z], radius: 1 } },
});
