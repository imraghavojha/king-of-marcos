import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';
import { court, held, sides } from '../../content/missions/06-home-court/places.ts';
import type { SimEvent } from '../../src/shared/types.ts';

test('once he has thrown the keys down nobody is sent after a man: light and arms show where they lie', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '06-home-court';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  startAt(g, 'keys');
  g.tick();
  const act = g.mission.acts!.find((a) => a.id === 'keys')!;
  assert.ok(!/\bman\b|\bguy\b/i.test(act.goal!), act.goal);
  const stage = new Stage(homeCourt);
  const p = g.s.players[0];
  p.position = court(6, 0, 12);
  // He is up, and has had them for longer than he keeps them.
  g.runtime.act({ group: 'jailer', pose: 'join' });
  g.tick();
  g.s.counters['keys/awake'] = g.s.time - 41 * 30;
  let snapshot = g.tick().snapshot, events: SimEvent[] = [];
  for (let i = 0; i < 12; i++) { p.health = 100; const r = g.tick(); snapshot = r.snapshot; events = r.events; stage.read(g, snapshot, events); }
  assert.ok(g.s.counters['keys/lies'] !== undefined);
  const { notes } = stage.read(g, snapshot, []), ring = notes.find((n) => n.key === 'keyRing')!, shaft = notes.find((n) => n.key === 'keyShaft');
  // On the floor, and not a hand above it.
  const floor = g.world.groundHeight(ring.position[0], ring.position[2], ring.position[1] + 0.5);
  assert.ok(ring.position[1] - floor < 0.06, `${ring.position[1] - floor}`);
  assert.ok(shaft, 'no light on them');
  for (const n of notes) if (/^shaft/.test(n.key)) assert.ok(n.cd! * 5 < shaft.cd!, n.key);
  // From more than half of all places where one can stand on the court, pens and all.
  const eyes: [number, number, number][] = [];
  for (let x = -14; x <= 14; x += 2) for (let z = -18; z <= 18; z += 2) { const [a, b, c] = court(x, 0, z); if (!g.world.blocked(a, b + 0.1, c, 0.34, 1.64)) eyes.push([a, b + 1.55, c]); }
  const seen = (q: [number, number, number]) => eyes.filter((e) => !g.world.covered(...e, ...q)).length / eyes.length;
  assert.ok(seen(shaft.position) > 0.5, `${seen(shaft.position)}`);
  for (const s of sides) {
    const n = notes.find((n) => n.key === 'person:' + held[s][0])!, to = Math.atan2(n.position[0] - ring.position[0], n.position[2] - ring.position[2]);
    assert.equal(n.pose, 'point', s);
    assert.ok(Math.abs(Math.atan2(Math.sin(n.yaw - to), Math.cos(n.yaw - to))) < 0.1, `${s} looks ${n.yaw}, keys ${to}`);
  }
  // Nobody has picked them up: they come to lie on the open floor, in more eyes than behind the pen.
  g.s.counters['keys/lies'] = g.s.time - 121 * 30;
  p.position = court(6, 0, 12); p.health = 100;
  g.tick(); for (let i = 0; i < 6; i++) g.tick();
  const back = g.s.props.find((q) => q.id === 'keys')!;
  assert.ok(back.active);
  assert.ok(seen([back.position[0], back.position[1] + 0.85, back.position[2]]) > 0.38, `${seen(back.position)}`);
  assert.ok(!act.nudge!(g.runtime)?.length, 'nobody says they are on his belt');
});
