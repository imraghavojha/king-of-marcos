// Soldiers whose floor is not a street. 1 January, seen in the page every time: in 9 a man at the lip of the crack sank to his chest through the floor he stood on, and his body was lost ("1.7 m away from him, on
// his feet"); in 11 a man who leapt onto the bed of a driving truck was taken for a walker, sank through the bed and was lost ("1.5 m away"). The game has him on his feet all that time, so his body has to be there as well.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Falls } from '../../src/client/characters/army/falls.ts';
import { Man, pose as march } from '../../src/client/characters/army/march.ts';
import { dressUp } from '../../src/client/characters/army/outfit.ts';
import { near } from '../../src/client/characters/physical/army.ts';
import { engine, GameGround, readyEngine } from '../../src/client/characters/physical/hook.ts';
import type { Ground, Thing } from '../../src/client/characters/physical/ground.ts';
import { SoldierBodies } from '../../src/client/characters/physical/soldier.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Course } from '../../src/shared/course.ts';
import { lookOf } from '../../src/shared/look.ts';
import { Game } from '../../src/sim/index.ts';
import { army } from '../../tools/characters/physical/soldiers.ts';
import { arena, building, config, wall } from '../sim/arenas.ts';

const built = { skip: existsSync('assets/built/characters/army/army.json') ? false : 'the army is not built here' };
type V = [number, number, number];
interface Case { /** Where the game has him, and what the floor does there. */ at: (t: number) => V; floor: (x: number, z: number, max: number, t: number) => number; speed: (t: number) => V; anim?: string; /** He leaps until then. */ lands?: number; push: V; blow?: number; seconds?: number; dt?: number }
/** What a picture shows of him: how far his hips are beside his place, and how high above it. */
async function shows(c: Case) {
  await readyEngine(); const d = army(), m = new Man(d, dressUp(d, lookOf('spearman', 33)), 5, UNITS.indexOf('spearman'), 33), dt = c.dt ?? 1 / 60, blow = c.blow ?? 0.5; let t = 0, lost = '';
  const crowd = { data: d, budget: { near: 240 }, commands: new Uint32Array(64), setBones() {}, redress() {}, solid: { add: () => true }, alloc: () => -1, hide() {}, outfits: [m.outfit] } as never, falls = new Falls(crowd), pool = new SoldierBodies(engine()!, falls.rig, 1); pool.grow();
  const floor = (x: number, z: number, max: number) => c.floor(x, z, max, t), ctx = { world: { groundHeight: (x: number, z: number) => floor(x, z, 1e9), floorBelow: floor }, environment: { wetness: 0 }, tier: 'high' } as never;
  // As shared/footing.ts answers: only whoever asks within 35 cm of the floor stands on it.
  const ground: Ground = { floor, grip: () => 0.95, near: () => 0, drift: (x, y, z, out) => { const on = floor(x, z, y + 0.35); if (on < y - 0.35) return false; out.set(c.speed(t)); return true; } };
  m.slot = 0; m.distance = 5; m.position = c.at(0); const had = [...m.position], out = { far: 0, low: 9, /** Most that a shoe he stands on was off the height of his place, and his hips below those of the pose, from a second after the blow on. */ shoes: 0, sinks: 0, lost, /** Pictures in which he had a body. */ seen: 0 };
  for (let f = 0; t < (c.seconds ?? 2.5); f++, t = f * dt) {
    m.position = c.at(t); m.vx = (m.position[0] - had[0]) / dt; m.vz = (m.position[2] - had[2]) / dt; for (let i = 0; i < 3; i++) had[i] = m.position[i]; /* whoever bends already has no balance to keep, so the blow comes first */ m.anim = ANIMS.indexOf((t < (c.lands ?? 0) ? 'climb' : t < blow + 0.1 ? 'brace' : c.anim ?? 'brace') as never); m.elapsed = t; m.phase = (t / 1.4) % 1; m.seen = f; m.drawn = f - 1; march(crowd, m, 0, ctx, dt, 3 + t, f === 0, true, 0);
    let s = pool.of(m); if (!s && t >= blow) { s = pool.take(m)!; s.first(falls.rig, 3 + t); m.physics = true; s.event({ type: 'body', who: 5, what: 'stagger', part: 'torso', cause: 'floor', push: c.push, ticks: 9, metres: Math.hypot(...c.push) * 0.159 }); }
    if (!s) continue; s.before(dt, falls.rig, 3 + t); s.step(dt, ground); if (s.body.state === 'off') break; out.seen++; const p = s.body.out.p, flat = Math.hypot(p[0] - s.x, p[2] - s.z);
    out.far = Math.max(out.far, flat); out.low = Math.min(out.low, p[1] - s.y); if (t > blow + 1) { out.sinks = Math.max(out.sinks, s.want.p[1] - p[1]); for (const g of s.body.steps.feet) if (g.planted) out.shoes = Math.max(out.shoes, Math.abs(g.y - s.y)); }
  }
  if (!out.lost) assert.ok(out.seen > 0.5 / dt, `a body in only ${out.seen} pictures: nothing was tried`); return out;
}

test('at the lip of a crack he stands on the floor, and not on the one below', built, async () => {
  // The game holds him with the breadth of his feet: his middle may be a hand over the hole.
  for (const over of [-0.05, 0, 0.02, 0.1, 0.2]) for (const push of [-1.2, -2, 1.2]) for (const dt of [1 / 60, 1 / 30]) {
    const r = await shows({ at: () => [-over, 0, 0], floor: (x, _, max) => (x >= 0 && max >= 0 ? 0 : -3.6), speed: () => [0, 0, 0], push: [push, 0, 0.3], dt }), who = `${over} m over the hole, pushed ${push} m/s, ${Math.round(1 / dt)} pictures`;
    assert.equal(r.lost, '', who); assert.ok(r.low > 0.45, `${who}: his hips come down to ${r.low.toFixed(2)} m above his place`);
  }
});

test('at the lip of a floor that goes he goes with it, whether he stands or cowers', built, async () => {
  for (const anim of ['brace', 'cower', 'kneel']) for (const push of [-1.2, 1.2]) for (const dt of [1 / 60, 1 / 30]) {
    // The side of a house that goes over, and the crack opens behind him: it starts gently and is three metres a second fast in the end.
    const way = (t: number) => (t < 0.8 ? 0 : 0.5 * 1.8 * (t - 0.8) ** 2), r = await shows({ at: (t) => [way(t) - 0.05, 0, 0], floor: (x, _, max, t) => (x >= way(t) && max >= 0 ? 0 : -3.6), speed: (t) => [t < 0.8 ? 0 : 1.8 * (t - 0.8), 0, 0], anim, push: [push, 0, 0.3], seconds: 2.6, dt }), who = `${anim}, pushed ${push} m/s, ${Math.round(1 / dt)} pictures`;
    assert.equal(r.lost, '', who); assert.ok(r.far < 0.45, `${who}: his hips are ${r.far.toFixed(2)} m beside his place`); assert.ok(r.sinks < 0.15, `${who}: his hips are ${r.sinks.toFixed(2)} m lower than his pose has them`);
  }
});

test('whoever stands on a driving truck stands: his shoes on the bed, his hips as high as they belong, and nowhere else', built, async () => {
  // As in 11, up the garage: 4 m/s in the air, and from the tick in which he lands the speed of the truck, slantwise and uphill.
  for (const [vx, vy, vz] of [[-6.7, 0.9, -6.7], [0, 0, 9.5], [14, 0, 0], [-5, -0.6, 3]] as V[]) for (const dt of [1 / 60, 1 / 30, 1 / 20]) for (const lands of [0.45, 0.7]) {
    const on = (t: number) => Math.max(0, t - lands), high = (t: number) => vy * on(t), r = await shows({ at: (t) => [2 * Math.min(t, lands) + vx * on(t), high(t), vz * on(t)], floor: (_, __, max, t) => (max >= high(t) - 0.01 ? high(t) : -9), speed: (t) => (t < lands ? [0, 0, 0] : [vx, vy, vz]), anim: 'kneel', push: [1, 0, 0.4], dt, lands, seconds: 2.6 });
    const who = `${[vx, vy, vz]} m/s, ${Math.round(1 / dt)} pictures, lands at ${lands}`;
    assert.equal(r.lost, '', who); assert.ok(r.far < 0.6, `${who}: his hips are ${r.far.toFixed(2)} m beside his place`); assert.ok(r.shoes < 0.12, `${who}: he stands on a shoe ${r.shoes.toFixed(2)} m above the bed or below it`); assert.ok(r.sinks < 0.15, `${who}: his hips are ${r.sinks.toFixed(2)} m lower than his pose has them`);
  }
});

test('a ramp is no plank before his chest: what slopes is as high as it is beside him', () => {
  // 34 metres of ramp, rising a tenth, with a wall that slopes along with it.
  const pitch = -0.1, ramp = wall([0, 5, 0], [3.8, 0.1, 17], { pitch, kind: 'deck' as never, build: 'slab', surface: 'concrete' }), side = wall([4, 6, 0], [0.1, 0.9, 17], { pitch });
  const g = new Game(config(), { mission: arena(), buildings: [building(ramp, side)] }), ground = new GameGround(), things: Thing[] = Array.from({ length: 8 }, () => ({ kind: 'wall', x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0, yaw: 0, vx: 0, vz: 0 }) as Thing); ground.ctx = { world: { groundHeight: (x: number, z: number) => g.world.groundHeight(x, z), floorBelow: (x: number, z: number, max: number) => g.world.groundHeight(x, z, max) }, level: { world: g.world }, snapshot: null, alpha: 1 } as never;
  for (const z of [-14, -6, 0, 7, 14]) {
    const feet = g.world.groundHeight(0, z), n = ground.near(0, feet + 0.95, z, 1.5, things); assert.ok(feet > 3 && feet < 7, `he stands on the ramp, at ${feet}`); assert.equal(n, 0, `in the middle of it, ${z} m along, there is a ${things[0].kind} ${(things[0].y + things[0].hy - feet).toFixed(2)} m above his feet`);
    const by = g.world.groundHeight(3.5, z), m = ground.near(3.5, by + 0.95, z, 1.5, things), t = things[0]; assert.equal(m, 1, `beside the wall ${z} m along`); assert.ok(Math.abs(t.y + t.hy - by - 1.8) < 0.15, `the top of the wall is ${(t.y + t.hy - by).toFixed(2)} m above his feet, ${z} m along`);
  }
});

test('nor is the floor of a house that goes over, and its walls are beside him wherever he stands', () => {
  const course = new Course({ pit: -50, pieces: [{ id: 'side', at: [0, 20, 0], blocks: [{ at: [0, -0.1, 0], half: [8, 0.1, 10] }, { at: [8.1, 0.9, 0], half: [0.1, 1, 10] }], keys: [{ t: 2, turn: [0.08, 0, 0.1] }, { t: 9, turn: [0.08, 0, 0.1] }] }] } as never); course.state.starts[0] = 1;
  const tick = 120, seen = (x: number, z: number) => { const y = course.top(x, z, 30, tick), out: number[][] = []; assert.ok(y > 15, `there is a floor at ${x}, ${z}`); course.around(x, y, z, 1.5, tick, (X, Y, Z, hx, hy, hz) => out.push([X - x, Y + hy - y, Z - z, hx, hy, hz])); return out; };
  for (const x of [-7, -3, 0, 4, 5]) for (const z of [-9, 0, 9]) assert.deepEqual(seen(x, z), [], `at ${x}, ${z} he has something before his chest`);
  for (const z of [-6, 0, 6]) { const w = seen(7, z); assert.equal(w.length, 1, `the wall beside him at ${z}`); const top = w[0][1] - Math.tan(0.1) * w[0][0]; assert.ok(Math.abs(top - 1.9) < 0.15, `its top is ${top.toFixed(2)} m above the floor it stands on`); assert.ok(Math.abs(w[0][2]) < 0.4, `it is beside him and not ${w[0][2].toFixed(2)} m further`); }
});
