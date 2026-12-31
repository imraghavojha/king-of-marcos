import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '08-command-performance', level = await levelFor(mission);
for (const crew of [1, 4]) test(`the closing shot starts before boarding (crew of ${crew})`, () => {
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ character, id, name: '' }));
  const s = new Session({ mission, act: 'bridge', seed: 1, players }, level());
  const { game } = s, bus = game.s.vehicles.find((v) => v.tag === 'bus')!;
  // All four are in their seats. They take seven and a half seconds from the edge of the bus to there, and it waits for them.
  for (let i = 0; i < 4; i++) game.s.counters['aboard/' + i] = game.s.time - 8 * 30;
  for (const p of game.s.players) s.do({ do: 'teleport', player: p.id, to: [bus.position[0] + 12, bus.position[1], bus.position[2] - 1 - p.id] });
  let cuts = 0;
  for (let tick = 0; tick < 30; tick++) {
    const { events } = s.step(players.map(() => ({ seq: tick, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 })));
    cuts += events.filter((e) => e.type === 'mission' && e.phase === 'film/page').length;
    for (const p of game.s.players) if (p.vehicle === bus.id) assert.equal(cuts, 1, `seated before the cut at tick ${tick}`);
  }
  assert.equal(cuts, 1);
  assert.ok(game.s.players.every((p) => p.vehicle === bus.id));
  assert.ok(bus.route?.length && (bus.cruise ?? 0) > 0);
});
