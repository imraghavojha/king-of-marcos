import { chaseCar } from '../../core/chase-car.ts';
import { vehicles as springs } from '../../vehicles/api.ts';
import { ANIMS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { GATE } from '../../../../content/missions/11-last-mile/wagons.ts';
import { HOLDS } from '../../../../content/missions/11-last-mile/jumpers.ts';
import { DOOR as HOME, HALVES, OUT, TRUCK, WAGONS, wagon } from '../../../../content/missions/11-last-mile/places.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';
import { cars } from './11-cars.ts';
import { life } from './11-life.ts';
import { bolted, over, rocking, slides, tipped, worn } from './11-truck.ts';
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

  // “Any car. Go!” The big car is already pointing out of the
  // square. Answer with its hazards, only while the party is on foot.
  // Their truck stands round the first corner, and four metres before it nothing said so. A lamp out on the crossing, from which one
  // sees it, for as long as the truck is down there and somebody still up here.
  const theirs = f.s.vehicles.find((v) => v.id === 0);
  if (f.is('chase') && theirs && theirs.position[2] < 655 && f.s.players.some(({ health, position: [x, , z] }) => health > 0 && z > 658 && z < 690 && x > -160 && x < -120))
    f.lamp('crossing', [-131, -26.95, 664], true, 1400);
  // Standing still down there it has its brake lights on, red over the wet street.
  if (f.is('chase') && theirs && Math.hypot(...theirs.velocity) < 1 && f.s.players.some((p) => p.health > 0 && p.vehicle === null)) {
    const rear = bolted(theirs);
    for (const side of [-1, 1]) f.put('crossing/brake' + side, 'ledRed', rear.at(side * 0.8, 0.95, 2.75), { size: 1.2, far: 160 });
    f.light('crossing/brakes', rear.at(0, 1.1, 3.1), 800, 9, 0xff3a24, 160);
  }
  if (f.is('chase')) {
    const car = chaseCar(f.s, f.at('bonnet'));
    if (car && f.s.tick % 24 < 14) {
      const { at, yaw } = bolted(car);
      for (const side of [-1, 1]) f.put('chase/blink' + side, 'tollBlinker', at(side * 0.85, 0.84, 2.65), { yaw });
      f.light('chase/hazards', at(0, 0.88, 2.78), 430, 7, 0xff982b);
    }
  }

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
  // A late join has the load state even if the call at the kerb is over.
  const loaded = f.has('cooler/up') || f.active('bonnet') || !f.is('load');
  if (truck) {
    const fixed = bolted(truck), { yaw, pitch, roll } = fixed, back = fixed.at, slip = slides(f, truck, yaw), load = rocking(f, truck);
    // The steps hang folded up against the bed, clear of the wheels. They are let down only for the ride over the roofs, where men jump on to them.
    const landed = f.age('garage/lands'), down = f.is('garage') ? 1 : landed >= 0 ? 1 - clamp(landed / 0.4) : 0;
    if (truck.kind === 'pickup') for (const side of [-1, 1]) {
      const [x, y, z] = HOLDS.right, up = 1 - down;
      f.put('step' + side, 'runningBoard', back((x - 0.36 * up) * side, y + 0.5 * up, z), { yaw: yaw + (side < 0 ? Math.PI : 0), pitch: pitch * side, roll: roll * side + up * Math.PI / 2 });
    }
    if (hit && age < 0.34) {
      const u = age / 0.34;
      const x = (soldiers.x[roof] - truck.position[0]) * Math.cos(yaw) - (soldiers.z[roof] - truck.position[2]) * Math.sin(yaw);
      for (const side of [-1, 1]) f.put('cabDust' + side, 'dust',
        back(x + side * (0.18 + u * 0.2), 1.84 + 0.14 * u, -0.3 + 0.64 * u), { size: 0.46 * Math.sin(Math.PI * Math.sqrt(u)) });
    }
    if (f.has('crew/drives') || over(f)) worn(f, truck, fixed);
    if (loaded && !out) { const t = tipped(load, 0.55); f.put('cold', 'iceChest', back(slip + load.side * 0.1, 1.21 + load.up, 1.02 + load.back * 0.25), { yaw, pitch: pitch + t.pitch, roll: roll + t.roll, size: 0.8 }); }
    if (truck.health > 0) {
      const knock = f.age('trunk/knock'), beat = knock >= 0 && !out && knock % 1.4 < 0.5 ? Math.abs(Math.sin(knock * 21)) : 0, open = f.age('trunk/opens'), lid = open >= 0 ? clamp(open / 0.4) * (1 - clamp((open - 2.6) / 0.5)) : beat * 0.05;
      // Between the wheel tubs, tight against the tool box. The hinge
      // follows the hamper even when the springs kick it off the floor.
      const basket = 0.68, shift = slip * 0.06, base = 0.7 + beat * 0.012 + hop(0.025, 0.68) + load.up * 0.7, leans = tipped(load, 0.3);
      f.put('hamper', 'wickerHamper', back(shift, base, 1.33), { yaw, pitch: pitch + leans.pitch, roll: roll + leans.roll, size: basket });
      f.put('lid', 'wickerLid', back(shift, base + 0.61 * basket, 1.33 - 0.31 * basket), { yaw, pitch: pitch + leans.pitch - lid * 1.9, roll: roll + leans.roll, size: basket });
      for (let n = 1; n <= 4; n++) if (!f.has(`cask/${n}/gone`) && !(n === casks(f) + 1 && f.recent('crew/lifts', 0.8))) {
        // Two and two, one on top of the other, on the wheel tubs either side of the hamper: the top ones go first. The last of them goes through the back window when the truck comes down.
        if (n === 4 && over(f)) { f.put('cask4', 'oakCask', back(0.3, 1.27, 0.62), { yaw: yaw + 0.4, pitch: pitch - 1.25, roll: roll + 0.2, size: 0.8 }); continue; }
        const top = n < 3, side = n % 2 ? -0.67 : 0.67, gone = f.age('truck/spills');
        if (top && (over(f) || gone >= 0)) {
          // Outward, down, and in pieces.
          const t = gone - n * 0.12;
          if (gone >= 0 && t > 0 && t < 0.75) f.put('cask' + n, 'oakCask', back(side * (1 + 3.4 * t), 1.45 + 1.6 * t - 4.9 * t * t, 1.34 + 5 * t), { yaw: yaw + t * 4, pitch: t * 7, roll: side * t * 9, size: 0.75 });
          else if (gone >= 0 && t >= 0.75 && t < 1.4) f.put('spilt' + n, 'dust', back(side * 3.6, 0.2, 5.4 + 9 * (t - 0.75)), { size: 1.4 });
          continue;
        }
        // The upper one stands on the lower one and leans twice as far.
        const rock = tipped(load, top ? 1 : 0.5, n * 0.3);
        f.put('cask' + n, 'oakCask', back(side + shift + (top ? load.side * 0.27 : 0), (top ? 1.45 : 0.91) + hop(0.045, top ? 0.95 : 0.82) + load.up * (top ? 1.4 : 0.8), 1.34 + (top ? load.back * 0.27 : 0)), { yaw: yaw + n * 0.3, pitch: pitch + rock.pitch, roll: roll + (top ? slip * 0.1 : 0) + rock.roll, size: 0.75 });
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
  if (!loaded) {
    f.put('cold', 'iceChest', 'cooler', { ground: true });
    // Catch the white lid and blue handles in the winter light. The warm
    // work lamp on the truck takes over as soon as the cooler is lifted.
    f.light('coolerLight', f.at('cooler', 0.38, 0.95, -0.4), 510, 4, 0xfff2dc);
  }
  const walks = f.s.people?.find((p) => p.id === 'ybarra');
  if (walks) stepDown(f, walks.position);
  if (out && guest && !walks) {
    let rider = -1, near = 2.2;
    for (let i = 0; i < soldiers.count; i++) {
      if (!(soldiers.flags[i] & 8) || soldiers.anim[i] === dead) continue;
      const d = Math.hypot(soldiers.x[i] - guest.position[0], soldiers.z[i] - guest.position[2]);
      if (d < near && f.age('guest/taken') >= 0 && f.age('guest/taken') < last(f)) [rider, near] = [i, d];
    }
    // Health can reach zero after the guest mark was written. Her seat
    // still belongs to the wreck until she actually steps out, even if
    // another driver is coming up behind it.
    let car: Car | undefined, best = Infinity;
    for (const v of vehicles) {
      if (v.kind === 'horse') continue;
      const dx = guest.position[0] - v.position[0], dz = guest.position[2] - v.position[2];
      if (dx * dx + dz * dz > 9 && (v.health <= 0 || best < 1)) continue;
      const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]), sin = Math.sin(yaw), cos = Math.cos(yaw), bed = v.kind === 'pickup';
      const distance = Math.hypot(dx * cos - dz * sin - (bed ? 0 : 0.42), dx * sin + dz * cos - (bed ? 1.1 : 0.62),
        guest.position[1] - v.position[1] - (bed ? 0.95 : 0.32));
      if (distance < best && (v.health > 0 || distance < 1)) [car, best] = [v, distance];
    }
    if (car && rider < 0 && atWheel(f)) {
      wheel(f, car);
      const driver = f.notes.find(n => n.key === 'ybarra')!;
      driver.position = lifted(f, 'wheel', car, driver.position);
    }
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
  // The cooler and the truck are across the square from one another.
  // Light the front corner facing the cooler. A player coming from
  // the square needs the hood before the driver’s door.
  if (truck && f.is('load') && f.active('bonnet')) f.lamp('hood', on(truck, 0.84, 1.1, -2.4), true, 480);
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
let her: { how: string; car?: number; around?: boolean; since: number; t: number; at: Vec3; world: Vec3; from?: Vec3 } | undefined;
const recentSeat = (t: number) => her && t >= her.t && t - her.t < 0.3 ? her : undefined;
/** When she leaves a vehicle the seat no longer carries her. Cross the
 * side first, then put her weight on the ground at the door. */
function stepDown(f: Frame, feet: Vec3) {
  const body = f.notes.find((n) => n.key === 'person:ybarra');
  const to = body?.position ?? feet, old = recentSeat(f.t);
  if (old?.how !== 'feet') {
    const from = old?.world;
    const near = from && Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]) < 4;
    her = { how: 'feet', car: old?.how === 'car' || old?.how === 'wheel' ? old.car : undefined, since: f.t, t: f.t, at: to, world: to, from: near ? from : undefined };
  }
  const move = her!, u = clamp((f.t - move.since) / 0.75);
  let at = to;
  if (body && move.from && u < 1) {
    const from = move.from, down = clamp(2 * u - 1);
    at = mix(from, to, u * u * (3 - 2 * u));
    at[1] = from[1] + (to[1] - from[1]) * down * down * (3 - 2 * down) + 0.43 * Math.sin(Math.PI * u) ** 2;
    body.dismount = move.car;
    body.position = at;
    body.ground = false;
    // Turn both legs out over the side. Starting the gait at the crest
    // left her walking in the air a metre above the ground.
    body.pose = u < 0.65 || at[1] - to[1] > 0.5 ? 'sit' : 'walk';
    if (Math.hypot(to[0] - from[0], to[2] - from[2]) > 0.2) body.yaw = face(from, to);
  }
  move.t = f.t;
  move.world = move.at = at;
}
const LIFTS = 0.5;
/** From her feet onto the car, from the car over to a saddle and back: hands do that, in half a second. She was in one place and then in the other. */
function lifted(f: Frame, how: string, car: Car | undefined, to: Vec3): Vec3 {
  if (!car) return to;
  const yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]), s = Math.sin(yaw), c = Math.cos(yaw), [x, y, z] = car.position;
  const inside = (p: Vec3): Vec3 => { const dx = p[0] - x, dz = p[2] - z; return [dx * c - dz * s, p[1] - y, dx * s + dz * c]; }, outside = ([u, h, v]: Vec3): Vec3 => [x + u * c + v * s, y + h, z - u * s + v * c];
  const goal = inside(to), old = recentSeat(f.t);
  if (old?.how !== how || old.car !== car.id) {
    const same = old?.how !== 'feet' && old?.car === car.id;
    const from = old && (same ? old.at : inside(old.world));
    const around = same && car.kind === 'pickup' && (old.how === 'wheel' || how === 'wheel');
    her = { how, car: car.id, around, since: f.t, t: f.t, at: goal, world: to, from: from && Math.hypot(from[0] - goal[0], from[1] - goal[1], from[2] - goal[2]) < 6 ? from : undefined };
  }
  const { around, since, from } = her!, u = clamp((f.t - since) / (around ? 1.16 : LIFTS));
  let at = goal;
  if (from && u < 1) {
    if (around) {
      // Over the rail and along the running board, not through the rear window.
      const rail: Vec3 = [-1.21, 1.24, 1.06], door: Vec3 = [-1.25, 0.52, -0.12];
      const path = how === 'wheel' ? [from, rail, door, goal] : [from, door, rail, goal];
      const i = Math.floor(3 * u), v = 3 * u - i;
      at = mix(path[i], path[i + 1], v * v * (3 - 2 * v));
    } else {
      at = mix(from, goal, u * u * (3 - 2 * u));
      at[1] += 0.9 * u * (1 - u);
    }
  }
  her!.t = f.t;
  her!.at = at;
  her!.world = outside(at);
  return her!.world;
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
