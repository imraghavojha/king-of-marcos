import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { poses } from '../../src/sim/roles.ts';
import type { Gestured } from '../../src/sim/gesture.ts';
import { stands, watched } from '../../content/missions/08-command-performance/house.ts';
import { areas, building, gaps, traps } from '../../content/missions/08-command-performance/places.ts';
import { group, scenes } from '../../content/missions/08-command-performance/life.ts';
import { SCENES, drawn, lamp, pool, whisper } from '../../content/missions/08-command-performance/scenes.ts';
import { RACKS, loud, part, played } from '../../content/missions/08-command-performance/wardrobe.ts';
import { across, stagePoint, STAGE } from '../../content/missions/08-command-performance/machines.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { aboard, bus, cast, everybody, freed, readyToLeave, stopped } from '../../content/missions/08-command-performance/show.ts';
import { archers, company, current, full, hiding, high, hits, lit, rigs, silenced, spent, struck, target } from '../../content/missions/08-command-performance/fight.ts';
import { lines } from '../../content/missions/08-command-performance/lines.ts';
import type { Mission } from '../../src/sim/mission.ts';
import definition from '../../content/missions/08-command-performance/index.ts';
import { common } from '../../src/client/stage/common.ts';
import { performance } from '../../src/client/stage/missions/08.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { DRAWN, angles, boards, painted } from '../../src/client/stage/missions/08-boards.ts';
import { Make } from '../../src/client/stage/things/make.ts';
import { Course } from '../../src/shared/course.ts';
import { GATE, course } from '../../content/missions/08-command-performance/sets.ts';
import { Euler, Matrix4 } from 'three/webgpu';
import { LEGS, built, curtains, round, stirred } from '../../src/client/stage/missions/08-velvet.ts';
import { Button, type InputFrame, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

// What has to stay true of Command Performance. The lab says whether it can be finished, this says whether it is the same evening.
const mission: Mission = definition;
const level = await levelFor('08-command-performance');
function evening(act = '', crew = 1) {
  const s = new Session({ mission: '08-command-performance', seed: 3, act: act || undefined, players: ['raghav', 'mohit', 'dhruv', 'aadin'].slice(0, crew).map((character, id) => ({ id, character: character as 'raghav', name: '' })) }, level());
  s.do({ do: 'god', on: true });
  const g = s.game, c = g.runtime, heard: string[] = [];
  const step = (n: number, input: Partial<InputFrame> = {}, until = () => false) => {
    for (let i = 0; i < n && !until(); i++) {
      const p = g.s.players[0], { events } = s.step(g.s.players.map((_, n) => ({ seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0, ...(n ? {} : input) })));
      for (const e of events as SimEvent[]) if (e.type === 'mission') heard.push(e.phase); else if (e.type === 'line') heard.push(e.id);
    }
  };
  const put = (at: Vec3) => s.do({ do: 'teleport', player: 0, to: at });
  return { s, g, c, heard, step, put };
}
const pull = (g: ReturnType<typeof evening>['g'], id: string) => g.runtime.activate(g.s.props.findIndex((p) => p.id === id));
const middle = areas.lectern.center as Vec3;
const four = (c: ReturnType<typeof evening>['c']) => c.person(cast.find((_, k) => c.counters['off/' + k] === undefined) ?? '')?.position;

test('a shot outside does not end the play, the first one in the hall gets applause, the second ends it', () => {
  const { c, heard, step, put } = evening();
  step(10);
  step(20, { buttons: Button.fire });
  assert.ok(!stopped(c), 'a shot on the bank ended the play');
  put(areas.balcony.center);
  step(120);
  assert.equal(c.id, 'wardrobe');
  step(1, { buttons: Button.fire });
  step(20);
  assert.ok(heard.includes('house/applause') && !stopped(c));
  step(100);
  step(1, { buttons: Button.fire });
  step(60);
  assert.ok(stopped(c) && freed(c), 'they still think it is part of it');
  assert.equal(c.id, 'storm');
});

test('every coat gets the four off that stage, each in its own way, and nobody in the house notices', () => {
  const took: Record<string, number> = {};
  for (const { part: which, at } of RACKS) {
    const { g, c, heard, step, put } = evening('wardrobe');
    put(areas[at].center);
    step(5);
    pull(g, 'coat/' + which);
    step(5);
    assert.equal(part(c, 0), which);
    assert.ok(g.s.weaponsLowered);
    put(areas.dockWest.center);
    step(30);
    // Behind the wing they have to stand in line first, and be looked at.
    assert.equal(c.id, 'call');
    step(30 * 20, {}, () => c.id === 'play');
    assert.equal(c.id, 'play');
    assert.ok(heard.includes('call/looks/' + which));
    const from = g.s.time;
    for (let i = 0; i < 80 && c.id === 'play'; i++) { const h = four(c); if (h) put([h[0], h[1], h[2]]); step(8); }
    assert.ok(freed(c), which + ': somebody is still up there');
    took[which] = g.s.time - from;
    assert.ok(!stopped(c) && !heard.includes('play/stops'), which + ': the house noticed');
  }
  assert.ok(took.sergeant < took.coats && took.king < took.coats, JSON.stringify(took));
});

test('what is said fits: what it is all for once, no title on top of it, and nobody talks over the one who has seen ghosts', () => {
  const said = (heard: string[], l: { line: string }) => heard.filter((h) => h === l.line).length;
  // One after the other, in a king's crown: his answer first, then the reason, and then the title of the first scene.
  for (const coat of ['coats', 'king'] as const) {
    const { c, heard, step, put } = evening('play');
    c.counters['cast/coats'] = 1; c.counters['wears/0'] = RACKS.findIndex((r) => r.part === coat) + 1;
    for (let i = 0; i < 120 && c.id === 'play'; i++) { const h = four(c); if (h) put([h[0], h[1], h[2]]); step(8); }
    step(20);
    assert.equal(c.id, 'storm', coat);
    assert.deepEqual([said(heard, lines.reliefKing), said(heard, lines.why), said(heard, lines.storm)], [coat === 'king' ? 1 : 0, 1, 1], coat);
  }
  // All at once, by a machine: he shouts, somebody says why, and there is no title while they do.
  {
    const { g, c, heard, step, put } = evening('play');
    put(areas.dockWest.center);
    c.counters['cast/coats'] = 1; c.counters['wears/0'] = 1;
    step(5);
    pull(g, rigs.find((r) => r.by === 'deck')!.prop);
    step(30);
    assert.equal(c.id, 'storm');
    assert.deepEqual([said(heard, lines.accident), said(heard, lines.why), said(heard, lines.storm)], [1, 1, 0]);
  }
  // After the last scene one has the word: whoever has seen ghosts, and the Herald only if nobody has.
  for (const left of [true, false]) {
    const { c, heard, step } = onStage0('death');
    step(30 * 120, {}, () => c.big === 'theirs');
    assert.equal(c.big, 'theirs');
    // Whoever is in the hall has run off long ago. One outside is held like all of them while they act (wardrobe.ts, manners).
    if (left) { c.act({ spawn: { unit: 'levy', at: areas.westBank.center, group: 'household' } }); step(3); }
    assert.equal(heard.includes('men/haunted'), false);
    step(30 * 30, {}, () => c.id === 'herald');
    step(10);
    assert.equal(heard.includes('men/haunted'), left);
    assert.deepEqual([said(heard, lines.ghosts), said(heard, lines.begin)], left ? [1, 0] : [0, 1]);
    assert.ok(stopped(c) && heard.includes('moment/spotted'));
  }
  // The real swords are ordered once, and after that the ropes are what helps.
  const { c, heard, step, put } = evening('swords');
  put(stagePoint(5.5, 3));
  step(30 * 4);
  assert.equal(said(heard, lines.cueReal), 1);
  assert.equal(whisper(c), lines.hintWeight);
});
test('whoever was after somebody finds an actor in his place, and remembers it once the actor draws', () => {
  const { g, c, step, put, s } = evening('wardrobe');
  put(areas.rackKing.center);
  s.do({ do: 'spawn', units: ['levy', 'levy', 'manAtArms'], at: [140.9, -35.29, 271] });
  step(20);
  pull(g, 'coat/king');
  step(10);
  const v = g.s.army.view, mine = [...Array(v.count).keys()].filter((i) => g.s.army.hp[i] > 0 && g.s.army.groups[g.s.army.group[i]] === 'lab');
  assert.ok(mine.length && mine.every((i) => v.pose[i]), 'they are still after a king');
  s.do({ do: 'god', on: false });
  const before = g.s.players[0].health;
  step(150);
  assert.ok(g.s.players[0].health >= before, 'they hit a king');
  step(3, { buttons: Button.fire });
  step(5);
  assert.ok(!played(c) && mine.some((i) => !v.pose[i]), 'nobody minds a king with a gun');
});

test('life: ten situations go through all they do while nobody is anywhere near', () => {
  const { g, c, heard, step } = evening('wardrobe');
  assert.equal(scenes.length, 10);
  const men = scenes.flatMap((s) => s.men.map((_, n) => group(s.id, n)));
  // Down at the bus, where nothing of it can be seen or heard.
  for (const p of g.s.players) p.position = [...areas.busStop.center] as Vec3;
  c.counters['cast/coats'] = 1;
  step(30 * 55);
  for (const s of scenes) for (const k of s.keys) if (k.cue) assert.ok(heard.includes(`life/${s.id}/${k.cue}`), s.id + ': ' + k.cue);
  for (const m of men) assert.equal(c.alive(m), 1, m);
  // Everybody is where the timetable wants him, on his feet and on dry ground.
  const v = g.s.army.view;
  for (let i = 0; i < v.count; i++) { const name = g.s.army.groups[g.s.army.group[i]] ?? ''; if (!name.startsWith('life/')) continue; const s = scenes.find((s) => name.startsWith('life/' + s.id + '/'))!, n = +name.split('/')[2]; assert.ok(s.keys.some((k) => k.who?.[n] && Math.hypot(k.who[n][0][0] - v.x[i], k.who[n][0][2] - v.z[i]) < 2.5) && Math.abs(v.y[i] - s.first[n][1]) < 0.6, name); }
});
test('life: whoever only watches changes nothing, and whoever stands in the way is waited for', () => {
  const { g, c, heard, step, put } = evening('wardrobe');
  c.counters['cast/coats'] = 1; c.counters['wears/0'] = 1;
  for (const s of scenes.filter((s) => s.men.length)) { put([s.first[0][0] + 0.4, s.first[0][1], s.first[0][2] + 2.2]); step(60); }
  assert.ok(!heard.some((h) => /^life\/.*\/off$/.test(h)) && g.s.weaponsLowered && !stopped(c), heard.filter((h) => h.startsWith('life/')).join(' '));
  assert.ok(!['ticket', 'smile', 'sewn', 'shoes', 'severed', 'snow', 'read/ahead'].some((k) => c.counters[k] !== undefined));
});
test('life: once they fight nobody sells a ticket, and a coat is not sewn shut over a gun that is out', () => {
  const { g, step, put } = evening(), open = (id: string) => g.s.props.find((p) => p.id === id)!.active;
  step(5);
  assert.ok(open('buy') && open('sew'));
  // The second shot in the hall ends the play.
  put(areas.balcony.center); step(120);
  for (let k = 0; k < 2; k++) { step(1, { buttons: Button.fire }); step(120); }
  assert.ok(loud(g.runtime) && !open('buy') && !open('sew'));
});
test('life: each hand lent changes something, once', () => {
  const { g, c, heard, step, put, s } = evening('storm');
  c.counters['cast/coats'] = 1; c.counters['wears/0'] = 1;
  const use = (id: string) => { put(mission.props!.find((p) => p.id === id)!.at as Vec3); pull(g, id); step(3); };
  const house = () => c.counters['house'] ?? 0;
  // The page after this one: the lamp is on at once.
  step(30 * 8, {}, () => pool(c) !== null);
  step(20);
  assert.equal(lamp(c), undefined);
  put(stagePoint(0, 4.2)); step(40, { buttons: Button.crouch });
  assert.ok(heard.includes('life/prompter/shows') && lamp(c));
  // A bow to the one who has seen it all.
  const before = house(); put(stagePoint(4, 4.3)); step(40, { buttons: Button.crouch });
  assert.ok(heard.includes('life/regular/hat') && house() === before + 2);
  const clap = house(); use('applaud'); assert.ok(heard.includes('life/understudy/proud') && house() === clap + 1);
  use('brush'); assert.ok(heard.includes('life/smile/turned'));
  use('buy'); assert.ok(heard.includes('life/ticket/sold'));
  use('shoes'); assert.ok(heard.includes('life/shoes/taken'));
  use('net'); assert.ok(heard.includes('life/snow/falls'));
  use('sheet'); use('sheet'); assert.equal(heard.filter((h) => h === 'life/thunder/rolls').length, 1, 'it needs a moment to hang still again');
  use('sever'); assert.ok(heard.includes('life/knife/through') && heard.includes('rig/swung'));
  // A coat sewn shut forgives one gun, and not two.
  const t = onStage('storm'); pull(t.g, 'sew'); t.step(3);
  t.step(4, { buttons: Button.aim }); t.step(2);
  assert.ok(t.heard.includes('life/needle/holds') && t.g.s.weaponsLowered);
  t.step(30); t.step(6, { buttons: Button.aim });
  assert.ok(!t.g.s.weaponsLowered);
  void s;
});
test('life: whoever spoils it is not fought by any of them', () => {
  const { g, c, heard, step, put } = evening('play');
  pull(g, 'candle'); pull(g, 'paint'); step(3);
  assert.ok(heard.includes('life/prompter/dark') && heard.includes('life/smile/spilt'));
  put(areas.balcony.center);
  for (const n of [1, 2]) { step(100 * n); step(1, { buttons: Button.fire }); step(20); }
  assert.ok(stopped(c));
  for (const s of scenes) if (s.men.length) assert.ok(heard.includes(`life/${s.id}/off`), s.id);
  const a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]]?.startsWith('life/')) assert.ok(a.view.pose[i], 'he fights');
});

/** In front of the footlights, where a big moment waits for them. */
function onStage0(act: string) {
  const e = evening(act);
  e.put(stagePoint(-1.6, 3));
  e.c.counters['cast/coats'] = 1; e.c.counters['wears/0'] = 1;
  return e;
}
/** Into the first cue of a scene, dressed for it. */
function onStage(act: string, coat = 'coats') {
  const e = evening(act), { g, c, step, put } = e;
  put(stagePoint(5.5, 3));
  c.counters['cast/coats'] = 1; c.counters['wears/0'] = RACKS.findIndex((r) => r.part === coat) + 1;
  step(30 * 12, {}, () => pool(c) !== null);
  assert.ok(pool(c), act + ': no light came on');
  assert.ok(played(c) && g.s.weaponsLowered, act + ': they stand there with guns');
  return e;
}
test('nobody who is in costume with empty hands is hit by anybody, not even from a horse', () => {
  const { g, s, step, put } = onStage('storm', 'coats');
  put(areas.forecourt.center);
  const [x, y, z] = areas.forecourt.center;
  s.do({ do: 'spawn', units: ['cavalry', 'cavalry', 'levy', 'crossbowman', 'dog'], at: [x, y, z + 2] });
  step(5);
  s.do({ do: 'god', on: false });
  const before = g.s.players[0].health;
  step(30 * 12);
  assert.ok(g.s.players[0].health >= before, 'hit: ' + g.s.players[0].health);
});
test('a cue in every scene can be followed, spoiled or left to him, and each of them goes on', () => {
  for (const s of SCENES.filter((s) => s.title)) {
    // Followed: the light goes over the boards with whoever is in it, and the house claps.
    let { g, c, heard, step, put } = onStage(s.id);
    const low = s.cues[0].need === 'low' ? { buttons: Button.crouch } : {};
    for (let i = 0; i < 30 * 20 && !heard.includes('house/claps'); i++) { const at = pool(c); if (at) put(at); step(1, low); }
    assert.ok(heard.includes('house/claps') && !heard.includes('herald/steps'), s.id + ' followed: ' + heard.join(' '));
    // Left to him: he cannot leave it empty.
    ({ g, c, heard, step, put } = onStage(s.id));
    put(stagePoint(6.8, 4.6));
    step(30 * 18, {}, () => heard.includes('house/coughs'));
    assert.ok(heard.includes('herald/steps') && heard.includes('house/coughs'), s.id + ' left: ' + heard.join(' '));
    assert.ok(g.s.weaponsLowered);
    // Spoiled: the rope with the lamp. The house roars and his extras forget themselves, until they have had enough.
    ({ g, c, heard, step, put } = onStage(s.id));
    step(80);
    const rope = rigs.find((r) => r.by === lamp(c));
    assert.ok(rope && c.prop(rope.prop)?.active, s.id + ' has no rope to pull');
    pull(g, rope.prop);
    step(5);
    assert.ok(heard.includes('house/roars') && c.counters['house'] > 0 && !g.s.weaponsLowered, s.id + ' spoiled: ' + heard.join(' '));
    assert.ok(c.alive('extras') + c.alive('company') > 2);
    step(30 * 25, {}, () => g.s.weaponsLowered);
    assert.ok(g.s.weaponsLowered, s.id + ': the play did not go on');
  }
});
test('two have a second light, and a chorus wins the house without breaking anything; alone there is none', () => {
  for (const crew of [1, 2, 4]) {
    const { s, g, c, heard, step } = evening('storm', crew);
    c.counters['cast/coats'] = 1;
    for (let i = 0; i < 30 * 30 && !heard.includes('house/claps'); i++) {
      const at = pool(c), also = c.prop('mark2')!;
      if (at) s.do({ do: 'teleport', player: 0, to: at });
      if (crew > 1 && also.active) s.do({ do: 'teleport', player: 1, to: also.position });
      step(1);
      if (crew === 1) assert.ok(!also.active);
    }
    assert.ok(heard.includes('house/claps') && !heard.includes('herald/steps'), crew + ': ' + heard.slice(-20).join(' '));
    assert.equal(heard.includes('house/chorus'), crew > 1);
    assert.equal(c.counters['house'] ?? 0, crew > 1 ? 1 : 0);
    assert.ok(g.s.weaponsLowered);
  }
});
test('more players meet more men, and never one who can take more', () => {
  const most = [1, 2, 3, 4].map((crew) => {
    const { g, c, step, put } = evening('herald', crew);
    put(stagePoint(6, 2)); step(30 * 3);
    c.counters['herald/told'] = 0;
    const a = g.s.army, by = new Map<number, number>();
    let men = 0;
    for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0) { men++; by.set(a.view.unit[i], Math.max(by.get(a.view.unit[i]) ?? 0, a.max[i])); }
    return { men, by, boss: a.max[a.view.id.indexOf(c.boss('herald')!.id)] };
  });
  assert.ok(most[3].men > most[0].men);
  for (const { by, boss } of most) { assert.equal(boss, most[0].boss); for (const [unit, hp] of by) if (most[0].by.has(unit)) assert.equal(hp, most[0].by.get(unit), 'unit ' + unit); }
});
test('nothing a scene does can put somebody down who is standing in the way', () => {
  for (const s of SCENES.filter((s) => s.title)) {
    const { g, c, s: session, step, put } = onStage(s.id);
    session.do({ do: 'god', on: false });
    for (let i = 0; i < 30 * 70 && c.id === s.id; i++) { if (i % 20 === 0) put(stagePoint(2.5 * Math.sin(i), 0.5)); step(1); assert.ok(g.s.players[0].health > 0, s.id + ' at ' + i); }
    assert.notEqual(c.id, s.id, 'it never ended by itself');
  }
});
test('then they are given real swords: guns are up at once, it ends by itself, and it is a play again after it', () => {
  for (const crew of [1, 4]) {
    const e = evening('swords', crew), { g, c, heard, step, put } = e;
    put(stagePoint(5.5, 3));
    c.counters['cast/coats'] = 1;
    step(30 * 4, {}, () => heard.includes('battle/real'));
    step(10);
    assert.ok(heard.includes('battle/real') && !g.s.weaponsLowered && !g.s.army.passive.every((x: number, i: number) => x || g.s.army.hp[i] <= 0), heard.join(' '));
    let most = 0;
    // The boards and what is under them. The gantries have their own room.
    const a = g.s.army, there = () => [...Array(a.view.count).keys()].filter((i) => a.hp[i] > 0 && ['extras', 'company'].includes(a.groups[a.group[i]]) && a.view.y[i] < STAGE + 3).length;
    for (let i = 0; i < 30 * 115 && c.id === 'swords'; i++) { step(1); most = Math.max(most, there()); }
    assert.ok(c.id === 'death' && most >= 5 && most <= 20, crew + ': ' + c.id + ' ' + most);
    // The fight can leave an idle player backstage. The twelve-second wait starts on returning to the boards.
    put(stagePoint(5.5, 3));
    step(30 * 14, {}, () => c.big !== '');
    assert.equal(c.big, 'king', crew + ': the last scene does not begin');
    assert.ok(g.s.weaponsLowered, 'they walk to their own death with a gun up');
    const up = () => [...Array(a.view.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'company' && a.view.y[i] > STAGE + 3).map((i) => a.view.id[i]);
    for (let i = 0; i < 30 * 12; i++) { const were = up(); step(1); for (const id of were) { const k = a.view.id.indexOf(id); assert.ok(k < 0 || a.view.y[k] > STAGE + 3, `${crew}: ${id} jumps off the gantry`); } }
  }
});
test('whoever runs from up on a gantry runs along it and is gone, wherever the nearest player stands', () => {
  // Until 25 December runFrom() in army.ts pushed him straight away from that player every fourth tick: he stood there as if nailed down, or went over the rail.
  for (const [side, u, w] of [[-1, -3, 9], [-1, -8, 6], [1, 3, 9], [1, 8, 6], [1, 5, 1]]) {
    const { g, c, step, put } = evening('death'), a = g.s.army, v = a.view;
    put(stagePoint(u, w));
    step(1);
    const [x, y, z] = stagePoint(side * 8, 0.8, 4.35);
    c.act({ spawn: { unit: 'crossbowman', at: [x, y, z], group: 'company', fixed: true, stays: true } });
    const id = v.id[v.count - 1];
    step(1);
    c.act({ group: 'company', pose: 'flee' });
    for (let i = 0; i < 30 * 5; i++) { step(1); const k = v.id.indexOf(id); assert.ok(k < 0 || !(a.hp[k] > 0) || v.y[k] > STAGE + 3, `player at ${u} ${w}: he is over the rail after ${i} ticks`); }
    // He crouches at the far end as long as somebody could see him, and is never gone before their eyes. 28 December: he vanished 15 m from a player, twice in one game.
    const k = v.id.indexOf(id);
    assert.ok(k < 0 || !(a.hp[k] > 0) || across(v.x[k], v.z[k])[1] > 17, `player at ${u} ${w}: he has not got away after five seconds, ${across(v.x[k], v.z[k])}`);
    put(stagePoint(0, -4));
    for (const p of g.s.players) p.yaw = 0.145;
    step(2);
    const n = v.id.indexOf(id);
    assert.ok(n < 0 || !(a.hp[n] > 0), `player at ${u} ${w}: still there when nobody looks`);
  }
});
test('somebody may draw in the very tick in which a scene begins, in every one of them', () => {
  for (const scene of ['storm', 'wood', 'battle', 'swords']) {
    const { c, heard, step, put } = evening(scene);
    put(stagePoint(0, 2));
    // The scene has not been set up yet: this is what hands() does when a gun comes out first.
    for (const key of Object.keys(c.counters)) if (key.startsWith(scene + '/')) delete c.counters[key];
    drawn(c);
    assert.equal(c.counters[scene + '/i'], 0, scene);
    step(60);
    assert.ok(heard.includes(`cue/${scene}/0`), scene + ': the gun was lost');
  }
});

test('the last scene waits for a player backstage until they return to the boards', () => {
  const { c, step, put } = evening('death');
  put(areas.shop.center);
  step(30 * 14);
  assert.equal(c.big, '', 'the king began while nobody was in the hall');
  put(stagePoint(5.5, 3));
  step(30 * 14, {}, () => c.big !== '');
  assert.equal(c.big, 'king');
});
test('the last scene begins for whoever a charge has pushed into a corner of the pit', () => {
  for (const u of [-7.4, 0, 7.4]) {
    const { c, step, put } = evening('death'), [x, , z] = stagePoint(u, 5.6);
    put([x, -35.29, z]);
    for (let i = 0; i < 60 && !c.big; i++) step(30);
    assert.ok(c.big, 'nothing began at u ' + u);
  }
});
test('the last scene does not wait for somebody who stands in the seats and shoots at him', () => {
  const { g, c, heard, step, put } = evening('death'), [x, , z] = stagePoint(-5, 12);
  put([x, -35.29, z]);
  const p = g.s.players[0], [bx, , bz] = areas.lectern.center;
  for (let i = 0; i < 30 * 25 && !c.big; i++) step(1, { yaw: Math.atan2(p.position[0] - bx, p.position[2] - bz), buttons: i % 12 < 3 ? Button.fire : 0 });
  assert.ok(c.big, 'nothing began');
  // Since 254d102b6 nobody is lifted out of his seat for it: the scene is played to its end over his head, and he stays where he is.
  const from = [...p.position];
  step(30 * 100, {}, () => heard.includes('big/theirs'));
  assert.ok(heard.includes('big/theirs'), 'it stopped at ' + c.big);
  assert.ok(Math.abs(p.position[1] - from[1]) < 0.5 && Math.hypot(p.position[0] - from[0], p.position[2] - from[2]) < 3, 'he was moved: ' + p.position.map((v) => v.toFixed(1)));
});
test('guests from the queue who stand on the stage are shown off it when a scene begins', () => {
  const { g, s, step } = evening('storm'), a = g.s.army, up = () => { let n = 0; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && (a.groups[a.group[i]] ?? '').endsWith('/street') && Math.hypot(a.view.x[i] - areas.wings.center[0], a.view.z[i] - areas.wings.center[2]) < 6) n++; return n; };
  s.do({ do: 'spawn', units: ['levy', 'levy'], at: stagePoint(2, -1) });
  step(2);
  // The lab's own men, put into the group they would have come with.
  const street = a.groups.push('queue/street') - 1;
  for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'lab') a.group[i] = street;
  assert.ok(up() >= 2);
  step(30 * 20);
  assert.equal(up(), 0);
});
test('whoever comes in with a gun gets the same three scenes, and the same evening goes on', () => {
  const { c, heard, step, put } = evening('play');
  put(areas.balcony.center);
  for (const n of [1, 2]) { step(100 * n); step(1, { buttons: Button.fire }); step(20); }
  assert.ok(stopped(c));
  // He touches no key, and his company pushes him off the stage. Whoever plays walks back.
  for (let i = 0; i < 130 && c.id !== 'herald'; i++) { if (i % 10 === 0) put(stagePoint(6.5, 4.4)); for (const g of ['extras', 'company']) c.act({ group: g, pose: 'flee' }); step(90); }
  assert.equal(c.id, 'herald', heard.slice(-60).join(' '));
  for (const s of SCENES) assert.ok(heard.includes('scene/' + s.id));
});

test('four can all have a part, and somebody who comes late gets one as well', () => {
  const s = new Session({ mission: '08-command-performance', seed: 3, act: 'wardrobe', players: ['raghav', 'mohit', 'dhruv'].map((character, id) => ({ id, character: character as 'raghav', name: '' })) }, level()), g = s.game, c = g.runtime;
  for (const p of g.s.players) p.position = [...areas.dressingA.center] as Vec3;
  g.tick();
  pull(g, 'coat/king');
  for (let i = 0; i < 5; i++) g.tick();
  assert.equal(new Set(g.s.players.map((p) => part(c, p.id))).size, 3);
  assert.ok(g.join({ id: 3, character: 'aadin', name: '' }));
  for (let i = 0; i < 5; i++) g.tick();
  assert.equal(new Set(g.s.players.map((p) => part(c, p.id))).size, 4);
  assert.ok(g.s.weaponsLowered && played(c));
  // Whoever leaves takes the part along, and the evening goes on.
  g.leave(0);
  for (let i = 0; i < 30; i++) g.tick();
  assert.ok(played(c));
});
test('saved in the middle of any act, it goes on from there, and twice the same way', () => {
  for (const act of mission.acts!.map((a) => a.id)) {
    const { g, step, put } = evening(act);
    if (!['queue', 'bridge', 'page'].includes(act)) put(stagePoint(5.5, 3));
    step(30 * 8);
    // The runtime reads the state through the game, so this is what a checkpoint sees.
    const saved = g.save(), look = () => JSON.stringify([g.runtime.id, g.s.players.map((p) => p.position), g.s.counters, g.s.people.map((h) => h.position)]);
    const at = g.runtime.id;
    for (let i = 0; i < 150; i++) g.tick();
    const once = look();
    g.restore(saved);
    assert.equal(g.runtime.id, at);
    for (let i = 0; i < 150; i++) g.tick();
    assert.equal(look(), once, act + ' goes on differently');
  }
});

test('they die in front of the house in every way there is, and get up again', () => {
  // As they are told: ducking under it twice, and then not.
  let { g, c, s, heard, step, put } = onStage0('death');
  s.do({ do: 'god', on: false });
  for (let i = 0; i < 30 * 150 && c.id === 'death'; i++) {
    const at = pool(c);
    if (at && c.big !== 'cut') put(at);
    step(1, { buttons: c.big === 'fall' || c.big === 'cut' ? 0 : Button.crouch });
    assert.ok(g.s.players[0].health > 90 && (g.s.weaponsLowered || c.id !== 'death' || c.big === ''), 'in ' + c.big);
  }
  assert.equal(c.id, 'herald');
  assert.ok(!heard.includes('death/early') && ['death/down', 'death/still', 'death/rise', 'house/roars'].every((h) => heard.includes(h)), heard.join(' '));
  // On their feet in its way: laughed at, and not dead.
  ({ g, c, s, heard, step, put } = onStage0('death'));
  s.do({ do: 'god', on: false });
  for (let i = 0; i < 30 * 90 && c.big !== 'fall'; i++) { const at = pool(c); if (at && !g.s.players[0].floored) put(at); step(1); }
  assert.ok(heard.includes('death/early') && g.s.players[0].health > 70);
  // A drawn gun ends it at once, and the evening goes on all the same.
  ({ g, c, s, heard, step, put } = onStage0('death'));
  step(30 * 14, {}, () => c.big === 'first');
  step(40, { buttons: Button.aim });
  assert.ok(heard.includes('death/rise'));
  step(30 * 60, {}, () => c.id === 'herald');
  assert.equal(c.id, 'herald');
});
test('while they die nobody near them is awake, not even he who was shot at before it, and he is still there after it', () => {
  const { g, c, step } = onStage0('death'), a = g.s.army, v = a.view, slot = () => v.id.indexOf(c.boss('herald')!.id), steps = new Set<string>();
  v.pose[slot()] = 0;
  for (let i = 0; i < 30 * 150 && c.id === 'death'; i++) {
    step(1);
    if (c.id !== 'death') break;
    const [p] = g.s.players;
    for (let k = 0; k < v.count; k++) assert.ok(!(a.hp[k] > 0) || v.pose[k] || Math.hypot(v.x[k] - p.position[0], v.z[k] - p.position[2]) > 12, `${a.groups[a.group[k]]} is awake in ${c.big}`);
    steps.add(c.big);
  }
  assert.ok(steps.has('king') && steps.has('theirs'), [...steps].join(' '));
  assert.equal(c.id, 'herald');
  step(60);
  assert.ok(slot() >= 0 && a.hp[slot()] > 0 && v.pose[slot()] !== poses.indexOf('flee'), 'he has run away');
});

// Six games and not one: the army drove them from the players while the mission walked them out, and in which game somebody stayed was luck.
for (const seed of [1, 2, 3, 4, 5, 6]) test(`four die alone, game ${seed}: whoever of the household the fight has left in the house is off before the first blow, and nobody kneels on the way`, () => {
  const s = new Session({ mission: '08-command-performance', seed, act: 'death', players: ['raghav', 'mohit', 'dhruv', 'aadin'].map((character, id) => ({ id, character: character as 'raghav', name: '' })) }, level()), g = s.game, c = g.runtime, a = g.s.army, v = a.view;
  g.s.players.forEach((p, i) => { p.position = stagePoint([-1.6, 1.6, -3.2, 3.2][i], 3); c.counters['wears/' + p.id] = i + 1; });
  c.counters['cast/coats'] = 1;
  const all = [[0, 0.5], [-2, 1], [4.7, 1.3], [-4, -2], [6.7, 2.4], [10.4, -2]].map(([u, w]) => stagePoint(u, w));
  for (const at of all) c.act({ spawn: { unit: 'levy', at, group: 'carters', fixed: true } });
  const group = a.groups.indexOf('carters'), kneel = ANIMS.indexOf('kneel'), flee = poses.indexOf('flee');
  const inside = () => Array.from({ length: v.count }, (_, i) => i).filter((i) => a.group[i] === group && a.hp[i] > 0 && Math.hypot(v.x[i] - areas.moment.center[0], v.z[i] - areas.moment.center[2]) < 14);
  assert.equal(inside().length, all.length);
  const walked = new Set<number>();
  for (let i = 0; i < 30 * 30 && c.big !== 'first'; i++) {
    g.tick();
    for (let k = 0; k < v.count; k++) assert.ok(v.pose[k] !== flee || v.anim[k] !== kneel || !(a.hp[k] > 0), 'he slides away on his knees');
    // Whom the mission walks out (`walk` in 08/walk.ts) stays on the floor. Whoever flees on the army's own feet is not asked: it takes the corner of the stage with a jump.
    for (let k = 0; k < v.count; k++) if (a.group[k] === group && a.hp[k] > 0 && c.counters['out/' + v.id[k]] !== undefined && !a.thrown[k] && !a.climb[k] && Math.hypot(v.x[k] - areas.theatre.center[0], v.z[k] - areas.theatre.center[2]) < areas.theatre.radius) {
      walked.add(v.id[k]);
      const off = Math.abs(v.y[k] - g.world.groundHeight(v.x[k], v.z[k], v.y[k] + 0.4));
      assert.ok(off < 0.5, `he is ${off.toFixed(2)} m off the floor at ${across(v.x[k], v.z[k]).map((n) => n.toFixed(1))}`);
    }
  }
  if (seed === 6) assert.ok(walked.size, 'the mission has walked nobody out, and the floor was asked for nobody');
  assert.equal(c.big, 'first');
  assert.deepEqual(inside().map((i) => across(v.x[i], v.z[i]).map((n) => n.toFixed(1)).join()), []);
});
test('the castle comes down round whoever stands in the light, and on whoever does not', () => {
  for (const inside of [true, false]) {
    const { g, c, s, heard, step, put } = onStage0('fall');
    s.do({ do: 'god', on: false });
    step(30 * 80, {}, () => c.big === 'castle');
    assert.equal(c.big, 'castle');
    for (let i = 0; i < 30 * 14 && c.id === 'fall' && c.big === 'castle'; i++) { if (!heard.includes('gate/stood') && i < 30 * 6.8) put(inside ? pool(c)! : stagePoint(-1.5, 0.5)); step(1); }
    assert.equal(heard.includes('gate/stood'), inside);
    assert.ok(inside ? g.s.players[0].health === 100 : g.s.players[0].health >= 25 && g.s.players[0].health < 100, inside + ' ' + g.s.players[0].health);
    step(30 * 60, {}, () => c.id === 'bridge');
    assert.equal(c.id, 'bridge');
  }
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
test('whoever has stepped off into the pit can still pull the first rope and turn the crank', () => {
  for (const [u, id, sign] of [[4.4, 'rig/swing', 'rig/swung'], [-4.4, 'rig/deck', 'rig/turned']] as const) {
    const { g, c, heard, step, put } = evening('herald');
    const at = stagePoint(u, 5.8);
    put([at[0], -35.29, at[2]]);
    for (let i = 0; i < 30 * 40 && !heard.includes(sign); i++) { c.act({ setProp: id, active: true }); step(1, { buttons: i % 10 < 5 ? Button.use : 0 }); }
    assert.ok(heard.includes(sign) && g.s.players[0].position[1] < STAGE - 1, id);
  }
});
test('with every board of the stage shot away he still stands on it, and can still be beaten', () => {
  const { g, c, heard, step, put } = evening('herald');
  c.act({ collapse: building, panels: Array.from({ length: 35 }, (_, i) => 480 + i).filter((n) => !traps.includes(n)) });
  put(stagePoint(6, 2));
  step(30 * 20);
  const p = g.s.players[0], v = g.s.army.view, i = v.id.indexOf(c.boss('herald')!.id);
  assert.ok(p.position[1] > STAGE - 0.3 && v.y[i] > STAGE - 0.3, p.position[1] + ' ' + v.y[i]);
  assert.ok(heard.filter((h) => h === 'box/climbs').length < 2, 'he climbs out of the box and falls through the floor');
});
test('the marker stays with one machine until it has been used, or until somebody walks up to another one', () => {
  const { c, step, put } = evening('herald');
  // Held up there: after a minute one of the company comes up and pushes him over the rail, down to another machine.
  const above = () => { put(areas.balcony.center); return false; };
  step(30, {}, above);
  // After a minute of nothing the audience hits him itself. While his castle hides him the marker is with his men, and then it is back where it was.
  const holds = (at: Vec3 | null, times: number) => {
    let hid = 0;
    for (let i = 0; i < times; i++) { step(90, {}, above); if (hiding(c)) hid++; else assert.deepEqual(target(c), at); }
    return hid;
  };
  const at = target(c);
  assert.equal(holds(at, 19), 0);
  assert.ok(holds(at, 14) > 0 && !hiding(c));
  assert.equal(hits(c), 1);
  put(rigs[2].hand);
  step(5);
  assert.deepEqual(target(c), rigs[2].hand);
  holds(rigs[2].hand, 22);
  assert.ok(!hiding(c));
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
    assert.equal(c.id, 'fall');
  }
});
test('beaten while his castle still hides him, he is beaten, and the same castle goes up again', () => {
  const { c, heard, step, put } = evening('herald', 4);
  put(stagePoint(6, 2));
  step(30 * 10);
  struck(c, 'swing');
  step(30 * 4);
  assert.ok(hiding(c) && c.piece('castle/1') > 0);
  // Four friends at four ropes: the other two wounds come before the first castle has gone.
  for (const by of ['deck', 'weight']) for (let i = 0, n = hits(c); i < 60 && hits(c) === n; i++) { delete c.counters['by/' + by]; struck(c, by); step(10); }
  assert.ok(silenced(c) && hiding(c), 'he was not beaten behind it: ' + hits(c));
  for (let i = 0; i < 60 && !heard.includes('castle/up'); i++) step(30);
  assert.ok(silenced(c), heard.slice(-20).join(' '));
  assert.ok(heard.includes('castle/up') && !hiding(c));
});
test('nothing kills the first time: the first blow of the staff leaves everybody a quarter, and then he steps back', () => {
  const { g, c, s, step, put, heard } = evening('herald');
  const alone = () => { const { army: a } = g.s; for (let k = 0; k < a.view.count; k++) if (!a.boss[k] && a.hp[k] > 0) c.retire(a.view.id[k]); };
  step(30 * 10);
  s.do({ do: 'god', on: false });
  let raised = -1, struck = -1;
  for (let i = 0; i < 30 * 180 && struck < 0; i++) {
    alone();
    // Close to him, and never where a machine would call him away.
    const { at } = him(g), round = Array.from({ length: 12 }, (_, k): Vec3 => [at[0] + 1.5 * Math.sin(k / 1.91), at[1], at[2] + 1.5 * Math.cos(k / 1.91)]).find((q) => rigs.every((r) => near(q, r.hand) > 3.4));
    put(round ?? middle);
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
  // He counts one after the other, so the last number comes a breath after the last man.
  step(30 * 5);
  assert.ok(heard.includes('Four. Get in, get in!'), 'the driver did not count');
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

test('the flap at the west ramp keeps his company below while somebody holds the rope, and one alone can jam it', () => {
  const { g, c, heard, step, put } = evening('herald');
  step(60);
  const ramp = () => [-5.5, -5, -4.5].filter((u) => { const p = stagePoint(u, -5.4); return g.world.blocked(p[0], g.world.groundHeight(p[0], p[2], -33.4), p[2], 0.3, 1.6); }).length;
  put(areas.bolt.center);
  step(5);
  assert.equal(ramp(), 0, 'the flap lies across the ramp before anybody has touched the rope');
  step(60, { buttons: Button.use });
  assert.equal(ramp(), 3, 'there is a way past the flap');
  step(150);
  assert.equal(ramp(), 0, 'let go, and it stays shut');
  step(280, { buttons: Button.use });
  step(150);
  assert.ok(ramp() === 3 && !c.prop('bolt')?.active, 'eight seconds did not jam it');
  assert.deepEqual(['bolt/open', 'bolt/shut', 'bolt/wedged'].filter((x) => !heard.includes(x)), []);
});

test('whoever goes down after a wound begins again with that wound, and with fewer men', () => {
  const { s, g, c, heard, step, put } = evening('herald');
  step(30 * 10);
  for (let i = 0; i < 30 * 40 && !hits(c); i++) { put(rigs[0].hand); step(1); if (full(c) && c.prop(rigs[0].prop)!.active) pull(g, rigs[0].prop); }
  put(areas.southDoor.center);
  step(30 * 60, {}, () => heard.includes('castle/up'));
  assert.ok(heard.includes('castle/up') && hits(c) === 1);
  step(30);
  s.do({ do: 'god', on: false });
  for (let i = 0; i < 30 * 40 && !s.game.s.acts.retries; i++) { const p = s.game.s.players[0]; p.health = 0; p.stance = 'dead'; s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }] as never); }
  assert.equal(s.game.s.acts.retries, 1, 'no restart');
  assert.equal(s.game.runtime.id, 'herald');
  assert.equal(hits(s.game.runtime), 1, 'the wound is gone');
  assert.ok(spent(s.game.runtime, rigs[0].by), 'the first rope hangs there again');
});

test('every man of his company comes in on a place of his own', () => {
  for (const crew of [1, 2, 4]) for (const wave of [1, 2]) {
    const { g, c, step } = evening('herald', crew), a = g.s.army, had = new Set(a.view.id.slice(0, a.view.count));
    step(5);
    for (let i = 0; i < a.view.count; i++) had.add(a.view.id[i]);
    company(c, wave, 7, 3);
    const at = [...Array(a.view.count).keys()].filter((i) => !had.has(a.view.id[i])).map((i) => [a.view.x[i], a.view.z[i]]);
    assert.ok(at.length >= 6, `${crew}: ${at.length} men`);
    // A body is 0.28 m to each side.
    at.forEach((p, i) => at.forEach((q, k) => assert.ok(k <= i || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.56, `${crew} players, wave ${wave}: two men in one place`)));
  }
});

test('crossbows run the length of the gantry in sight of everybody before the first of them shoots, for any crew', () => {
  for (const crew of [1, 4]) {
    const { s, g, c, heard, step, put } = evening('herald', crew);
    for (let i = 0; i < crew; i++) s.do({ do: 'teleport', player: i, to: stagePoint(i * 1.5 - 2, 3) });
    step(30 * 10);
    for (let i = 0; i < 30 * 40 && !hits(c); i++) { put(rigs[0].hand); step(1); if (full(c) && c.prop(rigs[0].prop)!.active) pull(g, rigs[0].prop); }
    assert.equal(hits(c), 1);
    step(30 * 60, {}, () => heard.includes('company/above'));
    assert.ok(heard.includes('company/above'), crew + ': nobody comes up there');
    const a = g.s.army, [who] = high(c), far = across(a.view.x[who], a.view.z[who])[1];
    for (let i = 0; i < 60; i++) { step(1); assert.equal(a.wind[who], 0, 'he shoots on the run'); }
    assert.ok(across(a.view.x[who], a.view.z[who])[1] < far - 8, 'he does not come forward');
    step(30 * 12);
    // Nobody shoots at them. They are still up there a good minute later, and none of them has walked off the edge.
    const were = high(c).map((i) => a.view.id[i]);
    for (let i = 0; i < 30 * 75; i++) { step(1); if (c.id !== 'herald') break; }
    for (const id of were) { const i = a.view.id.indexOf(id); assert.ok(i >= 0 && a.view.y[i] > STAGE + 3, `${crew}: ${id} has left the gantry`); }
    assert.ok(high(c).length > 0 && high(c).length <= archers(c), `${crew}: ${high(c).length} up there`);
  }
});

test('while one of a crew lies there nobody on the gantry shoots, and there are never more than three of them', () => {
  const { s, g, c, heard, step, put } = evening('herald', 4);
  for (let i = 0; i < 4; i++) s.do({ do: 'teleport', player: i, to: stagePoint(i * 1.5 - 2, 3) });
  step(30 * 10);
  for (let i = 0; i < 30 * 40 && !hits(c); i++) { put(rigs[0].hand); step(1); if (full(c) && c.prop(rigs[0].prop)!.active) pull(g, rigs[0].prop); }
  step(30 * 60, {}, () => heard.includes('company/above'));
  const a = g.s.army, p = g.s.players[3];
  let calls = 0, late = 0, most = 0;
  for (let i = 0; i < 30 * 50 && c.id === 'herald'; i++) {
    const lies = i % 600 > 300, before = high(c).map((k) => a.wind[k] > 0 ? a.view.id[k] : -1);
    if (lies) { p.stance = 'downed'; p.health = 0; } else if (p.stance === 'downed') { p.stance = 'stand'; p.health = 100; }
    step(1);
    const begins = high(c).filter((k) => a.wind[k] > 0 && !before.includes(a.view.id[k])).length;
    if (lies && i % 600 > 330) late += begins; else calls += begins;
    most = Math.max(most, high(c).length);
  }
  assert.ok(calls > 2, `${calls} shots while everybody stands`);
  assert.equal(late, 0, `${late} shots at those who help`);
  assert.ok(most <= 3, `${most} up there`);
});

test('the crossbows at the end of the causeway look at whoever makes noise, not at whoever walks', () => {
  for (const loud of [false, true]) {
    const { s, g, heard, step, put } = evening('bridge', 2);
    s.do({ do: 'teleport', player: 1, to: areas.southDoor.center });
    put(areas.southDoor.center);
    step(20);
    const post = g.s.army.groups.indexOf('post'), a = g.s.army;
    assert.ok(post >= 0 && heard.includes('post/seen'), 'nobody stands there');
    let shots = 0;
    // Whose turn it is first is chance: the first bolt comes after 8 to 14 seconds, whatever the seed.
    for (let i = 0; i < 480; i++) {
      s.step(g.s.players.map((p, n) => ({ seq: 0, moveX: 0, moveY: 0, yaw: Math.PI, pitch: 0.6, buttons: n === 0 && loud && i % 20 === 0 ? Button.fire : 0, weaponSlot: 0 })));
      for (let k = 0; k < a.view.count; k++) if (a.group[k] === post && a.wind[k] === 1) shots++;
    }
    assert.ok(loud ? shots > 0 : shots === 0, `${loud ? 'loud' : 'quiet'}: ${shots} shots`);
  }
});

test('what the army broke out for its boats are railings: nothing falls into the hall, and the house keeps its seats', () => {
  const { g, step } = evening(), a = g.s.army, v = a.view, floor = g.world.panelBase(building)!;
  for (const id of gaps) assert.equal(g.world.boxes[floor + id].panel.kind, 'rail', `panel ${id}`);
  const house = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.groups[a.group[i]]?.startsWith('seats'));
  const at = house.map((i) => [v.x[i], v.z[i]]);
  assert.equal(house.length, 60);
  step(300);
  for (const [k, i] of house.entries()) assert.ok(a.hp[i] === a.max[i] && v.pose[i] === poses.indexOf('spectate') && Math.hypot(v.x[i] - at[k][0], v.z[i] - at[k][1]) < 0.6, `man ${k}`);
});
test('the painted boards: each stands where its boxes are, none is solid without a picture, and the window is where one has to stand', () => {
  const c = new Course(course), box = (n: keyof typeof boards) => { const m = new Make(); boards[n].draw(m); const p = m.out.position; return { m, low: [0, 1, 2].map((k) => p.reduce((a, v, i) => (i % 3 === k ? Math.min(a, v) : a), 99)), high: [0, 1, 2].map((k) => p.reduce((a, v, i) => (i % 3 === k ? Math.max(a, v) : a), -99)) }; };
  assert.deepEqual(course.pieces!.filter((p) => p.blocks.some((b) => b.look === 'none')).map((p) => p.id).sort(), Object.keys(DRAWN).sort());
  const seen = new Map(Object.keys(boards).map((n) => [n, box(n as keyof typeof boards)]));
  for (const [id, model] of Object.entries(DRAWN)) {
    const { blocks } = course.pieces![c.piece(id)], { low, high } = seen.get(model)!;
    for (const k of [0, 1]) {
      const a = Math.min(...blocks.map((b) => b.at[k] - b.half[k])), z = Math.max(...blocks.map((b) => b.at[k] + b.half[k]));
      // His crown is on the face that hangs in front of him, `paperKing`.
      assert.ok(Math.abs(low[k] - a) < 0.17 && Math.abs(high[k] - z) < (id === 'king' && k ? 0.62 : 0.17), `${id}: ${[low[k], a, high[k], z]}`);
    }
  }
  const early = new Set<string>();
  for (let t = 0; t < 10; t++) painted({ t, s: {}, is: (...a: string[]) => a.includes('play'), put: (_: string, model: string, _at: Vec3, how: { size?: number }) => { assert.equal(how.size, 0); early.add(model); } } as never);
  assert.equal(early.size, Object.keys(boards).length);
  // The clock of a scene begins a moment before nought. Until 1 January 2027 that asked for the board number -1, and the scene stood there without any.
  for (const t of [-1, -0.03]) painted({ t, s: {}, is: (...a: string[]) => a.includes('play'), put: (_: string, model: string) => assert.ok(model in boards, `${model} at ${t} s`) } as never);
  // Nothing of it reaches into the window, and it is as wide as the hole in the boxes.
  const { m: gate } = seen.get('setGate')!, p = gate.out.position, x = GATE.wide - 0.06, mid = (GATE.low + GATE.high) / 2;
  const covers = (u: number, h: number) => { const { index: q } = gate.out; for (let i = 0; i < q.length; i += 3) { const t = [0, 1, 2].map((k) => [p[q[i + k] * 3], p[q[i + k] * 3 + 1]]), s = t.map((a, k) => { const b = t[(k + 1) % 3]; return (b[0] - a[0]) * (h - a[1]) - (b[1] - a[1]) * (u - a[0]); }); if (s.every((v) => v > 0) || s.every((v) => v < 0)) return true; } return false; };
  for (const [u, h] of [[0, mid], [x, mid], [-x, mid], [0, GATE.low + 0.08], [0, GATE.high - 0.08], [x, GATE.high - 0.08]]) assert.ok(!covers(u, h), `${u} ${h}`);
  for (const [u, h] of [[GATE.wide + 0.1, mid], [0, GATE.low - 0.2], [0, GATE.high + 0.2], [-2, mid]]) assert.ok(covers(u, h), `${u} ${h}`);
  // The three angles are the pose, also when it falls flat.
  for (const id of Object.keys(DRAWN)) {
    const i = c.piece(id); c.state.starts[i] = 1;
    for (let t = 1; t < 420; t += 7) { const pose = c.poseAt(i, t), a = angles(pose), e = new Matrix4().makeRotationFromEuler(new Euler(a.pitch, a.yaw, a.roll, 'YXZ')).elements, r = [0, 1, 2, 4, 5, 6, 8, 9, 10].map((k) => e[k]); assert.ok(r.every((v, k) => Math.abs(v - pose.r[k]) < 0.006), `${id} at ${t}`); }
  }
});
test('the first two rows do something else than sit there, change it only while nobody looks, and run like everybody', () => {
  const { g, s, step } = evening('play'), a = g.s.army, v = a.view as Gestured & typeof a.view, watch = poses.indexOf('spectate');
  const house = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.groups[a.group[i]]?.startsWith('seats')), front = house.slice(0, 24);
  const does = () => front.map((i) => v.gesture?.[i] ?? 0);
  let was = does(), kinds = new Set<number>(), turned = 0, changed = 0;
  // With his back to them first, then face to face.
  s.do({ do: 'teleport', player: 0, to: stagePoint(0, 0) });
  for (let k = 0; k < 1500; k++) {
    const seen = front.map((i) => watched({ g } as never, v.x[i], v.z[i]));
    step(1, { yaw: k < 850 ? 0.145 : 0.145 + Math.PI });
    const now = does();
    now.forEach((d, n) => { if (d !== was[n]) { changed++; if (k > 2 && seen[n] && v.pose[front[n]] === watch) assert.fail(`man ${n} jumps from ${was[n]} to ${d} in plain sight`); } kinds.add(d); if (Math.abs(Math.sin(v.yaw[front[n]] - 0.145)) > 0.4) turned++; });
    assert.ok(now.filter(stands).length <= 4);
    if (k === 600) assert.ok(new Set(now).size >= 5, 'all the same');
    was = now;
  }
  assert.ok(turned > 500 && changed > 20, `${turned} ${changed}`);
  for (const i of house) assert.ok(a.hp[i] === a.max[i] && v.pose[i] === watch);
  // It goes wrong. Nobody runs with a mug at his mouth.
  for (const i of front) a.startle[i] = 2;
  step(8);
  for (const i of front) assert.ok(v.pose[i] !== watch && !(v.gesture?.[i] ?? 0));
});
test('velvet hangs all the way round the flat curtains of the building, and its loose edge gives way without a jump', () => {
  for (const { wide, folds } of [...LEGS, { wide: 14.8, folds: 39 }]) for (let i = 0; i <= folds * 6; i++) {
    const old = built((i / (folds * 6) - 0.5) * wide, wide, folds);
    assert.ok(round(old, 1) > old + 0.04 && round(old, -1) < old - 0.04, `${wide}: ${i}`);
  }
  const hung = { velvetEdge: 7.95, velvetEdgeDark: 7.24 }, edges: { key: string; model: string; position: Vec3 }[] = [];
  curtains({ t: 0, put: (key: string, model: string, position: Vec3) => { if (model in hung) edges.push({ key, model, position }); } } as never, []);
  assert.equal(edges.length, 6);
  for (const n of edges) assert.ok(Math.abs(n.position[1] - hung[n.model as keyof typeof hung] - STAGE) < 0.05, `${n.key} does not end on the boards`);
  const { v, u } = LEGS[0], past = (k: number, n = 1) => stirred(u, v, Array.from({ length: n }, () => stagePoint(u + 0.1, v + k)));
  assert.deepEqual(stirred(u, v, []), [0, 0]);
  assert.ok(past(0.5)[1] < -0.1 && past(-0.5)[1] > 0.1, 'it does not give way');
  for (const n of [1, 6]) for (let k = -2; k < 2; k += 0.05) {
    const [a, b] = [past(k, n), past(k + 0.05, n)];
    assert.ok(Math.hypot(...a) <= 0.501 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3, `${n} at ${k}`);
  }
});
test('every act has a finite picture, and every signal and prop a line in SIGNALS.md', () => {
  const list = readFileSync(new URL('../../content/missions/SIGNALS.md', import.meta.url), 'utf8').split('## 08 ·')[1].split('\n## ')[0], named = new Set([...list.matchAll(/^\| ([^ |]+) \|/gm)].map((m) => m[1]));
  const used = new Set((mission.props ?? []).map((p) => p.id));
  JSON.stringify(mission, (_k, v) => { if (v && typeof v === 'object' && typeof v.signal === 'string') used.add(v.signal); return v; });
  // What is said by code, not by the mission's own list. A name put together from two parts has a star in the table.
  const dir = new URL('../../content/missions/08-command-performance/', import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts'))) for (const [, a, b, plus] of readFileSync(new URL(file, dir), 'utf8').matchAll(/signal: (?:'([^']+)'|`([^`$]+)[^`]*`)( \+)?/g)) used.add(b ? b + '*' : plus ? a + '*' : a);
  const known = (s: string) => named.has(s) || [...named].some((n) => (n.endsWith('*') && s.startsWith(n.slice(0, -1))) || (s.endsWith('*') && n.startsWith(s.slice(0, -1))));
  assert.deepEqual([...used].filter((s) => !known(s)), []);
  const people = [0, 1, 2, 3].map((i) => ({ id: 'cast' + i, kind: 'neighbour', mode: 'wait', position: [146, -33.67, 258], health: 100 }));
  for (const id of [...mission.acts!.map((a) => a.id), 'complete']) for (const cues of [[], [...named]]) {
    const s = { tick: 9000, players: [], people, vehicles: [{ id: 1, kind: 'bus', health: 100, position: [142, -36, 324], rotation: [0, 0.7, 0, 0.7] }], soldiers: { count: 0 }, objective: id === 'complete' ? null : { id, target: null, progress: 0 }, props: mission.props!.map((p) => ({ id: p.id, position: typeof p.at === 'string' ? mission.areas[p.at].center : p.at, active: true })) } as unknown as Snapshot;
    const f = new Timeline().read(mission, s, cues.map((phase) => ({ type: 'mission', id: mission.id, phase })));
    common(f, null, 1); performance(f);
    assert.equal(new Set(f.notes.map((n) => n.key)).size, f.notes.length, id);
    for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), id + ' ' + n.key);
  }
});

test('losing both buses retries the bridge with a usable bus', () => {
  for (const crew of [1, 4]) {
    const { g, c, step } = evening('bridge', crew);
    c.vehicle('bus')!.health = 0;
    g.s.time += 31;
    step(1);
    assert.equal(bus(c)?.tag, 'second');
    c.vehicle('second')!.health = 0;
    step(2);
    assert.ok(bus(c), 'both buses wrecked, nobody can depart');
    assert.equal(c.id, 'bridge');
    assert.equal(g.s.acts.retries, 1);
    g.s.players[0].position = [...bus(c)!.position];
    // The last of them still has to get round the bus and into a seat before it goes.
    cast.forEach((_, i) => { c.counters['aboard/' + i] = c.tick; });
    assert.ok(!g.mission.acts![g.s.step].done(c));
    cast.forEach((_, i) => { c.counters['aboard/' + i] = c.tick - 8 * 30; });
    assert.ok(g.mission.acts![g.s.step].done(c));
  }
});

test('a blocked aisle cannot leave the audience hanging above the floor', () => {
  const { g, step } = evening('fall'), a = g.s.army, v = a.view;
  const seats = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.groups[a.group[i]]?.startsWith('seats'));
  assert.equal(seats.length, 60);
  const dropped = new Set<number>(), outside = new Set<number>(), crossed = new Set<number>();
  for (let t = 0; t < 40 * 30; t++) {
    const before = seats.map((i) => v.y[i]);
    step(1);
    for (const [k, i] of seats.entries()) {
      if (outside.has(i)) continue;
      // Crossing the doorway is what counts. A spectator still in view runs on
      // along the corridor, with his health and identity intact.
      const [u, w] = across(v.x[i], v.z[i]);
      // The wall is ten metres out. Where he is in that very tick counts, and not where he is two metres on: some leave the door at a slant.
      if (Math.abs(u) < 9.6) crossed.delete(i);
      else if (Math.abs(u) >= 10 && !crossed.has(i)) {
        const [x, , z] = stagePoint(Math.sign(u) * 10, w);
        assert.ok(a.hp[i] <= 0 || !g.world.blocked(x, v.y[i], z, 0.25, 1.6), `spectator ${i} missed the door`);
        crossed.add(i);
      }
      if (a.hp[i] > 0 && Math.abs(u) >= 12.2) { assert.ok(crossed.has(i)); outside.add(i); }
      if (a.hp[i] <= 0 || v.pose[i] !== poses.indexOf('patrol')) continue;
      const floor = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
      if (v.y[i] - floor <= 0.35) continue;
      dropped.add(i);
      assert.ok(v.y[i] < before[k], `spectator ${i} stopped above the aisle at tick ${t}`);
    }
  }
  assert.ok(dropped.size > 0, 'the crowd stepped off the risers');
  assert.equal(outside.size, seats.length, 'everyone made it through a side door alive');
});

test('the horn calls the cast and the bus can leave with a missing actor', () => {
  const { c, put, step, g } = evening('bridge');
  put(areas.busStop.center);
  step(2);
  assert.ok(c.counters.called !== undefined && c.counters['bus/wait'] !== undefined);
  assert.equal(g.s.objective?.goal, 'Cover the bus');
  assert.ok(!readyToLeave(c));
  c.counters['bus/wait'] = g.s.time - 36 * 30;
  assert.ok(readyToLeave(c));
  c.counters['aboard/0'] = g.s.time;
  assert.ok(!readyToLeave(c), 'somebody is still on the steps');
});

test('the house breaks a stalled Herald phase after the thrown boot reaches him', () => {
  const { c, step, heard } = evening('herald');
  step(2);
  c.counters.fight = c.tick - 61 * 30;
  step(10);
  assert.ok(heard.includes('house/throws'));
  assert.equal(hits(c), 0);
  step(35);
  assert.equal(hits(c), 1);
  assert.ok(hiding(c));
});

test('the Herald takes over the battle after a short wait even if the party stays in the wings', () => {
  const { c, put, step, heard } = evening('battle');
  put(areas.shop.center);
  step(3);
  assert.ok(c.counters['battle/pause'] > 0);
  c.counters['battle/pause'] = 25 * 30;
  c.counters['battle/next'] = c.tick;
  step(6);
  assert.ok(heard.includes('cue/battle/0'));
});
