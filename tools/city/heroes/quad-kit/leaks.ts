// Finds holes that show the sky from indoors. Fires rays from every named place in a hero and lists where any of them
// gets outside without meeting a surface that faces it, which is exactly what the renderer would leave blank.
//   node --experimental-strip-types tools/city/heroes/quad-kit/leaks.ts old-main [rays]
// Doorways and courts that really are open are covered with boxes for the test: "open": [[x0, y0, z0, x1, y1, z1], ...] in
// hero.json, in the model's axes.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { buildHero } from '../../buildings/hero.ts';

const [slug, count = '6000'] = process.argv.slice(2), here = fileURLToPath(new URL(`../${slug}/`, import.meta.url));
const { info, meshes } = await buildHero(slug, 0), { open = [] } = JSON.parse(await readFile(`${here}hero.json`, 'utf8')) as { open?: number[][] };
const places = JSON.parse(await readFile(`/tmp/${slug}-places.json`, 'utf8')) as [string, string, [number, number, number], string][];
const [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw);
const local = (x: number, y: number, z: number) => [x * c - z * s, -(x * s + z * c), y];  // from metres round the origin to the model's axes
const parts = [meshes.near, meshes.glass, meshes.inside], position = new Float32Array(parts.reduce((n, m) => n + m.index.length * 3, open.length * 108));
let at = 0;
for (const m of parts) for (const v of m.index) { position.set(m.position.subarray(v * 3, v * 3 + 3), at); at += 3; }
for (const o of open) {
  const g = new THREE.BoxGeometry(o[3] - o[0], o[5] - o[2], o[4] - o[1]).translate((o[0] + o[3]) / 2, (o[2] + o[5]) / 2, -(o[1] + o[4]) / 2).rotateY(info.yaw).toNonIndexed();
  position.set(g.getAttribute('position').array as Float32Array, at); at += 108;
}
const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)), bvh = new MeshBVH(geometry);
const top = info.ridge + 0.5, ray = new THREE.Ray(), found = new Map<string, { n: number; from: string; local: number[] }>();
let shots = 0;
for (const [group, name, [x, y, z]] of places) {
  if (/Outside|^Doors|Occupation|Statue|walk|furniture/i.test(group) || /entry|door$|door,|arches/i.test(name)) continue;
  for (const [dx, dz] of [[0, 0], [1.2, 0.7], [-0.9, 1.1], [0.6, -1.2]]) {
    const eye = new THREE.Vector3(x - ox + dx, y - oy + 1.6, z - oz + dz);
    if (dx || dz) {  // stay in the same room
      ray.origin.set(x - ox, y - oy + 1.6, z - oz); ray.direction.set(dx, 0, dz).normalize();
      const wall = bvh.raycastFirst(ray, THREE.FrontSide);
      if (wall && wall.distance < Math.hypot(dx, dz) + 0.3) continue;
    }
    for (let i = 0; i < Number(count); i++) {
      const h = 1 - 2 * (i + 0.5) / Number(count), r = Math.sqrt(1 - h * h), a = i * 2.399963;
      ray.origin.copy(eye); ray.direction.set(r * Math.cos(a), h, r * Math.sin(a)); shots++;
      if (bvh.raycastFirst(ray, THREE.FrontSide)) continue;
      // The hole is where the ray crosses the outline of the building for the first time.
      const e = local(eye.x, eye.y, eye.z), d = local(ray.direction.x, ray.direction.y, ray.direction.z);
      let t = Infinity;
      for (const ring of info.footprints) ring.forEach(([ax, ay], j) => {
        const [bx, by] = ring[(j + 1) % ring.length], ux = bx - ax, uy = by - ay, det = d[0] * uy - d[1] * ux;
        if (Math.abs(det) < 1e-9) return;
        const k = ((ax - e[0]) * uy - (ay - e[1]) * ux) / det, q = ((ax - e[0]) * d[1] - (ay - e[1]) * d[0]) / det;
        if (k > 0 && q >= 0 && q <= 1) t = Math.min(t, k);
      });
      const roof = d[2] > 0 ? (top - e[2]) / d[2] : Infinity;
      t = Math.min(t, roof);
      if (!Number.isFinite(t)) continue;
      const p = e.map((v, k) => v + d[k] * t);
      const key = p.map((v) => Math.round(v)).join(','), old = found.get(key);
      if (old) old.n++; else found.set(key, { n: 1, from: name, local: p.map((v) => Math.round(v * 100) / 100) });
    }
  }
}
const list = [...found.values()].sort((a, b) => b.n - a.n);
console.log(`${slug}: ${shots} rays, ${list.reduce((n, l) => n + l.n, 0)} reach the sky at ${list.length} spots`);
for (const l of list.slice(0, 40)) console.log(`  ${String(l.n).padStart(5)}  near x ${l.local[0]}, y ${l.local[1]}, z ${l.local[2]}  seen from ${l.from}`);
