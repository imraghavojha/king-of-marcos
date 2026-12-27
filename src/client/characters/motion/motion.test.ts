import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DataUtils } from 'three';
import { answer, Balance, FALLS, HOLDS, REACT } from './balance.ts';
import { ride, RIDES } from './bench/horses.ts';
import { rises } from './bench/rises.ts';
import { film, WALKS } from './bench/soldiers.ts';
import { clipsHere } from './bench/today.ts';
import { CLIMB, LEVEL, MAN, MOST, O, ORDER, OUT, Ranks } from './crowd.ts';
import { Feet, going } from './feet.ts';
import { half2 } from './half.ts';
import { Heft } from './heft.ts';
import { Hooves } from './horse.ts';
import { Inertia } from './inertia.ts';
import { judge, sum } from './measure.ts';
import { ARM, handle, Rail, Reach } from './reach.ts';

const here = fileURLToPath(new URL('./', import.meta.url)), clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, flat = () => 0;
/** A man with an invented clip: feet that swing 40 cm to and fro. Enough where only the planner is asked. */
function tell(o: Float32Array, i: number, x: number, z: number, yaw: number, vx: number, vz: number, phase: number) { const v = Math.hypot(vx, vz), a = v > 0.3 ? 0.4 : 0, s = Math.sin(phase * 2 * Math.PI) * a; o.fill(0, i, i + ORDER); o[i + O.x] = x; o[i + O.z] = z; o[i + O.yaw] = yaw; o[i + O.vx] = vx; o[i + O.vz] = vz; o[i + O.size] = 1; o[i + O.lock] = 1; o[i + O.phase] = phase - Math.floor(phase); o[i + O.cycle] = 1.1; o.set([0.25, a ? 0.6 : 0, 0.75, a ? 0.6 : 0], i + O.down); o.set([-0.1, -0.1 + s, Math.max(0, s) * 0.2, 0.1, -0.1 - s, Math.max(0, -s) * 0.2], i + O.clip); }

test('you look at the boots of soldiers who march, run, turn, get shoved and climb: a foot on the floor stays where it is', clips, async () => {
  for (const w of WALKS) { const v = judge(await film(true, w), w.ground ?? flat); assert.ok(v.steps.length >= 3, `${w.name}: nobody took a step, nothing was tested`); assert.ok(v.steps.every((s) => s.core < 0.01), `${w.name}: ${sum(v.steps)}`); assert.ok(v.slideMean < 0.01, `${w.name}: ${sum(v.steps)}`); assert.ok(v.float < 0.08, `${w.name} floats ${v.float}`); }
});
test('and the measure can tell: with the feet of today the same walks fail it', clips, async () => {
  const steps = []; for (const w of WALKS) steps.push(...judge(await film(false, w), w.ground ?? flat).steps); assert.ok(steps.filter((s) => s.core > 0.01).length > steps.length / 2, sum(steps));
});
test('you walk around a guard: he follows with his eyes at once, with his feet when he must, and never points anywhere but where he will strike', () => {
  const r = new Ranks(1); let moved = 0, last = 0, turned = 0; for (let f = 0; f < 600; f++) {
    const yaw = f < 60 ? 0 : Math.sin((f - 60) / 45) * 2; tell(r.orders, 0, 0, 0, yaw, 0, 0, 0); r.step(0, 1 / 60, flat); const hips = r.out[11], twist = r.out[12], sum = Math.atan2(Math.sin(hips + twist - yaw), Math.cos(hips + twist - yaw));
    assert.ok(Math.abs(sum) < 1e-5, 'hips and back together are the yaw of the snapshot'); assert.ok(Math.abs(twist) <= MOST + 1e-5); const up = +(r.men[12] < 1) + +(r.men[28] < 1); assert.ok(up < 2, 'one foot stays on the ground'); if (up && !last) moved++; last = up; turned = Math.max(turned, Math.abs(hips));
  } assert.ok(moved >= 6, `${moved} steps`); assert.ok(turned > 1);
});
test('you shoot a man who does not fall: small hits he holds, harder ones cost him a step, and he is never shown away from where you can hit him', () => {
  for (const [v, steps] of [[HOLDS * 0.7, 0], [0.6, 1], [1.25, 1], [2.4, 1]] as const) {
    const b = new Balance(0.25); b.push(0, v); let first = 0, t = 0, most = 0; while (!b.still && t < 8) { b.step(1 / 60); t += 1 / 60; most = Math.max(most, Math.hypot(b.x, b.z)); if (b.steps && !first) first = t; }
    assert.ok(most <= 0.2501, `${v}: ${most} m`); assert.ok(b.steps >= steps && (steps > 0 || b.steps === 0), `${v}: ${b.steps} steps`); assert.ok(t < 5, `${v} is over after ${t} s`); if (steps) assert.ok(first > REACT + 0.1 && first < 0.7, `first step down after ${first}`);
  } assert.deepEqual([0.2, 1, 2, FALLS + 0.1].map(answer), ['holds', 'steps', 'staggers', 'falls']);
});
test('who joins late or loads a game sees him standing on his feet in the first picture, and a second later the same man as everybody else', () => {
  const both = [new Ranks(1), new Ranks(1)], hips = [0, 0]; for (let f = 0; f < 420; f++) both.forEach((r, n) => { if (n && f < 200) return; const walks = f < 300, z = -1.4 * Math.min(f, 300) / 60; tell(r.orders, 0, 0, z, 0, 0, walks ? -1.4 : 0, f / 66); r.step(0, 1 / 60, flat); for (let k = 0; k < 2; k++) assert.ok(Math.hypot(r.out[k * 4], r.out[k * 4 + 1]) < 0.8, `foot ${k} is ${Math.hypot(r.out[k * 4], r.out[k * 4 + 1])} m away in frame ${f}`); hips[n] = r.out[10]; });
  for (let k = 0; k < 2; k++) assert.ok(Math.hypot(both[0].men[k * 16] - both[1].men[k * 16], both[0].men[k * 16 + 2] - both[1].men[k * 16 + 2]) < 0.2); assert.ok(Math.abs(hips[0] - hips[1]) < 0.02);
});
test('the same game looks the same twice, to the last bit, for one player and for four', () => {
  const run = (players: number) => { const r = new Ranks(8); for (let f = 0; f < 300; f++) for (let i = 0; i < 4 + players; i++) { tell(r.orders, i * ORDER, i, -f * 0.02 * (i % 3), Math.sin(f / 30 + i), 0, -1.2 * (i % 3), f / 60 + i * 0.1); r.step(i, 1 / 60, flat); } return r.men; };
  assert.deepEqual(run(1), run(1)); const one = run(1), four = run(4); assert.deepEqual(one.subarray(0, 4 * MAN), four.subarray(0, 4 * MAN), 'the men do not notice how many watch');
});
test('a slow machine and a fast one both show feet that stand', () => {
  for (const rate of [20, 30, 60, 144]) { const r = new Ranks(1); let slid = 0, old = [0, 0, 0, 0], downs = 0; for (let f = 0; f < rate * 4; f++) { const t = f / rate; tell(r.orders, 0, 0, -1.4 * t, 0, 0, -1.4, t / 1.1); const was = [r.men[12], r.men[28]]; r.step(0, 1 / rate, flat); const now = [r.men[0], r.men[2], r.men[16], r.men[18]]; if (f > 2) for (let k = 0; k < 2; k++) if (was[k] >= 1 && r.men[k * 16 + 12] >= 1) { downs++; slid = Math.max(slid, Math.hypot(now[k * 2] - old[k * 2], now[k * 2 + 1] - old[k * 2 + 1])); } old = now; } assert.ok(downs > rate); assert.equal(slid, 0, `${rate} pictures a second`); }
});
test('you see a friend sprint, brake and turn: his foot swings with him, it does not hang behind and then whip through', () => {
  const f = new Feet(), g = going(), dt = 1 / 60, seen: number[][] = [[], []]; let x = 0, z = 0, phase = 0, most = 0, jolt = 0, steady = 0, steps = 0, vx = 0, vz = -7.6, down = [true, true];
  for (let k = 0; k < 420; k++) {
    // Flat out, then half as fast from one frame to the next, then flat out to the side. The speed reaches the feet the way animator.ts passes it on, within three frames.
    const v = k < 180 ? 7.6 : k < 260 ? 4 : 7.6, side = k < 320 ? 0 : 0.8; x += Math.sin(side) * v * dt; z -= Math.cos(side) * v * dt; phase += dt / 0.56; const w = 1 - Math.exp(-40 * dt); vx += (Math.sin(side) * v - vx) * w; vz += (-Math.cos(side) * v - vz) * w; g.x = x; g.z = z; g.vx = vx; g.vz = vz; g.yaw = -side; g.walks = true; g.cycle = 0.56; g.duty = 0.23; g.each = [0.23, 0.23];
    for (let n = 0; n < 2; n++) { g.at[n] = (phase + n * 0.5) % 1; g.clip[n * 4 + 2] = Math.max(0, Math.sin((g.at[n] - 0.23) / 0.77 * Math.PI)) * 0.4; g.home[n * 3] = x + (n ? 0.1 : -0.1); g.home[n * 3 + 1] = z; } f.step(dt, g, flat);
    f.foot.forEach((o, n) => { const s = seen[n]; if (o.down && !down[n]) steps++; down[n] = o.down; s.push(o.x - x, o.z - z); if (k < 30) return; const l = s.length; most = Math.max(most, Math.hypot(s[l - 2], s[l - 1])); const d = Math.hypot(s[l - 2] - 2 * s[l - 4] + s[l - 6], s[l - 1] - 2 * s[l - 3] + s[l - 5]); jolt = Math.max(jolt, d); if (k < 180) steady = Math.max(steady, d); });
  } assert.ok(steps > 20, `${steps} steps`); assert.ok(most < 0.95, `a foot is ${most.toFixed(2)} m from the hips`); assert.ok(jolt < 0.15, `a jolt of ${(jolt * 100).toFixed(1)} cm in one picture`); assert.ok(steady < 0.06, `running evenly ${(steady * 100).toFixed(1)} cm`);
});
test('he runs up a stair along its open edge: no foot goes over the edge to the ground far below and pulls him down into the step', () => {
  // The stair rises three in five towards -z and ends 6 cm beside his middle. Beyond that the ground lies deeper and deeper under it.
  const sinks = (deep: number, rate: number) => { const r = new Ranks(1), rise = (z: number) => -z * 0.6, ground = (x: number, z: number) => (x < 0.06 ? rise(z) : rise(z) - deep); let sunk = 0; for (let f = 0; f < rate * 4; f++) { const t = f / rate, z = -2.5 * t; tell(r.orders, 0, 0, z, 0, 0, -2.5, t / 0.8); r.orders[O.y] = rise(z); r.step(0, 1 / rate, ground); if (t > 0.6) sunk = Math.max(sunk, -r.out[10]); } return sunk; };
  for (const rate of [30, 60]) { const plain = sinks(0, rate); for (const deep of [0.7, 1.5]) assert.ok(sinks(deep, rate) < plain + 0.08, `${sinks(deep, rate).toFixed(2)} m down beside an edge of ${deep} m, ${plain.toFixed(2)} without one, ${rate} pictures a second`); }
});
test('he gets up and runs off while his hips still rise: his feet stay on the flat ground', () => {
  for (const rate of [20, 30, 60]) { const r = new Ranks(1); tell(r.orders, 0, 0, 0, 0, 0, 0, 0); for (let f = 0; f < rate; f++) r.step(0, 1 / rate, flat); r.men[LEVEL] = -0.27; r.men[CLIMB] = 0.24; let high = 0, z = 0; for (let f = 0; f < rate; f++) { const t = f / rate, v = Math.min(2.6, t * 4); z -= v / rate; tell(r.orders, 0, 0, z, 0, 0, -v, t / 0.8); if (t > 0.1 && t < 0.3) { r.men[CLIMB] = 2.5; } r.step(0, 1 / rate, flat); high = Math.max(high, r.men[9], r.men[25]); } assert.ok(high < 0.01, `a foot lands ${high.toFixed(2)} m above the ground, ${rate} pictures a second`); }
});
test('he turns off in the middle of a run: he does not go down to his knees over the foot he left behind', () => {
  // Metres per second before and after, and how far he turns.
  for (const [one, two, turn] of [[2.2, 1.5, 2], [2.2, 2.2, 1.4], [3.4, 1.6, -1.7], [3.4, 1.6, 2.6]]) { let worst = 0; for (let first = 0; first < 1; first += 0.05) { const r = new Ranks(1); let x = 0, z = 0, yaw = 0, down = 0; for (let f = 0; f < 90; f++) { const t = f / 30, on = t < 1 ? 0 : Math.min(1, (t - 1) / 0.25); yaw += Math.max(-0.3, Math.min(0.3, (t < 1 ? 0 : turn) - yaw)); const vx = -Math.sin(turn) * two * on, vz = -Math.cos(turn) * two * on - (1 - on) * one; x += vx / 30; z += vz / 30; tell(r.orders, 0, x, z, yaw, vx, vz, first + t); r.step(0, 1 / 30, flat); if (t > 0.5) down = Math.max(down, -r.out[10]); } worst = Math.max(worst, down); } assert.ok(worst < 0.26, `${worst.toFixed(2)} m down after a turn of ${turn}`); }
});
test('from a stand into a thrust: his feet go over to the clip in two small steps, one after the other, and do not slide there', () => {
  for (const rate of [30, 60]) { const r = new Ranks(1); tell(r.orders, 0, 0, 0, 0, 0, 0, 0); for (let f = 0; f < rate; f++) r.step(0, 1 / rate, flat); // The clip of the thrust has his feet 30 cm further apart.
    r.orders[O.lock] = 0; r.orders[O.clip + 1] = -0.3; r.orders[O.clip + 4] = 0.3; let slid = 0, fast = 0, last = [...r.out]; for (let f = 0; f < rate; f++) { r.step(0, 1 / rate, flat); for (const a of [0, 4]) { const d = Math.hypot(r.out[a] - last[a], r.out[a + 1] - last[a + 1]); fast = Math.max(fast, d * rate); if (r.out[a + 2] < 0.02) slid += d; } last = [...r.out]; }
    assert.ok(slid < 0.16, `${slid.toFixed(2)} m flat on the ground, both feet, ${rate} pictures a second`); assert.ok(fast < 6.5, `${fast.toFixed(1)} m a second`); assert.ok(Math.abs(r.out[1] + 0.3) < 0.01 && Math.abs(r.out[5] - 0.3) < 0.01); }
});
test('he comes down from the roof of a car: his feet do not stay up there', () => {
  for (const rate of [30, 60]) { const r = new Ranks(1); let above = 0, late = 0; for (let f = 0; f < rate * 2; f++) { const t = f / rate, y = Math.max(0, 1.4 - Math.max(0, t - 0.8) * 6), z = -1.5 * t; tell(r.orders, 0, 0, z, 0, 0, -1.5, t / 0.9); r.orders[O.y] = y; r.step(0, 1 / rate, (_x, at) => (at > -1.2 ? 1.4 : 0)); const low = Math.min(r.out[2] - r.out[13], r.out[6] - r.out[14]); above = Math.max(above, low); if (t > 1.15) late = Math.max(late, low); } assert.ok(above < 0.65, `${above.toFixed(2)} m above him, ${rate} pictures a second`); assert.ok(late < 0.06, `${late.toFixed(2)} m above him a tenth of a second after he landed`); }
});
test('he walks off a ledge of 1.2 m: no foot waits for him up there', () => {
  for (const rate of [30, 60]) for (let first = 0; first < 1; first += 0.1) { const r = new Ranks(1); let above = 0; for (let f = 0; f < rate * 2; f++) { const t = f / rate, z = -2 * t, fell = Math.max(0, t - 0.8), y = -Math.min(1.2, fell * fell * 24); tell(r.orders, 0, 0, z, 0, 0, -2, first + t / 0.9); r.orders[O.y] = y; r.step(0, 1 / rate, (_x, at) => (at > -1.65 ? 0 : -1.2)); above = Math.max(above, Math.min(r.out[2] - r.out[13], r.out[6] - r.out[14])); } assert.ok(above < 0.45, `both feet ${above.toFixed(2)} m above him, ${rate} pictures a second`); }
});
test('two hundred and twenty men walk for five seconds and leave no garbage behind', () => {
  const r = new Ranks(220); const go = (n: number) => { for (let f = 0; f < n; f++) for (let i = 0; i < 220; i++) { r.orders[i * ORDER + O.phase] = (f / 66 + i * 0.1) % 1; r.orders[i * ORDER + O.z] = -f * 0.023; r.step(i, 1 / 60, flat); } }; for (let i = 0; i < 220; i++) tell(r.orders, i * ORDER, i, 0, 0, 0, -1.4, 0); go(200);
  const before = process.memoryUsage().heapUsed; go(300); const each = (process.memoryUsage().heapUsed - before) / (300 * 220); assert.ok(each < 24, `${each.toFixed(1)} bytes per man and frame`); assert.equal(r.out.length, 220 * OUT);
});
test('a horse puts its hooves down: they stay, at a walk two of them always carry it, and it does not turn like a tank', () => {
  for (const r of RIDES.filter((r) => !r.ground)) { const now = ride(true, r), today = ride(false, r); assert.ok(now.steps > 8); assert.ok(now.mean < 0.01, `${r.name}: ${now.mean}`); assert.ok(now.mean < today.mean); assert.ok(now.reach < 0.95, `${r.name}: a leg reaches ${now.reach} m`); assert.ok(now.carried >= 2, `${r.name}: ${now.carried} hooves`); }
  const h = new Hooves(); let heard = 0; for (let f = 0; f < 600; f++) { h.step(1 / 60, 0, 0, -1.5 * f / 60, 0, 0, -1.5, flat); if (f >= 240) for (let i = 0; i < 4; i++) heard += (h.struck >> i) & 1; } assert.ok(heard >= 16 && heard <= 24, `${heard} hoofbeats in 6 s of walking: four to a stride of a bit more than a second`);
});
test('a hand that holds a door, a rail or a friend is on it, and lets go before the arm grows', () => {
  const at = new Float32Array(3), h = new Reach(); let held = 0, last: number[] | null = null; for (let f = 0; f < 240; f++) { const t = f / 60; handle(0, 1.05, 0, 0, Math.min(1.2, Math.max(0, t - 1) * 0.8), 0.8, at); if (f === 5) h.take(0.3, 0.9, -0.5, at[0], at[1], at[2]); h.step(1 / 60, at[0], at[1], at[2], 0.15, 1.42, -0.55); const far = Math.hypot(h.x - 0.15, h.y - 1.42, h.z + 0.55); if (h.weight > 0) { assert.ok(far < ARM * 1.001, 'no arm of rubber'); if (last) assert.ok(Math.hypot(h.x - last[0], h.y - last[1], h.z - last[2]) < 0.12, 'no jump of the hand'); last = [h.x, h.y, h.z]; } if (h.phase === 'holds') { held++; assert.ok(h.miss < 0.03, `${h.miss} m beside the handle`); } } assert.ok(held > 20); assert.equal(h.phase, 'free', 'the door went on without him');
  const r = new Rail(); let on = 0; for (let f = 0; f < 240; f++) { const d = f / 60; r.step(1 / 60, [0.4, 0.95, 0], [0.4, 0.95, -5], 0.2, 1.42, -d, 0.3, 0.9, -d, 0, -1); if (r.hand.phase === 'holds') { on++; assert.ok(r.hand.miss < 0.03); } } assert.ok(on > 100, `${on} frames on the rail`);
});
test('nobody snaps out of a pose: the first picture of a new pose is the last one of the old, and then it is gone in time', () => {
  const i = new Inertia(2), p = Float32Array.of(0, 1, 0), a = () => Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1), b = () => Float32Array.of(Math.sin(0.6), 0, 0, Math.cos(0.6), 0, 0, Math.sin(0.4), Math.cos(0.4)); for (let k = 0; k < 3; k++) { const q = a(), h = p.slice(); i.apply(q, h, 1 / 60); }
  let last = 1.2, worst = 0; for (let k = 0; k < 24; k++) { const q = b(), h = Float32Array.of(0, 0.6, 0); if (!k) i.start(q, h, 0.3); i.apply(q, h, 1 / 60); const left = 1.2 - 2 * Math.asin(q[0]); assert.ok(left <= last + 1e-4, 'it never goes back'); worst = Math.max(worst, last - left); last = left; if (!k) assert.ok(left > 1.19 && h[1] > 0.99); } assert.ok(last < 1e-3); assert.ok(worst < 0.14, `largest step ${worst} rad`); assert.equal(i.busy, false);
});
test('getting up from any pose is slower at its fastest than today', clips, async () => { const [old, now] = [await rises(true), await rises(false)]; assert.ok(Math.max(...now.map((g) => g.jump)) < Math.max(...old.map((g) => g.jump)) * 0.6); assert.ok(Math.max(...now.map((g) => g.snap)) < 0.09); assert.ok(now.every((g) => g.seconds <= 0.75)); });
test('weight: he leans into a start and against a stop, and a fall goes into the knees and comes out again', () => {
  const h = new Heft(); h.step(1 / 60, 0, 0, 0); let on = 0, off = 0; for (let f = 0; f < 60; f++) { h.step(1 / 60, 0, -4.8, 0); on = Math.max(on, h.pitch); } for (let f = 0; f < 60; f++) { h.step(1 / 60, 0, 0, 0); off = Math.min(off, h.pitch); } assert.ok(on > 0.05 && off < -0.05, `${on} ${off}`); h.step(1 / 60, 0, 0, 0, 5); let dip = 0; for (let f = 0; f < 90; f++) { h.step(1 / 60, 0, 0, 0); dip = Math.max(dip, h.dip); } assert.ok(dip > 0.05 && dip < 0.35, `${dip}`); assert.ok(h.dip < 0.005); assert.ok(Math.abs(h.pitch) < 0.005);
});
test('the short way to a half float gives the same bits as three.js, for every size of number a command can hold', () => {
  let tried = 0; const hold = (v: number, w: number) => { tried++; assert.equal(half2(v, w), (DataUtils.toHalfFloat(v) | (DataUtils.toHalfFloat(w) << 16)) >>> 0, `${v} ${w}`); };
  for (let e = -28; e < 16; e++) for (let k = 0; k < 400; k++) { const v = 2 ** e * (1 + k / 400 + 1e-4); hold(v, -v); } for (const v of [0, -0, 1, -1, 65504, -65504, 6.1e-5, 6e-8, 5.9e-8]) hold(v, v); assert.ok(tried > 17000);
});
test('it is only a picture: no line of it reads a clock, rolls a die, or knows the simulation', () => {
  const files = readdirSync(here).filter((f) => f.endsWith('.ts') && !f.includes('.test.')); assert.ok(files.length >= 10); for (const f of files) { const text = readFileSync(here + f, 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''); assert.doesNotMatch(text, /Math\.random|Date\.|performance\.|setTimeout|from 'three|\/sim\//, f); }
});
test('the shader and the numbers that were measured use the same constants', () => {
  const legs = readFileSync(here + 'legs.ts', 'utf8'), wgsl = readFileSync(here + 'crowd.wgsl.ts', 'utf8'); for (const n of ['0.862', '0.004, 0.05', '0.02, 0.05', '0.055', '0.45', '1.1', '0.16', '0.12']) { assert.ok(legs.includes(n), `legs.ts has no ${n}`); assert.ok(wgsl.includes(n), `the shader has no ${n}`); } assert.ok(Math.abs(0.862 * 0.45 - 0.3879) < 1e-6 && Math.abs((0.862 / 2) ** 2 - 0.185761) < 1e-6);
});
