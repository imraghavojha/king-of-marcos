// Two people on the bed of a pickup that drives a way of its own: straight on, round a bend, over a kerb, into a wall. No browser and no game: the truck is a
// table of speeds, thirty steps a second as in the simulation, and the picture lies between two of them.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/bed.ts [wall|street|knock|bend|kerb|brake] [--rate 60] [--looks 0]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import { gait } from '../../../src/shared/gait.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { Body } from '../../../src/client/characters/players/index.ts';
import { Animator, SEATED } from '../../../src/client/characters/players/animator.ts';
import { SPECS } from '../../../src/client/vehicles/specs.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';

const from = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url));
const read = (n: string) => readFileSync(from + n), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString());
let rig: Rig | null = null;
const bones = () => { if (rig) return rig; const info = json('motion.json'); return (rig = new Rig({ moves: { info: json('moves.json'), bin: ints('moves.bin') }, frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')))); };
/** What a truck does: metres a second ahead, radians a second to the left, metres its wheels stand higher, at every second. */
export interface Way { speed(t: number): number; turns?(t: number): number; high?(t: number): number; long: number; /** Or a drive of the simulation, step by step: where the truck was and how it lay. */ steps?: { at: number[]; q: number[] }[] }
const at = 2, /** Seconds in the air after the ramp. */ AIR = (2.25 + Math.sqrt(2.25 ** 2 + 2 * 9.81 * 0.9)) / 9.81;
export const WAYS: Record<string, Way> = {
  /** Ninety, and a wall. */ wall: { speed: (t) => (t < at ? 25 : 0), long: 5 }, /** Forty in the town, and a wall. */ knock: { speed: (t) => (t < at ? 10 : 0), long: 5 },
  /** Ninety, and the front gives way for two steps. */ street: { speed: (t) => (t < at ? 25 : t < at + 1 / 30 ? 12 : t < at + 2 / 30 ? 4 : 0), long: 5 },
  /** Round a corner of the town at forty. */ bend: { speed: () => 11, turns: (t) => (t > at && t < at + 2 ? 0.55 * Math.min(1, (t - at) * 4, (at + 2 - t) * 4) : 0), long: 6 },
  /** Over a kerb at forty. */ kerb: { speed: () => 11, high: (t) => 0.14 * Math.min(1, Math.max(0, (t - at) * 10)), long: 4 },
  /** Off a ramp of a metre at fifty, 0.57 s in the air, and down on the road. */ jump: { speed: () => 14, high: (t) => { const u = t - at; return u < 0 ? 0 : u < 0.4 ? u * 2.5 * 0.9 : u < 0.4 + AIR ? 0.9 + 2.25 * (u - 0.4) - 4.905 * (u - 0.4) ** 2 : 0; }, long: 6 },
  /** The brake, as hard as it goes. */ brake: { speed: (t) => (t < at ? 16 : Math.max(0, 16 - 9 * (t - at))), long: 6 },
};
/** One picture of one of them, in the frame of the bed: metres right, up from its floor, back. */
export interface Row { t: number; hips: number[]; head: number[]; chest: number[]; hands: number[][]; /** ankle, ball and knee, left and right */ ankles: number[][]; balls: number[][]; knees: number[][]; muzzle: number[]; gun: number[]; lost: number; knee: number; hand: number; hold: number[]; shake: number; /** Radians he is told to lean, right and back; metres a foot is put out. */ told: number[]; out: number }
export interface Asks { /** In the aisle of a bus instead. */ bus?: boolean; rate?: number; looks?: number; zoom?: number; /** Without players/ride.ts, as it was. */ without?: boolean; weapon?: string; ease?: boolean; /** What he does `at` that second: aims, shoots once, walks half a metre to the back. */ wants?: { at: number; does: 'aims' | 'shoots' | 'walks' }; /** The picture stands still for one frame in five and catches up in the next, as it does when the simulation answers late. */ uneven?: boolean }
export function drive(way: Way, asks: Asks = {}): Row[][] {
  const aisle = SPECS.bus.seats.filter((s) => s.name.startsWith('aisle'));
  const { rate = 60, looks = 0, zoom = 0, without = false, weapon = 'carbine' } = asks, had = gait.on; gait.on = true;
  const men = [[-0.45, 0], [0.45, 1]].map(([x, id]) => { const a = new Animator(bones()), seat = { hands: [[0, 0, 0], [0, 0, 0]], feet: [[0, 0, 0], [0, 0, 0]], pose: 'stand', drives: false, window: 0, recline: 0 }, state: any = { id, weapon, stance: 'driving', health: 100, velocity: [0, 0, 0], position: [0, 0, 0], motion: newMotion(), vehicle: 0, aiming: zoom > 0.5 }; const shown: any = { position: [0, 0, 0], yaw: 0, pitch: 0, zoom, shoulder: 1, seat, state, safe: !!asks.ease };
    if (asks.bus) a.ride.rails = aisle[id].hands.map(([h, y, z]) => [h, y - aisle[id].feet[0][1], z]); if (without) a.ride.step = () => {}; const body: any = Object.assign(Object.create(Body.prototype), { animator: a, shown, heads: 0, bed: -1, onBed: !asks.bus, place: asks.bus ? new THREE.Vector3(aisle[id].hip[0], aisle[id].feet[0][1], aisle[id].hip[2]) : new THREE.Vector3(x, 0.72, SPECS.pickup.seats[2 + id].hip[2]), frame: new THREE.Matrix4(), id }); return { a, shown, body, rows: [] as Row[] }; });
  const track = [{ x: 0, y: 0, z: 0, yaw: 0 }]; for (let k = 0; k < way.long * 30 + 2; k++) { const p = track[k], t = k / 30, yaw = p.yaw + (way.turns?.(t) ?? 0) / 30, v = way.speed(t) / 30; track.push({ x: p.x - Math.sin(yaw) * v, y: way.high?.(t) ?? 0, z: p.z - Math.cos(yaw) * v, yaw }); }
  const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  for (let k = 1; k < way.long * rate; k++) {
    const t = k / rate, seen = asks.uneven && k % 5 === 0 ? (k - 1) / rate : t, i = Math.floor(seen * 30 + 1e-6), u = Math.max(0, seen * 30 - i), p = track[i], q = track[i + 1], m = (a: number, b: number) => a + (b - a) * u, yaw = m(p.yaw, q.yaw);
    for (const { a, shown, body, rows } of men) {
      if (way.steps) { const g = way.steps[i], h = way.steps[Math.min(i + 1, way.steps.length - 1)]; body.frame.compose(new THREE.Vector3().fromArray(g.at).lerp(new THREE.Vector3().fromArray(h.at), u), turn.fromArray(g.q).slerp(new THREE.Quaternion().fromArray(h.q), u), one); const e = body.frame.elements; shown.yaw = Math.atan2(e[8], e[10]) + looks; } else { body.frame.compose(new THREE.Vector3(m(p.x, q.x), m(p.y, q.y), m(p.z, q.z)), turn.setFromAxisAngle(up, yaw), one); shown.yaw = yaw + looks; } { const w = asks.wants, d = w ? t - w.at : -1; if (d >= 0) { if (w!.does === 'aims') { shown.state.aiming = true; } else if (w!.does === 'walks') { if (d < 0.4) body.place.z += 1.2 / rate; } else if (d < 1 / rate - 1e-9) a.shot(1); } shown.zoom = w?.does === 'aims' && d >= 0 ? Math.min(1, d / 0.15) : zoom; } shown.position = [0, 0, 0]; const ctx = { level: null, alpha: u };
      { const g = way.steps?.[i], h = way.steps?.[Math.min(i + 1, way.steps.length - 1)]; body.carGoes = g && h ? h.at.map((v, n) => (v - g.at[n]) * 30) : [(q.x - p.x) * 30, 0, (q.z - p.z) * 30]; }
      body.stands(1 / rate, ctx); const place = body.place.toArray(); body.onDeck(() => a.update(1 / rate, shown, null, null)); body.place.fromArray(place);
      const y = a.yaw - body.heads, C = Math.cos(y), S = Math.sin(y), P = a.pose.p, W = (x: number, h: number, z: number) => [place[0] + x * C + z * S, h, place[2] + z * C - x * S], w = (b: number) => W(P[b * 3], P[b * 3 + 1], P[b * 3 + 2]), g = a.mountPosition, e = a.mountQuaternion, d = new THREE.Vector3(0, 0, -0.55).applyQuaternion(new THREE.Quaternion(e[0], e[1], e[2], e[3]));
      rows.push({ t, hips: w(B.thighL).map((v, n) => (v + w(B.thighR)[n]) / 2), head: w(B.head), chest: w(B.chest), hands: [w(B.handL), w(B.handR)], ankles: [w(B.footL), w(B.footR)], balls: [w(B.toeL), w(B.toeR)], knees: [w(B.calfL), w(B.calfR)], gun: W(g[0], g[1], g[2]), muzzle: W(g[0] + d.x, g[1] + d.y, g[2] + d.z), lost: a.ride.lost, knee: a.ride.knee, hand: a.ride.hand, hold: [...a.ride.hold], shake: a.ride.shake, told: [a.deck.x * a.ride.rest + a.ride.lean[0], a.deck.z * a.ride.rest + a.ride.lean[1]], out: Math.hypot(...a.deck.out) });
    }
  }
  gait.on = had; return men.map((m) => m.rows);
}
/** The driver and the one beside him on the same way: metres their heads and chests are ahead of where they were, in every picture. */
export function inside(way: Way, asks: Asks = {}): { t: number; head: number; chest: number; hands: number[][] }[][] {
  const { rate = 60 } = asks, steps = [0]; for (let k = 0; k < way.long * 30 + 2; k++) steps.push(steps[k] - way.speed(k / 30) / 30);
  return SPECS.pickup.seats.slice(0, 2).map((seat, id) => {
    const a = new Animator(bones()), near = (p: readonly number[]) => p.map((v, i) => v - seat.hip[i] + SEATED[i]), state: any = { id, weapon: 'carbine', stance: 'driving', health: 100, velocity: [0, 0, 0], position: [0, 0, 0], motion: newMotion(), vehicle: 0, aiming: false };
    const shown: any = { position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, state, seat: { /* The table has the wheel further off than it is in the model, see vehicles.grips(): within his reach here. */ hands: seat.hands.map((h) => { const g = near(h); g[2] = Math.max(g[2], -0.48); return g; }), feet: seat.feet.map(near), pose: 'sit', drives: !id, window: 0, recline: seat.lean } }, rows = [];
    for (let k = 1; k < way.long * rate; k++) { const t = k / rate, seen = asks.uneven && k % 5 === 0 ? (k - 1) / rate : t, i = Math.floor(seen * 30 + 1e-6), z = steps[i] + (steps[i + 1] - steps[i]) * Math.max(0, seen * 30 - i); if (!asks.without) a.ride.sits(1 / rate, [0, 0, z], [1, 0, 0], [0, 0, 1], id, [0, 0, (steps[i + 1] - steps[i]) * 30]); a.update(1 / rate, shown, null, null); const P = a.pose.p; rows.push({ t, head: -P[B.head * 3 + 2], chest: -P[B.chest * 3 + 2], hands: [B.handL, B.handR].map((b) => [...P.subarray(b * 3, b * 3 + 3)]) }); }
    return rows;
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv, num = (n: string, d: number) => (arg.includes(n) ? Number(arg[arg.indexOf(n) + 1]) : d), name = arg.find((a) => WAYS[a]) ?? 'wall', men = drive(WAYS[name], { rate: num('--rate', 60), looks: num('--looks', 0), zoom: num('--zoom', 0), without: arg.includes('--without'), ease: arg.includes('--ease') }), f = (v: number[]) => v.map((x) => (x * 100).toFixed(0).padStart(4)).join('');
  men.forEach((rows, n) => { console.log(`-- ${n ? 'right' : 'left'}: cm in the frame of the bed: hips | head | chest | left hand | ankles | knees | gun | muzzle`); const a = num('--from', 1.95), z = num('--to', 3.6), every = num('--every', 5); rows.filter((r, i) => r.t > a && r.t < z && i % every === 0).forEach((r) => console.log(r.t.toFixed(2), r.hand.toFixed(1), f(r.hips), '|', f(r.head), '|', f(r.chest), '|', f(r.hands[0]), '|', f(r.ankles[0]), f(r.ankles[1]), '|', f(r.knees[0]), f(r.knees[1]), '|', f(r.gun), '|', f(r.muzzle))); });
}
