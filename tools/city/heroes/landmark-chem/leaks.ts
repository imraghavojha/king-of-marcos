// Holes that show the sky from indoors, like quad-kit/leaks.ts, but every window and glazed door counts as closed: one looks out of those on purpose.
//   node --experimental-strip-types tools/city/heroes/landmark-chem/leaks.ts [slug] [rays]
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { buildHero } from '../../buildings/hero.ts';

const slug = process.argv[2] ?? 'landmark-chem', count = Number(process.argv[3] ?? 2500), { info, meshes, building } = await buildHero(slug, 0);
const places = JSON.parse(await readFile(`/tmp/${slug}-places.json`, 'utf8')) as [string, string, [number, number, number], string][];
const [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw), list: number[] = [];
for (const m of [meshes.near, meshes.glass, meshes.inside]) for (const v of m.index) list.push(m.position[v * 3], m.position[v * 3 + 1], m.position[v * 3 + 2]);
for (const p of building.panels) if (p.kind === 'window' || p.kind === 'door') {
  const g = new THREE.BoxGeometry(p.half[0] * 2 + 0.04, p.half[1] * 2 + 0.04, Math.max(0.04, p.half[2] * 2)).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p.center[0] - ox, p.center[1] - oy, p.center[2] - oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1))).toNonIndexed();
  list.push(...(g.getAttribute('position').array as Float32Array));
}
const bvh = new MeshBVH(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(list), 3))), ray = new THREE.Ray(), found = new Map<string, { n: number; from: string }>();
const local = (v: THREE.Vector3) => [v.x * c - v.z * s, -(v.x * s + v.z * c), v.y];
let shots = 0;
for (const [group, name, [x, y, z]] of places) {
  if (/Exterior|Outside/i.test(group) || /roof|deck|passage|yard|terrace|bay$/i.test(name)) continue;
  const eye = new THREE.Vector3(x - ox, y - oy + 1.6, z - oz);
  for (let i = 0; i < count; i++) {
    const h = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - h * h), a = i * 2.399963; ray.origin.copy(eye); ray.direction.set(r * Math.cos(a), h, r * Math.sin(a)); shots++;
    if (bvh.raycastFirst(ray, THREE.FrontSide)) continue;
    // The hole is about where the ray last leaves the solid from behind; if nothing is there, name the direction.
    const back = bvh.raycastFirst(ray, THREE.BackSide), p = local(eye.clone().addScaledVector(ray.direction, back ? back.distance : 5)), key = p.map((v) => Math.round(v / 1.5) * 1.5).join(', '), old = found.get(key);
    if (old) old.n++; else found.set(key, { n: 1, from: `${name}${back ? '' : ' (open air)'}` });
  }
}
const out = [...found].sort((a, b) => b[1].n - a[1].n);
console.log(`${slug}: ${shots} rays, ${out.reduce((n, l) => n + l[1].n, 0)} reach the sky at ${out.length} spots`);
for (const [key, l] of out.slice(0, 25)) console.log(`${String(l.n).padStart(5)}  near ${key}  seen from ${l.from}`);
