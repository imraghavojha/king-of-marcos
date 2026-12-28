import type { Vec3 } from '../../shared/types.ts';
import { Part, brass, steel, tar, wood } from './kit.ts';
import { face, mix, type Frame } from './score.ts';

const coat = 0x83573f,
  mane = 0x41342e,
  tack = 0x51362b,
  stocking = 0xb5a48a;
const sides = [-1, 1];
/** The empty saddle is scenery. Live mounts are always drawn by the army. */
export const crossing = {
  line(p: Part) {
    for (let i = 0; i < 2; i++) {
      const x = i === 0 ? 0 : 10,
        end = i === 0 ? 10 : 23;
      p.line(
        0xc19567,
        [
          [x, 0, 0],
          [(x + end) * 0.5, -0.231, 0],
          [end, 0, 0],
        ],
        0.047,
      );
    }
  },
  mare(p: Part) {
    p.egg(coat, [0, 1.205, 0.012], [0.665, 0.753, 1.67]);
    p.egg(coat, [0, 1.26, 0.532], [0.702, 0.784, 0.783]);
    p.egg(coat, [0, 1.236, -0.499], [0.648, 0.771, 0.685]);
    p.egg(coat, [0, 1.539, -0.728], [0.421, 1.006, 0.557], [-0.6, 0, 0]);
    p.egg(mane, [0, 1.641, -0.58], [0.208, 1.064, 0.224], [-0.688, 0, 0]);
    p.egg(coat, [0, 1.872, -1.041], [0.315, 0.406, 0.415]);
    p.egg(coat, [0, 1.745, -1.212], [0.239, 0.568, 0.258], [0.621, 0, 0]);
    p.egg(0x574039, [0, 1.553, -1.339], [0.243, 0.217, 0.248]);
    p.egg(mane, [0, 0.996, 1.021], [0.177, 1.133, 0.241], [-0.24, 0, 0]);
    for (const side of sides) {
      p.egg(coat, [side * 0.083, 2.102, -0.983], [0.076, 0.234, 0.094], [-0.21, 0, -0.14 * side]);
      p.egg(tar, [side * 0.13, 1.91, -1.14], [0.062, 0.047, 0.059]);
      p.egg(tar, [side * 0.083, 1.565, -1.42], [0.054, 0.065, 0.044]);
      p.line(
        tack,
        [
          [side * 0.116, 2.017, -0.942],
          [side * 0.154, 1.81, -1.046],
          [side * 0.117, 1.58, -1.306],
        ],
        0.026,
      );
      p.ring(brass, [side * 0.124, 1.577, -1.306], 0.087, 0.087, [0, 1.571, 0]);
      p.line(
        tack,
        [
          [side * 0.124, 1.58, -1.308],
          [side * 0.261, 1.206, -0.77],
          [side * 0.327, 1.465, -0.211],
        ],
        0.015,
      );
      p.box(0x77382f, [side * 0.286, 1.369, 0.016], [0.076, 0.452, 0.774], [0.057, 0, side * 0.23], 0.032);
      p.box(tack, [side * 0.337, 1.274, -0.074], [0.039, 0.57, 0.067], [0.083, 0, side * 0.106], 0.016);
      p.ring(steel, [side * 0.37, 0.931, -0.048], 0.147, 0.162, [0, 1.571, 0]);
    }
    p.egg(tack, [0, 1.56, 0.008], [0.706, 0.194, 0.742]);
    p.egg(wood, [0, 1.642, 0.291], [0.602, 0.139, 0.153]);
    p.egg(tack, [0, 1.635, -0.271], [0.473, 0.16, 0.143]);
  },
  fore(p: Part) {
    p.egg(coat, [0, -0.12, 0.017], [0.242, 0.552, 0.294], [-0.22, 0, 0]);
    p.rod(coat, [0, -0.21, 0.043], [0, -0.61, -0.016], 0.133);
    p.egg(coat, [0, -0.59, -0.013], [0.141, 0.165, 0.161]);
  },
  hind(p: Part) {
    p.egg(coat, [0, -0.083, 0], [0.306, 0.662, 0.425], [0.54, 0, 0]);
    p.rod(coat, [0, -0.239, -0.101], [0, -0.608, 0.159], 0.161);
    p.egg(coat, [0, -0.581, 0.151], [0.153, 0.178, 0.182]);
  },
  hoof(p: Part) {
    p.rod(coat, [0, 0, 0], [0, -0.321, 0], 0.09);
    p.rod(stocking, [0, -0.319, 0], [0, -0.45, -0.021], 0.083);
    p.egg(stocking, [0, -0.442, -0.025], [0.114, 0.132, 0.133]);
    p.rod(stocking, [0, -0.438, -0.018], [0, -0.535, -0.063], 0.079);
    p.turn(
      tar,
      [0, -0.61, -0.069],
      [
        [0, 0],
        [0.08, 0],
        [0.082, 0.032],
        [0.053, 0.105],
        [0, 0.105],
      ],
    );
  },
};
/** A horse without a rider, on its way home. */
export function crossingHorse(f: Frame, a: Vec3, b: Vec3) {
  const t = Math.max(0, f.age('sky/unridden-horse') / 4.6);
  if (t >= 1) return;
  const yaw = face(a, b);
  // One length behind the rear bearer. Start with all four feet down.
  const phase = t * 6.5 * Math.PI * 2, stride = Math.min(1, t * 12);
  const at = mix(f.at(a, 0, 0, 3.6, yaw), b, t);
  f.put('mare', 'mare', f.at(at, 0, 0.023 * stride * Math.cos(2 * phase)), { yaw, pitch: 0.028 * Math.sin(phase) });
  for (const s of sides)
    for (const z of sides) {
      const k = phase + (s < 0 ? Math.PI : 0) + (z > 0 ? 0.73 : 0);
      const swing = Math.sin(k) * 0.34 * stride,
        knee = swing + (z > 0 ? -0.57 : 0.72) * Math.max(0, Math.cos(k)) * stride;
      const hip = f.at(at, s * 0.196, 1.183, z * 0.539, yaw);
      const joint = f.at(hip, 0, -0.595 * Math.cos(swing), -0.595 * Math.sin(swing) + (z > 0 ? 0.143 : 0), yaw);
      f.put('upper' + s + ':' + z, z > 0 ? 'hind' : 'fore', hip, { yaw, pitch: swing });
      f.put('lower' + s + ':' + z, 'hoof', joint, { yaw, pitch: knee });
    }
}
