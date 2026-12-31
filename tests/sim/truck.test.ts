import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button as B, type InputFrame, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import type { Action } from '../../src/sim/mission.ts';
import { arena, building, config, wall } from './arenas.ts';
import { wired } from './wire.ts';
import { gait } from './clock.ts';

const frame: InputFrame = { seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
/** The door of a pickup that stands at 0, 0 and points to -z. */
const DOOR: Vec3 = [-1.6, 0, -0.4];
let seq = 1;
function lot(setup: Action[] = [], level = {}) {
  const g = new Game(config(6), { ...level, mission: arena({ start: DOOR, weapons: ['pistol', 'propane'], setup: [{ vehicle: 'pickup', at: [0, 0, 0], tag: 'truck' }, ...setup] }) });
  g.s.players[0].holding = 'brick';
  return g;
}
function run(g: Game, ticks: number, f: Partial<InputFrame> = {}, log: SimEvent[] = []) {
  for (let t = 0; t < ticks; t++) {
    g.input(0, { ...frame, seq: ++seq, ...f });
    g.tick();
    log.push(...structuredClone(g.events));
  }
  return log;
}

/** One press, and then he goes to the door and gets in by himself: he sits when he is there, not in the step in which the key goes down. */
function getsIn(g: Game) {
  run(g, 1, { buttons: B.use });
  let t = 0;
  while (g.s.players[0].vehicle === null && t++ < 60) run(g, 1);
  assert.equal(g.s.players[0].vehicle, 0, `not in after ${t} ticks`);
}

test('hold use at the door with a brick: a second of noise, then straight on at 14 for eight seconds', () => {
  const g = lot(),
    v = g.s.vehicles[0];
  run(g, 1);
  assert.equal(g.s.players[0].use, 'jam');
  run(g, 20, { buttons: B.use });
  assert.equal(v.runaway, undefined);
  assert.equal(g.s.players[0].vehicle, null);
  const log = run(g, 5, { buttons: B.use });
  assert.ok(log.some((e) => e.type === 'jam' && e.ticks === 30));
  assert.equal(g.s.players[0].holding, undefined);
  run(g, 24);
  assert.ok(Math.abs(v.position[2]) < 0.1, 'time to get out of the way');
  let top = 0;
  for (let t = 0; t < 236; t++) {
    run(g, 1);
    top = Math.max(top, v.speed);
  }
  assert.ok(top > 13 && top < 14.5, String(top));
  assert.ok(Math.abs(v.position[0]) < 0.01);
  assert.ok(v.position[2] < -80);
  run(g, 20);
  assert.equal(v.runaway, undefined);
  const speed = v.speed;
  run(g, 60);
  assert.ok(v.speed < speed * 0.5);
});
test('without a brick, or anywhere else, use still means drive', () => {
  const g = lot();
  delete g.s.players[0].holding;
  run(g, 1);
  assert.equal(g.s.players[0].use, 'drive');
  const h = lot();
  h.s.players[0].position = [1.7, 0, 0];
  run(h, 1);
  assert.equal(h.s.players[0].use, 'drive');
  getsIn(h);
});
test('the car that a mission locks and gives back is for getting in, brick or no brick', () => {
  const g = lot([{ throttle: 'truck', enabled: false }, { throttle: 'truck', enabled: true }]);
  run(g, 1);
  assert.equal(g.s.players[0].use, 'drive');
  getsIn(g);
  assert.equal(g.s.vehicles[0].runaway, undefined);
});
test('whoever gets in pulls the brick out', () => {
  const g = lot(),
    v = g.s.vehicles[0];
  run(g, 25, { buttons: B.use });
  assert.ok(v.runaway);
  run(g, 2);
  getsIn(g);
  assert.equal(v.runaway, undefined);
  assert.equal(g.s.players[0].holding, 'brick');
});
test('a tank in the bed goes up with it at the wall', () => {
  for (const loaded of [true, false]) {
    const g = lot([], { buildings: [building(wall([0, 1.5, -30], [5, 1.5, 0.3], { health: 9999 }))] }),
      v = g.s.vehicles[0];
    if (loaded) {
      // Dropped over the tailgate.
      g.s.players[0].position = [0, 0, 2.9];
      run(g, 12, { weaponSlot: 1, buttons: B.crouch });
      run(g, 20, { weaponSlot: 1, buttons: B.crouch | B.fire });
      assert.equal(g.s.tanks[0].on, 0);
      g.s.players[0].position = [...DOOR];
    }
    const log = run(g, 25, { buttons: B.use });
    for (let t = 0; t < 45; t++) run(g, 1, {}, log);
    if (loaded) assert.ok(Math.abs(g.s.tanks[0].position[2] - v.position[2]) < 2.2 && v.position[2] < -0.5);
    run(g, 160, {}, log);
    const crash = log.find((e) => e.type === 'crash');
    assert.ok(crash?.type === 'crash' && crash.position[2] < -24 && crash.speed > 8);
    assert.equal(log.filter((e) => e.type === 'explosion' && e.kind === 'propane').length, loaded ? 1 : 0);
    assert.equal(g.s.tanks.length, 0);
    assert.equal(v.runaway, undefined);
  }
});
const men = (unit: 'levy' | 'spearman'): Action[] => [-1, 0, 1].map((x) => ({ spawn: { unit, at: [x * 0.8, 0, -45], yaw: Math.PI, count: 1, fixed: true } }));
test('men jump out of its way, but not before they see it, and a spear stops it', () => {
  const g = lot(men('levy')),
    a = g.s.army;
  g.s.players[0].position = [-1.6, 0, -0.4];
  run(g, 25, { buttons: B.use });
  let early = 99;
  // Three men are a squad and would go round him long before. Here they stand in its way until it is close.
  const x0 = [...a.view.x.slice(0, 3)],
    z0 = [...a.view.z.slice(0, 3)];
  for (let t = 0; t < 200; t++) {
    for (let i = 0; i < 3; i++) if (!a.dodged[i] && Math.abs(g.s.vehicles[0].position[2] - z0[i]) > 9) [a.view.x[i], a.view.z[i]] = [x0[i], z0[i]];
    run(g, 1);
    const v = g.s.vehicles[0];
    for (let i = 0; i < 3; i++) if (a.dodged[i] === g.s.time) early = Math.min(early, 0), assert.ok(v.position[2] - a.view.z[i] < 12.1);
  }
  assert.equal(early, 0);
  assert.ok((g.s.counters['truck/aside'] ?? 0) >= (gait.on ? 1 : 2), String(g.s.counters['truck/aside']));
  assert.ok(a.hp.slice(0, 3).filter((h) => h > 0).length >= 2);
  const h = lot(men('spearman'));
  const log = run(h, 25, { buttons: B.use });
  const sx = [...h.s.army.view.x.slice(0, 3)],
    sz = [...h.s.army.view.z.slice(0, 3)];
  for (let t = 0; t < 230; t++) {
    for (let i = 0; i < 3; i++) if (Math.abs(h.s.vehicles[0].position[2] - sz[i]) > 6) [h.s.army.view.x[i], h.s.army.view.z[i]] = [sx[i], sz[i]];
    run(h, 1, {}, log);
  }
  assert.ok(log.some((e) => e.type === 'crash'));
  assert.ok(h.s.vehicles[0].position[2] > -48);
});
test('friends see the brick on the pedal and the tank in the bed, and a saved game drives on', () => {
  const g = lot();
  g.s.tanks.push({ position: [0, 1.2, 1.4], velocity: [0, 0, 0] });
  run(g, 25, { buttons: B.use });
  const out = wired(g)();
  assert.equal(out.vehicles[0].runaway, g.s.vehicles[0].runaway);
  assert.equal(out.world.tanks![0].on, 0);
  run(g, 60);
  const kept = g.save();
  run(g, 60);
  const z = g.s.vehicles[0].position[2];
  g.restore(kept);
  run(g, 60);
  assert.equal(g.s.vehicles[0].position[2], z);
});
