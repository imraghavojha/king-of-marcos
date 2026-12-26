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
