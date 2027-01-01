import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { dineIn } from '../../src/client/stage/missions/03.ts';
import mission from '../../content/missions/03-dine-in/index.ts';
import { van as leave } from '../../content/missions/03-dine-in/hall.ts';
import { staysBehind } from '../../content/missions/03-dine-in/boss.ts';
import { room, VAN_FRONT, VAN_REAR } from '../../content/missions/03-dine-in/places.ts';

test('the quartermaster keeps counting where he sat down, including when the crew rejoins', () => {
  const g = new Game({ mission: mission.id, seed: 2, players: [{ id: 0, character: 'raghav', name: '' }] },
    { mission: { ...mission, structures: [], heroSets: undefined }, capacity: 600 });
  g.runtime.act({ spawn: { unit: 'boss', boss: 'quartermaster', at: room(-2, 2), group: 'host', fixed: true, pose: 'patrol' } });
  const v = g.s.army.view, i = v.id.indexOf(g.runtime.boss('quartermaster')!.id);
  const at = [v.x[i], v.y[i], v.z[i]];
  staysBehind(g.runtime);
  assert.equal(g.runtime.boss('quartermaster'), undefined);
  const { snapshot } = g.tick();
  for (const cue of ['host/beaten', 'now/beaten']) {
    const f = new Frame(g.mission, snapshot, new Map([[cue, 0]]), 'keys', 1);
    dineIn(f);
    const body = f.notes.find(n => n.key === 'counting')!;
    assert.equal(body.role, 'quartermaster');
    assert.ok(Math.hypot(...at.map((x, j) => x - body.position[j])) < 0.1, 'moved to ' + body.position);
  }
});

test('the cook and boy catch up with the pushed van and remain seated when it drives off', () => {
  const g = new Game({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] },
    { mission: { ...mission, structures: [], heroSets: undefined }, capacity: 600 });
  g.s.counters['boy/ours'] = g.s.counters['van/go'] = g.s.time;
  g.runtime.act({ person: 'boy', kind: 'student', at: VAN_REAR });
  leave(g.runtime);
  const { snapshot } = g.tick(), van = snapshot.vehicles.find(v => v.kind === 'suburban')!;
  const cues = new Map([['meal/load', 0], ['meal/boy', 0], ['van/catches', 0], ['delivery/lit', 54]]);
  const [x, y, z] = van.position;
  snapshot.players[0].position = [2695, y, -371];
  let before = [VAN_FRONT, VAN_REAR];
  for (let t = 0; t < 600; t += 2) {
    snapshot.tick = t;
    const d = 14 + Math.max(0, t - 225) * 0.3;
    van.position = [x + Math.sin(0.6) * d, y, z - Math.cos(0.6) * d];
    van.rotation = [0, Math.sin(-0.3), 0, Math.cos(-0.3)];
    const f = new Frame(g.mission, snapshot, cues, 'lane', t / 30);
    dineIn(f);
    before = ['person:cook', 'person:boy'].map((key, i) => {
      const notes = f.notes.filter(n => n.key === key);
      assert.equal(notes.length, 1, key + ' at ' + t);
      const n = notes[0];
      assert.ok(Math.hypot(...before[i].map((a,j) => a - n.position[j])) < 0.65, key + ' step at ' + t);
      if (t >= 210) {
        assert.equal(n.pose, 'sit');
        assert.ok(Math.hypot(...n.position.map((a,j) => a - van.position[j])) < 1.5);
      }
      return n.position;
    });
    assert.ok(!f.notes.some(n => n.key === 'cookPoints'));
  }
});

test('a stale boarding cue cannot seat the cook or boy in a wreck', () => {
  const g = new Game({ mission: mission.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] },
    { mission: { ...mission, structures: [], heroSets: undefined }, capacity: 600 });
  const { snapshot } = g.tick();
  snapshot.vehicles.find(v => v.kind === 'suburban')!.health = 0;
  snapshot.tick = 240;
  const f = new Frame(g.mission, snapshot, new Map([['meal/load', 0], ['meal/boy', 0]]), 'lane', 8);
  dineIn(f);
  assert.ok(!f.notes.some(n => n.key === 'person:cook' || n.key === 'person:boy'));
});
