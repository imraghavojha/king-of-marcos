import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { areas } from '../../content/missions/08-command-performance/places.ts';
import { aboard, bus, cast, everybody, freed, stopped } from '../../content/missions/08-command-performance/show.ts';
import { current, full, hiding, hits, lit, rigs, silenced, spent, target } from '../../content/missions/08-command-performance/fight.ts';
import type { Mission } from '../../src/sim/mission.ts';
import definition from '../../content/missions/08-command-performance/index.ts';
import { common } from '../../src/client/stage/common.ts';
import { performance } from '../../src/client/stage/missions/08.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Button, type InputFrame, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

// What has to stay true of Command Performance. The lab says whether it can be finished, this says whether it is the same evening.
const mission: Mission = definition;
const level = await levelFor('08-command-performance');
function evening(act = '') {
  const s = new Session({ mission: '08-command-performance', seed: 3, act: act || undefined, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  s.do({ do: 'god', on: true });
  const g = s.game, c = g.runtime, heard: string[] = [];
  const step = (n: number, input: Partial<InputFrame> = {}, until = () => false) => {
    for (let i = 0; i < n && !until(); i++) {
      const p = g.s.players[0], { events } = s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0, ...input }]);
      for (const e of events as SimEvent[]) if (e.type === 'mission') heard.push(e.phase); else if (e.type === 'line') heard.push(e.id);
    }
  };
  const put = (at: Vec3) => s.do({ do: 'teleport', player: 0, to: at });
  return { s, g, c, heard, step, put };
}
test('a shot outside does not end the play, the first one in the hall gets applause, the second ends it', () => {
  const { c, heard, step, put } = evening();
  step(10);
  step(20, { buttons: Button.fire });
  assert.ok(!stopped(c), 'a shot on the bank ended the play');
  put(areas.balcony.center);
  step(120);
  assert.equal(c.id, 'play');
  step(1, { buttons: Button.fire });
  step(20);
  assert.ok(heard.includes('house/applause') && !stopped(c));
  step(100);
  step(1, { buttons: Button.fire });
  step(5);
  assert.ok(stopped(c) && (c.id as string) === 'herald');
});

test('in the coats, one of the four walks off after the other while the party stands in', () => {
  const { g, c, heard, step, put } = evening('play');
  step(5);
  g.runtime.activate(g.s.props.findIndex((p) => p.id === 'coats'));
  step(5);
  assert.ok(g.s.weaponsLowered);
  for (let i = 0; i < 40 && !freed(c); i++) { const h = c.person(cast.find((_, k) => c.counters['off/' + k] === undefined)!)!; put([h.position[0], h.position[1], h.position[2]]); step(15); }
  assert.ok(freed(c), 'somebody is still up there');
  assert.ok(!heard.includes('play/stops') || heard.indexOf('play/stops') > heard.lastIndexOf('cast/leaves'), 'the house noticed');
});

const him = (g: ReturnType<typeof evening>['g']) => { const v = g.s.army.view, i = v.id.indexOf(g.runtime.boss('herald')!.id); return { i, at: [v.x[i], v.y[i], v.z[i]] as Vec3 }; };
const near = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('he cannot leave a light empty: whoever stands at a machine calls him to its place, and it cannot be wasted', () => {
  const { g, c, heard, step, put } = evening('herald');
  step(30 * 8);
  assert.ok(heard.includes('mark/full') && heard.includes('house/applause'), 'nobody has shown them the rule');
  const [first] = rigs;
  assert.equal(current(c), first);
  put(first.hand);
  step(2);
  // Not before he stands in it, and then at once.
  assert.ok(!c.prop(first.prop)!.active);
  step(30 * 25, {}, () => full(c));
  assert.ok(full(c) && lit(c) === first && near(him(g).at, first.at) < 1.2, 'he did not come');
  step(2);
  assert.ok(c.prop(first.prop)!.active);
  g.runtime.activate(g.s.props.findIndex((p) => p.id === first.prop));
  step(60, {}, () => hits(c) > 0);
  assert.equal(hits(c), 1);
  assert.ok(spent(c, first.by));
});
test('the marker stays with one machine until it has been used, or until somebody walks up to another one', () => {
  const { c, step, put } = evening('herald');
  put(areas.balcony.center);
  step(30);
  const at = target(c);
  for (let i = 0; i < 30; i++) { step(90); assert.deepEqual(target(c), at); }
  put(rigs[2].hand);
  step(5);
  assert.deepEqual(target(c), rigs[2].hand);
  put(areas.balcony.center);
  step(30 * 30);
  assert.deepEqual(target(c), rigs[2].hand);
});
test('every one of the four machines wounds him, three wounds are enough, and his castle hides him in between', () => {
  for (const skip of [0, 1, 2, 3]) {
    const { g, c, heard, step, put } = evening('herald');
    step(30 * 10);
    const used = rigs.filter((_, i) => i !== skip);
    for (const [n, rig] of used.entries()) {
      step(30 * 60, {}, () => { for (let i = 0; i < g.s.army.view.count; i++) if (g.s.army.groups[g.s.army.group[i]] === 'company' && g.s.army.hp[i] > 0) c.retire(g.s.army.view.id[i]); return !hiding(c); });
      assert.ok(!hiding(c), 'the castle never went up');
      put(rig.hand);
      for (let i = 0; i < 30 * 40 && hits(c) === n; i++) { put(rig.hand); step(1); if (full(c) && c.prop(rig.prop)!.active) g.runtime.activate(g.s.props.findIndex((p) => p.id === rig.prop)); }
      assert.equal(hits(c), n + 1, rig.by + ' did not work');
      step(3);
      if (n < 2) assert.ok(hiding(c) || (c.id as string) !== 'herald');
    }
    assert.ok(silenced(c) && heard.includes('herald/silent'));
    assert.equal(c.id, 'bridge');
  }
});
test('nothing kills the first time: the first blow of the staff leaves everybody a quarter, and then he steps back', () => {
  const { g, c, s, step, put, heard } = evening('herald');
  const alone = () => { const { army: a } = g.s; for (let k = 0; k < a.view.count; k++) if (!a.boss[k] && a.hp[k] > 0) c.retire(a.view.id[k]); };
  step(30 * 10);
  s.do({ do: 'god', on: false });
  let raised = -1, struck = -1;
  for (let i = 0; i < 30 * 90 && struck < 0; i++) {
    alone();
    const { at } = him(g);
    put([at[0], at[1], at[2] + 1.3]);
    g.s.players[0].health = 40;
    step(1);
    if (raised < 0 && heard.includes('herald/first/staff')) raised = i;
    if (heard.includes('herald/blow/staff')) struck = i;
  }
  assert.ok(struck > 0, 'he never struck, so nothing has been shown: ' + [...new Set(heard)].join(' '));
  assert.ok((struck - raised) / 30 > 1.3, 'the first one came after ' + (struck - raised) / 30 + ' s');
  assert.equal(g.s.players[0].health, 25);
  // And then nothing for three seconds, wherever one stands.
  for (let i = 0; i < 90; i++) { alone(); step(1); }
  assert.ok(g.s.players[0].health >= 25 && heard.filter((h) => h === 'herald/tell/staff').length === 1);
});

test('nobody fetches the four, and they come anyway', () => {
  const { c, heard, step, put } = evening('bridge');
  put(areas.busStop.center);
  step(30 * 100, {}, () => everybody(c));
  assert.ok(everybody(c), 'aboard: ' + cast.filter((_, i) => aboard(c, i)).length);
  assert.ok(['That’s one.', 'Four. Get in, get in!'].every((l) => heard.includes(l)), 'the driver did not count');
  step(30 * 20, {}, () => heard.includes('complete'));
  assert.ok(heard.includes('complete'));
});

test('without its bus the evening finds another one', () => {
  const { c, heard, step, put } = evening('bridge');
  c.vehicle('bus')!.health = 0;
  put(areas.spare.center);
  step(30 * 130, {}, () => heard.includes('complete'));
  assert.ok(c.vehicle('second') && bus(c)?.tag === 'second');
  assert.ok(heard.includes('complete'));
});

test('every act has a finite picture, and every signal and prop a line in SIGNALS.md', () => {
  const list = readFileSync(new URL('../../content/missions/SIGNALS.md', import.meta.url), 'utf8').split('## 08 ·')[1].split('\n## ')[0], named = new Set([...list.matchAll(/^\| ([^ |]+) \|/gm)].map((m) => m[1]));
  const used = new Set((mission.props ?? []).map((p) => p.id));
  JSON.stringify(mission, (_k, v) => { if (v && typeof v === 'object' && typeof v.signal === 'string') used.add(v.signal); return v; });
  assert.deepEqual([...used].filter((s) => !named.has(s)), []);
  const people = [0, 1, 2, 3].map((i) => ({ id: 'cast' + i, kind: 'neighbour', mode: 'wait', position: [146, -33.67, 258], health: 100 }));
  for (const id of [...mission.acts!.map((a) => a.id), 'complete']) for (const cues of [[], [...named]]) {
    const s = { tick: 9000, players: [], people, vehicles: [{ id: 1, kind: 'bus', health: 100, position: [142, -36, 324], rotation: [0, 0.7, 0, 0.7] }], soldiers: { count: 0 }, objective: id === 'complete' ? null : { id, target: null, progress: 0 }, props: mission.props!.map((p) => ({ id: p.id, position: typeof p.at === 'string' ? mission.areas[p.at].center : p.at, active: true })) } as unknown as Snapshot;
    const f = new Timeline().read(mission, s, cues.map((phase) => ({ type: 'mission', id: mission.id, phase })));
    common(f, null, 1); performance(f);
    assert.equal(new Set(f.notes.map((n) => n.key)).size, f.notes.length, id);
    for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), id + ' ' + n.key);
  }
});
