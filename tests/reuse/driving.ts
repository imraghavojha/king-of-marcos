import { shoved } from '../../src/shared/car.ts';
import { integrateVehicle } from '../../src/shared/vehicle.ts';
import { trials } from '../../src/physics/trials.ts';
import { onRoad, readChassis, type Chassis } from '../../src/shared/car-grid.ts';
import { stepVehicle, type DrivingState } from '../../src/shared/vehicle.ts';
import { Button } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';
import { building, wall } from '../sim/arenas.ts';

const cases = { launch: 0, brake: 60, turn: 7, bend: 50, kerb: 30, land: 0, slope: 0, tip: 0, crash: 60, slide: 60 };
type Scene = keyof typeof cases;
function fresh(s: Scene, id = 0): DrivingState {
  const speed = cases[s] / 3.6;
  const v: DrivingState = { id, kind: 'pickup', position: [id * 10, s === 'land' ? 1 : s === 'tip' ? .7 : 0, 0],
    speed, yaw: 0, rotation: [0, 0, 0, 1], velocity: [0, 0, -speed], driveSpeed: speed, steer: 0, wheelSpin: 0, health: 1000, occupants: [id] };
  if (s === 'tip' || s === 'slope') {
    const c = readChassis([], {} as Chassis);
    c.gear = 1;
    if (s === 'tip') c.roll = 1.94;
    else c.pitch = Math.PI / 18;
    v.chassis = onRoad(c);
  }
  return v;
}
function road(s: Scene) {
  const w = new World(s === 'crash' ? [building(wall([0, 2, -16], [10, 2, .2], { health: 1e6 }))] : []);
  if (s === 'kerb') w.groundHeight = (_x, z) => z < -6 ? .15 : 0;
  if (s === 'slope') w.groundHeight = (_x, z) => -z * Math.tan(Math.PI / 18);
  return w;
}
function drive(v: DrivingState, s: Scene, seq: number, w: World) {
  const moveY = s === 'launch' || s === 'kerb' ? 1 : s === 'brake' || (s === 'crash' && seq > 40) ? -1 :
    s === 'turn' || s === 'bend' ? v.speed * 3.6 < cases[s] ? .4 : 0 : 0;
  const moveX = s === 'turn' || s === 'bend' || (s === 'slide' && seq < 36) ? 1 : 0;
  return stepVehicle(v, { seq, moveY, moveX, buttons: s === 'slide' && seq < 25 ? Button.crouch : 0, yaw: 0, pitch: 0, weaponSlot: 0 }, w);
}
export function run(s: Scene, v = fresh(s), start = 0) {
  const w = road(s), path = [];
  try {
    for (let i = start + 1; i <= (s === 'turn' ? 340 : 180); i++) {
      v = drive(v, s, i, w);
      path.push(structuredClone(v));
    }
    return path;
  } finally { w.rest(); }
}
export function driving(mode: string) {
  trials.wheels = mode;
  return Object.fromEntries((Object.keys(cases) as Scene[]).map(s => {
    const path = run(s);
    return [s, { path, repeat: run(s), restored: run(s, structuredClone(path[19]), 20) }];
  }));
}
export function driveBatch(mode: string) {
  trials.wheels = mode;
  const w = road('launch'), cars = [0, 1, 2, 3].map(i => fresh('launch', i));
  w.boats = cars;
  return { states: cars, step(t: number) {
    for (let i = 0; i < cars.length; i++) cars[i] = drive(cars[i], 'launch', t, w);
  }, free: () => w.rest() };
}

// As on the host: each car takes its own step. The second learns about the
// impulse from the first through the same deferred velocity fields.
export function push(mode: string, saved?: DrivingState[]) {
  trials.wheels = mode;
  const world = new World(), cars = saved ?? [fresh('kerb'), fresh('launch', 1)], path = [];
  if (!saved) cars[1].position = [0, 0, -12];
  world.boats = cars;
  try {
    for (let seq = saved ? 21 : 1; seq <= 75; seq++) {
      for (const v of cars) integrateVehicle(v, { seq, moveX: 0, moveY: v.id ? 0 : 1, buttons: 0, yaw: 0, pitch: 0, weaponSlot: 0 }, world,
        undefined, undefined, (other, vx, vz, turn) => {
          const a = cars[other.id], dx = -Math.sin(a.yaw), dz = -Math.cos(a.yaw);
          shoved(a, vx * dx + vz * dz, vz * dx - vx * dz, Math.max(-3, Math.min(3, turn)));
        });
      path.push(structuredClone(cars));
    }
    return path;
  } finally { world.rest(); }
}
