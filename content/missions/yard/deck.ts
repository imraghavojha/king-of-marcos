import type { CourseDef } from '../../../src/shared/course.ts';
import type { Action, Mission } from '../../../src/sim/mission.ts';
import { polygon } from '../../../src/sim/region.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The second example of a big moment: the road breaks under a truck. It hangs nose down over the edge, he climbs out of
// the cab, over the bed and up the hanging slab under fire, and somebody takes his hand as the truck lets go. After the
// train in Uncharted 2. Never shown to players. ?mission=yard-deck

/** The torn edge of the road, on the ground below it. Everything below is in metres from here. */
const EDGE: Vec3 = [1436, -37.1, -250], HIGH = 19, LONG = 16, FAR = -23;
const at = (x: number, y: number, z: number): Vec3 => [EDGE[0] + x, EDGE[1] + y, EDGE[2] + z];
const pillars = (...z: number[]) => z.flatMap((k) => [-3, 3].map((x) => ({ at: [x, -HIGH / 2 - 0.9, k] as Vec3, half: [0.6, HIGH / 2 - 0.4, 0.6] as Vec3 })));

const course: CourseDef = {
  pit: EDGE[1] + 3,
  pieces: [
    {
      id: 'near', at: at(0, HIGH, 0), keys: [],
      blocks: [{ at: [0, -0.5, 18], half: [5, 0.5, 18], look: 'road', surface: 'asphalt', torn: ['z0'] }, ...pillars(6, 20, 33)],
      cues: [{ t: 0, what: 'creak', at: [0, -1, 1], energy: 0.6 }, { t: 0.5, what: 'crack', at: [-2, 0, -1], energy: 0.4 }],
    },
    {
      id: 'span', at: at(0, HIGH, 0),
      blocks: [{ at: [0, -0.5, -LONG / 2], half: [5, 0.5, LONG / 2], look: 'road', surface: 'asphalt', torn: ['z0', 'z1'] }],
      // It drops a hand's breadth, holds for a breath, and goes. Later it slips once more.
      keys: [
        { t: 0.35, turn: [0, -0.15, 0.02], ease: 'slam' }, { t: 1.25, turn: [0, -0.18, 0.02], ease: 'linear' }, { t: 2.1, turn: [0, -0.98, -0.03], ease: 'slam' },
        { t: 7.4, turn: [0, -1, -0.03], ease: 'linear' }, { t: 7.8, turn: [0.02, -1.13, 0.03], ease: 'slam' }, { t: 15, turn: [0.02, -1.22, 0.03], ease: 'linear' },
      ],
      cues: [
        { t: 0.25, what: 'hit', at: [0, 0, -1], energy: 0.7 }, { t: 1.25, what: 'crack', at: [2, 0, 0], energy: 0.6 }, { t: 1.95, what: 'hit', at: [0, 0, -2], energy: 1 }, { t: 3.6, what: 'creak', at: [0, 0, -1], energy: 0.6 },
        { t: 5.6, what: 'crack', at: [-3, 0, -0.5], energy: 0.4 }, { t: 7.7, what: 'hit', at: [0, 0, -0.5], energy: 0.9 }, { t: 10, what: 'creak', at: [0, 0, -1], energy: 0.7 },
      ],
      // What breaks loose above him comes past.
      loose: [
        { model: 'barrel', at: [-1.5, 0, -1.6], half: [0.28, 0.44, 0.28], grip: 0.99 }, { model: 'barrel', at: [2.1, 0, -1.2], half: [0.28, 0.44, 0.28], grip: 1.05 }, { model: 'crate', at: [-2.6, 0, -2.4], half: [0.4, 0.4, 0.4], grip: 0.6 },
        { model: 'crate', at: [3.2, 0, -3.1], half: [0.4, 0.4, 0.4], grip: 0.8 }, { model: 'barrel', at: [1.9, 0, -0.7], half: [0.28, 0.44, 0.28], grip: 1.142 }, { model: 'crate', at: [-1.7, 0, -2.2], half: [0.4, 0.4, 0.4], grip: 1.16 }, { model: 'barrel', at: [-2.9, 0, -0.9], half: [0.28, 0.44, 0.28], grip: 1.18 }, { model: 'crate', at: [3.3, 0, -1.6], half: [0.4, 0.4, 0.4], grip: 1.2 },
        { model: 'chunk', at: [0.9, 0, -0.8], half: [0.1, 0.1, 0.1], grip: 0.97 }, { model: 'chunk', at: [-0.6, 0, -1], half: [0.1, 0.1, 0.1], grip: 1.06 },
      ],
      then: { keys: [{ t: 0.5, turn: [0.02, -1.4, 0.03], move: [0, -0.4, 0], ease: 'fall' }, { t: 2.1, turn: [0.1, -1.7, 0.1], move: [0, -HIGH + 1, -1], ease: 'fall' }], cues: [{ t: 0.05, what: 'crack', at: [0, 0, 0], energy: 1 }, { t: 2, what: 'hit', at: [0, 0, -LONG], energy: 1 }, { t: 2.1, what: 'break', at: [0, 0, -8], energy: 1 }] },
    },
    {
      // Caught by its rear axle in the torn steel.
      id: 'truck', on: 'span', vehicle: 'truck', aboard: 'cab', at: [0.5, 0.05, -10.6], blocks: [],
      keys: [{ t: 1.4 }, { t: 2.3, move: [0, 0, -0.9], turn: [0.05, 0, 0.03], ease: 'slam' }, { t: 7.45, move: [0, 0, -0.95], turn: [0.05, 0, 0.03], ease: 'linear' }, { t: 7.9, move: [0.25, 0, -2.1], turn: [0.16, -0.05, 0.02], ease: 'slam' }],
      cues: [{ t: 2.2, what: 'hit', at: [0, 0.6, -2.3], energy: 0.6 }, { t: 7.8, what: 'hit', at: [0, 0.3, 2.2], energy: 0.6 }],
      then: { keys: [{ t: 0.7, move: [0.4, 0.2, -5.5], turn: [0.3, -0.15, 0.1], ease: 'fall' }, { t: 1.9, move: [0.8, 1.5, -17], turn: [0.6, -1.3, 0.5], ease: 'linear' }], cues: [{ t: 0.05, what: 'crack', at: [0, 0.3, 2.2], energy: 0.7 }, { t: 1.75, what: 'hit', at: [0, 0, 0], energy: 1 }] },
    },
    // Where it ends: on its nose against a pillar of the other side. The same truck, so it takes over from the piece above.
    { id: 'wreck', late: true, vehicle: 'truck', at: at(-1.6, 3.2, FAR - 4.4), yaw: 0.35, blocks: [], keys: [{ t: 0.01, turn: [0, -0.98, 0.16] }, { t: 1.6, turn: [0, -0.93, 0.2], ease: 'slam' }] },
    {
      id: 'far', at: at(0, HIGH, FAR), keys: [],
      blocks: [{ at: [0, -0.5, -13], half: [5, 0.5, 13], look: 'road', surface: 'asphalt', torn: ['z1'] }, ...pillars(-6, -20), { at: [-2.4, 0.5, -3.4], half: [1.7, 0.5, 0.35], look: 'wood', surface: 'wood' }, { at: [2.4, 0.5, -3.7], half: [1.7, 0.5, 0.35], look: 'wood', surface: 'wood' }],
    },
  ],
  edges: [{ id: 'lip', on: 'near', a: [-4.6, 0, 0], b: [4.6, 0, 0], out: [0, -1], hand: 'aadin' }],
  lines: [
    // From the seat through the rear window, over the bed to the tailgate, and on up the road that is now a wall.
    { id: 'cab', kind: 'climb', on: 'truck', out: [0, -1], points: [[-0.4, 0.05, 0.1], [-0.35, 0.6, 0.6], [-0.3, 1, 0.95], [-0.1, 0.95, 1.5], [0, 0.95, 2.4], [0, 0.35, 2.95]], speed: 1.15, next: 'slab' },
    { id: 'slab', kind: 'climb', on: 'span', out: [0, -1], points: [[0.5, 0.3, -8.4], [0.1, 0.3, -6], [0.7, 0.3, -4], [0.3, 0.3, -2.4]], speed: 1.7, next: 'lip' },
  ],
};
const bow = (x: number, z: number): Action => ({ spawn: { unit: 'crossbowman', at: at(x, HIGH, FAR + z), yaw: Math.PI, count: 1, fixed: true, group: 'far' } });
const cab = [0.1, 0.8, 1.5, 2.2].map((u) => ({ line: 'cab', u })), lip = { at: at(0, HIGH + 0.4, 0.4), half: [3, 1, 1] as Vec3, pull: 0.95, wider: 7, back: 0.4 };
const hangs = (c: { players: readonly { health: number; position: Vec3; stunt?: { kind: string } }[] }) => c.players.some((p) => p.health > 0 && (['hang', 'held', 'lift'].includes(p.stunt?.kind ?? '') || p.position[2] > EDGE[2]));

export const deck: Mission = {
  id: 'yard-deck', start: at(-2.2, HIGH, 29), yaw: 0,
  weapons: ['carbine', 'pistol'],
  areas: {
    road: polygon([[EDGE[0] - 5, EDGE[2] - 14], [EDGE[0] + 5, EDGE[2] - 14], [EDGE[0] + 5, EDGE[2] + 15], [EDGE[0] - 5, EDGE[2] + 15]], EDGE[1] + HIGH, 2),
    behind: polygon([[EDGE[0] - 5, EDGE[2] + 0.2], [EDGE[0] + 5, EDGE[2] + 0.2], [EDGE[0] + 5, EDGE[2] + 36], [EDGE[0] - 5, EDGE[2] + 36]], EDGE[1] + HIGH, 2),
    around: { center: EDGE, radius: 70 },
  },
  course,
  setup: [
    { weather: 'overcast', hour: 16.3 }, { vehicle: 'pickup', at: at(0.4, HIGH, 27), yaw: 0, tag: 'truck' },
    { person: 'aadin', kind: 'student', at: at(2.6, HIGH, 3) },
    bow(-2.4, -4.6), bow(2.6, -5), bow(0.2, -7.5),
  ],
  objectives: [],
  acts: [{
    id: 'road', region: ['around'], beacon: 'road', quiet: true, done: () => false,
    big: {
      place: 'road', late: [2, 3, 4, 5].map((u) => ({ line: 'slab', u })),
      steps: [
        { id: 'crack', matters: { at: at(0, HIGH + 1.2, -7), half: [4.5, 1.6, 6], pull: 0.4, wider: 2, back: 0 }, actions: [{ piece: 'near', do: 'start' }], men: 'busy' },
        { id: 'break', after: 0, when: (c) => (c.vehicle('truck')?.position[2] ?? 0) < EDGE[2] - 6, atMost: 5, matters: { on: 'truck', at: [0, 1, 0], half: [1, 1, 2.5], pull: 0.7, wider: 6, back: 2.8 }, actions: [{ piece: 'span', do: 'start' }, { piece: 'truck', do: 'start' }], men: 'busy' },
        { id: 'abyss', after: 2.7, matters: { on: 'truck', at: [0, 0.9, -1], half: [1, 0.9, 1.5], pull: 1, wider: 12, back: 1.6 }, stand: cab, men: 'busy' },
        { id: 'climb', after: 1.5, matters: lip, stand: cab },
        { id: 'slip', after: 3, matters: lip, stand: [1.5, 2.4, 3.3, 4.2].map((u) => ({ line: 'slab', u })) },
        { id: 'truck goes', after: 1, when: hangs, atMost: 14, matters: { on: 'truck', at: [0, 1, 0], half: [1, 1, 2.5], pull: 1, wider: 12, back: 0.5 }, actions: [{ piece: 'truck', do: 'then' }], men: 'busy' },
        { id: 'hand', after: 1.7, matters: { ...lip, wider: 2 } },
        { id: 'road goes', after: 0.8, when: (c) => c.inside('behind'), atMost: 12, matters: { on: 'span', at: [0, 0, -7], half: [5, 1, 8], pull: 0.9, wider: 7 }, stand: [-1, 1, 2.4, -2.6].map((x) => ({ on: 'near', at: [x, 0, 1.8] as Vec3 })), actions: [{ piece: 'span', do: 'then', in: 0.5 }, { piece: 'wreck', do: 'start', in: 1.6 }], men: 'busy' },
        { id: 'look back', after: 3, matters: { on: 'wreck', at: [0, 1, 0], half: [1.2, 1.2, 2.5], pull: 0.8, wider: 2, back: 0.4 }, lasts: 4 },
      ],
    },
  }],
};
