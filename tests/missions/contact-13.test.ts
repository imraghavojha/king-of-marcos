import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import loop from '../../content/missions/13-bus-loop/index.ts';
import { ids, queueSlot } from '../../content/missions/13-bus-loop/places.ts';
import { aboard, edge, ROLL, WALL } from '../../content/missions/13-bus-loop/bridge.ts';
import { board } from '../../content/missions/13-bus-loop/crowd.ts';
import { lines } from '../../content/missions/13-bus-loop/lines.ts';
import { exit } from '../../src/sim/vehicles.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Nobody comes out of nothing, and nobody stands in somebody else (docs/CONTACT.md). On flat, empty ground.
const start = (mission: Mission) => new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: { ...mission, structures: [], heroSets: undefined }, capacity: 400 });
function tick(g: Game, at: Vec3, to?: Vec3) {
  const p = g.s.players[0];
  p.position = [...at]; p.velocity = [0, 0, 0]; p.health = 100;
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: to ? Math.atan2(at[0] - to[0], at[2] - to[2]) : 0, pitch: 0, weaponSlot: 0, buttons: 0 });
  g.tick();
}
test('13: whoever fights on the bridge has come with the tower, and nobody is set down on it before your eyes', () => {
  const g = start(loop as Mission), LOOP: Vec3 = [-586, 13.6, -39];
  g.runtime.act({ director: false });
  for (const id of ids) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; }
  // He runs for the stair of the garage while it comes, and has it behind him.
  for (let i = 0; i < (ROLL + 3) * 30; i++) tick(g, LOOP, [-610, 14, 0]);
  assert.equal(g.s.objective?.id, 'tower');
  const a = g.s.army, v = a.view, known = new Set(v.id.subarray(0, v.count)), out: string[] = [];
  for (let i = 0; i < 30 * 30; i++) {
    tick(g, WALL, aboard(0, 12, 0));
    for (let k = 0; k < v.count; k++) if (!known.has(v.id[k])) { known.add(v.id[k]); if (a.groups[a.group[k]] !== 'ladder') out.push(`${g.runtime.big}: ${a.groups[a.group[k]]} ${v.unit[k]}`); }
  }
  assert.deepEqual(out, []);
  assert.ok(g.runtime.alive('bridgemen') > 4, 'and they do come over it');
});
test('13: whoever presses E at the parked bus stays where he stands and hears its driver, and he is not offered the wheel until it goes', () => {
  for (const act of ['queue', 'tower', 'out']) {
    const g = start(loop as Mission), p = g.s.players[0], heard: string[] = [];
    g.runtime.act({ director: false });
    g.runtime.act({ goto: act });
    for (let i = 0; i < 6; i++) tick(g, [-586, 13.6, -39]);
    const bus = g.s.vehicles.find((v) => v.tag === 'coach')!, seats = g.s.players.map((q) => q.vehicle);
    if (act === 'out' && seats[0] !== null) exit(g, p);
    const by: Vec3 = [bus.position[0] - 2, bus.position[1], bus.position[2] + 1.5];
    tick(g, by); tick(g, by);
    if (act === 'out') { assert.equal(p.use, 'drive', 'now it goes, and it is offered'); continue; }
    assert.notEqual(p.use, 'drive', act);
    for (let i = 0; i < 90; i++) {
      p.health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: i % 14 === 0 ? Button.use : 0 });
      const from = [...p.position], { events } = g.tick() as { events: SimEvent[] };
      assert.equal(p.vehicle, null, act);
      assert.ok(Math.hypot(p.position[0] - from[0], p.position[2] - from[2]) < 0.4, `${act}: from ${from} to ${p.position}`);
      assert.ok(!events.some((e) => e.type === 'moved' || e.type === 'brought'), act + ': a black picture');
      for (const e of events) if (e.type === 'line') heard.push(e.id);
    }
    assert.ok(heard.includes((act === 'queue' ? lines.idleQueue : lines.seat).line), `${act}: ${heard}`);
  }
});
test('13: nobody gathers in the path of the tower while the queue is forming', () => {
  const g = start(loop as Mission);
  g.runtime.act({ director: false });
  g.runtime.act({ goto: 'queue' });
  // Facing away from the drive, far enough that the hidden spawn would pass.
  for (let i = 0; i < 30; i++) tick(g, [-592.7, 13.6, -41], [-560, 12, 10]);
  assert.equal(g.runtime.alive('gawkers'), 0);
});
test('13: those who look at the fallen tower are there when the bus comes by, and nobody saw them come', () => {
  const g = start(loop as Mission), a = g.s.army, many = () => g.runtime.alive('gawkers'), BUS: Vec3 = [-592.7, 13.6, -41];
  g.runtime.act({ director: false });
  g.runtime.act({ goto: 'out' });
  // He looks at the place where they are going to stand: nobody comes. On the empty plain nothing else hides it.
  for (let i = 0; i < 60; i++) { if (g.s.players[0].vehicle !== null) exit(g, g.s.players[0]); tick(g, BUS, [-622, 12, -84]); }
  assert.equal(many(), 0);
  for (let i = 0; i < 30; i++) tick(g, BUS, [-560, 12, 10]);
  assert.equal(many(), 6, 'he has turned round once');
  assert.ok(a.view.count >= 6);
});

test('13: the line stays in view and a neighbour part way down the stairs is still there when somebody follows', () => {
  const g = start(loop as Mission), c = g.runtime, p = g.s.players[0];
  // Four players, seed 3 at step 10212. Then the neighbour beside a player on the stairs, seed 2 at step 13683.
  const line: Vec3[] = [[-574.4, 13.9, -38], [-572.6, 13.87, -40.6], [-578.4, 13.8, -36.8]];
  ids.forEach((id, i) => { c.person(id)!.position = line[i]; });
  c.act({ person: 'wall0', kind: 'neighbour', at: [-606.56, 20, -4.62] });
  p.position = [-608, 24.91, -5]; p.yaw = -Math.PI / 4;
  for (let i = 0; i < 60; i++) {
    assert.equal(board(c), false);
    for (const id of [...ids, 'wall0']) assert.ok(c.person(id), id + ' gone while watched');
    g.s.time++;
  }
  // A glance away does not take anyone away. Once the bus rounds the corner the whole group can board.
  p.position = [-710, 13, -115]; p.yaw = 0.8;
  assert.equal(board(c), false);
  g.s.time += 15;
  assert.ok(board(c));
  assert.equal(g.s.people.length, 0);
});

test('13: a friend watching only the tail of the queue keeps the group on the kerb', () => {
  const g = start(loop as Mission), c = g.runtime, p = g.s.players[0];
  const end = queueSlot('deck', 3);
  p.position = [end[0] + 3, end[1], end[2]];
  p.yaw = -Math.PI / 2;
  c.person('deck')!.position = [end[0] - 17, end[1], end[2]];
  board(c);
  g.s.time += 30;
  board(c);
  assert.ok(c.person('deck'));
});

test('13: sounding the horn does not erase the people at the kerb before the group boards', async () => {
  const { Frame } = await import('../../src/client/stage/score.ts'), { busLoop } = await import('../../src/client/stage/missions/13.ts');
  const g = start(loop as Mission), s = structuredClone(g.tick().snapshot);
  const cues = new Map(ids.map((id) => ['queue/' + id, s.tick - 900] as const));
  const draw = (act: string) => {
    const f = new Frame(g.mission, s, cues, act, 0);
    busLoop(f);
    return new Map(f.notes.map((n) => [n.key, n.position]));
  };
  const before = draw('tower'), after = draw('out');
  for (const key of ['jackson1', 'jackson2', 'jackson3', 'jackson4', 'deck1', 'deck2', 'deck3']) {
    assert.ok(before.has(key), key);
    assert.deepEqual(after.get(key), before.get(key), key + ' vanished at the horn');
  }
  assert.ok(!after.has('rider9'));
  s.people = s.people?.filter((p) => p.id !== 'jackson');
  const aboard = draw('out');
  assert.ok(aboard.has('rider9') && !aboard.has('jackson1') && aboard.has('deck1'));
});

test('the tower climbers start at the foot and climb continuously before vaulting the lip', () => {
  const g = start(loop as Mission), street: Vec3 = [-586, 13.6, -39];
  g.runtime.act({director:false});
  for (const id of ids) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; }
  for (let j=0; j<(ROLL+3)*30; j++) tick(g,street,[-610,14,0]);
  const {army:a}=g.s, v=a.view, last=new Map<number,Vec3>();
  let over=0;
  for(let j=0;j<30*30;j++){
    tick(g,WALL,aboard(0,12,0));
    for(let k=0;k<v.count;k++){
      if(a.groups[a.group[k]]!=='ladder'||!a.hp[k]||!a.climb[k]) continue;
      const p:Vec3=[v.x[k],v.y[k],v.z[k]], old=last.get(v.id[k]);
      if (!old) assert.ok(p[1]<14, 'first seen at '+p);
      else assert.ok(Math.hypot(...p.map((x,n)=>x-old[n]))<0.42, 'jump from '+old+' to '+p);
      if(p[1]>25.9) over++;
      last.set(v.id[k],p);
    }
  }
  assert.ok(last.size>=1 && over>0, 'climbers '+last.size+', over '+over);
});

test('no climber appears on the first rung while it is in sight from the street', () => {
  const g = start(loop as Mission), street: Vec3 = [-586, 13.6, -39];
  g.runtime.act({director:false});
  for (const id of ids) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; }
  for (let j=0; j<(ROLL+3)*30; j++) tick(g, street, [-610,14,0]);
  for (let j=0; j<900 && g.s.counters['ladders/up']===undefined; j++) tick(g,WALL,aboard(0,12,0));
  assert.ok(g.s.counters['ladders/up']!==undefined);
  const foot=edge(7.5,2.9,13.5), near=edge(7.5,8,13.5);
  for (let j=0; j<120; j++) tick(g,near,foot);
  assert.ok(g.runtime.sees(foot,60));
  assert.equal(g.s.counters['climbed/1'],undefined);
  for (let j=0; j<15; j++) tick(g,near,edge(7.5,17,13.5));
  assert.equal(g.s.counters['climbed/1'],1);
  for (let j=0; j<65; j++) tick(g,near,edge(7.5,17,13.5));
  assert.equal(g.s.counters['climbed/1'],1, 'the delayed queue still keeps its spacing');
});

test('13: the two neighbours hold the roof before the crew can see it from the queue', () => {
  const g = start(loop as Mission), c = g.runtime;
  tick(g, [-530, 5, -16]);
  tick(g, [-530, 5, -16]);
  const watch = ['wall0', 'wall1'].map(id => c.person(id));
  assert.ok(watch.every(p => p?.kind === 'neighbour'));
  assert.ok(!c.person('wallHurt'));
  for (const id of ['queue', 'tower']) {
    c.act({ goto: id });
    for (let t = 0; t < 8; t++) tick(g, [-578, 14, -39], [-608, 25, -42]);
    assert.equal(g.s.objective?.id, id);
    for (const p of watch) assert.equal(c.person(p!.id), p);
  }
  assert.ok(c.person('wallHurt'));
});
