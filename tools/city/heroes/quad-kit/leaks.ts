// Finds holes that show the sky from indoors. Fires rays from every named place in a hero and lists where any of them
// gets outside without meeting a surface that faces it, which is exactly what the renderer would leave blank.
//   node --experimental-strip-types tools/city/heroes/quad-kit/leaks.ts old-main [rays]
// Outer doorways that really stand open are listed in hero.json as "open": [[x, y, z, reach], ...] in the model's axes.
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
const parts = [meshes.near, meshes.glass, meshes.inside], position = new Float32Array(parts.reduce((n, m) => n + m.index.length * 3, 0));
let at = 0;
for (const m of parts) for (const v of m.index) { position.set(m.position.subarray(v * 3, v * 3 + 3), at); at += 3; }
const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)), bvh = new MeshBVH(geometry), box = new THREE.Box3().setFromBufferAttribute(geometry.getAttribute('position') as THREE.BufferAttribute);
const ray = new THREE.Ray(), found = new Map<string, { n: number; from: string; local: number[] }>();
let shots = 0;
for (const [group, name, [x, y, z]] of places) {
  if (/Outside|Occupation|Statue|walk|furniture/i.test(group)) continue;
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
      // Where it left: the last surface it passed through from behind, or the edge of the building.
      const behind = bvh.raycast(ray, THREE.DoubleSide).sort((p, q) => p.distance - q.distance)[0], out = behind ? behind.point : ray.intersectBox(box, new THREE.Vector3()) ?? eye, p = local(out.x, out.y, out.z);
      if (open.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < o[3])) continue;
      const key = p.map((v) => Math.round(v)).join(','), old = found.get(key);
      if (old) old.n++; else found.set(key, { n: 1, from: name, local: p.map((v) => Math.round(v * 100) / 100) });
    }
  }
}
const list = [...found.values()].sort((a, b) => b.n - a.n);
console.log(`${slug}: ${shots} rays, ${list.reduce((n, l) => n + l.n, 0)} reach the sky at ${list.length} spots`);
for (const l of list.slice(0, 40)) console.log(`  ${String(l.n).padStart(5)}  near x ${l.local[0]}, y ${l.local[1]}, z ${l.local[2]}  seen from ${l.from}`);
