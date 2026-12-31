import type { Block, Piece } from '../../../src/shared/course.ts';
import type { SurfaceId } from '../../../src/shared/types.ts';
import { bowl, south, west, yaw } from './places.ts';
import { BLANKETS, COUCH, DESK, TABLE } from './life.ts';
import { FIRES } from './road.ts';

// Feet from the installed ground at each mark, in stadium metres. The picture
// must not stand on top of its own newly solid crate by asking groundHeight.
type Model = 'cart' | 'crate' | 'chair' | 'tapingTable' | 'fireBasket' | 'keg' | 'tackleSled';
type Box = [x: number, y: number, z: number, w: number, h: number, d: number, surface?: SurfaceId, pitch?: number];
const shapes: Record<Model, Box[]> = {
  cart: [
    [0, 0.855, 0, 1.65, 0.63, 1.07],
    [0, 1.28, 0, 1.51, 0.34, 0.91, 'cloth'],
    ...[-1, 1].flatMap((s): Box[] => [
      [s * 0.73, 0.71, -1.02, 0.092, 0.095, 2.62, 'wood', 0.09],
      [s * 0.96, 0.478, 0, 0.105, 0.91, 0.91, 'metal'],
    ]),
  ],
  // The skids lie below a step. Each pad and its diagonal brace has its
  // own shape, so rounds can go between pads and men can walk behind them.
  tackleSled: [-2, -1, 0, 1, 2]
    .flatMap((i): Box[] => [
      [i * 1.05, 1, -0.6, 0.52, 1.18, 0.28, 'cloth', -0.12],
      [i * 1.05, 0.655, 0.215, 0.075, 0.075, Math.hypot(1.01, 1.27), 'metal', Math.atan2(1.01, 1.27)],
      [i * 1.05, 0.08, 0.2, 0.09, 0.09, 2.1, 'metal'],
    ])
    .concat([
      [0, 0.1, -0.5, 4.6, 0.1, 0.1, 'metal'],
      [0, 0.1, 0.9, 4.6, 0.1, 0.1, 'metal'],
    ]),
  crate: [[0, 0.2425, 0, 0.89, 0.485, 0.606]],
  chair: [
    [0, 0.236, 0, 0.51, 0.472, 0.46],
    [0, 0.69, 0.217, 0.475, 0.46, 0.075],
  ],
  tapingTable: [
    [0, 0.748, 0, 1.83, 0.105, 0.62],
    [0, 0.33, 0, 1.68, 0.14, 0.48],
    ...[-1, 1].flatMap((s) => [-1, 1].map((t): Box => [s * 0.83, 0.35, t * 0.235, 0.072, 0.7, 0.072])),
  ],
  fireBasket: [
    [0, 1.2, 0, 0.6, 0.44, 0.6, 'metal'],
    [0, 0.5, 0, 0.32, 0.99, 0.32, 'metal'],
  ],
  keg: [[0, 0.333, 0, 0.54, 0.666, 0.54]],
};
function put(key: string, model: Model, x: number, z: number, y: number, turn = 0, size = 1) {
  return { key, model, position: bowl(x, z, y), yaw: turn, size };
}
export const guardPost = [
  put('way/cart', 'cart', 54.95, 26.8, 0.15, yaw + 0.35),
  put('way/crate0', 'crate', 54.5, 24.3, 0.125, yaw + 0.2),
  put('way/crate1', 'crate', 55.5, 24.7, 0.137, yaw + 1.2),
  put('way/crate2', 'crate', 54.7, 23.5, 0.122, yaw + 0.9),
  put('way/crate3', 'crate', 54.6, 24.2, 0.61, yaw + 0.5),
];
export const sleds = [put('sled0', 'tackleSled', 15, 67, 0.15, yaw + 0.2), put('sled1', 'tackleSled', 20.6, 71, 0.15, yaw - 0.3)];
export const equipment = [
  put('life/butcher', 'crate', TABLE[0] + 1, TABLE[1] + 0.3, 0.15, south + 0.3),
  put('life/couch', 'tapingTable', ...COUCH, 0.083, south),
  put('life/desk', 'crate', DESK[0] + 0.9, DESK[1] + 0.5, -0.07, west, 1.1),
  put('life/stool', 'chair', DESK[0] + 0.2, DESK[1] + 1.2, -0.07, west),
  put('life/box', 'crate', ...BLANKETS, 0.353, west),
];
const [x, z] = FIRES[2].at;
export const roadside = [
  ...FIRES.flatMap(({ at, lantern }, i) =>
    lantern ? [] : [put('road/' + i + '/basket', 'fireBasket', ...at, [-0.712, -0.735, -1.044, 0, -1.105, -0.985, -0.847][i], i)],
  ),
  put('road/2/cart', 'cart', x - 4.6, z - 1.4, -1.025, west + 0.3, 1.2),
];
export const waiting = [
  put('road/2/chest', 'crate', x - 3.4, z - 2.7, -1.037, west + 0.7, 1.1),
  put('road/2/keg', 'keg', x - 5.2, z - 3.4, -1.021, 1),
];
// At the other end of the lift the chest and keg stand on the sacks.
export const loaded = [
  put('road/2/chest', 'crate', x - 4.5, z - 1, 0.715, west + 0.3, 1.1),
  put('road/2/keg', 'keg', x - 4.7, z - 1.92, 0.715, 1),
];

type Prop = ReturnType<typeof put>;
function set(id: string, list: Prop[], late = false): Piece {
  const at = list[0].position;
  const blocks = list.flatMap(({ model, position, yaw, size }) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return shapes[model].map(([u, y, v, w, h, d, surface = 'wood', pitch]): Block => ({
      at: [position[0] - at[0] + (c * u + s * v) * size, position[1] - at[1] + y * size, position[2] - at[2] + (c * v - s * u) * size],
      half: [(w * size) / 2, (h * size) / 2, (d * size) / 2],
      yaw,
      pitch,
      surface,
      look: 'none',
    }));
  });
  return { id, at, blocks, late: late || undefined, keys: [] };
}
export const gear = [
  set('guard post', guardPost),
  set('stadium equipment', equipment),
  set('tackling sleds', sleds),
  set('road camp', roadside, true),
  set('cart waits', waiting, true),
  set('cart loaded', loaded, true),
];
export function showing(id: string, pieces: readonly Piece[], state: { starts: number[]; gone: number[] } | undefined, tick: number) {
  const n = pieces.findIndex((p) => p.id === id);
  return !!state?.starts[n] && tick >= state.starts[n] && !state.gone.includes(n);
}
