import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { place } from '../../src/sim/start-at.ts';
import { shoot } from '../../src/sim/combat.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { Button } from '../../src/shared/types.ts';
import { bay, room, wagon, way } from '../../content/missions/03-dine-in/places.ts';
import { rise, staysBehind, stores } from '../../content/missions/03-dine-in/boss.ts';
import { keys } from '../../content/missions/03-dine-in/keys.ts';
import { mouth } from '../../content/missions/03-dine-in/voice.ts';
import { lines } from '../../content/missions/03-dine-in/lines.ts';
import { askRound, manners } from '../../content/missions/03-dine-in/table.ts';
import { heading, hide, lit, ride } from '../../content/missions/03-dine-in/ride.ts';

const mission = '03-dine-in', level = await levelFor(mission);
const member = (id: number) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] });
// Load the city once. Restore the same four places, including their order, before each case.
const game = new Game({ seed: 3, mission, players: [0, 1, 2, 3].map(member) }, level());
const initial = game.save();
function start(act = 'among', count = 4) {
  const g = game;
  for (let i = 0; i < 4; i++) {
    if (g.playerIndex(i) < 0) g.join(member(i));
    if (g.slotVersion(i)) initial.departures![i] = g.slotVersion(i);
  }
  g.restore(initial);
  for (let i = count; i < 4; i++) g.leave(i);
  const c = g.runtime as unknown as MissionContext, n = g.s.counters;
  n['mouth/off'] = 1;
  const go = (id: string) => enterAct(g, g.mission.acts!.findIndex(a => a.id === id));
  if (act !== 'among') go(act);
  const next = (ticks = 1) => { g.events.length = 0; g.s.time += ticks; };
  const press = (buttons: number) => {
    g.input(0, { moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, seq: g.s.time + 1, buttons });
    g.tick();
  };
  const said = (phase: string) => g.events.some(e => e.type === 'mission' && e.phase === phase);
  const heard = (a: object) => g.events.some(e => e.type === 'line' && 'line' in a && e.id === a.line);
  return { g, c, n, next, press, go, said, heard };
}

test('the net follows the stray through a seat change and leaves with him', () => {
  for (const [stray, leaves] of [[0, 0], [1, 0], [1, 1]]) {
    const { g, next, said } = start('among', 2);
    place(g, stray, way[4]);
    g.tick();
    next(75);
    g.tick();
    assert.ok(g.s.players[stray].netTicks);
    g.leave(leaves);
    if (leaves === 1) g.join(member(1));
    g.tick();
    assert.deepEqual(g.s.players.map(p => !!p.netTicks), leaves ? [false, false] : [stray !== leaves]);
    next(76);
    g.tick();
    assert.equal(said('stray/back'), stray !== leaves);
    assert.equal(g.events.some(e => e.type === 'brought' && e.player === 0), false);
  }
});

test('four simultaneous shots kill the Quartermaster once and leave no seated speaker', () => {
  const { g, c, next, go, said } = start('house');
  next();
  rise(c);
  delete c.counters['mouth/off'];
  c.counters['mouth/until'] = c.tick + 30;
  c.act(lines.ledger);
  mouth(c);
  assert.ok(c.counters['mouth/0'] !== undefined);
  const a = g.s.army, v = a.view, id = c.boss('quartermaster')!.id, i = v.id.indexOf(id);
  for (let j = 0; j < 4; j++) shoot(g, 'huntingRifle', [v.x[i] + 1, v.y[i] + 1.77, v.z[i]], [-1, 0, 0], j);
  assert.ok(g.events.some(e => e.type === 'soldierDeath' && e.soldier === id));
  next(60);
  stores(c);
  mouth(c);
  assert.ok(!g.events.some(e => e.type === 'line' && e.speaker === 'quartermaster'));
  go('keys');
  next(44);
  staysBehind(c);
  assert.ok(!said('host/beaten') && c.counters.beaten === undefined);
  assert.ok(!g.events.some(e => e.type === 'line' && e.speaker === 'quartermaster'));
  next(900);
  Object.assign(c.counters, { 'keys/at': 1, 'party/at': 220, 'party/in': 300, 'party/sat': 1, 'party/answer': c.tick - 80 });
  c.act({ spawn: { unit: 'sergeant', at: room(2.85, -4.1), group: 'party', pose: 'patrol', fixed: true } });
  keys(c);
  assert.ok(!said('his/word'));
  assert.ok(!g.events.some(e => e.type === 'line' && e.speaker === 'quartermaster'));
});

test('one guest down does not end the fight for the other three', () => {
  const { g, next, said } = start('home');
  next(1050);
  Object.assign(g.s.players[0], { health: 0, stance: 'downed' });
  g.tick();
  assert.ok(!said('film/caught'));
  next(700);
  g.tick();
  assert.ok(g.s.players.every(p => p.health <= 0 || p.netTicks));
  g.tick();
  assert.ok(g.s.counters.caught !== undefined);
});
