// The key for a grenade. Pressed while he racked the gun it was lost without a sign (10 court, 16 quad), and a grenade was in the air before a hand had moved (08 herald).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type InputFrame, type SimEvent } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const frame: InputFrame = { seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }; let seq = 1;
type Seen = { t: number; e: SimEvent }[];
const start = (gun = 'pumpShotgun') => new Game(config(4), { mission: arena({ weapons: [gun as never, 'knife'] }) });
function run(g: Game, ticks: number, buttons = 0, log: Seen = []) { for (let i = 0; i < ticks; i++) { g.input(0, { ...frame, seq: ++seq, buttons }); g.tick(); for (const e of g.events) log.push({ t: g.s.time, e: structuredClone(e) }); } return log; }
const thrown = (log: Seen) => log.filter(({ e }) => e.type === 'projectile' && e.kind === 'grenade'), fired = (log: Seen) => log.filter(({ e }) => e.type === 'shot' && e.weapon !== 'grenade');

test('pressed while he racks the gun, the throw comes as soon as the hand is free, whenever in the rack it was', () => {
  for (const wait of [1, 4, 8, 12, 15, 20]) {
    const g = start(), k = g.s.kit[0], had = k.grenades, log = run(g, 1, B.fire); assert.equal(fired(log).length, 1);
    run(g, wait, 0, log); const at = g.s.time, busy = k.cooldown; run(g, 2, B.throwItem, log); run(g, 60, 0, log);
    const flies = thrown(log); assert.equal(flies.length, 1, `${wait} ticks after the shot`); assert.equal(k.grenades, had - 1);
    assert.ok(flies[0].t - at <= Math.max(0, busy) + 9, `${flies[0].t - at} ticks after the key, the gun was busy for ${busy.toFixed(0)}`);
  }
});
test('the arm goes back first: he is seen arming for 0.2 s, from the tick after the key', () => {
  const g = start(), p = g.s.players[0], arms: number[] = []; run(g, 5); const at = g.s.time; let flies = 0;
  for (let i = 0; i < 20; i++) { const log = run(g, 1, i < 2 ? B.throwItem : 0); if (p.arming) arms.push(g.s.time - at); if (thrown(log).length) flies = g.s.time - at; }
  assert.deepEqual(arms, [1, 2, 3, 4, 5, 6]); assert.equal(flies, 7); assert.ok(!p.arming);
});
test('held down it is one grenade, and the trigger waits until it is away', () => {
  const g = start('carbine'), log = run(g, 40, B.throwItem | B.fire); assert.equal(thrown(log).length, 1); const t = thrown(log)[0].t, first = fired(log)[0]; assert.ok(!first || first.t > t || first.t <= t - 7, 'a shot while his arm is back');
});
test('knocked down he lets go of the thought of it, and an old press does not go off later', () => {
  const g = start(), p = g.s.players[0], log = run(g, 1, B.fire); run(g, 1, B.throwItem, log); p.floored = 40; run(g, 120, 0, log); assert.equal(thrown(log).length, 0); assert.ok(!p.arming);
});
test('without grenades nothing happens, and the gun goes on', () => { const g = start('carbine'); g.s.kit[0].grenades = 0; run(g, 5); const log = run(g, 1, B.throwItem); assert.ok(!g.s.players[0].arming); run(g, 2, B.fire, log); assert.ok(fired(log).length); });
