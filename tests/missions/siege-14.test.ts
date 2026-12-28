import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// The siege is where people play: on the open stair of the building site.
const level = await levelFor('14-office-hours');
const start = () => { const g = new Game({ seed: 5, mission: '14-office-hours', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); g.s.players[0].position = [-797.2, 9.6, 268.2]; return g; };
/** The horn waits until he has the front before him, so he looks there. */
const FRONT = -Math.PI / 2;
const run = (g: Game, seconds: number, each?: () => void) => { const out = []; for (let i = 0; i < seconds * 30; i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: FRONT, pitch: 0, weaponSlot: 0, buttons: 0 }); g.s.players[0].health = 100; out.push(...g.tick().events); each?.(); } return out; };
const wall = (g: Game) => { const w = g.world; return [...w.around(-786.9, 273.7, 1)].filter((j) => w.boxes[j].owner === j && w.boxes[j].panel.kind === 'wall' && w.boxes[j].panel.surface === 'concrete' && w.hp[j] > 0).length; };

test('a horn, a shout, a stone in the air, and one wall of the front is gone; the stair and every floor stand', () => {
  const g = start(), before = wall(g), w = g.world;
  const events = run(g, 9), at = (what: (e: (typeof events)[number]) => boolean) => events.findIndex(what);
  const horn = at((e) => e.type === 'mission' && e.phase === 'siege/horn'), flies = at((e) => e.type === 'projectile' && e.kind === 'boulder'), hit = at((e) => e.type === 'mission' && e.phase === 'stone/hit');
  assert.ok(horn >= 0 && flies > horn && hit > flies, `horn ${horn}, stone ${flies}, hit ${hit}`);
  assert.equal(wall(g), before - 1);
  assert.ok(w.groundHeight(-792.6, 269.4, 25.8) > 24, 'top floor'); assert.ok(w.groundHeight(-790, 273.7, 13) > 11.7, 'floor above the hole'); assert.ok(w.groundHeight(-790, 273.7, 9) > 7.3, 'floor of the hole');
  assert.ok(events.some((e) => e.type === 'line' && e.id.startsWith('Top floor')), 'and somebody says where to go');
});
test('nobody waits for thirteen seconds on the stairs before men come up to him, and they come from two sides', () => {
  const g = start(); g.s.noise = 60; let near = 0, longest = 0; const sides = new Set<string>(), seen = new Set<number>(), v = g.s.army.view;
  run(g, 45, () => { g.s.noise = Math.max(g.s.noise, 30); let any = false;
    for (let i = 0; i < v.count; i++) { if (g.s.army.hp[i] <= 0 || v.engine[i] || v.pose[i]) continue; const dx = v.x[i] + 797.2, dz = v.z[i] - 268.2; if (!seen.has(v.id[i])) { seen.add(v.id[i]); sides.add(dz < 0 ? 'north' : 'south'); } if (Math.hypot(dx, dz) < 30) any = true; }
    near = any ? 0 : near + 1; longest = Math.max(longest, near); });
  assert.ok(longest < 13 * 30, `${(longest / 30).toFixed(1)} s without anybody`); assert.equal(sides.size, 2, [...sides].join());
});
test('whoever has come quietly and looks the other way gets the horn as well, and men once the stone has hit', () => {
  const g = start(), v = g.s.army.view; g.s.players[0].yaw = Math.PI / 2; let men = 0;
  for (let i = 0; i < 28 * 30; i++) { const p = g.s.players[0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick();
    let any = 0; for (let k = 0; k < v.count; k++) if (g.s.army.hp[k] > 0 && !v.engine[k] && !v.pose[k] && Math.hypot(v.x[k] - p.position[0], v.z[k] - p.position[2]) < 24 && Math.abs(v.y[k] - p.position[1]) < 6) any++; men = Math.max(men, any); }
  assert.ok(g.s.counters['siege/hit'] !== undefined, 'no stone'); assert.ok(men >= 2, men + ' men');
});
