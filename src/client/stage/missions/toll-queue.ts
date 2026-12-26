import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import type { World } from '../../../sim/world.ts';
import { southQueue, stoppedAt, stoppedYaw } from '../../../../content/missions/02-toll-road/ines.ts';
import { shift } from '../score.ts';

// These cars are the 4.20 × 1.70 m metal panels of the south queue, never the car one can drive.
// In lane order, so two adjacent cars do not get the same roof, paint or wheel cover.
const roofs = [1, 0, 2, 1, 2, 1, 0, 2, 0, 1, 0, 2, 1, 0, 2, 1, 0, 2, 2, 1, 0];
const paint = [
  0xb0a795, 0x455157, 0x6b3130, 0x777974, 0xabaeac, 0x33424e, 0x856757, 0x464744, 0xbbbab1, 0x4d5a55, 0x6e3230, 0x8d918f, 0x4d5356,
  0xaaa493, 0x475564, 0x353c46, 0x9a978e, 0x60322c, 0x9ea199, 0x78695b, 0x3d4846,
];
const rubber = 0x1d1e20,
  seam = 0x131619,
  nickel = 0x989b98;
const sides = [-1, 1];
const axle = 1.28,
  track = 0.72,
  radius = 0.302;
const Y: Vec3 = [0, 1, 0];
const tint = (c: number, v: number) => new Color(c).multiplyScalar(v).getHex();

// One indexed mesh. Four corners per folded face keep the crease between two stampings.
export function queueShape(k: number, low: boolean, wheels: number[]) {
  const pos: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    finish: number[] = [],
    indices: number[] = [];
  const c = paint[k],
    model = roofs[k],
    dark = tint(c, 0.53),
    edge = tint(c, 1.18);
  const v = new Vector3(),
    u = new Vector3(),
    color = new Color();
  function face(col: number, out: Vec3, a: Vec3, b: Vec3, d: Vec3, e: Vec3, gloss = 0.44, metal = 0.14) {
    const start = pos.length / 3;
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    u.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]);
    v.cross(u).normalize();
    const reverse = v.x * out[0] + v.y * out[1] + v.z * out[2] < 0;
    if (reverse) v.negate();
    color.setHex(col);
    for (const p of [a, b, d, e]) {
      pos.push(...p);
      normals.push(v.x, v.y, v.z);
      colors.push(color.r, color.g, color.b);
      finish.push(gloss, metal, 0);
    }
    for (const i of reverse ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) indices.push(start + i);
  }
  function box(col: number, x: number, y: number, z: number, w: number, h: number, l: number) {
    const at = (a: number, b: number, t: number): Vec3 => [x + (a * w) / 2, y + (b * h) / 2, z + (t * l) / 2];
    for (const s of sides) {
      face(col, [s, 0, 0], at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1));
      face(col, [0, s, 0], at(-1, s, -1), at(1, s, -1), at(1, s, 1), at(-1, s, 1));
      face(col, [0, 0, s], at(-1, -1, s), at(1, -1, s), at(1, 1, s), at(-1, 1, s));
    }
  }

  // The sill steps in under the doors. Cut each arch from the actual side, with a dark return
  // to the wheel well. A tyre never has to poke through a painted box.
  const belt = 0.84,
    skirt = 0.185;
  const section: [number, number][] = [
    [-2.076, 0.28],
    [-1.94, skirt],
  ];
  for (const end of sides) {
    const n = low ? 6 : 12;
    section.push([end * axle - 0.385, skirt]);
    for (let j = 0; j <= n; j++) {
      const t = (Math.PI * j) / n;
      section.push([end * axle - 0.37 * Math.cos(t), 0.31 + 0.37 * Math.sin(t)]);
    }
    section.push([end * axle + 0.385, skirt]);
  }
  const rear = model === 2 ? [1.94, 2.006, 2.049, 2.076] : [1.94, 2.076];
  for (const z of rear) section.push([z, skirt + ((z - 1.94) / 0.136) * (0.28 - skirt)]);
  const width = (z: number) => {
    const d = Math.max(0, Math.abs(z) - 1.94);
    return 0.818 - (model === 2 && z > 0 ? 0.075 * (d / 0.136) ** 3 : d * 0.42);
  };
  for (const s of sides) {
    const out: Vec3 = [s, 0, 0];
    for (let j = 1; j < section.length; j++) {
      const [a, ha] = section[j - 1],
        [b, hb] = section[j];
      const row = (z: number, h: number): Vec3[] => [
        [s * 0.58, h, z],
        [s * (width(z) - 0.015), h, z],
        [s * (width(z) + 0.009), h + 0.038, z],
        [s * width(z), 0.754, z],
        [s * (width(z) - 0.057), belt, z],
      ];
      const l = row(a, ha),
        r = row(b, hb);
      for (const [i, col] of [seam, dark, c, edge].entries()) face(col, i === 0 ? [0, -1, 0] : out, l[i], r[i], r[i + 1], l[i + 1]);
    }
    if (!low) {
      for (const z of [-0.835, 0.22, 0.84]) box(dark, s * 0.819, 0.523, z, 0.007, 0.462, 0.011);
      for (const z of [0.098, 0.727]) {
        box(dark, s * 0.821, 0.695, z, 0.013, 0.045, 0.162);
        box(edge, s * 0.832, 0.706, z, 0.021, 0.024, 0.141);
      }
      box(dark, s * 0.821, 0.27, 0, 0.01, 0.075, 1.78);
      box(rubber, s * 0.79, 0.885, -0.68, 0.12, 0.076, 0.173);
      box(nickel, s * 0.801, 0.888, -0.592, 0.08, 0.052, 0.008);
    }
  }
  box(seam, 0, 0.414, 0, 1.17, 0.452, 4.12);

  // Long estate, short hatch and notchback. Separate sloping windscreen, quarter glass,
  // black ceramic borders, rain gutters and a roof with a shallow crown.
  const [foot, head, tail, hatch, top] = [
    [-1.03, -0.37, 0.79, 1.38, 1.215],
    [-1.12, -0.46, 1.26, 1.76, 1.247],
    [-1.05, -0.48, 1.64, 1.94, 1.255],
  ][model];
  const glass = k % 3 === 0 ? 0x334049 : 0x2d383d;
  const at = (s: number, t: number, f: number): Vec3 => {
    const a = foot + (head - foot) * t,
      b = hatch + (tail - hatch) * t;
    // Roll the estate roof into the rain channel, then turn the D-pillar into the rear glass.
    const roll = model === 2 ? Math.max(0, (t - 0.93) / 0.07) ** 3 : 0;
    const corner = model === 2 ? Math.max(0, (f - 0.93) / 0.07) ** 4 * Math.min(1, t / 0.93) : 0;
    return [
      s * (0.761 - 0.137 * t - 0.044 * roll - 0.052 * corner),
      belt + (top - belt) * t,
      a + (b - a) * f - f * 0.042 * roll,
    ];
  };
  const lip = model === 2 ? [0.93, 0.97, 0.989, 1] : [0.93, 1];
  for (const s of sides) {
    const pane = (l: number, r: number, bottom: number, high: number, col: number) =>
      face(col, [s, 0, 0], at(s, bottom, l), at(s, bottom, r), at(s, high, r), at(s, high, l), col === glass ? 0.18 : 0.38);
    const span = [0, 0.12, 0.88, ...lip];
    for (let i = 1; i < span.length; i++) {
      const l = span[i - 1], r = span[i];
      pane(l, r, 0, 0.075, nickel);
      for (let j = 1; j < lip.length; j++)
        pane(l, r, lip[j - 1], lip[j], j === 1 ? rubber : c);
    }
    let start = 0;
    for (const [end, col] of [
      [0.045, c],
      [0.48, glass],
      [0.535, rubber],
      [model ? 0.788 : 0.87, glass],
      ...(model
        ? [
            [0.816, rubber],
            [0.93, glass],
          ]
        : []),
      ...lip.slice(1).map((t) => [t, c]),
    ]) {
      pane(start, end, 0.075, 0.93, col);
      start = end;
    }
    const f = s < 0 ? 0 : 1;
    for (const [a, b, col] of [
      [0, 0.08, rubber],
      [0.08, 0.93, glass],
      ...lip.slice(1).map((t, i) => [lip[i], t, i === 0 ? rubber : c]),
    ])
      face(col, [0, 0, s], at(-1, a, f), at(1, a, f), at(1, b, f), at(-1, b, f), 0.19);
    // Bring the crown back to the glass at both ends, leaving no daylight over the seals.
    for (let i = 1; i < span.length; i++) {
      const l = span[i - 1], r = span[i];
      const roof = (t: number): Vec3 => [0, top + 0.024 * Math.min(1, t / 0.12, (1 - t) / 0.12), at(0, 1, t)[2]];
      face(c, Y, at(s, 1, l), at(s, 1, r), roof(r), roof(l));
    }
    const end = s * 2.076,
      z = s < 0 ? foot : hatch;
    for (const sign of sides) {
      const strip = s < 0 ? [z, -1.94, end] : z < 1.94 ? [z, ...rear] : rear;
      for (let i = 1; i < strip.length; i++) {
        const a = strip[i - 1],
          b = strip[i];
        face(c, Y, [0, belt, a], [sign * (width(a) - 0.057), belt, a], [sign * (width(b) - 0.057), belt, b], [0, belt, b]);
      }
    }
  }

  if (!low) {
    // Wiper blades lie along the slope of the screen. The estate has a second one on the hatch.
    for (const f of model === 2 ? [0, 1] : [0]) {
      const blade = (x: number, h: number): Vec3 => {
        const p = at(x, h, f);
        p[2] += f ? 0.006 : -0.006;
        return p;
      };
      for (const x of f ? [-0.4] : [-0.87, 0.015])
        face(rubber, Y, blade(x, 0.13), blade(x + 0.77, 0.16), blade(x + 0.77, 0.195), blade(x, 0.165));
    }
    // Pale dust below the run of a tyre and a few irregular chips in the rocker paint.
    for (const s of sides) {
      for (let j = 0; j < 12; j++) {
        const z = -0.86 + 0.145 * j,
          h = 0.295 + 0.035 * Math.sin(k * 3 + j * 15.1);
        face(
          j % 3 ? 0x524d45 : 0x60584b,
          [s, 0, 0],
          [s * 0.828, 0.235, z],
          [s * 0.828, 0.235, z + 0.144],
          [s * 0.828, h, z + 0.144],
          [s * 0.828, h - 0.017, z],
          0.83,
          0,
        );
      }
      if (model !== 2) box(rubber, s * 0.626, top - 0.012, (head + tail) / 2, 0.014, 0.024, tail - head);
    }
    // A torn maroon tie caught in the rear hatch of the car being searched.
    if (k === 5) {
      for (let j = 0; j < 6; j++) {
        const corner = (i: number, side: number): Vec3 => [
          0.276 + side * (0.051 - i * 0.003) + 0.018 * Math.sin(i * 1.3),
          0.836 - i * 0.057,
          i === 0 ? 2.076 : 2.095 + 0.003 * Math.sin(i * 2 + side),
        ];
        face(j % 2 ? 0x551d24 : 0x742932, [0, 0, 1], corner(j, -1), corner(j, 1), corner(j + 1, 1), corner(j + 1, -1), 0.92, 0);
      }
    }
  }
  // Stamped bumpers and recessed trim. The front points down -Z. Keep the amber inserts
  // in the same place on all three bodies so the flashing lenses land on their housings.
  for (const s of sides) {
    const estate = model === 2 && s > 0;
    if (estate) {
      // Close the tailgate right up to the curved quarter panels, including the lower returns.
      const x = width(2.076);
      const rows = [[x - 0.015, 0.28], [x + 0.009, 0.318], [x, 0.754], [x - 0.057, belt]];
      for (let i = 1; i < rows.length; i++) {
        const [a, y] = rows[i - 1], [b, h] = rows[i];
        face(c, [0, 0, 1], [-a, y, 2.076], [a, y, 2.076], [b, h, 2.076], [-b, h, 2.076]);
      }
    } else box(c, 0, 0.56, s * 2.057, 1.51, 0.556, 0.04);
    box(model === 1 ? rubber : dark, 0, 0.385, s * 2.061, estate ? 1.448 : 1.538, 0.164, 0.074);
    box(seam, 0, 0.631, s * 2.078, 0.862, 0.23, 0.012);
    box(0xacaea5, 0, 0.6, s * 2.088, 0.306, 0.147, 0.009);
    for (const side of sides) {
      if (estate) {
        // The hatch closes between the lamp clusters, above the bumper.
        box(seam, side * 0.465, 0.664, 2.078, 0.011, 0.347, 0.005);
        box(seam, side * 0.455, 0.48, 2.078, 0.029, 0.022, 0.005);
      }
      box(s < 0 ? 0xb3b7ae : 0x802327, side * (estate ? 0.602 : 0.568), 0.703, s * 2.083, estate ? 0.258 : 0.341, 0.143, 0.024);
      box(0x985728, side * 0.693, 0.72, s * 2.094, 0.103, 0.085, 0.009);
      if (!low) {
        box(s < 0 ? 0xd5d2ba : 0xc0bcb0, side * (estate ? 0.533 : 0.481), 0.68, s * 2.096, estate ? 0.096 : 0.125, 0.036, 0.006);
        box(rubber, side * 0.105, 0.642, s * 2.094, 0.01, 0.01, 0.004);
      }
    }
    if (estate) {
      box(seam, 0, 0.472, 2.078, 0.89, 0.012, 0.005);
      box(rubber, 0, 0.738, 2.086, 0.267, 0.082, 0.01);
      box(edge, 0, 0.758, 2.094, 0.224, 0.029, 0.011);
      if (!low) box(nickel, 0, 0.77, 2.099, 0.195, 0.006, 0.002);
    } else if (!low) {
      for (let i = 0; i < 3; i++) box(s === -1 ? 0x525557 : dark, 0, 0.705 + i * 0.023, s * 2.087, 0.776, 0.009, 0.006);
      box(nickel, 0, 0.756, s * 2.091, 0.075, 0.035, 0.01);
      box(0x2c2925, 0, 0.32, s * 2.098, 1.416, 0.021, 0.003);
    }
  }

  // Recess the hub, then roll the sidewall back into the arch. Ring zero is the contact patch.
  let wheel = 0;
  for (const s of sides)
    for (const end of sides) {
      const y = wheels[wheel++] + radius,
        n = low ? 12 : 24;
      const ring = (j: number, r: number, x: number): Vec3 => {
        const a = (j * 2 * Math.PI) / n;
        return [s * x, y - Math.cos(a) * r, end * axle + Math.sin(a) * r];
      };
      const profile = [
        [0.612, radius, rubber],
        [0.78, radius, rubber],
        [0.817, 0.276, rubber],
        [0.828, 0.195, nickel],
        [0.819, 0.174, seam],
        [0.806, 0.16, 0x444344],
        [0.806, 0.01, 0x444344],
      ];
      for (let j = 0; j < n; j++) {
        for (let i = 1; i < profile.length; i++) {
          const [x, r, col] = profile[i - 1],
            [xx, rr] = profile[i];
          const t = ((j + 0.5) * 2 * Math.PI) / n;
          const out: Vec3 = i === 1 ? [0, -Math.cos(t), Math.sin(t)] : [s, 0, 0];
          face(col, out, ring(j, r, x), ring(j + 1, r, x), ring(j + 1, rr, xx), ring(j, rr, xx), i < 4 ? 0.77 : 0.34, i < 4 ? 0 : 0.55);
        }
        if (!low && j % (model === 2 ? 3 : 4) === 0)
          face(nickel, [s, 0, 0], ring(j, 0.17, 0.819), ring(j + 1, 0.17, 0.819), ring(j + 2, 0.038, 0.824), ring(j - 1, 0.038, 0.824));
      }
      box(0x767977, s * 0.815, y, end * axle, 0.02, 0.083, 0.083);
    }
  const g = new BufferGeometry();
  for (const [name, data] of Object.entries({ position: pos, normal: normals, color: colors, finish }))
    g.setAttribute(name, new Float32BufferAttribute(data, 3));
  g.setIndex(indices);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export function stoppedCars(world: Pick<World, 'groundHeight' | 'panelBase'>, low: boolean) {
  const base = world.panelBase(southQueue.id);
  return stoppedAt.map((at, i) => {
    const heights = sides.flatMap((s) =>
      sides.map((end) => {
        const [x, y, z] = shift(at, track * s, 0, axle * end, stoppedYaw(i));
        const road = world.groundHeight(x, z, y + 0.65, true);
        return Math.abs(road - y) < 2.5 ? road - y : 0;
      }),
    );
    const offset = heights.reduce((a, b) => a + b, 0) / 4;
    return {
      index: base === undefined ? undefined : base + i,
      offset,
      geometry: queueShape(
        i,
        low,
        heights.map((y) => y - offset),
      ),
    };
  });
}
