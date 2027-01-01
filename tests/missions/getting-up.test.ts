import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { offSeat } from '../../src/sim/stage-set.ts';
import { stepTo } from '../../src/sim/lure.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { mode, who } from '../../content/missions/10-epiphany/captain.ts';
import { towards, tread } from '../../content/missions/10-epiphany/cast.ts';
import { barAt, middle } from '../../content/missions/10-epiphany/places.ts';

// A chair has a body. Whoever gets up from it does so on the side that is open, with his feet on the floor, and nothing of the stage becomes solid
// round somebody of the story who is just walking through there.
const level = await levelFor('10-epiphany'), FAR: Vec3 = [-60, -28.9, 760];
const start = () => new Game({ seed: 3, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
function run(g: Game, seconds: number, at: Vec3, each?: () => void) {
  for (let t = 0; t < seconds * 30; t++) {
    const p = g.s.players[0];
    p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]];
    p.velocity = [0, 0, 0];
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    each?.();
  }
}
const rope = (g: Game) => g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));

test('the captain gets up from his chair on the floor, and not over its back', () => {
  const g = start(), v = g.s.army.view;
  run(g, 1, FAR);
  const i = who(ctx(g)), [x, y, z] = [v.x[i], v.y[i], v.z[i]];
  assert.ok(g.world.inThing(x, y + 0.1, z), 'he sits in a chair that is solid');
  rope(g);
  let high = 0;
  run(g, 5, FAR, () => { high = Math.max(high, v.y[i] - y); });
  assert.ok(high < 0.2, `he stood ${high.toFixed(2)} m over the floor, on his chair`);
  assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z) > 2, 'he has not got away from it');
  run(g, 28, FAR);
  assert.equal(mode(ctx(g)), 3, 'he kneels in the hall');
});
test('whoever leads him, he gets out of a solid chair to every side and never through its back', () => {
  const g = start(), { army: a } = g.s, v = a.view;
  run(g, 1, FAR);
  const i = who(ctx(g)), was = [v.x[i], v.y[i], v.z[i]] as const;
  const walks: Record<string, (to: Vec3) => void> = {
    towards: (to) => { towards(ctx(g), i, to); },
    tread: (to) => { tread(g, i, (to[0] - was[0]) / 3, (to[2] - was[2]) / 3, 0.045); },
    lure: (to) => { stepTo(g, i, to, 0.045, i); },
  };
  for (const [name, walk] of Object.entries(walks))
    for (let k = 0; k < 8; k++) {
      const turn = (k * Math.PI) / 4, to: Vec3 = [was[0] + Math.sin(turn) * 3, was[1], was[2] + Math.cos(turn) * 3];
      let out = false;
      for (let t = 0; t < 60 && !out; t++) {
        walk(to);
        assert.ok(v.y[i] - was[1] < 0.2, `${name}, ${k * 45} degrees: up on the seat`);
        assert.ok(!g.world.blocked(v.x[i], was[1] + 0.62, v.z[i], 0.05, 0.7), `${name}, ${k * 45} degrees: through the back`);
        out = !g.world.inThing(v.x[i], v.y[i] + 0.1, v.z[i]);
      }
      assert.ok(out, `${name}, ${k * 45} degrees: he stays in it`);
      [v.x[i], v.y[i], v.z[i], v.pose[i]] = [...was, 1];
    }
  assert.equal(offSeat(g, [was[0] + 2, was[1], was[2] - 3], 1, 0, 1.35), undefined, 'and whoever stands on the free floor is led nowhere');
});
test('the canvas comes down where she begins to run: it is solid once she is out of it, and she gets home', () => {
  const g = start();
  run(g, 1, FAR);
  rope(g);
  // Somebody has to be near: out of sight the engine holds nobody.
  run(g, 4, [-208, -24, 690]);
  const at = g.runtime.person('okafor')!.position;
  assert.ok(at[2] < 696, `she is still there: ${at.map((q) => q.toFixed(1))}`);
  const k = g.mission.set!.things.findIndex((t) => t.key === 'canvas');
  assert.ok(g.world.hp[g.world.panelBase(30990)! + k] > 0, 'nobody is in it any more, and one still goes through it');
});
test('of those who leave a house by one door nobody stays behind at its frame', () => {
  const g = start(), { army: a } = g.s, v = a.view;
  run(g, 1, [-208, -24, 636]);
  rope(g);
  run(g, 1, FAR);
  run(g, 1, middle.saloon);
  const ids: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && barAt([v.x[i], v.y[i], v.z[i]]) === 0) ids.push(v.id[i]);
  assert.ok(ids.length > 1);
  for (const id of ids) g.runtime.retire(id);
  run(g, 6, middle.saloon);
  for (const id of ids) { const i = v.id.indexOf(id); assert.ok(i < 0 || a.hp[i] <= 0 || barAt([v.x[i], v.y[i], v.z[i]]) !== 0, `he is still inside: ${v.x[i]}, ${v.z[i]}`); }
});
