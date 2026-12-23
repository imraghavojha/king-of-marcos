// Light on a table 0.76 m up, lamps plus the baked share, median over each room. node tools/city/heroes/arba/lux.mjs
import { readFileSync } from 'node:fs';
import { DataUtils } from 'three';
const rooms = { arba: [['Living room', 'home', -17.9, -20.4, -14, -11.6, 6.5], ['Bedroom 1', 'home', -13, -20.4, -10.8, -17.4, 6.5], ['Hall', 'home', -13, -16.4, -6, -15.4, 6.5], ["Neighbour's living room", 'home', -5, -20, -1.2, -12, 6.5], ['Corridor, floor 3', 'block', -22, -10.4, 22, -9, 6.5], ['North stair hall, floor 2', 'block', 3.8, -20, 5.5, -11.4, 3.25]],
  'arba-club': [['Lounge', 'club', -2.4, -3, 8.2, 9.4, 0], ['Games room', 'club', -15, -18, -2, -7.6, 0], ['Gym', 'club', -14.8, 1, -3.4, 9.4, 0], ['Mail room', 'club', 13.8, 4.4, 20, 13, 0]] };
for (const [slug, list] of Object.entries(rooms)) {
  const dir = new URL(`../${slug}/`, import.meta.url), site = JSON.parse(readFileSync(new URL('fixtures.json', dir))), c = Math.cos(site.yaw), s = Math.sin(site.yaw), o = site.origin;
  for (const [name, volume, x0, y0, x1, y1, floor] of list) {
    const row = [name.padEnd(26)];
    for (const share of ['lamps', 'small']) {
      const f = readFileSync(new URL(`${volume}.${share}.bin`, dir)), b = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), n = new Uint32Array(b, 8, 3), a = new Float32Array(b, 20, 6), d = new Uint16Array(b, 44), all = [];
      for (let x = x0; x <= x1; x += 0.6) for (let y = y0; y <= y1; y += 0.6) {
        const p = [o[0] + x * c - y * s, o[1] + floor + 0.76, o[2] - x * s - y * c];
        let lux = 0;
        for (const l of site.lights) {
          if (l.grid !== (share === 'lamps')) continue;
          const v = l.position.map((q, k) => q - p[k]), r = Math.hypot(...v), up = v[1] / r;
          if (r >= l.radius || v[1] <= 0 || v[1] > 3.2) continue;
          const t = l.angle ? Math.min(1, Math.max(0, (up - Math.cos(l.angle)) / (Math.cos(l.angle * (1 - l.softness)) - Math.cos(l.angle)))) : 1;
          lux += ((l.candela * up) / r ** 2) * (1 - (r / l.radius) ** 4) ** 2 * t * t * (3 - 2 * t);
        }
        const [i, j, k] = p.map((q, m) => Math.min(n[m] - 1, Math.max(0, Math.round((q - a[m]) / a[m + 3])))), at = 12 * ((k * n[1] + j) * n[0] + i) + 4, h = (q) => DataUtils.fromHalfFloat(d[at + q]);
        all.push(lux + Math.max(h(3) * 0.12, h(3) + h(1)));
      }
      row.push(`${share} ${all.sort((p, q) => p - q)[all.length >> 1].toFixed(0)} lux`);
    }
    console.log(row.join('  '));
  }
}
