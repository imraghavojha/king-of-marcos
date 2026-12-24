import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button as B, type InputFrame, type SimEvent, type UnitId } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';
import { wired } from './wire.ts';
import { told } from './clock.ts';

const frame: InputFrame = { seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
let seq = 1;
function fight(men: [UnitId, number, number][], level = {}, friend = false) {
  const g = new Game(config(4, friend ? 2 : 1), { ...level, mission: arena({ weapons: ['pistol'] }) });
  for (const [unit, x, z] of men) g.runtime.act({ spawn: { unit, at: [x, 0, z], yaw: Math.PI, count: 1, fixed: true } });
  g.runtime.act({ alert: true });
  g.s.players[0].holding = 'phone';
  return g;
}
function run(g: Game, ticks: number, f: Partial<InputFrame> = {}, log: SimEvent[] = []) {
  for (let t = 0; t < ticks; t++) {
    for (const p of g.s.players) {
      p.health = 100;
      g.input(p.id, { ...frame, seq: ++seq, ...(p.id ? {} : f) });
    }
    g.tick();
    log.push(...structuredClone(g.events));
  }
  return log;
}
const toss = (g: Game, f: Partial<InputFrame> = {}) => (run(g, 2, { ...f, buttons: B.throwItem }), run(g, 1, f));
const ringing = (g: Game) => {
  for (let t = 0; t < 90 && !g.s.phones.length; t++) run(g, 1);
  assert.equal(g.s.phones.length, 1);
  return g.s.phones[0];
};
const pack = Array.from({ length: 8 }, (_, n) => ['levy', -4 + n, -30 - (n % 2)] as [UnitId, number, number]);

test('it rings for five seconds, everybody who came to hit somebody runs to it, and it bursts among them', () => {
  const g = fight(pack),
    b = g.s.army.view;
  toss(g);
  const phone = ringing(g),
    at = phone.position,
    log: SimEvent[] = [];
  assert.equal(phone.until - g.s.time, 150);
  run(g, 118, {}, log);
  const round = pack.filter((_, i) => Math.hypot(b.x[i] - at[0], b.z[i] - at[2]) < 3.2).length;
  assert.ok(round >= 6, String(round));
  assert.ok(!log.some((e) => e.type === 'explosion'));
  // The closest ones understand too late.
  run(g, 25);
  assert.ok(pack.some((_, i) => b.anim[i] === 15));
  const last = run(g, 10);
  assert.ok(last.some((e) => e.type === 'explosion' && e.kind === 'dynamite' && e.radius === 6));
  assert.equal(g.s.phones.length, 0);
  assert.ok(g.s.kills >= 3, String(g.s.kills));
  run(g, 60);
  assert.ok(g.s.army.call.every((c, i) => !c || !g.s.army.hp[i]));
});
test('it takes them off a friend: nobody strikes him while it rings', () => {
  const hits = [true, false].map((rings) => {
    const g = fight([['levy', 10, -12], ['levy', 12, -12], ['manAtArms', 11, -13], ['levy', 11, -9], ['spearman', 9, -11]], {}, true),
      p = g.s.players[1];
    p.position = [11, 0, -11];
    run(g, 30);
    if (rings) {
      run(g, 1, { yaw: 0 });
      toss(g, { pitch: -0.5 });
      ringing(g);
      run(g, told(50));
    } else run(g, told(75));
    return run(g, 80).filter((e) => e.type === 'playerHurt' && e.player === 1).length;
  });
  assert.equal(hits[0], 0);
  assert.ok(hits[1] > 0);
});
test('knights, sergeants and crossbows know better', () => {
  const g = fight([['knight', -3, -34], ['sergeant', 0, -34], ['crossbowman', 3, -34], ['levy', 5, -34]]);
  toss(g);
  ringing(g);
  assert.deepEqual(Array.from(g.s.army.call.slice(0, 4), (c) => c > 0), [false, false, false, true]);
});
test('it only calls as far as it is heard, and round a wall', () => {
  const g = fight([['levy', 0, -46], ['levy', 5, -22]], { buildings: [building(wall([2.5, 1.5, -22], [0.15, 1.5, 3], { health: 9999 }))] }),
    b = g.s.army.view;
  toss(g, { pitch: -0.15 });
  const at = [...ringing(g).position];
  assert.equal(g.s.army.call[0], 0);
  run(g, 110);
  assert.ok(Math.hypot(b.x[1] - at[0], b.z[1] - at[2]) < 2.2, `${b.x[1]} ${b.z[1]} ${at}`);
});
test('whoever suspects nothing walks over like after a bottle', () => {
  const g = fight([]);
  g.runtime.act({ spawn: { unit: 'levy', at: [8, 0, -22], count: 1, fixed: true, pose: 'talk' } });
  toss(g);
  ringing(g);
  assert.equal(g.s.lures.length, 1);
  assert.equal(g.s.army.call[0], 0);
});
test('friends see it ring, and a saved game rings on', () => {
  const g = fight(pack);
  toss(g);
  ringing(g);
  const wire = wired(g)();
  assert.equal(wire.world.phones![0].until, g.s.phones[0].until);
  run(g, 40);
  const kept = g.save();
  run(g, 130);
  const first = [...g.s.army.view.x.slice(0, 8), g.s.kills];
  g.restore(kept);
  run(g, 130);
  assert.deepEqual([...g.s.army.view.x.slice(0, 8), g.s.kills], first);
});
