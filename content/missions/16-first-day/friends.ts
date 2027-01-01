import type { MissionContext, PersonKind } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import type { Campaign } from '../campaign.ts';
import { host, mark } from '../06-home-court/host.ts';
import { climbing } from './ladders.ts';

/** Everybody earlier missions set free, and where each of them stands. The stage draws them, this lets them hit something. */
export interface Friend { id: string; role: string; from?: keyof NonNullable<Campaign['freed']>; at: Vec3; bow?: boolean; /** On the heap of the breach he reaches down to somebody, and so many come before him. */ reaches?: number; kind?: PersonKind }
export const FRIENDS: Friend[] = [
  { id: 'cook', role: 'cook', from: 'kitchen', at: [-347.4, -3.7, 45.85] },
  { id: 'groundsman', role: 'mechanic', from: 'stadium', at: [-341.2, -3.7, 47.3], reaches: 2 },
  { id: 'guard', role: 'prisoner', from: 'court', at: [-321.4, -6.9, 39.4], reaches: 6, kind: 'prisoner' },
  { id: 'forward', role: 'neighbour', from: 'court', at: [-318.6, -4.3, 52], reaches: 5 },
  // The gate helpers wait by the foot of the north steps, on the open side of the rail.
  { id: 'swimmer', role: 'neighbour', from: 'river', at: [-315.65, -7.5, 35.9], reaches: 0 },
  { id: 'player1', role: 'owner', from: 'theatre', at: [-318.9, -4.3, 50.8], bow: true },
  { id: 'player2', role: 'student', from: 'theatre', at: [-318.2, -6.9, 55.4], bow: true, reaches: 3, kind: 'student' },
  { id: 'binder', role: 'roommate', from: 'binder', at: [-315.65, -7.5, 34.65], bow: true, reaches: 1, kind: 'student' },
];
/**
 * They come up behind the players, three times. The ways are measured on the ground of the Quad (steps, railings, the stallions, the houses), one for each of
 * them in the order of FRIENDS, without the place where he starts: on a straight line they ran through the corner of Evans and over its roof.
 */
export const WAYS: Vec3[][][] = [
  [
    [[-311, -7.64, 33.5], [-303.5, -7.47, 31.5], [-303, -8, 31.5], [-294.5, -8.2, 31], [-291, -9.07, 31]], // cook
    [[-309, -7.02, 37.5], [-308.5, -7.47, 37], [-303, -7.47, 38.5], [-302.5, -8, 38.5], [-294, -8.2, 34], [-293.5, -8.81, 33.5]], // groundsman
    [[-308.5, -7.8, 33], [-304.5, -7.47, 31.5], [-293, -8.84, 29.5], [-291, -9.11, 28.5]], // guard
    [[-309, -7.02, 37.5], [-308.5, -7.47, 37], [-303, -7.47, 38.5], [-302.5, -8, 38.5], [-292, -8.71, 37], [-288.5, -9.45, 33.5]], // forward
    [[-311.5, -7.6, 34], [-303.5, -7.47, 31.5], [-303, -8, 31.5], [-294, -8.68, 31.5], [-293.5, -8.75, 31]], // swimmer
    [[-309, -7.02, 37.5], [-308.5, -7.47, 37], [-303, -7.47, 38.5], [-302.5, -8, 38.5], [-293.5, -8.65, 36], [-288.5, -9.31, 31]], // player1
    [[-311, -7.64, 33.5], [-295, -8.2, 29], [-288.5, -9.33, 28.5]], // player2
    [[-309, -7.02, 37.5], [-308.5, -7.47, 37], [-303, -7.47, 38.5], [-302.5, -8, 38.5], [-293.5, -8.65, 36], [-291, -9.15, 33.5]], // binder
  ],
  // Three of them pass the lamp at (-285.1, 31.2): two south of it, one north.
  [
    [[-285, -9.54, 30.4], [-280, -9.65, 31], [-251.5, -9.95, 31], [-244.5, -10.09, 26.5]], // cook
    [[-276.5, -9.73, 32.5], [-245, -10.09, 29.5]], // groundsman
    [[-272.5, -9.79, 25], [-247, -10.07, 25.5]], // guard
    [[-247.5, -10.04, 30.5]], // forward
    [[-285, -9.54, 32], [-264, -9.96, 31.5], [-247, -10.1, 28]], // swimmer
    [[-285, -9.54, 30.6], [-281, -9.63, 31], [-257, -9.9, 31], [-249.5, -10.06, 28]], // player1
    [[-273, -9.78, 25], [-249.5, -10.03, 25.5]], // player2
    [[-250, -9.98, 30.5]], // binder
  ],
  [
    [[-203.5, -10.33, 21.5]], // cook
    [[-199, -10.24, 23]], // groundsman
    [[-204, -10.3, 19]], // guard
    [[-204, -10.29, 24]], // forward
    [[-232.5, -10.25, 23], [-206, -10.35, 22]], // swimmer
    [[-225, -10.27, 24], [-201.5, -10.27, 23]], // player1
    [[-201.5, -10.34, 20]], // player2
    [[-202, -10.24, 25.5]], // binder
  ],
];
export const here = (f: Friend, freed: Campaign['freed']) => !f.from || freed?.[f.from] !== false;
/** The four who pull somebody up in the breach. First those who are nowhere to be seen until then. Nobody hangs there without a hand: the groundsman's place is taken by whoever is left. */
export const helpers = (freed: Campaign['freed']) => FRIENDS.filter((f) => f.reaches !== undefined && here(f, freed)).sort((a, b) => a.reaches! - b.reaches!).slice(0, 4);
/** In the breach they stand on the heap, among the players. */
export const HEAP = -1;
/** Round the corner of Derrick and between the rail of its steps and the bronze stallions to the field side of the heap: this way they come whenever somebody could see them begin at its foot. */
export const CORNERED: Vec3[] = [[-305.8, -7.9, 24.8], [-305.8, -7.9, 31.3], [-307.2, -7.8, 32.6], [-307.2, -7.8, 37.6]];
const NORTH: Vec3[] = [[-311.2, -5.82, 46.35], [-310.4, -6.22, 46.4], [-309.8, -6.62, 45.6], [-309.1, -7.02, 46.3]];
/** Where each of them runs when the tower comes over: four of them stand under it or right beside it. The others stay where they are. On the top of the heap, at least two metres from where it lies. */
export const REFUGE = -2;
const SAFE: Record<string, Vec3> = { groundsman: [-312.9, -5.42, 45.5], forward: [-312.3, -5.42, 45.6], player1: [-312.2, -5.42, 43.9], binder: [-312.2, -5.42, 44.8], swimmer: [-313.7, -5.42, 38.3], player2: [-313.3, -5.42, 37.5] };
export function stands(f: Friend, step: number): Vec3 {
  if (step === REFUGE) return SAFE[f.id] ?? stands(f, HEAP);
  // Four at each end of it. The middle is for the players and for what they are looking at. In the south it goes down in steps, and they are on those.
  // At the other end the lens is up there behind the player while the tower falls, and one of them filled it with his face. There they are as far out as the heap goes, and down its steps.
  if (step === HEAP) { const k = FRIENDS.indexOf(f), outer = (k >> 1) % 2, back = k >> 2; return k % 2 ? NORTH[k >> 1] : [-314 + back * 1.3, outer ? -6.62 : -5.82, 36.8 - outer * 1.25]; }
  return step ? WAYS[step - 1][FRIENDS.indexOf(f)].at(-1)! : f.at;
}
/** Metres in a second. */
const RUNS = 3.8;
/**
 * Where he is, `ages` seconds after the start of each step (-1: not yet). Whoever is still on his way when the next one begins runs on, and never starts from
 * a place he has not reached. A step that was left out begins with the one after it.
 */
export function runs(f: Friend, ages: readonly number[], late: number): { at: Vec3; from?: Vec3; to?: Vec3 } {
  const k = FRIENDS.indexOf(f); let at = stands(f, REFUGE), free = Infinity;
  for (let n = 0; n < ages.length; n++) {
    const age = ages[n] >= 0 ? ages[n] : Math.max(...ages.slice(n)); if (age < 0) break;
    // Seconds he has had for this one: since it was called, or since he was through with the one before.
    let left = Math.min(age - late, free) * RUNS;
    if (left <= 0) return { at };
    for (const to of WAYS[n][k]) {
      const long = Math.hypot(to[0] - at[0], to[2] - at[2]);
      if (left < long) { const t = left / long; return { at: at.map((v, j) => v + (to[j] - v) * t) as Vec3, from: at, to }; }
      left -= long; at = to;
    }
    free = left / RUNS;
  }
  return { at };
}

/** One of the two on the walk turns and calls while the others cover the yard. */
export function beckon(id: string, freed: Campaign['freed'], seconds: number) {
  if (id !== (freed?.theatre === false ? 'forward' : 'player1') || seconds < 2) return 0;
  const t = (seconds - 2) % 6, turn = Math.max(0, Math.min(t, 4 - t, 1));
  return turn * turn * (3 - 2 * turn);
}

export function friends(c: MissionContext, freed: Campaign['freed']) {
  const g = host(c), { counters } = c, a = g.s.army, v = a.view;
  // As far as the first player who is still on his feet, once there is a way out.
  if (counters.open !== undefined && c.tick % 15 === 0) {
    const x = Math.max(...c.players.filter((p) => p.health > 0).map((p) => p.position[0]), -400);
    const step = x > -196 ? 3 : x > -244 ? 2 : x > -300 ? 1 : 0;
    if (step > (counters.friends ?? 0)) {
      counters.friends = step;
      if (mark(c, 'friends/' + step)) c.act({ signal: 'friends/' + step });
      g.s.people = g.s.people.filter((p) => !p.id.startsWith('breach/'));
    }
  }
  if (c.tick % 24 || counters.lamps === undefined) return;
  if (c.near('yard', 14)) counters.helped = c.tick;
  // The breath in the middle is for them as well.
  if (counters.seen !== undefined && c.tick - counters.seen < 5.2 * 30) return;
  const k = (counters.shooter = ((counters.shooter ?? -1) + 1) % FRIENDS.length), f = FRIENDS[k];
  if (!here(f, freed) || (c.id === 'breach' && !c.big && beckon(f.id, freed, c.elapsed))) return;
  const [x, y, z] = stands(f, counters.friends ?? (counters['breach/up'] === undefined ? 0 : counters['breach/falls'] === undefined ? HEAP : REFUGE)), eye = g.world.groundHeight(x, z, y + 1.5) + 1.5;
  let best = -1, near = 46 * 46;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || v.engine[i] || (a.passive[i] && !climbing(c, v.id[i])) || a.boss[i]) continue;
    // Whoever is at one of you is yours. They hold the places where you are not.
    if (k % 4 && c.near([v.x[i], v.y[i], v.z[i]], 13)) continue;
    // And whoever is on his way to one of you gets there: `fray.ts` says who.
    if (counters.open === undefined && c.tick - (counters['fray/' + v.id[i]] ?? -99) < 30) continue;
    const d = (v.x[i] - x) ** 2 + (v.z[i] - z) ** 2;
    if (d < near && !g.world.covered(x, eye, z, v.x[i], v.y[i] + 1.2, v.z[i])) [best, near] = [i, d];
  }
  if (best < 0) return;
  c.act({ signal: 'friend/' + f.id });
  // They are a cook and a swimmer. In the dark they hit nobody out in the field, and before the wall is decided that is where most of them are:
  // eight good shots emptied it before anybody arrived. At their own piece of wall every second shot is a good one.
  // Fifteen seconds without one of you, and it begins to give.
  // With three or four of you they take the far ones, or nobody ever gets to you.
  const luck = (g.random() % 6) + (counters.open === undefined && c.players.length > 2 ? 1 : 0);
  if (luck > (c.tick - (counters.helped ?? counters.lamps) < 15 * 30 || counters.open !== undefined ? 2 : 0) || (counters.open === undefined && near > 17 * 17)) return;
  const d = Math.sqrt(near) || 1;
  wound(g, best, f.bow ? 70 : 52, [((v.x[best] - x) / d) * 3, 1, ((v.z[best] - z) / d) * 3], 'bullet');
}
