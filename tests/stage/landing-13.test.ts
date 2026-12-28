import assert from 'node:assert/strict';
import test from 'node:test';
import { locate } from '../../src/client/stage/lines.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';
import { toldAs } from '../../src/client/audio/signals.ts';
import { Session } from '../../src/lab/session.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { lines } from '../../content/missions/13-bus-loop/lines.ts';

test('a student calls from the half landing, leads up the flight and points across the desk floor', async () => {
  const mission = '13-bus-loop';
  const s = new Session({ mission, act: 'rain', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { game: g } = s, stage = new Stage(busLoop), { snapshot } = s.step([]);
  const again = g.mission.acts!.find(a => a.id === 'rain')!.beats!.find(b => b.id === 'again')!;
  const play = (tick: number, at: Vec3) => {
    g.events.length = 0;
    g.s.time = snapshot.tick = tick;
    g.s.players[0].position = snapshot.players[0].position = at;
    again.when!(g.runtime);
    return stage.read(g, snapshot, g.events);
  };
  const hall: Vec3 = [-542.76, 5.12, 0];
  const outside = play(11760, [-533, 9.56, 20]);
  assert.ok(!outside.has('vault/call'));
  const first = play(11790, hall);
  const line = g.events.find(e => e.type === 'line' && e.id === lines.landing.line);
  assert.ok(line && line.type === 'line');
  const voice = locate(line, first);
  assert.equal(voice.entity, 'vaultGuide');
  assert.ok(voice.position[1] > hall[1] + 3);
  assert.ok(!g.world.covered(-538.42, 6.59, 5.15, ...voice.position));
  // A player who has doubled back after the fight still has a sound
  // and a light to follow, even after the one spoken call.
  const echo = play(11920, hall);
  assert.ok(echo.has('vault/echo'));
  assert.deepEqual(toldAs(mission, 'vault/echo')?.told.at, echo.notes.find(n => n.key === 'vaultLanding')!.position);
  assert.ok(play(11956, hall).notes.find(n => n.key === 'vaultLanding')!.cd! > 3400);
  const late = play(12180, hall);
  assert.ok(g.events.some(e => e.type === 'line' && e.id === lines.light.line));
  const glow = (f: typeof first) => f.notes.find(n => n.key === 'vaultHead')!.cd!;
  assert.ok(glow(play(12198, hall)) > 2400 && glow(late) < 1500);
  assert.ok(!g.events.some(e => e.type === 'line'));
  let last: Vec3 | undefined;
  for (let t = 12200; t <= 12310; t++) {
    const frame = play(t, [-544.4, 6.8, 5.4]);
    const { position: at } = frame.notes.find(n => n.key === 'vaultGuide')!;
    const [x, y, z] = at;
    if (last) assert.ok(Math.hypot(x - last[0], y - last[1], z - last[2]) < 0.15, 'jump at ' + t);
    assert.ok(!g.world.blocked(x, y + 0.05, z, 0.29, 1.68, true), 'wall at ' + at);
    assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.4) - y) < 0.09, 'floor at ' + at);
    last = [...at];
  }
  assert.ok(last && Math.abs(last[1] - 9.56) < 0.01);
  const top = play(12315, [-545.8, 9.56, 9.8]);
  assert.ok(top.has('vault/west'));
  assert.equal(toldAs(mission, 'vault/west')?.told.hits?.[0][0], 'film.bus.horn');
  play(12340, hall);
  assert.ok(!g.events.some(e => e.type === 'line' || (e.type === 'mission' && e.phase.startsWith('vault/'))));
});
