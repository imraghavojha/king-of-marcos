import { vehicles as springs } from '../../vehicles/api.ts';
import { ANIMS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { GATE } from '../../../../content/missions/11-last-mile/wagons.ts';
import { DOOR as HOME, HALVES, OUT, TRUCK, WAGONS, wagon } from '../../../../content/missions/11-last-mile/places.ts';
import { clamp, mix, type Frame, type Score } from '../score.ts';
import { cars } from './11-cars.ts';
import { life } from './11-life.ts';
import { bolted, over, slides, worn } from './11-truck.ts';
import { atWheel, camp, pulled, wheel } from './11-wagons.ts';

type Car = Frame['s']['vehicles'][number];
/** Right, up and back from the middle of a car. */
const on = (car: Car, x: number, y: number, z: number) => bolted(car).at(x, y, z);
const dead = ANIMS.indexOf('death');
/** In front of her door, `out` metres towards the street and `side` to the right of whoever comes out. */
const step = (out: number, side = 0, up = 0): Vec3 => [HOME.at[0] + HOME.out[0] * out - HOME.out[1] * side, HOME.at[1] - 1.05 + up, HOME.at[2] + HOME.out[1] * out + HOME.out[0] * side];

export const lastMile: Score = (f) => {
  const { vehicles, soldiers } = f.s, truck = vehicles[0], eye = f.s.players[0]?.position ?? f.at('cooler');
  const close = (p: Vec3 | readonly number[], r: number) => f.s.players.some((q) => Math.hypot(q.position[0] - p[0], q.position[2] - p[2]) < r) || Math.hypot(eye[0] - p[0], eye[2] - p[2]) < r;
  life(f);
  camp(f);
  cars(f);

  // A pennon on every lance, so that you see them two bends ahead.
  for (let i = 0; i < soldiers.count; i++) {
    if (!(soldiers.flags[i] & 8) || soldiers.anim[i] === dead) continue;
    const yaw = soldiers.yaw[i];
    f.put('pennon' + soldiers.id[i], 'flag', f.at([soldiers.x[i], soldiers.y[i], soldiers.z[i]], 0.48, 1.11, 0.08, yaw), { yaw: yaw - 1.37, pitch: 0.075 * Math.sin(f.t * 5 + i), roll: 0.18, size: 0.6 });
  }

  // Whoever jumps on is felt before he is seen: the back goes down hard, comes up, and stays a little lower. Each step towards the cab a little more.
  const age = f.age('bed/lands');
  let roof = -1;
  if (truck?.held !== undefined && f.is('garage') && age >= 0 && age < 0.5) {
    for (let i = 0; i < soldiers.count; i++) {
      if (soldiers.anim[i] !== ANIMS.indexOf('climb') || soldiers.phase[i] < 0.68 || soldiers.y[i] - truck.position[1] < 1.25) continue;
      if (Math.hypot(soldiers.x[i] - truck.position[0], soldiers.z[i] - truck.position[2]) < 1.2) roof = i;
    }
  }
  const hit = roof >= 0, hop = (delay: number, up: number) => {
    const t = age - delay;
    return hit && t > 0 ? Math.max(0, t * (up - 4.905 * t)) : 0;
  };
  if (truck?.held !== undefined) springs.car(truck.id)?.landOnCab(hit ? age : -1);
  for (const car of vehicles) {
    let men = 0;
    for (let i = 0; i < soldiers.count; i++) if (soldiers.anim[i] !== dead && !(soldiers.flags[i] & 8) && Math.hypot(soldiers.x[i] - car.position[0], soldiers.z[i] - car.position[2]) < 2.9 && soldiers.y[i] > car.position[1] + 0.3) men++;
    const pulse = (cue: string, metres: number) => (men && f.recent(cue, 0.26) ? metres : 0);
    springs.load(car.id, Math.min(0.06, men * 0.025) + (hit ? 0 : pulse('bed/lands', 0.3)) + pulse('bed/steps', 0.12));
  }

  // The bed of the truck: what was on it from the beginning, and what you put there.
  const guest = f.s.props?.find((p) => p.id === 'her'), out = !!guest?.active;
  if (truck) {
    const fixed = bolted(truck), { yaw, pitch, roll } = fixed, back = fixed.at, slip = slides(f, truck, yaw);
    if (hit && age < 0.34) {
      const u = age / 0.34;
      const x = (soldiers.x[roof] - truck.position[0]) * Math.cos(yaw) - (soldiers.z[roof] - truck.position[2]) * Math.sin(yaw);
      for (const side of [-1, 1]) f.put('cabDust' + side, 'dust',
        back(x + side * (0.18 + u * 0.2), 1.84 + 0.14 * u, -0.3 + 0.64 * u), { size: 0.46 * Math.sin(Math.PI * Math.sqrt(u)) });
    }
    if (f.has('crew/drives') || over(f)) worn(f, truck, fixed);
    if (truck.health > 0) {
      const knock = f.age('trunk/knock'), beat = knock >= 0 && !out && knock % 1.4 < 0.5 ? Math.abs(Math.sin(knock * 21)) : 0, open = f.age('trunk/opens'), lid = open >= 0 ? clamp(open / 0.4) * (1 - clamp((open - 2.6) / 0.5)) : beat * 0.05;
      f.put('hamper', 'wickerHamper', back(slip * 0.3, 0.74 + beat * 0.012 + hop(0.025, 0.68), 1.1), { yaw, pitch, roll });
      f.put('lid', 'wickerLid', back(slip * 0.3, 1.35 + beat * 0.02 + hop(0.025, 0.68), 0.79), { yaw, pitch: pitch - lid * 1.9, roll });
      for (let n = 1; n <= 4; n++) if (!f.has(`cask/${n}/gone`) && !(n === casks(f) + 1 && f.recent('crew/lifts', 0.8))) {
        // Two and two, one on top of the other, behind the hamper: the top ones go first. The last of them goes through the back window when the truck comes down.
        if (n === 4 && over(f)) { f.put('cask4', 'oakCask', back(0.3, 1.27, 0.62), { yaw: yaw + 0.4, pitch: pitch - 1.25, roll: roll + 0.2, size: 0.8 }); continue; }
        const top = n < 3, side = n % 2 ? -0.63 : 0.63, gone = f.age('truck/spills');
        if (top && (over(f) || gone >= 0)) {
          // Outward, down, and in pieces.
          const t = gone - n * 0.12;
          if (gone >= 0 && t > 0 && t < 0.75) f.put('cask' + n, 'oakCask', back(side * (1 + 3.4 * t), 1.32 + 1.6 * t - 4.9 * t * t, 1.62 + 5 * t), { yaw: yaw + t * 4, pitch: t * 7, roll: side * t * 9, size: 0.8 });
          else if (gone >= 0 && t >= 0.75 && t < 1.4) f.put('spilt' + n, 'dust', back(side * 3.6, 0.2, 5.4 + 9 * (t - 0.75)), { size: 1.4 });
          continue;
        }
        f.put('cask' + n, 'oakCask', back(side + slip * (top ? 0.2 : 0.1), (top ? 1.32 : 0.74) + hop(0.045, top ? 0.95 : 0.82), 1.62), { yaw: yaw + n * 0.3, pitch, roll: roll + (top ? slip * 0.25 : 0), size: 0.8 });
      }
    }
    // Over his head, and then where you are, or were.
    const lift = f.age('crew/lifts'), n = casks(f);
    if (lift >= 0 && lift < 0.8 && n < 4) f.put('thrown', 'oakCask', back(0.1, 1.9 + 1.1 * Math.sin(clamp(lift / 0.45) * 1.57), 1.6), { yaw: yaw + lift * 3, size: 0.8 });
    const gone = Math.min(...[f.age('crew/hits'), f.age('crew/misses')].filter((a) => a >= 0).concat(99));
    if (gone < 1.2) {
      const from = back(0.1, 2.6, 2.4), to = back(0, 0.2, 9 + gone * 9), u = clamp(gone / 0.45), p = mix(from, to, u);
      f.put('thrown', 'oakCask', [p[0], p[1] + Math.sin(u * 3.14) * 1.1, p[2]], { yaw, pitch: gone * 9, roll: 1.57, size: 0.8 });
      if (u === 1) f.put('burst', 'dust', to, { size: 1.6 * clamp((1.2 - gone) * 2) });
    }
  }

  // Mrs. Ybarra and the cooler. She does not let go of it.
  if (!f.has('cooler/up')) f.put('cold', 'iceChest', 'cooler', { ground: true });
  else if (!out && truck) f.put('cold', 'iceChest', bolted(truck).at(0.5 + slides(f, truck, bolted(truck).yaw), 0.74, 0.75), { yaw: bolted(truck).yaw + 1.57 });
  const walks = f.s.people?.find((p) => p.id === 'ybarra');
  if (walks) her = { how: 'feet', since: f.t, t: f.t, at: [...walks.position], from: undefined };
  if (out && guest && !walks) {
    let rider = -1, near = 2.2;
    for (let i = 0; i < soldiers.count; i++) {
      if (!(soldiers.flags[i] & 8) || soldiers.anim[i] === dead) continue;
      const d = Math.hypot(soldiers.x[i] - guest.position[0], soldiers.z[i] - guest.position[2]);
      if (d < near && f.age('guest/taken') >= 0 && f.age('guest/taken') < last(f)) [rider, near] = [i, d];
    }
    const car = vehicles.filter((v) => v.health > 0).sort((a, b) => Math.hypot(a.position[0] - guest.position[0], a.position[2] - guest.position[2]) - Math.hypot(b.position[0] - guest.position[0], b.position[2] - guest.position[2]))[0];
    if (car && rider < 0 && atWheel(f)) wheel(f, car);
    else if (rider >= 0) {
      // Across his saddle, and not quietly.
      const yaw = soldiers.yaw[rider], at: Vec3 = [soldiers.x[rider], soldiers.y[rider], soldiers.z[rider]];
      f.actor('ybarra', 'shawl', lifted(f, 'saddle', car, f.at(at, 0.05, 0.95, -0.55, yaw)), 'sit', yaw + 1.3, { roll: 0.14 * Math.sin(f.t * 9) });
      f.put('cold', 'iceChest', f.at(at, -0.32, 1.35, -0.62, yaw), { yaw, size: 0.8 });
    } else if (car) {
      const yaw = bolted(car).yaw, open = car.kind === 'pickup', up = 0.55 * (1 - clamp((f.age('trunk/opens') - 0.3) / 1.6)), seat = open ? on(car, 0, 0.95 - (f.recent('trunk/opens', 2) ? up : 0), 1.1) : on(car, 0.42, 0.32, 0.62);
      f.actor('ybarra', 'shawl', lifted(f, 'car', car, seat), 'sit', open ? yaw + Math.PI : yaw);
      if (open) f.put('cold', 'iceChest', on(car, 0, 1.5, 1.48), { yaw, size: 0.8 });
    }
  } else if (out && guest) f.put('cold', 'iceChest', f.at(guest.position, 0.35, 0, 0.1), { ground: true, size: 0.8 });

  // Wagons. The planks you break are the engine's, what makes a wagon of them is ours.
  const out11 = Math.atan2(OUT[0], OUT[1]);
  WAGONS.forEach((s, k) => {
    const at = wagon(s, -1.05 + 1.05);
    // Two oxen have it: 11-wagons.ts.
    if (k === GATE && pulled(f)) return;
    if (!f.has(`wagon/${k}/gone`)) f.put('wain' + k, k % 2 ? 'housewain' : 'haywain', at, { yaw: out11, ground: true, far: 260 });
    else shards(f, k, at, OUT);
  });
  HALVES.forEach(([x, y, z, yaw], n) => {
    const k = n + WAGONS.length;
    if (!close([x, y, z], 170)) return;
    if (!f.has(`wagon/${k}/gone`)) f.put('wain' + k, n % 2 ? 'housewain' : 'haywain', [x, y, z], { yaw, ground: true, far: 170 });
    else shards(f, k, [x, y, z], [Math.sin(yaw), Math.cos(yaw)]);
  });

  // Before the engine runs somebody has to look under the hood.
  if (truck && f.has('cooler/up') && !f.has('engine/starts')) f.lamp('hood', on(truck, 0, 1.2, -2.2), true, 30);
  if (f.recent('engine/starts', 5) && truck) for (let i = 0; i < 3; i++) {
    const u = (f.t * 0.8 + i / 3) % 1;
    f.put('cough' + i, 'steam', on(truck, -0.5, 0.3 + 0.8 * u, 2.5 + u), { size: 0.3 + 0.6 * u });
  }

  // A light over a door, switched on in daylight, and everybody who has been waiting.
  if (close(step(0), 330)) {
    const home = f.has('car/home'), street = Math.atan2(-HOME.out[0], -HOME.out[1]);
    f.put('porchLamp', 'lamp', step(0.35, 0.75, 1.95), { far: 330 });
    f.light('porch', step(0.7, 0.4, 2.1), 1500, 16, 0xffc37a, 330);
    for (let i = 0; i < 7; i++) f.actor('street' + i, ['neighbour', 'child', 'owner', 'student', 'elder', 'nurse', 'rancher'][i], step(5.5 + (i % 3) * 1.1 + Math.sin(i * 9) * 0.4, (i - 3) * 1.35), home || f.t % 7 < 3 + i * 0.4 ? 'wave' : 'wait', street, { ground: true, far: 140 });
  }
};
/** Where she was drawn last, and how she got there: beside a car that drives everything is as many metres from that car as it was. */
let her: { how: string; since: number; t: number; at: Vec3; from: Vec3 | undefined } | undefined;
const LIFTS = 0.5;
/** From her feet onto the car, from the car over to a saddle and back: hands do that, in half a second. She was in one place and then in the other. */
function lifted(f: Frame, how: string, car: Car | undefined, to: Vec3): Vec3 {
  if (!car) return to;
  const yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]), s = Math.sin(yaw), c = Math.cos(yaw), [x, y, z] = car.position;
  const inside = (p: Vec3): Vec3 => { const dx = p[0] - x, dz = p[2] - z; return [dx * c - dz * s, p[1] - y, dx * s + dz * c]; }, outside = ([u, h, v]: Vec3): Vec3 => [x + u * c + v * s, y + h, z - u * s + v * c];
  const goal = inside(to), old = her && Math.abs(f.t - her.t) < 0.3 ? her : undefined;
  if (old?.how !== how) {
    const from = old && (old.how === 'feet' ? inside(old.at) : old.at);
    her = { how, since: f.t, t: f.t, at: goal, from: from && Math.hypot(from[0] - goal[0], from[1] - goal[1], from[2] - goal[2]) < 6 ? from : undefined };
  }
  const u = clamp((f.t - her!.since) / LIFTS), k = u * u * (3 - 2 * u), at = her!.from && u < 1 ? mix(her!.from, goal, k) : goal;
  if (her!.from && u < 1) at[1] += 0.9 * u * (1 - u);
  her!.t = f.t;
  her!.at = at;
  return outside(at);
}
const casks = (f: Frame) => [1, 2, 3, 4].filter((n) => f.has(`cask/${n}/gone`)).length;
/** Since she was last safely with you. */
const last = (f: Frame) => Math.min(...['trunk/opens', 'guest/back', 'guest/falls'].map((c) => f.age(c)).filter((a) => a >= 0).concat(1e9));
/** Two seconds of planks. */
function shards(f: Frame, k: number, at: Vec3, way: readonly number[]) {
  const t = f.age(`wagon/${k}/gone`);
  if (t > 2.6) return;
  for (let i = 0; i < 9; i++) {
    const s = Math.sin(i * 12.9 + k), c = Math.cos(i * 7.7 + k), fly = 9 + 5 * c;
    f.put(`shard${k}/${i}`, i % 3 ? 'plank' : 'leaf', [at[0] + way[0] * t * fly - way[1] * s * (1.5 + 3 * t), at[1] + 1 + (3 + 2 * c) * t - 4.9 * t * t < at[1] ? at[1] + 0.05 : at[1] + 1 + (3 + 2 * c) * t - 4.9 * t * t, at[2] + way[1] * t * fly + way[0] * s * (1.5 + 3 * t)], { yaw: i + t * 5 * s, pitch: t * 7 * c, size: 0.8 });
  }
  if (t < 1) f.put('shardDust' + k, 'dust', f.at(at, way[0] * t * 5, 0.8, way[1] * t * 5), { size: 3 * (1 - t) });
}
export { TRUCK };
