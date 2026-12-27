import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCityTile } from '../../src/shared/city-load.ts';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { World } from '../../src/sim/world.ts';
import { MeshSink } from '../../src/client/world/buildings/mesh.ts';
import { packTile } from '../../tools/city/buildings/pack.ts';
import { stairRails } from '../../tools/city/buildings/rails.ts';

const PITCH = 0.5, C = Math.cos(PITCH), S = Math.sin(PITCH), LONG = 3, WIDE = 1.2;
const panel = (over: Partial<Panel>): Panel => ({ kind: 'floor', surface: 'concrete', build: 'slab', center: [0, 0, 0], half: [1, 0.1, 1], yaw: 0, pitch: 0, storey: 0, health: 1000, mass: 100, supports: [], need: 0, outline: null, opening: null, ...over });
/** A flight along z that rises towards -z, turned by `yaw`, with a handrail and posts on both sides of its mesh. */
function flight(yaw = 0.6) {
  const stair = panel({ kind: 'stair', half: [WIDE, 0.1, LONG], pitch: PITCH, yaw, center: [10, 1.44 - 0.1 * C, 20] }), ground = panel({ center: [10, -0.1, 20], half: [30, 0.1, 30] });
  const sink = new MeshSink(), look = { layer: 0, tint: [128, 128, 128], dirt: 0, glow: 0, seed: 0 } as never, cy = Math.cos(yaw), sy = Math.sin(yaw);
  // x across, y over the steps straight up, z along the ground.
  const world = (x: number, y: number, z: number): [number, number, number] => { const h = stair.center[1] + (0.1 - z * S) / C + y; return [x * cy + z * sy, h - 0, -x * sy + z * cy]; };
  const rod = (x: number, y0: number, z0: number, y1: number, z1: number, r: number) => {
    const ring = (y: number, z: number) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => (y0 === y1 ? world(x + a, y + b, z) : world(x + a, y, z + b)));
    const a = ring(y0, z0), b = ring(y1, z1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, v = [a[i], a[j], b[j], b[i]].map((p) => sink.vertex(p, [0, 1, 0], 0, 0, look)); sink.triangle(v[0], v[1], v[2]); sink.triangle(v[0], v[2], v[3]); }
  };
  sink.panel(0); sink.panel(1);
  const end = LONG * C - 0.05;
  for (const x of [-WIDE + 0.06, WIDE - 0.06]) { rod(x, 1, -end, 1, end, 0.03); for (const y of [0.3, 0.6]) rod(x, y, -end, y, end, 0.012); for (let i = 0; i < 5; i++) rod(x, 0, -end + (i * end) / 2, 1, -end + (i * end) / 2, 0.02); }
  const panels = [ground, stair], n = stairRails(panels, { near: sink.finish(2) }, [stair.center[0], 0, stair.center[2]]);
  const building: CompiledBuilding = { id: 1, name: 'stair', hero: true, enterable: true, min: [-30, -1, -30], max: [40, 5, 50], panels };
  const at = (x: number, z: number): [number, number, number] => { const [a, h, b] = world(x, 0, z); return [a + 10, h, b + 20]; };
  return { n, building: loadCityTile(packTile([building])).buildings[0], at, yaw };
}
const walk = (world: World, from: [number, number, number], to: number[], ticks: number) => {
  let p = { position: [...from], motion: newMotion(), velocity: [0, 0, 0], stance: 'stand', vehicle: null } as unknown as Parameters<typeof stepMovement>[0];
  for (let t = 0; t < ticks; t++) { const dx = to[0] - p.position[0], dz = to[2] - p.position[2]; if (Math.hypot(dx, dz) < 0.2) break; p = stepMovement(p, { yaw: Math.atan2(-dx, -dz), pitch: 0, moveX: 0, moveY: 1, seq: t, buttons: 0, weaponSlot: 0 } as never, world); }
  return p.position;
};

test('what is drawn as a rail beside a flight becomes a body, once, and lies in the slope', () => {
  const { n, building } = flight(); assert.equal(n, 2);
  const rails = building.panels[1].furniture!; assert.equal(rails.length, 2);
  for (const r of rails) { assert.ok(r.rail && r.open); assert.ok(Math.abs(r.pitch! - PITCH) < 1e-3, `tilt ${r.pitch}`); assert.ok(Math.abs((r.half[1] * 2) / C - 1.03) < 0.03, `height ${(r.half[1] * 2) / C}`); assert.ok(r.half[0] <= 0.04); }
});

test('nobody leaves a flight through its rail, and everybody walks it from end to end', () => {
  const { building, at } = flight(), world = new World([building]), end = LONG * C - 0.2;
  for (const z of [-1.2, 0, 1.2]) for (const side of [-1, 1]) {
    const p = walk(world, at(0, z), at(side * 4, z), 60), q = at(0, z), across = Math.hypot(p[0] - q[0], p[2] - q[2]);
    assert.ok(across < WIDE - 0.06 - 0.25, `stopped ${across.toFixed(2)} m from the middle`);
  }
  for (const k of [-1, 1]) { const to = at(0, k * end), p = walk(world, at(0, -k * end), to, 200); assert.ok(Math.hypot(p[0] - to[0], p[2] - to[2]) < 0.3 && Math.abs(p[1] - to[1]) < 0.35, `ends at ${p}`); }
});

test('a shot goes between the bars and hits the handrail', () => {
  const { building, at, yaw } = flight(), world = new World([building]), dir = [Math.cos(yaw), 0, -Math.sin(yaw)], from = at(-0.6, 0);
  const shot = (h: number) => world.ray(from[0], from[1] + h, from[2], dir[0], dir[1], dir[2], 3);
  assert.equal(shot(0.5), -1); assert.equal(shot(0.8), -1);
  const hit = shot(1); assert.ok(hit >= 0 && world.boxes[hit].rail); assert.ok(world.blocked(...at(WIDE - 0.06, 0), 0.1, 1.7));
});

test('a rail goes with its flight, and ways do not mind it', () => {
  const { building, at } = flight(), world = new World([building]), spot = at(WIDE - 0.3, 0);
  assert.ok(world.blocked(...spot, 0.33, 1.7));
  const k = world.columns!.get(world, Math.round(spot[0] * 2) / 2, Math.round(spot[2] * 2) / 2); assert.ok(world.columns!.match(k, spot[1], 0.6) >= 0);
  world.hp[1] = 0; world.revision++; assert.ok(!world.blocked(...spot, 0.33, 1.7));
});

test('a rail ends where its posts stand: one can walk close round its foot and its head, and shots pass there', () => {
  const { building, at, yaw } = flight(), world = new World([building]), end = LONG * C, x = WIDE - 0.06, along = [Math.sin(yaw), Math.cos(yaw)];
  for (const k of [-1, 1]) {
    const free = at(x, k * (end + 0.45)), near = at(x, k * (end - 0.1)); // foot and head
    assert.ok(!world.blocked(free[0], k > 0 ? 0.01 : free[1], free[2], 0.33, 1.7), `free at end ${k}`); assert.ok(world.blocked(near[0], near[1], near[2], 0.33, 1.7), `held at end ${k}`);
  }
  // Along the wall line past the foot, at the height of the handrail there.
  const p = at(x - 0.6, end + 0.1); assert.equal(world.ray(p[0], 1, p[2], along[1], 0, -along[0], 1.2), -1);
  const q = at(x - 0.6, end - 0.3); assert.ok(world.ray(q[0], q[1] + 1, q[2], along[1], 0, -along[0], 1.2) >= 0);
});

test('a shoulder cannot pass through the side of the return flight, but the landing stays open', () => {
  for (const yaw of [0, 0.6, -2.34]) {
    const { building, at } = flight(yaw);
    delete building.panels[1].furniture; // test the slab independently of the handrail
    const world = new World([building]);
    const blocked = (x: number, z: number) => {
      const [a, , b] = at(x, z);
      return world.blocked(a, 0, b, 0.4, 1.75);
    };
    for (const sign of [-1, 1]) {
      assert.ok(blocked(sign * (WIDE + 0.2), 0));
      assert.ok(!blocked(sign * (WIDE + 0.43), 0));
      assert.ok(!blocked(sign * (WIDE + 0.2), -LONG * C - 0.18));
      assert.ok(!blocked(sign * (WIDE + 0.2), -1.8)); // clear headroom
    }
  }
});
