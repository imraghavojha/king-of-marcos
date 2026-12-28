import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type InputFrame, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';
import { wired } from './wire.ts';

const frame: InputFrame = { seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
let seq = 1;
type Hands = Partial<Record<number, Partial<InputFrame>>>;
/** A hookman 9 m in front of the first player. Friends stand where they are told. */
function catchOne(friends: Vec3[] = [], level = {}) {
  const g = new Game(config(3, 1 + friends.length), { ...level, mission: arena({ weapons: ['pistol', 'knife'], setup: [{ spawn: { unit: 'hookman', at: [0, 0, -9], yaw: Math.PI, count: 1, fixed: true } }] }) });
  friends.forEach((at, n) => (g.s.players[n + 1].position = [...at]));
  return g;
}
function run(g: Game, ticks: number, hands: Hands = {}, log: SimEvent[] = []) {
  for (let t = 0; t < ticks; t++) {
    for (const p of g.s.players) g.input(p.id, { ...frame, seq: ++seq, ...hands[p.id] });
    g.tick();
    log.push(...structuredClone(g.events));
  }
  return log;
}
/** Until he hangs on the rope. */
function hooked(g: Game, hands: Hands = {}) {
  const log: SimEvent[] = [];
  for (let t = 0; t < 400 && !g.s.hook; t++) run(g, 1, hands, log);
  assert.ok(g.s.hook, 'he caught him');
  assert.equal(g.s.players[0].hooked, g.s.army.view.id[0]);
  return log;
}
const why = (log: SimEvent[]) => log.flatMap((e) => (e.type === 'unhook' ? [e.how] : []));
const far: Vec3 = [30, 0, 10];

test('he is warned for 0.8 s, then dragged at 2.2 m/s, and after six seconds he is in the line and bleeds', () => {
  const g = catchOne([far]),
    p = g.s.players[0],
    b = g.s.army.view;
  const log = hooked(g),
    warning = log.find((e) => e.type === 'rangedWarning');
  assert.ok(warning?.type === 'rangedWarning' && warning.ticks >= 24);
  const from = [...p.position],
    hp = p.health;
  run(g, 30, { 0: { moveY: -1, moveX: 1, buttons: B.sprint | B.jump } });
  const moved = Math.hypot(p.position[0] - from[0], p.position[2] - from[2]);
  assert.ok(moved > 1.9 && moved < 2.4, String(moved));
  assert.equal(p.position[1], 0);
  run(g, 145);
  assert.equal(p.health, hp);
  assert.ok(Math.hypot(b.x[0] - p.position[0], b.z[0] - p.position[2]) < 2.2);
  assert.ok(b.z[0] < -12, 'backwards, towards his own line');
  run(g, 60);
  assert.ok(hp - p.health >= 30 && hp - p.health <= 50, String(hp - p.health));
});
test('he can turn and shoot his pistol, badly, but not hit, throw or get off', () => {
  const g = catchOne([far]),
    p = g.s.players[0];
  hooked(g);
  g.s.army.hp[0] = g.s.army.max[0] = 5000;
  run(g, 40, { 0: { yaw: 1.2, weaponSlot: 1 } });
  assert.ok(Math.abs(p.yaw - 1.2) < 1e-6);
  assert.equal(p.weapon, 'pistol');
  assert.equal(p.use, null);
  const log: SimEvent[] = [];
  for (let t = 0; t < 130; t++) run(g, 1, { 0: { buttons: t % 4 < 2 ? B.fire | B.melee | B.use | B.throwItem : 0 } }, log);
  const shots = log.filter((e) => e.type === 'shot').length;
  assert.ok(shots >= 5 && shots <= 8, String(shots));
  assert.ok(g.s.army.hp[0] < 5000, 'one of them hit the hookman');
  assert.ok(g.s.hook, 'and that alone does not free him');
  assert.equal(g.s.kit[0].grenades, 3);
});
test('a friend hits the hookman, cuts the rope or frees him by hand', () => {
  const shot = catchOne([[9, 0, 0]]);
  hooked(shot);
  const m = shot.s.army.view;
  const aim = () => ({ 1: { yaw: Math.atan2(9 - m.x[0], 0 - m.z[0]), pitch: -0.03, buttons: B.fire | B.aim } });
  shot.s.army.hp[0] = shot.s.army.max[0] = 900;
  const log: SimEvent[] = [];
  for (let t = 0; t < 40 && shot.s.hook; t++) run(shot, 1, t < 6 ? { 1: { ...aim()[1], buttons: B.aim } } : aim(), log);
  assert.deepEqual(why(log), ['hit']);
  assert.equal(shot.s.players[0].hooked, undefined);

  const cut = catchOne([far]);
  hooked(cut);
  cut.s.players[1].position = [1.3, 0, cut.s.players[0].position[2] - 4];
  assert.deepEqual(why(run(cut, 2, { 1: { yaw: Math.PI, buttons: B.melee } })), ['cut']);
  const miss = catchOne([far]);
  hooked(miss);
  miss.s.players[1].position = [2.5, 0, miss.s.players[0].position[2] - 4];
  assert.deepEqual(why(run(miss, 2, { 1: { yaw: Math.PI, buttons: B.melee } })), []);

  const hand = catchOne([far]);
  hooked(hand);
  hand.s.players[1].position = [1.4, 0, hand.s.players[0].position[2]];
  run(hand, 1);
  assert.equal(hand.s.players[1].use, 'free');
  assert.deepEqual(why(run(hand, 10, { 1: { buttons: B.use, moveY: 0.4 } })), []);
  const done = run(hand, 3, { 1: { buttons: B.use, moveY: 0.4 } });
  assert.deepEqual(why(done), ['freed']);
  assert.ok(done.some((e) => e.type === 'unhook' && e.by === 1));
});
test('alone he tears himself off with five quick blows, slow ones do not count', () => {
  for (const [every, ends] of [[10, true], [40, false]] as const) {
    const g = catchOne(),
      log: SimEvent[] = [];
    hooked(g);
    run(g, 1);
    assert.equal(g.s.players[0].use, 'pull');
    for (let n = 0; n < 5; n++) {
      run(g, 1, { 0: { buttons: B.melee } }, log);
      run(g, every - 1, {}, log);
    }
    assert.equal(why(log).includes('torn'), ends);
  }
  // With everybody else on the ground he is alone too.
  const g = catchOne([far]);
  hooked(g);
  g.s.players[1].health = 0;
  g.s.players[1].stance = 'downed';
  run(g, 1);
  assert.equal(g.s.players[0].use, 'pull');
});
test('only somebody away from his friends, one at a time, and not again for 40 seconds', () => {
  const g = catchOne([[4, 0, 0]]),
    log: SimEvent[] = [];
  for (let t = 0; t < 300; t++) {
    g.s.players.forEach((p) => (p.health = 100));
    g.s.players[1].position = [g.s.players[0].position[0] + 4, 0, g.s.players[0].position[2]];
    run(g, 1, {}, log);
  }
  assert.ok(log.some((e) => e.type === 'playerHurt'), 'the old short pull stays');
  assert.ok(!log.some((e) => e.type === 'hook'));
  const h = catchOne([far]);
  hooked(h);
  h.s.players[1].position = [1.4, 0, h.s.players[0].position[2]];
  run(h, 14, { 1: { buttons: B.use, moveY: 0.4 } });
  h.s.players[1].position = [...far];
  const later: SimEvent[] = [];
  for (let t = 0; t < 1100; t++) {
    h.s.players.forEach((p) => (p.health = 100));
    run(h, 1, {}, later);
  }
  assert.ok(!later.some((e) => e.type === 'hook'));
  assert.ok(later.some((e) => e.type === 'rangedWarning'));
});
test('a step aside at the right moment still beats him, and a dead hookman lets go', () => {
  const g = catchOne([far]);
  for (let t = 0; t < 400 && !g.s.army.wind[0]; t++) run(g, 1);
  run(g, 40, { 0: { moveX: 1, buttons: B.sprint } });
  assert.equal(g.s.hook, null);
  const h = catchOne([far]);
  hooked(h);
  h.s.army.hp[0] = 0;
  assert.deepEqual(why(run(h, 1)), ['over']);
});
test('a post in the way ends it', () => {
  const g = catchOne([far], { buildings: [building(wall([0, 1.5, -4], [3, 1.5, 0.1], { health: 9999 }))] });
  hooked(catchOne([far]));
  g.s.players[0].position = [0, 0, -5];
  const log = hooked(g);
  // He has been dragged round to the wrong side of a wall.
  g.s.players[0].position = [0, 0, -3.4];
  run(g, 60, {}, log);
  assert.deepEqual(why(log), ['over']);
});
test('his own machine drags him exactly as the host does, and it survives the wire and a saved game', () => {
  const g = catchOne([far]),
    p = g.s.players[0],
    wire = wired(g);
  hooked(g);
  for (let t = 0; t < 60; t++) {
    const before = structuredClone(p),
      f = { ...frame, seq: ++seq, moveY: -1, moveX: 1, yaw: t * 0.1, buttons: B.sprint | B.jump };
    g.input(0, f);
    g.tick();
    const own = stepMovement(before, f);
    assert.ok(Math.hypot(own.position[0] - p.position[0], own.position[2] - p.position[2]) < 1e-6, String(t));
  }
  const out = wire();
  assert.equal(out.players[0].hooked, p.hooked);
  assert.equal(out.players[0].hookedAt, p.hookedAt);
  const kept = g.save();
  run(g, 50);
  const z = g.s.players[0].position[2];
  g.restore(kept);
  run(g, 50);
  assert.equal(g.s.players[0].position[2], z);
});
test('at the end of the rope he strains against it and does not tremble to and fro', () => {
  // A wall somewhere, so that there is anything to slide along.
  const g = catchOne([far], { buildings: [building(wall([40, 1.5, 0]))] }), p = g.s.players[0];
  hooked(g);
  run(g, 170);
  let turns = 0, from = [...p.position], was = [0, 0];
  for (let t = 0; t < 40 && g.s.hook; t++) {
    run(g, 1, { 0: { moveY: -0.5, moveX: 1 } });
    const now = [p.position[0] - from[0], p.position[2] - from[2]];
    if (now[0] * was[0] + now[1] * was[1] < -0.0004) turns++;
    from = [...p.position];
    was = now;
  }
  assert.ok(turns < 3, `he goes back the way he came ${turns} times`);
});
