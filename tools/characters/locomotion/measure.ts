// Walks the fixed course with the game's own movement and animator, without a browser, and says what the feet, hips and joints do.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/measure.ts [--gait 2] [--sticks /tmp/sticks.json] [--legs sprint,jog] [--trace]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gait } from '../../../src/shared/gait.ts';
import { COURSE, Walker } from './course.ts';
import type { World } from '../../../src/sim/world.ts';

const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(k); return i < 0 ? '' : args[i + 1] ?? ''; };
gait.on = +opt('--gait') >= 2;
const root = fileURLToPath(new URL('../../../', import.meta.url)), from = `${opt('--data') || `${root}assets/built/characters/players`}/`, read = (n: string) => readFileSync(from + n), ints = (b: Buffer) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const { Animator } = await import('../../../src/client/characters/players/animator.ts'), { Rig } = await import('../../../src/client/characters/players/skeleton.ts'), { grips, B } = await import('../../../src/client/characters/players/data.ts');
const info = JSON.parse(read('motion.json').toString()), moves = gait.on ? { info: JSON.parse(readFileSync(`${opt('--moves') || from}/moves.json`, 'utf8')), bin: ints(readFileSync(`${opt('--moves') || from}/moves.bin`)) } : undefined;
const rig = new Rig({ moves, frames: ints(read('motion.bin')), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(JSON.parse(read('grips.json').toString())));

const takeAt = (f: number) => { const t = moves?.info.takes.find((k: { start: number; count: number }) => f >= k.start && f < k.start + k.count); return t ? `${t.name}:${f - t.start}` : '?'; };
const only = opt('--legs').split(',').filter(Boolean), legs = only.length ? COURSE.filter((l) => only.some((n) => l.name.includes(n))) : COURSE;
const walker = new Walker([0, 0, 0], 'raghav', 'carbine', legs), a = new Animator(rig), dt = 1 / 60;
if (opt('--gait') === '3') (a as unknown as { walk: unknown }).walk = (await (await import('./procedural.ts')).procedural(rig, walker, [0, 0, 0], `${root}refs/study/three-procedural-locomotion/src/index.ts`)).hook;
const shown = { state: walker.seen.state, position: [0, 0, 0] as [number, number, number], yaw: 0, pitch: 0, zoom: 0, shoulder: 1 as const, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
const world = { groundHeight: walker.world.groundHeight } as unknown as World, HEEL = [0, -0.0723, 0.055], BALL = [0, -0.0084, 0];
type Row = { leg: string; t: number; body: number[]; yaw: number; v: number; joints: number[]; soles: number[]; floor: number[] };
const rows: Row[] = []; let spent = 0;
while (!walker.done && walker.seen.time < 200) {
  const s = walker.step(dt); shown.state = s.state; for (let i = 0; i < 3; i++) shown.position[i] = s.position[i]; shown.yaw = s.yaw; shown.pitch = s.pitch; shown.zoom += ((s.state.aiming ? 1 : 0) - shown.zoom) * 0.15; if (s.shot) a.shot(0.012);
  const began = performance.now(); a.update(dt, shown, world, null); spent += performance.now() - began;
  const c = Math.cos(a.yaw), n = Math.sin(a.yaw), { p, q } = a.pose, put = (x: number, y: number, z: number) => [s.position[0] + x * c + z * n, s.position[1] + y, s.position[2] - x * n + z * c], joints: number[] = [], soles: number[] = [], floor: number[] = [];
  for (let j = 0; j < 28; j++) joints.push(...put(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]));
  for (const [b, at] of [[B.footL, HEEL], [B.toeL, BALL], [B.footR, HEEL], [B.toeR, BALL]] as [number, number[]][]) { const o = b * 4, [x, y, z] = at, tx = 2 * (q[o + 1] * z - q[o + 2] * y), ty = 2 * (q[o + 2] * x - q[o] * z), tz = 2 * (q[o] * y - q[o + 1] * x), w = put(p[b * 3] + x + q[o + 3] * tx + q[o + 1] * tz - q[o + 2] * ty, p[b * 3 + 1] + y + q[o + 3] * ty + q[o + 2] * tx - q[o] * tz, p[b * 3 + 2] + z + q[o + 3] * tz + q[o] * ty - q[o + 1] * tx); soles.push(...w); floor.push(walker.world.groundHeight(w[0], w[2], s.position[1] + 0.45)); }
  if (args.includes('--trace') && s.time >= +opt('--from') && s.time <= +opt('--until')) { const w = a.walk as any, m = w?.mover, x = a as any; console.log(s.time.toFixed(2), s.leg.name, 'v', s.state.velocity[0].toFixed(1), s.state.velocity[2].toFixed(1), 'yaw', a.yaw.toFixed(2), w?.on ? `${m.moves.info ?? ''}${takeAt(m.frame | 0)}${m.mirror ? ' m' : ''} since ${m.since.toFixed(2)} stretch ${m.stretch.toFixed(2)} quick ${m.quick.toFixed(2)} down ${m.down.map(Number)}` : 'off', 'root', [...a.pose.root].map((v) => v.toFixed(2)).join(' '), 'sink', x.sink.toFixed(2), 'gives', x.gives.toFixed(2), 'base', x.base.root[1].toFixed(2), 'inertia', [...x.inertiaRoot, ...x.inertiaRootV, x.settle, x.span].map((v: number) => v.toFixed(1)).join(' '), 'dip', x.dip.toFixed(2), 'off', w ? [...m.rootOff].map((v: number) => v.toFixed(2)).join(' ') : ''); }
  rows.push({ leg: s.leg.name, t: s.time, body: [...s.position], yaw: a.yaw, v: Math.hypot(s.state.velocity[0], s.state.velocity[2]), joints, soles, floor });
}
/** A foot carries while its ball is within 2.5 cm of the floor: how far does it move meanwhile, per step? */
const table: Record<string, { slide: number[]; jolt: number; hips: [number, number]; steps: number; time: number; sink: number; way: number; at: string }> = {};
const gap = (r: Row, k: number) => r.soles[k * 3 + 1] - r.floor[k], tell = (n: string) => (table[n] ??= { slide: [], jolt: 0, hips: [9, 0], steps: 0, time: 0, sink: 0, way: 0, at: '' });
for (const k of [1, 3]) for (let i = 1; i < rows.length;) {
  if (gap(rows[i], k) > 0.025) { i++; continue; } let j = i, slid = 0; while (j + 1 < rows.length && gap(rows[j + 1], k) <= 0.025) { j++; slid += Math.hypot(rows[j].soles[k * 3] - rows[j - 1].soles[k * 3], rows[j].soles[k * 3 + 2] - rows[j - 1].soles[k * 3 + 2]); }
  if (j - i > 2) { const t = tell(rows[i].leg); t.slide.push(slid); t.steps++; } i = j + 1;
}
rows.forEach((r, i) => {
  const t = tell(r.leg), h = r.joints[1] - Math.max(r.floor[1], r.floor[3], r.body[1]); t.time += dt; t.hips = [Math.min(t.hips[0], h), Math.max(t.hips[1], h)]; t.sink = Math.max(t.sink, ...[0, 1, 2, 3].map((k) => -gap(r, k))); if (i < 3) return;
  t.way += Math.hypot(r.body[0] - rows[i - 1].body[0], r.body[2] - rows[i - 1].body[2]);
  // Jolt: how far a joint, seen from the body, is from where its last two pictures were leading.
  for (let j = 0; j < 28; j++) { let d = 0; for (let c = 0; c < 3; c++) { const x = (n: number) => rows[n].joints[j * 3 + c] - rows[n].body[c]; d += (x(i) - 2 * x(i - 1) + x(i - 2)) ** 2; } d = Math.sqrt(d); if (d > t.jolt) { t.jolt = d; t.at = `${Object.keys(B).find((n) => B[n as keyof typeof B] === j)} ${r.t.toFixed(2)}`; } }
});
const cm = (x: number) => +(x * 100).toFixed(1); console.table(Object.fromEntries(Object.entries(table).map(([n, t]) => [n, { 'slide cm': cm(t.slide.reduce((x, y) => x + y, 0) / Math.max(1, t.slide.length)), 'worst': cm(Math.max(0, ...t.slide)), 'steps/s': +(t.steps / t.time).toFixed(2), 'm/s': +(t.way / t.time).toFixed(2), 'hips cm': `${cm(t.hips[0])}-${cm(t.hips[1])}`, 'sink cm': cm(t.sink), 'jolt cm': cm(t.jolt), 'at': t.at }])));
console.log((spent / rows.length).toFixed(3), 'ms per picture,', walker.seen.time.toFixed(1), 's');
if (opt('--sticks')) writeFileSync(opt('--sticks'), JSON.stringify(rows.map((r) => ({ leg: r.leg, t: +r.t.toFixed(3), v: +r.v.toFixed(2), body: r.body.map((x) => +x.toFixed(3)), yaw: +r.yaw.toFixed(3), j: r.joints.map((x) => +x.toFixed(3)) }))));
