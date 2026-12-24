import type { Mission } from '../../../src/sim/index.ts';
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
export function scene(place: keyof typeof places, spots: Vec3[][], men = groups): Mission {
  const { mission, start, yaw, hour, contingent, day } = places[place];
  return {
    id: mission, day, start, yaw: men === flood || men === breach || men === watch || men === pair ? -1.45 : yaw, contingent,
    weapons: ['carbine', 'pumpShotgun', 'knife'],
    areas: { lot: { center: start, radius: 60 } },
    setup: [{ weather: 'clear', hour }],
    objectives: [{
      id: 'fight', kind: 'survive', seconds: 100000,
      triggers: men === breach ? [{ after: 1, actions: [{ herd: 'host', way: [[start[0] - 40, start[1], start[2] - 6]], press: true, pace: 1.1, width: 15 }] }] : men === flood ? [{ after: 2, actions: [{ herd: 'runners', way: [[start[0] + 6, start[1], start[2] - 5], [start[0] - 30, start[1], start[2] - 6], [start[0] - 62, start[1], start[2] - 8]], width: 9 }] }] : [],
      start: men === pair ? beside(start) : men === watch ? watching(start) : men === breach ? pressing(start) : men === flood ? running(start) : men.flatMap((g, i) => g.units.map((unit, j): Action => ({ spawn: { unit, at: spots[i][j], fixed: true, pose: g.pose, group: 'g' + i, yaw: i } }))),
      // He can be hurt, and shows it, but he lives to the end of the film.
      update(ctx) { for (const p of ctx.players) { if (p.health > 0) p.health = Math.max(p.health, 50); p.reserve = 120; }
        if (men === watch && ctx.tick > 240) for (const p of ctx.players) { p.position = [start[0], start[1] + 5, start[2]]; p.velocity = [0, 0, 0]; }
        if (men === watch) for (const s of [(ctx as unknown as { g: { s: { army: { calm: Uint8Array } } } }).g.s.army]) s.calm.fill(1); },
    }],
  };
}
