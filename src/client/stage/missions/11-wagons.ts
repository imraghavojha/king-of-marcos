import type { Vec3 } from '../../../shared/types.ts';
import { AWAY, BEAM, BOLT, FIRE, GATE, LINES, PIN, ROUND, seatOn, SLIP, spot, STAKES, TENTS, TENT_YAW, YOKE } from '../../../../content/missions/11-last-mile/wagons.ts';
import { WAGONS, wagon } from '../../../../content/missions/11-last-mile/places.ts';
import { nearest, track } from '../../../../content/missions/11-last-mile/wheel.ts';
import { clamp, mix, type Frame } from '../score.ts';
import { bolted } from './11-truck.ts';

// Behind the wagons (content/missions/11-last-mile/wagons.ts). Soldiers are the simulation's. Here is what they sit on, what the wall
// hangs on, and two oxen. Every state comes from the age of a cue, so whoever joins late sees the wall as open as it is.
type Car = Frame['s']['vehicles'][number];
const face = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);
const near = (f: Frame, at: Vec3, far: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < far);
/** She drives. */
export const atWheel = (f: Frame) => f.has('hers/wheel') && !f.has('hers/yours');
/** The wagon that was the gate has not gone up in planks, it has been pulled away. */
export const pulled = (f: Frame) => f.has('oxen/bolt');

export function camp(f: Frame) {
  if (near(f, BEAM, 170)) {
    wire(f);
    earthworks(f);
    fire(f);
    beam(f);
    shows(f);
  }
  oxen(f);
  mare(f);
}
/** From the truck one sees a wall of wagons and no way past it. Somebody whose garden this was stands there and shows it. */
function shows(f: Frame) {
  if (!f.is('wagons') || f.has('wagons/loose') || f.has('oxen/bolt') || f.s.players.every((p) => Math.hypot(p.position[0] - SLIP[0], p.position[2] - SLIP[2]) > 60)) return;
  // Beside the truck, where whoever gets out has him before his eyes. He points along the gardens, to where they end at the stakes.
  const at = spot(20.6, -19), loud = f.has('camp/alarm');
  f.actor('gardener', 'neighbour', at, loud ? 'hide' : 'point', face(at, spot(17.2, -1)), { ground: true, far: 90 });
}
/** Iron from one place to another, and it hangs. */
function hang(f: Frame, key: string, a: Vec3, b: Vec3, sag: number) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))), at = (u: number): Vec3 => { const p = mix(a, b, u); return [p[0], p[1] - sag * 4 * u * (1 - u), p[2]]; };
  for (let i = 0; i < n; i++) {
    const p = at(i / n), q = at((i + 1) / n), d = Math.hypot(q[0] - p[0], q[2] - p[2]);
    f.put(key + i, 'ironChain', p, { yaw: face(p, q), pitch: Math.atan2(q[1] - p[1], d), size: Math.hypot(d, q[1] - p[1]), far: 130 });
  }
}
// ---- Two chains from wheel to wheel, one low and one high, and where they meet at the gate there is a pin.
function wire(f: Frame) {
  const open = f.age('wagons/loose'), gone = pulled(f) || f.has(`wagon/${GATE}/gone`);
  for (let k = 0; k < WAGONS.length - 1; k++) {
    const gate = k === GATE || k === GATE - 1;
    if (gate && gone) continue;
    const fall = gate && open >= 0 ? clamp(open / 0.35) : 0;
    for (const [n, high] of [0.62, 1.32].entries()) for (const side of [-1.12, 1.12]) {
      const a = spot(WAGONS[k] + 1.5, side, high), b = spot(WAGONS[k + 1] - 1.5, side, high + 0.05);
      // Loose, it lies on the street below the wagon it was on.
      if (k === GATE) a[1] -= (high - 0.06) * fall; else b[1] -= (high - 0.06) * fall;
      hang(f, `chain/${k}/${n}${side}`, a, b, 0.16 * (1 - fall));
    }
  }
  if (open < 0 && !gone) f.put('pin', 'wainPin', PIN, { yaw: AWAY + Math.PI, far: 60 });
  else if (open >= 0) f.put('pin', 'wainPin', spot(3, 2.6, 0.08), { ground: true, roll: 1.5, yaw: 1, far: 60 });
}
function earthworks(f: Frame) {
  STAKES.forEach(([a, b], k) => {
    const d = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(d / 1.9)), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    // They look down the street, wherever the row begins.
    const out = Math.cos(yaw - AWAY) > 0 ? yaw + Math.PI : yaw;
    for (let i = 0; i < n; i++) f.put(`stakes${k}/${i}`, 'stakes', mix(a, b, (i + 0.5) / n), { yaw: out, ground: true, far: 170 });
  });
  TENTS.forEach((at, k) => f.put('tent' + k, k ? 'tollTentB' : 'tollTentA', at, { yaw: TENT_YAW, ground: true, far: 170 }));
}
function fire(f: Frame) {
  f.put('campFire', 'blaze', FIRE, { size: 0.75, ground: true, far: 130 });
  for (let i = 0; i < 3; i++) f.put('campLog' + i, 'propTimber', f.at(FIRE, 0.25 * Math.cos(i * 2.1), 0.06, 0.25 * Math.sin(i * 2.1)), { yaw: i * 2.1, size: 0.42, ground: true, far: 90 });
  f.put('campKettle', 'tollKettlePot', f.at(FIRE, 0.55, 0, 0.35), { ground: true, size: 1.5, far: 60 });
  f.put('campSack', 'bag', f.at(FIRE, -2.6, 0, 0.8), { ground: true, yaw: 1.2, far: 60 });
}
// ---- You have met. By the river they had shields to score with, and they have brought them.
function beam(f: Frame) {
  const row = AWAY, look = face(BEAM, spot(0, 17.5)), score = f.age('camp/jury/3'), shown = score >= 0 && score < 5, left = f.has('camp/jury/off');
  for (const s of [-1, 1]) f.put('campBeam' + s, 'propTimber', spot(-8.6, 17.5 + s * 0.95, 0.2), { yaw: row, size: 0.8, ground: true, far: 130 });
  for (let k = 0; k < 3; k++) {
    const p = seatOn(k), up = shown ? clamp((score - 0.12 * k) / 0.25) * (1 - clamp((score - 4.5) / 0.4)) : 0;
    if (left || !up) f.put('campScore' + k, 'shield', f.at(p, 0.35 * Math.sin(k * 5), 0.05, 0.55, look), { yaw: k, ground: true, far: 110 });
    else f.put('campScore' + k, 'shield', f.at(p, 0, 0.52 + 1.5 * up, -0.42 + 0.3 * up, look), { yaw: look, pitch: 1.57 - 0.12 * up, size: 1.05, far: 130 });
  }
}
// ---- They stand, they chew, they have seen everything. And then somebody slaps one.
const LENGTHS = BOLT.slice(1).map((p, i) => Math.hypot(p[0] - BOLT[i][0], p[2] - BOLT[i][2])), ALL = LENGTHS.reduce((a, b) => a + b, 0);
function along(d: number): { at: Vec3; yaw: number } {
  let i = 0;
  while (i < LENGTHS.length - 1 && d > LENGTHS[i]) d -= LENGTHS[i++];
  const n = Math.min(BOLT.length - 2, i + 1), u = clamp(d / LENGTHS[i]), a = face(BOLT[i], BOLT[i + 1]), b = face(BOLT[n], BOLT[n + 1]), k = clamp((u - 0.6) / 0.4) * 0.5;
  return { at: mix(BOLT[i], BOLT[i + 1], u), yaw: a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k };
}
/** The first two seconds they pull a wagon, and after that only a broken pole. */
const run = (t: number) => Math.min(ALL, t < 0 ? 0 : t < 2.4 ? 1.15 * t * t : 6.6 + (t - 2.4) * 5.6);
function oxen(f: Frame) {
  const t = f.age('oxen/bolt'), gone = run(t), { at, yaw } = along(gone), going = t >= 0 && gone < ALL, done = t >= 0 && !going;
  if (!near(f, at, 160)) return;
  const fright = !going && (f.has('camp/alarm') || f.has('wagons/loose')) && !done ? 1 : 0, phase = gone * (Math.PI * 2 / 3.1);
  for (const s of [-1, 1]) {
    const own = phase + (s > 0 ? 1.1 : 0), bob = going ? 0.06 * Math.abs(Math.sin(own)) : 0, sway = fright ? 0.05 * Math.sin(f.t * 3.1 + s) : 0;
    const p = f.at(at, s * 0.52, bob, sway, yaw), coat = `ox${s}`;
    f.put(coat, 'ox', p, { yaw, pitch: going ? 0.04 * Math.sin(own) : 0, ground: !going, far: 160 });
    // Down to the grass, up again, and all the while the jaw goes round.
    const eats = done || (!going && !fright && (f.t * 0.11 + s * 0.23 + 10) % 1 < 0.45), chew = going ? 0 : 0.03 * Math.sin(f.t * 4.4 + s);
    f.put(coat + 'head', 'oxHead', f.at(p, chew, 1.42, -0.92, yaw), { yaw: yaw + (going ? 0 : 0.18 * Math.sin(f.t * 0.6 + s * 2)), pitch: going ? 0.12 + 0.1 * Math.sin(own) : eats ? -0.75 : fright ? 0.22 : -0.1, ground: false, far: 160 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const swing = going ? 0.55 * Math.sin(own + (x < 0 ? 0.6 : 0) + (z > 0 ? 2.6 : 0)) : 0;
      f.put(`${coat}leg${x}${z}`, 'oxLeg', f.at(p, x * 0.24, 0.92, z * 0.66 + 0.02, yaw), { yaw, pitch: swing, far: 160 });
    }
  }
  f.put('yoke', 'yoke', f.at(at, 0, 1.66, -0.62, yaw), { yaw, far: 160 });
  // The wagon they brought. It comes away sideways, it takes the kerb with it, and that is the end of it.
  const gate = wagon(WAGONS[GATE]), end = spot(-6.2, 8.4, 0.1), u = t < 0 ? 0 : clamp((t - 0.45) / 1.9), broke = t >= 2.35;
  if (t < 0) {
    if (!f.has(`wagon/${GATE}/gone`)) hang(f, 'trace', f.at(YOKE, 0, 0.35, 1.5, yaw), spot(-1.4, 1, 0.4), 0.3);
    return;
  }
  if (!broke) {
    const p = mix(gate, end, u * u * (3 - 2 * u)), turn = Math.atan2(-Math.sin(AWAY), -Math.cos(AWAY)) + 1.25 * u;
    f.put('gate', 'wainSacks', [p[0], p[1] + 0.12 * Math.abs(Math.sin(u * 14)), p[2]], { yaw: turn, roll: 0.16 * Math.sin(u * 9) * u, far: 260 });
    hang(f, 'trace', f.at(at, 0, 0.9, 1.4, yaw), [p[0], p[1] + 0.7, p[2]], 0.05);
    if (u > 0) for (let i = 0; i < 3; i++) f.put('gateDust' + i, 'dust', f.at(p, Math.sin(i * 9) * 1.4, 0.3, Math.cos(i * 5) * 1.2), { size: 1.1 * u });
  } else {
    f.put('gate', 'wainBroken', end, { yaw: 1.1, ground: true, far: 200 });
    for (let i = 0; i < 7 && t < 4.2; i++) {
      const s = Math.sin(i * 12.9), c = Math.cos(i * 7.7), q = t - 2.35, y = 1 + (3 + 2 * c) * q - 4.9 * q * q;
      f.put('gateShard' + i, 'plank', [end[0] + s * 2.6 * q, end[1] + Math.max(0.05, y), end[2] + c * 2.6 * q], { yaw: i + q * s * 5, pitch: y > 0.05 ? q * c * 7 : 0, size: 0.6 });
    }
    if (t < 3.6) f.put('gateDust', 'dust', f.at(end, 0, 0.6), { size: 3 * (1 - (t - 2.35) / 1.3) });
  }
}
// ---- The mare from the river road. She stands on a rope among their horses, until something comes by that is worth a race.
function mare(f: Frame) {
  const at = f.s.props?.find((p) => p.id === 'camp/mare')?.position ?? LINES;
  if (f.has('life/mare/spoiled') || !near(f, at, 150)) return;
  const goes = f.has('camp/mare/runs') && !f.has('camp/mare/stands'), t = track(ROUND), i = Math.min(t.x.length - 2, nearest(t, at[0], at[2]));
  const yaw = f.has('camp/mare/runs') ? Math.atan2(t.x[i] - t.x[i + 1], t.z[i] - t.z[i + 1]) : AWAY + 0.35 * Math.sin(f.t * 0.2);
  // Where she is along the way is how far her legs have got.
  const dx = t.x[i + 1] - t.x[i], dz = t.z[i + 1] - t.z[i], d = Math.hypot(dx, dz) || 1, gone = i * d + ((at[0] - t.x[i]) * dx + (at[2] - t.z[i]) * dz) / d;
  const phase = gone * (Math.PI * 2 / 5.2), p: Vec3 = [at[0], at[1] + (goes ? 0.07 * Math.cos(phase) : 0), at[2]];
  f.put('camp/mare', 'mare', p, { yaw, pitch: goes ? 0.07 * Math.sin(phase) : -0.02, far: 150 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    const k = phase + (s < 0 ? 0.7 : 0) + (z > 0 ? Math.PI * 0.8 : 0), lift = Math.sin(k) * (goes ? 0.62 : 0.05), knee = lift + (goes ? (z > 0 ? -0.8 : 0.9) * Math.max(0, Math.cos(k)) : 0);
    const hip = f.at(p, s * 0.196, 1.183, z * 0.539, yaw), joint = f.at(hip, 0, -0.595 * Math.cos(lift), -0.595 * Math.sin(lift) + (z > 0 ? 0.143 : 0), yaw);
    f.put(`camp/mareLeg${s}:${z}`, z > 0 ? 'hind' : 'fore', hip, { yaw, pitch: lift, far: 150 });
    f.put(`camp/mareHoof${s}:${z}`, 'hoof', joint, { yaw, pitch: knee, far: 150 });
  }
  if (!goes) f.put('camp/peg', 'pole', f.at(LINES, 0.6, 0, -1.6), { size: 0.3, ground: true, far: 80 });
}
/** She has both hands on it. Beside her sits the cooler, as long as nobody has to. */
export function wheel(f: Frame, car: Car) {
  const fixed = bolted(car), yaw = fixed.yaw, on = fixed.at, speed = Math.hypot(car.velocity[0], car.velocity[2]);
  const bed = car.kind === 'pickup', side = bed ? -0.42 : -0.4, low = bed ? 0.62 : 0.55;
  f.actor('ybarra', 'shawl', on(side, low + 0.012 * Math.sin(f.t * 13) * clamp(speed / 8), -0.12), 'sit', yaw + 0.05 * Math.sin(f.t * 1.7));
  if (f.s.players.length < 3) f.put('cold', 'iceChest', on(-side, low + 0.05, -0.1), { yaw, size: 0.8 });
  else f.put('cold', 'iceChest', on(0, bed ? 0.76 : 1.5, bed ? 0.6 : 1.4), { yaw, size: 0.8 });
  // Soft, she said.
  if (f.recent('hers/brakes', 1.9) && f.age('hers/brakes') > 0.6) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const u = (f.t * 2.2 + i / 2) % 1;
    f.put(`skid${s}${i}`, 'dust', on(s * 0.8, 0.15 + 0.4 * u, 1.7 + 1.6 * u), { size: 0.9 * (1 - u) + 0.1, far: 120 });
  }
}
