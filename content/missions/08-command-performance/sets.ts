import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { across, stagePoint, TURN } from './machines.ts';

// What hangs over the stage and comes down on ropes: wood, canvas and paint. All of it is solid, as wood is. The big
// pieces of the evening are here, with what they do and when. Nothing in this file knows why.

/**
 * The house has three painted flats of its own on its battens, and they stay: 2 m to either side of u -4 at v 1, u 4 at v -1.3
 * and u 0 at v -3.6, from 2.5 to 4 m up. Whatever has to be seen stands in front of the last one.
 */
/** Metres above the boards at which nobody sees them. Everything is built up there, so that it is never for a moment where it lands. */
const LOFT = 9.5;
const up = (at: Vec3): Vec3 => [at[0], at[1] + LOFT, at[2]];
const wood = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, surface: 'wood', look: 'wood', ...more });
/** Slowly, on ropes, as sets come in while somebody is speaking. It stops just above the boards, and then stands. */
const lowered = (t: number, wait = 0): Key[] => [{ t: wait + 0.05 }, { t: wait + t * 0.86, move: [0, -LOFT + 0.25, 0] }, { t: wait + t, move: [0, -LOFT, 0], ease: 'fall' }];
const hauled = (t = 2.4): Piece['then'] => ({ keys: [{ t: 0.4, move: [0, -LOFT + 0.12, 0] }, { t, move: [0, 0.5, 0] }], cues: [{ t: 0, what: 'creak', energy: 0.25, dust: 0 }] });

/**
 * What carries the boards. They can be shot to pieces, and after an evening of fighting on them they are, so there is a second
 * floor a hand's breadth below, in one piece from the first minute to the last. It is open at the two traps and at the prompter’s box.
 */
const UNDER = 0.07, TRAPS = 1.06;
export function overTrap(x: number, z: number) {
  const [u, v] = across(x, z);
  return Math.abs(Math.abs(u) - 4) <= TRAPS && Math.abs(v) <= TRAPS;
}
const joist = (u0: number, u1: number, v0: number, v1: number): Block => wood([(u0 + u1) / 2, -UNDER - 0.05, (v0 + v1) / 2], [(u1 - u0) / 2, 0.05, (v1 - v0) / 2]);
// The original stage slab at (0,4) is a solid two-metre square, all the way to the pit floor.
// Replace it with boards around the shell and a half-metre wooden riser under the prompter.
export const PROMPT = { slab: 495, v: 4.35, foot: -1.13 };
const joists: Piece = { id: 'joists', at: stagePoint(0, 0), yaw: TURN, keys: [{ t: 0 }], blocks: [
  joist(-7, 7, -5, -TRAPS), joist(-7, 7, TRAPS, 3), joist(-7, -1, 3, 5.3), joist(1, 7, 3, 5.3),
  joist(-7, -4 - TRAPS, -TRAPS, TRAPS), joist(-4 + TRAPS, 4 - TRAPS, -TRAPS, TRAPS), joist(4 + TRAPS, 7, -TRAPS, TRAPS),
  joist(-1, 1, 3, 3.94), joist(-1, 1, 4.76, 5.3), joist(-1, -0.56, 3.94, 4.76), joist(0.56, 1, 3.94, 4.76),
  wood([0, PROMPT.foot - 0.245, PROMPT.v], [0.55, 0.245, 0.4]),
] };
/**
 * A flat on a hinge at the top of the west ramp, where his company comes up. It stands open along the side of the ramp. Whoever
 * holds its rope keeps it shut, and whoever is behind it has to walk round. Behind the scenes everything is held by somebody.
 */
export const FLAP = { u: -6.3, v: -5.35, wide: 1.4, high: 1.15 };
const flap: Piece = { id: 'flap', at: stagePoint(FLAP.u, FLAP.v, -0.3), yaw: TURN, hinge: -Math.PI / 2, keys: [{ t: 0, turn: [Math.PI / 2, 0, 0] }],
  blocks: [wood([FLAP.wide, FLAP.high + 0.15, 0], [FLAP.wide, FLAP.high + 0.15, 0.05], { look: 'wall' }), wood([FLAP.wide, 1.1, 0.08], [FLAP.wide, 0.06, 0.03])] };

/** The front of a castle, with a gate nobody can open because it is painted on. */
const wall = (w: number, h: number): Block[] => [
  wood([0, h / 2, 0], [w, h / 2, 0.09], { look: 'brick' }),
  // Teeth.
  ...Array.from({ length: 5 }, (_, i) => wood([(i - 2) * (w / 2.4), h + 0.25, 0], [w / 6.5, 0.25, 0.09], { look: 'brick' })),
  // The gate, and what holds it up from behind.
  wood([0, 0.95, 0.11], [0.75, 0.95, 0.03]), ...[-1, 1].map((x) => wood([x * (w - 0.35), 0.8, -0.45], [0.05, 0.8, 0.4])),
];
/** Where he stands behind it, and where it comes down. */
/** He stops within a metre of a mark, so this one lies as far back as the boards go: at -4.1 he stood under his castle when it came down. */
export const HIDE = stagePoint(0, -4.9), CASTLE = stagePoint(0, -3.2);
/** Not lowered: let go. */
const castle = (id: string): Piece => ({
  id, at: up(CASTLE), yaw: TURN, late: true, blocks: wall(2.6, 2.7),
  keys: [{ t: 0.05 }, { t: 1.1, move: [0, -LOFT, 0], ease: 'slam' }], cues: [{ t: 0.77, what: 'hit', at: [0, 0, 0], energy: 0.5, dust: 0.2 }], then: hauled(),
});

/** Storm. A mast with a sail, and a ship's side, that roll as one for as long as anybody looks. */
const ship: Piece = {
  id: 'ship', at: up(stagePoint(0, -3.15)), yaw: TURN, late: true,
  blocks: [
    wood([0, 3, 0], [0.13, 3, 0.13]), wood([0, 5.2, 0], [2.5, 0.07, 0.07]), wood([0, 2.7, 0], [2.3, 0.06, 0.06]),
    wood([0, 3.95, 0.06], [2.2, 1.2, 0.03], { look: 'wall' }),
    ...[-1, 1].flatMap((x) => [wood([x * 3.3, 0.42, 0.2], [2.1, 0.42, 0.05]), wood([x * 3.3, 0.9, 0.2], [2.2, 0.06, 0.1])]),
  ],
  keys: [...lowered(3.6), ...Array.from({ length: 34 }, (_, i): Key => ({ t: 5.6 + i * 1.9, move: [0, -LOFT + 0.05, 0], turn: [0, 0, (i % 2 ? 1 : -1) * (0.05 + 0.02 * Math.sin(i * 1.7))] }))],
  cues: [{ t: 3.6, what: 'hit', energy: 0.3, dust: 0.1 }, ...Array.from({ length: 8 }, (_, i) => ({ t: 8 + i * 7.6, what: 'creak' as const, energy: 0.3, dust: 0 }))],
  then: hauled(3),
};
/** A wood. Every tree is a trunk and three boards. None of them stands where the light goes. */
const TREES: [number, number][] = [[-6, -2.4], [-2.2, -3.2], [2.3, -3.1], [6.7, -2.2]];
const tree = ([u, v]: [number, number], n: number): Piece => ({
  id: 'tree/' + n, at: up(stagePoint(u, v)), yaw: TURN + 0.3 * (n - 1.5), late: true,
  blocks: [wood([0, 1.7, 0], [0.16, 1.7, 0.1]), wood([0, 2.7, 0.05], [1, 0.42, 0.03], { look: 'wall' }), wood([0.12, 3.4, -0.05], [0.78, 0.42, 0.03], { look: 'wall' }), wood([-0.06, 4.05, 0.04], [0.5, 0.36, 0.03], { look: 'wall' }), wood([0, 0.06, 0], [0.5, 0.06, 0.4])],
  keys: [...lowered(3, n * 0.7), ...Array.from({ length: 24 }, (_, i): Key => ({ t: 6 + n * 0.7 + i * 2.7, move: [0, -LOFT, 0], turn: [(i % 2 ? 0.05 : -0.05), 0, 0] }))],
  cues: [{ t: n * 0.7 + 3, what: 'hit', energy: 0.25, dust: 0.1 }], then: hauled(2 + n * 0.3),
});
/** A battle. Two towers, and between them everybody who has ever wanted to be in one. */
const tower = (x: number): Piece => ({
  id: 'tower/' + (x < 0 ? 0 : 1), at: up(stagePoint(x * 4.9, -4.1)), yaw: TURN - x * 0.35, late: true, blocks: wall(1.5, 3.4),
  keys: lowered(3.2, x < 0 ? 0 : 0.8), cues: [{ t: x < 0 ? 3.2 : 4, what: 'hit', energy: 0.4, dust: 0.15 }], then: hauled(),
});

/**
 * Death. A king as high as the house, out of the loft, and a blade on a rod that is not painted. It comes over the boards
 * twice for show and once in earnest. Low enough for whoever stands there, too high for whoever does not.
 */
export const BLADE = { lane: 0.3, high: 6.5, long: 5.5, cocked: 1.22, waits: 2.2, takes: 1.5 };
const king: Piece = {
  id: 'king', at: up(stagePoint(0, -3.15)), yaw: TURN, late: true,
  blocks: [
    wood([0, 1.3, 0], [1.5, 1.3, 0.1], { look: 'wall' }), wood([0, 3.1, 0.02], [1.15, 0.55, 0.1], { look: 'wall' }), wood([0, 4.25, 0.05], [0.55, 0.62, 0.1], { look: 'wall' }),
    // Beard, crown, and both arms out as if he had caught a fish.
    wood([0, 3.62, 0.17], [0.42, 0.3, 0.04]), wood([0, 4.98, 0.08], [0.62, 0.13, 0.12]), ...[-0.5, 0, 0.5].map((x) => wood([x, 5.28, 0.08], [0.09, 0.2, 0.1])),
    ...[-1, 1].map((x) => wood([x * 1.75, 3.2, 0.12], [0.7, 0.16, 0.06])),
  ],
  keys: lowered(2.4), cues: [{ t: 0.1, what: 'creak', energy: 0.4, dust: 0 }, { t: 2.4, what: 'hit', energy: 0.5, dust: 0.2 }],
  // Somebody has let go of him. He goes over sideways, very slowly at first, as kings do.
  then: { keys: [{ t: 0.3, move: [0, -LOFT, 0], turn: [0, 0, 0.05] }, { t: 1.9, move: [0.6, -LOFT + 0.7, 0], turn: [0, 0, 1.36], ease: 'slam' }], cues: [{ t: 0, what: 'crack', energy: 0.5, dust: 0.1 }, { t: 1.6, what: 'hit', at: [-3, 0.5, 0], energy: 0.8, dust: 0.3 }] },
};
/** One blade in three pieces, because a piece can only be told once. Each hangs where the one before it has stopped, and waits for its turn. */
const blade = (n: 0 | 1 | 2): Piece => {
  const from = n === 1 ? -BLADE.cocked : BLADE.cocked, still = { move: [0, -LOFT, 0] as Vec3, turn: [0, 0, from] as Vec3 }, over = { move: [0, -LOFT, 0] as Vec3, turn: [0, 0, -from] as Vec3 };
  return {
    id: 'blade/' + n, at: up(stagePoint(0, BLADE.lane, BLADE.high)), yaw: TURN, late: true,
    blocks: [wood([0, -BLADE.long / 2 + 0.3, 0], [0.06, BLADE.long / 2 - 0.4, 0.06]), { at: [0, -BLADE.long + 0.42, 0], half: [0.85, 0.42, 0.035], surface: 'metal', look: 'steel' }],
    keys: n ? [{ t: 0, ...still }, { t: 0.05, ...still }] : [{ t: 0.05, turn: [0, 0, from] }, { t: 3, ...still }],
    then: {
      keys: [{ t: 0.1, ...still }, { t: BLADE.waits, ...still }, { t: BLADE.waits + BLADE.takes, ...over }, ...(n === 2 ? [{ t: 5, ...over }, { t: 7, move: [0, 0.5, 0] as Vec3, turn: [0, 0, -from] as Vec3 }] : [])],
      cues: [{ t: BLADE.waits - 0.4, what: 'creak', at: [0, -BLADE.long, 0], energy: 0.6, dust: 0 }, ...(n === 2 ? [{ t: BLADE.waits + BLADE.takes / 2, what: 'hit' as const, at: [0, -BLADE.long, 0] as Vec3, energy: 0.6, dust: 0.1 }] : [])],
    },
  };
};

/**
 * Fire. Everything they have played on comes down again, one after the other, and this time nobody has hold of the rope.
 * Last the front of the castle. It has one window, high up, and whoever stands in the light stands where that window comes down.
 * Somebody did this in 1928 with a real house and two inches to spare.
 */
export const GATE = { u: 1, foot: -2.9, wide: 1.15, low: 2, high: 4.5, top: 5.4, falls: 6.6 };
const drop = (t: number, more: Key[]): Key[] => [{ t: 0.05 }, { t, move: [0, -LOFT, 0], ease: 'slam' }, ...more];
const wrecks: Piece[] = [
  { id: 'wreck/batten', at: up(stagePoint(3.6, -3.4)), yaw: TURN + 0.3, late: true, blocks: [wood([0, 0.12, 0], [2.2, 0.08, 0.08]), wood([0.3, 0.55, 0.1], [1.4, 0.4, 0.04], { look: 'wall' })],
    keys: drop(1.5, []), cues: [{ t: 0, what: 'crack', energy: 0.5, dust: 0.1 }, { t: 1.4, what: 'hit', energy: 0.8, dust: 0.3 }] },
  { id: 'wreck/mast', at: up(stagePoint(-6.2, -3.9)), yaw: TURN, late: true, blocks: [wood([0, 3, 0], [0.16, 3, 0.16]), wood([0, 4.4, 0], [0.09, 0.09, 1.3]), wood([0, 3, 0.18], [0.5, 1.2, 0.03], { look: 'wall' })],
    keys: drop(1.1, [{ t: 2, move: [0, -LOFT, 0], turn: [0, 0, -0.12] }, { t: 3.4, move: [0, -LOFT + 0.2, 0], turn: [0, 0, -1.5], ease: 'slam' }]), cues: [{ t: 1.1, what: 'hit', energy: 0.7, dust: 0.2 }, { t: 1.4, what: 'creak', energy: 0.7, dust: 0 }, { t: 3.2, what: 'hit', at: [0, 5, 0], energy: 1, dust: 0.3 }] },
  ...([-1, 1] as const).map((x): Piece => ({ id: 'wreck/tree' + (x < 0 ? 0 : 1), at: up(stagePoint(x * 6.7, -1.9)), yaw: TURN, late: true, blocks: [wood([0, 1.7, 0], [0.16, 1.7, 0.1]), wood([0, 2.7, 0.05], [0.9, 0.42, 0.03], { look: 'wall' }), wood([0, 3.6, -0.05], [0.6, 0.42, 0.03], { look: 'wall' })],
    keys: drop(x < 0 ? 1.2 : 2.3, [{ t: x < 0 ? 3.4 : 4.6, move: [0, -LOFT, 0], turn: [0, 0, -x * 0.5], ease: 'slam' }]), cues: [{ t: x < 0 ? 1.1 : 2.2, what: 'hit', energy: 0.7, dust: 0.2 }] })),
  { id: 'wreck/castle', at: up(stagePoint(GATE.u, GATE.foot)), yaw: TURN, late: true,
    blocks: [
      wood([0, GATE.low / 2, 0], [GATE.wide + 1.8, GATE.low / 2, 0.1], { look: 'brick' }), wood([0, (GATE.high + GATE.top) / 2, 0], [GATE.wide + 1.8, (GATE.top - GATE.high) / 2, 0.1], { look: 'brick' }),
      ...[-1, 1].map((x) => wood([x * (GATE.wide + 0.9), (GATE.low + GATE.high) / 2, 0], [0.9, (GATE.high - GATE.low) / 2, 0.1], { look: 'brick' })),
      ...Array.from({ length: 5 }, (_, i) => wood([(i - 2) * 1.25, GATE.top + 0.25, 0], [0.45, 0.25, 0.1], { look: 'brick' })),
    ],
    // It stands there for a moment. One can see what is going to happen, and where the hole is.
    keys: drop(1.3, [{ t: 5, move: [0, -LOFT, 0], turn: [0, 0.06, 0] }, { t: GATE.falls, move: [0, -LOFT + 0.1, 0], turn: [0, Math.PI / 2, 0], ease: 'slam' }]),
    cues: [{ t: 1.2, what: 'hit', energy: 0.8, dust: 0.2 }, { t: 3.6, what: 'creak', at: [0, 4, 0], energy: 0.9, dust: 0.1 }, { t: GATE.falls - 0.05, what: 'hit', at: [0, 3, 0], energy: 1, dust: 0.3 }] },
  // What it all hung from.
  { id: 'wreck/grid', at: up(stagePoint(0, -4.2)), yaw: TURN, late: true, blocks: [...[-0.8, 0, 0.8].map((z): Block => ({ at: [0, 0.4, z], half: [6.4, 0.12, 0.12], surface: 'metal', look: 'steel' })), ...[-5, -2.5, 0, 2.5, 5].map((x): Block => ({ at: [x, 0.4, 0], half: [0.1, 0.1, 0.9], surface: 'metal', look: 'steel' }))],
    keys: [{ t: 0.05 }, { t: 1.6, move: [0, -2, 0], turn: [0, 0, 0.12] }, { t: 2.7, move: [0, -LOFT, 0], turn: [0.05, 0.1, 0.03], ease: 'slam' }], cues: [{ t: 0.1, what: 'crack', energy: 0.8, dust: 0.2 }, { t: 2.6, what: 'break', energy: 1, dust: 0.3 }] },
];

/** These are drawn as what they are, painted ply with battens behind (src/client/stage/missions/08-boards.ts). The boxes stay for bullets and elbows. */
const PLY = /^(flap|ship|king|tree|tower|castle|wreck\/(batten|mast|tree|castle))/;
const painted = (p: Piece): Piece => (PLY.test(p.id) ? { ...p, blocks: p.blocks.map((b) => ({ ...b, look: 'none' })) } : p);
export const course: CourseDef = { pieces: [joists, flap, ship, ...TREES.map(tree), tower(-1), tower(1), castle('castle/1'), castle('castle/2'), king, blade(0), blade(1), blade(2), ...wrecks].map(painted) };
