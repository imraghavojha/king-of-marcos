import * as T from 'three/webgpu';
import { Course, type Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { at as rides, garage, HOUSE_YAW, STOREYS, uv } from '../../../../content/missions/11-last-mile/garage.ts';
import { drawnAt } from '../../world/buildings/carry.ts';
import { vehicles } from '../../vehicles/api.ts';
import { Mood } from '../../vehicles/parked.ts';
import { clamp, type Frame } from '../score.ts';

// What stands in the car park (content/missions/11-last-mile/garage.ts). Cars that nobody has come back for since the war began, two of them so close
// to the way that one ducks, and a camp of Orsola's men in a bay, left in a hurry. All of it is for the eye: nobody is on foot in here. What stands
// on a deck goes down with that deck.
const [Y0, Y1, Y2, Y3] = STOREYS, BAY = (n: number) => 19 + 2.79 * (n + 0.5);
/** `on`: the piece that takes it along. `gone`: seconds after that piece has started at which the deck above lies on it. `slides`: metres it rolls into the fold. */
interface Left { model: string; u: number; v: number; y: number; /** Turned from "nose up the ramps", in radians to the left. */ turn: number; mood?: number; on?: string; gone?: number; slides?: number; strikes?: number }
const OUT = -Math.PI / 2, IN = Math.PI / 2;
export const CARS: Left[] = [
  { model: 'hatch90', u: BAY(-5), v: 14.6, y: Y0, turn: IN },
  { model: 'midsize00', u: BAY(7), v: -17.4, y: Y1, turn: OUT, mood: Mood.looted },
  // Left standing beside the lane. The mirror of the first is gone afterwards, and then the floor under both of them.
  { model: 'economy', u: 33.4, v: -9.68, y: Y1, turn: Math.PI + 0.03, on: 'floor01', strikes: 0 },
  { model: 'truck10', u: 26.3, v: -10.75, y: Y1, turn: Math.PI - 0.1, mood: Mood.looted, on: 'floor02' },
  { model: 'suv00', u: BAY(-7), v: -17.3, y: Y1, turn: OUT },
  { model: 'estate', u: BAY(6), v: -17.4, y: Y2, turn: IN, mood: Mood.looted },
  { model: 'fullsize90', u: 19.2, v: -10.5, y: Y2, turn: 0.06, on: 'floor13' },
  { model: 'truck90', u: BAY(0), v: -17.4, y: Y3, turn: OUT },
  // On the corner that falls: one on every deck, where the road sees them, and two on the roof.
  { model: 'minivan', u: 62.2, v: -11, y: Y1, turn: 0.05, on: 'deck1a', gone: 2.45 },
  { model: 'compact10', u: 62.4, v: -12.6, y: Y2, turn: -0.04, on: 'deck2a', gone: 1.8 },
  { model: 'midsize20', u: 62.6, v: -12.4, y: Y3, turn: 0.03, on: 'deck3a', slides: 2.6 },
  { model: 'suv00', u: BAY(12), v: -17.3, y: Y3, turn: OUT, on: 'deck3a', slides: 4.5 },
];
const course = new Course(garage), ONE = new T.Vector3(1, 1, 1), q = new T.Quaternion(), m = new T.Matrix4(), e = new T.Euler();
const matrix = (p: Pose, to: T.Matrix4) => to.set(p.r[0], p.r[3], p.r[6], p.p[0], p.r[1], p.r[4], p.r[7], p.p[1], p.r[2], p.r[5], p.r[8], p.p[2], 0, 0, 0, 1);
const homes = CARS.map((c) => new T.Matrix4().compose(new T.Vector3(...uv(c.u, c.v, c.y + 0.02)), q.setFromEuler(e.set(0, HOUSE_YAW + c.turn, 0)), ONE).clone());
/** Second of the ride at which the front corner of the truck is level with the mirror of the one it strikes. */
const PASSES = rides.lane0 - 0.35 + ((35 - CARS[2].u) / 34) * (rides.end0 - rides.lane0);
/** Ticks since a piece began, or less than nothing. */
const since = (f: Frame, piece: string) => { const s = f.s.course?.starts[course.piece(piece)] ?? 0; return s > 0 ? f.s.tick - s : -1; };

export function cars(f: Frame) {
  const eye = f.s.players[0]?.position, near = !!eye && Math.hypot(eye[0] - uv(30, 0, 0)[0], eye[2] - uv(30, 0, 0)[2]) < 220 && !!f.s.course;
  const ride = since(f, 'truck') / 30, struck = ride > PASSES;
  CARS.forEach((c, n) => {
    const key = 'garage/' + n, age = c.on ? since(f, c.on) / 30 : -1;
    if (!near || (c.gone !== undefined && age > c.gone)) { vehicles.left.delete(key); return; }
    let car = vehicles.left.get(key);
    if (!car) {
      const body = homes[n].clone(), piece = c.on;
      car = { model: c.model, seed: 1100 + n * 37, mood: c.mood ?? 0, body, dry: c.y < Y3 };
      // Vehicles update before the stage. Read the current floor here, when the vehicle pass asks for it.
      if (piece) car.place = (ctx) => {
        body.copy(homes[n]);
        const floor = ctx.level?.world.course;
        if (!floor) return;
        const i = floor.piece(piece), start = floor.state.starts[i], tick = drawnAt(ctx, floor);
        if (!start || tick <= start) return;
        body.premultiply(matrix(floor.poseAt(i, start), m).invert());
        if (c.slides) { const k = clamp(((tick - start) / 30 - 0.7) / 1.9); body.premultiply(m.makeTranslation(c.slides * k * k, 0, 0)); }
        body.premultiply(matrix(floor.poseAt(i, tick), m));
      };
      vehicles.left.set(key, car);
    }
    if (c.strikes !== undefined) car.struck = struck ? [1.0, 0.95, -0.55] : undefined;
  });
  if (!near) return;
  // Its mirror, and glass.
  if (ride > PASSES && ride < PASSES + 0.9) {
    const t = ride - PASSES, from = uv(CARS[2].u, -8.6, Y1 + 1.02);
    if (t < 0.25) f.put('garage/spark', 'sparks', from, { yaw: HOUSE_YAW, size: 1.3 });
    const p = uv(CARS[2].u - 9 * t, -8.6 - 1.2 * t, Math.max(Y1 + 0.05, Y1 + 1.02 + 2.2 * t - 4.9 * t * t));
    f.put('garage/mirror', 'hoof', p, { yaw: t * 9, pitch: t * 14, size: 0.9 });
  }
  camp(f);
}
/**
 * Four of them have slept here, out of the wind, in the bays beside the lane: a cloth on a line, a fire on the bare floor, two horses. He drives past it at
 * six metres. The second time round the deck above comes down on it.
 */
function camp(f: Frame) {
  if (since(f, 'floor12') >= 0 || f.has('garage/over')) return;
  const place = (u: number, v: number, up = 0): Vec3 => uv(u, v, Y1 + up), far = 110;
  f.put('gc/tentA', 'tollTentA', place(18.6, -17.6), { yaw: HOUSE_YAW + OUT, far, size: 0.8 });
  f.put('gc/tentB', 'tollTentB', place(14.4, -17.7), { yaw: HOUSE_YAW + OUT + 0.15, far, size: 0.8 });
  f.put('gc/fire', 'blaze', place(16.4, -14.4), { size: 0.7, far });
  for (let i = 0; i < 3; i++) f.put('gc/log' + i, 'propTimber', place(16.4 + 0.25 * Math.cos(i * 2.1), -14.4 + 0.25 * Math.sin(i * 2.1), 0.06), { yaw: i * 2.1, size: 0.42, far });
  f.put('gc/kettle', 'tollKettlePot', place(16.9, -14), { size: 1.4, far: 70 });
  f.put('gc/sack', 'bag', place(14.8, -14.3), { yaw: 1.2, far: 70 });
  for (let i = 0; i < 3; i++) f.put('gc/cask' + i, 'oakCask', place(20.9 + (i % 2) * 0.72, -14.8 + (i > 1 ? 0.36 : i * 0.05), 0), { yaw: i, far });
  horse(f, 'a', place(10.9, -16.6), HOUSE_YAW + OUT + 0.3); horse(f, 'b', place(8.9, -16.9), HOUSE_YAW + OUT - 0.1);
}
function horse(f: Frame, key: string, p: Vec3, yaw: number) {
  const shy = f.recent('garage/shouts', 1.5) ? Math.sin(f.t * 9) * 0.06 : 0, sway = 0.012 * Math.sin(f.t * 0.8 + yaw * 7), far = 110;
  f.put('gc/mare' + key, 'mare', p, { yaw: yaw + sway, pitch: shy, far });
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    const lift = 0.05 * Math.sin(yaw * 9 + s + z) + (z < 0 ? shy * 3 : 0), hip = f.at(p, s * 0.196, 1.183, z * 0.539, yaw), joint = f.at(hip, 0, -0.595 * Math.cos(lift), -0.595 * Math.sin(lift) + (z > 0 ? 0.143 : 0), yaw);
    f.put(`gc/leg${key}${s}:${z}`, z > 0 ? 'hind' : 'fore', hip, { yaw, pitch: lift, far }); f.put(`gc/hoof${key}${s}:${z}`, 'hoof', joint, { yaw, pitch: lift, far });
  }
}
