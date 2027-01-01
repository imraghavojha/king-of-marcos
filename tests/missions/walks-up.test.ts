import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { NEAR } from '../../src/shared/nears.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { eyeHeight } from '../../src/shared/movement.ts';
import { Game } from '../../src/sim/index.ts';
import { propInReach } from '../../src/sim/offers.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Every thing of every mission that takes a held key, in the real town: he begins at it from a metre and a half, from four sides, and walks up to it by himself (src/shared/nears.ts).
// The walk may never cost him the thing, nor take him down a step, and where there is room he ends with his hands on it.
const skip = !existsSync('assets/built/' + INDEX_PATH), FAR = 1.5, TICKS = 36;
for (const id of CAMPAIGN) test(`${id}: walking up to it nobody loses what he works at`, { skip }, async (t) => {
  const { mission, ...level } = (await levelFor(id))(), g = new Game({ seed: 5, mission: id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, ...level });
  let seq = 0; const turn = (yaw: number, pitch: number, buttons: number) => { g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw, pitch, buttons, weaponSlot: 0 }); g.tick(); };
  for (let i = 0; i < 3; i++) turn(0, 0, 0);
  const p = g.s.players[0], k = g.s.kit[0], lost: string[] = [], rest: number[] = []; let tried = 0, moved = 0;
  // Only he and the thing: whatever the act has going on is for other tests.
  // What a mission rolls along stays where it is meanwhile: that he goes after it is in tests/sim/offers.test.ts.
  const calm = (i: number, at: Vec3) => { g.s.props[i].position = [...at]; g.s.props.forEach((r, j) => { r.active = j === i; }); const v = g.s.army.view; for (let n = v.count - 1; n >= 0; n--) if (g.s.army.hp[n] > 0) g.runtime.retire(v.id[n]); p.health = 100; for (const c of g.s.vehicles) { const n = c.occupants.indexOf(p.id); if (n >= 0) c.occupants.splice(n, 1); } p.vehicle = null; };
  // Two missions put him elsewhere when their act moves on (03 at the table, 15 back home). On foot nobody makes a metre in a tick: such a try says nothing about the walk.
  for (const [i, def] of mission.props!.entries()) {
    if (def.via !== 'use' || !def.work || def.heavy || def.hold || (def.radius ?? 2) < FAR) continue;
    const at: Vec3 = [...g.s.props[i].position], [x, y, z] = at;
    for (let a = 0; a < 4; a++) {
      const X = x + Math.sin((a * Math.PI) / 2) * FAR, Z = z + Math.cos((a * Math.PI) / 2) * FAR, Y = g.world.groundHeight(X, Z, y + 0.4);
      if (Math.abs(Y - y) > 1.8 || g.world.blocked(X, Y, Z, 0.3, 1.7)) continue;
      const yaw = Math.atan2(X - x, Z - z), pitch = Math.atan2(y - Y - eyeHeight(p) + 0.09, FAR);
      p.position = [X, Y, Z]; p.velocity = [0, 0, 0]; p.vehicle = null; p.stance = 'stand'; delete k.on; delete k.grip; delete p.stunt; delete p.boards; /* The tower of 09 remembers how high he was, and put down here he would have fallen from there. */ delete g.s.counters['air/' + p.id]; calm(i, at); turn(yaw, pitch, 0);
      if (g.runtime.used(def.id) || p.on?.[0] !== 'prop' || p.on[1] !== i) continue; tried++; let leap = false, was = [...p.position];
      for (let n = 0; n < TICKS && !g.runtime.used(def.id); n++) { calm(i, at); turn(yaw, pitch, B.use); const far = Math.hypot(p.position[0] - was[0], p.position[2] - was[2]); if (far > 1) leap = true; was = [...p.position]; }
      if (leap) { moved++; continue; } calm(i, at); const far = Math.hypot(p.position[0] - x, p.position[2] - z); rest.push(far);
      if (!g.runtime.used(def.id) && !propInReach(g, p, i)) lost.push(`${def.id}, side ${a}: out of reach ${far.toFixed(2)} m from it`);
      if (far > FAR + 0.15) lost.push(`${def.id}, side ${a}: he went away from it, ${far.toFixed(2)} m`); if (p.position[1] < Y - 0.5) lost.push(`${def.id}, side ${a}: ${(Y - p.position[1]).toFixed(1)} m down`);
    }
  }
  t.diagnostic(`${id}: ${tried} tried, ${rest.filter((d) => d < NEAR + 0.15).length} end with their hands on it, ${rest.filter((d) => d > 1.2).length} stay where they were, ${moved} the mission put elsewhere`);
  assert.deepEqual(lost, []); assert.ok(tried || !mission.props!.some((d) => d.via === 'use' && d.work && !d.heavy && !d.hold), 'it tried nothing');
});
