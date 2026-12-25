import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { exploreId, PLACES, readExplore } from '../../content/missions/explore.ts';
import { loadMission } from '../../content/missions/index.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { isMissionId } from '../../server/guard.ts';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';

test('an id says where, when and in what weather', () => {
  assert.equal(PLACES.length, 8);
  assert.deepEqual(readExplore('explore:hill,14.5,fog'), { area: 'hill', hour: 14.5, weather: 'fog' });
  assert.deepEqual(readExplore('explore:arba'), { area: 'arba', hour: 10, weather: 'clear' });
  for (const { id } of PLACES) {
    const all = { area: id, hour: 6.25, weather: 'rain' as const };
    assert.deepEqual(readExplore(exploreId(all)), all);
    assert.ok(isMissionId(exploreId(all)), 'the server lets it in');
  }
  for (const bad of ['explore:', 'explore:moon', 'explore:hill,24', 'explore:hill,9,sunny', 'explore:constructor', 'explore:hill,9,fog,x', 'explore:hill,-1', '../hill']) {
    assert.equal(readExplore(bad), null, bad);
    assert.ok(!isMissionId(bad), bad);
  }
});

test('every place is a mission without an end, and everybody gets the same one', async () => {
  for (const { id } of PLACES) {
    const m = await loadMission(`explore:${id},9,clear`);
    assert.deepEqual(JSON.stringify(await missionFor(`explore:${id},9,clear`)), JSON.stringify(m));
    assert.equal(m.acts!.length, 1);
    assert.equal(m.id, `explore:${id},9,clear`);
  }
  await assert.rejects(() => loadMission('explore:moon'));
});

test('on the real hill: ground, people, cars, and an hour that passes', { skip: existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { level } = await import('./m1/level.ts'),
    mission = await loadMission('explore:hill,14.5,fog');
  const g = new Game(
    { mission: mission.id, seed: 5, difficulty: 'easy', players: [0, 1].map((id) => ({ id, character: 'raghav' as const, name: '' })) },
    { mission, ...level(mission) },
  );
  const v = g.s.army.view;
  assert.ok(v.count > 200, v.count + ' men');
  assert.ok(g.s.vehicles.length >= 5, g.s.vehicles.length + ' cars');
  for (const p of g.s.players) assert.ok(g.land.near(p.position, 1) >= 0 && !g.world.blocked(...p.position, 0.3, 1.7));
  for (const c of g.s.vehicles) assert.ok(g.land.near(c.position, 2) >= 0);
  for (let t = 0; t < 300; t++) g.tick();
  assert.ok(Math.abs(g.s.hour! - 14.6) < 0.01);
  assert.equal(g.s.weather, 'fog');
  assert.equal(g.s.objective?.target, null);
  // Clear everything around, go away, and life returns.
  const alive = () => g.runtime.alive(),
    before = alive();
  for (let i = 0; i < v.count; i++) if (i % 2) wound(g, i, 999, [0, 0, 0], 'bullet');
  // Those who had found no place yet when the game began would come in any case. Without them only new ones count.
  g.s.acts.pending.length = 0;
  const less = alive();
  // About forty men a minute. In sixty games of four minutes 125 to 206 came, and 3 to 6 where the streets do not fill up.
  let came = 0,
    last = less;
  for (let t = 0; t < 7200; t++) {
    for (const p of g.s.players) p.health = 100;
    g.tick();
    came += Math.max(0, alive() - last);
    last = alive();
  }
  assert.ok(came > (before - less) * 0.25, `${before}, ${less}, then ${came} came`);
});
