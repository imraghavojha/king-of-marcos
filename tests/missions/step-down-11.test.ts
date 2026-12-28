import assert from 'node:assert/strict';
import test from 'node:test';
import mile from '../../content/missions/11-last-mile/index.ts';
import { Game } from '../../src/sim/index.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { Arrivals } from '../../src/client/stage/arrivals.ts';
import { common } from '../../src/client/stage/common.ts';
import { lastMile } from '../../src/client/stage/missions/11.ts';
import type { Vec3 } from '../../src/shared/types.ts';

for (const solid of [false, true]) test(solid ? 'the stage keeps the whole dismount when the empty pickup is solid' : 'a passenger steps over the side of the pickup before landing at the door', () => {
  const arrivals = solid ? new Arrivals() : undefined;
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
      if (solid) {
        truck.rotation = [0, 0, 0, 1];
        truck.occupants = [];
        g.world.boats = [truck];
        assert.ok(g.world.blocked(0, 1.1, 1.1, 0.2, 0.9));
      }
    }
    s.tick = 400 + t;
    const f = new Frame(g.mission, s, new Map(), 'run', s.tick / 30);
    common(f, null, 1);
    lastMile(f);
    arrivals?.apply(f, () => true, [[0, 1, 4]], g.world);
    const body = f.notes.find((n) => n.key === (t || solid ? 'person:ybarra' : 'ybarra'))!;
    const at = body.position;
    if (previous) assert.ok(Math.hypot(at[0] - previous[0], at[1] - previous[1], at[2] - previous[2]) < 0.24, 'step ' + t);
    if (t && body.pose === 'walk') {
      assert.ok(at[0] > 1.2 && at[1] < 0.52, 'legs still over the bed at step ' + t);
    }
    if (at[0] > 0.78 && at[0] < 1.08 && at[1] > 1.22 && !body.ground) over = true;
    previous = at;
  }
  assert.ok(over, 'cleared the bed rail');
  assert.deepEqual(previous, side);
});

test('the passenger climbs aboard, takes the wheel and comes back around the cab without changing place in a frame', () => {
  const mission = { ...mile, structures: [] };
  const g = new Game({ seed: 1, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  g.s.next = 'run';
  g.tick();
  g.runtime.act({ person: 'ybarra', kind: 'neighbour', at: [-1.6, 0, 1] });
  const { snapshot: s } = g.tick();
  const truck = s.vehicles.find(v => v.kind === 'pickup')!;
  truck.position = [0, 0, 0];
  truck.rotation = [0, 0, 0, 1];
  const prop = s.props!.find(p => p.id === 'her')!;
  prop.active = true;
  prop.position = [0, 0.95, 1.1];
  let previous: Vec3 | undefined;
  const cues = new Map<string, number>();
  for (let t = 0; t <= 108; t++) {
    s.tick = 800 + t;
    if (t === 1) s.people = [];
    if (t === 30) cues.set('hers/wheel', s.tick);
    if (t === 70) cues.set('hers/yours', s.tick);
    const f = new Frame(g.mission, s, cues, 'bed', t / 30);
    common(f, null, 1);
    lastMile(f);
    const at = f.notes.find(n => n.key === (t ? 'ybarra' : 'person:ybarra'))!.position;
    if (previous) assert.ok(Math.hypot(...at.map((v, i) => v - previous![i])) < 0.25, 'step ' + t);
    if (t === 29 || t === 108) assert.deepEqual(at, prop.position);
    if (t === 69) assert.ok(Math.abs(at[0] + 0.42) < 0.01 && at[2] < 0);
    if (t === 47 || t === 87) assert.ok(at[0] < -1.1, 'outside the cab');
    previous = at;
  }
});

test('a destroyed pickup still has its passenger for the last frame before she steps out', () => {
  const mission = { ...mile, structures: [] };
  const g = new Game({ seed: 1, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  g.s.next = 'run';
  g.tick();
  const { snapshot: s } = g.tick();
  const truck = s.vehicles.find(v => v.kind === 'pickup')!;
  truck.position = [0, 0, 0];
  truck.rotation = [0, 0, 0, 1];
  const sedan = { ...truck, id: 24, kind: 'sedan' as const, position: [0, 0, 20] as Vec3 };
  s.vehicles = [truck, sedan];
  const guest = s.props!.find(p => p.id === 'her')!;
  guest.active = true;
  guest.position = [0, 0.95, 1.1];
  for (const t of [10299, 10302]) {
    s.tick = t;
    if (t === 10302) truck.health = 0;
    const f = new Frame(g.mission, s, new Map(), 'run', t / 30);
    lastMile(f);
    assert.deepEqual(f.notes.find(n => n.key === 'ybarra')!.position, guest.position);
  }
});
