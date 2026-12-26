// The garage of mission 11 as somebody played it, and he on the bed of the truck: there he walks about on a piece of the course and has no seat. No browser.
// Without a recording: he stands on it while it drives through the garage, and `off` has him get on and jump off.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/riding.ts recording.json [--rows] [--off] [--late] [--rate 60]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import { gait } from '../../../src/shared/gait.ts';
import { toLocal, toWorld, Course } from '../../../src/shared/course.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { garage } from '../../../content/missions/11-last-mile/garage.ts';
import { Body } from '../../../src/client/characters/players/index.ts';
import { Animator } from '../../../src/client/characters/players/animator.ts';
import { B, grips } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';

const DEATH = ANIMS.indexOf('death');
const from = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url)), deg = 180 / Math.PI;
const read = (n: string) => readFileSync(from + n), ints = (n: string) => { const b = read(n); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json = (n: string) => JSON.parse(read(n).toString()), info = json('motion.json');
const rig = new Rig({ moves: { info: json('moves.json'), bin: ints('moves.bin') }, frames: ints('motion.bin'), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(json('grips.json')));
interface Row { t: number; on: boolean; lean: number; hips: number; feet: number[][]; knees: number[]; pull: number; at: number[]; /** Metres a shoe sticks through the boards or the tailgate. */ through: number; does?: string; /** Which foot carries him, and where the balls of both are on the floor that drives. */ down: boolean[]; balls: number[][] }
/** One man, and the part of players/index.ts that knows about floors. */
function man() {
  const a = new Animator(rig), shown: any = { position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, state: null }, body: any = Object.assign(Object.create(Body.prototype), { animator: a, shown, heads: 0, bed: -1, place: new THREE.Vector3(), trod: [new THREE.Vector3(), new THREE.Vector3()], trodAt: -1, aside: [0, 0], alarm: { heat: 0, fire: [0, 0, 0], quake: 0, chase: null }, feels: 0, mark() {}, id: 0, frame: new THREE.Matrix4(), seat: new THREE.Matrix4() });
  return { a, shown, body, draw(t: number, dt: number, state: any, course: Course, alpha: number, world: any, off = false, snapshot?: any): Row {
    shown.state = state; const ctx = { level: { world: world ?? { course } }, local: { state }, alpha, snapshot, params: new URLSearchParams() };
    /* What Body.update() does before his legs, in a recorded game: the ground shakes, somebody strikes at him, stands on top of him, is near. */
    if (snapshot) { shown.seat = null; body.fears(dt, ctx); body.wards(ctx); body.room(dt, ctx, new Map()); const e = snapshot.soldiers, p = shown.position; let near = 26; shown.threat = null; for (let i = 0; i < e.count; i++) { const d = Math.hypot(e.x[i] - p[0], e.z[i] - p[2]); if (e.anim[i] !== DEATH && d < near) { near = d; shown.threat = [e.x[i], e.y[i] + 1.6, e.z[i]]; } } }
    const on = !off && body.stands(dt, ctx); if (on) body.onDeck(() => a.update(dt, shown, null, null)); else a.update(dt, shown, world, null);
    const pose = course.poseAt(body.bed >= 0 ? body.bed : course.piece('truck'), state.clock - 1 + alpha), yaw = a.yaw - (on ? body.heads : 0), C = Math.cos(yaw), S = Math.sin(yaw), P = a.pose.p, base = on ? body.place.toArray() : [...shown.position], here = toLocal(pose, shown.position);
    const W = (b: number) => { const w = [base[0] + P[b * 3] * C + P[b * 3 + 2] * S, base[1] + P[b * 3 + 1], base[2] + P[b * 3 + 2] * C - P[b * 3] * S]; return on ? w : toLocal(pose, w as any); };
    const mid = (x: number, y: number) => W(x).map((v, i) => (v + W(y)[i]) / 2), H = mid(B.thighL, B.thighR), N = W(B.neck), knee = (b: number) => { const h = W(b), m = W(b + 1), f = W(b + 2), x = m.map((v, i) => v - h[i]), y = f.map((v, i) => v - m[i]); return Math.acos(Math.min(1, (x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) / Math.hypot(...x) / Math.hypot(...y))) * deg; };
    return { t, on, does: state.stunt?.kind, down: [...a.going.down], balls: [W(B.footL + 1), W(B.footR + 1)], lean: Math.atan2(Math.hypot(N[0] - H[0], N[2] - H[2]), N[1] - H[1]) * deg, hips: H[1] - here[1], feet: [B.footL, B.footR].map((b) => W(b).map((v, i) => v - here[i])), knees: [knee(B.thighL), knee(B.thighR)], pull: Math.hypot(...a.deck.pull), at: here, through: on ? Math.max(0, ...[B.footL, B.footR].flatMap((b) => { const f = W(b), t = W(b + 1), l = Math.max(0.1, Math.hypot(t[0] - f[0], t[2] - f[2])), u = [(t[0] - f[0]) / l, (t[2] - f[2]) / l], w = a.deck.walls; return [[f[0] - u[0] * 0.07, f[2] - u[1] * 0.07], [t[0] + u[0] * 0.09, t[2] + u[1] * 0.09]].flatMap(([x, z]) => [w[0] - x, x - w[1], w[2] - z, z - w[3]]); })) : 0 };
  } };
}
/** He stands on the bed while the truck drives up through the garage, eighteen seconds. `off`: he comes onto it from beside it and leaves it again, three seconds. `late`: every third picture comes before the simulation has answered, and is drawn for the end of the tick, as in core/game.ts. */
export async function aboard(rate = 60, off = false, at: [number, number, number] = [-0.4, 0.72, 2.2], looks = 0, holds = false, late = false): Promise<Row[]> {
  const had = gait.on; gait.on = true; const course = new Course(garage), truck = course.piece('truck'), start = 30; for (const id of ['truck', 'bed']) course.state.starts[course.piece(id)] = start;
  const m = man(), rows: Row[] = [], state: any = { id: 0, weapon: 'carbine', stance: 'stand', health: 100, velocity: [0, 0, 0], position: [0, 0, 0], motion: newMotion(), vehicle: null, aiming: false }, long = off ? 5 : 18, spot = (tick: number) => toWorld(course.pose(truck, tick), at);
  for (let k = 1; k < long * rate; k++) {
    const t = k / rate, tick = start + 60 + Math.floor(t * 30) + 1, alpha = t * 30 - Math.floor(t * 30), on = !off || (t > 1.5 && t < 3.5); state.clock = course.now = tick; const from = spot(tick - 1), to = spot(tick), rise = on ? 0 : off ? 2.4 : 0;
    m.shown.position = from.map((v, i) => v + (to[i] - v) * alpha + (i === 1 ? rise : 0)); state.position = to.map((v, i) => v + (i === 1 ? rise : 0)); const p = course.poseAt(truck, tick - 1 + alpha); m.shown.yaw = Math.atan2(p.r[6], p.r[8]) + looks + 0.4 * Math.sin(t); state.stance = on ? 'stand' : 'air'; /* Both hands on the truck, as before the leap. */ state.stunt = holds && t > 4 && t < 8 ? { kind: 'climb', on: garage.lines!.findIndex((l) => l.id === 'grip0'), u: 0.3, t: 0, n: 0, face: 0 } : undefined;
    rows.push(m.draw(t, 1 / rate, state, course, late && k % 3 === 0 ? 1 : alpha, null));
  }
  gait.on = had; return rows;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
const arg = process.argv, rate = Number(arg[arg.indexOf('--rate') + 1]) || 60, off = arg.includes('--off'), { Player } = await import('../../../src/lab/session.ts'), { levelFor } = await import('../../lab/level.ts'); gait.on = true;
const rec = JSON.parse(readFileSync(arg[2], 'utf8')), play = new Player(rec, (await levelFor(rec.recipe.mission))()) as any;
const { a, body, shown, draw } = man(), rows: Row[] = [];
const copy = (s: any) => ({ ...s, players: structuredClone(s.players) }); let old = copy(play.next().snapshot), now = old, tick = 1; const game = play.session?.game ?? play.game ?? Object.values(play).map((o: any) => o?.game).find(Boolean);
for (let k = 1; tick < rec.ticks - 1; k++) {
  const t = k / rate; while (tick < t * 30 + 1 && tick < rec.ticks - 1) { old = now; const { snapshot, events } = play.next(); now = copy(snapshot); tick++; for (const e of events) if (e.type === 'explosion') body.event(e); }
  const p = now.players[0], q = old.players[0], u = Math.min(1, Math.max(0, t * 30 + 1 - (tick - 1))), course = game.world.course;
  shown.state = p; for (let i = 0; i < 3; i++) shown.position[i] = q.position[i] + (p.position[i] - q.position[i]) * u; shown.yaw = q.yaw + Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw)) * u; shown.pitch = p.pitch; shown.zoom = p.aiming ? 1 : 0;
  rows.push(draw(t, 1 / rate, p, course, arg.includes('--late') && k % 3 === 0 ? 1 : u, game.world, off, now));
}
const rides = rows.filter((r) => off ? r.t > 3 && r.t < 40 : r.on), f = (v: number, n = 0) => v.toFixed(n).padStart(5), part = (v: number[], q: number) => [...v].sort((x, y) => x - y)[Math.floor((v.length - 1) * q)];
if (arg.includes('--rows')) for (const r of rows.filter((_, i) => i % Math.round(rate / (Number(process.env.PER) || 5)) === 0)) console.log(f(r.t, 1), r.on ? 'floor' : '     ', (r.does ?? '').padEnd(6), 'at', r.at.map((v) => f(v, 1)).join(''), 'pull', f(r.pull, 1), 'lean', f(r.lean), 'hips', f(r.hips * 100), 'feet', r.feet.map((x) => x.map((v) => f(v * 100)).join('')).join(' |'), 'knees', r.knees.map((v) => f(v)).join(''));
if (arg.includes('--slips')) { const { stances, tell } = await import('./slips.ts'); tell('the recorded ride', stances(rows.map((r) => ({ ...r, down: r.down.map((d) => d && r.on), spots: r.balls })))); }
const far = rides.flatMap((r) => r.feet.map((x) => Math.hypot(x[0], x[2]))), lean = rides.map((r) => r.lean), apart = rides.map((r) => Math.hypot(r.feet[0][0] - r.feet[1][0], r.feet[0][2] - r.feet[1][2])), step = rides.slice(1).flatMap((r, i) => r.t - rides[i].t < 0.08 ? r.feet.map((x, n) => Math.hypot(...x.map((v, j) => v + r.at[j] - rides[i].feet[n][j] - rides[i].at[j])) * rate) : []);
const out = rides.filter((r) => r.through > 0.005); console.log(`a shoe through the boards: ${(out.length / rate).toFixed(2)} s, most ${f(part(rides.map((r) => r.through), 1) * 100)} cm`);
console.log(`${rides.length / rate | 0} s; from his place, cm: half ${f(part(far, 0.5) * 100)}, most ${f(part(far, 1) * 100)}; trunk bows: half ${f(part(lean, 0.5))}, 95 % ${f(part(lean, 0.95))}, most ${f(part(lean, 1))}; hips lowest ${f(part(rides.map((r) => r.hips), 0) * 100)}; ankles apart: least ${f(part(apart, 0) * 100)}, 5 % ${f(part(apart, 0.05) * 100)}; ankles over the floor of the bed, m/s: half ${f(part(step, 0.5), 2)}, 95 % ${f(part(step, 0.95), 2)}, most ${f(part(step, 1), 1)}`);
}
