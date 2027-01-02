import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import mission from '../../content/missions/16-first-day/index.ts';
import { ALL, king as kingBeat } from '../../content/missions/16-first-day/king.ts';
import { slots } from '../../content/missions/16-first-day/night.ts';
import { areas, bays, CLASS, corridorStarts, ROOF_SEAT, ROUND, THEIRS } from '../../content/missions/16-first-day/places.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { shoot } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';

// What the audit of the logic of 16 found (docs/evidence/codex/logic-m15-16.md), in the real town and with four players. One town for all of them.
const built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const { levelFor } = await import('../../tools/lab/level.ts');
const member = (id: number) => ({ id, character: (['raghav', 'aadin', 'dhruv', 'mohit'] as const)[id], name: '' });
const g = built.skip ? (null as never) : new Game({ mission: mission.id ?? '16-first-day', seed: 1, players: [0, 1, 2, 3].map(member) }, (await levelFor('16-first-day'))());
const fresh = built.skip ? (null as never) : g.save();
let heard: string[] = [];
const tick = (n = 1) => { for (let k = 0; k < n; k++) for (const e of g.tick().events) heard.push(e.type === 'mission' ? (e.phase ?? '') : e.type === 'line' ? e.id : ''); };
const begin = (act: string, runs = true) => { for (const k of [0, 1, 2, 3]) if (g.playerIndex(k) < 0) g.join(member(k)); g.restore(fresh); startAt(g, act); if (runs) tick(); heard = []; };
const here = (i: number, at: Vec3) => { g.s.players[i].position = [...at]; g.s.players[i].velocity = [0, 0, 0]; };
const input = (i: number, buttons: number, yaw = 0) => g.input(g.s.players[i].id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons });
const prop = (id: string) => g.runtime.prop(id)!;
const ROOF = 23.22, BY_ROPE: Vec3 = [-12.6, ROOF, -9.65];
/** On the roof before he sets out on his round, so he is up there as well, and he has asked. */
const asked = () => { begin('king', false); here(0, [-9.3, ROOF, -9.65]); tick(); g.s.counters.met = g.s.time - 27 * 30; tick(2); assert.ok(prop('rope').active && prop('bench').active, 'both are offered'); heard = []; };

test('the rope: helping up a friend who lies beside it chooses nothing, taking it does', built, () => {
  asked();
  here(0, [-11.7, ROOF, -9.65]);
  here(1, [-10.6, ROOF, -9.65]);
  Object.assign(g.s.players[1], { health: 0, stance: 'downed' });
  g.s.kit[1].bleed = 400;
  for (let k = 0; k < 12; k++) { input(0, Button.use, -Math.PI / 2); tick(); }
  assert.deepEqual(g.s.kit[0].grip, ['player', 1], 'he helps');
  assert.equal(g.s.counters['said/hand'], undefined);
  assert.ok(prop('bench').active && !heard.includes('sky/arrows-rise'));
  // A key pressed at nothing is no answer either.
  asked();
  here(0, [-15.89, ROOF, -9.65]);
  input(0, Button.use, Math.PI / 2);
  tick(3);
  assert.equal(g.s.counters['said/hand'], undefined);
  asked();
  here(0, BY_ROPE);
  for (let k = 0; k < 20 && g.s.counters['said/hand'] === undefined; k++) { input(0, k % 2 ? Button.use : 0, k < 10 ? Math.PI / 2 : -Math.PI / 2); tick(); }
  assert.ok(g.s.counters['said/hand'] !== undefined && heard.includes('sky/arrows-rise'), 'the rope itself');
});
test('the bench: not beside a dead man, and not once the others pull', built, () => {
  asked();
  g.s.army.hp[slots(g.runtime, 'king')[0]] = 0;
  tick(2);
  assert.equal(prop('bench').active, false);
  assert.ok(prop('rope').active);
  asked();
  g.s.counters.pull = 1;
  tick(2);
  assert.equal(prop('bench').active, false);
});
test('the king is through the sky: the task stays done while somebody still holds the rope', built, () => {
  asked();
  here(0, BY_ROPE);
  g.s.used.push('rope');
  input(0, Button.use);
  tick();
  Object.assign(g.s.counters, { pull: ALL + 1, above: g.s.time, leaves: g.s.time - 425 });
  for (let k = 0; k < 3; k++) { input(0, Button.use); tick(); assert.equal(g.s.objective!.progress, 1); assert.equal(g.s.objective!.goal, ''); }
});
test('two who pull faster than he climbs: he still crosses the roof first', built, () => {
  begin('king');
  const a = g.s.army, k = slots(g.runtime, 'king')[0], path: Vec3[] = [...ROUND, areas.ladder.center as Vec3];
  [a.view.x[k], a.view.y[k], a.view.z[k]] = path.at(-1)!;
  Object.assign(g.s.counters, { round: path.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - path[i][0], p[2] - path[i][2]), 0) - 0.01, met: 1, 'king/lays/0': 1, 'king/lays/1': 1, 'king/lays/2': 1 });
  g.s.time = 1200;
  here(0, [-13.6, ROOF, -9.65]);
  here(1, [-11.6, ROOF, -9.65]);
  tick();
  g.s.used.push('rope');
  for (const p of g.s.players.slice(0, 2)) p.motion!.buttons = Button.use;
  for (let j = 0; j < 1500 && g.s.counters.leaves === undefined; j++) { g.s.time++; kingBeat(g.runtime, {}); }
  assert.ok(g.s.counters.leaves !== undefined && g.s.counters.above !== undefined && g.s.counters.leaves >= g.s.counters.above);
  assert.ok(Math.hypot(a.view.x[k] - areas.king.center[0], a.view.z[k] - areas.king.center[2]) < 3, `he leaves from ${a.view.x[k]}, ${a.view.z[k]}`);
});
test('with everybody below he asks first, and the ladder is called out later', built, () => {
  begin('king');
  Object.assign(g.s.counters, { round: 1000, asked: g.s.time });
  heard = [];
  tick(3);
  assert.equal(g.s.counters['said/roofLadder'], undefined);
  g.s.counters.asked = g.s.time - 6 * 30;
  tick(2);
  assert.ok(g.s.counters['said/roofLadder'] !== undefined);
});
test('a bay of the stockade that is shot out is told to the picture at once, and the gate opens it all', built, () => {
  begin('quad');
  const w = g.world, base = w.panelBase(THEIRS)!, hit = (k: number, way = 1) => { const [x, y, z] = w.boxes[base + k].panel.center; for (let n = 0; n < 12 && w.hp[base + k] > 0; n++) shoot(g, 'battleRifle', [x - 3 * way, y, z], [way, 0, 0], 0); assert.equal(w.hp[base + k], 0); };
  hit(6);
  tick();
  assert.ok(heard.includes('stockade/bay/6') && !heard.includes('stockade/falls'));
  assert.equal(heard.filter((h) => h.startsWith('stockade/bay/')).length, 1);
  // The gate is drawn in front of the middle one.
  assert.ok(Math.abs(bays[4].at[2] - areas.bar.center[2]) < 1);
  // From inside: on the side of the field the boards of the gate stand before it.
  hit(4, -1);
  tick();
  assert.ok(heard.includes('stockade/falls') && !prop('bar').active);
  const [x, , z] = w.boxes[base + 4].panel.center;
  for (let k = 0; k < 13; k++) { const X = x - 1.5 + 0.25 * k; assert.ok(!w.blocked(X, w.groundHeight(X, z, -6.5) + 0.05, z, 0.31, 1.7), 'the way through at ' + X); }
});
test('nobody says to turn round an engine that lies in pieces', built, () => {
  for (const whole of [true, false]) {
    begin('quad');
    assert.ok(g.s.army.hp[slots(g.runtime, 'gun')[0]] > 0);
    if (!whole) g.s.army.hp[slots(g.runtime, 'gun')[0]] = 0;
    here(0, areas.engine.center as Vec3);
    for (let k = 0; k < 20; k++) { g.s.time += 30; here(0, areas.engine.center as Vec3); g.s.players[0].health = 100; tick(); }
    assert.equal(heard.includes('That thing throws a piano. Turn it around.'), whole, whole ? 'it stands' : 'it is a wreck');
  }
});
test('the four small scenes of the Quad keep their people through the breach', built, () => {
  begin('wall');
  g.s.time = 9;
  enterAct(g, 1);
  tick(25);
  const groups = ['lesson', 'chess', 'english', 'relief'], there = () => groups.map((id) => g.runtime.alive('life/' + id));
  assert.ok(there().every((n) => n > 0), 'in the breach ' + there());
  enterAct(g, 2);
  tick(12);
  assert.ok(there().every((n) => n > 0), 'on the Quad ' + there());
});
test('bench: whoever presses two steps away walks up to it, and sits although the key is up again', built, () => {
  begin('king');
  for (let t = 0; t < 100 * 30 && !g.runtime.prop('bench')!.active; t++) { here(0, [areas.bench.center[0] + 1.5, areas.bench.center[1], areas.bench.center[2]]); tick(); }
  const p = g.s.players[0];
  here(0, [areas.bench.center[0] + 1.5, areas.bench.center[1], areas.bench.center[2]]);
  const yaw = Math.PI / 2;
  for (const buttons of [Button.use, 0]) { g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: -0.3, weaponSlot: 0, buttons }); tick(); }
  for (let t = 0; t < 45 && g.s.counters.sits === undefined; t++) tick();
  assert.ok(g.s.counters.sits !== undefined, 'he never gets there');
  assert.ok(Math.hypot(p.position[0] - ROOF_SEAT.origin[0], p.position[2] - ROOF_SEAT.origin[2]) < 0.3, 'nobody sits at ' + p.position);
});
test('class: the chair is for him who pressed, nobody sits there wounded, and nobody shares one', built, () => {
  begin('class');
  assert.equal(corridorStarts.length, 4);
  corridorStarts.forEach((p, k) => assert.ok(Math.abs(g.world.groundHeight(p[0], p[2], p[1] + 0.65) - p[1]) < 0.1 && !g.world.blocked(p[0], p[1] + 0.06, p[2], 0.28, 1.6), 'start ' + k));
  g.s.time = 222;
  tick();
  const seat = g.point('seat'), chairs = [CLASS.own, ...CLASS.crew], on = (i: number) => chairs.findIndex((q) => Math.hypot(q[0] - g.s.players[i].position[0], q[2] - g.s.players[i].position[2]) < 0.3);
  here(0, seat);
  Object.assign(g.s.players[0], { health: 0, stance: 'downed' });
  g.s.kit[0].bleed = 400;
  here(1, [seat[0] - 1.15, seat[1], seat[2]]);
  g.runtime.activate(g.s.props.findIndex((q) => q.id === 'seat'));
  tick(2);
  assert.equal(on(1), 0, 'the one on his feet');
  const all = () => g.s.players.map((_, i) => on(i));
  assert.deepEqual(all().sort(), [0, 1, 2, 3]);
  for (const p of g.s.players) assert.ok(p.health > 0 && p.stance !== 'downed');
  assert.ok(g.s.kit.every((k) => !k.bleed));
  // One goes, and comes back while it goes on.
  g.leave(0);
  tick();
  g.join(member(0));
  tick(2);
  assert.deepEqual(all().sort(), [0, 1, 2, 3], 'after he came back');
});
