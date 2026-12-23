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
export function scene(place: keyof typeof places, spots: Vec3[][]): Mission {
  const { mission, start, yaw, hour, contingent, day } = places[place];
  return {
    id: mission, day, start, yaw, contingent,
    weapons: ['carbine', 'pumpShotgun', 'knife'],
    areas: { lot: { center: start, radius: 60 } },
    setup: [{ weather: 'clear', hour }],
    objectives: [{
      id: 'fight', kind: 'survive', seconds: 100000,
      start: groups.flatMap((g, i) => g.units.map((unit, j): Action => ({ spawn: { unit, at: spots[i][j], fixed: true, pose: g.pose, group: 'g' + i, yaw: i } }))),
      // He can be hurt, and shows it, but he lives to the end of the film.
      update(ctx) { for (const p of ctx.players) { if (p.health > 0) p.health = Math.max(p.health, 62); p.reserve = 120; } },
    }],
  };
}
