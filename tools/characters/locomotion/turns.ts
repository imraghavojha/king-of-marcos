// The reviewer's turn in small places of every mission: back against whatever is there, then once round, at eight points of the compass. What does the picture lose?
// Every camera watches the same game, so the walls and the men are the same for all: the hand alone turns him, whatever a lens would add.
//   node --experimental-strip-types --no-warnings tools/characters/locomotion/turns.ts <mission | all> [--place 0,2] [--dir 3] [--trace] [--with ours,arm,path/to/another/camera.ts]
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { Self } from '../../../src/client/core/near.ts';
import { Session } from '../../../src/lab/session.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { World } from '../../../src/sim/world.ts';
import { Drawn } from './drawn.ts';
import { levelFor } from '../../lab/level.ts';
import PLACES from './turns.json' with { type: 'json' };

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), DEG = 180 / Math.PI;
/** What one picture has of him, and what the lens did for it. The same questions for a turn and for a fight. */
export class Eye {
  /** Pictures, those without him, the longest stretch of them in seconds, jumps, degrees the view turned that the hand did not, pictures in which something within 0.8 m fills more than a fifth. */
  pictures = 0; gone = 0; longest = 0; jumps = 0; /** Pictures in which his head or his shoulders are outside, or he is gone: he stands at the edge. */ edge = 0; turned = 0; walls = 0; /** The largest jump, metres. */ worst = 0; /** What was wrong with this picture, for the trace. */ say = '';
  private readonly self = new Self(); private run = 0; private was: { off: Vec3; hand: number; pitch: number; yaw: number; tilt: number } | null = null; private readonly q = new Vector3(); private readonly d = new Vector3();
  /** Is that point in the picture? */
  spot(lens: PerspectiveCamera, x: number, y: number, z: number) { const { q, d } = this; q.set(x, y, z); d.copy(q).applyMatrix4(lens.matrixWorldInverse); q.project(lens); return d.z < -0.05 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1; }
  look(dt: number, view: ChaseCamera, lens: PerspectiveCamera, me: PlayerState, world: World, counts = true, /** As he is drawn. Without it a man who stands upright is taken, and a blow or a raised arm is not seen. */ drawn?: Drawn) {
    lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); const [X, Y, Z] = me.position, eye = lens.position.toArray() as Vec3, tall = me.under ? 0.5 : me.stance === 'crouch' ? 0.72 : 1, /** Metres from where he stands to his head; under water he lies. */ top = 1.62 * tall, e = lens.matrixWorld.elements;
    const off: Vec3 = [eye[0] - X, eye[1] - Y, eye[2] - Z], yaw = Math.atan2(e[8], e[10]), tilt = -Math.asin(Math.max(-1, Math.min(1, e[9])));
    // As the game takes him out of the picture, see near.ts, and as it draws him.
    const lean = 0.16 * (me.stance === 'stand' ? 0.5 : 1), sin = Math.sin(view.yaw), cos = Math.cos(view.yaw), h = view.down?.head, hx = h ? X + h[0] : X - sin * lean, hz = h ? Z + h[2] : Z - cos * lean, away = (h: number) => Math.hypot(eye[0] - hx, eye[1] - Y - h * tall, eye[2] - hz);
    const H: Vec3 = drawn?.head ?? [hx, Y + top, hz], N: Vec3 = drawn?.neck ?? [X, Y + top - 0.2 * tall, Z], C: Vec3 = drawn?.chest ?? [hx, Y + 1.25 * tall, hz];
    const share = drawn ? drawn.gone : this.self.ask(away(1.25), away(1.62), 9, me.aiming, dt, view.atHim), head = this.spot(lens, ...H), neck = this.spot(lens, ...N);
    const shut = (at: Vec3) => { const p: Vec3 = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], l = Math.hypot(...p); return l > 0.3 && solidRay(world, eye, p.map((c) => c / l) as Vec3, l - 0.25, true) < l - 0.26; }, hidden = shut(H) && shut(C);
    this.say = share > 0.5 ? 'not drawn' : !head && !neck ? 'outside' : hidden ? 'behind a wall' : ''; const lost = !!this.say, edge = lost || !head || !neck; let near = 0;
    const t = Math.tan(lens.fov * Math.PI / 360); for (let a = 0; a < 10; a++) for (let b = 0; b < 5; b++) { const u = ((a + 0.5) / 5 - 1) * t * lens.aspect, v = (1 - (b + 0.5) / 2.5) * t, r: Vec3 = [e[0] * u + e[4] * v - e[8], e[1] * u + e[5] * v - e[9], e[2] * u + e[6] * v - e[10]], m = Math.hypot(...r); if (solidRay(world, eye, r.map((c) => c / m) as Vec3, 0.8, true) < 0.8) near++; }
    let step = 0, spun = 0; const w = this.was; if (w) { const a = wrap(view.yaw - w.hand), c = Math.cos(a), s = Math.sin(a); step = Math.hypot(off[0] - w.off[0] * c - w.off[2] * s, off[1] - w.off[1], off[2] - w.off[2] * c + w.off[0] * s); spun = Math.hypot(wrap(yaw - w.yaw - a), tilt - w.tilt - (view.pitch - w.pitch)) * DEG; }
    this.was = { off, hand: view.yaw, pitch: view.pitch, yaw, tilt }; if (!counts) { this.run = 0; return; }
    this.pictures++; if (edge) this.edge++; if (lost) { this.gone++; this.run += dt; this.longest = Math.max(this.longest, this.run); } else this.run = 0;
    if (near > 10) { this.walls++; this.say += ` near ${near}/50`; } if (step > 0.2) { this.jumps++; this.worst = Math.max(this.worst, step); this.say += ` jump ${step.toFixed(2)}`; } if (spun > 0.02) this.turned += spun; if (spun > 1) this.say += ` turns ${spun.toFixed(1)}`;
    this.say = this.say.trim();
  }
  /** Both together. */
  add(o: Eye) { for (const k of ['pictures', 'gone', 'edge', 'jumps', 'turned', 'walls'] as const) this[k] += o[k]; this.longest = Math.max(this.longest, o.longest); this.worst = Math.max(this.worst, o.worst); return this; }
  toString() { const pc = (n: number) => `${(100 * n / Math.max(1, this.pictures)).toFixed(1)} %`; return `without him ${pc(this.gone)}, longest ${this.longest.toFixed(2)} s · at the edge ${pc(this.edge)} · jumps ${this.jumps} (${this.worst.toFixed(2)} m) · turned without the hand ${this.turned.toFixed(0)}° · near wall ${pc(this.walls)}`; }
}
/** Another camera beside the one of the tree: `ours`, `arm`, or a file that takes its place, such as the one of an older build (`git show 213364adc:src/client/core/camera.ts`). */
export type Make = () => ChaseCamera;
export async function camera(way: string): Promise<Make> {
  const url = new URL(`../../../src/client/core/camera.ts?as=${encodeURIComponent(way)}`, import.meta.url).href;
  const m = await import(url) as { ChaseCamera: typeof ChaseCamera; LENS?: { way: string } }; if (m.LENS) m.LENS.way = way === 'arm' ? 'arm' : 'ours'; return () => new m.ChaseCamera();
}
registerHooks({ load(url, context, next) { const as = /core\/camera\.ts\?as=(.*)$/.exec(url), r = next(url.replace(/\?as=.*$/, ''), context), file = as && decodeURIComponent(as[1]); return file && file.endsWith('.ts') ? { ...r, source: readFileSync(file, 'utf8') } : r; } });
/** The turn: stick, seconds, degrees. */
const TURN = [[0, 0.5, 0], [-1, 1.6, 0], [0, 0.6, 0], [0, 3, 360], [0, 0.4, 0]] as const;
export async function turn(level: Awaited<ReturnType<typeof levelFor>>, mission: string, act: string, at: Vec3, dirs: readonly number[], made: readonly Make[], trace = false): Promise<Eye[][]> {
  const game = new Session({ mission, act, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level()), world = game.game.world, out: Eye[][] = []; let seq = 0; game.do({ do: 'god', on: true });
  for (const dir of dirs) {
    game.do({ do: 'teleport', player: 0, to: at }); const lenses = made.map((make) => { const view = make(); view.yaw = dir * Math.PI / 4; return { view, lens: new PerspectiveCamera(56, 16 / 9, 0.08, 500), eye: new Eye() }; }); const men: Drawn[] = []; for (const _ of lenses) { void _; men.push(await Drawn.of(world, game.game.s.players[0])); } let since = 0, hand = dir * Math.PI / 4;
    for (const [y, secs, degrees] of TURN) for (let n = Math.round(secs * 30), i = 0; i < n; i++) {
      const by = -degrees / DEG / n; hand += by; const { snapshot: s, events } = game.step([{ seq: ++seq, moveX: 0, moveY: y, buttons: 0, yaw: hand, pitch: 0, weaponSlot: 0 }]), me = s.players[0]; since++;
      for (const [k, { view, lens, eye }] of lenses.entries()) {
        view.turn(by, 0); view.down = men[k].down; view.others = s as never; view.army = s.soldiers; const t0 = performance.now(); view.update(1 / 30, me, me.position, world, lens); (spent[k] ??= []).push(performance.now() - t0); men[k].step(1 / 30, me, me.position, s, events, view, lens.position.toArray() as Vec3); eye.look(1 / 30, view, lens, me, world, since >= 14, men[k]);
        if (trace) console.log(`${dir * 45}° ${k} ${(since / 30).toFixed(2)} ${me.position.map((c) => c.toFixed(2)).join(' ')} hand ${(view.yaw * DEG).toFixed(0)} back ${Math.hypot(lens.position.x - me.position[0], lens.position.z - me.position[2]).toFixed(2)} over ${(lens.position.y - me.position[1] - 1.62).toFixed(2)} fov ${lens.fov.toFixed(0)} ${me.stance}${me.stunt ? ' ' + me.stunt.kind : ''}${me.floored ? ' floored' : ''}${view.atHim ? '' : ' other lens'} ${eye.say}`);
      }
    }
    out.push(lenses.map((l) => l.eye));
  }
  world.rest(); return out;
}
/** Milliseconds of each update, for the cost, per camera. */
export const spent: number[][] = [];
export const places = PLACES as unknown as Record<string, { act: string; at: Vec3 }[]>;
if (process.argv[1]?.endsWith('turns.ts')) {
  const [mission] = process.argv.slice(2), text = (k: string) => { const i = process.argv.indexOf(k); return i < 0 ? undefined : process.argv[i + 1].split(','); }, of = (k: string) => text(k)?.map(Number), trace = process.argv.includes('--trace'), only = of('--place'), dirs = of('--dir') ?? [0, 1, 2, 3, 4, 5, 6, 7];
  const ways = text('--with') ?? ['ours', 'arm'], made: Make[] = []; for (const w of ways) made.push(await camera(w)); const names = ways.map((w) => w.split('/').at(-1)!.replace(/\.ts$/, ''));
  for (const m of mission === 'all' ? Object.keys(places) : [mission]) {
    const level = await levelFor(m), all = ways.map(() => new Eye());
    for (const [i, p] of places[m].entries()) { if (only && !only.includes(i)) continue; const r = await turn(level, m, p.act, p.at, dirs, made, trace); console.log(`${m} ${i} ${p.act} ${p.at.join(',')}`); for (const [k, name] of names.entries()) { const sum = new Eye(); for (const o of r) sum.add(o[k]); all[k].add(sum); console.log(`  ${name.padEnd(12)} ${sum} [${r.map((o, d) => o[k].gone || o[k].jumps ? `${dirs[d] * 45}°: ${o[k].gone}/${o[k].jumps}` : '').filter(Boolean).join(' ')}]`); } }
    for (const [k, name] of names.entries()) { const q = all[k], ms = spent[k].sort((a, b) => a - b); console.log(`ALL ${JSON.stringify({ mission: m, way: name, pictures: q.pictures, gone: q.gone, edge: q.edge, longest: +q.longest.toFixed(2), jumps: q.jumps, worst: +q.worst.toFixed(2), turned: Math.round(q.turned), walls: q.walls, ms: +ms[ms.length >> 1].toFixed(2), ms99: +ms[Math.floor(ms.length * 0.99)].toFixed(2) })}`); }
  }
}
