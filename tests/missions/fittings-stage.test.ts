import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { Session } from '../../src/lab/session.ts';
import { fittingId } from '../../src/shared/fittings.ts';
import { sizes } from '../../src/shared/fitting-sizes.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';

for (const [number, act, keys] of [
  ['03', 'among', ['stock2', 'stock5', 'cart']],
  ['04', 'Below', ['breakerBox', 'desk', 'cannon', 'sled0', 'sled1']],
  ['07', 'rain', ['basket0', 'basket1', 'bridgeFire0', 'bridgeFire1', ...Array.from({ length: 8 }, (_, k) => 'fire' + k)]],
  ['06', 'yard', ['breadCart', 'belt']],
  ['06', 'doors', ['trophies0', 'trophies1']],
  ['02', 'fare', ['winch']],
  ['02', 'motel', ['deckWreck']],
  ['08', 'queue', ['readerStand', 'rig/swing', 'rig/weight', 'bolt', 'base', 'sliders']],
  ['01', 'armed', ['life/ice0']],
  ['16', 'king', ['post/rope', 'post/king']],
  ['10', 'market', ['music', 'basketFire0', 'basketFire2']],
  ['10', 'reader', ['bootBasket']],
  ['12', 'candles', ['lectern']],
  ['14', 'site', ['greenTank']],
  ['14', 'gun', ['gunBasket0', 'gunBasket1']],
  ['16', 'wall', ['far/basket', 'rack']],
] as const) test(number + ' ' + act + ' places the active boxes within ten centimetres of the stage', async () => {
  const mission = CAMPAIGN.find(m => m.startsWith(number + '-'))!;
  const load = await levelFor(mission);
  const session = new Session({ mission, act, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load());
  const { game } = session, { world } = game;
  const stage = new Stage((await loadScore(mission))!);
  const yaw = game.s.players[0].yaw;
  const step = session.step([{ seq: 1, moveX: 0, moveY: 0, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }], [yaw, 0]);
  const frame = stage.read(game, step.snapshot, step.events);
  const start = world.panelBase(fittingId)!;
  for (const key of keys) {
    const n = frame.notes.find(note => note.key === key);
    assert.ok(n, key + ' is missing from the stage');
    const [x, y, z] = n.position;
    const floor = n.ground ? world.groundHeight(x, z, y + 0.65) : y;
    const up = n.ground && Math.abs(floor - y) < 2.5 ? floor + 0.015 : y;
    let i = start;
    const body = game.mission.fittings!.find(item => {
      const model = item.model === 'deckWreck' ? 'tollWreck' : item.model;
      if (model === n.model && Math.hypot(item.at[0] - x, item.at[1] - up, item.at[2] - z) <= 0.1) return true;
      i += sizes[item.model].length;
      return false;
    });
    assert.ok(body, key + ' at ' + [x, up, z]);
    assert.equal(body.yaw, n.yaw, key);
    assert.equal(body.size ?? 1, n.size ?? 1, key);
    assert.equal(n.roll ?? 0, body.model === 'deckWreck' ? 0.16 : 0, key);
    assert.ok(world.hp[i] > 0, key + ' has no active body');
  }
});
