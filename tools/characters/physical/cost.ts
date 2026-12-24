// What bodies cost: whole steps of the engine with everything round them, at sixty pictures a second, for 1, 4 and 16.
import { newPose, type Pose } from '../../../src/client/characters/physical/parts.ts';
import { Follow } from '../../../src/client/characters/physical/follow.ts';
import type { Ground } from '../../../src/client/characters/physical/ground.ts';
import { Physics } from '../../../src/client/characters/physical/physics.ts';
import { ready, RAPIER } from './course.ts';

const ground: Ground = { floor: (x, z) => 0.03 * Math.sin(x * 2) * Math.cos(z * 2), grip: () => 0.9, near: () => 0 };
export async function cost(folder: string) {
  const { rig } = await ready(folder), bones = { rest: rig.rest, parent: rig.parent }, rows: Record<string, unknown>[] = [];
  const poses = (n: number) => Array.from({ length: n }, (_, i) => { const p = newPose(); for (let b = 0; b < 28; b++) { p.p[b * 3] = rig.rest[b * 3] + (i % 4) * 2.5; p.p[b * 3 + 1] = rig.rest[b * 3 + 1]; p.p[b * 3 + 2] = rig.rest[b * 3 + 2] + Math.floor(i / 4) * 2.5; } return p; });
  const time = (name: string, n: number, warm: () => void, frame: (f: number) => void) => { for (let f = 0; f < 240; f++) { if (f % 60 === 0) warm(); frame(f); } const t: number[] = [], heap = process.memoryUsage().heapUsed; for (let f = 0; f < 600; f++) { if (f % 60 === 0) warm(); const a = performance.now(); frame(f); t.push(performance.now() - a); } const grown = process.memoryUsage().heapUsed - heap; t.sort((a, b) => a - b); rows.push({ what: name, bodies: n, 'mean ms': +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(3), 'median ms': +t[300].toFixed(3), 'p95 ms': +t[570].toFixed(3), 'worst ms': +t[599].toFixed(2), 'KB a frame': grown > 0 ? +(grown / 600 / 1024).toFixed(1) : '(swept)' }); };
  const names = ['armL', 'torso', 'legR', 'head'] as const;
  for (const n of [1, 4, 16]) {
    const P = poses(n);
    { const w = new Physics(RAPIER), b = P.map(() => w.body(bones)), truth = P.map((p) => ({ acts: true, falls: false, dead: false, aims: 0, x: p.p[0], z: p.p[2], vx: 0, vz: 0 })); time('b on his feet', n, () => b.forEach((x, i) => x.shove(P[i], names[i % 4], 1.6 * Math.sin(i + 1), 0, 1.6 * Math.cos(i + 1), undefined, 0.5, 0.2)), () => w.step(1 / 60, (x) => P[w.bodies.indexOf(x)], (x) => truth[w.bodies.indexOf(x)], ground)); }
    { const w = new Physics(RAPIER), b = P.map(() => w.body(bones)), truth = P.map((p) => ({ acts: false, falls: true, dead: false, aims: 0, x: p.p[0], z: p.p[2], vx: 0, vz: 0 })); time('b falling and lying', n, () => b.forEach((x, i) => { x.end(); x.collapse(P[i]); x.shove(P[i], 'torso', 2 * Math.sin(i + 1), 0, 2 * Math.cos(i + 1)); }), () => w.step(1 / 60, (x) => P[w.bodies.indexOf(x)], (x) => truth[w.bodies.indexOf(x)], ground)); }
    { const w = new Physics(RAPIER), b = P.map(() => new Follow(RAPIER, w.world, bones)); w.world.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, -0.5, 0).setCollisionGroups(0x00020004)); w.world.timestep = 1 / 60; time('c follow', n, () => b.forEach((x, i) => x.hit(P[i] as Pose, names[i % 4], 1.6, 0, 0)), () => { b.forEach((x, i) => x.before(1 / 60, P[i])); w.world.step(); b.forEach((x, i) => x.show(P[i])); }); }
  }
  return rows;
}
