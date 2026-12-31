import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt, guideOf } from '../../src/lab/adapter.ts';
import { insight } from '../../tools/lab/contact.ts';
import { Lens } from '../../tools/lab/view.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';

test('four defenders see the last ranks climb into view, even if one returns to the front steps early', async () => {
  const players = (['raghav', 'aadin', 'dhruv', 'mohit'] as const).map((character, id) => ({ character, id, name: '' }));
  const g = new Game({ mission: '16-first-day', seed: 2, players }, (await levelFor('16-first-day'))());
  startAt(g, 'breach');
  g.s.players.forEach((p, i) => { p.position = [-318.2 - (i % 2) * 0.8, -4.3, 45.2 + Math.floor(i / 2) * 1.25]; });
  const lenses = players.map(() => new Lens(g.world)), arrived = new Set<number>(), visible: number[] = [];
  let boom = -1;
  for (let i = 0; i < 1100; i++) {
    const target = g.world.course!.state.gaze?.at ?? [-280, -8, 40];
    const looks = g.s.players.map((p, k) => {
      p.health = Math.max(p.health, 60);
      const yaw = Math.atan2(p.position[0] - target[0], p.position[2] - target[2]);
      g.input(k, { seq: g.s.time + 1, yaw, pitch: 0, moveX: 0, moveY: 0, buttons: 0, weaponSlot: 0 });
      return [yaw, 0] as const;
    });
    const { snapshot, events } = g.tick();
    const eyes = g.s.players.map((p, k) => lenses[k].step(snapshot, p, looks[k], events, guideOf(g)));
    if (events.some(q => q.type === 'mission' && q.phase === 'wall/blown')) boom = i;
    // Looking back across the gap after recovering, a defender 13 m from
    // the rear file sees over the timber before those still in the yard.
    if (boom >= 0 && i - boom >= 140) eyes.push({ at: [-321.5, -3.5, 40.5], yaw: -Math.PI / 2, pitch: -0.06, fov: 1.1 });
    const a = g.s.army, v = a.view;
    for (let k = 0; k < v.count; k++) {
      if (a.groups[a.group[k]] !== 'press' || arrived.has(v.id[k])) continue;
      arrived.add(v.id[k]);
      const at: Vec3 = [v.x[k], v.y[k], v.z[k]];
      if (eyes.some(eye => insight(g.world, eye, { key: String(v.id[k]), who: 'press', shape: 'man', high: 1.8, yaw: v.yaw[k], at, free: {} }))) visible.push(i - boom);
    }
    if (g.runtime.big === 'meet') break;
  }
  assert.equal(arrived.size, 45);
  assert.deepEqual(visible, []);
});

test('a direct Quad restart keeps the player on solid ground with control of the weapon', async () => {
  const mission = '16-first-day';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  startAt(g, 'quad');
  const p = g.s.players[0], start = [...p.position];
  let fired = false;
  for (let t = 0; t < 75; t++) {
    g.input(0, { seq: t + 1, yaw: -1.4, pitch: 0, moveX: 0, moveY: 0, buttons: Button.aim | (t === 61 ? Button.fire : 0), weaponSlot: 1 });
    const { events } = g.tick();
    fired ||= events.some((e) => e.type === 'shot' && e.shooter === 0 && e.weapon === 'pumpShotgun');
    assert.ok(!p.floored && Math.abs(p.position[1] - start[1]) < 0.3, 'lost footing at ' + t);
  }
  assert.ok(fired && p.aiming);
});

test('the pilgrims captain does not materialize in plain view as the fight reaches the Quad', async () => {
  const { watched } = await import('../../src/sim/entrance.ts');
  const mission = '16-first-day';
  const g = new Game({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  startAt(g, 'breach');
  const p = g.s.players[0], yaw = Math.atan2(-55, 19);
  p.position = [-297.6, -8.2, 36.3];
  g.input(0, { seq: 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
  g.s.next = 'quad';
  for (let t = 0; t < 30; t++) {
    g.tick();
    const a = g.s.army, v = a.view;
    const i = a.group.findIndex((k, i) => i < v.count && a.groups[k] === 'captain/pilgrims');
    if (i < 0) continue;
    assert.ok(a.hp[i] > 0);
    assert.ok(!watched(g, v.x[i], v.y[i], v.z[i]), 'appeared at ' + [v.x[i], v.y[i], v.z[i]]);
    return;
  }
  assert.fail('no captain arrived');
});
