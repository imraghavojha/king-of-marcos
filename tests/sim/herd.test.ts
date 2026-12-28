import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wound } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';
import { later } from './clock.ts';

const solid = { health: 1e6 };
function run(count: number, action: object, walls: ReturnType<typeof wall>[] = [], at: Vec3 = [0, 0, -30]) {
  const g = new Game(config(4), {
    capacity: 3000,
    mission: arena({ setup: [{ spawn: { unit: 'levy', count, at, fixed: true, pose: 'guard', group: 'herd' } }] }),
    buildings: walls.length ? [building(...walls)] : [],
  });
  // They have other things on their minds than him.
  g.s.army.calm.fill(1);
  g.tick();
  g.runtime.act({ herd: 'herd', ...action } as never);
  return g;
}
const tick = (g: Game, n: number, each?: () => void) => {
  while (n--) {
    for (const p of g.s.players) if (p.health > 0) p.health = 100;
    g.tick();
    each?.();
  }
};

test('a fleeing crowd carries a player along, even one who runs against it', () => {
  for (const against of [false, true]) {
    const g = run(160, { way: [[0, 0, -10], [0, 0, 60]], width: 5 }),
      p = g.s.players[0],
      f = g.s.kit[0].frame;
    // -z is where they come from.
    if (against) Object.assign(f, { moveY: 1, buttons: B.sprint });
    let most = 0,
      lowest = 0,
      exact = true;
    tick(g, 1);
    for (let t = 0; t < later(300); t++) {
      p.health = 100;
      const next = stepMovement(p, f, g.world);
      g.tick();
      if (Math.hypot(next.position[0] - p.position[0], next.position[2] - p.position[2]) > 1e-9) exact = false;
      lowest = Math.min(lowest, p.position[2]);
      most = Math.max(most, p.position[2] - lowest);
    }
    assert.ok(most > (against ? 5 : 15), `${against}: ${most} m`);
    assert.ok(exact, 'the client can work it out by itself');
  }
});
test('it flows round a corner and through a gate, and nobody ends in a wall', () => {
  const g = run(120, { way: [[0, 0, -12], [0, 0, 0], [22, 0, 4]], width: 4 }, [wall([-6, 1.5, -10], [3.5, 1.5, 0.2], solid), wall([6, 1.5, -10], [3.5, 1.5, 0.2], solid)]),
    v = g.s.army.view;
  g.s.players[0].position = [-40, 0, 40];
  let through = 0;
  tick(g, 620);
  for (let i = 0; i < v.count; i++) {
    assert.ok(!g.world.blocked(v.x[i], v.y[i], v.z[i], 0.2, 1.6));
    if (!(g.s.army.hp[i] > 0) || v.x[i] > 14) through++;
  }
  assert.ok(through > 100, `${through} of 120`);
});
test('in the press of a breach a player gets on slowly, and is never shut in', () => {
  const g = run(700, { way: [[0, 0, 40]], press: true, width: 12 }, [wall([-9, 1.5, -6], [6, 1.5, 0.3], solid), wall([9, 1.5, -6], [6, 1.5, 0.3], solid)], [0, 0, -34]),
    p = g.s.players[0],
    f = g.s.kit[0].frame;
  p.position = [0, 0, -4];
  Object.assign(f, { moveY: 1, buttons: B.sprint });
  let pressed = 0;
  // They need a while to fill the gate. Until then he waits in it.
  tick(g, 700, () => (p.position = [0, 0, -5]));
  tick(g, 240, () => {
    if (p.crush) pressed++;
  });
  assert.ok(pressed > 150, `${pressed} ticks pressed`);
  // Running freely would be sixty metres.
  assert.ok(p.position[2] > -20 && p.position[2] < -7, `${p.position[2]} after eight seconds of running against them`);
});
test('three thousand in a press cost little, and stay apart', () => {
  const g = run(2900, { way: [[0, 0, 80]], press: true, width: 40 }, [], [0, 0, -20]),
    v = g.s.army.view,
    ms: number[] = [];
  tick(g, 60);
  for (let t = 0; t < 240; t++) {
    const from = performance.now();
    g.tick();
    ms.push(performance.now() - from);
  }
  ms.sort((a, b) => a - b);
  let stacked = 0;
  for (let i = 0; i < 600; i++) for (let j = 0; j < i; j++) if (Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.25) stacked++;
  assert.ok(stacked < 12, `${stacked} pairs inside each other`);
  // Generous, because this machine is shared. The figure is in the README.
  assert.ok(ms[60] < 12, `${ms[60]} ms`);
  console.log(`# three thousand: a tick takes ${ms[24].toFixed(2)} ms`);
});
test('hurt, a man leaves the herd and fights, and an order ends it for all', () => {
  const g = run(30, { way: [[0, 0, 60]], press: true }),
    a = g.s.army;
  a.calm.fill(0);
  a.hp[3] -= 5;
  tick(g, 20);
  assert.equal(a.herd[3], 0);
  assert.equal(a.view.pose[3], 0);
  g.runtime.act({ herd: 'herd', way: null } as never);
  assert.ok(a.herd.every((n) => !n));
});
test('being swept along survives the network', () => {
  const g = run(4, { way: [[0, 0, 60]] });
  g.s.players[0].swept = [1.125, -3.5];
  g.s.players[0].crush = 0b1101;
  const wire = new WorldFrame();
  wire.update({ tick: g.s.time, players: g.s.players, soldiers: g.s.army.view, vehicles: [], objective: null } as never);
  const out = new SnapshotDecoder(1).decode(new SnapshotEncoder(1).encode(wire, { tolerance: new Float32Array(0), budget: 1e4, events: [], ref: [0, 0, 0], stamp: 0, echo: null }));
  assert.deepEqual((out as unknown as { players: typeof g.s.players }).players[0].swept, [1.125, -3.5]);
  assert.equal((out as unknown as { players: typeof g.s.players }).players[0].crush, 0b1101);
});
test('the mission can give a herd its own pace', () => {
  const g = run(60, { way: [[0, 0, -10]], press: true, pace: 1.1 });
  assert.equal(g.s.herds.length, 1);
  assert.equal(g.s.herds[0].pace, 1.1);
});
test('a pressing mass leaves a player room, slows him down, and closes behind him last', () => {
  const g = run(600, { way: [[0, 0, 40]], press: true, pace: 1.1, width: 12 }, [], [0, 0, -34]),
    p = g.s.players[0],
    b = g.s.army.view;
  g.tick();
  // How many stand within a metre and a half, and between the lens and him.
  const count = () => {
    let close = 0,
      lens = 0,
      edge = 0;
    for (let i = 0; i < b.count; i++) {
      if (!(g.s.army.hp[i] > 0)) continue;
      const x = b.x[i] - p.position[0],
        z = b.z[i] - p.position[2],
        d = Math.hypot(x, z);
      if (d < 1.5) close++;
      else if (d < 2.8) edge++;
      if (z > 0.3 && z < 3.2 && Math.abs(x) < 0.6) lens++;
    }
    return [close, lens, edge];
  };
  const sum = [0, 0, 0];
  let n = 0,
    still = 0,
    fastest = 0;
  for (let t = 0; t < 720; t++) {
    p.health = 100;
    // He waits until they are all round him, and then runs into them.
    const runs = t > 480,
      z = p.position[2];
    Object.assign(g.s.kit[0].frame, { moveY: runs ? 1 : 0, yaw: 0, buttons: runs ? B.sprint : 0 });
    if (t < 330) p.position = [0, 0, -4];
    g.tick();
    if (t > 330 && t <= 480) {
      count().forEach((c, j) => (sum[j] += c));
      n++;
    }
    if (t > 510 && z - p.position[2] < 0.005) still++;
    if (t > 510) fastest = Math.max(fastest, z - p.position[2]);
  }
  const [close, lens, edge] = sum.map((c) => c / n);
  assert.ok(edge > 8, `${edge} at the edge`);
  assert.ok(close < 3, `${close} within a metre and a half`);
  assert.ok(lens < 1.5, `${lens} between the lens and him`);
  assert.ok(still < 40, `stood still for ${still} ticks`);
  assert.ok(fastest < 0.26, `${fastest * 30} m/s through the middle of them`);
});

/** Pairs in each other, looked at every sixth of a second, and the seconds until nine of ten are past the end or have come to stand. */
function crowd(count: number, action: object, ticks: number, there: (x: number, z: number) => boolean, walls: ReturnType<typeof wall>[] = []) {
  const g = run(count, action, walls), v = g.s.army.view;
  g.s.players[0].position = [-60, 0, 60];
  // Where they are put they may stand close. It is their way that is looked at.
  let inside = 0, arrives = Infinity;
  tick(g, ticks, () => {
    if (g.s.time % 5 || g.s.time < 60) return;
    for (let i = 0; i < v.count; i++) for (let j = 0; j < i; j++) if (Math.abs(v.x[i] - v.x[j]) < 0.35 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.35) inside++;
    let n = 0;
    for (let i = 0; i < v.count; i++) if (there(v.x[i], v.z[i])) n++;
    if (n >= count * 0.9) arrives = Math.min(arrives, g.s.time / 30);
  });
  return { inside, arrives };
}
test('they run through a gate and press forward without going through each other, and get there', () => {
  const gate = [wall([-6, 1.5, -10], [3.5, 1.5, 0.2], solid), wall([6, 1.5, -10], [3.5, 1.5, 0.2], solid)];
  const flight = crowd(120, { way: [[0, 0, -12], [0, 0, 0], [0, 0, 40]], width: 4 }, 900, (_, z) => z > 0, gate),
    press = crowd(120, { press: true, pace: 0.9, width: 10, way: [[0, 0, 10]] }, 1800, (_, z) => z > -12);
  assert.ok(flight.arrives < 24, `through the gate after ${flight.arrives.toFixed(1)} s`);
  assert.ok(press.arrives < 45, `forward after ${press.arrives.toFixed(1)} s`);
  // Looks at pairs, 168 times. Two who cross in the middle of a step may touch for a moment. Before they had room of their own it was 5192.
  assert.ok(flight.inside < 260, `${flight.inside} in each other in flight`);
  assert.equal(press.inside, 0, `${press.inside} in each other in the press`);
});

test('a herd that runs does not go through a wall of ten centimetres', () => {
  // Across the whole way, without a door. At full speed they look a metre ahead, which is the other side of it.
  const g = run(24, { way: [[0, 0, -30], [0, 0, 30]], pace: 5.6, width: 6 }, [wall([0, 1.5, 0], [40, 1.5, 0.05], solid)]),
    v = g.s.army.view;
  let through = 0;
  tick(g, 420, () => { for (let i = 0; i < 24; i++) if (g.s.army.hp[i] > 0 && v.z[i] > 0.1) through++; });
  assert.equal(through, 0);
});
