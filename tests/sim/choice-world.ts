// A small town and a few helpers for the tests of habits and answers.
import type { CharacterId, Vec3 } from '../../src/shared/types.ts';
import type { Panel } from '../../src/shared/city.ts';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { combinations } from '../../src/sim/director.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, building, config, wall } from './arenas.ts';

export { Game };
export { wound, explode, hurt, shoot } from '../../src/sim/combat.ts';
export { limitOf, hunters, hidden } from '../../src/sim/director.ts';
export { HABITS } from '../../src/shared/habits.ts';
export { habitOf, habitsTick, taste, keep, recall, LESSON, memory } from '../../src/sim/habits.ts';
export { LEVELS } from '../../src/sim/difficulty.ts';
export { strength } from '../../src/sim/army.ts';
export { enlist } from '../../src/sim/population.ts';
export * from '../../src/sim/answers.ts';
export type Difficulty = 'easy' | 'regular' | 'hard';

/** Nine houses in a grid of streets, 100 m each way. Each has a door to the south, except the one in the middle. */
const panels: Panel[] = [];
for (const x of [-30, 0, 30])
  for (const z of [-30, 0, 30]) {
    const side = (at: Vec3, half: Vec3, more: Partial<Panel> = {}) => panels.push(wall(at, half, { health: 1e9, ...more }));
    side([x, 1.5, z - 7], [7, 1.5, 0.1]);
    side([x - 7, 1.5, z], [0.1, 1.5, 7]);
    side([x + 7, 1.5, z], [0.1, 1.5, 7]);
    side([x, 1.5, z + 7], [7, 1.5, 0.1], x || z ? { opening: [-1, -1.5, 1, 1.2] } : {});
    side([x, 0.05, z], [7, 0.05, 7], { kind: 'floor' });
    side([x, 3.1, z], [7, 0.1, 7], { kind: 'roof' });
  }
/** Up to the roof of the house in the south-west, along its wall. Without it nobody can follow anybody up there. */
const stairs: Panel[] = Array.from({ length: 16 }, (_, n) => wall([-22.2, (n + 1) * 0.1, 32 - n * 0.32], [0.8, (n + 1) * 0.1, 0.16], { health: 1e9, kind: 'stair' }));
stairs.push(wall([-22.2, 3.1, 25.5], [0.8, 0.1, 1.5], { health: 1e9, kind: 'floor' }));
export const areas: Mission['areas'] = {
  town: polygon([[-50, -50], [50, -50], [50, 50], [-50, 50]], 1.5, 3),
  gate: { center: [45, 0, -45], radius: 4 },
};
export interface TownOptions {
  players?: number;
  seed?: number;
  difficulty?: Difficulty;
  start?: Vec3;
  act?: Partial<Act>;
  mission?: Partial<Mission>;
  habits?: (readonly number[] | undefined)[];
  /** Stairs to one of the roofs. */
  stairs?: boolean;
}
/** The director's own groups of ordinary men and nothing else, unless `act` says otherwise: not those with a plan of
 * their own from groups/, whatever is registered there. For them write `bands: undefined`. */
export function town({ players = 1, seed = 1, difficulty = 'regular', start = [-15, 0, 15], act = {}, mission = {}, habits = [], stairs: up = false }: TownOptions = {}, truck = false) {
  const c = config(seed, players),
    pressure = { limit: 12, mobs: false, specials: false, ...act.pressure };
  if (!('bands' in pressure)) pressure.bands = (pressure.mix ?? combinations).map((m) => m.id);
  const g = new Game(
    { ...c, difficulty, players: c.players.map((p, i) => ({ ...p, habits: habits[i] })) },
    {
      mission: arena({ start, areas, ...mission, acts: [{ id: 'town', region: ['town'], beacon: 'gate', population: [], quiet: true, done: () => false, ...act, pressure }] }),
      buildings: [building(...panels, ...(up ? stairs : []))],
      capacity: 1500,
    },
  );
  // Quiet, so that nobody lives in these streets, and then the director after all.
  g.s.acts.filled[0] = true;
  g.s.director.enabled = true;
  if (truck) g.runtime.act({ vehicle: 'pickup', at: [-15, 0, -15], tag: 'truck' });
  return g;
}
export const member = (id: number, habits?: readonly number[]) => ({ id, character: 'aadin' as CharacterId, name: '', habits });
/** Plays so many ticks. Nobody dies, unless `mortal`. */
export function run(g: Game, ticks: number, each?: (events: ReturnType<Game['tick']>['events']) => unknown, mortal = false) {
  for (let t = 0; t < ticks; t++) {
    const { events } = g.tick();
    if (!mortal) for (const p of g.s.players) p.health = 100;
    if (each?.(events) === false) return;
  }
}
/** Somebody who defends himself: one man every so many ticks, the closest first. Returns the man's slot. */
export function defend(g: Game, every = 40, reach = 40, who = 0) {
  const p = g.s.players[who],
    v = g.s.army.view;
  if (!p || g.s.time % every) return -1;
  let best = -1,
    d = reach;
  for (let i = 0; i < v.count; i++) {
    const r = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
    if (g.s.army.hp[i] > 0 && !v.pose[i] && r < d) {
      d = r;
      best = i;
    }
  }
  if (best >= 0) wound(g, best, 999, [0, 0, 0], 'bullet');
  return best;
}
/**
 * Does something at the beginning of the next tick, as a weapon does. Whatever happens between two ticks is not heard
 * by anybody: the list of events starts empty.
 */
export function inside(g: Game, what: () => void) {
  const kit = g.s.kit[0],
    { frame } = kit;
  Object.defineProperty(kit, 'frame', {
    configurable: true,
    enumerable: true,
    get() {
      Object.defineProperty(kit, 'frame', { value: frame, writable: true, configurable: true, enumerable: true });
      what();
      return frame;
    },
  });
}
