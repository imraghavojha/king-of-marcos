import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { eyeHeight } from '../../src/shared/movement.ts';
import { Game } from '../../src/sim/index.ts';
import { offer, propInReach } from '../../src/sim/offers.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Every usable thing of every mission, in the real town: whoever stands beside it and looks at it is offered it, from whichever side, and nothing else.
// How a mission is played there no test of this kind can say. It finds the car, the gun or the second valve that takes the key away.
const skip = !existsSync('assets/built/' + INDEX_PATH);
const FAR = [0.7, 1.1, 1.5], SIDES = 8;
for (const id of CAMPAIGN) test(`${id}: he gets what he looks at`, { skip }, async () => {
  const { mission, ...level } = (await levelFor(id))(), g = new Game({ seed: 5, mission: id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, ...level });
  for (let t = 0; t < 3; t++) { g.input(0, { seq: t + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); }
  const p = g.s.players[0], k = g.s.kit[0], active = g.s.props.map((q) => q.active), wrong: string[] = [];
  g.s.props.forEach((q, i) => {
    const def = mission.props![i], [x, y, z] = q.position;
    if (def.via !== 'use') return;
    // Two at one place are never there at once: the one takes over from the other.
    g.s.props.forEach((r, j) => { r.active = j === i || (active[j] && Math.hypot(r.position[0] - x, r.position[1] - y, r.position[2] - z) > 0.3); });
    for (const far of FAR) for (let a = 0; a < SIDES; a++) {
      const X = x + Math.sin((a * 2 * Math.PI) / SIDES) * far, Z = z + Math.cos((a * 2 * Math.PI) / SIDES) * far, Y = g.world.groundHeight(X, Z, y + 0.4);
      if (Math.abs(Y - y) > 2.2 || g.world.blocked(X, Y, Z, 0.3, 1.7)) continue;
      p.position = [X, Y, Z]; p.velocity = [0, 0, 0]; p.vehicle = null; p.stance = 'stand'; delete k.on; delete k.grip;
      p.yaw = Math.atan2(X - x, Z - z); p.pitch = Math.atan2(y - Y - eyeHeight(p) + 0.09, far);
      k.frame = { ...k.frame, yaw: p.yaw, pitch: p.pitch, buttons: 0, moveY: 0 };
      if (!propInReach(g, p, i)) continue;
      const got = offer(g, p, k)?.on;
      if (got?.[0] !== 'prop' || got[1] !== i) wrong.push(`${def.id} from ${far} m, side ${a}: ${got ? (got[0] === 'prop' ? mission.props![got[1]].id : got.join(' ')) : 'nothing'}`);
    }
  });
  assert.deepEqual(wrong, []);
});
for (const id of CAMPAIGN) test(`${id}: nothing usable sits inside a wall`, { skip }, async () => {
  const { mission, ...level } = (await levelFor(id))(), g = new Game({ seed: 5, mission: id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, ...level }), dead: string[] = [];
  // Those that are there from the start, or are put there by the beginning of an act. What a script carries about is somewhere else when it is wanted.
  const given = new Set(mission.acts?.flatMap((a) => (a.arrive ?? []).flatMap((d) => ('setProp' in d && d.active ? [d.setProp] : []))));
  for (let t = 0; t < 3; t++) { g.input(0, { seq: t + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); }
  mission.props!.forEach((def, i) => {
    const q = g.s.props[i], [x, y, z] = q.position; let stood = 0, free = 0;
    if (def.via !== 'use' || (def.radius ?? 2) < 0.5 || (!q.active && !given.has(def.id))) return;
    for (const far of [0.5, ...FAR]) for (let a = 0; a < SIDES * 2; a++) {
      const X = x + Math.sin((a * Math.PI) / SIDES) * far, Z = z + Math.cos((a * Math.PI) / SIDES) * far, Y = g.world.groundHeight(X, Z, y + 0.4);
      if (Math.abs(Y - y) > 2 || g.world.blocked(X, Y, Z, 0.3, 1.7)) continue;
      stood++;
      if (!g.world.covered(X, Y + 1, Z, x, y + (def.heavy || def.hold ? 0.5 : 0), z)) free++;
    }
    // Where nobody can stand at all, over water or at a rope, this test knows nothing.
    if (stood && !free) dead.push(def.id);
  });
  assert.deepEqual(dead, []);
});
