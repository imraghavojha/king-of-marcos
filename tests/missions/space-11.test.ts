import assert from 'node:assert/strict';
import test from 'node:test';
import { toLocal } from '../../src/shared/course.ts';
import { Game } from '../../src/sim/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { at } from '../../content/missions/11-last-mile/garage.ts';

for (const [crew, moving] of [[4, false], [4, true], [1, true]] as const) test(crew + ' on the pickup clear the cargo and stay on their feet ' + (moving ? 'while changing direction' : 'through both hairpins'), () => {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ id, name: '', character }));
  const g = new Game({ seed: 5, mission: mission.id, players }, { mission, capacity: 600 });
  for (const v of g.s.vehicles) v.position[1] = 0;
  g.s.next = 'garage';
  const course = g.world.course!, bed = course.piece('bed'), close = new Map<string, number>();
  let landed = false, gripping = 0;
  for (let tick = 0; tick < 2100; tick++) {
    for (const p of g.s.players) {
      p.health = 100;
      const moveX = moving ? Math.sin(tick * 0.05 + p.id) : 0, moveY = moving ? Math.cos(tick * 0.1 + p.id * 2) : 0;
      g.input(p.id, { seq: g.s.time + 1, moveX, moveY, yaw: moving ? Math.sin(tick * 0.017 + p.id) * 3 : 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    }
    g.tick();
    if (!course.state.starts[bed]) continue;
    const t = (g.s.time - course.state.starts[bed]) / 30;
    if (t < 0.3) continue;
    if (t > at.stands) { landed = true; break; }
    if (t > at.lip && t < at.lands) {
      const grips = g.s.players.map((p) => p.stunt?.kind === 'climb' && course.def.lines![p.stunt.on].id);
      assert.ok(grips.every((id) => id && id.startsWith('grip')));
      assert.equal(new Set(grips).size, crew);
      gripping++;
    }
    for (const [i, p] of g.s.players.entries()) {
      // The wicker lid reaches z = 1.60. The wheel tubs, spare and crate
      // start about 64 cm from the centre. Leave room for both boots.
      const [x, , z] = toLocal(course.pose(bed, g.s.time), p.position);
      assert.ok(z > 1.8, `in the load at ${t}: ${z}`);
      assert.ok(Math.abs(x) < 0.41, `in the spare or crate at ${t}: ${x}`);
      assert.ok(!p.floored, `knocked down at ${t}`);
      for (const q of g.s.players.slice(0, i)) {
        const d = Math.hypot(...p.position.map((v, k) => v - q.position[k])), key = i + '/' + q.id;
        assert.ok(d > 0.4, `${key} crossed at ${t}: ${d} m`);
        const ticks = d < 0.58 ? (close.get(key) ?? 0) + 1 : 0;
        assert.ok(ticks < 15, `${key} pressed together for half a second at ${t}`);
        close.set(key, ticks);
      }
    }
  }
  assert.ok(landed && gripping > 30);
});
