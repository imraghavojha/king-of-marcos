// Nobody of the stage appears or vanishes where somebody looks, and nobody of it stands in a car.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Arrivals } from '../../src/client/stage/arrivals.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { handling } from '../../src/shared/vehicle.ts';
import type { World } from '../../src/sim/world.ts';

const open = { blocked: () => false, groundHeight: () => 0 } as unknown as World;
const someone = (at: Vec3, more: Partial<Note> = {}): Note => ({ key: 'lamp', model: 'actor', role: 'owner', position: [...at], yaw: 0, pose: 'wait', ground: true, ...more }) as Note;
const car = (at: Vec3, speed = 0) => ({ id: 1, kind: 'pickup', position: at, rotation: [0, 0, 0, 1], velocity: [0, 0, -speed], occupants: [] });
const frame = (t: number, notes: Note[], vehicles: object[] = []) => ({ t, notes, s: { soldiers: { count: 0 }, vehicles, people: [] } }) as unknown as Frame;
const inside = (n: Note, c: ReturnType<typeof car>) => Math.min(handling.pickup.width - Math.abs(n.position[0] - c.position[0]), handling.pickup.length - Math.abs(n.position[2] - c.position[2]));

for (const side of [0.3, -0.7, 0]) test(`whoever stands ${side} m beside the middle of a car's way steps out of it, and goes back when it has gone`, () => {
  const a = new Arrivals(), c = car([0, 0, 40], 8);
  let was: Vec3 | null = null, most = 0, deep = -9, walks = 0;
  for (let i = 0; i < 480; i++) {
    c.position = [0, 0, 40 - (8 * i) / 30];
    const f = frame(i / 30, [someone([side, 0, 0]), someone([side + 0.2, 1, 0], { key: 'lamp/light', model: 'light', role: undefined } as never)], [c]);
    a.apply(f, () => true, [[10, 2, 10]], open);
    const n = f.notes.find((q) => q.key === 'lamp')!, l = f.notes.find((q) => q.key === 'lamp/light')!;
    deep = Math.max(deep, inside(n, c)); if (n.pose === 'walk') walks++;
    if (was) most = Math.max(most, Math.hypot(n.position[0] - was[0], n.position[2] - was[2]));
    assert.ok(Math.abs(l.position[0] - n.position[0] - 0.2) < 1e-6, 'the lamp in his hand stays behind');
    was = [...n.position];
  }
  assert.ok(deep < -0.2, `${deep.toFixed(2)} m in the car`); assert.ok(most < 0.1, `${most.toFixed(2)} m in one step`); assert.ok(walks > 10);
  assert.ok(Math.abs(was![0] - side) < 0.02, `he stays at ${was![0].toFixed(2)}`);
});
test('beside a wall he goes to the other side', () => {
  const a = new Arrivals(), wall = { blocked: (x: number) => x > 0.8, groundHeight: () => 0 } as unknown as World;
  let last = 0;
  for (let i = 0; i < 90; i++) { const f = frame(i / 30, [someone([0.4, 0, 0])], [car([0, 0, 0])]); a.apply(f, () => true, [[10, 2, 10]], wall); last = f.notes[0].position[0]; }
  assert.ok(last < -handling.pickup.width - 0.2, `he stands at ${last.toFixed(2)}`);
});
test('whoever sits in a car or goes along with it stays in it', () => {
  const a = new Arrivals();
  for (let i = 0; i < 60; i++) { const f = frame(i / 30, [someone([0.4, 0.2, 0], { pose: 'sit' }), someone([-0.4, 0.2, 0], { key: 'b', carrier: 1 } as never)], [car([0, 0, 0])]); a.apply(f, () => true, [[10, 2, 10]], open); assert.deepEqual(f.notes.map((n) => n.position[0]), [0.4, -0.4]); }
});
test('whoever begins where somebody looks is not there until nobody does', () => {
  const a = new Arrivals(); let looks = true; const seen: number[] = [];
  for (let i = 0; i < 90; i++) { if (i === 60) looks = false; const f = frame(i / 30, i < 10 ? [] : [someone([0, 0, 0], { pose: 'cower' })]); a.apply(f, () => looks, [[10, 2, 10]], open); if (f.notes.length) seen.push(i); }
  assert.ok(seen.length && seen[0] >= 60, `he appears at ${seen[0]}`);
});
test('whoever is put aside into a wall goes back to his place and out again step by step', () => {
  // He walks past a pillar that stands beside his way; the script has him 1.5 m beside it for the whole way.
  const a = new Arrivals(), pillar = { blocked: (x: number, _y: number, z: number) => x > 0.3 && Math.abs(z) < 0.4, groundHeight: () => 0 } as unknown as World;
  let was: Vec3 | null = null, most = 0, least = 9;
  for (let i = 0; i <= 120; i++) {
    const z = -4 + (i / 30) * 2, f = frame(i / 30, [someone([1.5, 0, z], { key: 'person:mate' })]);
    (f.s as unknown as { people: object[] }).people = [{ id: 'mate', position: [0, 0, z] }];
    a.apply(f, () => true, [[10, 2, 10]], pillar);
    const at = f.notes[0].position;
    if (was) most = Math.max(most, Math.hypot(at[0] - was[0], at[2] - was[2]));
    least = Math.min(least, at[0]); was = [...at];
  }
  assert.ok(least < 0.35, `he goes ${least.toFixed(2)} m beside his place through the pillar`);
  assert.ok(most < 0.2, `${most.toFixed(2)} m in one step`);
  assert.ok(Math.abs(was![0] - 1.5) < 0.01, `he stays at ${was![0].toFixed(2)}`);
});
test('behind a thin wall there is no place for him, and he does not stay in it either', () => {
  // He comes along beside a wall that begins next to him; the script wants him on its other side.
  const a = new Arrivals(), wall = { blocked: (x: number, _y: number, z: number) => x > 0.5 && x < 0.9 && z > 0, groundHeight: () => 0 } as unknown as World;
  let inIt = 0, longest = 0, most = 0, was: Vec3 | null = null;
  for (let i = 0; i <= 150; i++) {
    const z = -3 + (i / 30) * 2, f = frame(i / 30, [someone([1.1, 0, z], { key: 'person:mate' })]);
    (f.s as unknown as { people: object[] }).people = [{ id: 'mate', position: [0, 0, z] }];
    a.apply(f, () => true, [[10, 2, 10]], wall);
    const at = f.notes[0].position;
    inIt = at[0] > 0.5 && at[0] < 0.9 && z > 0 ? inIt + 1 : 0;
    longest = Math.max(longest, inIt);
    if (was) most = Math.max(most, Math.hypot(at[0] - was[0], at[2] - was[2]));
    was = [...at];
  }
  assert.ok(was![0] < 0.5, `he stands ${was![0].toFixed(2)} m beside his place, behind the wall`);
  assert.ok(longest < 6, `${longest} steps in the wall`);
  assert.ok(most < 0.25, `${most.toFixed(2)} m in one step`);
});

test('on the heap a friend who has not come over the edge cannot appear after six seconds in sight', () => {
  const a = new Arrivals();
  for (let i = 0; i < 300; i++) {
    const f = frame(i / 30, i < 5 ? [] : [someone([-314, -5.92, 36.8], { key: 'friend/cook', pose: i % 60 < 45 ? 'hide' : 'tend' })]);
    f.m = { id: '16-first-day' } as Frame['m'];
    f.id = 'breach';
    a.apply(f, () => i < 270 || i >= 275, [[-312, -4, 39]], open);
    assert.equal(f.notes.length, i < 270 ? 0 : 1, 'cook at tick ' + i);
  }
});
