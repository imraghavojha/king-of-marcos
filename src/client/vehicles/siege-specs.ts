// Army machines. Plain data, same frame as specs.ts. `crew` are standing points for soldiers who work the machine.
type V3 = [number, number, number];
export interface SiegeSpec {
  mass: number;
  size: V3;
  health: number;
  boxes: { center: V3; half: V3; pitch?: number; part?: string }[];
  wheels: { center: V3; radius: number }[];
  crew: V3[];
  /** Seconds for one full firing cycle, and the phase (0..1) at which the shot leaves. */
  cycle?: number;
  release?: number;
  points: Record<string, V3>;
}
const four = (x: number, zf: number, zr: number, radius: number) =>
  [[-x, zf], [x, zf], [-x, zr], [x, zr]].map(([wx, z]) => ({ center: [wx, radius, z] as V3, radius }));

export const SIEGE = {
  wagon: {
    mass: 900, size: [2.1, 2.6, 4.2], health: 260,
    boxes: [{ center: [0, 1.1, 0], half: [0.75, 0.45, 1.8], part: 'bed' }, { center: [0, 2.0, 0], half: [0.75, 0.55, 1.7], part: 'cover' }],
    wheels: four(0.92, -1.2, 1.15, 0.58), crew: [[-0.4, 1.35, -1.75], [-1.5, 0, 0], [1.5, 0, 0]],
    points: { hitch: [0, 0.75, -4.3], bench: [0, 1.45, -1.7] },
  },
  cart: {
    mass: 260, size: [1.75, 1.35, 3.6], health: 110,
    boxes: [{ center: [0, 0.95, 0.1], half: [0.6, 0.3, 1.0], part: 'bed' }],
    wheels: [{ center: [-0.78, 0.62, 0.15], radius: 0.62 }, { center: [0.78, 0.62, 0.15], radius: 0.62 }],
    crew: [[-0.35, 0, -1.9], [0.35, 0, -1.9]], points: { hitch: [0, 0.85, -2.1] },
  },
  ram: {
    mass: 3200, size: [2.7, 3.1, 6.2], health: 700,
    boxes: [{ center: [0, 2.55, 0], half: [1.3, 0.5, 2.7], part: 'roof' }, { center: [0, 1.25, 0], half: [0.3, 0.3, 3.0], part: 'log' }],
    wheels: four(1.12, -1.8, 1.8, 0.42), crew: [[-0.75, 0, -1.6], [0.75, 0, -1.6], [-0.75, 0, 0], [0.75, 0, 0], [-0.75, 0, 1.6], [0.75, 0, 1.6]],
    cycle: 3.2, release: 0.62, points: { head: [0, 1.25, -3.3] },
  },
  siegeTower: {
    mass: 14000, size: [4.4, 11.5, 5.6], health: 2600,
    boxes: [{ center: [0, 5.0, 0], half: [2.0, 4.6, 2.4], part: 'body' }, { center: [0, 10.2, 0], half: [2.1, 0.7, 2.5], part: 'top' }],
    wheels: four(1.95, -1.9, 1.9, 0.62), crew: [[-1.2, 0.9, 1.2], [1.2, 0.9, 1.2], [0, 3.6, 0], [0, 6.4, 0], [-1, 9.4, -1], [1, 9.4, -1], [0, 9.4, 1.2]],
    cycle: 6, release: 0.5, points: { rampHinge: [0, 6.5, -2.45], rampTip: [0, 6.5, -6.2], ladder: [0, 0.9, 2.0] },
  },
  mantlet: {
    mass: 160, size: [1.9, 2.0, 1.3], health: 180,
    boxes: [{ center: [0, 1.02, -0.2], half: [0.92, 0.98, 0.07], pitch: 0.16, part: 'shield' }],
    wheels: [{ center: [-0.7, 0.26, 0.1], radius: 0.26 }, { center: [0.7, 0.26, 0.1], radius: 0.26 }],
    crew: [[-0.4, 0, 0.55], [0.4, 0, 0.55]], points: { slit: [0, 1.45, -0.25] },
  },
  trebuchet: {
    mass: 9000, size: [4.6, 7.2, 9.0], health: 1500,
    boxes: [{ center: [0, 0.35, 0], half: [2.0, 0.3, 3.6], part: 'base' }, { center: [-0.85, 2.9, 0], half: [0.2, 2.5, 0.8], part: 'frameL' }, { center: [0.85, 2.9, 0], half: [0.2, 2.5, 0.8], part: 'frameR' }],
    wheels: [], crew: [[-1.9, 0, 2.9], [1.9, 0, 2.9], [-1.6, 0, 1.2], [1.6, 0, 1.2], [0, 0, 5.2]],
    cycle: 14, release: 0.115, points: { axle: [0, 5.1, 0], pouch: [0, 0.55, 1.2], release: [0, 11.2, -1.5] },
  },
  ballista: {
    mass: 420, size: [2.8, 1.7, 3.0], health: 260,
    boxes: [{ center: [0, 0.6, 0.1], half: [0.45, 0.55, 0.7], part: 'stand' }, { center: [0, 1.3, -0.35], half: [1.2, 0.2, 0.3], part: 'bow' }],
    wheels: [], crew: [[-0.55, 0, 1.5], [0.55, 0, 1.5]],
    cycle: 7, release: 0.02, points: { muzzle: [0, 1.38, -1.5], yaw: [0, 0.95, 0], breech: [0, 1.38, 0.9] },
  },
} satisfies Record<string, SiegeSpec>;

export type SiegeKind = keyof typeof SIEGE;
