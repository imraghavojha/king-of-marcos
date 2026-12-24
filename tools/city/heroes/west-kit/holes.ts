// Where does a room show its missing sides? Quicker and quieter than quad-kit/leaks.ts: glass counts as solid from both sides, and the eyes stand on the
// routes of walks.json (every 2 m, so on stairs and in passages too) as well as at the named places.
//   node --experimental-strip-types tools/city/heroes/west-kit/holes.ts <slug> [rays per eye, 1200] [list length, 30]
// "through": the first surface on the way is seen from behind, which the renderer leaves out, and nothing stands within 0.6 m behind it.
// "gap": the ray meets no surface at all and leaves the building. Doors that stand open to the outside are gaps too: judge by the place.
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { buildHero } from '../../buildings/hero.ts';

const [slug, count = '1200', long = '30'] = process.argv.slice(2), N = +count, here = new URL(`../${slug}/`, import.meta.url);
const { info, meshes } = await buildHero(slug, 0), [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw);
const world = (x: number, y: number, z: number) => new THREE.Vector3(x * c - y * s, z, -x * s - y * c), local = (p: THREE.Vector3) => [p.x * c - p.z * s, -(p.x * s + p.z * c), p.y];
const tree = (list: typeof meshes.near[]) => { const position = new Float32Array(list.reduce((n, m) => n + m.index.length * 3, 0)); let at = 0; for (const m of list) for (const v of m.index) { position.set(m.position.subarray(v * 3, v * 3 + 3), at); at += 3; } return new MeshBVH(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3))); };
const solid = tree([meshes.near, meshes.inside]), glass = tree([meshes.glass]), ray = new THREE.Ray();
const eyes: { at: THREE.Vector3; from: string }[] = [], seen = new Set<string>();
const eye = (p: THREE.Vector3, from: string) => { const key = p.toArray().map((v) => Math.round(v / 1.2)).join(); if (!seen.has(key)) { seen.add(key); eyes.push({ at: p, from }); } };
for (const [name, points] of Object.entries(JSON.parse(await readFile(new URL('walks.json', here), 'utf8')) as Record<string, number[][]>)) points.forEach((q, i) => {
  const a = points[Math.max(0, i - 1)], n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) / 2));
  for (let k = 1; k <= n; k++) eye(world(a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n, a[2] + (q[2] - a[2]) * k / n + 1.6), name);
});
for (const [, name, p] of JSON.parse(await readFile(`/tmp/${slug}-places.json`, 'utf8')) as [string, string, number[]][]) eye(new THREE.Vector3(p[0] - ox, p[1] - oy + 1.6, p[2] - oz), name);
const up = new THREE.Vector3(0, 1, 0), inside = eyes.filter((e) => { ray.origin.copy(e.at); ray.direction.copy(up); return solid.raycastFirst(ray, THREE.FrontSide); });
const found = new Map<string, { n: number; from: { at: THREE.Vector3; from: string }; at: number[]; dirs: number[] }>(); let shots = 0;
const note = (kind: string, p: THREE.Vector3, from: { at: THREE.Vector3; from: string }, d: THREE.Vector3) => { const at = local(p), key = `${kind} ${at.map((v) => Math.round(v / 1.5)).join()}`, old = found.get(key), way = local(d); if (old) { old.n++; way.forEach((v, i) => (old.dirs[i] += v)); } else found.set(key, { n: 1, from, at, dirs: way }); };
for (const e of inside) for (let i = 0; i < N; i++) {
  const h = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - h * h), a = i * 2.399963 + e.at.x; ray.origin.copy(e.at); ray.direction.set(r * Math.cos(a), h, r * Math.sin(a)); shots++;
  const pane = glass.raycastFirst(ray, THREE.DoubleSide)?.distance ?? Infinity, first = solid.raycastFirst(ray, THREE.DoubleSide);
  if (!first) { if (pane === Infinity) note('gap', ray.at(3, new THREE.Vector3()), e, ray.direction); continue; }
  if (first.distance > pane || first.face!.normal.dot(ray.direction) < 0) continue;
  const front = solid.raycastFirst(ray, THREE.FrontSide)?.distance ?? Infinity;
  if (Math.min(front, pane) - first.distance > 0.6 && first.distance > 0.25) note('through', first.point, e, ray.direction);
}
const list = [...found].sort((a, b) => b[1].n - a[1].n);
console.log(`${slug}: ${inside.length} eyes indoors, ${shots} rays, ${list.filter(([k]) => k[0] === 't').reduce((n, l) => n + l[1].n, 0)} through, ${list.filter(([k]) => k[0] === 'g').reduce((n, l) => n + l[1].n, 0)} gaps`);
for (const [k, l] of list.filter(([k]) => !process.env.ONLY || k.startsWith(process.env.ONLY)).slice(0, +long)) console.log(`${String(l.n).padStart(5)} ${k.split(' ')[0].padEnd(7)} ${local(l.from.at).map((v) => v.toFixed(1))}>${l.at.map((v) => v.toFixed(1))}  ${l.from.from.slice(0, 50)}`);  // the eye and the spot, as look.mjs takes them
