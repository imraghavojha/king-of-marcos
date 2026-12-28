import { Stage } from '../../tools/lab/witness.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';
import { areas } from '../../content/missions/09-top-down/places.ts';
import type { Vec3, SimEvent } from '../../src/shared/types.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { drive } from '../../content/missions/09-top-down/drive.ts';
import { built, tower } from './tower.ts';

test('a friend starts the van while the guard is still running up from behind', built, async () => {
  const t = await tower(4, 1), { g } = t;
  t.step();
  const c = g.runtime, van = c.vehicle('van')!, guard = c.person('guard')!;
  const [x, y, z] = van.position;
  guard.position = [x, y, z - 9];
  g.s.weaponsLowered = true;
  g.s.counters['guard/follows'] = g.s.counters['guard/found'] = g.s.time;
  g.s.players.forEach((p, i) => t.put(p, [x + 2 + i, y, z - 6]));
  for (let tick = 0; tick < 120 && !g.s.counters['van/in/guard']; tick++) {
    const old = [...guard.position];
    van.velocity[2] = van.speed = 2;
    drive(c);
    assert.ok(Math.hypot(...guard.position.map((v, i) => v - old[i])) <= 0.18, 'jump on tick ' + tick);
    g.s.time++;
  }
  assert.ok(g.s.counters['van/in/guard']);
});

test('taking the wheel during the greeting does not seat the guard twice', built, async () => {
  const t = await tower(4, 1), { g } = t;
  t.step();
  const c = g.runtime, van = c.vehicle('van')!, guard = c.person('guard')!;
  const [x, y, z] = van.position;
  g.s.weaponsLowered = true;
  for (const id of ['guard/found', 'guard/follows', 'ward/pact', 'lean/rest', 'lift/down', 'cloth/done']) g.s.counters[id] = g.s.time;
  g.s.players.forEach((p, i) => t.put(p, [x + 2 + i, y, z - 6]));
  c.act({ goto: 'last' });
  t.step();
  guard.position = [x, y, z - 10];
  guard.mode = 'wait';
  c.act({ person: 'last', kind: 'wounded', at: [...areas.litter.center] });
  const stage = new Stage(topDown, null), events: SimEvent[] = [];
  let previous: Vec3 | undefined, seated = false;
  for (let tick = 0; tick < 140; tick++) {
    if (tick === 3) { g.s.counters['last/home'] = g.s.time; c.act({ goto: 'drive' }); }
    if (tick === 16) { van.occupants.push(g.s.players[0].id); g.s.players[0].vehicle = van.id; }
    if (tick > 64) van.speed = van.velocity[2] = 2;
    const r = g.tick();
    events.push(...r.events);
    if (tick % 3) continue;
    const note = stage.read(g, r.snapshot, events.splice(0)).notes.find(n => n.key === 'guard')!;
    if (previous) assert.ok(Math.hypot(...note.position.map((v, i) => v - previous![i])) < 0.6, 'jump at ' + tick);
    if (seated) assert.equal(note.pose, 'sit');
    seated = note.pose === 'sit';
    previous = [...note.position];
  }
  assert.ok(seated);
});
