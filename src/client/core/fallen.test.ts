// The lens for somebody on the ground, on a flight drawn by hand: no body, no simulation. The real falls are in tests/characters/fallen.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Vec3 } from '../../shared/types.ts';
import { DOWN, FAR, FallLens, OVER, type Around, type Down } from './fallen.ts';
import { lies, surface } from './surface.ts';

const wide: Around = { ray: (_o, _d, far) => far, cars: (_o, _d, far) => far, under: () => 0, top: () => 0 };
/** A plane across the world at z = `at`; everything beyond is wall. */
const wall = (at: number): Around => ({ ...wide, ray: (o, d, far) => (d[2] > 1e-6 && o[2] < at ? Math.min(far, (at - o[2]) / d[2]) : far) });
interface Seen { t: number; much: number; place: Vec3; at: Vec3; hips: Vec3; yaw: number; pitch: number }
/** He is thrown off at `v` m/s along `way`, lies from half a second on, and is up at 2.5 s. The walking lens stands behind his shoulder. */
function flight(world: Around, rhythm: readonly number[], v = 6, way: readonly [number, number] = [0, -1]): Seen[] {
  const lens = new FallLens(), out: Seen[] = [], shown: Vec3 = [0, 0, 0];
  for (let t = 0, n = 0; t < 4.5; n++) {
    const dt = rhythm[n % rhythm.length] / 60; t += dt; const air = Math.min(t, 0.5), high = t < 0.5 ? 1 + 4 * air * (0.5 - air) * 1.5 - air * 1.6 : t < 2 ? 0.2 : Math.min(1, 0.2 + (t - 2) * 1.6), on = air * v; shown[0] = way[0] * on; shown[2] = way[1] * on;
    const down: Down = { hips: [0, high, 0], head: [way[0] * 0.6, t < 2.2 ? high : 1.6, way[1] * 0.6], falls: t < 2.5 }, from: Vec3 = [shown[0] + 0.45, 1.6, shown[2] + 2];
    lens.update(dt, down, down.falls, shown, [0, -0.08], from, world); out.push({ t, much: lens.much, place: [...lens.place], at: [...lens.at], hips: [shown[0], high, shown[2]], yaw: lens.yaw, pitch: lens.pitch });
  }
  return out;
}
const gap = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('it stands four metres off, looks down on him, and has him before it while he lies', () => {
  const lying = flight(wide, [1]).filter((s) => s.t > 1.4 && s.t < 2); assert.ok(lying.length > 30);
  for (const s of lying) { assert.ok(Math.abs(gap(s.place, s.hips) - FAR) < 0.25, `${gap(s.place, s.hips)} m from him`); assert.ok(-s.pitch > DOWN - 0.03 && -s.pitch < 0.36, `looks down ${(-s.pitch * 180) / Math.PI} degrees`); assert.ok(gap(s.at, s.hips) < 0.25, 'looks past him'); assert.ok(s.place[1] > 1, `${s.place[1]} m high`); }
});
test('it takes the picture and gives it back without a cut, and is gone after that', () => {
  const all = flight(wide, [1]); assert.equal(all[0].much < 0.01, true); assert.equal(all.at(-1)!.much, 0);
  for (let i = 1; i < all.length; i++) assert.ok(Math.abs(all[i].much - all[i - 1].much) < 0.07, `${all[i].t}: ${all[i - 1].much} to ${all[i].much}`);
  const on = all.filter((s) => s.much > 0); for (let i = 1; i < on.length; i++) assert.ok(gap(on[i].place, on[i - 1].place) * 60 < 13, `${gap(on[i].place, on[i - 1].place) * 60} m/s at ${on[i].t}`);
});
test('the same at 60, 30, 20 and 15 pictures a second and with an uneven rhythm', () => {
  for (const way of [[0, -1], [1, 0], [0, 1]] as const) {
    const fast = flight(wide, [1], 6, way); for (const rhythm of [[2], [3], [4], [1, 3, 7, 1]]) for (const s of flight(wide, rhythm, 6, way)) {
      if (!s.much) continue; const f = fast.reduce((a, b) => (Math.abs(b.t - s.t) < Math.abs(a.t - s.t) ? b : a)); if (f.much) assert.ok(gap(s.place, f.place) < 0.55, `${rhythm} at ${s.t.toFixed(2)}: ${gap(s.place, f.place).toFixed(2)} m from where it is at 60`);
    }
  }
});
test('a wall behind the lens: it goes round, never through', () => {
  for (const at of [0.8, 1.6, 3]) for (const rhythm of [[1], [4], [1, 3, 7, 1]]) for (const s of flight(wall(at), rhythm)) if (s.much) assert.ok(s.place[2] < at, `wall at ${at}: lens at ${s.place[2]}`);
  const lying = flight(wall(-1.5), [1], 6, [0, -1]).filter((s) => s.much && s.t > 1.5 && s.t < 2); assert.ok(lying.length);
});
test('never lower over the ground one sees than the order says, mud and all', () => {
  const take = lies(() => 0.25), mud: Around = { ...wide, top: (x, z, below) => surface(null, x, z, below) };
  try { for (const s of flight(mud, [1])) if (s.much) assert.ok(s.place[1] >= 0.25 + OVER - 1e-9, `${s.place[1]} m`); } finally { take(); }
  assert.equal(surface(null, 0, 0, 5), -Infinity, 'taken away again');
});
test('what is drawn over the ground counts, a floor over the head does not', () => {
  const world = { groundHeight: () => 0 } as never, a = lies(() => 0.2), b = lies(() => 3); try { assert.equal(surface(world, 0, 0, 1.8), 0.2); assert.equal(surface(world, 0, 0, 4), 3); } finally { a(); b(); }
  assert.equal(surface(world, 0, 0, 1.8), 0);
});
test('over a parapet it goes up as far as it takes to see him, not the place where he was', () => {
  // A wall as high as the one before the first row of the stadium (1.33 m), `at` metres beside the way he flies; the lens stands on the other side.
  const edge = (at: number): Around => ({ ...wide, ray: (o, d, far) => { const t = d[2] > 1e-6 && o[2] < at ? (at - o[2]) / d[2] : d[2] < -1e-6 && o[2] > at ? (at - o[2]) / d[2] : far; return t < far && o[1] + d[1] * t < 1.33 ? t : far; } });
  for (const at of [0.7, 0.9, 1.1, 1.4, 1.8]) for (const rhythm of [[1], [2], [4], [1, 3, 7, 1]]) {
    let run = 0, longest = 0, was = 0; for (const s of flight(edge(at), rhythm, 6, [1, 0])) {
      const d: Vec3 = [s.hips[0] - s.place[0], s.hips[1] + 0.1 - s.place[1], s.hips[2] - s.place[2]], l = Math.hypot(...d), blind = s.much > 0.5 && s.t < 2.5 && edge(at).ray(s.place, d.map((v) => v / l) as Vec3, l) < l - 0.05;
      run = blind ? run + s.t - was : 0; longest = Math.max(longest, run); was = s.t;
    }
    assert.ok(longest < 0.13, `edge at ${at}, rhythm ${rhythm}: hidden for ${longest.toFixed(2)} s`);
  }
});
/** He is thrown to the side by something that goes on its own way. `it`: where that is at `t`, and its speed. */
function struck(world: Around, it: ((t: number) => { at: Vec3; v: Vec3 }) | null, rhythm: readonly number[] = [1], from: (shown: Vec3) => Vec3 = (s) => [s[0] + 0.45, 1.6, s[2] + 2], way: readonly [number, number] = [1, 0]): (Seen & { off: number; it: number })[] {
  const lens = new FallLens(), out: (Seen & { off: number; it: number })[] = [], shown: Vec3 = [0, 0, 0], turn = (a: Vec3) => { const w = Math.atan2(-(a[0] - lens.place[0]), -(a[2] - lens.place[2])) - lens.yaw; return Math.atan2(Math.sin(w), Math.cos(w)); };
  for (let t = 0, n = 0; t < 2; n++) {
    const dt = rhythm[n % rhythm.length] / 60; t += dt; const on = Math.min(t, 0.5) * 6; shown[0] = way[0] * on; shown[2] = way[1] * on; const high = t < 0.5 ? 1 - t * 1.6 : 0.2, down: Down = { hips: [0, high, 0], head: [way[0] * 0.6, high, way[1] * 0.6], falls: true }, thing = it?.(t) ?? null;
    lens.update(dt, down, true, shown, [0, -0.08], from(shown), world, false, thing); const hips: Vec3 = [shown[0], high, shown[2]]; out.push({ t, much: lens.much, place: [...lens.place], at: [...lens.at], hips, yaw: lens.yaw, pitch: lens.pitch, off: turn(hips), it: thing ? turn(thing.at) : 0 });
  }
  return out;
}
test('what hit him is in the picture with him in the second after the blow, from whichever side it came, and his hips stay in the middle third', () => {
  // Half the picture is 0.8 radians wide on a wide screen; its middle third ends at 0.32. `it` is the middle of a thing that is at least 0.1 radians wide to each side.
  for (const a of [0, 0.8, 1.6, 2.4, 3.14, -0.8, -1.6, -2.4]) for (const rhythm of [[1], [3]]) {
    const all = struck(wide, (t) => { const on = Math.min(t, 0.6) * 5 - 1; return { at: [Math.sin(a) * on, 0.8, Math.cos(a) * on], v: t < 0.6 ? [Math.sin(a) * 5, 0, Math.cos(a) * 5] : [0, 0, 0] }; }, rhythm), first = all.filter((s) => s.much > 0.5 && s.t < 1);
    const both = first.filter((s) => Math.abs(s.it) < 0.9 && Math.abs(s.off) < 0.8).length / first.length; assert.ok(both >= 0.95, `it goes ${a}: both in ${Math.round(both * 100)} %`);
    for (const s of all) if (s.much > 0.9) assert.ok(Math.abs(s.off) < 0.32, `it goes ${a}: hips ${s.off.toFixed(2)} rad aside at ${s.t.toFixed(2)}`);
  }
});
test('a car between the lens and him: it goes round or over, and he is not behind it for long', () => {
  // A car 1.4 m high across the way, one metre behind him, as wide as the world: only over it is he seen.
  const car: Around = { ...wide, cars: (o, d, far) => { for (const z of [1, 2.6]) { const t = (z - o[2]) / d[2]; if (t > 0 && t < far && o[1] + d[1] * t < 1.4 && o[1] + d[1] * t > 0) return t; } return far; } };
  let run = 0; for (const s of struck(car, null)) { const d: Vec3 = [s.place[0] - s.hips[0], s.place[1] - s.hips[1] - 0.1, s.place[2] - s.hips[2]], l = Math.hypot(...d), o: Vec3 = [s.hips[0], s.hips[1] + 0.1, s.hips[2]]; run = s.much > 0.9 && car.cars(o, d.map((v) => v / l) as Vec3, l) < l - 0.05 ? run + 1 / 60 : 0; assert.ok(run < 0.15, `behind it for ${run.toFixed(2)} s at ${s.t.toFixed(2)}`); }
});
test('the walking lens has lost him already: this one has the picture at once', () => {
  const at = (from: (s: Vec3) => Vec3) => struck(wide, null, [1], from).find((s) => s.much > 0.9)!.t;
  assert.ok(at((s) => [s[0] - 0.4, 1.7, s[2] - 0.5]) < 0.17, 'before him, looking away'); assert.ok(at((s) => [s[0] + 0.45, 1.3, s[2] + 2.5]) > 0.25, 'and softly where it still sees him');
});
test('a wall slides between them: the lens sets off before that and makes no leap of metres', () => {
  // The end of a wall 0.35 m thick: it stands at z 1.2 to 1.55 from x = 1.2 on, and he is thrown behind it.
  const end: Around = { ...wide, ray: (o, d, far) => { let a = 0, b = far; for (const [k, low, high] of [[0, 1.2, 99], [2, 1.2, 1.55]] as const) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < low || o[k] > high) return far; continue; } const p = (low - o[k]) / d[k], q = (high - o[k]) / d[k]; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } return a < b ? a : far; } };
  const all = struck(end, null); let most = 0, run = 0; for (let i = 1; i < all.length; i++) { if (all[i - 1].much < 0.9) continue; most = Math.max(most, gap(all[i].place, all[i - 1].place)); const s = all[i], d: Vec3 = [s.place[0] - s.hips[0], s.place[1] - s.hips[1], s.place[2] - s.hips[2]], l = Math.hypot(...d); run = end.ray(s.hips, d.map((v) => v / l) as Vec3, l) < l - 0.05 ? run + 1 / 60 : 0; assert.ok(run < 0.12, `behind the wall for ${run.toFixed(2)} s`); }
  assert.ok(most < 0.8, `a leap of ${most.toFixed(2)} m`);
});
test('a car or a horse goes by between the lens and him: it rises softly, in time, and he is seen over it', () => {
  // As long as a car and 1.4 m high, across the way from him to the lens, at `v` metres a second.
  for (const v of [5, 9]) for (const rhythm of [[1], [1, 3, 2]]) {
    const lens = new FallLens(); let x = -5.5, was: number | null = null, before: Vec3 = [0, 0, 0], fast = 0, high = 0, run = 0, longest = 0; const car: Around = { ...wide, cars: (o, d, far) => { for (const z of [1, 2.6]) { const t = (z - o[2]) / d[2]; if (t > 0 && t < far && Math.abs(o[0] + d[0] * t - x) < 2.2 && o[1] + d[1] * t < 1.4 && o[1] + d[1] * t > 0) return t; } return far; } };
    for (let t = 0, n = 0; t < 2.4; n++) {
      const dt = rhythm[n % rhythm.length] / 60, down: Down = { hips: [0, 0.3, 0], head: [0.6, 0.3, 0], falls: true }; t += dt; if (t > 0.7) x += v * dt; lens.update(dt, down, true, [0, 0, 0], [0, -0.08], [0.45, 1.6, 2], car, false, { at: [x, 0.7, 1.8], v: [t > 0.7 ? v : 0, 0, 0] });
      if (t > 0.6) { if (was !== null) fast = Math.max(fast, (lens.place[1] - was) / dt); high = Math.max(high, lens.place[1] - before[1]); const d: Vec3 = [lens.place[0], lens.place[1] - 0.4, lens.place[2]], l = Math.hypot(...d); run = car.cars([0, 0.4, 0], d.map((q) => q / l) as Vec3, l) < l - 0.05 ? run + dt : 0; longest = Math.max(longest, run); } else before = [...lens.place]; was = lens.place[1];
    }
    assert.ok(high > 0.3, `rises ${high.toFixed(2)} m`); assert.ok(fast < 4, `${v} m/s, rhythm ${rhythm}: rises at ${fast.toFixed(1)} m/s`); assert.ok(longest < 0.12, `${v} m/s, rhythm ${rhythm}: hidden for ${longest.toFixed(2)} s`);
  }
});
