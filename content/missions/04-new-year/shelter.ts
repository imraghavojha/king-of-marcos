import type { Vec3 } from '../../../src/shared/types.ts';

// The drawing and Rapier use the same strips. Only stretched canvas is a
// barrier. Hanging flaps and guy lines give way, and the ends stay open.
export interface Part {
  at: Vec3;
  size: Vec3;
  yaw: number;
  pitch: number;
  material: 'pole' | 'board' | 'canvas' | 'patch' | 'tin';
}
export function shelter(kind: 'tent' | 'lean', variant: number): Part[] {
  const list: Part[] = [];
  const panel = (material: Part['material'], at: Vec3, size: Vec3, yaw = 0, pitch = 0) => list.push({ material, at, size, yaw, pitch });
  const pole = (x: number, z: number, height: number, diameter = 0.1) => panel('pole', [x, height / 2, z], [diameter, height, diameter]);
  const sag = (t: number) => 0.12 * Math.sin(Math.PI * t);
  const sides = [-1, 1];
  if (kind === 'lean') {
    for (const s of sides) {
      pole(s * 1.7, -1, 2.1);
      pole(s * 1.7, 1.1, 1.1);
    }
    // Across the slope. The old individual boards tilted up toward the low end.
    for (let j = 0; j < 4; j++) {
      const a = j / 4,
        b = (j + 1) / 4,
        drop = 0.25 + sag(b) - sag(a);
      panel(
        'canvas',
        [0, 2.08 - a - sag(a) - drop / 2, -1.05 + (2.2 * (a + b)) / 2],
        [3.71, 0.035, Math.hypot(drop, 0.55) + 0.015],
        0,
        Math.atan2(drop, 0.55),
      );
    }
    panel('board', [0, 0.66, -0.2], [2.4, 0.06, 0.7]);
    for (const s of sides) panel('board', [s, 0.32, -0.2], [0.09, 0.64, 0.6]);
    for (let i = 0; i < 6; i++) {
      const height = 0.08 + 0.16 * (i % 3);
      panel('tin', [i * 0.33 - 0.9, 0.7 + height / 2, -0.2], [0.16, height, 0.16]);
    }
  } else if (variant < 2) {
    for (const s of sides) pole(0, s * 2.1, 2.55);
    panel('pole', [0, 2.35, 0], [0.09, 0.09, 4.7]);
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        const a = j / 4,
          b = (j + 1) / 4,
          run = 1.75 / 4;
        panel(
          'canvas',
          [s * (1.75 * (1 - a) - run / 2), (2.35 * (a + b)) / 2, 0],
          [4.23, Math.hypot(run, 2.35 / 4) + 0.018, 0.035],
          Math.PI / 2,
          -s * Math.atan2(run, 2.35 / 4),
        );
      }
  } else {
    pole(0, 0, 3.75, 0.12);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        turn = Math.PI / 2 - a,
        x = Math.cos(a),
        z = Math.sin(a),
        r = 2.3;
      const cloth = i % 4 === 1 ? 'patch' : 'canvas';
      if (i !== 12) panel(cloth, [r * x, 0.85, r * z], [0.94, 1.7, 0.035], turn);
      for (let j = 0; j < 3; j++) {
        const u = j / 3,
          v = (j + 1) / 3,
          t = (u + v) / 2,
          rise = 1.7 / 3 + sag(u) - sag(v);
        panel(
          cloth,
          [x * r * (1 - t), 1.68 + 1.7 * t - (sag(u) + sag(v)) / 2, z * r * (1 - t)],
          [1 - t + 0.1, Math.hypot(r / 3, rise) + 0.025, 0.035],
          turn,
          -Math.atan2(r / 3, rise),
        );
      }
    }
  }
  return list;
}
