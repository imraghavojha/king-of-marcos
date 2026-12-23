import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMission } from '../../content/missions/index.ts';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';

// The end of mission 3, with nobody, somebody and everybody resisting. No city, so this tests the beat and not the camp.
const mission = await loadMission('03-dine-in');
for (const [name, count, act] of [
  ['standing still with the bag', 1, 'stand'],
  ['running', 1, 'run'],
  ['shooting', 1, 'shoot'],
  ['four people fighting', 4, 'shoot'],
] as const)
  test('the net takes the party: ' + name, () => {
    const g = new Game({ mission: mission.id, seed: 5, players: Array.from({ length: count }, (_, id) => ({ id, character: 'raghav' as const, name: '' })) }, { mission });
    g.runtime.begin(mission.objectives.findIndex((o) => o.id === 'Almost home'));
    g.s.players.forEach((p, i) => (p.position = [2684 + i * 2, 0, -398]));
    const said: string[] = [];
    let film = 0, tick = 0;
    for (; tick < 30 * 90 && g.runtime.id; tick++) {
      g.s.players.forEach((p, i) => g.input(p.id, { seq: tick, moveX: 0, moveY: act === 'run' ? 1 : 0, yaw: act === 'shoot' ? tick / 20 + i : 1.2, pitch: 0, weaponSlot: 1, buttons: act === 'shoot' && tick % 9 === 0 ? Button.fire : 0 }));
      for (const e of g.tick().events) if (e.type === 'mission') { said.push(e.phase); if (e.phase === 'film/caught') film = tick; }
    }
    assert.ok(film, 'the film moment starts');
    assert.equal(said.filter((s) => s === 'film/caught').length, 1);
    assert.ok(said.includes('complete'), 'the mission ends');
    assert.ok(tick < 30 * 66, 'and it does not take for ever: ' + tick / 30);
  });
