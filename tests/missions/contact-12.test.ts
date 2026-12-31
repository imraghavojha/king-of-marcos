import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import floor from '../../content/missions/12-quiet-floor/index.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Nobody comes out of nothing, and nobody stands in somebody else (docs/CONTACT.md). On flat, empty ground.
const start = (mission: Mission) => new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: { ...mission, structures: [], heroSets: undefined }, capacity: 400 });
function tick(g: Game, at: Vec3, to?: Vec3) {
  const p = g.s.players[0];
  p.position = [...at]; p.velocity = [0, 0, 0]; p.health = 100;
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: to ? Math.atan2(at[0] - to[0], at[2] - to[2]) : 0, pitch: 0, weaponSlot: 0, buttons: 0 });
  g.tick();
}
test('12: the four who come along stand beside each other, not in each other', () => {
  const g = start(floor as Mission), at: Vec3 = [-409, 0, 61];
  g.s.next = 'door';
  // By then they have come down into the lobby. One behind the other through a door, and all of them after him.
  for (let i = 0; i < 60; i++) tick(g, at);
  for (let k = 0; k < 4; k++) { const h = g.runtime.person('reader/' + k)!; h.position = [at[0] + 6 + k * 0.01, at[1], at[2] + 4]; h.mode = 'follow'; }
  let least = 9;
  for (let i = 0; i < 300; i++) {
    tick(g, [at[0] - i * 0.03, at[1], at[2]]);
    const all = g.s.people.filter((h) => h.id.startsWith('reader/'));
    for (const h of all) h.position[1] = at[1];
    if (i > 60) for (const [n, p] of all.entries()) for (const q of all.slice(n + 1)) least = Math.min(least, Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]));
  }
  // At x=-409 the Float32 grid rounds a half-metre contact by up to 0.03 mm.
  assert.ok(least >= 0.5 - 0.00004, `${least.toFixed(2)} m`);
});
