import { before } from '../fixtures/old-lens.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { sits, wayRound } from '../../src/shared/boards.ts';
import { newMotion } from '../../src/shared/movement.ts';
import type { PlayerState, VehicleState } from '../../src/shared/types.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';

test('accelerating after boarding from the opposite heading keeps the cab in the picture', () => {
  for (const hz of [30, 60, 90]) for (const sign of [-1, 1]) {
    const chase = new ChaseCamera(), camera = new PerspectiveCamera(56, 16 / 9, 0.08, 500);
    const angle = 0.65, dt = 1 / hz, local = new Vector3();
    chase.yaw = angle + sign * 3.02;
    const car = { id: 0, kind: 'pickup', position: [0, 0, 0], rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)], driveSpeed: 0, health: 100 } as VehicleState;
    const player = { id: 0, position: car.position, velocity: [0, 0, 0], health: 100, stance: 'driving', vehicle: 0, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
    let worst = 0;
    for (let frame = 0; frame < 4 * hz; frame++) {
      const speed = car.driveSpeed = Math.min(12, Math.max(0, (frame * dt - 1) * 9));
      player.velocity[0] = -Math.sin(angle) * speed;
      player.velocity[2] = -Math.cos(angle) * speed;
      for (const i of [0, 2]) car.position[i] += player.velocity[i] * dt;
      chase.update(dt, player, player.position, null, camera, 'pickup', false, car);
      local.set(...car.position).project(camera);
      assert.ok(local.z < 1 && local.z > 0);
      worst = Math.max(worst, Math.abs(local.x));
    }
    assert.ok(worst < 0.25, hz + ' Hz, largest horizontal offset ' + worst);
    assert.ok(Math.cos(chase.yaw - angle) > 0.99);
  }
});

test('a tyre chassis leads the view through a bend, yields to the mouse and stays behind the car in reverse', () => {
  const chase = new ChaseCamera(), camera = new PerspectiveCamera(56,16/9,0.08,500);
  // The tyre heading is authoritative even when a rounded pose is a tick behind.
  const car = { id: 1, kind: 'pickup', position: [0,0,0], rotation: [0,0,0,1], driveSpeed: 12,
    slip: 0, chassis: [0,0], health: 100 } as VehicleState;
  const p = { id: 0, position: car.position, velocity: [0,0,-12], health: 100, stance: 'driving', vehicle: 1,
    aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  const step = (n: number) => {
    for (let i = 0; i < n; i++) chase.update(1/60,p,car.position,null,camera,'pickup',false,car);
  };
  step(60);
  car.chassis![1] = 1024;
  for (let i = 1; i <= 120; i++) {
    car.chassis![0] = Math.round(i / 120 * 16384);
    step(1);
  }
  assert.ok(chase.yaw > 0.65 && chase.yaw < 1);
  const bearing = chase.yaw;
  chase.turn(-1.2,0);
  step(30);
  assert.ok(Math.abs(chase.yaw - bearing + 1.2) < 1e-6);
  car.chassis![1] = 0;
  step(150);
  assert.ok(Math.abs(chase.yaw - 1) < 0.05);
  car.driveSpeed = -5;
  step(40);
  assert.ok(Math.cos(chase.yaw - 1) > 0.99, 'a rebound should not turn the view');
  step(240);
  // It used to end at the bonnet: see src/client/vehicles/view.test.ts.
  assert.ok(Math.cos(chase.yaw - 1) > 0.99, 'it stays behind the car until he looks back himself');
});

test('the door walk and seat change share one continuous pivot, including a long vehicle', () => {
  for (const kind of ['pickup','bus','horse'] as const) {
    const chase = new ChaseCamera(), camera = new PerspectiveCamera(56,16/9,0.08,500);
    const v = { id: 0, kind, position: [0,0,0], rotation: [0,0,0,1], driveSpeed: 0, health: 100, occupants: [] } as unknown as VehicleState;
    const p = { id: 0, position: [1.8,0,0], velocity: [0,0,0], health: 100, stance: 'stand', vehicle: null,
      aiming: false, weapon: 'pistol', motion: newMotion(), boards: { car: 0, side: 1, fore: 0 } } as PlayerState;
    const step = () => chase.update(1/60,p,p.position,null,camera,p.vehicle === null ? null : kind,false,p.vehicle === null ? null : v);
    for (let i=0; i<60; i++) step();
    p.vehicle = 0;
    p.stance = 'driving';
    p.position = [-0.45,0.15,0];
    delete p.boards;
    v.occupants = [0];
    let largest = 0;
    for (let i=0; i<90; i++) {
      v.settles = Math.max(0,(kind === 'horse' ? 22 : 13) - Math.floor(i/2));
      const was = camera.position.clone();
      step();
      largest = Math.max(largest,was.distanceTo(camera.position));
    }
    assert.ok(largest < 0.32, kind + ' moved ' + largest + ' m in one picture');
    assert.ok(Math.abs(camera.position.x - p.position[0]) < 0.05, kind + ' remains outside the door');
  }
});

test('a passenger, rider or cart driver can sight over both shoulders, other drivers follow the road', () => {
  for (const kind of ['pickup','sedan','suburban','bus','dirtBike','glassBoat','golfCart','horse'] as const) {
    for (const passenger of [false,true]) {
      if (passenger && kind === 'horse') continue;
      const chase = new ChaseCamera(), camera = new PerspectiveCamera(56,16/9,0.08,500);
      const v = { id: 0, kind, position: [0,0,0], rotation: [0,0,0,1], driveSpeed: 0, health: 100, occupants: passenger ? [1,0] : [0] } as VehicleState;
      const p = { id: 0, position: [0,0.15,0], velocity: [0,0,0], health: 100, stance: 'driving', vehicle: 0,
        aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
      chase.others = {vehicles:[v],players:[p]};
      const step = (n:number) => {
        for (let i=0;i<n;i++) chase.update(1/60,p,p.position,null,camera,kind,false,passenger ? null : v);
      };
      step(100);
      p.aiming = true;
      step(12);
      if (!passenger && kind !== 'horse' && kind !== 'golfCart') {
        assert.equal(chase.zoom,0,kind);
        continue;
      }
      assert.ok(chase.zoom >= 0.98, kind);
      step(50);
      assert.ok(camera.position.x > 0.45, kind);
      assert.ok(Math.abs(camera.position.y-p.position[1]-(kind==='horse'?2.2:kind==='golfCart'?1.35:1.59)) < 0.2,kind);
      chase.shoulder=-1;
      step(60);
      assert.ok(camera.position.x < -0.45, kind);
      assert.deepEqual(v.rotation,[0,0,0,1]);
    }
  }
});

test('from the wrong side of a bus the view goes round with him to its door, waits there until he sits, and ends behind the bus', () => {
  // He walked round the front out of the picture, was carried through the wall in it, and then hung four metres over the roof for seven seconds.
  const chase = new ChaseCamera(), camera = new PerspectiveCamera(56, 16/9, 0.08, 500);
  const v = { id: 0, kind: 'bus', position: [0,0,0], velocity: [0,0,0], rotation: [0,0,0,1], driveSpeed: 0, health: 100, occupants: [] } as unknown as VehicleState;
  const p = { id: 0, position: [-1.9,0,-1], velocity: [0,0,0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  chase.others = { vehicles: [v], players: [p] };
  chase.yaw = -0.6;
  const step = () => chase.update(1/60, p, p.position, null, camera, p.vehicle === null ? null : 'bus', false, p.vehicle === null ? null : v);
  /** How far from the middle of the picture he stands, 1 is its edge. */
  const across = (x: number, z: number) => { camera.updateMatrixWorld(); return Math.abs(new Vector3(x, 1.2, z).project(camera).x); };
  for (let i = 0; i < 60; i++) step();
  p.boards = { car: 0, side: 1, fore: 4.82 };
  let far = 9, worst = 0, t = 0;
  for (; t < 400 && far > 0.8; t++) {
    const to = wayRound(v, p.position[0], p.position[2], 1, 4.82), d = Math.hypot(to.x - p.position[0], to.z - p.position[2]) || 1, k = Math.min(1, 3.6/60/d);
    far = to.far;
    p.velocity = [(to.x - p.position[0])/d*3.6, 0, (to.z - p.position[2])/d*3.6];
    p.position = [p.position[0] + (to.x - p.position[0])*k, 0, p.position[2] + (to.z - p.position[2])*k];
    step();
    worst = Math.max(worst, across(p.position[0], p.position[2]));
  }
  assert.ok(far <= 0.8 && worst < 0.8, `he leaves the picture: ${worst}`);
  const [doorX, , doorZ] = p.position;
  p.vehicle = 0; p.stance = 'driving'; p.position = [0,0,0]; p.velocity = [0,0,0]; delete p.boards;
  v.occupants = [0];
  const seen: number[] = [];
  for (let i = 0; i < 200; i++) {
    v.settles = Math.max(0, sits('bus') - Math.floor(i/2));
    const was = camera.position.clone();
    step();
    assert.ok(was.distanceTo(camera.position) < 0.45, `${i}: ${was.distanceTo(camera.position)} m in one picture`);
    if (v.settles > 15) seen.push(Math.max(across(doorX, doorZ), Math.hypot(camera.position.x - doorX, camera.position.z - doorZ)/6));
  }
  assert.ok(Math.max(...seen) < 0.9, `the picture leaves him while he goes in: ${Math.max(...seen)}`);
  assert.ok(Math.abs(Math.atan2(Math.sin(chase.yaw), Math.cos(chase.yaw))) < 0.12 && camera.position.z > 9, `${chase.yaw} ${camera.position.toArray()}`);
});

test('who gets out has the lens at his shoulder again after a second, whatever he got out of', () => {
  // Out of a bus it stood ten metres off for almost four seconds, and soldiers were there before it.
  for (const [kind, door] of [['bus', [2.2, 0, -4.82]], ['pickup', [-1.7, 0, -0.3]], ['horse', [-1.1, 0, 0]]] as const) for (const hz of [30, 60, 120]) {
    const chase = new ChaseCamera(), camera = new PerspectiveCamera(56, 16/9, 0.08, 500), dt = 1/hz;
    const v = { id: 0, kind, position: [0,0,0], velocity: [0,0,0], rotation: [0,0,0,1], driveSpeed: 0, health: 100, occupants: [0] } as unknown as VehicleState;
    const seat: [number, number, number] = kind === 'bus' ? [-0.6,0.7,-4.4] : [0,0,0];
    const p = { id: 0, position: seat, velocity: [0,0,0], health: 100, stance: 'driving', vehicle: 0, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
    chase.others = { vehicles: [v], players: [p] };
    const step = () => chase.update(dt, p, p.position, null, camera, p.vehicle === null ? null : kind, false, p.vehicle === null ? null : v);
    const off = () => Math.hypot(camera.position.x - p.position[0], camera.position.z - p.position[2]);
    for (let i = 0; i < 3*hz; i++) step();
    const from = off();
    p.vehicle = null; p.stance = 'stand'; p.position = [...door]; v.occupants = [];
    let fastest = 0, t = 0;
    for (; t < 4 && off() > 3.9; t += dt) { const was = camera.position.clone(); step(); fastest = Math.max(fastest, was.distanceTo(camera.position)/dt); }
    assert.ok(t < 1.3, `${kind} at ${hz}: ${t} s from ${from} m, still ${off()} m`);
    assert.ok(fastest < 24, `${kind} at ${hz}: ${fastest} m/s`);
  }
});

test('behind a horse the picture stays while he mounts and comes round by itself on the ride, and the mouse always wins', () => {
  const chase = new ChaseCamera(), camera = new PerspectiveCamera(56, 16/9, 0.08, 500), dt = 1/60;
  const v = { id: 0, kind: 'horse', position: [0,0,0], velocity: [0,0,0], rotation: [0,0,0,1], driveSpeed: 0, health: 100, occupants: [] } as unknown as VehicleState;
  const p = { id: 0, position: [-0.9,0,0], velocity: [0,0,0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  chase.others = { vehicles: [v], players: [p] };
  chase.yaw = -1.6;
  const step = () => chase.update(dt, p, p.position, null, camera, p.vehicle === null ? null : 'horse', false, p.vehicle === null ? null : v);
  for (let i = 0; i < 60; i++) step();
  p.vehicle = 0; p.stance = 'driving'; p.position = v.position; v.occupants = [0]; v.settles = sits('horse');
  for (let i = 0; i < 150; i++) { v.settles = Math.max(0, sits('horse') - Math.floor(i/2)); step(); }
  assert.ok(Math.abs(chase.yaw + 1.6) < 0.01, `it turned to ${chase.yaw} while he got up`);
  v.driveSpeed = 8; let fastest = 0;
  for (let i = 0; i < 240; i++) { const was = chase.yaw; v.position[2] -= 8*dt; step(); fastest = Math.max(fastest, Math.abs(chase.yaw - was)/dt); }
  assert.ok(Math.abs(chase.yaw) < 0.15 && fastest < 2.2, `${chase.yaw} rad off after four seconds, ${fastest} rad/s at most`);
  for (let i = 0; i < 40; i++) { chase.turn(-0.012, 0); v.position[2] -= 8*dt; step(); }
  const his = chase.yaw; for (let i = 0; i < 36; i++) { v.position[2] -= 8*dt; step(); }
  assert.ok(Math.abs(his) > 0.3 && Math.abs(chase.yaw - his) < 0.01, `the mouse put it at ${his}, and it is at ${chase.yaw}`);
});

for (const [name, x, turned] of [['at his back', 0.85, Math.PI/2], ['with its head at his back', 2.05, 0]] as const) before(`a horse ${name} does not push the lens into his cap`, () => {
  // Off the horse on its far side, the lens went to half a metre behind his eyes and stayed there: neither he nor the horse was to be seen.
  const chase = new ChaseCamera(), camera = new PerspectiveCamera(56, 16/9, 0.08, 500), dt = 1/60;
  const v = { id: 0, kind: 'horse', position: [0,0,x], velocity: [0,0,0], rotation: [0,Math.sin(turned/2),0,Math.cos(turned/2)], driveSpeed: 0, health: 100, occupants: [] } as unknown as VehicleState;
  const p = { id: 0, position: [0,0,0], velocity: [0,0,0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  chase.others = { vehicles: [v], players: [p] };
  chase.yaw = 0;
  for (let i = 0; i < 180; i++) chase.update(dt, p, p.position, null, camera, null, false, null);
  const far = Math.hypot(camera.position.x, camera.position.z), top = camera.position.y;
  assert.ok(far > 1.3, `${far} m behind him`);
  // From there one sees his head over the horse.
  for (let t = 0.05; t < 1; t += 0.05) { const z = camera.position.z*t, y = 1.6 + (top-1.6)*t, X = camera.position.x*t; assert.ok(y > 1.75 || !withinVehicle(v, X, z, 0.05), `the horse hides him at ${t}`); }
});

test('looking up and down on the glass boat keeps the lens between the gunwale and canopy', () => {
  const chase = new ChaseCamera(), camera = new PerspectiveCamera(56,16/9,0.08,500);
  const boat = { id: 2, kind: 'glassBoat', position: [0,-39.58,0], rotation: [0,0,0,1],
    driveSpeed: 3, velocity: [0,0,-3], health: 100, occupants: [0,1,2] } as unknown as VehicleState;
  const p = { id: 0, position: [-0.55,-39.13,-2.55], velocity: [0,0,-3], health: 100, stance: 'driving',
    vehicle: 2, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  for (let i=0; i<240; i++) {
    chase.turn(0.035, i<60 ? 0 : i<120 ? 0.014 : -0.014);
    chase.update(1/60,p,p.position,null,camera,'glassBoat',false,boat);
    if (i<60) continue;
    const h = camera.position.y - boat.position[1];
    assert.ok(h >= 1.18 && h <= 2.12, 'eye above keel '+h+' at '+i);
    const head = new Vector3(p.position[0],boat.position[1]+1.6,p.position[2]).project(camera);
    assert.ok(Math.abs(head.y)<0.85 && Math.abs(head.x)<0.85 && head.z<1);
  }
});

test('speed and a wide road shot still leave the rider and the road readable', () => {
  const camera = new PerspectiveCamera(56,16/9,0.08,500), chase = new ChaseCamera();
  const v = { id: 0, kind: 'dirtBike', position: [0,0,0], rotation: [0,0,0,1],
    velocity: [0,0,0], driveSpeed: 0, health: 100, occupants: [0] } as unknown as VehicleState;
  const p = { id: 0, position: v.position, velocity: v.velocity, health: 100, stance: 'driving',
    vehicle: 0, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState;
  // Reproduce the transition from a nearby rider to a danger on the road.
  // The bike and rider together should still take a third of the height.
  for (let i=0; i<420; i++) {
    const fast = i>=120;
    chase.guide = { at: [0,0,-100], pull: 0, wider: fast ? 8 : -4, back: fast ? 1.3 : -1.7, low: fast ? 0 : 0.3 };
    v.velocity[2] = -(v.driveSpeed = Math.max(0,Math.min(23,(i-120)*0.2)));
    p.position[2] += v.velocity[2]/60;
    chase.update(1/60,p,p.position,null,camera,v.kind,false,v);
    if (i<240) continue;
    const at = (h: number, d: number) => new Vector3(0,h,p.position[2]-d).project(camera).y;
    const size = (at(1.7,0)-at(0,0))/2;
    assert.ok(size > 0.32 && size < 0.55, 'rider and bike ' + size + ' at ' + v.driveSpeed + ' m/s');
    assert.ok(at(0,25) > -0.4 && at(0,25) < 0.5 && at(0,6) > -0.85);
  }
});

test('getting in the view goes the shortest way to where he will look, whichever way he walks round to the door', () => {
  // On the glass boat it turned 138 degrees after him on his way to the wheel, and back.
  for (const kind of ['glassBoat', 'pickup', 'bus'] as const) for (const from of [0, 1.2, -2.4]) {
    const chase = new ChaseCamera(), camera = new PerspectiveCamera(56, 16 / 9, 0.08, 500), v = { id: 0, kind, position: [0, 0, 0], velocity: [0, 0, 0], rotation: [0, 0, 0, 1], driveSpeed: 0, health: 100, occupants: [] } as unknown as VehicleState;
    const p = { id: 0, position: [-1.9, 0, -3], velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion() } as PlayerState; chase.others = { vehicles: [v], players: [p] }; chase.yaw = from;
    let turned = 0; const step = () => { const was = chase.yaw; chase.update(1 / 60, p, p.position, null, camera, p.vehicle === null ? null : kind, false, p.vehicle === null ? null : v); turned += Math.abs(chase.yaw - was); };
    for (let i = 0; i < 40; i++) step(); turned = 0; p.boards = { car: 0, side: 1, fore: 0 }; for (let i = 0; i < 90; i++) { p.velocity = [2, 0, 2]; p.position = [p.position[0] + 2 / 60, 0, p.position[2] + 2 / 60]; step(); }
    p.vehicle = 0; p.stance = 'driving'; p.position = [0, 0, 0]; p.velocity = [0, 0, 0]; delete p.boards; v.occupants = [0]; for (let i = 0; i < 120; i++) { v.settles = Math.max(0, sits(kind) - Math.floor(i / 2)); step(); }
    assert.ok(turned < Math.abs(from) + 0.2, `${kind} from ${from}: turned ${turned}`); assert.ok(Math.abs(chase.yaw) < 0.12, `${kind}: ends at ${chase.yaw}`);
  }
});
