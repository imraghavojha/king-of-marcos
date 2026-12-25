import type { Mission } from '../../src/sim/mission.ts';

const missions: Record<string, () => Promise<{ default: Mission }>> = {
  'yard': () => import('./yard/index.ts'),
  // Groups with an idea, one at a time.
  'yard-shields': () => import('./yard/groups.ts').then((m) => ({ default: m.shields })),
  'yard-drum': () => import('./yard/groups.ts').then((m) => ({ default: m.drum })),
  'yard-riders': () => import('./yard/groups.ts').then((m) => ({ default: m.riders })),
  'yard-engineers': () => import('./yard/groups.ts').then((m) => ({ default: m.engineers })),
  'yard-hooks': () => import('./yard/groups.ts').then((m) => ({ default: m.hooks })),
  'yard-archers': () => import('./yard/groups.ts').then((m) => ({ default: m.archers })),
  'yard-falcon': () => import('./yard/groups.ts').then((m) => ({ default: m.falcon })),
  'yard-smoke': () => import('./yard/groups.ts').then((m) => ({ default: m.smoke })),
  // One thing to try each, right where you stand. ?mission=yard-kick
  'yard-kick': () => import('./yard/stations.ts').then((m) => ({ default: m.kick })),
  'yard-drag': () => import('./yard/stations.ts').then((m) => ({ default: m.drag })),
  'yard-bottle': () => import('./yard/stations.ts').then((m) => ({ default: m.bottle })),
  'yard-phone': () => import('./yard/stations.ts').then((m) => ({ default: m.phone })),
  'yard-truck': () => import('./yard/stations.ts').then((m) => ({ default: m.truck })),
  'yard-corner': () => import('./yard/corner.ts').then((m) => ({ default: m.corner })),
  'yard-gust-court': () => import('./yard/gust.ts').then((m) => ({ default: m.inCourt })),
  'yard-gust-lot': () => import('./yard/gust.ts').then((m) => ({ default: m.inLot })),
  'yard-drive': () => import('./yard/drive.ts').then((m) => ({ default: m.drive })),
  'yard-road': () => import('./yard/road.ts').then((m) => ({ default: m.road })),
  'yard-hunted': () => import('./yard/hunted.ts').then((m) => ({ default: m.hunted })),
  'yard-deck': () => import('./yard/deck.ts').then((m) => ({ default: m.deck })),
  'yard-bodies': () => import('./yard/bodies.ts').then((m) => ({ default: m.bodies })),
  'yard-street': () => import('./yard/street.ts').then((m) => ({ default: m.street })),
  'yard-tower': () => import('./yard/tower.ts').then((m) => ({ default: m.tower_ })),
  'yard-hook': () => import('./yard/stations.ts').then((m) => ({ default: m.hook })),
  'yard-pot': () => import('./yard/stations.ts').then((m) => ({ default: m.pot })),
  // An army that learns: one answer each, and one with everything. ?mission=yard-habit-smoke
  'yard-habit-director': () => import('./yard/director.ts').then((m) => ({ default: m.director })),
  'yard-habit-spread': () => import('./yard/director.ts').then((m) => ({ default: m.spread })),
  'yard-habit-mantlet': () => import('./yard/director.ts').then((m) => ({ default: m.mantlet })),
  'yard-habit-smoke': () => import('./yard/director.ts').then((m) => ({ default: m.smoke })),
  'yard-habit-decoy': () => import('./yard/director.ts').then((m) => ({ default: m.decoy })),
  'yard-habit-watch': () => import('./yard/director.ts').then((m) => ({ default: m.watch })),
  'yard-habit-hounds': () => import('./yard/director.ts').then((m) => ({ default: m.hounds })),
  'yard-habit-indoors': () => import('./yard/director.ts').then((m) => ({ default: m.indoors })),
  'yard-habit-stakes': () => import('./yard/director.ts').then((m) => ({ default: m.stakes })),
  'yard-archivist': () => import('./yard/bosses.ts').then((m) => ({ default: m.archivistYard })),
  'yard-rider': () => import('./yard/bosses.ts').then((m) => ({ default: m.riderYard })),
  'yard-herald': () => import('./yard/bosses.ts').then((m) => ({ default: m.heraldYard })),
  'yard-escort': () => import('./yard/bosses.ts').then((m) => ({ default: m.escortYard })),
  'yard-champion': () => import('./yard/bosses.ts').then((m) => ({ default: m.championYard })),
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
