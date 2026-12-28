import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { crewTick } from '../../src/sim/crew.ts';
import { arena, config } from './arenas.ts';

function fight(players = 1) {
  const g = new Game(config(3, players), { mission: arena({ weapons: ['crossbow', 'pistol'], phone: false,
    areas: { field: { center: [0, 0, 0], radius: 40 } }, acts: [{ id: 'hold', region: ['field'], beacon: null, quiet: true, done: () => false }],
  }), capacity: 32 });
  g.s.time = 600;
  const p = g.s.players.at(-1)!, k = g.s.kit.at(-1)!;
  p.ammo = p.reserve = 0;
  k.clips[1] = k.spare[1] = 0;
  g.events.length = 0;
  return { g, p, k, speak() {
    g.s.time += 10;
    g.events.length = 0;
    crewTick(g);
    return g.events.filter(e => e.type === 'line').map(e => e.id);
  } };
}

test('a friend gives a useful tip only when every usable gun is dry, once per line', () => {
  const { g, p, k, speak } = fight(4);
  g.runtime.act({ reward: 'ammo', at: [0, 0, -7], hint: 'Bolts by the stakes!' });
  p.ammo = 1;
  assert.deepEqual(speak(), []);
  p.ammo = 0;
  k.spare[1] = 1;
  assert.deepEqual(speak(), []);
  k.clips[1] = -1;
  assert.deepEqual(speak(), ['Bolts by the stakes!']);
  g.s.time += 300;
  assert.deepEqual(speak(), []);
});

test('no tips through a wall, on another floor, or to somebody who has taken a share', () => {
  const { g, p, speak } = fight();
  g.s.director.enabled = true;
  const q = { reward: 'ammo' as const, position: [6, 3, 0] as [number, number, number], loose: 2, had: [] as number[] };
  g.s.pickups.push(q);
  assert.deepEqual(speak(), []);
  q.position[1] = 0;
  q.had.push(p.id);
  assert.deepEqual(speak(), []);
  q.had.pop();
  g.world.covered = () => true;
  assert.deepEqual(speak(), []);
  g.world.covered = () => false;
  assert.deepEqual(speak(), ['Check the fallen. They carry ammo.']);
});
