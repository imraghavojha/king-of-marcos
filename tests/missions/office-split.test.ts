import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Button } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { actTick, enterAct, mapTick } from '../../src/sim/acts.ts';
import { wound } from '../../src/sim/combat.ts';
import { remember } from '../../src/sim/told.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Turns } from '../../src/client/core/turns.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import { officeHours } from '../../src/client/stage/missions/14.ts';
import { reachable } from '../../src/sim/offers.ts';
import { errandTick } from '../../src/sim/errands.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { recoil, talk } from '../../src/client/stage/film/scenes/office-hours.ts';
import office from '../../content/missions/14-office-hours/index.ts';
import { loadAt, seat } from '../../content/missions/14-office-hours/crane.ts';
import { areas, targets } from '../../content/missions/14-office-hours/places.ts';
import { bench, PROOF, stands, words } from '../../content/missions/14-office-hours/bench.ts';

const member = (id: number) => ({ id, character: CHARACTERS[id], name: '' });
const level = await levelFor(office.id);
function fixture(city: boolean) {
  const g = new Game({ seed: 1, mission: office.id, players: [member(0)] }, city ? level() : { mission: office, capacity: 400 });
  const fresh = g.save();
  return (count: number) => {
    while (g.s.players.length > 1) g.removePlayer(g.s.players.at(-1)!.id);
    g.restore(fresh);
    while (g.s.players.length < count) g.addPlayer(member(g.s.players.length));
    return g;
  };
}
const flat = fixture(false);
let cityGame: ReturnType<typeof fixture>;
function start(act: string, count = 1, city = false) {
  const g = city ? (cityGame ??= fixture(true))(count) : flat(count);
  if (act !== 'site') enterAct(g, office.acts.findIndex(a => a.id === act));
  return g;
}
// Jump only the intervening time. Use real act ordering, course poses and saved signals.
function step(g: Game, dt = 1) {
  g.events.length = 0;
  g.s.time += dt;
  g.world.course!.now = g.s.time;
  actTick(g);
  remember(g);
  return g.events.map(e => e.type === 'mission' ? e.phase : e.type === 'line' ? e.id : '');
}
function board(g: Game) {
  g.s.players[0].position = [...areas.top.center];
  step(g); step(g, 361);
  assert.equal(g.runtime.big, 'hook');
  g.s.players[0].position = loadAt(0, seat(0, 0));
  step(g, 165);
  assert.equal(g.runtime.big, 'out');
}
test('a new player joins the moving deck even beside the right rail', () => {
  const g = start('site', 1, true), deck = g.world.course!;
  board(g);
  step(g, 123);
  g.s.players[0].position = loadAt(g.runtime.piece('load'), seat(1.3, 0));
  for (let id = 1; id < 4; id++) {
    g.addPlayer(member(id));
    const at = g.s.players[id].position;
    assert.equal(deck.under(at, g.s.time), deck.piece('load'));
    for (const p of g.s.players.slice(0, id)) assert.ok(Math.hypot(at[0]-p.position[0], at[2]-p.position[2]) > 0.65);
  }
  for (let t = 0; t < 12; t++) g.tick();
  for (const p of g.s.players) assert.equal(deck.under(p.position, g.s.time), deck.piece('load'));
});
test('waiting on the landing past ninety seconds still requires a rider', () => {
  const g = start('site');
  g.s.players[0].position = [...areas.top.center];
  step(g); step(g, 361); step(g, 2700); step(g, 900);
  assert.equal(g.runtime.big, 'hook');
  assert.equal(g.runtime.piece('load'), 0);
  g.s.players[0].position = loadAt(0, seat(0, 0));
  step(g);
  assert.equal(g.runtime.big, 'out');
});
test('a friend on the hill cannot interrupt the cable breaking or the landing', () => {
  const g = start('site', 2);
  board(g);
  g.s.players[1].position = [...areas.slope.center];
  const signals = [138, 132, 180, 138, 169, 181].flatMap(dt => step(g, dt));
  for (const key of ['crane/rope', 'crane/in', 'crane/home', 'big/over']) assert.ok(signals.includes(key), key);
  assert.equal(g.runtime.id, 'store');
});
test('a split at Come here keeps the conversation through a save and releases it on drawing', () => {
  const g = start('forge', 4), c = g.runtime;
  g.s.players[0].position = [...stands[0]];
  step(g); step(g, 361); step(g, 241);
  assert.equal(c.big, 'come');
  g.s.players[3].position = [...areas.slope.center];
  step(g);
  g.resumeFrom(g.save());
  assert.equal(c.id, 'forge');
  assert.ok(g.s.weaponsLowered && c.prop('proof')!.active && !c.prop('chain')!.active);
  g.s.kit[0].frame.buttons = Button.fire;
  for (let i = 0; i < 16; i++) step(g);
  step(g, 40);
  assert.equal(c.id, 'store');
  assert.ok(!g.s.weaponsLowered && !c.prop('proof')!.active && !c.prop('lay')!.active && c.prop('chain')!.active);
  g.resumeFrom(g.save());
  assert.equal(talk.on(new Timeline().read(office, g.tick().snapshot)), false);
});
for (const reason of ['dead master', 'open chain']) test('no workshop truce with an already ' + reason, () => {
  const g = start('forge'), a = g.s.army;
  if (reason === 'dead master') wound(g, a.group.indexOf(a.groups.indexOf('master')), 1000, [0,0,1], 'bullet');
  else g.runtime.activate(g.s.props.findIndex(p => p.id === 'chain'));
  g.s.players[0].position = [...stands[0]];
  const events = [1, 75, 130, 160, 241].flatMap(dt => step(g, dt));
  assert.ok(!events.includes(words.rule.line) && !events.includes(words.here.line));
  assert.ok(!g.s.weaponsLowered && !g.runtime.prop('proof')!.active);
  if (reason === 'dead master') assert.ok(g.runtime.prop('chain')!.active);
});
test('the first player under the lamp waits for the runners and the student', () => {
  const g = start('gun', 4), c = g.runtime;
  g.s.players.forEach(p => { p.position = [...areas.nook.center]; });
  g.s.players[3].position = [...areas.inside.center];
  Object.assign(g.s.counters, {'gun/at': 2, 'gun/fired': 1});
  step(g, 12); step(g, 166); step(g); step(g, 25);
  assert.equal(c.id, 'learned');
  const student = c.person('classmate')!;
  const away = [...student.position] as typeof student.position;
  student.position = [...areas.inside.center];
  step(g);
  assert.equal(c.id, 'learned');
  student.position = away;
  g.s.players.forEach(p => { p.position = [...areas.inside.center]; });
  step(g);
  assert.equal(c.id, 'learned');
  c.person('classmate')!.position = [...areas.inside.center];
  step(g);
  assert.equal(c.id, 'last');
  step(g, 25);
  assert.equal(g.s.objective, null);
});

const use = (g: Game, id: string) => g.runtime.activate(g.s.props.findIndex(p => p.id === id));
function talking(count = 1) {
  const g = start('forge', count);
  g.s.players[0].position = [...stands[0]];
  for (const dt of [1, 361, 241, 380]) step(g, dt);
  assert.equal(g.runtime.big, 'talk');
  g.s.counters['bn/near'] = g.s.time - 100;
  g.s.counters['bn/quiet'] = 1;
  return g;
}
test('on foot the smith asks his question without mentioning a beam', () => {
  const g = talking(), lines = step(g);
  assert.ok(lines.some(x => x.endsWith('Are you smiths?')));
  assert.ok(!lines.some(x => x.includes('beam')));
});
test('the fourth player looking around back at the yard cannot answer for the listener', () => {
  const g = talking(4);
  step(g);
  g.s.players[3].pitch = 0.5; step(g, 65);
  g.s.players[3].pitch = -0.5; step(g, 3);
  step(g, 50);
  assert.equal(g.s.counters['bn/open'], 1);
  assert.ok(!g.s.told.some(x => x.id === 'bench/yes'));
  g.s.players[0].pitch = 0.5; step(g);
  g.s.players[0].pitch = -0.5; step(g);
  assert.ok(g.s.told.some(x => x.id === 'bench/yes'));
});
test('the screen passes the final question for both answer windows', () => {
  const g = talking(), turns = new Turns(), acts = new Set<string>(office.acts.map(a => a.id));
  Object.assign(g.s.counters, {'bn/ask': 3, 'bn/said/notches': 1, 'bn/said/look': 1});
  g.s.used.push('lay');
  let seen = 0;
  for (let i = 0; i < 1000 && !g.s.counters['bn/end']; i++) {
    g.s.time++; g.events.length = 0;
    bench(g.runtime);
    const out = turns.pass(g.events, g.s.time / 30, office.id, acts);
    if (out.some(e => e.type === 'line' && e.id === words.come.line)) seen++;
    if (g.s.counters['bn/open']) assert.equal(seen, 1 + (g.s.counters['bn/again'] ?? 0));
  }
  assert.equal(seen, 2);
  assert.ok(g.s.counters['bn/end']);
});
test('caught at the tank shortens the pressure wave with the damage', () => {
  const g = talking();
  Object.assign(g.s.counters, {'bn/end': 2, 'bn/ended': g.s.time});
  step(g, 51); step(g);
  const wave = g.world.course!.state.calls!.find(o => o.kind === 'wave')!;
  step(g, 91);
  assert.equal(g.s.counters['boiler/burst'], wave.hit);
});
test('drawing after cutting the rope cannot call reinforcements', () => {
  const g = start('forge');
  assert.ok(use(g, 'bell'));
  g.s.players[0].position = [...stands[0]];
  step(g); step(g, 361);
  g.s.kit[0].frame.buttons = Button.fire;
  for (let i = 0; i < 16; i++) step(g);
  assert.ok(g.s.told.some(t => t.id === 'bench/drawn'));
  assert.ok(!g.s.told.some(t => t.id === 'bell/rung' || t.id === 'bell/runs'));
  assert.equal(g.s.acts.sends.length, 0);
});
test('the gun stays with its owner across roster changes and returns when they leave', () => {
  const g = talking(4);
  g.s.players[2].position = [PROOF[0]+0.9, -5.07, PROOF[2]];
  g.s.counters['work/proof'] = 9;
  step(g);
  assert.ok(g.runtime.prop('lay')!.active);
  g.removePlayer(1);
  const frame = new Timeline().read(office, g.tick().snapshot);
  officeHours(frame);
  const gun = frame.notes.find(n => n.key === 'shopGun')!;
  assert.ok(Math.abs(gun.position[0] - PROOF[0]) < 2);
  g.removePlayer(2);
  // A teammate could be one tick from finishing the hold. Work runs
  // before mission beats, so the offer has to close on departure.
  assert.ok(!use(g, 'lay'), 'no owner between departure and the next act tick');
  step(g);
  assert.ok(!use(g, 'lay') && g.runtime.prop('proof')!.active);
  g.s.players[1].position = [PROOF[0]+1, -5.07, PROOF[2]];
  g.s.counters['work/proof'] = 9;
  step(g);
  assert.ok(g.runtime.prop('lay')!.active, JSON.stringify([g.runtime.id, g.runtime.big, g.s.players.map(p => [p.id,p.health]), g.s.counters['bn/carrier']]));
  assert.equal(g.s.counters['bn/carrier'], 3);
});
test('no horn or stone from destroyed trebuchets', () => {
  const g = start('site'), a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'siege') wound(g, i, 1e5, [1,0,0], 'blast');
  g.s.players[0].position = [-791.8,7.4,267.35];
  g.s.players[0].yaw = -1.57;
  const events = [120,30,72].flatMap(dt => step(g, dt));
  assert.ok(!events.some(x => ['siege/horn','stone/loose','stone/hit'].includes(x)));
});
function turning(t: number) {
  const g = start('gun');
  g.s.players[0].position = [...areas.fuse.center];
  assert.ok(use(g, 'hoist'));
  step(g);
  g.s.counters['gun/turn'] = t * 30 - 1;
  step(g);
  return g;
}
test('lighting during rotation points to the fuse and hits the target in the film', () => {
  const g = turning(19);
  assert.equal(g.s.objective!.goal, 'Light the fuse');
  const target = g.s.objective!.target;
  assert.ok(use(g, 'fuse'));
  step(g); step(g, 66);
  const snapshot = g.tick().snapshot;
  const shot = recoil.shots[1].place!({snapshot} as ClientContext, [0,0,0]);
  assert.deepEqual(shot.origin, targets[g.s.counters['gun/at']].at);
  assert.deepEqual(shot.origin, areas.camp.center);
  assert.deepEqual(target, areas.fuse.center);
});
for (const target of targets) test('only the struck target disappears at ' + target.id, () => {
  const g = turning(target.from);
  assert.ok(use(g, 'fuse'));
  step(g); step(g, 66); step(g, 10);
  const f = new Timeline().read(office, g.tick().snapshot);
  officeHours(f);
  assert.equal(f.notes.some(n => n.key === 'powder0'), target.id !== 'wagons');
  assert.equal(f.notes.some(n => n.key === 'campFire'), target.id !== 'camp');
});
test('breaking a workshop after a wave cannot order the other version too', () => {
  const g = turning(2);
  step(g, 91);
  g.s.counters['boiler/opened'] = g.s.time - 215;
  g.s.used.push('chain');
  step(g); step(g, 270);
  assert.ok(use(g, 'printers')); step(g);
  for (const key of ['gun/first','gun/second']) {
    const sent = Object.keys(g.s.acts.beats).filter(k => k.startsWith(key) && g.s.acts.beats[k]);
    assert.equal(sent.length, 1);
  }
});
test('the student cannot light an untouched fuse from the bench', () => {
  const g = turning(35);
  step(g, 391); step(g, 49); step(g, 66);
  assert.equal(g.s.counters['gun/lit'], undefined);
  assert.ok(g.runtime.prop('fuse')!.active);
  g.runtime.person('classmate')!.position = [...areas.fuse.center];
  step(g); step(g, 49); step(g, 66);
  assert.ok(g.s.counters['gun/fired']);
});
for (const [area, reward] of [['supple','heal'], ['class3','ammo'], ['slope','brick'], ['slope','ammo']] as const) {
  test(area + ' ' + reward + ' has a separate clear place on its floor', () => {
    const g = start('site', 1, true), w = g.world, [X,,Z] = areas[area].center;
    const p = g.s.pickups.find(p => p.reward === reward && Math.hypot(p.position[0]-X,p.position[2]-Z) < 3)!;
    const [x,y,z] = p.position, floor = w.groundHeight(x,z,y+0.6);
    assert.ok(Math.abs(y-floor) < 0.08, String(floor));
    // At the edge of Supple the survey is below the drawn classroom slab.
    if (area === 'supple') assert.ok(Math.abs(floor - 10.17) < 0.08);
    assert.ok(!w.blocked(x,y+0.05,z,0.04,0.12));
    assert.ok(!w.blocked(x,floor+0.05,z,0.35,1.6));
    assert.ok(g.s.pickups.every(q => q === p || Math.hypot(q.position[0]-x,q.position[2]-z)>0.7));
    const player = g.s.players[0];
    player.position = [x,floor,z]; player.health = 45;
    assert.ok(reachable(g, player, p.position));
    if (reward === 'heal') assert.ok(g.tick().snapshot.players[0].health > 45);
  });
}
test('the student can run from the workshop to the match and then the lamp', () => {
  const g = start('gun', 1, true), c = g.runtime, h = c.person('classmate')!;
  // The first act tick opens the workshop doors. The map picks up the changes before she leaves.
  step(g);
  mapTick(g, Infinity);
  const walk = (ticks: number) => {
    for (let i = 0; i < ticks; i++) { g.s.time++; errandTick(g); }
  };
  walk(1050);
  assert.ok(use(g, 'hoist'));
  step(g);
  g.s.counters['gun/turn'] = 35 * 30 - 1;
  step(g);
  walk(2400);
  assert.ok(Math.hypot(...h.position.map((v,i) => v-areas.fuse.center[i])) < 2.2, String(h.position));
  step(g); step(g, 49); step(g, 66);
  assert.ok(g.s.counters['gun/fired']);
  step(g, 10); step(g, 166);
  assert.equal(c.id, 'learned');
  g.s.players[0].position = [...areas.inside.center];
  walk(2400); step(g);
  assert.equal(c.id, 'last', String(h.position));
});

test('losing the smith during the truce releases the table and gives no further commands', () => {
  const g = start('forge'), c = g.runtime, a = g.s.army;
  g.s.players[0].position = [...stands[0]];
  step(g); step(g, 361);
  assert.ok(g.s.weaponsLowered);
  wound(g, a.group.indexOf(a.groups.indexOf('master')), 1000, [0,0,1], 'bullet');
  const events = step(g, 241);
  assert.ok(!events.includes(words.here.line) && !g.s.weaponsLowered);
  assert.ok(!c.prop('proof')!.active && c.prop('chain')!.active);
});
test('the surviving engine throws from its own arm and a stone already in flight still lands', () => {
  const g = start('site'), a = g.s.army;
  const engines = Array.from({ length: a.view.count }, (_,i) => i).filter(i => a.groups[a.group[i]] === 'siege');
  const kill = (i: number) => wound(g, i, 1e5, [1,0,0], 'blast');
  g.s.players[0].position = [-791.8,7.4,267.35];
  g.s.players[0].yaw = -1.57;
  assert.ok(step(g, 120).includes('siege/horn'));
  kill(engines[0]);
  assert.ok(step(g, 30).includes('stone/loose'));
  assert.equal(g.s.missiles.at(-1)!.position[0], a.view.x[engines[1]]);
  kill(engines[1]);
  assert.ok(step(g, 72).includes('stone/hit'));
});
