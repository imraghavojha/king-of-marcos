import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CourseDef } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

/** A stage as in Mission 8: boards of 10 cm whose underside is 1.45 m over the ground. He goes under them ducked and not upright. */
const course: CourseDef = { pieces: [{ id: 'stage', at: [0, 1.5, -4], blocks: [{ at: [0, 0, 0] as Vec3, half: [9, 0.05, 2] as Vec3 }], keys: [] }] };

test('under the edge of a stage he ducks once, however slantwise he comes, and is not pushed back again and again', () => {
  for (let degrees = 0; degrees <= 85; degrees += 5)
    for (const pace of [1, 0.6]) {
      const g = new Game(config(), { mission: arena({ start: [-5, 0, -1.2], course }) }), p = g.s.players[0], a = (degrees * Math.PI) / 180;
      let bobs = 0, back = 0, was = p.stance, before: Vec3 = [...p.position];
      for (let t = 1; t < 130; t++) {
        g.input(0, { seq: t, moveX: Math.sin(a) * pace, moveY: Math.cos(a) * pace, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
        g.tick();
        if (p.stance !== was) bobs++;
        back = Math.max(back, p.position[2] - before[2]);
        was = p.stance;
        before = [...p.position];
      }
      assert.ok(bobs <= 3, `${degrees}, ${pace}: ${bobs} times up or down`);
      assert.ok(back < 0.03, `${degrees}, ${pace}: ${back.toFixed(3)} m back in one tick`);
    }
});

test('whoever jumps where he cannot stand up is not thrown out at the side', () => {
  let ducked = 0;
  for (const inside of [0.15, 0.25, 0.35, 0.6]) for (const look of [0, 1.6, 2.6, Math.PI]) for (const moveX of [0, 1]) {
    const g = new Game(config(), { mission: arena({ start: [0, 0, -1.2], course }) }), p = g.s.players[0];
    let most = 0, high = 0, before: Vec3 = [...p.position];
    for (let t = 1; t < 110; t++) {
      const comes = t < 60, turned = t > 66;
      g.input(0, { seq: t, moveX: turned && t % 8 < 2 ? moveX : 0, moveY: comes && p.position[2] > -2 - inside ? 0.5 : 0, yaw: turned ? look : 0, pitch: 0, weaponSlot: 0, buttons: turned && t % 12 < 3 ? 4 : 0 });
      g.tick();
      const under = before[2] < -2.02 && p.stance !== 'mantle';
      if (turned && under) { ducked++; most = Math.max(most, Math.hypot(p.position[0] - before[0], p.position[2] - before[2])); if (p.position[1] < 1.4) high = Math.max(high, p.position[1]); }
      before = [...p.position];
    }
    assert.ok(most < 0.2, `${inside} m in, looking ${look}: ${most.toFixed(2)} m aside in one tick`);
    assert.ok(high < 0.1, `${inside} m in, looking ${look}: his feet are ${high.toFixed(2)} m up under boards at 1.45 m`);
  }
  assert.ok(ducked > 400, `${ducked}`);
});
