import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SnapshotEncoder, SnapshotDecoder, WorldFrame } from '../../src/shared/codec.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { breakEnergy, STEM, Trees } from '../../src/shared/trunks.ts';
import { handling, stepVehicle } from '../../src/shared/vehicle.ts';
import { Button as B, type InputFrame } from '../../src/shared/types.ts';
import { explode, launch, shoot } from '../../src/sim/combat.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import { arena, building, config, wall } from './arenas.ts';

// A trunk is solid for everybody and everything, exactly as round as it is drawn, and no tree is ever gone in one place and solid in another.

type Row = [x: number, z: number, r: number, y?: number];
/** A trunk file as the city has it. */
function file(rows: Row[], high = 12) {
  const b = new ArrayBuffer(16 + rows.length * 24);
  new Uint32Array(b, 0, 4).set([0x54474556, rows.length, 6, 0]);
  rows.forEach(([x, z, r, y = 0], i) => new Float32Array(b, 16 + i * 24, 6).set([x, y, z, r, high, 1]));
  return b;
}
/** A row across the way of everybody who goes north or south along x = 0, a trunk every 1.6 m, one of them right in the middle. */
const ROW: Row[] = Array.from({ length: 13 }, (_, k): Row => [(k - 6) * 1.6, 0, 0.3]);
/** A small wood. */
const WOOD: Row[] = Array.from({ length: 60 }, (_, k): Row => [((k * 7) % 12) * 2.6 - 14.3 + ((k * 13) % 5) * 0.2, Math.floor(k / 12) * 3.1 - 6 + ((k * 11) % 7) * 0.2, 0.12 + ((k * 5) % 7) * 0.06]);
const far = wall([90, 1.5, 90]);
function game(rows: Row[], m: Partial<Mission> = {}, n = 1, capacity = 128) {
  const g = new Game(config(4, n), { mission: arena(m), trunks: file(rows), buildings: [building(far)], capacity });
  return g;
}
const press = (buttons = 0, moveY = 1, yaw = 0): InputFrame => ({ moveY, moveX: 0, yaw, pitch: 0, buttons, weaponSlot: 0, seq: 1 });
/** How deep the middle of a body is under the bark, at most. */
const deep = (rows: Row[], x: number, z: number, body = 0) => Math.max(...rows.map(([X, Z, r]) => r + body - Math.hypot(x - X, z - Z)));

test('round and as thick as it is drawn: no box, no margin', () => {
  const t = new Trees({ count: 1, data: new Float32Array([5, 0, 5, 0.4, 10, 1]) });
  for (let k = 0; k < 64; k++) {
    const s = Math.sin(k / 10), c = Math.cos(k / 10);
    assert.equal(t.hit(5 + s * 0.69, 0, 5 + c * 0.69, 0.3, 1.7), 0);
    assert.equal(t.hit(5 + s * 0.71, 0, 5 + c * 0.71, 0.3, 1.7), -1);
    assert.equal(t.ray(5 + s * 9, 1, 5 + c * 9, -s, 0, -c, 50), 0);
    assert.ok(Math.abs(t.distance - 8.6) < 1e-4 && Math.abs(t.nx - s) < 1e-4 && Math.abs(t.nz - c) < 1e-4);
    // Past the bark by a finger.
    assert.equal(t.ray(5 + s * 9 + c * 0.41, 1, 5 + c * 9 - s * 0.41, -s, 0, -c, 50), -1);
  }
  assert.equal(t.hit(5, 6.5, 5, 0.3, 1.7), -1, 'above the post are branches');
  assert.equal(t.hit(5, -3, 5, 0.3, 1.7), -1, 'far below its foot is a tunnel');
});
test('the grid finds what a search through all of them finds', () => {
  const rows = Array.from({ length: 900 }, (_, k): Row => [((k * 7919) % 1000) / 8 - 60, ((k * 104729) % 1000) / 8 - 60, 0.05 + ((k * 31) % 100) / 100]),
    t = new Game(config(), { mission: arena(), trunks: file(rows, 30) }).world.trees!;
  let hits = 0, rays = 0;
  for (let k = 0; k < 3000; k++) {
    const x = ((k * 3571) % 1300) / 10 - 65, z = ((k * 6301) % 1300) / 10 - 65, a = k, dx = Math.sin(a), dz = Math.cos(a);
    const inside = rows.some(([X, Z, r]) => Math.hypot(x - X, z - Z) < Math.fround(r) + 0.3);
    assert.equal(t.hit(x, 0, z, 0.3, 1.7) >= 0, inside, `${x} ${z}`);
    if (inside) hits++;
    let near = 40;
    for (const [X, Z, r] of rows) { const u = (X - x) * dx + (Z - z) * dz, off = (X - x) ** 2 + (Z - z) ** 2 - u * u; if (off < r * r) { const at = u - Math.sqrt(r * r - off); if (at >= 0 && at < near) near = at; } }
    const hit = t.ray(x, 1, z, dx, 0, dz, 40);
    assert.ok(Math.abs((hit < 0 ? 40 : t.distance) - near) < 1e-3, `${x} ${z}: ${t.distance}, ${near}`);
    if (hit >= 0) rays++;
  }
  assert.ok(hits > 300 && rays > 300, `${hits} ${rays}`);
});

for (const [name, buttons] of [['walks', 0], ['sprints', B.sprint]] as const)
  test(`a player who ${name} at a row of trunks is never in one, and comes through beside it`, () => {
    for (const x of [0.12, 0.3, 0.55, 0.8, -0.4]) {
      const g = game(ROW, { start: [x, 0, 6] }), p = g.s.players[0];
      let most = -1;
      for (let t = 0; t < 150; t++) { g.input(0, { ...press(buttons), seq: t + 1 }); g.tick(); most = Math.max(most, deep(ROW, p.position[0], p.position[2])); }
      assert.ok(most < -0.25, `from ${x} he stood ${most.toFixed(2)} m under the bark`);
      assert.ok(p.position[2] < -3, `from ${x} he stuck at ${p.position}`);
    }
  });
test('prediction and rules agree on every step along the bark', () => {
  const g = game(WOOD, { start: [0.4, 0, 12] }), mirror = new World([building(far)]);
  mirror.installTrees(file(WOOD));
  let touched = 0, most = -1;
  for (let t = 0; t < 200; t++) {
    const f = { ...press(B.sprint, 1, Math.sin(t / 25) * 0.7), seq: t + 1 }, expected = stepMovement(structuredClone(g.s.players[0]), f, mirror);
    g.input(0, f);
    g.tick();
    assert.deepEqual(g.s.players[0].position, expected.position, `tick ${t}`);
    const under = deep(WOOD, g.s.players[0].position[0], g.s.players[0].position[2]);
    // Whoever sprints has shoulders of 40 cm now and no longer a body of 31 (movement.ts): so far from the middle of him is the bark he touches.
    // The engine leaves a centimetre between him and it.
    if (under > -0.422) touched++;
    most = Math.max(most, under);
  }
  assert.ok(touched > 5, 'he never touched one');
  assert.ok(most < -0.25, `he stood ${most} m under the bark`);
});

test('a crowd that flees through a wood parts round the trunks: nobody in one, nobody left behind', () => {
  const g = game(WOOD, { start: [0, 0, 80], setup: [{ spawn: { unit: 'levy', count: 60, at: [0, 0, -22], fixed: true, pose: 'guard', group: 'herd' } }] });
  g.s.army.calm.fill(1);
  g.tick();
  g.runtime.act({ herd: 'herd', way: [[0, 0, 0], [0, 0, 24], [0, 0, 44]] });
  const v = g.s.army.view, was = new Map<number, number>();
  let inside = 0, steps = 0, sharp = 0;
  for (let t = 0; t < 600; t++) {
    g.tick();
    for (let i = 0; i < v.count; i++) {
      if (!(g.s.army.hp[i] > 0) || Math.abs(v.z[i]) > 11) continue;
      steps++;
      if (deep(WOOD, v.x[i], v.z[i]) > 0) inside++;
      const turn = Math.abs(Math.atan2(Math.sin(v.yaw[i] - (was.get(v.id[i]) ?? v.yaw[i])), Math.cos(v.yaw[i] - (was.get(v.id[i]) ?? v.yaw[i]))));
      if (turn > 0.6) sharp++;
      was.set(v.id[i], v.yaw[i]);
    }
  }
  assert.ok(steps > 3000, String(steps));
  assert.equal(inside, 0, `${inside} of ${steps}`);
  assert.ok(sharp / steps < 0.005, `${sharp} jerks in ${steps}`);
  const left = Array.from({ length: v.count }, (_, i) => i).filter((i) => g.s.army.hp[i] > 0 && v.z[i] < 14);
  assert.deepEqual(left.map((i) => [v.x[i].toFixed(1), v.z[i].toFixed(1)]), [], 'stuck');
});
test('who runs at a thick trunk goes round it in a curve that begins before it, and loses no pace', () => {
  const big: Row[] = [[0, 0, 0.6]];
  const g = game(big, { start: [0, 0, 80], setup: [{ spawn: { unit: 'levy', count: 1, at: [0.05, 0, -14], fixed: true, pose: 'guard', group: 'herd' } }] });
  g.s.army.calm.fill(1);
  g.tick();
  g.runtime.act({ herd: 'herd', way: [[0, 0, 0], [0, 0, 24], [0, 0, 44]] });
  const v = g.s.army.view, i = 0;
  let x = v.x[i], z = v.z[i], aside = -1, slowest = Infinity, free = 0;
  for (let t = 0; t < 400 && v.z[i] < 6; t++) {
    g.tick();
    const pace = Math.hypot(v.x[i] - x, v.z[i] - z) * 30;
    x = v.x[i]; z = v.z[i];
    if (z > -5 && z < -4) free = Math.max(free, pace);
    if (z > -3 && z < 3) slowest = Math.min(slowest, pace);
    // One metre before the bark.
    if (aside < 0 && z > -1.6) aside = Math.abs(x);
  }
  assert.ok(v.z[i] >= 6, `he got to ${v.z[i].toFixed(1)}`);
  assert.ok(aside > 0.45, `a metre before the bark he was ${aside.toFixed(2)} m beside the middle of it`);
  assert.ok(slowest > free * 0.75, `${slowest.toFixed(1)} m/s at the trunk, ${free.toFixed(1)} before it`);
});
test('soldiers and riders come to a player through the row, as many as without it, and stand in no trunk', () => {
  for (const [unit, apart] of [['manAtArms', 1.6], ['cavalry', 2.2]] as const) {
    const row = Array.from({ length: 13 }, (_, k): Row => [(k - 6) * apart, 0, 0.3]);
    // They come abreast now, 80 cm apart, with him in the middle: straight before him all five men would go between two trunks by themselves.
    const aim = unit === 'manAtArms' ? 0.4 : 0;
    const come = (rows: Row[]) => {
      const g = game(rows, { start: [aim, 0, 16] }), v = g.s.army.view, p = g.s.players[0], through = new Set<number>();
      g.tick();
      for (const k of [-2, -1, 0, 1, 2]) g.runtime.act({ spawn: { unit, at: [k * apart + 0.02, 0, -16], fixed: true, group: 'a' } });
      let inside = 0;
      for (let t = 0; t < 600; t++) {
        p.position = [aim, 0, 16]; p.velocity = [0, 0, 0]; p.health = 100;
        g.tick();
        for (let i = 0; i < v.count; i++) { if (deep(row, v.x[i], v.z[i], unit === 'cavalry' ? 0.2 : 0) > 0) inside++; if (v.z[i] > 4) through.add(v.id[i]); }
      }
      return { inside, through: through.size };
    };
    const free = come([[90, 90, 0.3]]), trees = come(row);
    assert.ok(free.inside > 0, 'nobody would have met a trunk');
    assert.equal(trees.inside, 0, unit);
    assert.ok(trees.through >= free.through, `${unit}: ${trees.through} came through, ${free.through} without trees`);
  }
});

test('a grown tree stops a car that somebody drives into it, and stands; without it he drives on', () => {
  const drive = (rows: Row[]) => {
    const g = game(rows, { start: [0, 0, 16], setup: [{ vehicle: 'pickup', at: [0, 0, 14], tag: 'car' }] }), p = g.s.players[0];
    g.tick();
    const v = g.s.vehicles[0];
    v.occupants = [p.id];
    p.vehicle = v.id;
    let nose = Infinity;
    for (let t = 0; t < 150; t++) { g.input(0, { ...press(), seq: t + 2 }); g.tick(); nose = Math.min(nose, v.position[2]); }
    return { nose, felled: g.s.felled };
  };
  const free = drive([[90, 90, 0.4]]), tree = drive([[0, 0, 0.4]]);
  assert.ok(free.nose < -5, `without a tree he came to ${free.nose}`);
  assert.ok(tree.nose > 1.5, `the middle of the car came to ${tree.nose}`);
  assert.deepEqual(tree.felled, []);
});
test('a car that is pushed against a thin post does not creep into it, and comes away from it again', () => {
  const worst: string[] = [], stuck: string[] = [];
  for (const kind of ['pickup', 'sedan', 'suburban'] as const) for (const along of [-1.6, -0.8, 0, 0.7, 1.4]) for (const speed of [-1.5, 0, 1.5]) {
    const h = handling[kind], w = new World([building(far)]), row: Row[] = [[h.width + 0.07, -along, 0.09]];
    w.installTrees(file(row));
    const g = game([[90, 90, 0.3]], { setup: [{ vehicle: kind, at: [0, 0, 0] }] }),
      W = Object.assign(w, { groundHeight: () => 0, ground: { surfaceAt: () => 'asphalt' as const, waterLevel: () => -Infinity } }) as unknown as Parameters<typeof stepVehicle>[2];
    g.tick();
    let v = { ...g.s.vehicles[0], occupants: [] } as ReturnType<typeof stepVehicle>, most = 0;
    const step = (slip: number) => {
      v = stepVehicle({ ...v, slip, driveSpeed: speed }, null, W);
      const s = Math.sin(v.yaw), c = Math.cos(v.yaw), u = row[0][0] - v.position[0], q = row[0][1] - v.position[2], across = Math.abs(u * c - q * s) - h.width, ahead = Math.abs(u * s + q * c) - h.length;
      return row[0][2] - (Math.hypot(Math.max(0, across), Math.max(0, ahead)) || Math.max(across, ahead));
    };
    for (let t = 0; t < 90; t++) most = Math.max(most, step(1.2));
    // The points along its edge are 0.4 m apart, so a thin one gets in by 0.16 m at most. It must not get any farther.
    if (most > 0.18) worst.push(`${kind}, post at ${along}, ${speed} m/s: ${most.toFixed(2)} m`);
    let last = 1;
    for (let t = 0; t < 60; t++) last = step(-1.2);
    if (last > -0.5) stuck.push(`${kind}, post at ${along}, ${speed} m/s: ${last.toFixed(2)} m`);
  }
  assert.deepEqual(worst, []);
  assert.deepEqual(stuck, []);
});
test('a boat glances off a drowned tree and goes on, and its hull is never in the bark', () => {
  for (const x of [0.02, 0.5, 1.2, -0.9]) {
    const row: Row[] = [[x, -20, 0.3], [x + 8, -20, 0.3], [x - 8, -20, 0.3]], w = new World([building(far)]);
    w.installTrees(file(row));
    const g = game([[90, 90, 0.3]], { setup: [{ vehicle: 'glassBoat', at: [0, 0, 0] }] }),
      // Its outline from above: it runs to a point before the deck.
      plan = [[0, -4.7], [1.5, -3.1], [1.5, 4.7], [-1.5, 4.7], [-1.5, -3.1]],
      W = Object.assign(w, { groundHeight: () => -3, waterHeight: () => 0, ground: { surfaceAt: () => 'water' as const, waterLevel: () => 0 } }) as unknown as Parameters<typeof stepVehicle>[2];
    g.tick();
    let v = { ...g.s.vehicles[0], occupants: [0] } as ReturnType<typeof stepVehicle>, most = -9;
    for (let t = 0; t < 600; t++) {
      v = stepVehicle(v, press(), W);
      const s = Math.sin(v.yaw), c = Math.cos(v.yaw);
      for (const [X, Z, r] of row) {
        const a = X - v.position[0], b = Z - v.position[2], u = a * c - b * s, w = a * s + b * c;
        // Metres from the middle of the trunk to the side of the hull that is farthest from it, all sides being convex.
        most = Math.max(most, r - Math.max(...plan.map(([x1, z1], i) => { const [x2, z2] = plan[(i + 1) % plan.length]; return ((u - x1) * (z2 - z1) - (w - z1) * (x2 - x1)) / Math.hypot(x2 - x1, z2 - z1); })));
      }
    }
    assert.ok(most > -0.1, `at ${x} it never came near one`);
    assert.ok(most < 0.12, `at ${x} the hull was ${most.toFixed(2)} m in the bark`);
    assert.ok(v.position[2] < -26, `at ${x} it stuck at ${v.position}`);
  }
});
test('touching() answers by number, only what stands, and not what is under the bridge', () => {
  const t = new Trees({ count: 4, data: new Float32Array([[0.5, 0, 1, 0.3, 9, 1], [0, -8, 0, 0.3, 9, 1], [-0.5, 0, 0, 0.1, 9, 1], [4, 0, 0, 0.3, 9, 1]].flat()) }),
    ask = () => { const out: number[][] = []; t.touching(0, 0, 0, 0, -1, 2.4, 0.95, (id, r, e) => out.push([id, +r.toFixed(2), e])); return out; };
  const energy = breakEnergy(Math.fround(0.1), 1);
  assert.deepEqual(ask(), [[0, 0.3, Infinity], [2, 0.1, energy]]);
  t.onFell = () => t.sync(t.felled.slice());
  t.fell(2, 0, -1);
  assert.deepEqual(ask(), [[0, 0.3, Infinity]]);
  assert.equal(t.hit(-0.5, 0, 0, 0.3, 1.7), -1, 'gone for people in the same moment');
});

test('a trunk is cover: bullets, bolts and blasts stop at the bark, half a metre beside it they do not', () => {
  const at = (x: number) => { const g = game([[0, 0, 0.4]], { start: [x, 0, -3] }); g.tick(); return g; };
  const w = at(0).world;
  assert.ok(w.stops(0, 1.2, 5, 0, 1.2, -5));
  assert.ok(!w.stops(0.5, 1.2, 5, 0.5, 1.2, -5));
  assert.ok(!w.covered(0, 1.2, 5, 0, 1.2, -5), 'nobody is hidden from eyes by it');
  for (const [x, safe] of [[0, true], [1.2, false]] as const) {
    const shot = at(x);
    shot.runtime.act({ spawn: { at: [x, 0, -2], unit: 'levy', fixed: true } });
    const hp = shot.s.army.hp[0];
    shoot(shot, 'battleRifle', [x, 1.2, 6], [0, 0, -1]);
    assert.equal(shot.s.army.hp[0] === hp, safe, `bullet at ${x}`);
    const bolt = at(x);
    launch(bolt, 'bolt', [x, 1.15, 2], [0, 0, -60], true, 34, 0);
    for (let t = 0; t < 6; t++) bolt.tick();
    assert.equal(bolt.s.players[0].health === 100, safe, `bolt at ${x}`);
  }
});
test('a blast breaks a thin stem for rules, snapshot, mirror and a restored game alike; a grown tree stands', () => {
  const rows: Row[] = [[2, 0, 0.09], [-2, 0, 0.4]], g = game(rows, { start: [0, 0, 20] });
  g.tick();
  const before = g.save();
  assert.ok(STEM > 0.09 && g.world.blocked(2, 0, 0, 0.3, 1.7));
  explode(g, [0.8, 0.5, 0], 6, 'grenade', 100);
  g.tick();
  assert.equal(g.s.felled.length, 2);
  assert.equal(g.s.felled[0], 0);
  assert.ok(!g.world.blocked(2, 0, 0, 0.3, 1.7) && g.world.blocked(-2, 0, 0, 0.3, 1.7));
  const after = g.save();
  const { snapshot } = g.tick(), packet = new WorldFrame(), mirror = new World([building(far)]);
  assert.deepEqual(snapshot.felled, g.s.felled);
  packet.update(snapshot);
  const got = new SnapshotDecoder(4).decode(new SnapshotEncoder(4).encode(packet, { tolerance: new Float32Array(0), budget: 8192, events: [], ref: [0, 0, 0], stamp: 1, echo: { stamp: 1, held: 0 } }))!;
  mirror.installTrees(file(rows));
  mirror.syncTrees([...(got.world.felled ?? [])]);
  assert.ok(!mirror.blocked(2, 0, 0, 0.3, 1.7) && mirror.blocked(-2, 0, 0, 0.3, 1.7), 'over the wire');
  g.restore(before);
  assert.ok(g.world.blocked(2, 0, 0, 0.3, 1.7), 'it stands again after a restart');
  g.restore(after);
  assert.ok(!g.world.blocked(2, 0, 0, 0.3, 1.7));
});
test('a mission that took a tree away has no ghost of it', () => {
  const g = game([[2, 0, 0.3], [6, 0, 0.3]], { felled: [[2.2, 0.1]] });
  assert.ok(!g.world.blocked(2, 0, 0, 0.3, 1.7) && g.world.blocked(6, 0, 0, 0.3, 1.7));
});
test('a trunk on the short list has no body for anybody, its neighbour has one', () => {
  const g = game([[0, 0, 0.3], [4, 0, 0.3]]), t = g.world.trees!;
  assert.ok(g.world.blocked(0, 0, 0, 0.3, 1.7));
  t.ghosts.add(0);
  assert.ok(!g.world.blocked(0, 0, 0, 0.3, 1.7) && g.world.blocked(4, 0, 0, 0.3, 1.7));
});
