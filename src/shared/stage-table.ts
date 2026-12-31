import type { Block, Piece } from './course.ts';
import type { Vec3 } from './types.ts';

// The common oak table. Keep the open underside for shots, feet and the lens.
export const top: Vec3 = [1.3, 0.063, 0.71],
  board = 0.766,
  leg = 0.041,
  length = 0.761,
  legs = [-1, 1].flatMap((s) => [-1, 1].map((z) => [s * 0.56, z * 0.261]));

export function stageTable(id: string, at: Vec3, yaw: number): Piece {
  return {
    id,
    at,
    yaw,
    keys: [],
    blocks: [
      { at: [0, board, 0], half: [top[0] / 2, top[1] / 2, top[2] / 2], surface: 'wood', look: 'none' },
      ...legs.map(([x, z]): Block => ({ at: [x, length / 2, z], half: [leg / 2, length / 2, leg / 2], surface: 'metal', look: 'none' })),
    ],
  };
}
