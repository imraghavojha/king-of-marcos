import assert from 'node:assert/strict';
import test from 'node:test';
import { cast } from '../../content/missions/10-epiphany/cast.ts';
import { SHUT, LOOKS } from '../../content/missions/10-epiphany/door.ts';
import { Session } from '../../src/lab/session.ts';
import { toLocal } from '../../src/shared/course.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('both soldiers stay clear of the door as they swing it shut', async () => {
  const mission = '10-epiphany', level = await levelFor(mission);
  const g = new Session({ mission, act: 'drag', seed: 3, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
  const { view: v, hp } = g.s.army, c = g.world.course!, leaf = c.piece('leaf');
  g.s.props.find(p => p.id === 'generator')!.position = [-168.05, -25.4, 651];
  let close = Infinity, room = Infinity, samples = 0;
  for (let n = 0; n < 900 && g.s.counters['door/shut'] === undefined; n++) {
    const p = g.s.players[0];
    p.position = [-168, -25.4, 646];
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
    g.tick();
    for (const j of cast(g.runtime, LOOKS)) hp[j] = 0;
    const men = cast(g.runtime, SHUT), share = g.s.counters['door/share'] ?? 0;
    if (men.length !== 2 || !share) continue;
    samples++;
    room = Math.min(room, Math.hypot(v.x[men[0]] - v.x[men[1]], v.z[men[0]] - v.z[men[1]]));
    for (const i of men) {
      const [x, , z] = toLocal(c.pose(leaf, g.s.time), [v.x[i], v.y[i], v.z[i]]);
      const gap = Math.hypot(Math.max(0, -x, x - 1.36), z);
      close = Math.min(close, gap);
    }
  }
  assert.ok(samples > 80 && g.s.counters['door/shut'] !== undefined, 'the door was never wedged');
  // Shoulder to shoulder, and never inside each other: each is a body of 27 cm for the engine (src/sim/authority.ts).
  assert.ok(room > 0.54, 'only ' + room + ' m between soldiers');
  assert.ok(close > 0.28, 'centre of a soldier came within ' + close + ' m of the leaf');
});
