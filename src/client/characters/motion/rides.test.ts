// A soldier on the bed of a truck feels it: until 26 December treadOf() let go of everybody on a floor that drives, and he stood there like a post.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { treadOf } from './army.ts';

/** Degrees he leans forward and to the right, in every picture: the truck goes along -z and he looks that way. */
function drive(speed: (t: number) => number, turns = (_: number) => 0, long = 4) {
  const m: any = { alive: true, flags: 0, seatX: 0, seatY: 0, seatZ: 0, anim: 0, yaw: 0, vx: 0, vz: 0, position: [0, 1.2, 0], outfit: { look: { height: 1 } }, staggerX: 0, staggerZ: 0, turn: 0 }, out: { t: number; forward: number; right: number }[] = [];
  for (let k = 0, way = 0; k < long * 60; k++) { const t = k / 60; way += turns(t) / 60; m.vx = -Math.sin(way) * speed(t); m.vz = -Math.cos(way) * speed(t); m.position[0] += m.vx / 60; m.position[2] += m.vz / 60; m.yaw = way; assert.equal(treadOf({} as any, m, 1, true, 0, { groundHeight: () => 0 }, 1 / 60, k === 0), undefined); out.push({ t, forward: ((m.leans?.[0] ?? 0) * 180) / Math.PI, right: ((m.leans?.[1] ?? 0) * 180) / Math.PI }); }
  return out;
}
test('steady on a straight road he stands upright', () => { for (const r of drive(() => 14).filter((r) => r.t > 1)) assert.ok(Math.abs(r.forward) + Math.abs(r.right) < 1, `${r.forward.toFixed(1)}, ${r.right.toFixed(1)}`); });
test('the brake throws him forward, and then he leans back against it', () => { const x = drive((t) => (t < 1 ? 16 : Math.max(4, 16 - 8 * (t - 1)))), first = x.filter((r) => r.t > 1 && r.t < 1.5), then = x.filter((r) => r.t > 1.9 && r.t < 2.4); assert.ok(Math.max(...first.map((r) => r.forward)) > 6, `forward ${Math.max(...first.map((r) => r.forward)).toFixed(1)}`); assert.ok(Math.min(...then.map((r) => r.forward)) < -4, `back ${Math.min(...then.map((r) => r.forward)).toFixed(1)}`); });
for (const side of [1, -1]) test(`a bend to the ${side > 0 ? 'left' : 'right'}: he leans into it`, () => { const x = drive(() => 11, (t) => (t > 1 ? 0.6 * side : 0)).filter((r) => r.t > 2.2); assert.ok(x.every((r) => -r.right * side > 6 && -r.right * side < 20), `${x[0].right.toFixed(1)} to the right`); });
