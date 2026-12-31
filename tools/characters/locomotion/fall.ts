// The lens while he is thrown, lies and gets up. The simulation throws him (a grenade, a car, a rider), his body falls in the game's own hook, and the game's own lens
// looks at it: is he whole in the picture, near its middle, seen, and is the lens over the ground and calm? No graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/fall.ts [blast car horse] [--turns 0,45,...] [--seeds 1,2] [--place open,wall,...] [--rhythm 1,3,7,1] [--speed 40] [--runs] [--old] [--trace]
import { pathToFileURL } from 'node:url';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import type { Down } from '../../../src/client/core/fallen.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { lies, surface } from '../../../src/client/core/surface.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { cars } from '../../../src/shared/solid.ts';
import { Button, type PlayerState, type SimEvent, type Vec3 } from '../../../src/shared/types.ts';
import { vehicleHeight, withinVehicle } from '../../../src/shared/vehicle.ts';
import { explode } from '../../../src/sim/combat.ts';
import { Game } from '../../../src/sim/index.ts';
import type { World } from '../../../src/sim/world.ts';
import { arena, building, config, wall } from '../../../tests/sim/arenas.ts';
import { dice, ready } from '../physical/course.ts';

export type Cause = 'blast' | 'car' | 'horse';
const solid = { health: 1e6, build: 'concrete', surface: 'concrete' } as never;
/** Where he falls. He stands at 0 and looks along -z; the lens is on the side of +z. `mud`: something 0.25 m high is drawn over the ground, as in the stadium. */
const PLACES: Record<string, { walls?: () => ReturnType<typeof wall>[]; mud?: number }> = {
  open: {}, mud: { mud: 0.25 },
  wall: { walls: () => [wall([0, 2, 1.6], [8, 2, 0.12], solid)] },
  corner: { walls: () => [wall([0, 2, 1.8], [8, 2, 0.12], solid), wall([-1.8, 2, 0], [0.12, 2, 8], solid)] },
  alley: { walls: () => [wall([-1.4, 2, 0], [0.12, 2, 12], solid), wall([1.4, 2, 0], [0.12, 2, 12], solid)] },
  room: { walls: () => [wall([0, 1.3, 2.6], [2.6, 1.3, 0.1], solid), wall([0, 1.3, -2.6], [2.6, 1.3, 0.1], solid), wall([2.6, 1.3, 0], [0.1, 1.3, 2.6], solid), wall([-2.6, 1.3, 0], [0.1, 1.3, 2.6], solid), wall([0, 2.7, 0], [2.8, 0.1, 2.8], { ...(solid as object), kind: 'floor' })] },
};
export interface Shot { /** He aims. */ aims: boolean; t: number; took: number; /** How much of the picture is the lens for somebody on the ground, and whether his body says he is down. */ much: number; falls: boolean; /** Hips, head and both feet in the picture, -1 to 1 from left to right and from below to above; 9 behind the lens. */ hips: [number, number]; ends: [number, number][]; /** Metres from the lens to his hips, over the ground one sees there, and radians it looks down. */ far: number; over: number; down: number; /** Of hips, chest and head, how many are behind a wall or a car. */ hid: number; /** Metres from the last picture's place, over his hips' own way, and radians the picture turned. */ goes: number; turns: number; lens: Vec3; at: Vec3; speed: number; /** Where the car stands. */ car: string }
class Glass { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = 0.08; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }

export async function fall(cause: Cause, from: number, { seed = 1, place = 'open', rhythm = [1], runs = false, aims = false, old = false, speed = 40 / 3.6, pitch = -0.08 }: { seed?: number; place?: string; /** Sixtieths of a second per picture, over and over. */ rhythm?: number[]; /** He runs off as soon as he can. */ runs?: boolean; /** He aims as soon as he can, and his body is still getting up. */ aims?: boolean; /** Without the new lens. */ old?: boolean; speed?: number; pitch?: number; } = {}): Promise<Shot[]> {
  const { rig } = await ready('assets/built/characters/players'), on = cars.on; dice(); cars.on = true; settings.fov ||= 60; const set = PLACES[place], done = set.mud ? lies(() => set.mud!) : () => {};
  const near = place === 'room' ? 1.7 : 2.6, a = (from * Math.PI) / 180, dx = Math.sin(a), dz = -Math.cos(a), START = 14, walls = set.walls?.();
  const g = new Game(config(seed), { mission: arena({ setup: (cause === 'car' ? [{ vehicle: 'sedan', at: [dx * START, 0, dz * START], tag: 'car' }] : []) as never }), capacity: 32, ...(walls && { buildings: [building(...walls)] }) } as never); g.tick();
  if (cause === 'horse') g.runtime.act({ spawn: { unit: 'cavalry', at: [dx * START, 0, dz * START], fixed: true, group: 'a' } });
  const world = g.world as World, h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D(); let p: PlayerState = structuredClone(g.s.players[0]), before: Vec3 = [...p.position];
  const s: Shown = { state: p, position: [...p.position], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  const ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, max: number) => world.groundHeight(x, z, max) }, environment: { wetness: 0, snow: 0 }, level: { world }, snapshot: null } as unknown as ClientContext;
  for (let i = 0; i < 200 && !h.body; i++) { h.before(ctx, an, s); an.update(1 / 60, s, world as never, null); h.draws(1 / 60, ctx, an, s, mount); await new Promise((r) => setTimeout(r, 5)); } if (!h.body) throw new Error('the engine never came');
  const cam = new ChaseCamera(), eye = new Glass(), out: Shot[] = [], down: Down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false }; cam.pitch = pitch; let went = START, hit = -1, drives = speed, was: { p: Vec3; r: number[]; hips: Vec3 } | null = null, free = false;
  const until = cause === 'horse' ? 10 : 7; let tick = 0, due = 0, t = 0; for (let n = 0; t < until; n++) {
    const dt = rhythm[n % rhythm.length] / 60; t += dt; for (due += dt; due > 1e-6; due -= 1 / 30) {
      tick++; before = [...p.position]; const v = g.s.vehicles[0];
      if (cause === 'car' && v) { if (tick === 1) { v.occupants = [9]; g.s.counters['car/off/0'] = -60; } if (hit >= 0 && t > hit + 0.25) drives = Math.max(0, drives - 7 / 30); went -= drives / 30; const settle = g.world.settle; g.world.settle = () => { g.world.settle = settle; }; const yaw = Math.atan2(dx, dz); Object.assign(v, { position: [dx * (went + drives / 30), 0, dz * (went + drives / 30)], yaw, rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], speed: drives, health: 300, driveSpeed: drives, velocity: [-dx * drives, 0, -dz * drives] }); }
      if (cause === 'blast' && tick === 24) explode(g, [p.position[0] + dx * near, 0.1, p.position[2] + dz * near], 6, 'grenade' as never, 210, false, -1); if (g.s.players[0].health > 0) g.s.players[0].health = 100;
      g.input(0, { seq: tick + 2, moveX: 0, moveY: runs && hit >= 0 ? 1 : 0, yaw: 0, pitch: 0, buttons: hit >= 0 ? (runs ? Button.sprint : 0) | (aims ? Button.aim : 0) : 0, weaponSlot: 0 }); const early = g.events.slice(), r = g.tick(), events = [...(cause === 'blast' && tick === 24 ? early : []), ...r.events] as SimEvent[]; (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]);
      for (const e of events) { if (e.type === 'body' && e.player && hit < 0) hit = t; h.event(e); if (e.type === 'explosion') cam.shake(0.6); } cam.others = r.snapshot as never; cam.army = r.snapshot.soldiers;
    }
    const k = 1 + due * 30; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k;
    // As in the game: the lens first, with what was drawn in the picture before, and his body after it.
    cam.down = old ? null : down; cam.update(dt, old ? { ...p, floored: undefined } as never : p, s.position, world, eye as never);
    h.before(ctx, an, s); an.update(dt, s, world as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.draws(dt, ctx, an, s, mount);
    const q = an.pose.p, c = Math.cos(an.yaw), z = Math.sin(an.yaw), at = (b: number): Vec3 => [s.position[0] + q[b * 3] * c + q[b * 3 + 2] * z, s.position[1] + q[b * 3 + 1], s.position[2] + q[b * 3 + 2] * c - q[b * 3] * z], hips = at(B.pelvis), head = at(B.head), chest = at(B.chest);
    down.falls = h.falls; for (let i = 0; i < 3; i++) { down.hips[i] = hips[i] - s.position[i]; down.head[i] = head[i] - s.position[i]; }
    const tan = Math.tan((eye.fov * Math.PI) / 360), cy = Math.cos(eye.r[1]), sy = Math.sin(eye.r[1]), cp = Math.cos(eye.r[0]), sp = Math.sin(eye.r[0]);
    const see = (w: Vec3): [number, number] => { const X = w[0] - eye.p[0], Y = w[1] - eye.p[1], Z = w[2] - eye.p[2], x = X * cy - Z * sy, b = X * sy + Z * cy, deep = -b * cp + Y * sp, y = Y * cp + b * sp; return deep < 0.05 ? [9, 9] : [x / (deep * tan * 1.78), y / (deep * tan)]; };
    // From half a metre on also the one he lies against or half under.
    const crosses = (w: Vec3) => { const d: Vec3 = [w[0] - eye.p[0], w[1] - eye.p[1], w[2] - eye.p[2]], l = Math.hypot(...d); for (const v of g.s.vehicles) for (let u = 0; u < l - (withinVehicle(v, w[0], w[2], 0) ? 0.5 : 0.25); u += 0.08) if (withinVehicle(v, eye.p[0] + (d[0] * u) / l, eye.p[2] + (d[2] * u) / l, 0) && eye.p[1] + (d[1] * u) / l < v.position[1] + vehicleHeight[v.kind] && eye.p[1] + (d[1] * u) / l > 0.25) return true; return false; };
    // The car that threw him stays in the picture, as in the game (the lead, 25 December): it may hide him.
    const under = g.s.vehicles.some((v) => withinVehicle(v, hips[0], hips[2], 0)); // The car here is placed, it does not feel him: whom it stands over no lens can see.
    const hidden = (w: Vec3) => { const d: Vec3 = [w[0] - eye.p[0], w[1] - eye.p[1], w[2] - eye.p[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; if (solidRay(world, [...eye.p], d, l, true) < l - 0.25) return true; return crosses(w); };
    const turned = was ? Math.hypot(Math.atan2(Math.sin(eye.r[1] - was.r[1]), Math.cos(eye.r[1] - was.r[1])), eye.r[0] - was.r[0]) : 0, went_ = was ? Math.hypot(eye.p[0] - was.p[0], eye.p[1] - was.p[1], eye.p[2] - was.p[2]) : 0; free ||= h.falls;
    out.push({ aims: p.aiming, t, took: dt, much: (cam as unknown as { fallen: { much: number } }).fallen.much, falls: h.falls || (old && !!p.floored), hips: see(hips), ends: [head, at(B.footL), at(B.footR)].map(see), far: Math.hypot(hips[0] - eye.p[0], hips[1] - eye.p[1], hips[2] - eye.p[2]), over: eye.p[1] - /* A ceiling right over the lens is no ground. */ surface(world, eye.p[0], eye.p[2], eye.p[1] + (solidRay(world, [...eye.p], [0, 1, 0], 0.32, true) < 0.31 ? 0 : 0.3)), down: -eye.r[0], hid: under ? 0 : +hidden(hips) + +hidden(chest) + +hidden(head), goes: went_ / dt, turns: turned / dt, lens: [...eye.p], at: hips, car: g.s.vehicles[0] ? g.s.vehicles[0].position.map((v) => v.toFixed(1)).join(' ') : '', speed: was ? Math.hypot(hips[0] - was.hips[0], hips[2] - was.hips[2]) / dt : 0 });
    was = { p: [...eye.p], r: [...eye.r], hips };
  }
  done(); cars.on = on; return free || old ? out : [];
}
export interface Seen { /** Seconds he was on the ground; how long hips, chest and head were all hidden at a stretch, and how long he was not whole in the picture. */ down: number; hidden: number; /** Seconds one of the three was hidden. */ partly: number; cut: number; /** Seconds his hips were outside the middle third, across or up and down. */ aside: number; /** Least metres over the ground one sees; metres from him and radians down, in the mean while he lies. */ over: number; far: number; looks: number; /** Fastest the lens went over his own speed, m/s; how much its speed changed at most in a tenth of a second; radians a second the picture turned at most. */ fast: number; jolt: number; turns: number; /** Radians and metres left when the other lens has the picture back. */ ends: number }
export function judge(all: Shot[]): Seen {
  const o: Seen = { down: 0, hidden: 0, partly: 0, cut: 0, aside: 0, over: 9, far: 0, looks: 0, fast: 0, jolt: 0, turns: 0, ends: 0 }; let run = 0, n = 0; const on = all.filter((s) => s.falls || s.much > 0), first = on[0]?.t ?? 0;
  for (const s of on) {
    if (s.falls) o.down += s.took; if (s.hid) o.partly += s.took; run = s.hid === 3 ? run + s.took : 0; o.hidden = Math.max(o.hidden, run); if ([s.hips, ...s.ends].some(([x, y]) => Math.abs(x) > 1 || Math.abs(y) > 1) && s.t > first + 0.5) o.cut += s.took; o.over = Math.min(o.over, s.over); o.fast = Math.max(o.fast, s.goes - s.speed); o.turns = Math.max(o.turns, s.turns);
    if (s.falls && s.t > first + 0.4) { n++; o.far += s.far; o.looks += s.down; if (Math.abs(s.hips[0]) > 1 / 3 || Math.abs(s.hips[1]) > 1 / 3) o.aside += s.took; }
  }
  o.far /= n || 1; o.looks /= n || 1; for (let i = 0; i < on.length; i++) { let j = i; while (j < on.length - 1 && on[j].t < on[i].t + 0.1) j++; o.jolt = Math.max(o.jolt, Math.abs(on[j].goes - on[i].goes)); } return o;
}
export const line = (n: string, s: Seen) => `${n.padEnd(24)} down ${s.down.toFixed(1)} s, hidden ${s.hidden.toFixed(2)}, partly ${s.partly.toFixed(2)}, not whole ${s.cut.toFixed(2)}, off the middle ${s.aside.toFixed(2)} s, over ground ${s.over.toFixed(2)} m, far ${s.far.toFixed(1)}, looks down ${((s.looks * 180) / Math.PI).toFixed(0)}, fast ${s.fast.toFixed(1)}, jolt ${s.jolt.toFixed(1)}, turns ${s.turns.toFixed(1)}`;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), opt = (k: string, or: string) => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1]; }, causes = args.filter((a) => ['blast', 'car', 'horse'].includes(a)) as Cause[];
  for (const place of opt('place', 'open').split(',')) for (const cause of causes.length ? causes : ['blast', 'car', 'horse'] as Cause[]) for (const from of opt('turns', '0,90,180,270').split(',').map(Number)) for (const seed of opt('seeds', '1').split(',').map(Number)) {
    const all = await fall(cause, from, { seed, place, rhythm: opt('rhythm', '1').split(',').map(Number), runs: args.includes('--runs'), speed: Number(opt('speed', '40')) / 3.6, old: args.includes('--old') }); console.log(all.length ? line(`${place} ${cause} ${from} ${seed}`, judge(all)) : `${place} ${cause} ${from} ${seed}: he never fell`);
    if (args.includes('--trace')) all.forEach((s, i) => { if (i % Number(opt('every', '6')) === 0 && (s.much || s.falls)) console.log(`  ${s.t.toFixed(2)} ${s.falls ? 'down' : '    '} much ${s.much.toFixed(2)} hips ${s.hips.map((v) => v.toFixed(2)).join(' ')} ends ${s.ends.map((e) => e.map((v) => v.toFixed(2)).join(' ')).join(' | ')} lens ${s.lens.map((v) => v.toFixed(1)).join(" ")} at ${s.at.map((v) => v.toFixed(1)).join(" ")} far ${s.far.toFixed(2)} over ${s.over.toFixed(2)} down ${((s.down * 180) / Math.PI).toFixed(0)} hid ${s.hid}${s.car ? ` car ${s.car}` : ''} goes ${s.goes.toFixed(1)} he ${s.speed.toFixed(1)} turns ${s.turns.toFixed(1)}`); });
  } process.exit(0);
}
