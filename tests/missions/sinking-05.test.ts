import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { stillWater } from '../../src/client/stage/missions/05.ts';
import { LAKE } from '../../content/missions/05-still-water/places.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';

for (const watching of [true, false]) test('the lake keeps the body through the handoff ' + (watching ? 'under the lens' : 'when the diver looks back'), async () => {
  const mission = '05-still-water';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  startAt(g, 'house');
  for (let t = 0; t < 6; t++) g.tick();
  const a = g.s.army, v = a.view, i = Array.from({ length: v.count }, (_, n) => n).find(n => a.hp[n] > 0 && !v.engine[n])!;
  const eye: Vec3 = [638, LAKE - 3, watching ? -330 : -317], stage = new Stage(stillWater), events: SimEvent[] = [];
  v.x[i] = 638; v.y[i] = LAKE - 0.6; v.z[i] = -336;
  a.deck[i] = 0;
  const id = v.id[i];
  g.s.counters['pull/' + id] = g.s.time;
  let frames = 0;
  for (let t = 1; t <= 45; t++) {
    g.s.players[0].position = [...eye];
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: watching || t > 33 ? 0 : Math.PI, pitch: 0, weaponSlot: 0, buttons: 0 });
    const out = g.tick();
    events.push(...out.events);
    if (t % 3) continue;
    const frame = stage.read(g, out.snapshot, events.splice(0), false, { eyes: [eye], sees: () => watching || t > 33 });
    if (a.hp[i] > 0) continue;
    const body = frame.notes.find(n => n.key === 'sunk0');
    assert.ok(body, 'missing on tick ' + t);
    assert.equal(body.pose, 'lie');
    assert.ok(Math.hypot(body.position[0] - 638, body.position[2] + 336) < 0.3);
    frames++;
  }
  assert.ok(frames >= 5);
});
