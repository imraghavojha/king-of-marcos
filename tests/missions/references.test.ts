import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import type { Action, Mission } from '../../src/sim/index.ts';

const missions = await Promise.all(CAMPAIGN.map(loadMission));
function actions(m: Mission): Action[] {
  return [
    ...(m.setup ?? []),
    ...(m.props ?? []).flatMap((p) => p.actions),
    ...(m.acts ?? []).flatMap((a) => [
      ...(a.arrive ?? []),
      ...(a.settle ?? []),
      ...(a.beats ?? []).flatMap((b) => b.actions),
    ]),
    ...m.objectives.flatMap((o) => [
      ...(o.start ?? []),
      ...(o.finish ?? []),
      ...(o.triggers ?? []).flatMap((t) => t.actions),
      ...(o.phases ?? []).flatMap((p) => [...(p.enter ?? []), ...(p.blocked ?? []), ...(p.finish ?? [])]),
    ]),
  ];
}
for (const [i, m] of missions.entries())
  test(m.id + ' resolves all authored references', () => {
    assert.equal(m.id, CAMPAIGN[i]);
    // A mission is a chain of objectives or of acts, and `goto` leads to either.
    const steps = [...m.objectives, ...(m.acts ?? [])].map((o) => o.id), ids = new Set(steps);
    assert.equal(ids.size, steps.length);
    const phases = new Set(m.objectives.flatMap((o) => o.phases?.map((p) => p.id) ?? []));
    const props = new Set(m.props?.map((p) => p.id));
    assert.equal(props.size, m.props?.length ?? 0);
    const area = (name?: string) => {
      if (name) assert.ok(m.areas[name], name);
    };
    const edge = (id?: string) => {
      if (id) assert.ok(ids.has(id) || id === 'complete', id);
    };
    const all = actions(m);
    for (const o of m.objectives) {
      assert.ok(o.id.trim().split(/\s+/).length <= 5, o.id);
      edge(o.next);
      edge(o.failTo);
      area(o.area);
      if (o.vehicle) assert.ok(all.some((a) => 'vehicle' in a && a.tag === o.vehicle));
      for (const t of o.triggers ?? []) {
        area(t.enter);
        if (t.used) assert.ok(props.has(t.used));
        if (t.phase) assert.ok(phases.has(t.phase));
      }
    }
    for (const p of m.props ?? []) {
      area(p.bossIn);
      if (typeof p.at === 'string') area(p.at);
      // `nobody` is no phase on purpose: the thing begins put away, and the mission brings it out itself.
      if (p.phase && p.phase !== 'nobody') assert.ok(phases.has(p.phase), p.id + ': ' + p.phase);
    }
    for (const a of all) {
      const mark = 'spawn' in a ? a.spawn.at : 'blast' in a ? a.blast : 'at' in a ? a.at : undefined;
      if (typeof mark === 'string') area(mark);
      if ('turnBoss' in a && typeof a.toward === 'string') area(a.toward);
      if ('goto' in a) edge(a.goto);
      if ('setProp' in a) assert.ok(props.has(a.setProp));
      if ('line' in a) assert.ok(a.speaker && a.line);
    }
  });
