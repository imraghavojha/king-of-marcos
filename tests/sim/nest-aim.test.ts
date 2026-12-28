import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { bandsNotice } from '../../src/sim/bands.ts';
import { arena, config } from './arenas.ts';

function post() {
  const g = new Game(config(3, 2), { mission: arena({
    starts: [[-5, 0, 13], [5, 0, 13]],
    setup: [
      { spawn: { unit: 'crossbowman', group: 'post', at: [-1, 0, -10], yaw: Math.PI, fixed: true, count: 2 } },
      { spawn: { unit: 'pavise', group: 'post', at: [1.5, 0, -10], yaw: Math.PI, fixed: true, count: 2 } },
      { band: 'post', plan: 'nest' },
    ],
  }), capacity: 64 });
  return g;
}

for (const shooter of [0, 1]) test('the dam post only warns the shooter in seat ' + shooter, () => {
  const g = post(), warnings: number[] = [];
  for (let t = 0; t < 320; t++) {
    if (t === 120) g.s.kit[shooter].fireTick = g.s.time;
    for (const e of g.tick().events) if (e.type === 'rangedWarning') {
      assert.equal(e.player, shooter);
      assert.ok(t >= 120 && t < 225, 'outside the 105 ticks after the shot at ' + t);
      warnings.push(t);
    }
  }
  assert.ok(warnings.length > 0, 'no reply');
});

test('a noise at another spot takes the post off its previous target for the whole turn', () => {
  const g = post();
  for (let t = 0; t < 120; t++) g.tick();
  g.s.kit[0].fireTick = g.s.time;
  bandsNotice(g, [14, 0, -5]);
  for (let t = 1; t < 45; t++) assert.ok(!g.tick().events.some(e => e.type === 'rangedWarning'));
});

test('whoever has been hit is left alone for nine seconds, and the post means the next one who is loud', () => {
  const g = post(), seen: [number, number][] = [];
  for (let t = 0; t < 420; t++) {
    if (t >= 120) for (const k of [0, 1]) g.s.kit[k].fireTick = g.s.time - (k ? 1 : 0);
    if (t === 150) g.s.players[0].health -= 30;
    for (const e of g.tick().events) if (e.type === 'rangedWarning' && t > 152) seen.push([t, e.player]);
  }
  assert.ok(seen.some(([, p]) => p === 1), 'nobody means the other one');
  // A wound of the first bolt that lands spares the second player as well, so only the first one is asked about here.
  assert.deepEqual(seen.filter(([t, p]) => p === 0 && t < 150 + 265), []);
});

test('nobody at the post shoots while a player lies there waiting for a friend', () => {
  const g = post();
  for (let t = 0; t < 120; t++) g.tick();
  g.s.players[1].health = 0;
  g.s.players[1].stance = 'downed';
  let warned = 0;
  for (let t = 0; t < 120; t++) {
    g.s.kit[0].fireTick = g.s.time;
    g.s.players[1].stance = 'downed';
    for (const e of g.tick().events) if (e.type === 'rangedWarning') warned++;
  }
  assert.equal(warned, 0);
});
