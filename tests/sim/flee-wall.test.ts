// docs/CONTACT.md: who runs for his life and touches a wall goes along it, not through it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { arena, building, config, wall } from './arenas.ts';

const flight = (count: number, at: Vec3, ...walls: ReturnType<typeof wall>[]) => new Game(config(3), { mission: arena({ start: [0, 0, 8], setup: [{ weaponsLowered: true, allowRaise: true }, { spawn: { unit: 'levy', count, at, fixed: true, pose: 'flee' } }] }), buildings: [building(...walls)], capacity: 64 });

test('who stands in touch with a wall and flees goes along it and not through', () => {
  // The wall lies between him and the open field behind it; his body reaches 10 cm into it.
  const g = flight(1, [0, 0, 0], wall([0, 1.5, -0.35], [12, 1.5, 0.2], { health: 1e6 })), v = g.s.army.view;
  assert.ok(g.world.blocked(v.x[0], v.y[0], v.z[0], 0.25, 1.6), 'he touches it');
  let across = false;
  for (let t = 0, x = v.x[0], z = v.z[0]; t < 300; t++, x = v.x[0], z = v.z[0]) {
    g.tick();
    if (z > -0.35 && v.z[0] < -0.35 && Math.abs((x + v.x[0]) / 2) < 12) across = true;
  }
  assert.ok(!across, 'he went through the wall');
  assert.ok(Math.hypot(v.x[0], v.z[0]) > 8, 'he stands still');
});
test('who was put into the middle of a thick wall still gets out of it', () => {
  const g = flight(1, [0, 0, 0], wall([0, 1.5, 0], [1.5, 1.5, 1.5], { health: 1e6 })), v = g.s.army.view;
  for (let t = 0; t < 300; t++) g.tick();
  assert.ok(!g.world.blocked(v.x[0], v.y[0], v.z[0], 0.25, 1.6));
});
test('who flees runs, and does not leap from place to place', () => {
  const g = flight(6, [0, 0, 0]), v = g.s.army.view;
  let most = 0, still = 0;
  for (let t = 0; t < 120; t++) {
    const x = v.x.slice(0, 6), z = v.z.slice(0, 6);
    g.tick();
    for (let i = 0; i < 6; i++) { const d = Math.hypot(v.x[i] - x[i], v.z[i] - z[i]); most = Math.max(most, d); if (t > 8 && d < 0.05) still++; }
  }
  assert.ok(most < 0.2, `${most.toFixed(2)} m in one tick`);
  assert.equal(still, 0, 'he stops between two steps');
});
test('in a corner, with the player behind him, he stops at the wall and does not go through it', () => {
  const g = flight(1, [0, 0, 0], wall([0, 1.5, -0.45], [12, 1.5, 0.2], { health: 1e6 }), wall([-0.45, 1.5, 6], [0.2, 1.5, 6.4], { health: 1e6 }), wall([0.45, 1.5, 6], [0.2, 1.5, 6.4], { health: 1e6 })), v = g.s.army.view;
  for (let t = 0; t < 300; t++) { g.tick(); assert.ok(Math.abs(v.x[0]) < 0.45 && v.z[0] > -0.45, `at ${v.x[0].toFixed(2)} ${v.z[0].toFixed(2)}`); }
});
test('two who stand in each other get apart, and up on a tower with nowhere to go nobody ends in anybody', () => {
  const g = flight(8, [0, 12, 0], wall([0, 11.9, 0], [2, 0.1, 2], { kind: 'floor', build: 'slab', surface: 'concrete', health: 1e6 })), a = g.s.army, v = a.view;
  [v.x[1], v.z[1]] = [v.x[0] + 0.05, v.z[0]];
  for (let t = 0; t < 300; t++) g.tick();
  let least = 9;
  for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) least = Math.min(least, Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]));
  for (let i = 0; i < 8; i++) assert.ok(v.y[i] > 11, `man ${i} fell`);
  assert.ok(least > 0.38, `${least.toFixed(2)} m between two of them`);
});
test('on a piece of scenery he runs as fast as on the ground, and steps over a gap between two of them', () => {
  // A stage as high as his chest, and beside it a second one, a little lower. Between them one looks down on the floor.
  const box = (id: string, z: number, top: number, long: number) => ({ id, at: [0, top / 2, z] as Vec3, blocks: [{ at: [0, 0, 0] as Vec3, half: [6, top / 2, long] as Vec3, look: 'none' as const, surface: 'wood' as const }], keys: [] });
  const g = new Game(config(3), { mission: arena({ start: [0, 0, 12], course: { pieces: [box('stage', 0, 1.6, 4), box('next', -14.2, 1.45, 10)] }, setup: [{ weaponsLowered: true, allowRaise: true }, { spawn: { unit: 'levy', at: [0, 1.6, 2], group: 'm', fixed: true, pose: 'flee' } }] } as never), capacity: 8 }), v = g.s.army.view;
  assert.ok(Math.abs(v.y[0] - 1.6) < 0.1, 'he stands on the stage');
  for (let t = 0; t < 90; t++) { g.tick(); assert.ok(v.y[0] > 1.3, `down at ${v.z[0].toFixed(1)}`); }
  assert.ok(v.z[0] < -7, `after three seconds he has come to ${v.z[0].toFixed(1)}`);
});
/** How often each of them changes the direction he RUNS in by more than a right angle, wherever his body looks. */
function turns(g: Game, ticks: number, each = () => {}) {
  const v = g.s.army.view, last = new Map<number, number>(), n = Array.from({ length: v.count }, () => 0);
  for (let t = 0; t < ticks; t++) {
    const x = v.x.slice(0, v.count), z = v.z.slice(0, v.count);
    g.tick(); each();
    for (let i = 0; i < n.length; i++) {
      const dx = v.x[i] - x[i], dz = v.z[i] - z[i];
      if (Math.hypot(dx, dz) < 0.03) continue;
      const now = Math.atan2(dx, dz), was = last.get(i) ?? now;
      if (Math.abs(Math.atan2(Math.sin(now - was), Math.cos(now - was))) > Math.PI / 2) n[i]++;
      last.set(i, now);
    }
  }
  return n;
}
const pen = (back: number) => [wall([0, 1.5, back], [2, 1.5, 0.2], { health: 1e6 }), wall([-1.6, 1.5, 0], [0.2, 1.5, 2], { health: 1e6 }), wall([1.6, 1.5, 0], [0.2, 1.5, 2], { health: 1e6 })];
test('who has no way out gives up and cowers, and does not run to and fro', () => {
  const g = flight(3, [0, 0, 0], ...pen(-1.6)), v = g.s.army.view, n = turns(g, 900);
  assert.ok(Math.max(...n) <= 4, `turned ${n} times in half a minute`);
  for (let i = 0; i < 3; i++) assert.equal(ANIMS[v.anim[i]], 'cower', `man ${i}`);
});
test('who has given up runs again when the way is open', () => {
  const g = flight(1, [0, 0, 0], ...pen(-1.6)), v = g.s.army.view;
  for (let t = 0; t < 300; t++) g.tick();
  assert.equal(ANIMS[v.anim[0]], 'cower');
  // The player goes round behind him: now the open side is the way out.
  const p = g.s.players[0].position; [p[0], p[2]] = [0, -8];
  for (let t = 0; t < 240; t++) { [p[0], p[2]] = [0, -8]; g.tick(); }
  assert.ok(v.z[0] > 4 && ANIMS[v.anim[0]] === 'flee', `at ${v.z[0].toFixed(1)}, ${ANIMS[v.anim[0]]}`);
});
