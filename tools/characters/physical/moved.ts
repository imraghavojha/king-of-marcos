// Thrown, down stairs, on a floor that tips, in a stream: the game moves him (src/shared/bodies.ts), and this measures whether the body that is drawn stays with him.
//   node --experimental-strip-types tools/characters/physical/moved.ts <scene or all> [folder for a sheet]
// Goes through the game's own hook, needs no graphics chip.
import { spawnSync } from 'node:child_process';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import type { Block, CourseDef } from '../../../src/shared/course.ts';
import type { InputFrame, PlayerState, SimEvent, Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../../../tests/sim/arenas.ts';
import { dice, ready } from './course.ts';
import { Picture, sheet } from './picture.ts';

const slab = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, ...more });
const ground = { id: 'ground', at: [0, 0, 0] as Vec3, blocks: [slab([0, -0.5, 0], [60, 0.5, 60])], keys: [] };
const stairs = { id: 'stairs', at: [0, 0, 0] as Vec3, keys: [], blocks: [slab([0, 1.02, 3], [3, 1.02, 3]), ...Array.from({ length: 11 }, (_, k) => { const top = 2.04 - 0.17 * (k + 1); return slab([0, top / 2, -0.14 - 0.28 * k], [3, top / 2, 0.14]); })] };
const rail = { id: 'rail', at: [0, 0, -3] as Vec3, keys: [], blocks: [0.35, 0.7, 1.05].map((y) => slab([0, y, 0], [6, 0.02, 0.02])) };
const river: CourseDef = { pieces: [{ id: 'bed', at: [0, 4, 0], keys: [], blocks: [slab([0, -3, -20], [6, 0.5, 40]), slab([-6, 0, -20], [0.5, 3.5, 40]), slab([6, 0, -20], [0.5, 3.5, 40])] }], streams: [{ id: 'river', kind: 'water', points: [[0, 4, 12], [0, 4, -50]], width: 6, speed: 4, level: 0 }] };
interface Scene { course: CourseDef; start: Vec3; act: (g: Game, t: number) => void; keys?: (t: number) => Partial<InputFrame>; seconds?: number }
const push = (dv: Vec3): Scene['act'] => (g, t) => { if (t === 20) g.runtime.act({ throw: dv }); };
const car = (v: number): CourseDef => ({ pieces: [ground, { id: 'car', at: [0, 1, 0], blocks: [slab([0, -0.2, 0], [3, 0.2, 6], { surface: 'wood' })], keys: [{ t: 2, move: [0, 0, -v], ease: 'fall' }] }] });
const dead = (half: number): CourseDef => ({ pieces: [ground, { id: 'car', at: [0, 1, 0], blocks: [slab([0, -0.2, 0], [3, 0.2, half], { surface: 'wood' })], keys: [{ t: 2, move: [0, 0, -16], ease: 'linear' }] }] });
export const SCENES: Record<string, Scene> = {
  shoved: { course: { pieces: [ground] }, start: [0, 0, 0], act: push([0, 0, 4]) },
  thrown: { course: { pieces: [ground] }, start: [0, 0, 0], act: push([0, 3, 7]) },
  'thrown-on': { course: { pieces: [ground] }, start: [0, 0, 6], act: push([0, 3, -5]), keys: (t) => (t < 21 ? { moveY: 1 } : {}) },
  hurried: { course: { pieces: [ground] }, start: [0, 0, 0], act: push([3, 3, 5]), keys: (t) => (t > 34 ? { moveY: 1 } : {}) },
  down: { course: { pieces: [ground, stairs] }, start: [0, 2.04, 0.5], act: push([0, 0, -4]) },
  'down-thrown': { course: { pieces: [ground, stairs] }, start: [0, 2.04, 1], act: push([0, 2.5, -6]) },
  'up-thrown': { course: { pieces: [ground, stairs] }, start: [0, 0, -4.5], act: push([0, 3, 5]) },
  rail: { course: { pieces: [ground, rail] }, start: [0, 0, 0], act: push([0, 1, -7]) },
  stops: { course: car(8), start: [0, 1, 0], act: (g, t) => { if (t === 5) g.runtime.act({ piece: 'car', do: 'start' }); }, seconds: 7 },
  // Thrown flat along or off a floor that runs at 8 m/s and stops dead: the drawn man flies on with the game's, he does not stay behind with the floor.
  flat: { course: dead(12), start: [0, 1, 8], act: (g, t) => { if (t === 5) g.runtime.act({ piece: 'car', do: 'start' }); if (t === 65) g.runtime.act({ throw: [0, 0.6, -5] }); }, seconds: 7 },
  'flat-off': { course: dead(4), start: [0, 1, 0], act: (g, t) => { if (t === 5) g.runtime.act({ piece: 'car', do: 'start' }); if (t === 65) g.runtime.act({ throw: [0, 0.6, -5] }); }, seconds: 7 },
  tips: { course: { pieces: [ground, { id: 'floor', at: [0, 6, 0], blocks: [slab([0, -0.2, 0], [4, 0.2, 8], { surface: 'wood' })], keys: [{ t: 2, turn: [0, 0.6, 0] }] }] }, start: [0, 6, 0], act: (g, t) => { if (t === 5) { g.runtime.act({ piece: 'floor', do: 'start' }); g.runtime.act({ throw: [0, 0, 1.5], in: 0.8 }); } }, seconds: 7 },
  // The three ways into getting up that were one snap each (reports/critique/motion-1/recoveries-60.jpg): off an old tow over dry land, on a flight of steps, and by a script.
  towed: { course: { pieces: [ground], lines: [{ id: 'drag', kind: 'sweep', points: [[0, 0, 0], [0, 0, -12]], speed: 7 }] }, start: [0, 0, 0.5], act: (g, t) => { if (t === 5) g.runtime.act({ sweep: 'drag' }); }, seconds: 6 },
  steps: { course: { pieces: [ground, stairs] }, start: [0, 0, -5.4], act: push([0, 0, 5]), seconds: 5 },
  script: { course: { pieces: [ground] }, start: [0, 0, 0], act: (g, t) => { if (t === 20) g.s.players[0].floored = 66; }, seconds: 5 },
  acted: { course: { pieces: [ground] }, start: [0, 0, 0], act: (g, t) => { if (t === 20) g.runtime.act({ throw: [0, 0, 0], still: 1.1 }); }, seconds: 5 },
  // He stands on a board that runs, leans and swerves: his feet stay near the board, and no leg swings out like in a dance.
  ride: { course: { pieces: [ground, { id: 'board', at: [0, 1.5, 0], blocks: [slab([0, -0.2, 0], [2, 0.2, 4], { surface: 'wood' })], keys: [{ t: 1.5, move: [0, 0, -5], turn: [0, 0, 0.09] }, { t: 2.5, move: [1.2, 0, -12], turn: [0, 0, 0.24] }, { t: 3.5, move: [-0.6, 0, -19], turn: [0, 0, -0.12] }, { t: 5, move: [0, 0, -25] }] }] }, start: [0, 1.5, 0], act: (g, t) => { if (t === 5) g.runtime.act({ piece: 'board', do: 'start' }); }, seconds: 6 },
  river: { course: river, start: [0, 2.76, 8], act: (g, t) => { if (t === 5) g.runtime.act({ stream: 'river', do: 'start' }); }, seconds: 6 },
};
const folder = 'assets/built/characters/players';
export async function moved(name: string, sheets?: string, /** Every picture: seconds since the throw, all joints in the world, and the game's man. */ probe?: (t: number, joints: Float32Array, p: PlayerState, body: Hook['body']) => void) {
  const scene = SCENES[name], { rig, skin } = await ready(folder); dice();
  const g = new Game(config(3, 1), { mission: arena({ start: scene.start, course: scene.course }) }); g.s.players[0].position = [...scene.start];
  const h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D();
  let p: PlayerState = structuredClone(g.s.players[0]), before: Vec3 = [...p.position];
  const s: Shown = { state: p, position: [...p.position], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  const ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), world: Object.assign(Object.create(g.world), { floorBelow: (x: number, z: number, max: number) => g.world.groundHeight(x, z, max) }), environment: { wetness: 0, snow: 0 }, level: { world: g.world }, local: { state: p }, alpha: 0, snapshot: null } as unknown as ClientContext & { alpha: number; local: { state: PlayerState }; snapshot: unknown };
  const picture = (dt: number) => { h.before(ctx, an, s); an.update(dt, s, g.world as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.draws(dt, ctx, an, s, mount); };
  for (let i = 0; i < 80 && !h.body; i++) { picture(1 / 60); await new Promise((r) => setTimeout(r, 5)); }
  const out = { name, down: 0, rises: 0, off: 0, offAt: 0, mean: 0, legs: 0, deep: 0, deepAt: 0, high: 0, highAt: 0, jump: 0, jumpAt: 0, up: 0, lost: 0, /** Highest foot over the floor while he stands, metres, and when. */ foot: 0, footAt: 0 }, tiles: Picture[] = [], m16 = new Float32Array(rig.rest.length / 3 * 16);
  /** Pictures a tick: 2 at 60 a second, 1 at 30. */ const per = Number(process.env.PER) || 2;
  let tick = 0, first = -1, stood = -1, count = 0, last: number[] = [];
  for (let n = 0; n < (scene.seconds ?? 5) * 30 * per; n++) {
    if (n % per === 0) {
      tick++; before = [...p.position]; scene.act(g, tick); g.input(0, { seq: tick + 2, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...scene.keys?.(tick) });
      const r = g.tick(); ctx.snapshot = r.snapshot; p = structuredClone(g.s.players[0]); ctx.local.state = p; for (const e of r.events as SimEvent[]) h.event(e);
    }
    const k = (n % per + 1) / per, t = n / 30 / per; ctx.alpha = k; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k;
    picture(1 / 30 / per);
    const q = an.pose.p, c = Math.cos(an.yaw), sn = Math.sin(an.yaw), at = (j: number): Vec3 => [s.position[0] + q[j * 3] * c + q[j * 3 + 2] * sn, s.position[1] + q[j * 3 + 1], s.position[2] - q[j * 3] * sn + q[j * 3 + 2] * c];
    if (probe) { const all = new Float32Array(84); for (let j = 0; j < 28; j++) all.set(at(j), j * 3); probe(t, all, p, h.body); }
    const hips = at(0), taken = p.floored || p.stunt; if (!taken && first < 0 && n > 30) for (const j of [J.footL, J.footR]) { const P = at(j), over = P[1] - ctx.world.floorBelow!(P[0], P[2], hips[1]); if (over > out.foot) { out.foot = over; out.footAt = t; } } if (first < 0 && taken) first = t; if (first < 0) { last = hips; continue; }
    const floor = (P: Vec3) => ctx.world.floorBelow!(P[0], P[2], P[1] + 0.35);
    const busy = !!h.body?.busy; if (taken || busy) {
      const off = Math.hypot(hips[0] - s.position[0], hips[2] - s.position[2]); if (off > out.off) { out.off = off; out.offAt = t - first; } out.mean += off; count++;
      let low = 9; for (let j = 0; j < 28; j++) { const P = at(j); low = Math.min(low, P[1] - floor(P)); } if (-low > out.deep) { out.deep = -low; out.deepAt = t - first; }
      if (p.velocity[1] === 0 && t - first > 0.8 && p.floored) { const up = hips[1] - floor(hips); if (up > out.high) { out.high = up; out.highAt = t - first; } }
      const jump = Math.hypot(hips[0] - last[0], hips[1] - last[1], hips[2] - last[2]) - Math.hypot(...p.position.map((x, i) => (x - before[i]) / per)); if (jump > out.jump) { out.jump = jump; out.jumpAt = t - first; }
    }
    last = hips; if (p.floored) out.down = t - first; if (stood < 0 && !p.floored && !p.stunt && !busy) { stood = t; out.up = t - first; } if (h.body && h.body.rising >= 0 && !out.rises) out.rises = t - first;
    if (process.env.TRACE && n % (Number(process.env.EACH) || 6) === 0) console.log((t - first).toFixed(2), 'game', p.position.map((x) => x.toFixed(2)).join(), 'v', p.velocity.map((x) => x.toFixed(1)).join(), p.floored ?? 0, p.stunt?.kind ?? '', '| hips', hips.map((x) => x.toFixed(2)).join(), 'head', at(J.head).map((x) => x.toFixed(2)).join(), h.body?.body.state, 'rising', h.body?.rising.toFixed(2));
    if (sheets && t - first >= (Number(process.env.FROM) || 0) && t - first < (Number(process.env.LONG) || 3.5) && n % (Number(process.env.STEP) || 8) === 0) {
      const pic = new Picture(230, 170, [s.position[0], s.position[1] + 0.6, s.position[2]], [Math.PI / 2 + 0.35, 0.14, 4]); pic.floor((x, z) => g.world.groundHeight(x, z, s.position[1] + 0.6), s.position[0], s.position[2], 3.5);
      const course = g.world.course!; course.around(s.position[0], s.position[1], s.position[2], 3, course.now - 1 + k, (X, Y, Z, hx, hy, hz, yaw) => { if (Math.max(hx, hz) < 7) pic.box(X, Y, Z, hx, hy, hz, yaw, [150, 140, 120]); }); rig.write(an.pose, m16); pic.skin(skin, m16, [...s.position], an.yaw); tiles.push(pic);
    }
  }
  if (process.env.LOG && h.body) console.log(name, h.body.body.log.map((l) => `${l.t.toFixed(2)} ${l.what}`).join('; '));
  out.mean /= Math.max(1, count); out.lost = h.lost;
  if (sheets && tiles.length) { const x = sheet(tiles, Number(process.env.WIDE) || 7); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${x.width}x${x.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${sheets}/moved-${name}.jpg`], { input: x.pixels }); }
  for (const f of Object.keys(out) as (keyof typeof out)[]) if (typeof out[f] === 'number') (out as unknown as Record<string, number>)[f] = +(out[f] as number).toFixed(2);
  return out;
}
if (process.argv[1]?.endsWith('moved.ts')) for (const name of process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(SCENES)) { const o = await moved(name, process.argv[3]); console.log(Object.entries(o).filter(([k]) => k !== 'legs').map(([k, v]) => (k === 'name' ? String(v).padEnd(12) : `${k} ${v}`)).join('  ')); }
