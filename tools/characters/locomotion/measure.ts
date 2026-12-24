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
const { Animator } = await import('../../../src/client/characters/players/animator.ts'), { Rig } = await import('../../../src/client/characters/players/skeleton.ts'), { grips, B, BONES } = await import('../../../src/client/characters/players/data.ts');
const info = JSON.parse(read('motion.json').toString()), moves = gait.on && !args.includes('--no-moves') ? { info: JSON.parse(readFileSync(`${opt('--moves') || from}/moves.json`, 'utf8')), bin: ints(readFileSync(`${opt('--moves') || from}/moves.bin`)) } : undefined;
const rig = new Rig({ moves, frames: ints(read('motion.bin')), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(JSON.parse(read('grips.json').toString())));

const takeAt = (f: number) => { const t = moves?.info.takes.find((k: { start: number; count: number }) => f >= k.start && f < k.start + k.count); return t ? `${t.name}:${f - t.start}` : '?'; };
const only = opt('--legs').split(',').filter(Boolean), legs = only.length ? COURSE.filter((l) => only.some((n) => l.name.includes(n))) : COURSE;
const walker = new Walker([0, 0, 0], 'raghav', (opt('--weapon') || 'carbine') as 'carbine', legs), a = new Animator(rig), dt = 1 / 60;
if (opt('--gait') === '3') (a as unknown as { walk: unknown }).walk = (await (await import('./procedural.ts')).procedural(rig, walker, [0, 0, 0], `${root}refs/study/three-procedural-locomotion/src/index.ts`)).hook;
const shown = { state: walker.seen.state, position: [0, 0, 0] as [number, number, number], yaw: 0, pitch: 0, zoom: 0, shoulder: 1 as const, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false };
const world = { groundHeight: walker.world.groundHeight } as unknown as World, HEEL = [0, -0.0723, 0.055], BALL = [0, -0.0084, 0];
type Row = { leg: string; t: number; body: number[]; yaw: number; v: number; joints: number[]; soles: number[]; floor: number[]; gun: number[]; view: number };
const rows: Row[] = []; let spent = 0; const trunk: Record<string, number | string>[] = [], torn = { cm: 0, at: '', times: 0 };
while (!walker.done && walker.seen.time < 200) {
  const s = walker.step(dt); shown.state = s.state; for (let i = 0; i < 3; i++) shown.position[i] = s.position[i]; shown.yaw = s.yaw; shown.pitch = s.pitch; shown.zoom += ((s.state.aiming ? 1 : 0) - shown.zoom) * 0.15; if (s.shot) a.shot(0.012);
  if (args.includes('--unarmed')) shown.state = { ...s.state, unarmed: true }; shown.lowered = args.includes('--unarmed');
  const began = performance.now(); a.update(dt, shown, world, null); spent += performance.now() - began;
  const c = Math.cos(a.yaw), n = Math.sin(a.yaw), { p, q } = a.pose, put = (x: number, y: number, z: number) => [s.position[0] + x * c + z * n, s.position[1] + y, s.position[2] - x * n + z * c], joints: number[] = [], soles: number[] = [], floor: number[] = [];
  for (let j = 0; j < 28; j++) joints.push(...put(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]));
  for (const [b, at] of [[B.footL, HEEL], [B.toeL, BALL], [B.footR, HEEL], [B.toeR, BALL]] as [number, number[]][]) { const o = b * 4, [x, y, z] = at, tx = 2 * (q[o + 1] * z - q[o + 2] * y), ty = 2 * (q[o + 2] * x - q[o] * z), tz = 2 * (q[o] * y - q[o + 1] * x), w = put(p[b * 3] + x + q[o + 3] * tx + q[o + 1] * tz - q[o + 2] * ty, p[b * 3 + 1] + y + q[o + 3] * ty + q[o + 2] * tx - q[o] * tz, p[b * 3 + 2] + z + q[o + 3] * tz + q[o] * ty - q[o + 1] * tx); soles.push(...w); floor.push(walker.world.groundHeight(w[0], w[2], s.position[1] + 0.45)); }
  if (args.includes('--trace') && s.time >= +opt('--from') && s.time <= +opt('--until')) { const w = a.walk as any, m = w?.mover, x = a as any; console.log(s.time.toFixed(2), s.leg.name, 'v', s.state.velocity[0].toFixed(1), s.state.velocity[2].toFixed(1), 'yaw', a.yaw.toFixed(2), w?.on ? `${m.moves.info ?? ''}${takeAt(m.frame | 0)}${m.mirror ? ' m' : ''} since ${m.since.toFixed(2)} stretch ${m.stretch.toFixed(2)} quick ${m.quick.toFixed(2)} down ${m.down.map(Number)}` : 'off', 'root', [...a.pose.root].map((v) => v.toFixed(2)).join(' '), 'sink', x.sink.toFixed(2), 'gives', x.gives.toFixed(2), 'base', x.base.root[1].toFixed(2), 'inertia', [...x.inertiaRoot, ...x.inertiaRootV, x.settle, x.span].map((v: number) => v.toFixed(1)).join(' '), 'dip', x.dip.toFixed(2), 'off', w ? [...m.rootOff].map((v: number) => v.toFixed(2)).join(' ') : ''); }
  // A joint hangs where its parent has it, or the body is torn: how many centimetres off is the worst one?
  for (let j = 1; j < BONES; j++) { const b = rig.parent[j]; if (b < 0) continue; const o = rig.offset, x = a.pose.p, d = Math.abs(Math.hypot(x[j * 3] - x[b * 3], x[j * 3 + 1] - x[b * 3 + 1], x[j * 3 + 2] - x[b * 3 + 2]) - Math.hypot(o[j * 3], o[j * 3 + 1], o[j * 3 + 2])) * 100; if (d > torn.cm) { torn.cm = d; torn.at = `${s.leg.name} ${s.time.toFixed(2)} bone ${j}`; } if (d > 1) torn.times++; }
  { // The trunk in degrees, seen from above and from behind, against the way he faces.
    const line = (l: number, rr: number) => { const x = p[rr * 3] - p[l * 3], y = p[rr * 3 + 1] - p[l * 3 + 1], z = p[rr * 3 + 2] - p[l * 3 + 2]; return [Math.atan2(-z, x), Math.atan2(y, Math.hypot(x, z))]; }, deg = 180 / Math.PI;
    const out = (S: 'L' | 'R') => { const u = B[`upperarm${S}`] * 3, e = B[`forearm${S}`] * 3, sgn = S === 'R' ? 1 : -1; return Math.atan2(sgn * (p[e] - p[u]), p[u + 1] - p[e + 1]) * deg; }, bend = (S: 'L' | 'R') => { const u = B[`upperarm${S}`] * 3, e = B[`forearm${S}`] * 3, h = B[`hand${S}`] * 3, a1 = [p[u] - p[e], p[u + 1] - p[e + 1], p[u + 2] - p[e + 2]], b1 = [p[h] - p[e], p[h + 1] - p[e + 1], p[h + 2] - p[e + 2]]; return Math.acos((a1[0] * b1[0] + a1[1] * b1[1] + a1[2] * b1[2]) / Math.hypot(...a1) / Math.hypot(...b1)) * deg; };
    const m = a.mountQuaternion, gx = -2 * (m[0] * m[2] + m[3] * m[1]), gz = -(1 - 2 * (m[0] * m[0] + m[1] * m[1])), hd = q.subarray(B.head * 4, B.head * 4 + 4), sh = line(B.upperarmL, B.upperarmR), hi = line(B.thighL, B.thighR), spine = Math.atan2(-(p[B.neck * 3 + 2] - p[B.pelvis * 3 + 2]), p[B.neck * 3 + 1] - p[B.pelvis * 3 + 1]);
    trunk.push({ leg: s.leg.name, sh: sh[0] * deg, shT: sh[1] * deg, hi: hi[0] * deg, hiT: hi[1] * deg, gun: Math.atan2(Math.sin(Math.atan2(-gx, -gz) - a.yaw), Math.cos(Math.atan2(-gx, -gz) - a.yaw)) * deg, gunX: ((a.mountPosition[0] - s.position[0]) * c - (a.mountPosition[2] - s.position[2]) * n) * 100, elL: out('L'), elR: out('R'), bL: bend('L'), bR: bend('R'), lean: spine * deg, head: Math.atan2(2 * (hd[0] * hd[2] + hd[3] * hd[1]), 1 - 2 * (hd[0] * hd[0] + hd[1] * hd[1])) * deg, wide: Math.abs(p[B.toeR * 3] - p[B.toeL * 3]) * 100, still: Math.max(...[0, 1].map((k) => { const h = (k ? B.thighR : B.thighL) * 3, kn = h + 3, an = h + 6, v = [p[h] - p[kn], p[h + 1] - p[kn + 1], p[h + 2] - p[kn + 2]], w = [p[an] - p[kn], p[an + 1] - p[kn + 1], p[an + 2] - p[kn + 2]]; return soles[k * 6 + 4] - floor[k * 2 + 1] < 0.03 ? 180 - Math.acos((v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / Math.hypot(...v) / Math.hypot(...w)) * deg : 0; })), air: [1, 3].every((k) => soles[k * 3 + 1] - floor[k] > 0.03 && soles[(k - 1) * 3 + 1] - floor[k - 1] > 0.03) ? 1 : 0 });
  }
  rows.push({ leg: s.leg.name, t: s.time, body: [...s.position], yaw: a.yaw, v: Math.hypot(s.state.velocity[0], s.state.velocity[2]), joints, soles, floor, gun: [...a.mountPosition, ...a.mountQuaternion], view: s.yaw });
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
console.log((spent / rows.length).toFixed(3), 'ms per picture, broken body:', torn.times, 'times, worst', torn.cm.toFixed(2), 'cm', torn.at, ',', walker.seen.time.toFixed(1), 's');
if (args.includes('--seen')) {
  // What the second critic reads out of a film from behind, in shares of body height (1.78 m): the head up and down and sideways, steps a second,
  // how far each elbow travels across the picture, and when the first foot is off the floor after a start.
  const by: Record<string, Record<string, string>> = {}, wave = (v: number[]) => { const w = 34, flat = v.map((x, i) => { const a = Math.max(0, i - w), b = Math.min(v.length, i + w + 1); let m = 0; for (let k = a; k < b; k++) m += v[k]; return x - m / (b - a); }); const peaks: number[] = []; let most = 0, sign = 0; for (const x of flat) { const g = Math.sign(x); if (g !== sign && sign) { peaks.push(most); most = 0; } if (g) sign = g; most = Math.max(most, Math.abs(x)); } const p = peaks.slice(1); return p.length ? (2 * p.reduce((x, y) => x + y, 0)) / p.length : 0; };
  for (const [leg, from, long] of [['walk off', 1.1, 2.2], ['jog off', 1, 1.5], ['sprint', 1.1, 1.8], ['circle at a sprint', 1.5, 3]] as [string, number, number][]) {
    const at = rows.findIndex((x) => x.leg === leg); if (at < 0) continue; const g = rows.slice(at + Math.round(from * 60), at + Math.round((from + long) * 60)); if (g.length < 40) continue;
    const side = (j: number, relative = 0) => g.map((x) => { const c = Math.cos(x.view), n = Math.sin(x.view), dx = x.joints[j * 3] - x.body[0] - (relative ? x.joints[relative * 3] - x.body[0] : 0), dz = x.joints[j * 3 + 2] - x.body[2] - (relative ? x.joints[relative * 3 + 2] - x.body[2] : 0); return dx * c - dz * n; }), up = g.map((x) => x.joints[16] - x.body[1]);
    let steps = 0; const last: Record<number, number> = {}; for (const k of [1, 3]) for (let i = 1; i < g.length; i++) if (gap(g[i], k) <= 0.025 && gap(g[i - 1], k) > 0.025 && i - (last[k] ?? -99) > 12) { steps++; last[k] = i; } const share = (m: number) => `${((100 * m) / 1.78).toFixed(1)} %`;
    by[leg] = { 'head up and down': share(wave(up)), 'head sideways': share(wave(side(5))), 'steps/s': (steps / (g.length / 60)).toFixed(2), 'elbow L cm': (100 * wave(side(B.forearmL, 3))).toFixed(1), 'elbow R cm': (100 * wave(side(B.forearmR, 3))).toFixed(1), 'hand L cm': (100 * wave(side(B.handL, 3))).toFixed(1) };
  }
  for (const leg of ['walk off', 'jog off', 'key back']) { const at = rows.findIndex((x) => x.leg === leg); if (at < 0) continue; let i = at; while (i < rows.length && !([[0, 1], [2, 3]].some(([a_, b_]) => gap(rows[i], a_) > 0.02 && gap(rows[i], b_) > 0.02))) i++; (by[leg] ??= {})['first foot off, s'] = ((i - at) / 60).toFixed(2); }
  console.table(by);
}
if (args.includes('--trunk')) {
  // Half the way between the furthest left and the furthest right, so "8" means 8 to each side. Range for the rest.
  const by: Record<string, Record<string, string>> = {}; for (const leg of [...new Set(trunk.map((x) => x.leg as string))]) { const all = trunk.filter((x) => x.leg === leg), g = all.slice(Math.floor(all.length * 0.35)), v = (k: string) => g.map((x) => x[k] as number), half = (k: string) => ((Math.max(...v(k)) - Math.min(...v(k))) / 2).toFixed(1), span = (k: string) => `${Math.min(...v(k)).toFixed(0)}..${Math.max(...v(k)).toFixed(0)}`; let air = 0, most = 0; for (const x of all) { air = x.air ? air + 1 : 0; most = Math.max(most, air); }
    const mean = (k: string) => v(k).reduce((x, y) => x + y, 0) / g.length, ms = mean('sh'), mh = mean('hi'), dot = g.reduce((x, y) => x + ((y.sh as number) - ms) * ((y.hi as number) - mh), 0) / Math.sqrt(g.reduce((x, y) => x + ((y.sh as number) - ms) ** 2, 0) * g.reduce((x, y) => x + ((y.hi as number) - mh) ** 2, 0) || 1); by[leg] = { shoulders: half('sh'), 'with hips': dot.toFixed(1), tip: half('shT'), hips: half('hi'), 'hips tip': half('hiT'), 'gun °': half('gun'), 'gun cm': half('gunX'), 'elbow L': span('elL'), 'elbow R': span('elR'), 'bend L': span('bL'), 'bend R': span('bR'), lean: span('lean'), head: half('head'), 'feet cm': span('wide'), knee: span('still'), 'air s': (most * dt).toFixed(2) }; }
  console.table(by);
}
if (opt('--sticks')) writeFileSync(opt('--sticks'), JSON.stringify(rows.map((r) => ({ leg: r.leg, t: +r.t.toFixed(3), v: +r.v.toFixed(2), body: r.body.map((x) => +x.toFixed(3)), yaw: +r.yaw.toFixed(3), j: r.joints.map((x) => +x.toFixed(3)), g: r.gun.map((x) => +x.toFixed(3)), w: +r.view.toFixed(3) }))));
