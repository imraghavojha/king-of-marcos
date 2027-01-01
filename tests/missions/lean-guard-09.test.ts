import assert from 'node:assert/strict';
import test from 'node:test';
import { HALF, inTower, levels, spot } from '../../content/missions/09-top-down/places.ts';
import { built, crownless, tower, toward } from './tower.ts';

// A blind player saw him in the wall of the stairs, and then in the air beside it, from when half of the tower tipped until the act was over. He had been sent across over the
// map of ways, which knows a level floor. `late`: he still stands there when it has begun, as in that game.
for (const [name, from, late] of [['runs to the boards and drops over the edge', [-7.4, 9.8], null], ['comes from behind the stairs when it has begun', [-4.5, 1.5], [-1.5, -4]], ['comes from the back of the room when it has begun', [-4.5, 1.5], [-3, -6.5]]] as [string, [number, number], [number, number] | null][])
  test('eight tips: the night guard ' + name, built, async () => {
    const t = await tower(1), { g } = t, n = g.s.counters;
    t.step();
    crownless(t);
    const p = g.s.players[0], guard = g.runtime.person('guard')!;
    t.put(p, spot(8, -3.5, 1.5));
    guard.position = spot(8, ...from);
    guard.mode = 'follow';
    n['guard/follows'] = g.s.time;
    g.runtime.act({ goto: 'lean' });
    let placed = !late, air = 0;
    for (let k = 0; k < 30 * 45 && !(g.runtime.piece('half') > 12); k++) {
      const half = g.runtime.piece('half');
      if (!placed && half >= 3.5) {
        placed = true;
        const at = spot(8, ...late!);
        guard.position = [at[0], g.world.groundHeight(at[0], at[2], levels[7] + 0.7), at[2]];
      }
      if (half >= 8.5 && inTower(p.position[0], p.position[2])[0] < HALF.crack) t.put(p, spot(8, 2, 4, 0.05));
      const was = [...guard.position];
      t.step((q) => ({ yaw: toward(q, spot(8, 2, 4)) }));
      const [x, y, z] = guard.position, at = `half ${half.toFixed(1)}: ${inTower(x, z).map((v) => v.toFixed(2))}, ${(y - levels[7]).toFixed(2)} over eight`;
      assert.ok(Math.hypot(x - was[0], y - was[1], z - was[2]) < 0.4, 'no jump, ' + at);
      air = y - g.world.groundHeight(x, z, y + 0.5) > 0.3 ? air + 1 : 0;
      assert.ok(air < 30, 'in the air, ' + at);
    }
    const [x] = inTower(guard.position[0], guard.position[2]);
    assert.ok(g.runtime.piece('half') > 12, 'it has tipped');
    assert.ok(n['lean/guard/over'] !== undefined && x > HALF.crack, 'he is across');
    assert.ok(Math.abs(guard.position[1] - levels[7]) < 0.1, 'and stands on eight');
    assert.equal(guard.mode, 'follow');
  });
