import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three/webgpu';
import { SPECS } from '../../vehicles/specs.ts';
import { Doorway } from './boarding.ts';

for (const car of [SPECS.sedan,SPECS.pickup,SPECS.suburban]) test(`from the boot to the driver's seat of a ${car.size[0]} m car`, () => {
  const r = new Doorway(), [width,,length] = car.size, s = car.seats[0], at = new Vector3(-0.55,0.92,length/2+0.4);
  assert.ok(r.plan(at,s,width,length,false));
  const v = new Vector3();
  assert.ok(r.at(0,v).distanceTo(at)<1e-5);
  for(let i=0;i<=100;i++) {
    const d = i/100;
    r.at(d,v);
    if (d*r.length < r.approach) assert.ok(v.z >= length/2+0.3 || v.x <= -width/2-0.3);
    else assert.ok(Math.abs(v.z-s.hip[2]) < 0.15);
  }
  assert.ok(v.distanceTo(new Vector3(...s.hip))<1e-5);
  assert.equal(r.plan(new Vector3(width/2+0.5,0.9,0),s,width,length,false),false);
});

test('a boat seat is reached from the deck, never through the hull from underwater', () => {
  const r = new Doorway(), boat = SPECS.glassBoat, seat = boat.seats[0];
  assert.ok(r.plan(new Vector3(0,1.34,0),seat,3,9.8,true));
  assert.equal(r.plan(new Vector3(0,0.2,0),seat,3,9.8,true),false);
  assert.equal(r.plan(new Vector3(2,1.3,0),seat,3,9.8,true),false);
});

test('rising at the wheel stays over the same deck planks', () => {
  const r = new Doorway(), seat = SPECS.glassBoat.seats[0], at = new Vector3(-0.55, 1.37, -2.55);
  assert.ok(r.plan(at, seat, 3, 9.8, true));
  const hip = new Vector3(...seat.hip), last = hip.clone();
  for (let i = 1; i <= 10; i++) {
    r.at(1 - i / 10, hip);
    assert.ok(hip.distanceTo(last) <= 0.3);
    assert.ok(Math.hypot(hip.x - at.x, hip.z - at.z) < 0.01);
    last.copy(hip);
  }
});

test('the pickup driver can reach the top of the open door before his hip crosses the sill', () => {
  const route = new Doorway(), spec = SPECS.pickup;
  for (const i of [0, 1]) {
    const seat = spec.seats[i], side = i ? 1 : -1;
    assert.ok(route.plan(new Vector3(2 * side, 0.92, 0.2), seat, spec.size[0], spec.size[2], false));
    const at = route.at(route.approach / route.length, new Vector3());
    // Pickup front door, in body space. The arm reaches the padded inner trim.
    const shoulder = at.add(new Vector3(0.19 * side, 0.47, -0.09));
    const edge = new Vector3(0.9618 * side, 1.22, -0.865);
    const along = new Vector3(Math.sin(1.05) * side, 0, Math.cos(1.05));
    const grip = new Vector3();
    route.grip([0.9618 * side, 0.7, -0.865], [0, side, 0], 1.05, shoulder, grip);
    assert.ok(grip.distanceTo(edge.addScaledVector(along, Math.min(1.04, along.dot(shoulder.clone().sub(edge))))) < 0.001);
    assert.ok(shoulder.distanceTo(grip) < 0.64, `hand too far from door: ${shoulder.distanceTo(grip)}`);
  }
});
