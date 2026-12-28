import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { errandTick } from '../../src/sim/errands.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { areas, coldLine, room, VAN_FRONT, VAN_REAR } from '../../content/missions/03-dine-in/places.ts';

const level = await levelFor('03-dine-in');

test('starting at the keys opens the cooler and the cook can run all the way to the van', () => {
  const g = new Game({ mission: '03-dine-in', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  g.tick();
  enterAct(g, g.mission.acts!.findIndex((act) => act.id === 'keys'));
  g.tick();
  g.tick();
  const cook = g.runtime.person('cook')!;
  assert.ok(g.s.errands.cook);
  for (let i = 0; i < 40 * 30 && g.s.errands.cook; i++) errandTick(g);
  const [x, , z] = areas.van.center;
  assert.ok(Math.hypot(cook.position[0] - x, cook.position[2] - z) < areas.van.radius, cook.position.join(' '));
});

test('the cook and the boy reach separate doors clear of the watch, alone and with four', () => {
  for (const crew of [1, 4]) {
    const players = CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' }));
    const g = new Game({ mission: '03-dine-in', seed: 1, players }, level());
    g.tick();
    g.s.counters['van/watched'] = g.s.time;
    enterAct(g, g.mission.acts!.findIndex((act) => act.id === 'house'));
    g.runtime.act(coldLine);
    for (let k = 0; k < 55; k++) {
      g.s.players[0].position = room(0, 0);
      g.tick();
    }
    const a = g.s.army, v = a.view, group = a.groups.indexOf('posted');
    const guards = Array.from({ length: v.count }, (_, i) => i).filter((i) => group >= 0 && a.group[i] === group && a.hp[i] > 0);
    assert.ok(guards.length >= 3);
    g.runtime.act({ person: 'boy', kind: 'student', at: room(-1, 0) });
    const boy = g.runtime.person('boy')!, cook = g.runtime.person('cook')!;
    g.runtime.act({ person: 'boy', to: VAN_REAR, pace: 'run' });
    const [x, , z] = areas.van.center;
    for (let t = 0; t < 50 * 30; t++) {
      if (t === 250) g.runtime.act({ person: 'cook', to: VAN_FRONT, pace: 'run' });
      errandTick(g);
      for (const h of [cook, boy]) {
        const [u, , w] = h.position;
        if (Math.hypot(u - x, w - z) > 6) continue;
        for (const i of guards) assert.ok(Math.hypot(u - v.x[i], w - v.z[i]) > 0.55, h.id + ' inside the watch');
        assert.ok(Math.hypot(cook.position[0] - boy.position[0], cook.position[2] - boy.position[2]) > 0.6);
      }
    }
    for (const h of [cook, boy]) assert.ok(Math.hypot(h.position[0] - x, h.position[2] - z) < 3);
  }
});
