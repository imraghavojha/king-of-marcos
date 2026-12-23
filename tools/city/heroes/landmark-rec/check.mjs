// node --experimental-strip-types tools/city/heroes/landmark-rec/check.mjs [part/parts]
// Builds the hall in memory, cuts the ground, then walks every route both ways and stands on every named place.
// Parts split the routes, so several processes can share the work: 0/3, 1/3, 2/3.
import fs from 'node:fs';
import { buildHero } from '../../buildings/hero.ts';
import { World } from '../../../../src/sim/world.ts';
import { HeightField } from '../../../../src/shared/height.ts';
import { cutGround } from '../../../../src/shared/city-load.ts';
import { stepMovement, newMotion } from '../../../../src/shared/movement.ts';
const [part, parts] = (process.argv[2] ?? '0/1').split('/').map(Number);
const { building, meshes, notes, cuts, sets } = await buildHero('landmark-rec', 0);
const site = JSON.parse(fs.readFileSync('tools/city/heroes/landmark-rec/site.json'));
if (part === 0) { console.log('panels', building.panels.length, 'triangles', JSON.stringify(Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.index.length / 3]))), 'sets', Object.keys(sets).join() || 'none'); for (const n of notes) console.log('note:', n); }
const file = fs.readFileSync('assets/built/city/ground/height.bin'), ground = new HeightField(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)); cutGround(ground, cuts);
const world = new World([building], ground), hidden = new Set(Object.values(sets).flatMap((runs) => runs.flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a + i))));
if (!process.env.SETS) for (const i of hidden) world.hp[i] = 0;
const info = JSON.parse(fs.readFileSync('tools/city/heroes/landmark-rec/hero.json')), c = Math.cos(info.yaw), sn = Math.sin(info.yaw);
const local = ([x, y, z]) => { const u = x - info.origin[0], v = info.origin[2] - z; return [c * u + sn * v, -sn * u + c * v, y - info.origin[1]].map((n) => +n.toFixed(2)); };
const what = (x, y, z) => world.nearby(x, z).filter((k) => { const p = world.boxes[k].panel, dx = x - p.center[0], dz = z - p.center[2], u = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw), v = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw); return world.hp[k] > 0 && Math.abs(u) < p.half[0] + 0.5 && Math.abs(v) < Math.max(p.half[2], p.half[1] * Math.abs(Math.sin(p.pitch))) + 0.5 && Math.abs(y + 0.9 - p.center[1]) < p.half[1] + 1.2; }).slice(0, 6).map((k) => `${k}:${world.boxes[k].panel.kind}/${world.boxes[k].panel.build}@${local(world.boxes[k].panel.center)}`);
let bad = 0;
if (part === 0) for (const [name, [x, y, z]] of Object.entries(site.places)) {
  const g = world.groundHeight(x, z, y + 0.5);
  if (Math.abs(g - y) > 0.4 || world.blocked(x, g, z, 0.33, 1.74)) { bad++; console.log('place', name, 'floor', (g - y).toFixed(2), Math.abs(g - y) > 0.4 ? '' : what(x, g, z).join(' ')); }
}
const routes = site.routes.flatMap((r) => [r, { name: r.name + ' (back)', path: [...r.path].reverse() }]).filter((_, i) => i % parts === part);
for (const { name, path } of routes) {
  let p = { position: [...path[0]], motion: newMotion(), velocity: [0, 0, 0], stance: 'stand', vehicle: null };
  p.position[1] = world.groundHeight(path[0][0], path[0][2], path[0][1] + 0.5);
  walk: for (let i = 1; i < path.length; i++) {
    const to = path[i], limit = Math.ceil(Math.hypot(...to.map((v, k) => v - path[i - 1][k])) * 14) + 60;
    for (let t = 0; ; t++) {
      const dx = to[0] - p.position[0], dz = to[2] - p.position[2];
      if (Math.hypot(dx, dz) < 0.3 && Math.abs(to[1] - p.position[1]) < 0.6) break;
      if (t > limit) { bad++; console.log('route', name, 'stuck at', local(p.position).join(), 'before', local(to).join(), what(...p.position).join(' ')); break walk; }
      p = stepMovement(p, { yaw: Math.atan2(-dx, -dz), pitch: 0, moveX: 0, moveY: 1, seq: t, buttons: 0, weaponSlot: 0 }, world);
    }
  }
}
// A horse way is 4 m by 3 m and level: three lanes, 1.25 m apart, each walked by a body 1.4 m wide and 2.8 m tall, gates gone.
if (part === parts - 1) for (const [name, path, gates] of site.horse ?? []) {
  const live = gates.flatMap((k) => site.gates[k]), hp = live.map((i) => world.hp[i]); live.forEach((i) => (world.hp[i] = 0));
  for (const lane of [-1.25, 0, 1.25]) { let ok = true; for (let i = 1; i < path.length && ok; i++) {
    const [a, b] = [path[i - 1], path[i]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L;
    for (let t = 0, n = Math.ceil(L / 0.25); t <= n && ok; t++) {
      const [x0, y, z0] = a.map((v, k) => v + ((b[k] - v) * t) / n), x = x0 + nx * lane, z = z0 + nz * lane, g = world.groundHeight(x, z, y + 0.5);
      if (Math.abs(g - y) > 0.4 || world.blocked(x, g + 0.1, z, 0.7, 2.8)) { bad++; ok = false; console.log('horse', name, 'lane', lane, 'at', local([x, g, z]).join(), 'step', (g - y).toFixed(2), what(x, g, z).join(' ')); }
    }
  } }
  live.forEach((i, k) => (world.hp[i] = hp[k]));
}
console.log(`part ${part + 1} of ${parts}: ${routes.length} walks, ${bad} problems`); process.exitCode = bad ? 1 : 0;
