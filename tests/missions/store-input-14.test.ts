import test from 'node:test';
import assert from 'node:assert/strict';
import { startAt } from '../../src/lab/adapter.ts';
import { Game } from '../../src/sim/index.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the aquarium opens from either street window, including a guest shot, or by hand with empty guns', async () => {
  const load = await levelFor('14-office-hours');
  for (const [crew, x, z, glass] of [
    [1, -709.4, 153.4, [-713.2, 11.8, 155.6]],
    [4, -715, 170, [-721.1, 11.8, 165.4]],
    [1, -720.42, 158.32, null],
  ] as [number, number, number, Vec3 | null][]) {
    const level = load();
    const g = new Game({ seed: 1, mission: level.mission.id, players: CHARACTERS.slice(0, crew).map((character, id) => ({ id, name: '', character })) }, level);
    startAt(g, 'store');
    g.tick();
    const p = g.s.players[crew - 1], kit = g.s.kit[crew - 1];
    const [u, h, v] = glass ?? g.runtime.prop('tap')!.position;
    p.position = [x, g.world.groundHeight(x, z, 10.7), z];
    p.velocity = [0, 0, 0];
    if (!glass) { kit.clips.fill(0); kit.spare.fill(0); }
    let shots = 0, opened = -1, gone = -1;
    for (let t = 0; t < 400 && g.s.objective?.id === 'store'; t++) {
      // The crew now flees the lit fuse. Run for the hall as soon as it
      // opens. Standing on the drum until it explodes kills a solo player.
      const leave = !glass && opened >= 0 && p.position[2] > 145.6;
      g.input(p.id, {
        seq: g.s.time + 1, moveX: 0, moveY: leave ? 1 : 0, weaponSlot: 0,
        yaw: leave ? Math.atan2(p.position[0] + 716, p.position[2] - 145.6) : Math.atan2(x - u, z - v), pitch: leave ? 0 : Math.atan2(h - p.position[1] - 1.58, Math.hypot(x - u, z - v)),
        buttons: glass ? Button.aim | (t === 20 ? Button.fire : 0) : leave ? Button.sprint : Button.use,
      });
      for (const e of g.tick().events) {
        if (e.type === 'shot' && e.shooter === p.id) shots++;
        if (e.type === 'mission' && e.phase === 'store/tap') opened = t;
        if (e.type === 'mission' && e.phase === 'store/gone') { assert.equal(gone, -1); gone = t; }
      }
    }
    assert.equal(shots, glass ? 1 : 0);
    if (glass) assert.ok(gone >= 20 && gone <= 25);
    else {
      assert.ok(opened >= 0 && gone - opened === 210);
      assert.ok(p.health > 0, 'the player can get clear on foot');
    }
    assert.equal(g.s.objective?.id, 'gun');
  }
});
