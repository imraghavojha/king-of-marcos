import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { StuntKind } from '../../src/shared/stunts.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

/** Somebody at one place for forty seconds, in this state or on his feet, a friend beside him or not, and one of them who shoots from afar. */
function stays(kind: StuntKind | null, unit: UnitId = 'crossbowman', friend = 0) {
  let shots = 0, hurt = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const g = new Game(config(seed, friend ? 2 : 1), { capacity: 32, mission: arena({
      course: { edges: [{ id: 'lip', a: [-5, 0, 0], b: [5, 0, 0], out: [0, 1], reach: 1 }],
        lines: [{ id: 'rope', kind: 'climb', points: [[0, -4, 0], [0, 0, 0]] }] },
      setup: [{ spawn: { unit, at: [0, 0, -22], yaw: Math.PI, fixed: true } }, { spawn: { unit, at: [6, 0, -20], yaw: Math.PI, fixed: true } }],
    }) });
    const at: Vec3[] = [[0, 0, 0], [friend, 0, 0]];
    for (let t = 0; t < 40 * 30; t++) {
      g.s.ease = {};
      g.s.players.forEach((p, i) => {
        p.health = 100; p.position = [...at[i]]; p.velocity = [0, 0, 0];
        if (kind) p.stunt = { kind, on: 0, u: kind === 'climb' ? 2 : 5 + at[i][0], t: 1, n: 1000, face: 0 }; else delete p.stunt;
      });
      const { events } = g.tick();
      if (kind) assert.ok(g.s.players.every((p) => p.stunt), `${kind} does not last a tick here`);
      for (const e of events) { if (e.type === 'projectile') shots++; if (e.type === 'playerHurt') hurt++; }
    }
  }
  return { shots, hurt };
}
for (const kind of ['hang', 'pull', 'held', 'lift'] as const) test(`${kind}: whoever is at an edge with both hands is shot at and not hit`, () => {
  const { shots, hurt } = stays(kind);
  assert.ok(shots > 20, `${shots} shots`);
  assert.equal(hurt, 0, `${hurt} of ${shots}`);
});
test('arrows that come from above go past him too', () => { const { shots, hurt } = stays('hang', 'longbowman'); assert.ok(shots > 8, `${shots} shots`); assert.equal(hurt, 0, `${hurt} of ${shots}`); });
test('what goes past him does not hit the friend who hangs beside him', () => {
  for (const friend of [0.7, 1.3, -1.8]) { const { shots, hurt } = stays('hang', 'crossbowman', friend); assert.ok(shots > 20); assert.equal(hurt, 0, `${friend} m: ${hurt} of ${shots}`); }
});
test('on his feet, or on a ladder, he is hit as ever', () => {
  for (const kind of [null, 'climb'] as const) { const { shots, hurt } = stays(kind); assert.ok(hurt > shots * 0.3, `${kind}: ${hurt} of ${shots}`); }
});
