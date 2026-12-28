import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { DOOR } from '../../content/missions/06-home-court/lead.ts';

test('the column marches up the street while one friend watches the door the whole time', async () => {
  const mission = '06-home-court', players = CHARACTERS.map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, players, seed: 2 }, (await levelFor(mission))());
  startAt(g, 'out');
  const a = g.s.army, v = a.view, first = new Map<number, number>();
  let advance = 0;
  for (let tick = 0; tick < 210; tick++) {
    const p = g.s.players[0];
    p.position = [...DOOR];
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.PI, pitch: 0, weaponSlot: 0, buttons: 0 });
    if (tick === 120) Object.assign(g.s.counters, { 'out/n': 4, 'out/waved': g.s.time - 600 });
    if (tick === 170) g.runtime.activate(g.mission.props!.findIndex(q => q.id === 'bar'));
    g.tick();
    for (let i = 0; i < v.count; i++) {
      const group = a.groups[a.group[i]];
      if (group !== 'van' && group !== 'host2') continue;
      if (!first.has(v.id[i])) {
        assert.ok(tick < 170, 'the bar created the column');
        assert.ok(v.z[i] - DOOR[2] > 60, 'one appeared near the door');
        first.set(v.id[i], v.z[i]);
      }
      if (tick < 170 && group === 'van') advance = Math.max(advance, first.get(v.id[i])! - v.z[i]);
    }
  }
  assert.equal(first.size, 55);
  assert.ok(advance > 2, 'the front row was already walking before the bar came off');
});

test('the column is already coming down the street while the pens are opening', async () => {
  const mission = '06-home-court', players = CHARACTERS.map((character, id) => ({ id, character, name: '' }));
  const g = new Game({ mission, players, seed: 2 }, (await levelFor(mission))());
  startAt(g, 'pens');
  for (let i = 0; i < 15; i++) g.tick();
  assert.equal(g.runtime.id, 'pens');
  assert.equal(g.runtime.alive('host2'), 49);
  assert.equal(g.runtime.alive('van'), 6);
  assert.equal(g.s.herds.filter(h => ['host2', 'van'].includes(g.s.army.groups[h.group])).length, 2);
});
