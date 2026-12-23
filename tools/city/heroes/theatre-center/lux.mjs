import { Site } from './kit.mjs';
import fs from 'node:fs';
import { DataUtils } from 'three';
for (const [name, rooms] of [
  [
    'jc-kellam',
    [
      ['Office', -11, -14, 5, -11.4, 15.59],
      ['Lobby', -9, 20, 2, 27, 1.02],
      ['Banquet', -13, 3, 1, 10, 37.55],
    ],
  ],
  ['dorm-tower', [['Lobby', -5, -6, 5, 5, 0.34]]],
  ['dorm-jackson', [['Lobby', -3, 0, 3, 12, 0.26]]],
  ['dorm-san-jacinto', [['Lobby', -6, -23, 6, -14, 0.29]]],
]) {
  const s = new Site(name),
    site = JSON.parse(fs.readFileSync(new URL('site.json', s.dir)));
  const bytes = new Uint8Array(fs.readFileSync(new URL('probes.bin', s.dir))).buffer;
  const grid = new Uint32Array(bytes, 8, 3),
    axis = new Float32Array(bytes, 20, 6),
    data = new Uint16Array(bytes, 44);
  for (const [room, x, y, X, Y, z] of rooms) {
    const levels = [],
      indirect = [];
    for (let u = x; u < X; u += 0.43)
      for (let v = y; v < Y; v += 0.43) {
        const p = s.world([u, v, z + 0.76]);
        let total = 0;
        for (const l of site.lights) {
          const [a, h, b] = l.position.map((w, j) => w - p[j]);
          if (h <= 0 || h > 3.8 || (l.floor !== undefined && p[1] < l.floor)) continue;
          const r = Math.hypot(a, b, h),
            cos = h / r;
          if (r >= l.radius) continue;
          const c = l.angle
            ? Math.max(0, Math.min(1, (cos - Math.cos(l.angle)) / (Math.cos(l.angle * (1 - l.softness)) - Math.cos(l.angle))))
            : 1;
          total += ((l.candela * cos) / r ** 2) * (1 - (r / l.radius) ** 4) ** 2 * c * c * (3 - 2 * c);
        }
        const [i, j, k] = p.map((v, m) => Math.round((v - axis[m]) / axis[m + 3]));
        const start = 12 * ((k * grid[1] + j) * grid[0] + i);
        const val = (idx) => DataUtils.fromHalfFloat(data[start + idx]);
        const gi =
          i >= 0 && j >= 0 && k >= 0 && i < grid[0] && j < grid[1] && k < grid[2]
            ? Math.max(val(7) * 0.12, val(7) + val(5))
            : 0;
        levels.push(total + gi);
        indirect.push(gi);
      }
    const med = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)].toFixed(0);
    console.log(name, room, 'desk lux', med(levels), 'including', med(indirect), 'from nearest probe');
  }
}
