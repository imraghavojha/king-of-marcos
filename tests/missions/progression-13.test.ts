import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { actTick, enterAct } from '../../src/sim/acts.ts';
import { remember } from '../../src/sim/told.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';
import { HURT, SAFE, WALL } from '../../content/missions/13-bus-loop/bridge.ts';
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
