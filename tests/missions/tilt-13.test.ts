import assert from 'node:assert/strict';
import test from 'node:test';
import { toLocal, toWorld } from '../../src/shared/course.ts';
import { Game } from '../../src/sim/index.ts';
import { heaveTick } from '../../src/sim/heave.ts';
import { course } from '../../content/missions/13-bus-loop/bridge.ts';
import { arena, building, config, wall } from '../sim/arenas.ts';

test('the tilted tower carries a soldier downhill until he meets the side boards', () => {
  const mission = arena({ start: [0, 0, 0], course });
  const g = new Game(config(4), { mission, buildings: [building(wall([80, 1, 80]))] });
  const c = g.world.course!, v = g.s.army.view, keep = c.piece('keep');
  // The tower hangs at 0.26 radians until everyone has regained the roof.
  c.state.gone = [0];
  c.state.starts[keep] = 1;
  c.state.thens[keep] = 156;
  g.s.time = c.now = 300;
  const at = toWorld(c.pose(keep), [1.55, 11.95, 1.9]);
  g.runtime.act({ spawn: { unit: 'levy', at, group: 'bridgemen', fixed: true } });
  assert.equal(v.count, 1);
  [v.x[0], v.y[0], v.z[0]] = at;
  for (let t = 0; t < 120; t++) {
    g.s.time++;
    c.state.starts[keep]++;
    c.state.thens[keep]++;
    heaveTick(g);
    const x = v.x[0], y = v.y[0], z = v.z[0];
    assert.ok(c.overlap(x, y, z, 0.27, 1.65) < 0.03, 'inside the side boards at tick ' + t);
    assert.ok(Math.abs(y - c.top(x, z, y + 0.4)) < 0.02);
  }
  const [across] = toLocal(c.pose(keep), [v.x[0], v.y[0], v.z[0]]);
  assert.ok(across > 1.85 && across < 2.23, 'slid as far as ' + across);
});
