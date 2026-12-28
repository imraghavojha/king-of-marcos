import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Contingent } from '../../../src/shared/look.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { freePosition } from '../../../src/shared/movement.ts';
import { crewFactor } from '../../../src/sim/difficulty.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark } from '../06-home-court/host.ts';
import { GATES, onRing, RING } from './camp.ts';
import { bowl, east, north, south } from './places.ts';

// Nobody comes out of nothing (docs/CONTACT.md, 3). Whoever is let into the ring this evening stands outside its gates before his turn, where
// everybody can see him wait, and is put there while nobody looks: those of the first round while the players are still under the stand, the
// others during the round before. When he is called he walks in. Whoever could never be put there comes out of the tunnels instead.
// A wave is let in once. Its men are found again by the numbers in the counters `wait/<wave>/<n>`, so a checkpoint keeps them.

export type Through = 'west' | 'south' | 'north';
interface Man { unit: UnitId; x: number; z: number; yaw: number; contingent: Contingent }
/** `after`: the other half of that wave, walks in `HALF` ticks behind it. */
interface Wave { round: number; group: string; after?: string; men(ctx: MissionContext): Man[] }
const HALF = 75;

/** What comes along for each friend. One frightened man for two players. For three and four that was nothing: with a gun for each they shot them in the gate. */
const friends = (ctx: MissionContext): UnitId[] => (ctx.players.length < 3 ? Array.from({ length: ctx.players.length - 1 }, () => 'levy' as const) : (['levy', 'spearman', 'levy'] as UnitId[]).slice(0, ctx.players.length - 1));
/** Two and two outside a gate, `back` metres behind whoever else waits there. */
export function file(ctx: MissionContext, units: readonly UnitId[], through: Through, back = 0): Man[] {
  return row([...units, ...friends(ctx)], through, back);
}
function row(units: readonly UnitId[], through: Through, back: number): Man[] {
  const g = GATES.find((q) => q.name === through)!, a = Math.atan2((g.z - RING.z) / RING.rz, (g.x - RING.x) / RING.rx);
  return units.map((unit, i) => {
    const [x, z] = onRing(a + (i % 2 ? 0.05 : -0.05), 5.5 + back + Math.floor(i / 2) * 1.4);
    return { unit, x, z, yaw: { west: east, south: north, north: south }[through], contingent: unit === 'levy' || unit === 'penitent' ? 'pilgrims' : 'household' };
  });
}
/** For three and four: the other half of a wave, through the gate across the ring, so that nobody holds them all in one gate. */
const half = (wave: string, round: number, group: string, from: Through, back: number): Wave => ({
  round, group, after: wave,
  men: (ctx) => (ctx.players.length < 3 ? [] : row((['penitent', 'levy', 'spearman'] as const).slice(0, ctx.players.length - 1), ACROSS[from], back)),
});
const ACROSS = { west: 'south', south: 'north', north: 'south' } as const;
/** Where the riders come from. gate: what they ride through. */
export const DOORS: { at: [number, number]; gate: Through; yaw: number }[] = [
  { at: [2, 82], gate: 'south', yaw: north }, { at: [-34, 14], gate: 'west', yaw: east }, { at: [14, -22], gate: 'north', yaw: south }, { at: [-30, 62], gate: 'south', yaw: east },
];
/** The second wave waits a horse's length beside the first. */
const riders = (first: number, wave: number) => (ctx: MissionContext): Man[] =>
  Array.from({ length: first + Math.floor(ctx.players.length / 2) }, (_, i) => {
    const d = DOORS[(i + wave) % DOORS.length], aside = 2.6 * (wave + 2 * Math.floor(i / DOORS.length));
    return { unit: 'cavalry', x: d.at[0] + (d.yaw === east ? 0 : aside), z: d.at[1] + (d.yaw === east ? aside : 0), yaw: d.yaw, contingent: 'orsola' };
  });
const guild = (ctx: MissionContext): Man[] =>
  ([['manAtArms', 14, -20, 3], ['pavise', 7, -23, 2], ['engineer', 20, -25, 4]] as const).flatMap(([unit, x, z, n]) => {
    const count = Math.round(n * crewFactor(ctx.players.length));
    return Array.from({ length: count }, (_, i) => ({ unit, x: x + (i - (count - 1) / 2) * 1.05, z, yaw: south, contingent: 'guild' as const }));
  });
const WAVES = {
  'r1/1': { round: 1, group: 'r1', men: (c) => file(c, ['penitent', 'levy', 'penitent'], 'west') },
  'r1/2': { round: 1, group: 'r1', men: (c) => file(c, ['levy', 'spearman', 'levy', 'levy'], 'south') },
  'r1/3': { round: 1, group: 'r1', men: (c) => file(c, ['spearman', 'manAtArms', 'penitent'], 'north') },
  'r1/1+': half('r1/1', 1, 'r1', 'west', 5.6),
  'r1/2+': half('r1/2', 1, 'r1', 'south', 4.2),
  'r1/3+': half('r1/3', 1, 'r1', 'north', 8.4),
  anselm: { round: 1, group: 'anselm', men: () => [{ unit: 'duelist', x: -13.4, z: 27.6, yaw: east, contingent: 'household' }] },
  'r2/w0': { round: 2, group: 'r2', men: riders(3, 0) },
  'r2/w1': { round: 2, group: 'r2', men: riders(4, 1) },
  'r2/dogs': { round: 2, group: 'r2/dogs', men: (c) => file(c, ['dog', 'dog'], 'west', 4) },
  'r3/a': { round: 3, group: 'r3', men: guild },
  'r3/b': { round: 3, group: 'r3', men: (c) => file(c, ['climber', 'climber', 'crossbowman'], 'north') },
  'r3/c': { round: 3, group: 'r3', men: (c) => file(c, ['siphoneer', 'manAtArms', 'manAtArms'], 'west') },
  'r3/b+': half('r3/b', 3, 'r3', 'north', 0),
  'r3/c+': half('r3/c', 3, 'r3', 'west', 2.8),
  squires: { round: 4, group: 'squires', men: (c) => file(c, ['manAtArms', 'spearman'], 'west', 4) },
  'squires/1': { round: 4, group: 'squires', men: (c) => file(c, ['manAtArms', 'penitent'], 'north') },
  'squires/2': { round: 4, group: 'squires', men: (c) => file(c, ['spearman', 'levy'], 'west', 8) },
  'squires+': half('squires', 4, 'squires', 'west', 0),
  'squires/1+': half('squires/1', 4, 'squires', 'north', 2.8),
  'squires/2+': half('squires/2', 4, 'squires', 'west', 5.6),
  doom: { round: 4, group: 'doom', men: () => [0, 1, 2, 3].map((k) => ({ unit: 'manAtArms' as const, x: -12.6, z: 29.5 + 1.6 * k, yaw: east, contingent: 'household' as const })) },
} satisfies Record<string, Wave>;
export type WaveId = keyof typeof WAVES;
const all = Object.entries(WAVES) as [WaveId, Wave][];

/** In the dark behind the stands: the tunnels nobody has any business in while the evening lasts. */
const DARK: [number, number][] = [[0.9, 104], [-1.1, 107], [1, 110], [-1, 113], [0.8, 118], [-0.9, 121], [47, -6.6], [50, -5.4], [-50, 7], [-50, 59]];
const free = (ctx: MissionContext, m: Pick<Man, 'x' | 'z' | 'unit'>): Vec3 => {
  const { world, s } = host(ctx), v = s.army.view, at = bowl(m.x, m.z), horse = m.unit === 'cavalry';
  at[1] = world.groundHeight(at[0], at[2], at[1] + 0.6);
  // Not in a tent peg, and not in somebody who waits there already.
  for (let n = 0; n < 24; n++) {
    const r = 0.55 * Math.ceil(n / 8), a = (n % 8) * (Math.PI / 4), p: Vec3 = [at[0] + Math.sin(a) * r, at[1], at[2] + Math.cos(a) * r], wide = horse ? 1.9 : 0.8;
    if (world.blocked(p[0], p[1] + 0.05, p[2], horse ? 0.9 : 0.32, horse ? 2.4 : 1.66)) continue;
    let taken = false;
    for (let j = 0; j < v.count && !taken; j++) taken = s.army.hp[j] > 0 && Math.hypot(v.x[j] - p[0], v.z[j] - p[2]) < wide;
    if (!taken) return p;
  }
  freePosition(world, at, horse ? 0.9 : 0.32, horse ? 2.4 : 1.66);
  return at;
};
/** Puts one man down and says which. */
function put(ctx: MissionContext, m: Man, at: Vec3, group: string, waits: boolean): number {
  const v = host(ctx).s.army.view, before = v.count;
  const known = new Set(v.id.subarray(0, before));
  ctx.act({ spawn: { unit: m.unit, at, group, yaw: m.yaw, contingent: m.contingent, fixed: true, ...(waits ? { pose: 'guard' as const } : {}) } });
  for (let i = v.count - 1; i >= 0; i--) if (!known.has(v.id[i])) return i;
  return v.count - 1;
}
/** Somebody who has not waited anywhere: from his place if nobody looks at it, or out of the nearest dark that nobody sees. */
export function arrive(ctx: MissionContext, m: Man, group: string): number {
  const g = host(ctx), own = free(ctx, m), ways: Vec3[] = [own, ...DARK.map(([x, z]) => free(ctx, { x, z, unit: m.unit })).sort((a, b) => Math.hypot(a[0] - own[0], a[2] - own[2]) - Math.hypot(b[0] - own[0], b[2] - own[2]))];
  return put(ctx, m, ways.find((p) => hidden(g, ...p)) ?? ways[1], group, false);
}
/** The nearest place to this one that nobody sees now, for somebody who is not of a wave. */
export function unseen(ctx: MissionContext, x: number, z: number, unit: UnitId = 'cavalry'): Vec3 {
  const g = host(ctx), own = free(ctx, { x, z, unit });
  return [own, ...DARK.map(([u, w]) => free(ctx, { x: u, z: w, unit }))].find((p) => hidden(g, ...p)) ?? free(ctx, { x: DARK[0][0], z: DARK[0][1], unit });
}
const key = (id: WaveId, n: number) => `wait/${id}/${n}`;
const slot = (ctx: MissionContext, id: number) => { const { army } = host(ctx).s, i = army.view.id.indexOf(id); return i >= 0 && i < army.view.count && army.hp[i] > 0 ? i : -1; };
function join(ctx: MissionContext, i: number, group: string) {
  const g = host(ctx), a = g.s.army;
  let code = a.groups.indexOf(group);
  if (code < 0) code = a.groups.push(group) - 1;
  a.group[i] = code;
  pose(g, i, 'join');
}
/** Outside the south gate, on his horse, from the first round on: there he can be seen looking. */
export const MOUNTS = { x: 13, z: 63 };
/** One of a wave, by his number in it. -1: he has already been let in, or he did not live to see it. */
export function call(ctx: MissionContext, id: WaveId, n: number): number {
  const c = ctx.counters, k = key(id, n), wave = WAVES[id] as Wave, m = wave.men(ctx)[n];
  if (!m || !mark(ctx, k + '/in')) return -1;
  if (c[k] === undefined) return arrive(ctx, m, wave.group);
  const i = slot(ctx, c[k]);
  if (i >= 0) join(ctx, i, wave.group);
  return i;
}
/** All of a wave, those who are still outside. */
export function letIn(ctx: MissionContext, id: WaveId) {
  mark(ctx, 'let/' + id);
  WAVES[id].men(ctx).forEach((_, n) => call(ctx, id, n));
}
/** Their turn does not come any more. They go home like everybody else. */
export function dismiss(ctx: MissionContext, before = 9, but?: string) {
  for (const [id, wave] of all) {
    if (wave.round >= before || wave.group === but || !mark(ctx, 'let/' + id)) continue;
    wave.men(ctx).forEach((_, n) => {
      const at = ctx.counters[key(id, n)], i = at === undefined || !mark(ctx, key(id, n) + '/in') ? -1 : slot(ctx, at);
      if (i >= 0) pose(host(ctx), i, 'flee');
    });
  }
}
/** Every tick of the evening, until it breaks: brings the next ones to their places, two at a time, where nobody looks. */
export function station(ctx: MissionContext) {
  const g = host(ctx), c = ctx.counters, { army } = g.s, round = c.round ?? 0;
  if (c.broken !== undefined) return;
  for (const [id, wave] of all) if (wave.after && c['let/' + id] === undefined && ctx.tick - (c['let/' + wave.after] ?? Infinity) >= HALF) letIn(ctx, id);
  if (round && ctx.tick % 3) return;
  // Staff the first two rounds before the first picture. The gates still
  // open on the same cues, including the second file of each group.
  const opening = ctx.tick <= 1;
  let looks = opening ? Infinity : round ? 2 : 6;
  if (round < 4 && c.champion === undefined && c['wait/champion'] === undefined) {
    const at = free(ctx, { ...MOUNTS, unit: 'cavalry' });
    if (hidden(g, ...at)) { mark(ctx, 'wait/champion'); ctx.act({ spawn: { unit: 'boss', boss: 'champion', role: 'mounted', at, group: 'champion', contingent: 'household', yaw: north, pose: 'guard', fixed: true } }); }
  }
  for (const [id, wave] of all) {
    if (wave.round < round || wave.round > (opening ? 2 : round + 1) || c['let/' + id] !== undefined) continue;
    const men = wave.men(ctx);
    let struck = false;
    for (let n = 0; n < men.length; n++) {
      const k = key(id, n);
      if (c[k] !== undefined) {
        // Whoever goes up to them, or hits one, has them all.
        const i = slot(ctx, c[k]);
        if (c[k + '/in'] === undefined && (i < 0 || army.hp[i] < army.max[i] || ctx.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - army.view.x[i], p.position[2] - army.view.z[i]) < 2.2))) struck = true;
        continue;
      }
      if (looks <= 0 || c[k + '/in'] !== undefined) continue;
      looks--;
      const at = free(ctx, men[n]);
      if (!opening && !hidden(g, ...at)) continue;
      c[k] = army.view.id[put(ctx, men[n], at, 'wait/' + wave.group, true)];
    }
    if (struck && wave.group !== 'r2') letIn(ctx, id);
  }
}
