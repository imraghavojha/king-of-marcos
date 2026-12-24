// A field for trying groups on: the simulation with its hooks, and players who behave like people.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, globSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Button as B, type SimEvent, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { Group, GroupId } from '../../src/sim/groups/types.ts';
import type { Difficulty } from '../../src/sim/pressure.ts';
import { arena, building, config, wall } from './arenas.ts';

const ROOT = resolve(import.meta.dirname, '../..'),
  HOOKS = join(ROOT, 'src/sim/groups/hooks');
/** Are the patches of src/sim/groups/hooks/ part of the code? */
export const hooked = readFileSync(join(ROOT, 'src/sim/army.ts'), 'utf8').includes('bandMoves(g, i)');
/**
 * Where the simulation with its hooks is. As long as they are only patches: a copy in the temporary folder with
 * all of them applied. So these tests also show that the patches still fit.
 */
function home() {
  if (hooked) return ROOT;
  const files = [...globSync('src/{sim,shared}/**/*.{ts,patch}', { cwd: ROOT }), ...globSync('content/**/*.{ts,json}', { cwd: ROOT }), ...globSync('tools/city/heroes/*/fixtures.json', { cwd: ROOT })].sort(),
    sum = createHash('sha1');
  for (const f of files) sum.update(f).update(readFileSync(join(ROOT, f)));
  const at = join(tmpdir(), 'kom-groups-' + sum.digest('hex').slice(0, 16));
  if (existsSync(at)) return at;
  const work = `${at}-${process.pid}`;
  for (const f of files) {
    mkdirSync(join(work, f, '..'), { recursive: true });
    cpSync(join(ROOT, f), join(work, f));
  }
  cpSync(join(ROOT, 'package.json'), join(work, 'package.json'));
  for (const patch of globSync('*.patch', { cwd: HOOKS }).sort()) execFileSync('git', ['apply', '--whitespace=nowarn', join(HOOKS, patch)], { cwd: work });
  // Another test file may have been quicker.
  try {
    renameSync(work, at);
  } catch {
    rmSync(work, { recursive: true, force: true });
  }
  return at;
}
export const HOME = home();
const load = (file: string) => import(pathToFileURL(join(HOME, file)).href);
export const { Game }: typeof import('../../src/sim/index.ts') = await load('src/sim/index.ts');
export const { formBand }: typeof import('../../src/sim/bands.ts') = await load('src/sim/bands.ts');
export const { groups }: typeof import('../../src/sim/groups/index.ts') = await load('src/sim/groups/index.ts');
export const { explode, wound }: typeof import('../../src/sim/combat.ts') = await load('src/sim/combat.ts');
export type Game = import('../../src/sim/index.ts').Game;

export const UNIT = (g: Game, u: UnitId) => g.s.army.view.unit.subarray(0, g.s.army.view.count).reduce((n, x, i) => n + (x === UNITS.indexOf(u) && g.s.army.hp[i] > 0 ? 1 : 0), 0);
import { UNITS, ANIMS } from '../../src/shared/constants.ts';
export { arena, B, building, config, wall, UNITS, ANIMS };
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
  units?: UnitId[];
  mission?: Partial<Mission>;
}
/** These men are one group from now on. A few ticks later it has formed. */
export function enrol(g: Game, kind: GroupId, first: number, count: number, more: Parameters<typeof formBand>[3] = {}) {
  formBand(g, kind, Array.from({ length: count }, (_, n) => first + n), more);
  const data = g.s.bands.at(-1)!;
  for (let t = 0; t < 10 && !data.state; t++) g.tick();
  return data.state as Group;
}
export function field({ kind, far = 24, players = 1, seed = 3, level = 'regular', weapons = ['carbine'], walls = [], units, mission }: Setup) {
  const men = units ?? groups.card(kind).units(players, level);
  const g = new Game({ ...config(seed, players), difficulty: level }, {
    capacity: 96,
    mission: arena({
      weapons,
      setup: men.map((unit, i) => ({ spawn: { unit, at: [((i % 5) - 2) * 1.3, 0, -far - Math.floor(i / 5) * 1.5] as Vec3, yaw: Math.PI, fixed: true, group: 'group' } })),
      ...mission,
    }),
    buildings: walls.length ? [building(...walls)] : [],
  });
  g.s.army.passive.fill(0);
  const band = enrol(g, kind, 0, men.length);
  return { g, band, men };
}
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
export const alive = (g: Game) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.hp[i] > 0);
export const phases = (events: (SimEvent & { t: number })[], start: string) => events.filter((e) => e.type === 'mission' && e.phase.startsWith(start)) as (SimEvent & { type: 'mission'; t: number })[];

/**
 * Somebody who can shoot, but no machine: a third of a second to find the next man, a turn that takes time, a hand that
 * sways and lags behind, short bursts, and he reloads. `pick` says whom he would rather hit, lower first.
 */
export function gunner(seed: number, pick: (g: Game, i: number, d: number) => number = (_g, _i, d) => d, fires: (g: Game) => boolean = () => true) {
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
      if (!(a.hp[i] > 0) || g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.35, v.z[i]) || smoked(g, k, v.x[i], v.z[i])) continue;
      const dx = v.x[i] - p.position[0],
        dz = v.z[i] - p.position[2],
        d = Math.hypot(dx, dz),
        c = pick(g, i, d) + Math.abs(turnTo(Math.atan2(-dx, -dz) - f.yaw)) * 5 - (i === target ? 3 : 0);
      if (c < cost) [best, cost] = [i, c];
    }
    if (best !== target) {
      target = best;
      ready = t + 10;
    }
    f.buttons = 0;
    if (target < 0) return;
    const d = Math.hypot(v.x[target] - p.position[0], v.z[target] - p.position[2]),
      sway = Math.sin(t * 0.13 + seed) * 0.022 + Math.sin(t * 0.031 * (1 + seed * 0.1)) * 0.012,
      side = sway * d,
      off = look(g, k, was[0][0][target] + side, was[0][1][target], v.y[target] + 1.15);
    f.buttons = B.aim;
    if (!p.ammo) f.buttons = t % 20 ? 0 : B.reload;
    else if (fires(g) && t > ready && off < 0.05 + 0.2 / d && t % 12 < 5) f.buttons |= B.fire;
  };
}
/** Why it broke, or undefined. */
export const why = (events: (SimEvent & { t: number })[], id: GroupId) => phases(events, `band/${id}/broken/`)[0]?.phase.split('/')[3];
/** What hurt somebody, in all. */
export const pain = (events: SimEvent[]) => events.reduce((n, e) => n + (e.type === 'playerHurt' ? e.amount : 0), 0);

/** Men who have turned their backs or gone down on their knees. */
export const beaten = (g: Game) => alive(g).filter((i) => g.s.army.panic[i] > 0 || ANIMS[g.s.army.view.anim[i]] === 'flee').length;
/** A mission that sets something off by itself, so that it happens inside a tick as in the game. */
export const bang = (after: number, x: number, z: number, kind: 'dynamite' | 'firework' = 'dynamite', radius = 5): Partial<Mission> => ({
  objectives: [{ id: 'x', kind: 'survive', seconds: 999, triggers: [{ after, actions: [{ blast: 'there', radius, kind, damage: 145 }] }] }],
  areas: { there: { center: [x, 0.4, z], radius: 1 } },
});
