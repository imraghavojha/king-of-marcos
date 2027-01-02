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
import { spawn } from '../../src/sim/army.ts';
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
    for (const id of ['car', 'sleeper', 'star']) for (const m of men(r, id)) (anims.get(id) ?? anims.set(id, new Set()).get(id)!).add(r.g.s.army.view.anim[m]);
    for (const n of drawn(r, line)) if (n.model === 'actor') (folk.get(n.key) ?? folk.set(n.key, new Set()).get(n.key)!).add(n.pose!);
  }
  assert.equal(act(r), 'home');
  assert.equal(men(r, 'car').length, 3); assert.equal(men(r, 'sleeper').length, 1); assert.equal(men(r, 'star').length, 3);
  assert.ok(anims.get('star')!.size >= 3, 'the three at the lights did only ' + anims.get('star')!.size);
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
  assert.ok(r.events.some((e) => e.type === 'mission' && e.phase === 'life/car/answers' && e.at && flat(e.at, life.CARS[2]) < 1), 'it is not heard from the car');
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
  // Walked past at the pace of this act, as people do who have seen nothing: he moves at most.
  const walk = start(); tick(walk, 3, [STAIR]); walk.g.s.players[0].position = [...two(-4.6, 10.4)]; { const d = [two(0, 1)[0] - two(0, 0)[0], two(0, 1)[2] - two(0, 0)[2]]; tick(walk, 5, [], 0, Math.atan2(-d[0], -d[1]), 1); }
  assert.ok(flat(walk.g.s.players[0].position, STAIR) > 5); assert.equal(said(walk, 'sleeper/spoiled'), 0);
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
  // Pressed from farther than an arm the word waits until he has walked up, and this one is held in his place: six ticks, then he speaks from where he stands.
  tick(r, 0.5, [LANDING, FAR], Button.use); assert.equal(said(r, 'monitor'), 1, 'it cannot be used');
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
  const r = start(2), line = new Timeline(), all = () => [...poses(r, 'car'), ...poses(r, 'sleeper'), ...poses(r, 'star')];
  const go = () => { for (let i = 0; i < 90; i++) { tick(r, 0.2, [i > 20 ? GALLERY : HALL, LANDING], i < 14 || i === 40 ? Button.use : 0); drawn(r, line); } };
  tick(r, 5, [HALL, LANDING]);
  const save = r.g.save(); go();
  const once = all(), first = drawn(r, line), late = drawn(r);
  assert.ok(said(r, 'door/through') && said(r, 'car')); assert.equal(once.length, 7); assert.ok(first.length > 25);
  assert.deepEqual(late, first, 'somebody who joins late sees something else');
  r.g.restore(save); go();
  assert.deepEqual(all(), once); assert.deepEqual(drawn(r), first);
});
test('the run: nobody of these is left, nothing is drawn, nothing can be used', () => {
  const r = start(); tick(r, 1, [FAR]); r.g.runtime.act({ goto: 'run' }); tick(r, 0.2, [FAR]);
  assert.equal(act(r), 'run'); const door = { ...r.snap, players: [] }; assert.equal(drawn({ ...r, snap: door }).length, 0); assert.ok(r.g.s.props.filter((p) => p.id.startsWith('life/')).every((p) => !p.active));
  tick(r, 9, [FAR]); for (const id of ['car', 'sleeper', 'star']) assert.equal(men(r, id).length, 0);
});

// ---- The other six
const LOT: Vec3 = [3560, -32.2, -395];
/** Later acts are entered far away from all of it, because nobody appears in plain view. */
const later = (id: 'armed' | 'truck', players = 1) => { const r = start(players, id); tick(r, 1.2, [LOT, LOT]); return r; };
const quiet = (r: Run) => { r.g.s.players.forEach((p) => { p.health = 100; }); };
/** In these acts people come for the truck. He is not there to be hurt. */
const stay = (r: Run, seconds: number, at: Vec3, buttons = 0) => { for (let i = 0; i < seconds * 5; i++) { quiet(r); tick(r, 0.2, [at, LOT], buttons); } };
const by = life.one1;

test('chalk: four strokes at yours, wiped off with a hand, and there again when the war has come', () => {
  const r = start(), at = two(-15.9, -9.7, 2), strokes = () => drawn(r).filter((n) => /^life\/chalk0\.\d/.test(n.key)).length;
  tick(r, 1, [at]); assert.equal(strokes(), 4); tick(r, 2, [at], Button.use); assert.equal(said(r, 'chalk'), 1); assert.equal(strokes(), 0);
  r.g.runtime.act({ goto: 'armed' }); for (let i = 0; i < 70 && !said(r, 'chalk/again'); i++) stay(r, 1, LOT); assert.equal(said(r, 'chalk/again'), 1);
  r.g.s.players[0].position = [...at]; tick(r, 0.1, [at]); assert.equal(strokes(), 5);
});
test('star: out, and they do not know what to do; on again by hand, or by one of them; a shot ends it', () => {
  const at = from(life.BOX, 1, 0.4), lit = (r: Run) => !!note(r, 'star');
  const r = start(); tick(r, 12, [at]); assert.equal(said(r, 'star/spoiled'), 0); assert.ok(lit(r)); assert.equal(men(r, 'star').length, 3);
  tick(r, 0.2, [at], Button.use); tick(r, 1, [at]); assert.equal(said(r, 'star/off'), 1); assert.ok(!lit(r));
  tick(r, 0.2, [at], Button.use); tick(r, 1, [at]); assert.equal(said(r, 'star/on'), 1); assert.ok(lit(r));
  tick(r, 0.2, [at], Button.use); tick(r, 24, [FAR]); assert.equal(said(r, 'star/on'), 2, 'nobody has found the switch'); assert.ok(lit(r));
  const q = start(), near = from(life.STAR, 8, 0); tick(q, 1, [near]); shoot(q, near); tick(q, 0.3); assert.equal(said(q, 'star/spoiled'), 1); tick(q, 14, [FAR]); assert.equal(men(q, 'star').length, 0);
  // Whoever has let them alone finds them there again.
  const l = later('armed'); stay(l, 2, LOT); assert.deepEqual([men(l, 'star').length, men(l, 'star/later').length], [0, 3]);
});
test('fire: something warm for whoever asks, once, and a shot into the pot', () => {
  const at = from(life.FIRE, 0.9, 0.9), r = start(); tick(r, 1, [at]); assert.ok(note(r, 'embers'));
  const heals = () => r.g.s.pickups.filter((p) => flat(p.position, life.FIRE) < 3).length, had = heals();
  tick(r, 0.2, [at], Button.use); tick(r, 0.3, [at]); assert.equal(said(r, 'fire'), 1); assert.equal(heals(), had, 'he has eaten it, and no bag lies there');
  tick(r, 0.3, [at]); tick(r, 0.2, [at], Button.use); assert.equal(said(r, 'fire'), 1);
  const q = later('armed'); q.g.runtime.activate(q.g.s.props.findIndex((p) => p.id === 'life/pot')); tick(q, 0.2, [LOT]); assert.equal(said(q, 'fire/spoiled'), 1); assert.equal(note(q, 'embers'), undefined);
});
test('ice: they take turns at the machine without anybody, a guest goes first, and one press is all of it', () => {
  const r = later('armed'), two2 = () => men(r, 'ice/later'), v = r.g.s.army.view; assert.equal(two2().length, 2, 'they are not there');
  const did = new Set<number>(); for (let i = 0; i < 170; i++) { stay(r, 0.2, LOT); for (const m of two2()) did.add(v.anim[m]); }
  assert.ok(did.size >= 5, 'they did only ' + did.size); assert.ok(said(r, 'ice/falls') >= 2); assert.equal(two2().length, 2);
  const q = later('armed'), at = by(7.0, -18.9), guests = men(q, 'ice/later'); stay(q, 4, at); assert.equal(said(q, 'ice/spoiled'), 0);
  assert.ok(guests.some((i) => flat([q.g.s.army.view.x[i], 0, q.g.s.army.view.z[i]], by(6.05, -19.15)) < 0.4), 'nobody has made room');
  stay(q, 0.4, by(7.3, -19.1), Button.use); stay(q, 3, at); assert.ok(said(q, 'ice') >= 1); assert.ok(drawn(q).filter((n) => n.key.startsWith('life/cubelies')).length > 20);
  assert.ok(guests.every((i) => v.pose[i] > 0 || q.g.s.army.view.pose[i] > 0), 'somebody fights');
  shoot(q, by(5, -12)); stay(q, 0.4, by(5, -12)); assert.equal(said(q, 'ice/spoiled'), 1); stay(q, 25, LOT); assert.equal(men(q, 'ice/later').length, 0);
});
test('nurse: she goes on whoever comes, has something for you too, and he stands before her when it gets loud', () => {
  const r = later('armed'), at = by(1, 3.2), seen = new Set<string>(); assert.equal(men(r, 'nurse/later').length, 1);
  for (let i = 0; i < 40; i++) { stay(r, 1, at); seen.add(note(r, 'nurse')!.pose!); } assert.ok(seen.size >= 3, [...seen].join()); assert.equal(said(r, 'nurse/spoiled'), 0);
  r.g.s.players[0].health = 40; tick(r, 0.1, [at]); assert.equal(note(r, 'nurse')!.pose, 'beckon');
  const heals = () => r.g.s.pickups.filter((p) => flat(p.position, life.KIT) < 3).length, had = heals();
  tick(r, 0.2, [at], Button.use); tick(r, 0.1, [at]); assert.equal(said(r, 'nurse'), 1); assert.equal(heals(), had); assert.equal(r.g.s.players[0].health, 100);
  shoot(r, at); stay(r, 1, at); assert.equal(said(r, 'nurse/spoiled'), 1); assert.ok(note(r, 'nurse')); stay(r, 24, LOT); assert.equal(men(r, 'nurse/later').length, 0);
  r.g.s.players[0].position = [...at]; tick(r, 0.1, [at]); assert.equal(note(r, 'nurse'), undefined);
});
test('lamp: it goes on for whoever passes, turned round it costs them a second, and it can be shot out', () => {
  const r = later('truck'), far = from(life.LAMP, 0, -60), lit = () => !!note(r, 'lampGlare');
  // Theirs pass it too, and now and then one of them stops to look into a car. Wait for a moment in which it is dark and ready.
  const ready = () => { for (let i = 0; i < 600; i++) { const at = r.g.s.told.find((m) => m.id === 'life/lamp/trips')?.at; stay(r, 0.2, far); if ((at === undefined || r.g.s.time - at > 7.2 * 30) && !lit()) return; } assert.fail('it never goes out'); };
  ready();
  const before = said(r, 'lamp/trips'); stay(r, 0.6, from(life.LAMP, 3, 0)); assert.equal(said(r, 'lamp/trips'), before + 1, 'nobody is seen'); assert.ok(lit()); assert.equal(note(r, 'dweller')!.pose, 'cower');
  stay(r, 2.4, from(life.LAMP, 1, 0), Button.use); assert.equal(said(r, 'lamp'), 1, 'it cannot be turned'); ready();
  // Exercise the lamp on somebody already beside it. A mission reinforcement
  // would now be routed in from outside the player's sight before it passed.
  spawn(r.g, { unit: 'levy', at: from(life.LAMP, -4, -3), group: 'test', fixed: true });
  stay(r, 0.4, far);
  const a = r.g.s.army, i = [...Array(a.view.count).keys()].find((n) => a.groups[a.group[n]] === 'test')!; assert.ok(a.dazed[i] > 0 || a.stun[i] > 0, 'he walks on');
  r.g.runtime.activate(r.g.s.props.findIndex((p) => p.id === 'life/bulb')); stay(r, 1, far); assert.equal(said(r, 'lamp/spoiled'), 1); assert.ok(!lit()); stay(r, 9, far); assert.equal(note(r, 'dweller'), undefined);
});
test('armed: the same after a restore, and the same for somebody who joins late', () => {
  const r = later('armed'), line = new Timeline(), all = () => ['ice/later', 'nurse/later', 'star/later'].flatMap((id) => poses(r, id)), go = () => { for (let i = 0; i < 60; i++) { stay(r, 0.2, by(7.3, -19.1), i === 20 ? Button.use : 0); drawn(r, line); } };
  const save = r.g.save(); go(); const once = all(), first = drawn(r, line); assert.ok(once.length >= 5); assert.deepEqual(drawn(r), first); r.g.restore(save); go(); assert.deepEqual(all(), once); assert.deepEqual(drawn(r), first);
});
test('the drive: nothing of it is left', () => {
  const r = later('truck'); r.g.runtime.act({ goto: 'drive' }); stay(r, 9.4, LOT); assert.equal(drawn(r).length, 0); for (const id of ['ice', 'nurse', 'star']) assert.equal(men(r, id).length + men(r, id + '/later').length, 0);
});
test('every thing drawn has a name of its own, in every act and whatever has happened', () => {
  const { acts } = mission as unknown as { acts: { id: string }[] }, signals = ['car', 'monitor', 'door/open', 'door/through', 'chalk', 'chalk/again', 'star/off', 'star/on', 'fire', 'fire/spoiled', 'ice', 'ice/falls', 'nurse', 'nurse/spoiled', 'lamp', 'lamp/trips', 'lamp/spoiled', 'sleeper/spoiled'];
  const once = (r: Run, what: string) => { const seen = new Set<string>(), twice = drawn(r).map((n) => n.key).filter((k) => seen.size === seen.add(k).size); assert.deepEqual(twice, [], what); };
  for (const { id } of acts) for (const at of [two(-15.9, -9.7, 2), STAIR, by(7.3, -19.1), LOT]) {
    const r = start(1, id); tick(r, 0.4, [at]); once(r, id);
    for (const x of signals) { r.g.runtime.act({ signal: 'life/' + x }); tick(r, 0.1, [at]); once(r, id + ' after ' + x); }
  }
});
test('none of it stands where the mission needs the ground', () => {
  const areas = M.areas as Record<string, { center: Vec3; radius: number }>, closed: [string, number][] = [['lane1', 12], ['lane2', 12], ['lane3', 12], ['lane4', 12], ['lane5', 12], ['court', 6], ['passage', 6], ['hall', 40], ['lounge', 20], ['pool', 8]], SHUTTER: Vec3 = [3584.8, -32.2, -367.3];
  for (const [id, s] of Object.entries(life.scenes)) for (const at of [s.at, s.tool ?? s.at]) {
    assert.ok(flat(at, SHUTTER) > 60, `${id}: ${flat(at, SHUTTER).toFixed(0)} m from the shutter`);
    assert.ok(flat(at, areas.lot.center) > 60, id + ' is at the truck');
    for (const [area, r] of closed) assert.ok(flat(at, areas[area].center) > r + areas[area].radius, `${id} is in ${area}`);
  }
  assert.equal(Object.keys(life.scenes).length, 10);
  const { acts } = mission as unknown as { acts: { id: string }[] }; for (const s of Object.values(life.scenes)) for (const a of s.acts) assert.ok(acts.some((x) => x.id === a) && a !== 'run' && a !== 'drive');
});

test('a neighbour led through the broken passage stays on his own side of the partition', () => {
  const r = start(1, 'run'), line = new Timeline();
  const leader = r.snap.people!.find((p) => p.id === 'runner2')!, follower = r.snap.people!.find((p) => p.id === 'runner3')!;
  leader.position = [3582, -31.4, -314];
  follower.position = [3586, -31.4, -315];
  r.snap.players[0].position = [...FAR];
  const f = line.read(M, r.snap, []);
  line.cues.set('big/corner', r.snap.tick - 120);
  line.cues.set('big/front', r.snap.tick - 30);
  quietHours(f);
  const led = f.notes.find((p) => p.key === 'person:runner3')!;
  assert.equal(led.pose, 'led');
  assert.ok(flat(led.position, follower.position) < 0.01, 'the leader cannot pull him across a wall');
});
