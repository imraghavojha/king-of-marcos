import test from 'node:test';
import assert from 'node:assert/strict';
import { startAt } from '../../src/lab/adapter.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { big, breach } from '../../content/missions/16-first-day/breach.ts';
import { wall } from '../../content/missions/16-first-day/night.ts';
import { Timeline } from '../../src/client/stage/score.ts';

test('while the torch approaches the gate the last ladders rise and the archers cover it', async () => {
  const game = new Game({ seed: 3, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('16-first-day'))());
  startAt(game, 'breach');
  game.s.players[0].position = [-318.3, -4.3, 46.4];
  const { snapshot } = game.tick();
  game.s.acts.big!.step = big.steps.findIndex(s => s.id === 'light');
  const line = new Timeline(), ladders = new Set<string>();
  let arrows = 0, friend = 0, light = 0, seen = 0;
  for (let i = 0; i < 180; i++) {
    game.world.course!.now = ++game.s.time;
    const start = game.events.length;
    wall(game.runtime);
    breach(game.runtime, undefined);
    const events = game.events.slice(start);
    for (const e of events) {
      if (e.type === 'mission' && /^ladder\/[23]\/up$/.test(e.phase)) ladders.add(e.phase);
      if (e.type === 'projectile' && (e.kind === 'arrow' || e.kind === 'bolt') && e.velocity[0] < -15) arrows++;
    }
    const f = line.read(game.mission, { ...snapshot, tick: game.s.time, soldiers: game.s.army.view, told: [{ id: 'light/runs', at: 2 }] }, events);
    firstDay(f);
    const caller = f.notes.find(n => n.key === 'friend/player1');
    if (caller && caller.position[2] < 49.2) friend++;
    if (caller) assert.ok(Math.hypot(caller.position[0] + 317.64, caller.position[2] - 49.05) > 0.65, 'caller in the player lane');
    if (f.notes.some(n => n.key === 'far/white' && n.position[1] > -9)) light++;
    seen++;
  }
  assert.ok(ladders.size === 2 && arrows >= 4 && friend > 30 && light > 30, JSON.stringify({ ladders: [...ladders], arrows, friend, light, seen }));
});
