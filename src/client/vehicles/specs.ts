// Plain data, no imports, so the simulation, the characters and the Blender scripts can all read it.
// Metres. x right, y up, z back (the vehicle faces -z). Origin: on the ground, midway between the axles.
// The boat's origin is on the waterline.
type V3 = [number, number, number];

export interface Box { center: V3; half: V3; /** Rotation about x, radians. */ pitch?: number; part?: string }
export interface Wheel { name: string; center: V3; radius: number; width: number; steers: boolean; driven: boolean; travel: number }
export interface Seat {
  name: string;
  /** Hip joint of the seated person. */
  hip: V3;
  /** Backrest lean from vertical, radians. */
  lean: number;
  feet: [V3, V3];
  hands: [V3, V3];
  /** Ground point beside the vehicle to stand on after leaving, and the door used, if any. */
  exit: V3;
  door: string | null;
  /** 'sit', 'ride' (straddle) or 'stand'. */
  pose: 'sit' | 'ride' | 'stand';
  /** Can lean out and shoot. */
  gunner: boolean;
}
export interface SteeringControl { center: V3; radius: number; /** Tilt of the wheel's face from vertical, radians. */ tilt: number; turns: number; kind: 'wheel' | 'bars' }
export interface VehicleSpec {
  mass: number;
  size: V3;
  wheelbase: number;
  centerOfMass: V3;
  topSpeed: number;
  boxes: Box[];
  wheels: Wheel[];
  seats: Seat[];
  steering: SteeringControl;
  points: Record<string, V3>;
}

const axles = (zf: number, zr: number, track: number, radius: number, width: number, travel: number, awd = false): Wheel[] => [
  { name: 'wheelFL', center: [-track / 2, radius, zf], radius, width, steers: true, driven: awd, travel },
  { name: 'wheelFR', center: [track / 2, radius, zf], radius, width, steers: true, driven: awd, travel },
  { name: 'wheelRL', center: [-track / 2, radius, zr], radius, width, steers: false, driven: true, travel },
  { name: 'wheelRR', center: [track / 2, radius, zr], radius, width, steers: false, driven: true, travel },
];
const seat = (name: string, hip: V3, exitX: number, door: string | null, extra: Partial<Seat> = {}): Seat => ({
  name, hip, lean: 0.38, pose: 'sit', gunner: !name.startsWith('driver'), door,
  feet: [[hip[0] - 0.13, hip[1] - 0.28, hip[2] - 0.86], [hip[0] + 0.13, hip[1] - 0.28, hip[2] - 0.86]],
  hands: [[hip[0] - 0.16, hip[1] + 0.12, hip[2] - 0.34], [hip[0] + 0.16, hip[1] + 0.12, hip[2] - 0.34]],
  exit: [exitX, 0, hip[2] - 0.15], ...extra,
});
/** Hands at ten and two on a tilted wheel. */
const grips = (c: V3, r: number, tilt: number): [V3, V3] => {
  const y = r * 0.35, x = r * 0.94;
  return [-x, x].map((dx): V3 => [c[0] + dx, c[1] + y * Math.cos(tilt), c[2] - y * Math.sin(tilt)]) as [V3, V3];
};
const wheelAt = (center: V3, radius: number, tilt: number, turns = 3): SteeringControl => ({ center, radius, tilt, turns, kind: 'wheel' });

const pickupWheel = wheelAt([-0.42, 1.18, -0.62], 0.2, 0.55, 3.6);
const sedanWheel = wheelAt([-0.36, 0.86, -0.5], 0.19, 0.45);
const suburbanWheel = wheelAt([-0.44, 1.17, -0.86], 0.195, 0.5);
const cartWheel = wheelAt([-0.27, 1.0, -0.4], 0.17, 0.75, 2);
const busWheel = wheelAt([-0.72, 1.42, -5.0], 0.24, 1.05, 4.5);
const boatWheel = wheelAt([-0.55, 1.22, -3.05], 0.21, 0.3, 4);

export const SPECS = {
  pickup: {
    mass: 2050, size: [2.02, 1.8, 5.4], wheelbase: 3.34, centerOfMass: [0, 0.66, -0.25], topSpeed: 42,
    boxes: [
      { center: [0, 0.74, -1.68], half: [0.97, 0.36, 0.82], part: 'front' },
      { center: [0, 0.78, 0.0], half: [0.99, 0.42, 0.86], part: 'cab' },
      { center: [0, 1.46, 0.1], half: [0.74, 0.3, 0.6], part: 'cabTop' },
      { center: [0, 0.6, 1.86], half: [0.98, 0.1, 1.0], part: 'bedFloor' },
      { center: [-0.92, 0.92, 1.86], half: [0.07, 0.26, 1.0], part: 'bedLeft' },
      { center: [0.92, 0.92, 1.86], half: [0.07, 0.26, 1.0], part: 'bedRight' },
      { center: [0, 0.92, 2.8], half: [0.86, 0.26, 0.05], part: 'tailgate' },
    ],
    wheels: axles(-1.67, 1.67, 1.66, 0.37, 0.235, 0.2),
    seats: [
      seat('driver', [-0.42, 0.91, 0.2], -1.55, 'doorFL', { hands: grips(pickupWheel.center, 0.2, 0.55) }),
      seat('passenger', [0.42, 0.91, 0.2], 1.55, 'doorFR'),
      /* Not side by side like two bottles: the one stands a foot further back. */ seat('bedLeft', [-0.45, 0.72, 1.32], -1.6, null, { pose: 'stand', lean: 0, feet: [[-0.6, 0.72, 1.32], [-0.3, 0.72, 1.32]], hands: [[-0.6, 1.8, 0.72], [-0.3, 1.8, 0.72]] }),
      seat('bedRight', [0.45, 0.72, 1.42], 1.6, null, { pose: 'stand', lean: 0, feet: [[0.3, 0.72, 1.42], [0.6, 0.72, 1.42]], hands: [[0.3, 1.8, 0.72], [0.6, 1.8, 0.72]] }),
      seat('tailgate', [0, 0.72, 2.24], -1.6, null, { pose: 'stand', lean: 0, feet: [[-0.15, 0.72, 2.24], [0.15, 0.72, 2.24]], hands: [[-0.15, 1.8, 1.64], [0.15, 1.8, 1.64]] }),
    ],
    steering: pickupWheel,
    points: { exhaust: [-0.72, 0.3, 2.62], engine: [0, 1.02, -1.75], fuel: [-0.95, 0.95, 0.98], headL: [-0.74, 0.86, -2.48], headR: [0.74, 0.86, -2.48], tailL: [-0.93, 0.9, 2.86], tailR: [0.93, 0.9, 2.86], tow: [0, 0.45, 2.95] },
  },
  sedan: {
    mass: 1350, size: [1.78, 1.4, 4.8], wheelbase: 2.72, centerOfMass: [0, 0.52, -0.18], topSpeed: 50,
    boxes: [
      { center: [0, 0.56, -1.66], half: [0.86, 0.33, 0.68], part: 'front' },
      { center: [0, 0.6, 0.1], half: [0.88, 0.37, 1.08], part: 'cab' },
      { center: [0, 1.16, 0.32], half: [0.62, 0.22, 0.82], part: 'cabTop' },
      { center: [0, 0.62, 1.8], half: [0.86, 0.38, 0.64], part: 'trunk' },
    ],
    wheels: axles(-1.36, 1.36, 1.52, 0.315, 0.205, 0.15),
    seats: [
      seat('driver', [-0.37, 0.56, 0.2], -1.4, 'doorFL', { hands: grips(sedanWheel.center, 0.19, 0.45) }),
      seat('passenger', [0.37, 0.56, 0.2], 1.4, 'doorFR'),
      seat('rearLeft', [-0.37, 0.58, 0.98], -1.4, 'doorRL'),
      seat('rearRight', [0.37, 0.58, 0.98], 1.4, 'doorRR'),
    ],
    steering: sedanWheel,
    points: { exhaust: [0.52, 0.27, 2.4], engine: [0, 0.82, -1.6], fuel: [0.86, 0.82, 1.6], headL: [-0.62, 0.66, -2.24], headR: [0.62, 0.66, -2.24], tailL: [-0.66, 0.78, 2.4], tailR: [0.66, 0.78, 2.4], tow: [0, 0.32, 2.44] },
  },
  suburban: {
    mass: 2550, size: [2.0, 1.92, 5.57], wheelbase: 3.3, centerOfMass: [0, 0.72, -0.1], topSpeed: 47,
    boxes: [
      { center: [0, 0.78, -1.98], half: [0.97, 0.38, 0.66], part: 'front' },
      { center: [0, 0.8, 0.75], half: [0.99, 0.44, 2.15], part: 'cab' },
      { center: [0, 1.56, 0.95], half: [0.78, 0.32, 1.85], part: 'cabTop' },
    ],
    wheels: axles(-1.65, 1.65, 1.65, 0.385, 0.265, 0.2, true),
    seats: [
      seat('driver', [-0.44, 0.98, -0.08], -1.55, 'doorFL', { hands: grips(suburbanWheel.center, 0.195, 0.5) }),
      seat('passenger', [0.44, 0.98, -0.08], 1.55, 'doorFR'),
      seat('rearLeft', [-0.44, 1.0, 0.86], -1.55, 'doorRL'),
      seat('rearRight', [0.44, 1.0, 0.86], 1.55, 'doorRR'),
    ],
    steering: suburbanWheel,
    points: { exhaust: [0.78, 0.34, 2.7], engine: [0, 1.05, -1.9], fuel: [-0.97, 1.0, 1.95], headL: [-0.72, 0.88, -2.58], headR: [0.72, 0.88, -2.58], tailL: [-0.88, 1.12, 2.9], tailR: [0.88, 1.12, 2.9], tow: [0, 0.48, 2.95] },
  },
  golfCart: {
    mass: 430, size: [1.22, 1.8, 2.62], wheelbase: 1.66, centerOfMass: [0, 0.42, 0.1], topSpeed: 9,
    boxes: [
      { center: [0, 0.5, -0.9], half: [0.56, 0.28, 0.3], part: 'front' },
      { center: [0, 0.32, -0.2], half: [0.56, 0.08, 0.45], part: 'floor' },
      { center: [0, 0.48, 0.55], half: [0.58, 0.28, 0.5], part: 'seatBase' },
      { center: [0, 1.76, 0.05], half: [0.56, 0.04, 0.85], part: 'roof' },
    ],
    wheels: axles(-0.83, 0.83, 0.94, 0.23, 0.2, 0.08),
    seats: [
      seat('driver', [-0.27, 0.84, 0.28], -1.0, null, { hands: grips(cartWheel.center, 0.17, 0.75), lean: 0.2, feet: [[-0.38, 0.42, -0.42], [-0.18, 0.42, -0.42]] }),
      seat('passenger', [0.27, 0.84, 0.28], 1.0, null, { lean: 0.2, feet: [[0.18, 0.42, -0.42], [0.38, 0.42, -0.42]] }),
      seat('rearLeft', [-0.27, 0.84, 0.78], -1.0, null, { lean: -0.2, feet: [[-0.38, 0.4, 1.42], [-0.18, 0.4, 1.42]] }),
      seat('rearRight', [0.27, 0.84, 0.78], 1.0, null, { lean: -0.2, feet: [[0.18, 0.4, 1.42], [0.38, 0.4, 1.42]] }),
    ],
    steering: cartWheel,
    points: { exhaust: [0.2, 0.25, 1.2], engine: [0, 0.5, 0.75], headL: [-0.36, 0.6, -1.18], headR: [0.36, 0.6, -1.18], tailL: [-0.46, 0.62, 1.12], tailR: [0.46, 0.62, 1.12] },
  },
  dirtBike: {
    mass: 125, size: [0.82, 1.22, 2.12], wheelbase: 1.47, centerOfMass: [0, 0.56, 0], topSpeed: 33,
    boxes: [
      { center: [0, 0.62, 0.0], half: [0.14, 0.3, 0.55], part: 'frame' },
      { center: [0, 1.08, -0.45], half: [0.4, 0.06, 0.08], part: 'bars' },
    ],
    wheels: [
      { name: 'wheelF', center: [0, 0.345, -0.735], radius: 0.345, width: 0.09, steers: true, driven: false, travel: 0.28 },
      { name: 'wheelR', center: [0, 0.325, 0.735], radius: 0.325, width: 0.12, steers: false, driven: true, travel: 0.28 },
    ],
    seats: [
      seat('driver', [0, 1.0, 0.2], -0.8, null, { pose: 'ride', lean: -0.25, feet: [[-0.22, 0.42, 0.1], [0.22, 0.42, 0.1]], hands: [[-0.36, 1.16, -0.36], [0.36, 1.16, -0.36]] }),
      seat('passenger', [0, 1.02, 0.52], 0.8, null, { pose: 'ride', lean: -0.1, feet: [[-0.22, 0.45, 0.36], [0.22, 0.45, 0.36]], hands: [[-0.18, 1.1, 0.22], [0.18, 1.1, 0.22]] }),
    ],
    steering: { center: [0, 1.1, -0.42], radius: 0.38, tilt: 0.47, turns: 0.25, kind: 'bars' },
    points: { exhaust: [0.16, 0.78, 0.86], engine: [0, 0.5, -0.05], headL: [0, 0.98, -0.66], headR: [0, 0.98, -0.66], tailL: [0, 0.96, 0.98], tailR: [0, 0.96, 0.98] },
  },
  bus: {
    mass: 12500, size: [2.55, 3.08, 12.2], wheelbase: 7.1, centerOfMass: [0, 1.05, 0.6], topSpeed: 27,
    boxes: [
      { center: [0, 0.98, 0.2], half: [1.25, 0.66, 6.08], part: 'lower' },
      { center: [0, 2.32, 0.2], half: [1.22, 0.7, 6.0], part: 'upper' },
    ],
    wheels: [
      { name: 'wheelFL', center: [-1.08, 0.48, -3.55], radius: 0.48, width: 0.28, steers: true, driven: false, travel: 0.14 },
      { name: 'wheelFR', center: [1.08, 0.48, -3.55], radius: 0.48, width: 0.28, steers: true, driven: false, travel: 0.14 },
      { name: 'wheelRL', center: [-0.96, 0.48, 3.55], radius: 0.48, width: 0.58, steers: false, driven: true, travel: 0.14 },
      { name: 'wheelRR', center: [0.96, 0.48, 3.55], radius: 0.48, width: 0.58, steers: false, driven: true, travel: 0.14 },
    ],
    seats: [
      seat('driver', [-0.72, 1.28, -4.4], 1.9, 'doorF', { hands: grips(busWheel.center, 0.24, 1.05), lean: 0.12, feet: [[-0.86, 0.86, -5.05], [-0.58, 0.86, -5.05]], exit: [1.9, 0, -4.82] }),
      seat('aisleFront', [0, 0.66, -3.0], 1.9, 'doorF', { pose: 'stand', lean: 0, feet: [[-0.15, 0.66, -3], [0.15, 0.66, -3]], hands: [[-0.3, 2.35, -3], [0.3, 2.35, -3]], exit: [1.9, 0, -4.82] }),
      seat('aisleMiddle', [0, 0.66, -0.2], 1.9, 'doorR', { pose: 'stand', lean: 0, feet: [[-0.15, 0.66, -0.2], [0.15, 0.66, -0.2]], hands: [[-0.3, 2.35, -0.2], [0.3, 2.35, -0.2]], exit: [1.9, 0, 0.85] }),
      seat('aisleRear', [0, 0.66, 1.6], 1.9, 'doorR', { pose: 'stand', lean: 0, feet: [[-0.15, 0.66, 1.6], [0.15, 0.66, 1.6]], hands: [[-0.3, 2.35, 1.6], [0.3, 2.35, 1.6]], exit: [1.9, 0, 0.85] }),
    ],
    steering: busWheel,
    points: { exhaust: [-1.1, 2.95, 6.0], engine: [0, 1.0, 5.6], fuel: [1.27, 0.9, 2.4], headL: [-0.95, 0.78, -5.92], headR: [0.95, 0.78, -5.92], tailL: [-1.1, 1.1, 6.3], tailR: [1.1, 1.1, 6.3] },
  },
  glassBoat: {
    mass: 5200, size: [3.0, 2.75, 9.8], wheelbase: 0, centerOfMass: [0, 0.1, 0.1], topSpeed: 4.5,
    boxes: [
      { center: [0, 0.05, 0], half: [1.45, 0.5, 4.7], part: 'hull' },
      { center: [0, 2.42, 0.1], half: [1.5, 0.06, 4.1], part: 'roof' },
    ],
    wheels: [],
    seats: [
      seat('driver', [-0.55, 0.86, -2.55], -1.0, null, { hands: grips(boatWheel.center, 0.21, 0.3), lean: 0.1, feet: [[-0.7, 0.36, -3.0], [-0.4, 0.36, -3.0]], exit: [-1.0, 0.36, -2.2] }),
      seat('benchLeft', [-1.05, 0.8, -0.8], -0.3, null, { exit: [-1.0, 0.36, -1.2] }),
      seat('benchRight', [1.05, 0.8, -0.8], 0.3, null, { exit: [1.0, 0.36, -1.2] }),
      seat('stern', [0, 0.36, 3.4], 0, null, { pose: 'stand', lean: 0, feet: [[-0.15, 0.36, 3.4], [0.15, 0.36, 3.4]], hands: [[-0.3, 1.2, 3.9], [0.3, 1.2, 3.9]], exit: [0, 0.36, 3.2] }),
    ],
    steering: boatWheel,
    points: { exhaust: [0.6, 0.1, 4.9], engine: [0, 0.3, 4.2], headL: [-0.5, 2.5, -4.0], headR: [0.5, 2.5, -4.0], tailL: [-1.3, 0.6, 4.8], tailR: [1.3, 0.6, 4.8], wake: [0, 0, 4.8], bow: [0, 0, -4.8] },
  },
} satisfies Record<string, VehicleSpec>;

export type SpecId = keyof typeof SPECS;
