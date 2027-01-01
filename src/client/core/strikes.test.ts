// What these tests are about, and what not. `BlowLens`, the lens that swings round so that he and what comes down are in one picture, belongs to the old lens (`?lens=ours`), and here it is
// tried by itself. Whoever is on his feet has the walking lens, and that never asks it: nothing but the hand turns his view, see arm.ts and the last test here. `Strikes`, which finds
// what comes down, serves both: near.ts clears the dust before it. When the old lens goes, `BlowLens` and its tests go with it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Course } from '../../shared/course.ts';
import type { Blow } from '../../shared/blow.ts';
import type { Vec3 } from '../../shared/types.ts';
import { PerspectiveCamera } from 'three/webgpu';
import { newMotion } from '../../shared/movement.ts';
import type { PlayerState } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { ChaseCamera, LENS } from './camera.ts';
import { BlowLens, ENOUGH, GOES, large, Strikes, TURNS, type His, type Sees, type Strike } from './strikes.ts';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), CHEST: Vec3 = [0, 1.3, 0];
/** Nothing far and wide, or a wall that stands along z = `wall`. */
const land = (wall = Infinity): Sees => { const ray = (from: Vec3, d: Vec3, far: number) => { const t = (wall - from[2]) / d[2]; return t > 0 && t < far ? t : far; }; return { ray, free: (a, b) => (a[2] - wall) * (b[2] - wall) > 0 || wall === Infinity, room: () => true, ground: () => 0 }; };
/** A tower of eight metres that comes down at `at` in `secs`. */
const tower = (at: Vec3, secs: number): Strike => { const round = (y: number): Vec3[] => [[0, 0, 0], [1.5, 0, 0], [-1.5, 0, 0], [0, 2, 0], [0, -1, 0], [0, 0, 1.5], [0, 0, -1.5]].map(([x, u, z]) => [at[0] + x, y + u, at[2] + z]), high = (s: number) => 1.5 + 5 * Math.max(0, Math.min(1, s / 1.7)); return { id: 7, piece: 0, secs, at: [at[0], high(secs), at[2]], radius: 2.5, now: round(high(secs)), soon: round(high(Math.min(1, secs - 0.35))), lands: round(1.5), within: () => false }; };
const quiet: His = { aims: false, shoots: false, turned: [0, 0] };
interface Run { t: number; yaw: number; pitch: number; at: Vec3; him: boolean; /** His soles too. */ feet: boolean; it: boolean; much: number }
/** He looks along -z, the usual lens stands behind him. `his`: what he does with his hand. */
function run(thing: Vec3, { fps = 60, his = () => quiet, world = land(), until = 4.5, low = [0, 0, 0] }: { fps?: number; his?: (t: number) => His; world?: Sees; until?: number; low?: Vec3 | null } = {}): Run[] {
  const lens = new BlowLens(), dt = 1 / fps, out: Run[] = [], hand = [0, -0.1]; for (let t = -1.7; t < until; t += dt) {
    const h = his(t); hand[0] += h.turned[0]; hand[1] += h.turned[1]; const c = Math.cos(hand[0]), s = Math.sin(hand[0]), base = { at: [0.45 * c + 2.6 * s, 1.75, -0.45 * s + 2.6 * c] as Vec3, yaw: hand[0], pitch: hand[1] };
    lens.update(dt, t < 2 ? tower(thing, -t) : null, h, { chest: CHEST, parts: [[0, 1.6, 0], [0, 1.2, 0], [0, 0.8, 0]], low: low ?? undefined }, [hand[0], hand[1]], base, 60, world);
    const k = lens.much, at = base.at.map((v, i) => v + (lens.place[i] - v) * k) as Vec3, yaw = k ? hand[0] + lens.turn * k : hand[0], pitch = k ? hand[1] + lens.up * k : hand[1];
    const sees = (p: Vec3) => { const x = p[0] - at[0], y = p[1] - at[1], z = p[2] - at[2]; return Math.abs(wrap(Math.atan2(-x, -z) - yaw)) < 0.78 && Math.abs(Math.atan2(y, Math.hypot(x, z)) - pitch) < 0.5 && world.free(at, p, 0); };
    out.push({ t, yaw, pitch, at, him: sees(CHEST), feet: sees([0, 0.05, 0]), it: sees(tower(thing, -t).at), much: k });
  } return out;
}
const missed = (r: Run[]) => during(r).filter((s) => !s.him || !s.it).filter((_, i) => i % 6 === 0).map((s) => `${s.t.toFixed(2)} ${s.him ? '' : 'he '}${s.it ? '' : 'it '}yaw ${s.yaw.toFixed(2)} up ${s.pitch.toFixed(2)} at ${s.at.map((v) => v.toFixed(1))}`).join('; ');
const during = (r: Run[]) => r.filter((s) => s.t >= -1 && s.t <= 2), share = (r: Run[]) => during(r).filter((s) => s.him && s.it).length / during(r).length;
const calm = (r: Run[], turned = 0) => { for (let i = 1; i < r.length; i++) { const dt = r[i].t - r[i - 1].t, spin = Math.hypot(wrap(r[i].yaw - r[i - 1].yaw), r[i].pitch - r[i - 1].pitch) / dt, goes = Math.hypot(...r[i].at.map((v, k) => v - r[i - 1].at[k])) / dt; assert.ok(spin < TURNS + 0.8 + turned, `turns ${spin.toFixed(1)} rad/s at ${r[i].t.toFixed(2)}`); assert.ok(goes < GOES * 7.5, `${goes.toFixed(1)} m/s at ${r[i].t.toFixed(2)}`); } };

test('wherever it comes down round him, he and it are in the picture for its three seconds, without a whirl', () => {
  for (const [name, at] of Object.entries({ before: [0, 0, -7], left: [-7, 0, 0], right: [7, 0, 0], behind: [0, 0, 8], 'behind to the left': [-5, 0, 6] } as Record<string, Vec3>)) { const r = run(at); assert.ok(share(r) >= 0.95, `${name}: ${(share(r) * 100).toFixed(0)} %, ${missed(r)}`); calm(r); }
});
test('the same on slow and on fast screens', () => { for (const fps of [20, 30, 144]) { const r = run([-5, 0, 6], { fps }); assert.ok(share(r) >= 0.93, `${fps}: ${(share(r) * 100).toFixed(0)} %, ${missed(r)}`); if (fps > 20) calm(r); } });
test('the usual lens sees both already: it stays', () => { assert.ok(run([-1, 0, -9]).every((s) => s.much === 0)); });
test('afterwards the usual lens has the picture back, softly', () => { const r = run([0, 0, 8]); assert.equal(r.at(-1)!.much, 0); assert.ok(r.find((s) => s.t > 2 && s.much === 0)!.t < 4); calm(r); });
test('his mouse wins: the picture turns by just as much, at once, and far enough it is his again', () => {
  const plain = run([0, 0, 8]), little = run([0, 0, 8], { his: (t) => ({ ...quiet, turned: t > 0.5 && t < 0.6 ? [0.04, 0] : [0, 0] }) }), i = plain.findIndex((s) => s.t > 0.62), by = wrap(little[i].yaw - plain[i].yaw); assert.ok(by > 0.17 && by < 0.27, `turned by ${by.toFixed(2)} of 0.24`);
  const all = run([0, 0, 8], { his: (t) => ({ ...quiet, turned: t > 0.3 && t < 0.6 ? [(ENOUGH + 0.3) / 18, 0] : [0, 0] }) }); assert.equal(all.find((s) => s.t > 1.95)!.much, 0, 'for this blow it does not come back');
});
test('he aims: it is not turned for him, and one that was is his at once', () => { assert.ok(run([0, 0, 8], { his: () => ({ ...quiet, aims: true }) }).every((s) => s.much === 0)); assert.equal(run([0, 0, 8], { his: (t) => ({ ...quiet, aims: t > 0 }) }).find((s) => s.t > 1.9)!.much, 0); });
test('while he shoots from the hip the picture stays where he points it', () => { const r = run([0, 0, 8], { his: (t) => ({ ...quiet, shoots: t > -0.4 && t < 0.4 }) }).filter((s) => s.t > -0.35 && s.t < 0.35); assert.ok(Math.abs(wrap(r[0].yaw - r.at(-1)!.yaw)) < 0.02); });
test('a wall behind him: it finds a place on his side of it', () => { const world = land(1.2), r = run([-6, 0, -1], { world }); assert.ok(share(r) >= 0.9, `${(share(r) * 100).toFixed(0)} %`); assert.ok(r.filter((s) => s.much === 1).every((s) => s.at[2] < 1.2)); });
test('only what is large: a tower, a floor, a mast, no plank and no shutter', () => { const b = (force: number, radius: number, kind = 'above') => large({ force, radius, kind } as Blow); assert.ok(b(1, 4)); assert.ok(b(0.5, 3)); assert.ok(!b(0.2, 8)); assert.ok(!b(0.6, 0.8)); assert.ok(!b(1, 9, 'floor')); });
test('he runs along a mast in lengths: when it sinks by a metre under him the length beside him is nothing to look at, and what comes down past it is', () => {
  const length = (id: string, z: number, down: number) => ({ id, at: [0, 6, z] as Vec3, blocks: [{ at: [0, 0, 0] as Vec3, half: [1, 0.5, 5] as Vec3 }], keys: [{ t: 0.6, move: [0, 0, 0] as Vec3 }, { t: 1.4, move: [0, -down, 0] as Vec3, ease: 'fall' as const }], cues: [{ t: 1.4, what: 'hit' as const, at: [0, 0, 0] as Vec3, energy: 1 }] });
  const finds = (down: number) => { const course = new Course({ pieces: [length('his', 0, 1), length('next', -10, down)] }), s = new Strikes(); for (const i of [0, 1]) course.state.starts[i] = 100; let n = 0; for (let t = 100; t < 190; t += 0.5) { course.now = Math.floor(t); const feet: Vec3 = [0, course.top(0, 0, 8, course.now), 0]; if (s.find(course, t, feet, 1 / 60)?.piece === 1) n++; } return n; };
  assert.equal(finds(1), 0); assert.ok(finds(5) > 40, `${finds(5)} pictures`);
});
test('while there is room for it he is in the picture down to his soles, and the thing no less for that', () => {
  const feet = (r: Run[]) => { const d = during(r).filter((s) => s.much === 1); return d.filter((s) => s.feet).length / d.length; };
  for (const at of [[5, 0, 0], [0, 0, 14], [0, 0, 8]] as Vec3[]) { const r = run(at); assert.ok(feet(r) >= 0.88, `${at}: ${(feet(r) * 100).toFixed(0)} %`); assert.ok(share(r) >= 0.97); }
  assert.ok(feet(run([0, 0, 14], { low: null })) < 0.75, 'and without the rule it is not');
});
test('what a mission calls scenery in its moment the lens leaves alone, and the same piece elsewhere it does not', () => {
  const course = new Course({ pieces: [{ id: 'walk', at: [0, 9, -8], blocks: [{ at: [0, 0, 0], half: [3, 1, 3] }], keys: [{ t: 0.6, move: [0, 0, 0] }, { t: 1.4, move: [0, -8, 0], ease: 'fall' }], cues: [{ t: 1.4, what: 'hit', at: [0, 0, 0], energy: 1 }] }] }); course.state.starts[0] = 100; course.now = 130;
  const finds = (mission: string) => { const s = new Strikes(); s.mission = mission; return s.find(course, 130, [0, 0, 0], 1 / 60)?.piece ?? -1; };
  assert.equal(finds('01-quiet-hours'), 0); assert.equal(finds('16-first-day'), -1);
});
test('the walking lens does not ask it: a tower comes down behind him, and his view stays where his hand left it; the old lens swings round', () => {
  const open = { distance: Infinity, blocked: () => false, groundHeight: () => 0, terrainRay: () => Infinity, ray() {} } as unknown as World;
  const turned = (way: 'arm' | 'ours') => {
    const was = LENS.way, view = new ChaseCamera(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 500), me: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() }; let most = 0;
    LENS.way = way; try { for (let t = -2.5; t < 2; t += 1 / 60) { view.strike = t > -1.7 ? tower([0, 0, 8], -t) : null; view.update(1 / 60, me, me.position, open, lens); most = Math.max(most, Math.abs(wrap(lens.rotation.y))); } } finally { LENS.way = was; } return most;
  };
  assert.ok(turned('arm') < 1e-6, `the walking lens turned ${turned('arm').toFixed(2)}`); assert.ok(turned('ours') > 1, `the old one turned only ${turned('ours').toFixed(2)}`);
});
