import type { Mission } from '../../src/sim/mission.ts';

const missions: Record<string, () => Promise<{ default: Mission }>> = {
  'yard': () => import('./yard/index.ts'),
  // One thing to try each, right where you stand. ?mission=yard-kick
  'yard-kick': () => import('./yard/stations.ts').then((m) => ({ default: m.kick })),
  'yard-drag': () => import('./yard/stations.ts').then((m) => ({ default: m.drag })),
  'yard-bottle': () => import('./yard/stations.ts').then((m) => ({ default: m.bottle })),
  'yard-phone': () => import('./yard/stations.ts').then((m) => ({ default: m.phone })),
  'yard-truck': () => import('./yard/stations.ts').then((m) => ({ default: m.truck })),
  'yard-corner': () => import('./yard/corner.ts').then((m) => ({ default: m.corner })),
  'yard-deck': () => import('./yard/deck.ts').then((m) => ({ default: m.deck })),
  'yard-tower': () => import('./yard/tower.ts').then((m) => ({ default: m.tower_ })),
  'yard-hook': () => import('./yard/stations.ts').then((m) => ({ default: m.hook })),
  'yard-pot': () => import('./yard/stations.ts').then((m) => ({ default: m.pot })),
  '01-quiet-hours': () => import('./01-quiet-hours/index.ts'),
  '02-toll-road': () => import('./02-toll-road/index.ts'),
  '03-dine-in': () => import('./03-dine-in/index.ts'),
  '04-new-year': () => import('./04-new-year/index.ts'),
  '05-still-water': () => import('./05-still-water/index.ts'),
  '06-home-court': () => import('./06-home-court/index.ts'),
  '07-high-water': () => import('./07-high-water/index.ts'),
  '08-command-performance': () => import('./08-command-performance/index.ts'),
  '09-top-down': () => import('./09-top-down/index.ts'),
  '10-epiphany': () => import('./10-epiphany/index.ts'),
  '11-last-mile': () => import('./11-last-mile/index.ts'),
  '12-quiet-floor': () => import('./12-quiet-floor/index.ts'),
  '13-bus-loop': () => import('./13-bus-loop/index.ts'),
  '14-office-hours': () => import('./14-office-hours/index.ts'),
  '15-open-gym': () => import('./15-open-gym/index.ts'),
  '16-first-day': () => import('./16-first-day/index.ts'),
};

/** Campaign order. The yard is for testing only. */
export const CAMPAIGN = Object.keys(missions).filter((id) => !id.startsWith('yard'));

/** `explore:area,hour,weather` is a part of town without a goal, see explore.ts.
 * `walk:x,y,z` drops the player anywhere with nobody around, for looking at places and testing doors and stairs. */
export async function loadMission(id: string): Promise<Mission> {
  const load = missions[id];
  if (load) return (await load()).default;
  if (id.startsWith('explore:')) return (await import('./explore.ts')).explore(id);
  const [x, y, z] = id.startsWith('walk:') ? id.slice(5).split(',').map(Number) : [0, 0, 0];
  return { id, start: [x || 0, y || 0, z || 0], areas: {}, objectives: [] };
}
