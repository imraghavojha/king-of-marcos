// Ten small situations in mission 1, content/missions/01-quiet-hours/life.ts. Each runs without a player, each way of meeting
// it ends, it is the same after a restore, and somebody who joins late sees what the others see.
import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import * as life from '../../content/missions/01-quiet-hours/life.ts';
import { quietHours } from '../../src/client/stage/missions/01.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Button } from '../../src/shared/types.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { level } from './m1/level.ts';

const M = mission as unknown as Mission, L = level(M), FAR: Vec3 = [3519, -25.36, -292];
interface Run { g: Game; snap: Snapshot; heard: string[]; events: SimEvent[]; frames: Map<string, string> }
function start(players = 1, act = 'home'): Run {
  const g = new Game({ mission: M.id, seed: 3, players: CHARACTERS.slice(0, players).map((character, id) => ({ id, character, name: character })) }, { mission: M, ...L, capacity: 3000 });
  const r: Run = { g, snap: g.tick().snapshot, heard: [], events: [], frames: new Map() };
  if (act !== 'home') { g.runtime.act({ goto: act }); tick(r, 0.2); }
  return r;
}
/** Everybody is held in his place, unless he moves. `buttons` are those of the first. */
function tick(r: Run, seconds: number, at: Vec3[] = [], buttons = 0, yaw = 0, moveY = 0, pitch = 0) {
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    r.g.s.players.forEach((p, n) => { if (at[n] && !(n === 0 && moveY)) p.position = [...at[n]]; r.g.input(n, { seq: r.g.s.time + 1, moveX: 0, moveY: n ? 0 : moveY, yaw, pitch, buttons: n ? 0 : buttons, weaponSlot: 0 }); });
    const out = r.g.tick(); r.snap = out.snapshot; r.events.push(...out.events);
    for (const e of out.events) if (e.type === 'mission') r.heard.push(e.phase);
  }
}
const men = (r: Run, id: string) => { const a = r.g.s.army; return [...Array(a.view.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'life/' + id); };
const said = (r: Run, what: string) => r.heard.filter((h) => h === 'life/' + what).length;
const act = (r: Run) => r.snap.objective?.id;
/** What is drawn of the ten, for somebody who has seen everything (`line`) or has just come (a new one). */
const drawn = (r: Run, line = new Timeline()) => { const f = line.read(M, r.snap, []); quietHours(f); return f.notes.filter((n) => n.key.startsWith('life/')); };
const note = (r: Run, key: string) => drawn(r).find((n) => n.key === 'life/' + key);
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const from = (at: Vec3, dx: number, dz: number, up = 0): Vec3 => [at[0] + dx, at[1] + up, at[2] + dz];
const { two } = life, GALLERY = two(8.0, -19.95, 2), LANDING = two(-10.8, 9.6, 2), HALL = two(14.05, -9.6, 2), STAIR = two(-4.6, 10.2);
/** One shot, whatever he has in his hands. */
const shoot = (r: Run, at: Vec3) => { const k = r.g.s.kit[0]; if (!k.guns.length) { k.guns.push('pistol'); k.clips.push(9); k.spare.push(30); } for (let i = 0; i < 12 && !r.events.some((e) => e.type === 'shot'); i++) tick(r, 0.1, [at], i % 2 ? 0 : Button.fire, 0, 0, 1.2); assert.ok(r.events.some((e) => e.type === 'shot'), 'nobody has fired'); };
const poses = (r: Run, id: string) => men(r, id).map((i) => { const v = r.g.s.army.view; return [v.anim[i], v.pose[i], v.x[i].toFixed(3), v.z[i].toFixed(3)]; });

test('home: all of it goes on without anybody, and nobody is told anything or hurt', () => {
  const r = start(), anims = new Map<string, Set<number>>(), folk = new Map<string, Set<string>>(), line = new Timeline();
  for (let i = 0; i < 100 * 5 && act(r) === 'home'; i++) {
    tick(r, 0.2, [FAR]);
    for (const id of ['car', 'sleeper']) for (const m of men(r, id)) (anims.get(id) ?? anims.set(id, new Set()).get(id)!).add(r.g.s.army.view.anim[m]);
    for (const n of drawn(r, line)) if (n.model === 'actor') (folk.get(n.key) ?? folk.set(n.key, new Set()).get(n.key)!).add(n.pose!);
  }
  assert.equal(act(r), 'home');
  assert.equal(men(r, 'car').length, 3); assert.equal(men(r, 'sleeper').length, 1);
  assert.ok(anims.get('car')!.size >= 4, 'the men at the cars did only ' + anims.get('car')!.size);
  assert.ok(said(r, 'car/chirps') >= 2, 'no car has answered');
  for (const who of ['life/socks', 'life/back', 'life/front']) assert.ok((folk.get(who)?.size ?? 0) >= 3, `${who}: ${[...(folk.get(who) ?? [])]}`);
  assert.ok(!r.heard.some((h) => /^life\/.*\/spoiled$/.test(h)), 'something ended by itself');
  assert.ok(!Object.keys(r.g.s.counters).some((k) => k.startsWith('found/') && r.heard.includes('life/' + k)));
});
test('cars: the key calls all three away, twice, and whoever comes close or shoots is alone', () => {
  const r = start(); tick(r, 1, [GALLERY]);
  // Watched from above.
  tick(r, 14, [GALLERY]); assert.equal(said(r, 'car/spoiled'), 0);
  const before = men(r, 'car').map((i) => flat([r.g.s.army.view.x[i], 0, r.g.s.army.view.z[i]], life.CARS[2]));
  assert.ok(before.every((d) => d > 7));
  for (let n = 1; n <= 2; n++) {
    tick(r, 0.2, [GALLERY], Button.use); tick(r, 14.5, [GALLERY]);
    assert.equal(said(r, 'car'), n, 'the key does not work');
    assert.ok(men(r, 'car').every((i) => flat([r.g.s.army.view.x[i], 0, r.g.s.army.view.z[i]], life.CARS[2]) < 5.2), 'they did not all go');
    tick(r, 34, [GALLERY]);
    assert.ok(men(r, 'car').every((i) => flat([r.g.s.army.view.x[i], 0, r.g.s.army.view.z[i]], life.CARS[2]) > 6), 'they did not come back');
  }
  assert.equal(r.g.s.counters['found/car'], undefined);
  for (const how of ['close', 'shot'] as const) {
    const q = start(), at = from(life.CARS[0], -5.2, -4.2);
    if (how === 'close') tick(q, 1, [at]); else { tick(q, 1, [from(life.CARS[0], 14, 14)]); shoot(q, from(life.CARS[0], 14, 14)); }
    tick(q, 0.2);
    assert.equal(said(q, 'car/spoiled'), 1, how);
    tick(q, 14, [FAR]);
    assert.equal(men(q, 'car').length, 0, how + ': somebody still stands there');
  }
});
test('sleeper: whoever creeps gets past him, whoever runs does not, and a noise ends it', () => {
  const past = (buttons: number, seconds: number) => {
    const r = start(); tick(r, 3, [STAIR]);
    r.g.s.players[0].position = [...two(-4.6, 10.4)];
    // Up the passage: that is along +y in the building.
    const d = [two(0, 1)[0] - two(0, 0)[0], two(0, 1)[2] - two(0, 0)[2]];
    tick(r, seconds, [], buttons, Math.atan2(-d[0], -d[1]), 1);
    return r;
  };
  const low = past(Button.crouch, 7), high = past(Button.sprint, 1.4);
  assert.ok(flat(low.g.s.players[0].position, STAIR) > 5, 'he did not get far: ' + low.g.s.players[0].position);
  assert.equal(said(low, 'sleeper/spoiled'), 0); assert.equal(men(low, 'sleeper').length, 1);
  assert.equal(said(high, 'sleeper/stirs'), 1); assert.equal(said(high, 'sleeper/spoiled'), 1);
  tick(high, 12, [FAR]); assert.equal(men(high, 'sleeper').length, 0); assert.equal(note(high, 'socks'), undefined);
  // The one in socks stands still while he stirs.
  const q = start(); tick(q, 8, [FAR]); q.g.runtime.act({ signal: 'life/sleeper/stirs' }); tick(q, 1, [FAR]);
  const a = note(q, 'socks')!; tick(q, 0.6, [FAR]); const b = note(q, 'socks')!;
  assert.equal(a.pose, 'cower'); assert.deepEqual(a.position, b.position); tick(q, 4, [FAR]);
  assert.notDeepEqual(note(q, 'socks')!.position, a.position);
  const s = start(); tick(s, 1, [two(4, 9.8)]); shoot(s, two(4, 9.8)); tick(s, 0.2); assert.equal(said(s, 'sleeper/spoiled'), 1);
});
test('monitor: one word upstairs, and he leaves his stairs, rocks an empty pram, and sleeps again', () => {
  const r = start(2), v = r.g.s.army.view; tick(r, 2, [LANDING, FAR]);
  const bars = () => drawn(r).filter((n) => n.key.startsWith('life/bar')).length;
  let most = 0; for (let i = 0; i < 20; i++) { tick(r, 0.2, [LANDING, FAR]); most = Math.max(most, bars()); } assert.ok(most >= 2 && most <= 3, 'his breath: ' + most);
  tick(r, 0.2, [LANDING, FAR], Button.use); assert.equal(said(r, 'monitor'), 1, 'it cannot be used');
  tick(r, 12, [LANDING, FAR]);
  const [i] = men(r, 'sleeper'), at = (): Vec3 => [v.x[i], v.y[i], v.z[i]];
  assert.ok(flat(at(), life.PRAM) < 1.6, 'he is not at the pram but ' + flat(at(), life.PRAM).toFixed(1) + ' m from it');
  tick(r, 22, [LANDING, FAR]); assert.ok(flat(at(), life.SLEEPER) < 0.4, 'he did not come back');
  assert.equal(said(r, 'sleeper/spoiled'), 0);
  // The other one runs past down there: up here one sees it.
  r.g.s.players[1].velocity = [4, 0, 0]; r.g.s.players[1].position = [...STAIR]; r.snap = { ...r.snap, players: r.g.s.players }; assert.equal(bars(), 5);
});
test('door: held for three seconds they are through, let go too early they are not, and a shot shuts it', () => {
  const r = start(); tick(r, 25, [HALL]); assert.equal(said(r, 'door/through'), 0); assert.equal(said(r, 'door/open'), 0);
  tick(r, 3, [HALL], Button.use); assert.equal(said(r, 'door/open'), 1, 'it cannot be held'); assert.equal(said(r, 'door/through'), 1);
  const chair = () => note(r, 'grannyChair')!.position, was = chair(); tick(r, 12, [GALLERY]); assert.ok(flat(chair(), was) > 8);
  tick(r, 24, [GALLERY]); assert.ok(flat(chair(), two(6.3, -19.35, 2)) < 0.3, 'she is not on the gallery'); assert.equal(r.g.s.props.find((p) => p.id === 'life/door')!.active, false);
  const q = start(); tick(q, 2, [HALL]); shoot(q, HALL); tick(q, 1, [HALL]); assert.equal(said(q, 'door/spoiled'), 1); assert.ok(note(q, 'granny')); tick(q, 5, [HALL]); assert.equal(note(q, 'granny'), undefined); assert.ok(Math.abs(note(q, 'leaf')!.yaw! - life.YAW2 - Math.PI) < 0.02, 'the door stands open');
  tick(q, 3, [HALL], Button.use); assert.equal(said(q, 'door/through'), 0);
});
test('home: the same after a restore, and the same for somebody who joins late', () => {
  const r = start(2), line = new Timeline(), all = () => [...poses(r, 'car'), ...poses(r, 'sleeper')];
  const go = () => { for (let i = 0; i < 90; i++) { tick(r, 0.2, [i > 20 ? GALLERY : HALL, LANDING], i < 14 || i === 40 ? Button.use : 0); drawn(r, line); } };
  tick(r, 5, [HALL, LANDING]);
  const save = r.g.save(); go();
  const once = all(), first = drawn(r, line), late = drawn(r);
  assert.ok(said(r, 'door/through') && said(r, 'car')); assert.equal(once.length, 4); assert.ok(first.length > 25);
  assert.deepEqual(late, first, 'somebody who joins late sees something else');
  r.g.restore(save); go();
  assert.deepEqual(all(), once); assert.deepEqual(drawn(r), first);
});
test('the run: nobody of these is left, nothing is drawn, nothing can be used', () => {
  const r = start(); tick(r, 1, [FAR]); r.g.runtime.act({ goto: 'run' }); tick(r, 0.2, [FAR]);
  assert.equal(act(r), 'run'); const door = { ...r.snap, players: [] }; assert.equal(drawn({ ...r, snap: door }).length, 0); assert.ok(r.g.s.props.filter((p) => p.id.startsWith('life/')).every((p) => !p.active));
  tick(r, 9, [FAR]); for (const id of ['car', 'sleeper']) assert.equal(men(r, id).length, 0);
});
