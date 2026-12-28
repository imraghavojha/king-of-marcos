import assert from 'node:assert/strict';
import test from 'node:test';
import mile from '../../content/missions/11-last-mile/index.ts';
import { Game } from '../../src/sim/index.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { common } from '../../src/client/stage/common.ts';
import { lastMile } from '../../src/client/stage/missions/11.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('a passenger steps over the side of the pickup before landing at the door', () => {
  const mission = { ...mile, structures: [] };
  const g = new Game({ seed: 1, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  g.s.next = 'run';
  g.tick();
  const { snapshot: s } = g.tick();
  const truck = s.vehicles.find((v) => v.kind === 'pickup')!;
  truck.position = [0, 0, 0];
  truck.rotation = [0, 0, 0, 1];
  const prop = s.props!.find((p) => p.id === 'her')!;
  prop.active = true;
  prop.position = [0, 0.95, 1.1];
  const side: Vec3 = [1.58, 0, 0.6];
  let previous: Vec3 | undefined, over = false;
  for (let t = 0; t <= 30; t++) {
    if (t === 1) {
      g.runtime.act({ person: 'ybarra', kind: 'neighbour', at: side });
      s.people = g.tick().snapshot.people;
      prop.position = [...side];
    }
    s.tick = 400 + t;
    const f = new Frame(g.mission, s, new Map(), 'run', s.tick / 30);
    common(f, null, 1);
    lastMile(f);
    const body = f.notes.find((n) => n.key === (t ? 'person:ybarra' : 'ybarra'))!;
    const at = body.position;
    if (previous) assert.ok(Math.hypot(at[0] - previous[0], at[1] - previous[1], at[2] - previous[2]) < 0.24, 'step ' + t);
    if (at[0] > 0.78 && at[0] < 1.08 && at[1] > 1.22 && !body.ground) over = true;
    previous = at;
  }
  assert.ok(over, 'cleared the bed rail');
  assert.deepEqual(previous, side);
});
