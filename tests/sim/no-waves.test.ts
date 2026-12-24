// quiet: 'no waves': nobody new comes, and those who are here do more than wait.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { inTurns } from '../../src/sim/director.ts';
import { guardOf } from '../../src/sim/pressure.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, config } from './arenas.ts';

const areas: Mission['areas'] = { field: polygon([[-90, -90], [90, -90], [90, 90], [-90, 90]], 0, 3), end: { center: [0, 0, -88], radius: 1 } };
const act = (quiet: Act['quiet'], calm = false): Act => ({
  id: 'field', region: ['field'], beacon: 'end', quiet, done: () => false,
  population: [[-55, 20], [50, 30], [10, 70]].map(([x, z], i) => ({ id: 'camp' + i, kind: 'camp' as const, at: [x, 0, z] as [number, number, number], count: 5, ...(calm && { calm }) })),
});
function play(quiet: Act['quiet'], seconds: number, { calm = false, health = 100, each }: { calm?: boolean; health?: number; each?: (g: Game) => void } = {}) {
  const g = new Game(config(7, 1), { mission: arena({ start: [0, 0, 0], areas, acts: [act(quiet, calm)] }), capacity: 300 }), phases: string[] = [], first = g.s.army.view.count;
  let came = -1, most = first;
  for (let t = 0; t < seconds * 30; t++) {
    g.s.players[0].health = health;
    for (const e of g.tick().events) if (e.type === 'mission') phases.push(e.phase);
    most = Math.max(most, g.s.army.view.count);
    if (came < 0 && g.s.acts.squads.some((q) => q.going === 'march' || q.awake)) came = t / 30;
    each?.(g);
  }
  return { g, phases, came, first, most };
}

test('after 25 s without a fight the nearest group comes to look, and one at a time', () => {
  assert.equal(play(true, 60).came, -1, 'in a quiet act they sit by their fire for ever');
  let together = 0;
  const { came, g } = play('no waves', 60, { each: (g) => { together = Math.max(together, g.s.acts.squads.filter((q) => q.going === 'march').length); } });
  assert.ok(came >= 24 && came < 40, `after ${came} s`);
  assert.equal(together, 1);
  assert.ok(g.s.acts.squads.some((q) => !q.awake && q.going !== 'march'), 'the others are still where they were');
});

test('nobody new comes in four minutes, and nothing is given or announced', () => {
  const { first, most, phases, g } = play('no waves', 240, { health: 30 });
  assert.equal(first, 15);
  assert.equal(most, first);
  assert.deepEqual(phases.filter((p) => p.startsWith('special/')), []);
  assert.deepEqual([g.s.acts.gifts.length, g.s.acts.announced.length, g.s.director.waves], [0, 0, 0]);
  assert.ok(phases.includes('director/peak') && phases.includes('director/fade'), `a fight has its ups and downs: ${phases.filter((p) => p.startsWith('director')).join()}`);
});

test('men in a scene stay in it', () => {
  assert.equal(play('no waves', 90, { calm: true }).came, -1);
});

test('in a pause nobody shoots at somebody who is nearly down', () => {
  let spared = 0, pauses = 0;
  play('no waves', 240, { health: 20, each: (g) => { if (g.s.time % 10 || (g.s.acts.mood !== 'fade' && g.s.acts.mood !== 'rest')) return; pauses++; if (guardOf(g, g.s.players[0]).shot > g.s.time) spared++; } });
  assert.ok(pauses > 20, `${pauses}`);
  assert.ok(spared > pauses * 0.9, `${spared} of ${pauses}`);
});

test('a big moment silences it, and { director } sets all three', () => {
  const { g } = play('no waves', 1);
  assert.ok(inTurns(g) && !g.s.director.enabled);
  g.s.acts.big = { step: 0, since: 0, faced: 0, over: false, save: false, director: false, reaching: {}, play: null };
  assert.ok(!inTurns(g));
  g.s.acts.big.over = true;
  assert.ok(inTurns(g));
  g.runtime.act({ director: true }); assert.ok(g.s.director.enabled && !g.s.director.noWaves);
  g.runtime.act({ director: 'no waves' }); assert.ok(!g.s.director.enabled && inTurns(g));
  g.runtime.act({ director: false }); assert.ok(!inTurns(g));
});
