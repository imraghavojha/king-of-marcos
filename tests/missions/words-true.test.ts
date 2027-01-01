import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';
import { WICKS } from '../../content/missions/12-quiet-floor/places.ts';

// The word at a thing is what happens. Three that were not true in the picture (docs/evidence/review-interactions-1.md, 3 and 8).
const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh';
const one = [{ id: 0, character: 'raghav' as const, name: '' }];
const use = (g: Game, id: string) => { const i = g.s.props.findIndex((q) => q.id === id); g.s.props[i].active = true; assert.ok(g.runtime.activate(i), id); };

test('08 "Kill the lights": it goes dark whenever it is pressed, also when nobody plays any more', { skip }, async () => {
  const level = await levelFor('08-command-performance');
  for (const act of ['play', 'swords', 'bridge']) {
    const g = new Game({ mission: '08-command-performance', seed: 4, players: one }, level());
    startAt(g, act); for (let t = 0; t < 5; t++) g.tick();
    assert.equal(g.s.lightsOut, 0, act); use(g, 'board'); g.tick(); g.tick();
    assert.ok(g.s.lightsOut > 600, `${act}: the stage stays lit`);
  }
});
test('09 "Light the lamp": it is dark until he has lit it', { skip }, async () => {
  const s = new Session({ mission: '09-top-down', seed: 1, players: one, act: 'ward' }, (await levelFor('09-top-down'))()), stage = new Stage(topDown);
  let last = s.step([]);
  const keys = () => stage.read(s.game, last.snapshot, last.events).notes.map((n) => n.key), lamp = () => s.game.s.props.find((q) => q.id === 'lamp')!.active;
  assert.ok(lamp(), 'nobody asks for light');
  last = s.step([]);
  const before = keys(), burns = (k: string[]) => k.includes('ways/surgeonLampfire') && k.includes('ways/surgeonLampwick');
  assert.ok(before.includes('ways/surgeonLamp'), 'there is no lamp to light'); assert.equal(burns(before), false, 'it burns before anybody has lit it');
  use(s.game, 'lamp'); last = s.step([]); assert.ok(burns(keys()), 'lit, and dark');
});
test('12 "Put the light out": a candle burns at every desk that says so, and is out after it', { skip }, async () => {
  const s = new Session({ mission: '12-quiet-floor', seed: 1, players: one, act: 'candles' }, (await levelFor('12-quiet-floor'))()), stage = new Stage(quietFloor);
  for (const { id, of } of WICKS) {
    let last = s.step([]);
    const there = (key: string) => stage.read(s.game, last.snapshot, last.events).notes.some((n) => n.key === `desk${of}${key}`), burns = () => there('fire') || there('wick');
    assert.ok(burns(), `${id}: no light to put out`);
    use(s.game, id); last = s.step([]); assert.equal(burns(), false, `${id}: still burns`); assert.ok(there(''), `${id}: the lamp is gone with its light`);
  }
});
test('07 "Pull the last pin": said no longer once it is out', { skip }, async () => {
  const g = new Game({ mission: '07-high-water', seed: 4, players: one }, (await levelFor('07-high-water'))());
  startAt(g, 'water'); for (let t = 0; t < 90 && !g.runtime.prop('pin')?.active; t++) { g.s.players[0].health = 100; g.tick(); }
  assert.equal(g.s.objective?.goal, 'Pull the last pin');
  use(g, 'pin'); for (let t = 0; t < 100; t++) { g.s.players[0].health = 100; g.tick(); if (t > 1 && g.s.objective?.id === 'water') assert.ok(!g.s.objective.goal, `${t} ticks after it is out: ${g.s.objective.goal}`); }
});
