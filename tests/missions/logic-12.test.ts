import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import mission from '../../content/missions/12-quiet-floor/index.ts';
import { blind } from '../../content/missions/12-quiet-floor/blind.ts';
import { slot } from '../../content/missions/12-quiet-floor/ears.ts';
import { fire, wayFire } from '../../content/missions/12-quiet-floor/fire.ts';
import { SHOES } from '../../content/missions/12-quiet-floor/life.ts';
import { areas } from '../../content/missions/12-quiet-floor/places.ts';
import { FIVE, STANDS } from '../../content/missions/12-quiet-floor/well.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { led } from '../../src/lab/adapter.ts';
import { wound } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { place, startAt } from '../../src/sim/start-at.ts';
import { person } from '../../tools/lab/person.ts';

// What the audit of the logic of 12 found (docs/evidence/codex/logic-m11-12.md), in the real house and with four players. One town for all of them.
const M = mission as unknown as Mission, built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const { levelFor } = await import('../../tools/lab/level.ts');
const roster = (['raghav', 'aadin', 'dhruv', 'mohit'] as const).map((character, id) => ({ id, character, name: '' }));
const g = built.skip ? (null as never) : new Game({ mission: M.id, seed: 1, players: roster }, (await levelFor(M.id))()), fresh = built.skip ? '' : g.save();
const heard: string[] = [];
const tick = (n: number) => { for (let k = 0; k < n; k++) for (const e of g.tick().events) heard.push(e.type === 'mission' ? (e.phase ?? '') : e.type === 'line' ? e.id : ''); };
const begin = (act: string) => { g.restore(fresh as never); (g as unknown as { restored: boolean }).restored = false; startAt(g, act); tick(2); heard.length = 0; };
const use = (id: string) => g.runtime.activate(g.s.props.findIndex((q) => q.id === id));
const kill = (...groups: string[]) => { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (groups.includes(a.groups[a.group[i]]) && a.hp[i] > 0) wound(g, i, 100000, [0, 0, 0], 'vehicle'); };
/** Goes on to this step of the fire without playing the ones before it. */
const reach = (id: string) => { g.s.acts.big = { ...g.s.acts.big!, step: M.acts!.find((a) => a.id === 'fire')!.big!.steps.findIndex((s) => s.id === id), since: g.s.time }; g.events.length = 0; fire(g.runtime); for (const e of g.events) heard.push(e.type === 'mission' ? (e.phase ?? '') : e.type === 'line' ? e.id : ''); };

test('door: a friend who waited at the cars does not end it for three who are still upstairs', built, () => {
  begin('door');
  place(g, 3, M.start as Vec3);
  tick(3);
  g.s.since = g.s.time - 3000;
  tick(3);
  assert.equal(g.runtime.id, 'door');
  // One of the three gets out through the door. Then it is over for all.
  use('exit');
  tick(1);
  g.s.used.push('switch');
  tick(2);
  place(g, 0, areas.bench.center);
  tick(2);
  g.s.counters.outside = g.s.time - 900;
  tick(2);
  assert.equal(g.runtime.id, 'names');
});
test('door: if the only one in the house is gone, nobody of those outside is sent in again', built, () => {
  begin('fire');
  for (let i = 1; i < 4; i++) place(g, i, M.starts![i] as Vec3);
  reach('pages');
  g.s.acts.big!.since = g.s.time - 300;
  g.leave(0);
  tick(6);
  assert.notEqual(g.runtime.id, 'fire');
  g.s.counters.outside = g.s.time - 900;
  tick(3);
  const ends = g.runtime.id;
  g.join(roster[0]);
  tick(1);
  assert.equal(ends, 'names');
});
test('the blind man hits nobody through a shelf', built, () => {
  begin('dark');
  const v = g.s.army.view, i = slot(g.runtime, 'blind'), p = g.s.players[0], w = g.world, y = FIVE;
  const clear = (x: number, z: number) => !w.blocked(x, y + 0.1, z, 0.32, 1.6) && Math.abs(w.groundHeight(x, z, y + 0.45) - y) < 0.12;
  let tried = 0;
  for (let x = -410; x < -396 && tried < 5; x += 0.25) for (let z = 32; z < 48 && tried < 5; z += 0.25) {
    if (!clear(x, z) || !clear(x, z + 2) || !w.covered(x, y + 1.3, z, x, y + 1.3, z + 2)) continue;
    tried++;
    [v.x[i], v.y[i], v.z[i]] = [x, y, z];
    p.position = [x, y, z + 2];
    p.velocity = [0.8, 0, 0];
    p.health = 100;
    g.events.length = 0;
    blind(g.runtime);
    for (let k = 0; k < 50; k++) { g.s.time++; p.velocity = [0, 0, 0]; [v.x[i], v.y[i], v.z[i]] = [x, y, z]; blind(g.runtime); }
    assert.equal(p.health, 100, `from ${[x, z]}`);
  }
  assert.ok(tried > 0, 'there is such a shelf');
});
test('the fire without anybody left: no voice out of nothing, and no sheet that nobody holds', built, () => {
  begin('fire');
  const scribes = ['copyists', 'novice/0', 'novice/1'], all = ['life/chest/0', 'life/chest/1', 'life/exam/0', 'life/chess/0', 'monk/reader', 'monk/rounds', 'monk/ink', 'monk/ringer', 'life/priest/0', 'monk/atlas', 'monk/tongues'];
  kill('blind', ...scribes, 'life/sleeper/0', ...all);
  for (const id of ['line', 'far', 'smoke', 'cane', 'sheet']) { reach(id); g.s.time += 150; fire(g.runtime); }
  for (const e of g.events) heard.push(e.type === 'line' ? e.id : e.type === 'mission' ? (e.phase ?? '') : '');
  for (const gone of ['Fire. Fire! FIRE!', 'Leave the ink! Take the books!', 'Hands on shoulders. Follow my cane.', 'I hear the porters. Jump!', 'fire/spread']) assert.ok(!heard.includes(gone), gone);
  // On five, and there is nobody to jump to: the stair.
  for (const p of g.s.players) p.position = [...STANDS.ledge[0]];
  const to = wayFire(g.runtime);
  assert.ok(Math.hypot(to[0] - STANDS.ledge[0][0], to[2] - STANDS.ledge[0][2]) > 15, 'sent to ' + to);
});
test('the fire: with the blind man and the porters alive they say it, and hold the sheet', built, () => {
  begin('fire');
  for (const id of ['line', 'smoke']) reach(id);
  assert.ok(heard.includes('Fire. Fire! FIRE!') && heard.includes('Hands on shoulders. Follow my cane.'), heard.join(' | '));
  // Killed after they had got hold of it: it does not hang in the air.
  g.s.counters['fire/spread'] = g.s.time;
  kill('life/chest/0', 'life/chest/1');
  reach('sheet');
  assert.ok(heard.includes('fire/drops') && !heard.includes('I hear the porters. Jump!'));
});
test('the door below cannot be pushed during the fire, and can after it', built, () => {
  begin('fire');
  assert.equal(use('breakIn'), false);
  assert.equal(use('exit'), false);
  begin('door');
  tick(2);
  assert.ok(g.runtime.prop('exit')!.active && g.runtime.prop('breakIn')!.active);
});
test('the alarm cable, cut while it rings, ends it', built, () => {
  begin('quiet');
  use('breakIn');
  tick(2);
  assert.ok(g.s.counters.pushed !== undefined && g.s.counters['door/open'] === undefined);
  use('cable');
  tick(1);
  assert.ok(g.s.counters['door/open'] !== undefined);
});
test('shoes: whoever presses takes off his own, and not those of the friend who stands nearer', built, () => {
  begin('quiet');
  place(g, 0, [SHOES[0] - 0.38, SHOES[1], SHOES[2]]);
  const user = g.s.players[1], near = g.s.players[0];
  assert.notEqual(near.id, user.id);
  for (let k = 0; k < 12 && !heard.some((h) => h.startsWith('life/shoes/')); k++) {
    const a = (k * Math.PI) / 6;
    place(g, 1, [SHOES[0] + 1.1 * Math.sin(a), SHOES[1], SHOES[2] + 1.1 * Math.cos(a)], a);
    for (const buttons of [0, Button.use]) { g.input(user.id, { seq: g.s.time + 1, buttons, moveX: 0, moveY: 0, yaw: a, pitch: 0, weaponSlot: 0 }); tick(1); }
  }
  assert.deepEqual(heard.filter((h) => h.startsWith('life/shoes/')), ['life/shoes/off/' + user.id]);
});
test('whoever stayed at the list all through the fire finds a way down by himself', built, () => {
  g.restore(fresh as never);
  (g as unknown as { restored: boolean }).restored = false;
  for (let i = 1; i < 4; i++) g.leave(i);
  startAt(g, 'door');
  tick(2);
  place(g, 0, STANDS.list[0]);
  const who = person(g, 5, 0);
  let t = 0, low = 100;
  for (let s = g.tick().snapshot as Snapshot; t < 75 * 30 && g.s.players[0].position[1] > FIVE - 1; t++) { g.input(0, { ...who.play(led(g, s)), seq: g.s.time + 1 }); s = g.tick().snapshot as Snapshot; low = Math.min(low, g.s.players[0].health); }
  assert.ok(g.s.players[0].position[1] < FIVE - 1 && low > 50, `after ${(t / 30).toFixed(0)} s at ${g.s.players[0].position.map((n) => n.toFixed(1))}, health ${low}`);
});
