// What the critics of the walk asked for, in numbers, so that it cannot creep back: the course of their film, walked without a browser.
// The numbers come from the games beside which he is judged, see reports/critique/walk-4.md.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { CRITIC, Walker, type Leg } from '../../../../tools/characters/locomotion/course.ts';
import { gait } from '../../../shared/gait.ts';
import type { World } from '../../../sim/world.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { B, grips } from '../players/data.ts';
import { Rig } from '../players/skeleton.ts';
import { clipsHere } from './bench/today.ts';
import { played } from '../../../../tools/characters/locomotion/recorded.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, from = fileURLToPath(new URL('../../../../assets/built/characters/players/', import.meta.url));
interface Row { t: number; leg: string; v: number; at: number[]; yaw: number; path: number; hips: number; /** Balls of both feet in the world, and whether they carry. */ feet: number[][]; down: boolean[]; /** Balls of both feet over the ground below each. */ over: number[]; /** Elbows from the middle of the shoulders, forwards. */ elbows: number[]; wall: string; back: number[]; /** Height of the head over the ground; how far carrying leg and trunk lean across his way; how much weight is on the left leg. */ head: number; leans: number[]; weight: number; hands: number[]; knees: number[]; /** Height of the higher knee. */ knee: number }
function body(at: (j: number) => number[], fx: number, fz: number, floor: number) {
  const hl = at(B.thighL), hr = at(B.thighR), H = hl.map((x, k) => (x + hr[k]) / 2), tl = at(B.toeL), tr = at(B.toeR), low = tl[1] < tr[1] ? tl : tr, neck = at(B.neck), across = (p: number[], q: number[]) => Math.atan2((p[0] - q[0]) * -fz + (p[2] - q[2]) * fx, p[1] - q[1]);
  const bend = (a: number[], b: number[], c: number[]) => { const u = a.map((x, k) => x - b[k]), v = c.map((x, k) => x - b[k]); return Math.PI - Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)); };
  return { head: at(B.head)[1] - floor, knee: Math.max(at(B.calfL)[1], at(B.calfR)[1]) - floor, leans: [across(H, low), across(neck, H)], hands: [at(B.upperarmL)[1] - at(B.handL)[1], at(B.upperarmR)[1] - at(B.handR)[1]], knees: [bend(hl, at(B.calfL), at(B.footL)), bend(hr, at(B.calfR), at(B.footR))] };
}
/** `lifted`: a fault on purpose, metres his whole body is drawn too high. */
function walk(legs: Leg[], lifted = 0): Row[] {
  const ints = (n: string) => { const b = readFileSync(from + n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(readFileSync(from + n, 'utf8')), info = json('motion.json');
  const rig = new Rig({ ...played(), frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
  const w = new Walker([0, 0, 0], 'raghav', 'carbine', legs), a = new Animator(rig), dt = 1 / 60, rows: Row[] = [], world = { groundHeight: w.world.groundHeight, blocked: w.world.blocked } as unknown as World;
  const shown: Shown = { state: w.seen.state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as Shown;
  while (!w.done && w.seen.time < 200) {
    const s = w.step(dt), was = [...shown.position]; shown.state = s.state; for (let k = 0; k < 3; k++) shown.position[k] = s.position[k]; shown.yaw = s.yaw; shown.pitch = s.pitch; a.update(dt, shown, world, null);
    const p = a.pose.p, c = Math.cos(a.yaw), n = Math.sin(a.yaw), at = (j: number) => [s.position[0] + p[j * 3] * c + p[j * 3 + 2] * n, s.position[1] + p[j * 3 + 1] + lifted, s.position[2] - p[j * 3] * n + p[j * 3 + 2] * c], vx = (s.position[0] - was[0]) / dt, vz = (s.position[2] - was[2]) / dt, l = at(B.upperarmL), r = at(B.upperarmR), v = Math.hypot(vx, vz), fx = v > 0.3 ? vx / v : -n, fz = v > 0.3 ? vz / v : -c;
    const ahead = (q: number[]) => (q[0] - (l[0] + r[0]) / 2) * fx + (q[2] - (l[2] + r[2]) / 2) * fz, f = a.mover?.active ? a.going.down.map((down) => ({ down })) : (a as unknown as { walk: { strides: { foot: { down: boolean }[] } } }).walk.strides.foot, hand = (a as unknown as { wall: { state: string } }).wall;
    rows.push({ t: s.time, leg: s.leg.name, v, at: [...s.position], yaw: a.yaw, path: Math.atan2(-vx, -vz), hips: (at(B.thighL)[1] + at(B.thighR)[1]) / 2 - s.position[1], feet: [at(B.toeL), at(B.toeR)], down: [f[0].down, f[1].down], over: [B.toeL, B.toeR].map((b) => { const q = at(b); return q[1] - (w.world.groundHeight(q[0], q[2], q[1] + 0.1) ?? -9); }), elbows: [ahead(at(B.forearmL)), ahead(at(B.forearmR))], wall: hand.state, back: [l[0] - r[0], l[2] - r[2]], ...body(at, fx, fz, s.position[1]), weight: a.waits.weight });
  }
  return rows;
}
interface Stand { n: number; from: number; to: number; at: number[]; slip: number }
/** Every time a foot carried: when, where, and how far it moved meanwhile, without the first and the last two pictures. */
function stands(rows: Row[]): Stand[] {
  const out: Stand[] = []; for (const n of [0, 1]) { let i = 0; while (i < rows.length) { if (!rows[i].down[n]) { i++; continue; } let j = i; while (j + 1 < rows.length && rows[j + 1].down[n]) j++; if (j - i > 4) { const a = rows[i + 2].feet[n], b = rows[j - 2].feet[n]; out.push({ n, from: rows[i].t, to: rows[j].t, at: a, slip: Math.hypot(b[0] - a[0], b[2] - a[2]) }); } i = j + 1; } }
  return out.sort((a, b) => a.from - b.from);
}
const width = (a: number[]) => Math.max(...a) - Math.min(...a);
let course: Row[] | null = null; const film = () => { if (!course) { const was = gait.on; gait.on = true; try { course = walk(CRITIC); } finally { gait.on = was; } } return course; };
const steady = (name: string, first = 0) => { const all = film().filter((r) => r.leg === name), t = all[0].t; return all.filter((r) => r.t > t + first); };

test('nobody dangerous is near: he jogs with the rifle low in one hand and his left arm free, and both elbows travel', clips, () => {
  const jog = steady('jog', 1); assert.ok(jog.length > 60); const [l, r] = [0, 1].map((n) => width(jog.map((k) => k.elbows[n]))); assert.ok(l > 0.25, `left elbow ${l} m`); assert.ok(r > 0.18, `right elbow ${r} m`);
});
test('he climbs stairs step by step: two treads at most, three steps a second and more, no foot carries long and none slips', clips, () => {
  const all = stands(steady('stairs')).filter((s) => s.at[1] > 0.1 && -s.at[2] < 7.2); assert.ok(all.length >= 5, `${all.length} steps on the stairs`);
  all.forEach((s, i) => { assert.ok(s.slip < 0.02, `slips ${s.slip} m at ${s.from}`); assert.ok(s.to - s.from < 0.36, `carries ${s.to - s.from} s at ${s.from}`); if (!i) return; const b = all[i - 1]; assert.notEqual(s.n, b.n, 'one foot after the other'); assert.ok(s.at[1] - b.at[1] < 0.4, `${s.at[1] - b.at[1]} m up in one step`); assert.ok(s.from - b.from < 0.34, `${s.from - b.from} s between two steps`); });
});
test('at the wall his hand stays on one spot for a quarter to half a second, as long as the arm reaches, his body turns where he goes, and no step becomes a lunge', clips, () => {
  const wall = steady('along the wall'), on = wall.filter((r) => r.wall === 'slides').length / 60; assert.ok(on >= 0.25 && on < 0.46, `the hand lay there for ${on} s`);
  const off = (r: Row) => Math.abs(Math.atan2(Math.sin(r.yaw - r.path), Math.cos(r.yaw - r.path))), turns = wall.findIndex((r) => off(r) > 0.3), back = wall.findIndex((r, i) => i > turns && off(r) < 0.26); assert.ok(turns > 0 && back - turns <= 15, `${(back - turns) / 60} s until he faces his way`);
  const at = (t: number) => wall.find((r) => r.t >= t)!.v, all = stands(wall.filter((r) => r.v < 2.55)); assert.ok(all.length >= 2); all.forEach((s, i) => { if (i) { const b = all[i - 1], far = Math.hypot(s.at[0] - b.at[0], s.at[2] - b.at[2]); assert.ok(far < (at(s.from) > 2.25 ? 0.92 : 0.75), `a step of ${far} m at ${at(s.from)} m/s`); } });
});
// A shoe more than 2 cm up does not carry, whatever the flag says: it has left the ground (31 Dec 2026). So that nobody slides along over the floor unseen, the test below asks for shoes on the ground.
const GROUND = 0.02, stood = (rows: Row[]) => stands(rows.map((r) => ({ ...r, down: r.down.map((d, n) => d && r.over[n] < GROUND) })));
test('a foot that carries stays where it is, on the whole course', clips, () => { const all = stood(film()), bad = all.filter((s) => s.slip > 0.02 && s.to - s.from < 1); assert.ok(all.length > 150, `${all.length} steps on the ground`); assert.ok(bad.length <= 2, bad.map((s) => `${s.from.toFixed(2)}: ${(s.slip * 100).toFixed(1)} cm`).join(', ')); });
/** The longest time without a shoe on the ground, in seconds. */
const hovers = (rows: Row[]) => { let most = 0, from = rows[0].t; for (const r of rows) { if (Math.min(...r.over) < GROUND) from = r.t; most = Math.max(most, r.t - from); } return most; };
test('he walks on the ground: never longer than a stride in the air is a shoe missing down there, and drawn 3 cm too high he is found out', clips, () => {
  const now = hovers(film()); assert.ok(now <= 0.24, `${now.toFixed(2)} s without a shoe on the ground`); // the limit of stance.test.ts
  const was = gait.on; gait.on = true; try { const up = walk(CRITIC.slice(0, 8), 0.03), long = hovers(up); assert.ok(long > 3, `3 cm over the floor for the whole way, and the ruler says ${long.toFixed(2)} s`); assert.equal(stood(up).length, 0); } finally { gait.on = was; }
});

const least = (rows: Row[], of: (r: Row) => number) => Math.min(...rows.map(of)), between = (a: number, b: number) => film().filter((r) => r.t >= a && r.t <= b), middle = (x: number[]) => [...x].sort((a, b) => a - b)[x.length >> 1];
test('he sets off without sitting down first, with the foot that is behind, and no foot goes back', clips, () => {
  const all = film(), go = all.findIndex((r) => r.leg === 'walk'), still = all[go - 1], start = all.slice(go, go + 60); assert.ok(least(start, (r) => r.head) > still.head * 0.96, `the head sinks from ${still.head} to ${least(start, (r) => r.head)} m`);
  const way = [Math.sin(start[40].path) * -1, -Math.cos(start[40].path)], on = (r: Row, n: number) => r.feet[n][0] * way[0] + r.feet[n][2] * way[1], first = start.findIndex((r) => Math.max(...[0, 1].map((n) => Math.hypot(r.feet[n][0] - still.feet[n][0], r.feet[n][1] - still.feet[n][1], r.feet[n][2] - still.feet[n][2]))) > 0.02);
  assert.ok(first >= 0 && first <= 8, `${first / 60} s until a foot moves`); for (const n of [0, 1]) { let far = -9; for (const r of start) { far = Math.max(far, on(r, n)); assert.ok(on(r, n) > far - 0.03, `foot ${n} goes back ${far - on(r, n)} m at ${r.t}`); } }
});
test('a jog begins no lower than it goes on, and he does not sit down before a bend', clips, () => {
  const all = film(), on = steady('jog', 1), low = least(on, (r) => r.head), hips = least(on, (r) => r.hips), i = all.findIndex((r) => r.leg === 'off the other way'); assert.ok(least(all.slice(i, i + 60), (r) => r.head) > low * 0.96, `the head at ${least(all.slice(i, i + 60), (r) => r.head)} m, jogging ${low} m`);
  for (const [a, b] of BENDS) assert.ok(least(between(a - 0.4, b), (r) => r.hips) > hips - 0.03, `hips at ${least(between(a - 0.4, b), (r) => r.hips)} m, jogging ${hips} m`);
  const knee = Math.max(...between(25.5, 28.5).map((r) => r.knee)); for (const [a, b] of BENDS) { const k = Math.max(...between(a - 0.2, b).map((r) => r.knee)); assert.ok(k < knee + 0.02, `a knee at ${k} m in the bend, ${knee} m straight on`); }
});
const BENDS = [[31.4, 32.5], [33.1, 34.1], [42.4, 43.5]] as const;
test('in a bend the chest leans with the legs: two thirds of it at least', clips, () => { for (const [a, b] of BENDS) { const r = between(a, b), leg = middle(r.map((x) => Math.abs(x.leans[0]))), chest = middle(r.map((x) => Math.abs(x.leans[1]))); assert.ok(chest > leg * 0.67, `${chest / leg} of ${leg} at ${a}`); } });
test('left alone he stands on one leg and then on the other, one knee gives, and the arms hang', clips, () => {
  const all = steady('quiet stand', 2.5), on = all.filter((r) => r.weight < 0.02 || r.weight > 0.98); assert.ok(on.length > 300); assert.ok(all.some((r) => r.weight > 0.9) && all.some((r) => r.weight < 0.1), 'the weight goes over');
  for (const r of on.slice(30)) { const [free, holds] = r.weight > 0.5 ? [r.knees[1], r.knees[0]] : r.knees; assert.ok(free > holds + 0.15, `knees ${r.knees} at ${r.t}`); assert.ok(r.hands[1] > 0.45, `the hand with the rifle ${r.hands[1]} m under the shoulder at ${r.t}`); }
});
