import assert from 'node:assert/strict';
import test from 'node:test';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { actTick, enterAct } from '../../src/sim/acts.ts';
import { remember } from '../../src/sim/told.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';
import { HURT, SAFE, WALL } from '../../content/missions/13-bus-loop/bridge.ts';
import { areas, groups, ids } from '../../content/missions/13-bus-loop/places.ts';
import { lines } from '../../content/missions/13-bus-loop/lines.ts';
import loop from '../../content/missions/13-bus-loop/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Step just the act clock at the boundaries, leaving the people where they stood.
function fixture(two: boolean) {
  const players = (['raghav', 'aadin'] as const).slice(0, two ? 2 : 1).map((character, id) => ({ character, id, name: '' }));
  const g = new Game({ seed: 1, mission: loop.id, players }, { mission: { ...loop, heroSets: undefined }, capacity: 400 });
  const fresh = g.save();
  return () => { g.restore(fresh); return g; };
}
const solo = fixture(false), pair = fixture(true);
function scene(act: string, two = false) {
  const g = two ? pair() : solo();
  const c = g.runtime;
  enterAct(g, loop.acts.findIndex(a => a.id === act));
  function step(dt = 1) {
    g.events.length = 0;
    g.s.time += dt;
    g.world.course!.now = c.tick;
    actTick(g);
    remember(g);
    return g.events.flatMap(e => e.type === 'line' ? [e.id] : e.type === 'mission' ? [e.phase] : []);
  }
  function draw(elapsed: number) {
    const s = g.tick().snapshot;
    const f = new Frame(g.mission, s, new Map(g.s.told.map(t => [t.id, t.at])), s.objective?.id ?? 'complete', elapsed);
    busLoop(f);
    return f.notes;
  }
  return { g, c, p: c.players[0], step, draw };
}

function comes() {
  const s = scene('tower');
  s.p.position = [...WALL];
  for (const dt of [1, 361, 300]) s.step(dt);
  assert.equal(s.c.big, 'comes');
  return s;
}

for (const attach of [false, true]) test('13: ' + (attach ? 'the hook pulls once' : 'the fire takes the tower without a false cable pull'), () => {
  const { g, c, step, draw } = comes();
  for (const dt of [3000, 70, 69, 370, 2029]) step(dt);
  assert.equal(c.big, 'across');
  assert.ok(c.prop('eye')?.active);
  assert.ok(g.s.told.some(t => t.id === 'tower/burns'));
  if (attach) assert.ok(c.activate(g.s.props.findIndex(p => p.id === 'eye')));
  const events = step();
  assert.equal(events.includes(lines.hooked.line), attach);
  assert.equal(events.includes('hook/taut'), attach);
  const notes = draw(0);
  assert.equal(notes.some(n => n.key === 'cable13'), attach);
  if (!attach) assert.ok(notes.some(n => n.key === 'burningPost'));
  for (const dt of [271, 781, 148, 181]) step(dt);
  assert.equal(c.id, 'out');
});

test('13: one walker at the hall cannot finish for a friend still beside the bus', () => {
  const { c, p, step } = scene('out', true);
  c.players[1].position = [...areas.bus.center];
  p.position = [...areas.lobby.center];
  step(40);
  step(361);
  assert.equal(c.id, 'out');
  c.vehicle('coach')!.position = [...areas.drive.center];
  step();
  assert.equal(c.id, 'counted');
});

test('13: with both buses lost the pickup and the last student are at Tower Hall', () => {
  const { c, p, step, draw } = scene('out');
  c.vehicle('coach')!.health = 0;
  step(35);
  c.vehicle('second')!.health = 0;
  const calls = step(100);
  assert.equal(c.id, 'out');
  p.position = [...areas.lobby.center];
  calls.push(...step());
  assert.equal(c.id, 'counted');
  step(32);
  const first = draw(5).find(n => n.model === 'actor' && n.key === 'down0')!.position;
  const crowd = draw(9.1).filter(n => n.model === 'actor' && /^(down\d+|safe\d+|asleep)$/.test(n.key));
  assert.equal(crowd.length, 18);
  const last = draw(15).find(n => n.key === 'asleep')?.position;
  for (const at of [first, last]) assert.ok(at && Math.hypot(at[0] + 420, at[2] - 221) < 12, String(at));
  assert.ok(calls.includes(lines.late.line));
  assert.ok(c.vehicle('van'));
});

test('13: blocked groups get the van, no seats or calls for eighteen at the loop', () => {
  const { g, c, step, draw } = scene('queue', true);
  for (const id of ids) c.counters['go/' + id] = c.counters['leaving/' + id] = 1;
  const calls = step(1352);
  assert.equal(c.id, 'tower');
  calls.push(...step(16));
  assert.ok(calls.includes(lines.late.line));
  assert.ok(!calls.includes(lines.full.line));
  for (const id of ids) assert.equal(c.counters['in/' + id], undefined);
  enterAct(g, loop.acts.findIndex(a => a.id === 'out'));
  g.s.people.length = 0;
  assert.ok(!draw(2).some(n => /^rider\d+$/.test(n.key)));
});

test('13: a missing leader does not add that group to the two at the kerb', () => {
  const { g, c, step, draw } = scene('queue');
  g.s.people = g.s.people.filter(p => p.id !== 'jackson');
  for (const id of ['ballroom', 'deck'] as const) {
    c.counters['go/' + id] = 1;
    c.person(id)!.position = [...groups[id].way.at(-1)!];
  }
  const calls = step(155);
  assert.equal(c.id, 'tower');
  assert.ok(calls.includes(lines.counts[13].line));
  assert.equal(c.counters['in/jackson'], undefined);
  assert.ok(!step(16).includes(lines.full.line));
  enterAct(g, loop.acts.findIndex(a => a.id === 'out'));
  g.s.people.length = 0;
  const riders = draw(2).filter(n => /^rider\d+$/.test(n.key));
  assert.ok(riders.some(n => n.key === 'rider0'));
  assert.ok(!riders.some(n => n.key === 'rider9'));
});

test('13: after a drop the next lift starts at the wounded student', () => {
  const { g, c, p, step } = comes();
  p.position = [...HURT];
  c.act({ person: 'wallHurt', mode: 'carry', player: 0 });
  step();
  p.position = [-615.8, 24.91, -36.9];
  c.act({ person: 'wallHurt', mode: 'drop' });
  step();
  assert.deepEqual(g.s.objective?.target, p.position);
});

test('13: the floor below the rescue spot does not count', () => {
  const { c, p, step } = comes();
  const below: Vec3 = [SAFE[0], 14.05, SAFE[2]];
  c.person('wallHurt')!.position = below;
  p.position = [...below];
  c.act({ person: 'wallHurt', mode: 'carry', player: 0 });
  assert.equal(p.carrying, 'wallHurt');
  assert.ok(!step().includes('hurt/safe'));
  assert.equal(p.carrying, 'wallHurt');
});

const city = (async () => {
  const level = await levelFor(loop.id);
  const players = (['raghav', 'aadin'] as const).map((character, id) => ({ character, id, name: '' }));
  const g = new Game({ seed: 1, mission: loop.id, players }, level());
  const fresh = g.save();
  return () => { g.restore(fresh); return g; };
})();

test('the wall behind Jackson cannot call the group, but a friend in the room can', async () => {
  const g = (await city)();
  g.runtime.act({ goto: 'queue' });
  g.tick();
  g.s.players[0].position = [-550.38, 18.43, -82.02];
  g.tick();
  assert.equal(g.s.counters['met/jackson'], undefined);
  g.s.players[1].position = [...groups.jackson.way[1]];
  g.tick();
  assert.equal(g.s.counters['met/jackson'], g.s.time);
});

test('every waiting student has room to stand before the group leaves', async () => {
  const g = (await city)();
  const s = g.tick().snapshot;
  const f = new Frame(g.mission, s, new Map(), 'queue', 0);
  busLoop(f);
  const students = f.notes.filter(n => n.model === 'actor' && /^(ballroom|jackson|deck)\d+$/.test(n.key));
  assert.equal(students.length, 15);
  for (const { key, position: [x, y, z] } of students)
    assert.ok(!g.world.blocked(x, y + 0.1, z, 0.25, 1.5), key + ' inside panel ' + g.world.stopped);
});
