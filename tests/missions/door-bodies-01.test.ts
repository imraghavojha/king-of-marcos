import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { onCar } from '../../content/missions/01-quiet-hours/dropped.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('a locked sedan, a horseman and the hedge horse stop a player in the actual lot', async () => {
  const mission = '01-quiet-hours';
  const s = new Session({ mission, seed: 1, act: 'armed', players: [{id: 0, name: '', character: 'raghav'}] }, (await levelFor(mission))());
  const g = s.game, p = g.s.players[0];
  s.do({do: 'freeze', on: true});
  // `long`: how far the thing reaches before and behind its middle in the direction `faces`. A horse was measured from its saddle alone, 1.1 m: true at its rump, but whoever bumps into
  // that slides round it now and goes on along the flank, 0.72 m from the saddle and nowhere inside the horse. So it is the whole horse, from breast to croup.
  function approach(from: Vec3, to: Vec3, clearance: number, long = 0, faces = 0) {
    s.do({do: 'teleport', player: p.id, to: from});
    const yaw = Math.atan2(from[0] - to[0], from[2] - to[2]);
    let closest = Infinity;
    for (let k = 0; k < 145; k++) {
      s.step([{seq: k + 1, moveX: 0, moveY: k < 110 ? 1 : 0, pitch: 0, yaw: k < 110 ? yaw : yaw + Math.PI, weaponSlot: 0, buttons: 0}]);
      const dx = p.position[0]-to[0], dz = p.position[2]-to[2], sin = Math.sin(faces), cos = Math.cos(faces), along = Math.max(-long, Math.min(long, -dx*sin - dz*cos));
      closest = Math.min(closest, Math.hypot(dx + sin*along, dz + cos*along));
    }
    assert.ok(closest > clearance && closest < 2.5, 'closest approach ' + closest + ' at ' + to);
  }
  const sedan = g.runtime.vehicle('left/hazard')!;
  approach(onCar('hazard', 6, 0, 0), [...sedan.position], 1);
  assert.ok(!enter(g, p, false, sedan));
  s.do({do: 'spawn', units: ['cavalry'], at: [3593.4, -32.2, -352]});
  const a = g.s.army, v = a.view, j = a.group.indexOf(a.groups.indexOf('lab'));
  assert.ok(j >= 0 && (v.flags[j] & 8));
  const x = v.x[j], y = v.y[j], z = v.z[j];
  approach([x + 5 * Math.cos(v.yaw[j]), y, z - 5 * Math.sin(v.yaw[j])], [x,y,z], 0.55);
  assert.ok(a.hp[j] > 0);
  const horse = g.runtime.vehicle('grazer')!;
  approach([3501.2, -32.6, -311], [...horse.position], 0.65, 0.9, horse.yaw);
  assert.ok(g.runtime.vehicle('grazer')?.health);
});
