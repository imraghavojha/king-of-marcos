import type { Mission, Pressure } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The training yard for a director that learns: ?mission=yard-spread and so on. Needs the hooks of src/sim/choice/hooks/.
// In each one the army has already heard of one habit of yours. The first group, after about ten seconds, is an ordinary
// one. The answer comes with the second, after half a minute. After three groups it tries something else. None of this is ever shown to players.
//
// The streets around the flats, with ways in from all sides. A few of them live there, as in any mission.

const START: Vec3 = [3540, -32.1, -341];
/** In the order of HABITS in src/sim/habits.ts. */
const heard = (n: number) => Array.from({ length: 8 }, (_, i) => (i === n ? 95 : 0));

const station = (id: string, goal: string, habits: number[], pressure: Pressure = {}, more: Partial<Mission> = {}): Mission => ({
  id: 'yard-' + id, start: START, yaw: 0, day: 9,
  weapons: ['carbine', 'pistol', 'pumpShotgun', 'huntingRifle', 'grenadeLauncher', 'knife'],
  areas: { here: { center: [3525, -28, -325], radius: 95, height: 14 }, away: { center: [3600, -32.5, -360], radius: 5 }, cell: { center: [3510, -32.1, -345], radius: 2 } },
  objectives: [],
  acts: [{
    id, goal, region: ['here'], beacon: 'away',
    pressure: { limit: 11, every: [12, 18], rest: [18, 26], mobs: false, specials: false, ...pressure },
    done: () => false,
  }],
  ...more,
  setup: [{ weather: 'clear', hour: 11 }, ...(more.setup ?? [])],
  // Until hooks/05-mission.patch is in, the type of missions does not know this one.
  ...({ habits } as object),
});

/** You throw grenades. They keep four metres apart, so take the rifle. */
export const spread = station('spread', 'Pick them off', heard(1));
/** You shoot from far away. A wall of planks on wheels comes first. Go round it. */
export const mantlet = station('mantlet', 'Go around the planks', heard(2));
/** You stand still. Pots fly, and then smoke. Leave, and look where they storm. */
export const smoke = station('smoke', 'Get out of there', heard(3));
/** You shoot officers. Shoot the one in the coat, then the one who is still shouting. */
export const decoy = station('decoy', 'Find the real officer', heard(5));
/** You are always on a roof. Two crossbows look up. Come down on the other side. */
export const watch = station('watch', 'Get down from there', heard(0));
/** You run past them. Dogs and spears stand on the way to the marker. Take another one. */
export const hounds = station('hounds', 'Get to the marker', heard(4));
/** You never leave the truck. Spears stand across the road. Get out and come from the side. */
export const stakes = station('stakes', 'Drive to the marker', heard(6), {}, { setup: [{ vehicle: 'pickup', tag: 'truck', at: [3544, -32.1, -341] }] });

/** You fight from inside. They go for the door, not for you, and bar it. Take the window behind them. */
export const indoors = station('indoors', 'Get out of there', heard(7), {}, { start: [3520.5, -31.9, -348.5] });

/** Everything at once, without a habit: play as you like for ten minutes and see what they make of you. A truck they want
 * to burn, a crate they want to carry off, and a man of theirs in the yard they come to free. */
export const director = station('director', 'Hold out', heard(-1), {
  limit: 14, mobs: true, specials: true,
  things: { free: 'cell' },
}, { setup: [{ vehicle: 'pickup', tag: 'truck', at: [3552, -32.1, -352] }, { reward: 'ammo', at: [3528, -32.1, -352] }, { reward: 'heal', at: [3530, -32.1, -352] }] });
