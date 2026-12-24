import { duo, tell } from '../../../src/sim/duo.ts';
import { enlist } from '../../../src/sim/population.ts';
import { pastimes, perform } from '../../../src/sim/pastime.ts';
import type { Game, Mission } from '../../../src/sim/index.ts';
import type { Action } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';

/** Sixty men against one player at two real places. The spots were found by run.ts on walkable ground. */
export const places = {
  arba: { mission: '01-quiet-hours', start: [3500.25, -32.6, -304] as Vec3, yaw: 0.8, hour: 7.6, contingent: 'redBoar' as const, day: 2 },
  square: { mission: '10-epiphany', start: [-184, -25, 686] as Vec3, yaw: 3.1, hour: 15, contingent: 'pilgrims' as const, day: 8 },
};
export const groups: { units: UnitId[]; pose?: 'guard' | 'talk' }[] = [
  { units: [...Array<UnitId>(8).fill('manAtArms'), ...Array<UnitId>(5).fill('spearman'), 'sergeant'], pose: 'guard' },
  { units: [...Array<UnitId>(10).fill('levy'), 'bearer', 'priest'], pose: 'talk' },
  { units: [...Array<UnitId>(3).fill('crossbowman'), 'manAtArms', 'manAtArms'] },
  { units: [...Array<UnitId>(8).fill('levy'), 'penitent', 'penitent', 'penitent'] },
  { units: ['knight', 'knight', 'spearman', 'spearman', 'spearman', 'spearman', 'levy', 'levy', 'levy', 'levy'] },
  { units: ['cavalry', 'cavalry', 'dog', 'dog', 'levy', 'levy', 'levy', 'levy'] },
];
const many = (unit: UnitId, n: number) => Array<UnitId>(n).fill(unit);
/** A hundred and fifty. One officer for every twenty or thirty. */
export const host: typeof groups = [
  { units: ['sergeant', ...many('manAtArms', 9), ...many('spearman', 9)], pose: 'guard' },
  { units: ['bearer', ...many('levy', 20), 'priest', ...many('penitent', 3)], pose: 'talk' },
  { units: ['sergeant', ...many('levy', 14), ...many('spearman', 10)] },
  { units: ['bearer', ...many('knight', 5), ...many('manAtArms', 8), ...many('levy', 10)] },
  { units: ['sergeant', ...many('crossbowman', 5), ...many('levy', 12), 'drummer'] },
  { units: [...many('cavalry', 3), ...many('dog', 3), ...many('levy', 12), 'bearer', ...many('spearman', 6)] },
  { units: [...many('levy', 14), 'sergeant', ...many('penitent', 3)] },
];
/** Two hundred and sixty who only want to get away, straight through the player, and a hundred who press after them. */
export const flood: typeof groups = [];
const running = (at: Vec3): Action[] => [
  { spawn: { unit: 'levy', count: 200, at: [at[0] + 34, at[1] + 1, at[2] - 6], fixed: true, pose: 'talk', group: 'runners', yaw: Math.PI / 2 } },
  { spawn: { unit: 'spearman', count: 60, at: [at[0] + 44, at[1] + 1, at[2] - 6], fixed: true, pose: 'talk', group: 'runners', yaw: Math.PI / 2 } },
];
/** Nine hundred press down the street, body against body, and a dozen fight in front of them. */
export const breach: typeof groups = [];
/** Two contingents side by side, the same men: the household on the left, Saint Orsola on the right. */
export const pair: typeof groups = [];
const beside = (at: Vec3): Action[] => (['household', 'orsola'] as const).flatMap((contingent, n) =>
  ([['manAtArms', 5], ['spearman', 4], ['levy', 5], ['sergeant', 1]] as const).map(([unit, count], i): Action => ({ spawn: { unit, count, contingent, at: [at[0] + 22 + i * 1.4, at[1] + 1, at[2] - 5 + (n ? -7 : 5)], fixed: true, group: contingent, yaw: Math.PI / 2 } })));
/** Four who have had enough, one after the other: begs, hands up, plays dead, helps a friend. The player only looks. */
export const plea: typeof groups = [];
/** A dozen who watch the roofs, and a player held five metres above the street. */
export const watch: typeof groups = [];
const watching = (at: Vec3): Action[] => [
  ...(['manAtArms', 'spearman', 'crossbowman', 'levy'] as const).map((unit, i): Action => ({ spawn: { unit, count: 3, at: [at[0] + 8 + i * 1.6, at[1] + 1, at[2] - 3 + i * 1.2], fixed: true, pose: 'guard', group: 'watch', yaw: Math.PI / 2 } })),
  { orders: 'watch', apart: true, lookUp: 9 },
];
const pressing = (at: Vec3): Action[] => [
  ...(['manAtArms', 'levy', 'spearman', 'levy', 'manAtArms', 'levy'] as const).map((unit, i): Action => ({ spawn: { unit, count: 150, at: [at[0] + 9 + i * 4.8, at[1] + 1, at[2] - 5], fixed: true, pose: 'guard', group: 'host', yaw: Math.PI / 2 } })),
  { spawn: { unit: 'bearer', count: 5, at: [at[0] + 14, at[1] + 1, at[2] - 5], fixed: true, pose: 'guard', group: 'host', yaw: Math.PI / 2 } },
  ...(['manAtArms', 'levy', 'spearman'] as const).map((unit, i): Action => ({ spawn: { unit, count: 4, at: [at[0] + 6, at[1] + 1, at[2] - 8 + i * 4], fixed: true, yaw: Math.PI / 2 } })),
];
/** When each comes, how far away he stands, and what brings him to it. */
const ACTS = [
  { at: 2, far: 4.2, side: 1.1, contingent: 'pilgrims', unit: 'levy', kind: 'beg' },
  { at: 13, far: 15, side: 1.6, contingent: 'redBoar', unit: 'spearman', kind: 'drops' },
  { at: 25, far: 5, side: 1.7, contingent: 'redBoar', unit: 'manAtArms', kind: 'dead' },
  { at: 40, far: 5, side: 1.5, contingent: 'orsola', unit: 'manAtArms', kind: 'helps' },
] as const;
/** What they do while they wait: a fire, a car, a chest, a quarrel, a friend who fell, one after the other. He walks up to each and is not noticed. */
export const waiting: typeof groups = [];
/** Both of them, 52 s and 54 s: a turn at the GPU is rare. */
export const quiet: typeof groups = [];
const WAITS = ['fire', 'argue', 'chest', 'fallen', 'dice', 'pray', 'bet', 'kick'] as const;
function idling(g: Game, from: Vec3, since = 0) {
  const { s } = g, a = s.army, v = a.view, p = s.players[0];
  p.position = [...from]; p.velocity = [0, 0, 0];
  // Nine seconds each, and the last one as long as it takes.
  const n = Math.min(WAITS.length - 1, Math.floor((s.time - since) / 270)), t = s.time - since - n * 270, what = WAITS[n], pair = what === 'bet' || what === 'kick';
  // Nobody sees him, and nobody hears him.
  a.wits.fill(0);
  if (t === 0) {
    for (let i = 0; i < v.count; i++) { if (a.hp[i] > 0) g.runtime.retire(v.id[i]); v.x[i] = from[0] - 400; }
    s.acts.squads.length = 0;
  }
  if (t === 2) {
    const units: Action[] = [], count = pair ? 2 : what === 'fire' || what === 'pray' ? 4 : 3,
      // To the right of him, and nobody between him and what they do.
      spots = count === 4 ? [[4, 0], [5.4, 1.4], [4, 2.8], [5, 2.4]] : [[4, 0.8], [4, 2.3], [6.2, 1.5]],
      // Whoever is at peace stands where he was put, in the air as well.
      on = (x: number, z: number): Vec3 => [x, g.world.groundHeight(x, z, from[1] + 0.6), z];
    for (let k = 0; k < count; k++) units.push({ spawn: { unit: (pair ? (['spearman', 'spearman'] as const) : (['levy', 'spearman', 'manAtArms', 'levy', 'priest'] as const))[k], contingent: what === 'pray' ? 'pilgrims' : what === 'dice' ? 'redBoar' : 'household', at: pair ? on(from[0] + 3.8, from[2] + 0.5 + k * 2.3) : on(from[0] + spots[k][0] + (what === 'chest' ? 1.8 : 0), from[2] + spots[k][1]), fixed: true, pose: pair ? 'guard' : what === 'chest' ? 'work' : 'talk', group: 'fight/waits', ...(pair && { yaw: Math.PI / 2 }) } });
    if (what === 'fallen') units.push({ spawn: { unit: 'manAtArms', contingent: 'household', at: on(from[0] + 3.4, from[2] + 1.6), fixed: true, pose: 'guard', group: 'dead' } });
    const first = v.count;
    units.forEach((u) => g.runtime.act(u));
    if (what === 'fallen') { a.hp[v.count - 1] = 0; v.anim[v.count - 1] = 11; }
    if (pair) tell(g, what, what, first, first + 1, Math.PI / 2);
    else enlist(g, first, 0, { count });
  }
  // This one and no other.
  if (pair) {
    // He has slept for six seconds, and that will do.
    if (what === 'kick' && t === 180) (s as unknown as { duos: Record<string, { at: number }> }).duos[what].at -= 700;
    if (t > 2) duo(g, what);
    return;
  }
  if (t === 6) perform(g, s.acts.squads[0], what);
  // This mission has no acts, and so nobody else asks for it.
  if (t > 6) pastimes(g);
}
function pleading(g: Game, from: Vec3, _ = 0) {
  const { s } = g, a = s.army, p = s.players[0];
  p.position = [...from]; p.velocity = [0, 0, 0];
  s.kit[0].fireTick = s.time - 5;
  if (s.time < 30) s.mercy.next = 1e9;
  for (const act of ACTS) {
    const t = s.time - act.at * 30, x = from[0] + act.far, z = from[2] - act.far * 0.12 + act.side;
    if (t === 0) {
      for (let i = 0; i < a.view.count; i++) { if (a.hp[i] > 0) g.runtime.retire(a.view.id[i]); a.view.x[i] = from[0] - 400; }
      Object.assign(s.mercy, { slot: -1, friend: -1, kind: '', leaves: 0, next: 1e9 });
      g.runtime.act({ spawn: { unit: act.unit, count: act.kind === 'helps' ? 2 : 1, contingent: act.contingent, at: [x, from[1] + 1, z], fixed: true, group: 'plea', yaw: Math.PI / 2 } } as Action);
    }
    if (t < 1 || t > 75) continue;
    // Until it begins he stands there, armed, and is a threat.
    if (s.mercy.slot >= 0) continue;
    for (let i = 0, n = 0; i < a.view.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      a.delay[i] = 60; a.wind[i] = a.cast[i] = 0; a.view.x[i] = x + n * 1.2; a.view.z[i] = z + n * 1.6;
      if (t > 40) {
        s.mercy.next = 0; a.morale[i] = act.kind === 'helps' && n ? 60 : 5;
        if (act.kind === 'beg') a.hp[i] = a.max[i] * 0.4;
        if (act.kind === 'dead') { a.hp[i] = a.max[i] * 0.4; a.stun[i] = 12; }
        if (act.kind === 'helps' && !n) { a.maimed[i] |= 17; a.kneeUntil[i] = s.time + 900; }
      }
      n++;
    }
  }
}
export function scene(place: keyof typeof places, spots: Vec3[][], men = groups): Mission {
  const { mission, start, yaw, hour, contingent, day } = places[place];
  return {
    id: mission, day, start, yaw: men === flood || men === breach || men === watch || men === pair || men === plea || men === waiting || men === quiet ? -1.45 : yaw, contingent,
    weapons: ['carbine', 'pumpShotgun', 'knife'],
    areas: { lot: { center: start, radius: 60 } },
    setup: [{ weather: 'clear', hour }],
    objectives: [{
      id: 'fight', kind: 'survive', seconds: 100000,
      triggers: men === breach ? [{ after: 1, actions: [{ herd: 'host', way: [[start[0] - 40, start[1], start[2] - 6]], press: true, pace: 1.1, width: 15 }] }] : men === flood ? [{ after: 2, actions: [{ herd: 'runners', way: [[start[0] + 6, start[1], start[2] - 5], [start[0] - 30, start[1], start[2] - 6], [start[0] - 62, start[1], start[2] - 8]], width: 9 }] }] : [],
      start: men === plea || men === waiting || men === quiet ? [] : men === pair ? beside(start) : men === watch ? watching(start) : men === breach ? pressing(start) : men === flood ? running(start) : men.flatMap((g, i) => g.units.map((unit, j): Action => ({ spawn: { unit, at: spots[i][j], fixed: true, pose: g.pose, group: 'g' + i, yaw: i } }))),
      // He can be hurt, and shows it, but he lives to the end of the film.
      update(ctx) { for (const p of ctx.players) { if (p.health > 0) p.health = Math.max(p.health, 50); p.reserve = 120; }
        if (men === plea) pleading((ctx as unknown as { g: Game }).g, start);
        if (men === quiet) (ctx.tick < 1560 ? pleading : idling)((ctx as unknown as { g: Game }).g, start, 1560);
        if (men === waiting) idling((ctx as unknown as { g: Game }).g, start);
        if (men === watch && ctx.tick > 240) for (const p of ctx.players) { p.position = [start[0], start[1] + 5, start[2]]; p.velocity = [0, 0, 0]; }
        if (men === watch) for (const s of [(ctx as unknown as { g: { s: { army: { calm: Uint8Array } } } }).g.s.army]) s.calm.fill(1); },
    }],
  };
}
