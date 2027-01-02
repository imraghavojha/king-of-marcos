import assert from 'node:assert/strict';
import test from 'node:test';
import { Euler, Quaternion, Vector3 } from 'three';
import { groups } from '../../content/missions/13-bus-loop/places.ts';
import busLoopMission from '../../content/missions/13-bus-loop/index.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';
import { toppled } from '../../src/client/stage/folk/seat.ts';
import { outline } from '../../src/shared/vehicle.ts';
import type { Quat, Snapshot, Vec3 } from '../../src/shared/types.ts';

const AT: Vec3 = [-633, 7, -206], YAW = 0.8, { wide, front, back, top } = outline.bus;
/** Everybody who is drawn in the bus while it stands like this, on the way out. */
function riders(pitch: number, roll: number) {
  const turn = new Quaternion().setFromEuler(new Euler(pitch, YAW, roll, 'YXZ'));
  const snapshot = { tick: 900, players: [], people: [], props: [], soldiers: { count: 0 }, vehicles: [{ id: 1, kind: 'bus', health: 900, occupants: [0], position: AT, rotation: turn.toArray() as Quat }] } as unknown as Snapshot;
  const f = new Frame(busLoopMission, snapshot, new Map([['number/up', 1], ['number/aboard', 2]]), 'out', 30);
  busLoop(f);
  const inside = f.notes.filter((n) => n.model === 'actor' && (/^rider\d/.test(n.key) || n.key === 'driver' || n.key === 'waiter'));
  return { inside, turn, count: Object.values(groups).reduce((n, g) => n + g.people, 0) + 2 };
}
const euler = new Euler(), own = new Quaternion();

for (const [pitch, roll] of [[25, 15], [-25, -15], [30, 0], [0, 0]]) test(`on a slope (${pitch} and ${roll} degrees) whoever rides in the bus stays between its floor and its roof`, () => {
  const { inside, turn, count } = riders(pitch * Math.PI / 180, roll * Math.PI / 180), home = turn.clone().invert();
  assert.equal(inside.length, count);
  for (const n of inside) for (const [what, high] of [['shoes', 0], ['head', n.pose === 'sit' ? 1.35 : 1.8]] as const) {
    own.setFromEuler(euler.set(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ'));
    assert.equal(n.tips, n.pose === 'sit' ? true : undefined, `${n.key} is drawn upright`);
    const p = new Vector3(0, high, 0).applyQuaternion(own).add(new Vector3(...n.position)).sub(new Vector3(...AT)).applyQuaternion(home);
    assert.ok(Math.abs(p.x) < wide - 0.12 && p.y > 0.55 && p.y < top - 0.12 && p.z > -front && p.z < back, `${n.key}: ${what} at ${p.toArray().map((v) => v.toFixed(2))} of the bus`);
  }
});

test('on a level road they sit where they sat before', () => {
  const s = Math.sin(YAW), c = Math.cos(YAW);
  for (const n of riders(0, 0).inside) {
    const i = /^rider(\d+)/.exec(n.key)?.[1], seat = i === undefined ? -1 : +i < 15 ? +i : +i + 1;
    const [x, z] = n.key === 'driver' ? [0.05, -3.7] : n.key === 'waiter' ? [0.93, 2.84] : [seat % 2 ? 0.93 : -0.93, -2.9 + 0.82 * (seat >> 1)];
    const was = [AT[0] + x * c + z * s, AT[1] + 0.63, AT[2] + z * c - x * s];
    assert.ok(n.position.every((v, k) => Math.abs(v - was[k]) < 1e-6), n.key);
    assert.ok(Math.abs(n.pitch ?? 0) < 1e-6 && Math.abs(n.roll ?? 0) < 1e-6);
    if (n.key !== 'driver') assert.ok(Math.abs(n.yaw - YAW) < 1e-6);
  }
});

test('whoever sits in something that tips goes on sitting; whoever stands and is tipped over does nothing any more', () => {
  assert.ok(!toppled('sit', 0.5, 0.25));
  assert.ok(toppled('wait', 1.2, 0) && !toppled('wait', 0.1, 0.1));
});
