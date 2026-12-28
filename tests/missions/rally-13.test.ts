import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { toldAs } from '../../src/client/audio/signals.ts';

test('a stalled group at the foot of the landing hears and faces one coordinated relief squad', async () => {
  const mission = '13-bus-loop', level = await levelFor(mission);
  for (const count of [1, 4]) {
    const players = (['raghav', 'aadin', 'mohit', 'dhruv'] as const).slice(0, count).map((character, id) => ({ id, character, name: '' }));
    const g = new Session({ mission, act: 'rain', seed: 1, players }, level()).game;
    const again = g.mission.acts!.find(a => a.id === 'rain')!.beats!.find(b => b.id === 'again')!;
    g.s.director.enabled = true;
    const play = (tick: number, y: number) => {
      g.s.time = tick;
      g.s.players[0].position = [-544, y, 6.5];
      again.when!(g.runtime);
    };
    play(300, 5.12);
    play(600, 5.12);
    play(930, 14.27);
    assert.equal(g.s.acts.sends.length, 0);
    play(945, 5.12);
    const squad = g.s.acts.sends.shift()!;
    assert.equal(squad.units.length, count === 1 ? 2 : 3);
    assert.equal(squad.group, 'vault/relief');
    assert.equal(g.events.filter(e => e.type === 'mission' && e.phase === 'vault/rally').length, 1);
    play(2400, 5.12);
    assert.equal(g.s.acts.sends.length, 0);
  }
  const hits = toldAs(mission, 'vault/rally')!.told.hits!;
  assert.ok(hits.some(hit => hit[0] === 'strike.shout') && hits.some(hit => hit[0] === 'drum.stroke.strong'));
});
