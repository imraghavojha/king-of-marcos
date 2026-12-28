import assert from 'node:assert/strict';
import test from 'node:test';
import { COUNTER, RACK } from '../../content/missions/05-still-water/life.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { poses } from '../../src/sim/roles.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '05-still-water', level = await levelFor(mission);
test('the man at the coats looks up at an armed stranger, gets up, calls and runs, instead of sitting there with his hands in his lap', () => {
  const g = new Game({ seed: 3, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const act = g.mission.acts!.find((a) => a.population?.some((q) => q.id === 'clerk'))!;
  startAt(g, act.id);
  const p = g.s.players[0], a = g.s.army, at: Vec3 = [(COUNTER[0] + RACK[0]) / 2, COUNTER[1], (COUNTER[2] + RACK[2]) / 2], seen: string[] = [];
  const man = () => { const n = a.groups.indexOf('clerk'); for (let i = 0; i < a.view.count; i++) if (a.group[i] === n) return i; return -1; };
  const tick = (buttons = 0) => {
    p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.8), at[2]]; p.velocity = [0, 0, 0]; p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 1.2, weaponSlot: 0, buttons });
    g.tick();
  };
  for (let k = 0; k < 20; k++) tick();
  const i = man();
  assert.ok(i >= 0, 'he is there');
  for (let k = 0; k < 130; k++) {
    tick(k < 4 ? Button.fire : 0);
    const now = a.hp[i] > 0 ? String(poses[a.view.pose[i]]) : 'dead';
    if (seen.at(-1) !== now) seen.push(now);
  }
  assert.deepEqual(['sit', 'guard', 'talk'].map((q) => seen.includes(q)), [true, true, true], seen.join());
  assert.ok(seen.includes('flee'), seen.join());
  // And he goes on running. He heard his own call, stopped after two steps to see what it was, and came back to the gun.
  const id = a.view.id[i], from = [a.view.x[i], a.view.z[i]];
  let far = 0;
  for (let k = 0; k < 150; k++) {
    tick();
    if (a.view.id[i] !== id || man() !== i) { far = 99; break; }
    assert.equal(poses[a.view.pose[i]], 'flee', `after ${k} ticks`);
    far = Math.hypot(a.view.x[i] - from[0], a.view.z[i] - from[1]);
  }
  assert.ok(far > 5, `he got ${far.toFixed(1)} m`);
});

test('he gets out of the hall from whichever side somebody near him has shot, and does not crouch at the end of his bench', () => {
  for (const [x, z] of [[836.6, -533], [832, -536], [840, -537.5]]) {
    const g = new Game({ seed: 1, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
    startAt(g, g.mission.acts!.find((q) => q.population?.some((o) => o.id === 'clerk'))!.id);
    const p = g.s.players[0], a = g.s.army, clerk = () => a.group.findIndex((n, i) => i < a.view.count && a.groups[n] === 'clerk');
    let from: number[] | null = null, far = 0;
    for (let k = 0; k < 30 * 9 && far < 8; k++) {
      p.position = [x, g.world.groundHeight(x, z, COUNTER[1] + 0.8), z]; p.velocity = [0, 0, 0]; p.health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 1.2, weaponSlot: 0, buttons: k > 20 && k < 24 ? Button.fire : 0 });
      g.tick();
      const i = clerk();
      if (i < 0) { far = 99; break; }
      from ??= [a.view.x[i], a.view.z[i]];
      far = Math.hypot(a.view.x[i] - from[0], a.view.z[i] - from[1]);
    }
    assert.ok(far >= 8, `shot at from ${x},${z} he got ${far.toFixed(1)} m`);
  }
});
