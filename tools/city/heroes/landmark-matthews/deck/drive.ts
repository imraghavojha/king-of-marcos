// Drives the game's own vehicles through a car park, with a player at the wheel, real inputs and the game's own ticks.
//   GAME_ROOT=/tmp/stage: cd /tmp/stage && node --experimental-strip-types tools/city/heroes/landmark-matthews/deck/drive.ts <slug> [--kind pickup] [--cruise 14] [--only word] [--trace]
// `drives.json` holds routes in the model's axes: { name: { points: [[x, y, z], ...], round?: 14 } }; `round` says how much the driver cuts corners (60 at speed, 14 with care), `bend` the most speed in a bend.
// `chase` = { after, columns: [x, y, z, then the point of the road above it], least }: one way only; each column is shot away when the truck is `after` metres past its point, and at least `least` floors must be down at the end. Every route is driven as given and back again.
// Each tick it asks the world for the ground under all four wheels and fails on: a wheel that has no floor within 12 cm of the plane of the others, a body
// that sinks or floats more than 15 cm, a knock against something, less than 1.95 m of free height, the wrong level, a car that stops.
import { readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../../src/shared/height.ts';
import type { Vec3, VehicleId } from '../../../../../src/shared/types.ts';
import { Game } from '../../../../../src/sim/index.ts';
import { addVehicle, enter } from '../../../../../src/sim/vehicles.ts';
import { handling } from '../../../../../src/shared/vehicle.ts';
import { SPECS } from '../../../../../src/client/vehicles/specs.ts';

const args = process.argv.slice(2), slug = args[0], option = (name: string, other: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? other : args[i + 1]; };
const kind = option('kind', 'pickup') as VehicleId, cruise = Number(option('cruise', '14')), only = option('only', ''), trace = args.includes('--trace');
const bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH)); cutGround(ground, index.cuts ?? []);
const here = `tools/city/heroes/${slug}`, { origin: o, yaw } = JSON.parse(readFileSync(`${here}/hero.json`, 'utf8')), c = Math.cos(yaw), s = Math.sin(yaw);
const world = ([x, y, z]: Vec3): Vec3 => [o[0] + x * c - y * s, o[1] + z, o[2] - x * s - y * c], local = (p: Vec3): Vec3 => { const dx = p[0] - o[0], dz = p[2] - o[2]; return [dx * c - dz * s, -(dx * s + dz * c), p[1] - o[1]]; };
const buildings = tilesNear(index, o[0], o[2], 90).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings), wheels = SPECS[kind as 'pickup'].wheels as unknown as { center: Vec3 }[], spec = handling[kind];
const routes = JSON.parse(readFileSync(`${here}/drives.json`, 'utf8')) as Record<string, { points: Vec3[]; cruise?: number; round?: number; bend?: number; chase?: { after: number; columns: number[][]; least: number } }>;
let bad = 0, runs = 0;
for (const [name, route] of Object.entries(routes)) for (const back of [false, true]) {
  if (only && !name.includes(only) || back && route.chase) continue;
  runs++;
  const line = (back ? [...route.points].reverse() : route.points), top = route.cruise ?? cruise;
  // The line in steps of half a metre, with the corners cut round so that a driver's line comes out.
  const way: Vec3[] = []; for (let i = 0; i + 1 < line.length; i++) { const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), n = Math.max(1, Math.round(l / 0.5)); for (let k = 0; k < n; k++) way.push([0, 1, 2].map((j) => line[i][j] + (line[i + 1][j] - line[i][j]) * k / n) as Vec3); } way.push(line[line.length - 1]);
  for (let r = 0; r < (route.round ?? 60); r++) for (let i = 1; i + 1 < way.length; i++) for (const j of [0, 1]) way[i][j] = (way[i - 1][j] + way[i + 1][j]) / 2;
  const bend = way.map((_, i) => { const a = way[Math.max(0, i - 4)], b = way[i], d = way[Math.min(way.length - 1, i + 4)], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(d[1] - b[1], d[0] - b[0]), turn = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))); return turn / 2; });
  const g = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings }), W = g.world;
  const from = world(way[0]), to = world(way[3]); from[1] = W.groundHeight(from[0], from[2], from[1] + 0.6, true);
  addVehicle(g, kind, from, Math.atan2(from[0] - to[0], from[2] - to[2])); const v = g.s.vehicles[g.s.vehicles.length - 1], p = g.s.players[0]; p.position = [from[0] - Math.cos(v.yaw) * (spec.width + 0.6), from[1], from[2] + Math.sin(v.yaw) * (spec.width + 0.6)];
  if (!enter(g, p)) { console.log(`${slug} FAIL ${name}: the player cannot get in at ${way[0]}`); bad++; continue; }
  let at = 0, seq = 0, slow = 0, fastest = 0, ticks = 0, wheel = 0, sink = 0, room = 9, steep = 0, trouble = '', far = 0, brakes = 0;
  // The columns that go behind it: which box, and at which step of the way.
  const near = (q: number[]) => { let best = 0, d = Infinity; way.forEach((w, i) => { const e = Math.hypot(w[0] - q[0], w[1] - q[1], (w[2] - q[2]) * 4); if (e < d) { d = e; best = i; } }); return best; };
  const shots = (route.chase?.columns ?? []).map((q) => { const box = W.boxes.findIndex((b) => { const p = local(b.panel.center); return b.panel.kind === 'column' && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.3; }); if (box < 0) trouble ||= `no column at ${q.slice(0, 3)}`; return { box, step: near(q.slice(3)) + 2 * route.chase!.after }; }), full = Float64Array.from(W.hp); let gap = Infinity;
  const fallen = () => W.boxes.flatMap((b, i) => (b.panel.kind === 'floor' && full[i] > 0 && W.hp[i] <= 0 ? [i] : []));
  while (at < way.length - 3 && !trouble && ticks < 9000) {
    const q = local(v.position); let best = Infinity; for (let i = at; i < Math.min(way.length, at + 24); i++) { const d = Math.hypot(way[i][0] - q[0], way[i][1] - q[1]); if (d < best) { best = d; at = i; } }
    far = Math.max(far, best);
    const reach = Math.max(5, Math.round((2.4 + Math.abs(v.speed) * 0.36) * 2)), aim = world(way[Math.min(way.length - 1, at + reach)]), heading = Math.atan2(v.position[0] - aim[0], v.position[2] - aim[2]), error = Math.atan2(Math.sin(v.yaw - heading), Math.cos(v.yaw - heading));
    let limit = top; for (let i = 0; i < 44; i++) { const b = bend[Math.min(way.length - 1, at + i)]; if (b > 0.004) limit = Math.min(limit, Math.sqrt((Math.min(route.bend ?? 8.5, 0.95 / b) ) ** 2 + 2 * 9 * i * 0.5)); }
    const drive = v.speed > limit + 0.6 ? 0 : v.speed < limit ? 1 : 0, brake = v.speed > limit + 1.2; if (brake) brakes++;
    g.input(0, { seq: seq++, buttons: brake ? 16 : 0, moveX: Math.max(-1, Math.min(1, error * 2.6)), moveY: drive, yaw: 0, pitch: 0, weaponSlot: 0 } as never);
    for (const q of shots) if (q.box >= 0 && at >= q.step) { if (W.hp[q.box] > 0) W.damage(g, q.box, Infinity, [0, -10, 0], W.boxes[q.box].panel.center); q.box = -1; }
    const health = v.health, before = v.speed; g.tick(); ticks++; p.health = 100; fastest = Math.max(fastest, v.speed);
    const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), P = v.position, under = wheels.map(({ center: [a, , b] }) => { const x = P[0] + a * cy + b * sy, z = P[2] - a * sy + b * cy; return [a, b, W.groundHeight(x, z, P[1] + 0.64, true) - P[1]]; });
    const mean = under.reduce((n, w) => n + w[2], 0) / 4, pitch = under.reduce((n, w) => n + w[2] * Math.sign(w[1]), 0) / 4, lean = under.reduce((n, w) => n + w[2] * Math.sign(w[0]), 0) / 4, off = Math.max(...under.map((w) => Math.abs(w[2] - mean - pitch * Math.sign(w[1]) - lean * Math.sign(w[0]))));
    wheel = Math.max(wheel, off); sink = Math.max(sink, Math.abs(mean)); steep = Math.max(steep, Math.abs(pitch) / (SPECS[kind as 'pickup'].wheelbase / 2));
    // Free height over bonnet, cab and tail, from half a metre above the floor.
    const place = `${local(P).map((n) => n.toFixed(1))}`;
    for (const u of [-0.8, 0, 0.8]) { const x = P[0] - sy * u * spec.length, z = P[2] - cy * u * spec.length; for (const e of [-0.8, 0.8]) { const j = W.ray(x + cy * e, P[1] + 0.9, z - sy * e, 0, 1, 0, 6); if (j >= 0) { const h = W.distance + 0.9; if (h < room) room = h; if (h < 1.95) trouble ||= `only ${h.toFixed(2)} m free under a ${W.boxes[j].panel.kind} at ${place}`; } } }
    if (off > 0.12) trouble ||= `a wheel ${(off * 100).toFixed(0)} cm off the plane of the others at ${place}: ${under.map((w) => w[2].toFixed(2))}`;
    if (Math.abs(mean) > 0.15) trouble ||= `the body ${(mean * 100).toFixed(0)} cm off its wheels at ${place}: ${under.map((w) => w[2].toFixed(2))}`;
    if (v.health < health || (before > 2 && v.speed < 0)) { const f = P[0] - sy * (spec.length + 0.2), z = P[2] - cy * (spec.length + 0.2), hit = W.ray(P[0], P[1] + 0.7, P[2], -sy, 0, -cy, 6); trouble ||= `knocks at ${place} with ${before.toFixed(1)} m/s${hit >= 0 ? `, ${W.boxes[hit].panel.kind} ${W.distance.toFixed(1)} m ahead` : ''}${W.blocked(f, P[1], z, spec.width, 1.5, true) ? '' : ' (nothing at the bumper)'}`; }
    if (Math.abs(local(P)[2] - way[at][2]) > 0.6) trouble ||= `at height ${local(P)[2].toFixed(2)} instead of ${way[at][2].toFixed(2)} at ${place}`;
    slow = Math.abs(v.speed) < 0.4 ? slow + 1 : 0; if (slow > 60) trouble ||= `stands still at ${place}`;
    if (shots.length) for (const i of fallen()) { const p = W.boxes[i].panel.center; if (Math.abs(p[1] - v.position[1]) < 1.6) gap = Math.min(gap, Math.hypot(p[0] - v.position[0], p[2] - v.position[2])); }
    if (trace && ticks % 15 === 0) console.log(place, v.speed.toFixed(1), limit.toFixed(1), best.toFixed(2));
  }
  if (!trouble && ticks >= 9000) trouble = 'takes too long';
  const down = shots.length ? (() => { for (let i = 0; i < 90; i++) g.tick(); return fallen().length; })() : 0; if (shots.length && down < route.chase!.least) trouble ||= `only ${down} floors came down`;
  if (trouble) bad++;
  console.log(`${trouble ? 'FAIL' : 'ok  '} ${kind} ${name}${back ? ', back' : ''}: ${(way.length / 2).toFixed(0)} m in ${(ticks / 30).toFixed(0)} s, top ${fastest.toFixed(1)} m/s, steepest ${(steep * 100).toFixed(1)} %, wheels within ${(wheel * 100).toFixed(1)} cm, body ${(sink * 100).toFixed(1)} cm, headroom ${room > 8 ? 'open' : room.toFixed(2) + ' m'}, ${far.toFixed(1)} m off the line at most${shots.length ? `, ${down} floors fell behind it, the nearest ${gap.toFixed(1)} m away at its own height` : ''}${trouble ? ' — ' + trouble : ''}`);
}
console.log(`${runs} runs, ${bad} failed`); process.exitCode = bad || !runs ? 1 : 0;
