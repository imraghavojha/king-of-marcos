import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { areas } from '../../content/missions/08-command-performance/places.ts';
import { aboard, bus, cast, everybody, freed, hits, stopped } from '../../content/missions/08-command-performance/show.ts';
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
/** Bends the Herald's walk to a mark, as a player on the stage would. */
const lead = (g: ReturnType<typeof evening>['g'], at: Vec3) => { const m = g.s.counters; m['h/x'] = at[0]; m['h/z'] = at[2]; m['h/there'] = g.s.time; };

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

test('lead does nothing to the Herald, each machine hurts him once, and he is quiet after four', () => {
  const { g, c, heard, step, put } = evening('herald');
  step(60);
  const boss = g.s.army.view.id.indexOf(c.boss('herald')!.id);
  g.s.army.hp[boss] -= 900;
  step(2);
  assert.ok(heard.includes('herald/parry') && hits(c) === 0);
  put(areas.westDoor.center);
  const pull = (prop: string, at: Vec3, seconds = 6) => { step(170); lead(g, at); step(2); lead(g, at); g.runtime.activate(g.s.props.findIndex((p) => p.id === prop)); for (let i = 0; i < seconds * 30; i++) { if (i < 40) lead(g, at); step(1); } };
  pull('rig/deck', areas.lectern.center);
  assert.equal(hits(c), 1);
  pull('rig/deck', areas.lectern.center);
  assert.equal(hits(c), 1, 'he fell for the same thing twice');
  assert.ok(heard.includes('herald/dodge'));
  pull('lever', areas.trapEast.center);
  assert.equal(hits(c), 2);
  pull('fly/0', areas.fly0.center);
  assert.equal(hits(c), 3);
  pull('rig/swing', areas.fly2.center);
  assert.equal(hits(c), 4);
  assert.equal(c.id, 'bridge');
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
    const s = { tick: 9000, players: [], people, vehicles: [{ id: 1, kind: 'bus', health: 100, position: [163, -36, 325], rotation: [0, 0.7, 0, 0.7] }], soldiers: { count: 0 }, objective: id === 'complete' ? null : { id, target: null, progress: 0 }, props: mission.props!.map((p) => ({ id: p.id, position: typeof p.at === 'string' ? mission.areas[p.at].center : p.at, active: true })) } as unknown as Snapshot;
    const f = new Timeline().read(mission, s, cues.map((phase) => ({ type: 'mission', id: mission.id, phase })));
    common(f, null, 1); performance(f);
    assert.equal(new Set(f.notes.map((n) => n.key)).size, f.notes.length, id);
    for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), id + ' ' + n.key);
  }
});
