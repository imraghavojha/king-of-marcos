import RAPIER from './rapier.ts';
import type { CarSpec } from '../shared/car-specs.ts';
import type { Chassis } from '../shared/car-grid.ts';

const upright = { x: 0, y: 0, z: 0, w: 1 }, zero = { x: 0, y: 0, z: 0 };
const down = { x: 0, y: -1, z: 0 }, axle = { x: 1, y: 0, z: 0 };
const parts = 4, dt = 1 / (30 * parts);

// Yaw is zero in this local frame. X points right, -Z forward. The wire carries
// pitch about X, then roll about Z and the three rates in chassis heading axes.
function tilt(pitch: number, roll: number) {
  const a = Math.sin(pitch / 2), b = Math.cos(pitch / 2), c = Math.sin(roll / 2), d = Math.cos(roll / 2);
  return { x: a * d, y: -a * c, z: b * c, w: b * d };
}

// Independent of the town query space (which has no terrain or gravity and
// advances by 1e-7 s). Start cold each tick, including on the predicting client.
// Four patches present the game's height samples to the wheel rays. The same
// hull sweep, damage, other cars and recovery policy run after either integrator.
export function rayStep(s: CarSpec, mass: { mass: number; h: number; Iz: number; Ix: number; Iy: number; ahead: number; right: number },
  c: Chassis, u: number, w: number, r: number, y: number, steer: number, force: number, hand: boolean,
  heights: number[], grip: number[], drag: number[], press: number[], tread: number[], load: number[], slopeF: number, slopeR: number) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  try {
    const { mass: m, h, ahead, right } = mass;
    // Publish the static road before creating the moving chassis. Never run
    // a refresh step between setting velocities and their real integration.
    world.timestep = dt;
    for (let i = 0; i < 4; i++) {
      const x = (i % 2 ? s.track : -s.track) - right, z = (i < 2 ? -s.base : s.base) + ahead;
      const angle = tilt(Math.atan(slopeF), Math.atan(slopeR));
      // Offset the centre of each thin patch along its normal, leaving its top at the sample.
      const nx = 2 * (angle.x * angle.y - angle.z * angle.w), ny = 1 - 2 * (angle.x ** 2 + angle.z ** 2);
      const nz = 2 * (angle.y * angle.z + angle.x * angle.w);
      world.createCollider(RAPIER.ColliderDesc.cuboid(s.track * .98, .05, s.base * .98)
        .setRotation(angle).setTranslation(x - nx * .05, heights[i] - y - h - ny * .05, z - nz * .05));
    }
    world.step();
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCanSleep(false)
      .setAdditionalMassProperties(m, zero, { x: mass.Iy, y: mass.Iz, z: mass.Ix }, upright)
      .setRotation(tilt(c.pitch, c.roll)).setLinvel(w, c.rise, -u).setAngvel({ x: c.pitchRate, y: r, z: c.rollRate }));
    const half = (s.tall - s.belly) / 2;
    world.createCollider(RAPIER.ColliderDesc.cuboid(s.wide, half, s.long).setDensity(0)
      .setTranslation(-right, half + s.belly - h, ahead), body);
    const car = world.createVehicleController(body);
    car.indexUpAxis = 1;
    car.setIndexForwardAxis = 2;
    const omega = 2 * Math.PI * s.hz, stiffness = omega ** 2 / 4, damping = s.damping * omega / 2;
    const gravity = 9.81, length = .32;
    // Rapier multiplies spring and damper by the entire chassis mass.
    for (let i = 0; i < 4; i++) {
      const front = i < 2, side = i % 2 ? 1 : -1, end = front ? -1 : 1;
      const share = (1 - end * ahead / s.base) / 4;
      const rest = length + gravity * share / stiffness;
      const x = side * s.track - right, z = end * s.base + ahead;
      car.addWheel({ x, y: length + s.radius - h, z }, down, axle, rest, s.radius);
      car.setWheelSuspensionStiffness(i, stiffness);
      car.setWheelSuspensionCompression(i, damping);
      car.setWheelSuspensionRelaxation(i, 1.35 * damping);
      car.setWheelMaxSuspensionTravel(i, rest - length + s.travel);
      car.setWheelMaxSuspensionForce(i, m * gravity * 1.5);
      car.setWheelSteering(i, front ? -steer : 0);
      car.setWheelFrictionSlip(i, grip[i] * (hand && !front ? .45 : 1));
      car.setWheelSideFrictionStiffness(i, 1);
      const driving = (front ? s.awd : 1 - s.awd) / 2;
      const braking = hand && !front ? 1 : c.brake;
      // Engine takes force. Brake takes *impulse*, ignored if engine is nonzero.
      car.setWheelEngineForce(i, braking > .05 ? 0 : driving * force);
      car.setWheelBrake(i, dt * (m * gravity * share * (braking * grip[i] + drag[i]) + s.drag * u * u / 4));
    }
    body.recomputeMassPropertiesFromColliders();
    for (let k = 0; k < parts; k++) {
      car.updateVehicle(dt, RAPIER.QueryFilterFlags.ONLY_FIXED);
      world.step();
    }
    for (let i = 0; i < 4; i++) {
      load[i] = car.wheelSuspensionForce(i)!;
      press[i] = length - car.wheelSuspensionLength(i)!;
      tread[i] = hand && i >= 2 ? 0 : car.wheelRotation(i)! * s.radius * 30;
    }
    const q = body.rotation(), p = body.translation(), v = body.linvel(), a = body.angvel();
    const yaw = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x ** 2 + q.y ** 2));
    const pitch = Math.asin(Math.max(-1, Math.min(1, 2 * (q.w * q.x - q.y * q.z))));
    const roll = Math.atan2(2 * (q.x * q.y + q.w * q.z), 1 - 2 * (q.x ** 2 + q.z ** 2));
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    return { x: p.x, z: p.z, up: y + p.y, yaw, pitch, roll, u: -sin * v.x - cos * v.z, w: cos * v.x - sin * v.z,
      r: a.y, vy: v.y, vp: cos * a.x - sin * a.z, vr: sin * a.x + cos * a.z };
  } finally { world.free(); }
}
