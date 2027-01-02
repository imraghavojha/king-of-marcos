import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';

// Whoever carries somebody leaves the game, loses his line or cannot go on: the other one lies on the floor there and not at the height of a shoulder, and a friend
// can lift him. In the real places of 1 and 9 (docs/audit/waiting.md, 1 January 2027).
const built = { skip: !existsSync('assets/built/' + INDEX_PATH) }, { levelFor } = await import('../../tools/lab/level.ts');
const players = (['raghav', 'aadin'] as const).map((character, id) => ({ id, character, name: '' }));
const frame = { seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };

for (const [mission, person] of [['01-quiet-hours', 'ana'], ['09-top-down', 'last']] as const) test(`${mission}: ${person} is set down where the carrier left`, built, async () => {
  const level = (await levelFor(mission))();
  for (const how of ['leave', 'away', 'jump', 'dead'] as const) {
    const g = new Game({ mission, seed: 1, players }, level), [p, q] = g.s.players, run = (n: number, buttons = 0) => { for (let t = 0; t < n; t++) { for (const id of [0, 1]) g.input(id, { ...frame, seq: g.s.time + 2, buttons: id ? buttons : 0 }); g.tick(); } };
    for (let t = 0; t < 30; t++) g.tick();
    delete p.stunt; delete q.stunt;
    const floor = p.position[1]; q.position = [p.position[0], floor, p.position[2] + 0.9];
    if (!g.runtime.person(person)) g.runtime.act({ person, kind: 'wounded', at: [...p.position] });
    const h = g.runtime.person(person)!; h.position = [...p.position]; h.kind = 'wounded'; h.mode = 'wait';
    g.runtime.act({ person, mode: 'carry', player: 0 }); g.tick();
    assert.equal(p.carrying, person); assert.ok(h.position[1] > floor + 0.6, 'on his shoulder');
    if (how === 'jump') p.position[1] += 0.7;
    const at = [...p.position];
    if (how === 'dead') p.health = 0; else if (how === 'away') g.away(0); else g.leave(0);
    run(3);
    assert.equal(h.mode, 'wait', how); assert.equal(h.player, undefined);
    assert.ok(Math.abs(h.position[1] - floor) < 0.1, `${how}: ${(h.position[1] - floor).toFixed(2)} m over the floor`);
    assert.ok(Math.hypot(h.position[0] - at[0], h.position[2] - at[2]) < 0.6, how);
    // The next one.
    q.position = [h.position[0], floor, h.position[2] + 0.5]; q.health = 100; if (how === 'dead') p.position = [at[0] + 3, floor, at[2]];
    assert.ok(g.runtime.canCarry(q, h.position), how); g.runtime.act({ person, mode: 'carry', player: 1 }); g.tick();
    assert.equal(q.carrying, person, how);
  }
  void Button;
});
