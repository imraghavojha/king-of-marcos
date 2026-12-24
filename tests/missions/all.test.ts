import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { TITLES } from '../../content/missions/titles.ts';
import { Game, type Action, type Mission } from '../../src/sim/index.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';

// What must hold for every mission, whoever wrote it. Whether it can be finished, and by whom, is the lab's business.
const missions = await Promise.all(CAMPAIGN.map(loadMission));

/** Every list of actions that is written down. Those made by functions are only seen by playing. */
function actions(m: Mission): Action[] {
  const objectives = m.objectives.flatMap((o) => [
    ...(o.start ?? []),
    ...(o.finish ?? []),
    ...(o.triggers ?? []).flatMap((t) => t.actions),
    ...(o.phases ?? []).flatMap((p) => [...(p.enter ?? []), ...(p.blocked ?? []), ...(p.finish ?? [])]),
  ]);
  const acts = (m.acts ?? []).flatMap((a) => [...(a.arrive ?? []), ...(a.settle ?? []), ...(a.beats ?? []).flatMap((b) => b.actions)]);
  return [...(m.setup ?? []), ...(m.props ?? []).flatMap((p) => p.actions), ...objectives, ...acts];
}
for (const [i, m] of missions.entries()) {
  test(m.id + ' uses only names that exist', () => {
    assert.equal(m.id, CAMPAIGN[i]);
    assert.ok(TITLES[m.id], 'no title');
    assert.ok(!!m.acts?.length !== !!m.objectives.length, 'acts or objectives, not both');
    const all = actions(m),
      place = (at: unknown, what: string) => {
        if (typeof at === 'string') assert.ok(m.areas[at], `${what}: no area ${at}`);
      },
      props = new Set(m.props?.map((p) => p.id)),
      steps = new Set([...m.objectives.map((o) => o.id), ...(m.acts ?? []).map((a) => a.id), 'complete']);
    for (const p of m.props ?? []) place(p.at, p.id);
    for (const a of all) {
      if ('setProp' in a) assert.ok(props.has(a.setProp), 'no prop ' + a.setProp);
      if ('goto' in a) assert.ok(steps.has(a.goto), 'nowhere to go: ' + a.goto);
      if ('spawn' in a) place(a.spawn.at, 'spawn');
      if ('blast' in a) place(a.blast, 'blast');
      for (const key of ['at', 'from', 'hideAt', 'to', 'toward'] as const) if (key in a) place((a as Record<string, unknown>)[key], key);
    }
    for (const o of m.objectives) for (const id of [o.next, o.failTo]) if (id) assert.ok(steps.has(id), id);
  });
  if (!m.acts) continue;
  test(m.id + ' stands on ground that can be walked on', { skip: existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const level = (await levelFor(m.id))(),
      players = [{ id: 0, character: 'raghav' as const, name: '' }];
    // The names of areas, the length of goals and the ids of acts are checked by the game itself while it loads.
    const g = new Game({ mission: m.id, seed: 1, players }, level);
    assert.deepEqual(problems(g), []);
    assert.ok(g.land.near(g.s.players[0].position, 3) >= 0, 'the players do not begin on the map');
    for (let t = 0; t < 90; t++) g.tick();
    assert.equal(g.s.objective?.act, 0, 'the first act is over after three seconds');
  });
}
