// Where a group comes in: from there one can walk to somebody, by the map that knows shut doors. And whoever is sent in by a door starts on the far side of it.
// Many places and many seeds: with one seed the loading door of mission 6 looked right while every third group stood inside the house.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { approachFrom } from '../../src/sim/continuity.ts';
import { muster } from '../../src/sim/population.ts';
import { Field } from '../../src/sim/land.ts';
import { startAt } from '../../src/sim/start-at.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor, ROOT } from '../../tools/lab/level.ts';
import { areas, seat } from '../../content/missions/06-home-court/places.ts';
import { things } from '../../content/missions/06-home-court/ready.ts';

const PLACES = 24, missions = readdirSync(ROOT + 'content/missions').filter((d) => /^\d\d-/.test(d)).sort();
for (const id of missions) test(`${id}: from wherever a group comes in, one can walk to a player`, async () => {
  const level = await levelFor(id), wrong: string[] = [], refused: string[] = [];
  let asked = 0, found = 0;
  for (const act of level().mission.acts ?? []) {
    const g = new Game({ seed: 3, mission: id, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), { land } = g, p = g.s.players[0];
    startAt(g, act.id);
    for (let t = 0; t < 45; t++) { p.health = 100; g.tick(); }
    // One who cannot be reached on foot by anybody, on the water or on a wagon, says nothing about the town.
    const ways = new Field(), from = land.near(p.position, 4);
    if (from < 0) continue;
    ways.fill(land, from, land.x[from], land.z[from], 0, 0, 0, 2000);
    if (ways.count <= 400) continue;
    const near: number[] = [];
    for (let i = 0; i < land.town; i++) if (land.acts[i] && !land.gone(i) && Math.hypot(land.x[i] - p.position[0], land.z[i] - p.position[2]) < 90) near.push(i);
    for (let k = 0; k < PLACES && near.length; k++) {
      const place = near[Math.floor(((k * 0.618034) % 1) * near.length)], to = approachFrom(g, place, { near: true, hunts: true });
      asked++;
      // No place refused that has a way, either: the repair crew of 7 then came from thirty metres further off.
      const plain = to < 0 ? approachFrom(g, place, { near: true }) : -1;
      if (plain >= 0 && ways.cost[plain] >= 0) refused.push(`${act.id}: ${land.point(plain)} for ${land.point(place)}`);
      if (to < 0) continue;
      found++;
      if (!(ways.cost[to] >= 0)) wrong.push(`${act.id}: ${land.point(to)} for ${land.point(place)}`);
    }
  }
  assert.ok(!asked || found > asked / 3, `${found} of ${asked} places have an entrance`);
  assert.deepEqual(wrong, [], `${wrong.length} of ${found}`);
  assert.deepEqual(refused, [], `${refused.length} of ${asked} refused`);
});

test('a group that sets out a hundred and twenty metres off is on its way, and not sent home after twelve seconds', async () => {
  const level = await levelFor('07-high-water'), g = new Game({ seed: 5, mission: '07-high-water', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), a = g.s.army, v = a.view, p = g.s.players[0];
  startAt(g, 'dam');
  const tick = () => { p.position = [480, g.world.groundHeight(480, 70, -40.6), 70]; p.velocity = [0, 0, 0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); };
  for (let t = 0; t < 6; t++) tick();
  const at = g.land.near([457, -42, 186], 4), far = (i: number) => Math.hypot(v.x[i] - 480, v.z[i] - 70);
  assert.ok(muster(g, ['manAtArms', 'manAtArms', 'manAtArms'], at, 'late', 'guild', { open: true }));
  const q = g.s.acts.squads.at(-1)!, men = Array.from({ length: q.count }, (_, k) => q.first + k), from = men.map(far);
  g.runtime.act({ group: 'late', pose: 'join' });
  assert.ok(Math.min(...from) > 100, `they set out ${from.map((d) => d.toFixed(0))} m off`);
  for (let t = 0; t < 20 * 30; t++) tick();
  for (const [k, i] of men.entries()) assert.ok(!a.exiting[i] && far(i) < from[k] - 30, `${far(i).toFixed(0)} m off after twenty seconds${a.exiting[i] ? ', on his way home' : ''}`);
});

for (const seeds of [[1, 2, 3], [4, 5, 6]]) test(`6, seeds ${seeds}: with both doors barred every group comes in by the loading door, from outside`, async () => {
  const level = await levelFor('06-home-court'), UP = seat(-21.4, 5), doors = ['dock', 'weights', 'northGate', 'passage'] as const, wrong: string[] = [];
  let groups = 0;
  for (const seed of seeds) {
    const g = new Game({ seed, mission: '06-home-court', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), a = g.s.army, v = a.view, p = g.s.players[0], met = new Set<number>();
    startAt(g, 'ready');
    const clear = () => { for (let i = v.count - 1; i >= 0; i--) if (a.hp[i] > 0) g.runtime.retire(v.id[i]); };
    const tick = () => { p.position = [...UP]; p.velocity = [0, 0, 0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); };
    for (let t = 0; t < 6; t++) tick();
    clear();
    for (const t of things) g.runtime.activate(g.mission.props!.findIndex((q) => q.id === t.id));
    for (let t = 0; t < 60 * 30; t++) {
      tick();
      for (const q of g.s.acts.squads) {
        if (!q.hired || met.has(v.id[q.first]) || !/^(ram|siege)/.test(a.groups[a.group[q.first]] ?? '')) continue;
        met.add(v.id[q.first]);
        groups++;
        for (let i = q.first; i < q.first + q.count; i++) {
          const far = (at: Vec3) => Math.hypot(at[0] - v.x[i], at[2] - v.z[i]), door = doors.reduce((x, y) => (far(areas[y].center) < far(areas[x].center) ? y : x));
          // The wall with the loading door runs from north to south, and the house lies east of it.
          if (door !== 'dock' || v.x[i] > areas.dock.center[0]) wrong.push(`seed ${seed}, ${(t / 30).toFixed(0)} s: ${door} ${v.x[i].toFixed(1)}, ${v.z[i].toFixed(1)}`);
        }
      }
      if (g.s.time % 60 === 0) clear();
    }
  }
  assert.ok(groups >= 2 * seeds.length, `${groups} groups came`);
  assert.deepEqual(wrong, []);
});
