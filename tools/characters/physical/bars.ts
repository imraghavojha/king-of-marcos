// The critic's five changes as numbers (reports/critique/physical-2.md). Many random blows through the course; per kind the numbers that were asked for.
// Used by bars.mjs (tables) and by tests/characters/bars.test.ts (they may not creep back).
import { Body } from '../../../src/client/characters/physical/body.ts';
import { closest, type Thing } from '../../../src/client/characters/physical/ground.ts';
import { J, P } from '../../../src/client/characters/physical/parts.ts';
import { run, SCENES, type Scene } from './course.ts';

export type Kind = 'throw' | 'throw-run' | 'dead' | 'push' | 'wall' | 'run' | 'man';
export type Row = Record<string, number | string>;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), deg = 180 / Math.PI;
const wall = (u: number, w: number, d: number): Thing => ({ kind: 'wall', x: u * d, y: 1.3, z: w * d, hx: u ? 0.12 : 3, hy: 1.3, hz: u ? 3 : 0.12, yaw: 0, vx: 0, vz: 0 });
export async function bars(what: Kind, n: number, seed = 1, folder = 'assets/built/characters/players', only = -1): Promise<Row[]> {
  const runs = what === 'throw-run', kind = runs ? 'throw' : what;
  let k = 11 + 137 * seed; const r = () => (k = (k * 16807) % 2147483647) / 2147483647, rows: Row[] = [], show = Body.prototype.show;
  for (let i = 0; i < n; i++) {
    const a = runs ? Math.PI + (i / Math.max(1, n - 1) - 0.5) * 1.6 : (i + r()) / n * 2 * Math.PI, c = [r(), r(), r()], at = runs ? 1 : 0.6; let speed = 0, scene: Scene; const view: [number, number, number] = [1.35, 0.14, 4.4];
    if (kind === 'throw') { speed = runs ? 3 + 0.8 * c[0] : 4.2 + 2.2 * c[0]; const push: [number, number, number] = [Math.sin(a) * speed, 0.5 + c[1] * 0.5, Math.cos(a) * speed]; scene = { title: '', seconds: runs ? 3 : 2.6, view, ...(runs ? { start: [0, 0, 5] as [number, number, number], go: [[0, 0, 1], [at, 0, 0]] as Scene['go'] } : {}), blows: [[at, { kind: 'shove', part: 'torso', push }, { reel: speed * 0.75, floored: 26 + Math.floor(c[2] * 16), metres: speed * 0.15 }]] }; }
    else if (kind === 'dead') { speed = 0.8 + 1.8 * c[0]; const part = (['torso', 'torso', 'legL', 'head', 'armR'] as const)[i % 5]; scene = { title: '', seconds: 3.6, view, go: i % 3 === 2 ? [[0, 0, 1]] : undefined, blows: [[at, { kind: 'shot', part, push: [Math.sin(a) * speed, 0, Math.cos(a) * speed], hard: 1 }, { reel: speed * 0.8, dead: true, floored: 9999 }]] }; }
    else if (kind === 'push') { speed = i % 3 === 2 ? 4.6 + 0.7 * c[0] : 2 + 1.6 * c[0]; /* light, shield; every third a horse */ scene = { title: '', seconds: 2.8, view, blows: [[at, { kind: 'shove', part: 'torso', push: [Math.sin(a) * speed, 0, Math.cos(a) * speed] }, { caught: true }]] }; }
    else if (kind === 'wall') { const s = i % 4, u = [0, 1, 0, -1][s], w = [-1, 0, 1, 0][s]; speed = 2.2 + 1.6 * c[0]; const d = [1.0, 0.9, 0.95, 0.9][s] + 0.25 * c[1]; scene = { title: '', seconds: 2.8, view, things: () => [wall(u, w, d)], blows: [[at, { kind: 'shove', part: 'torso', push: [u * speed, 0, w * speed] }, { caught: true }]] }; }
    else if (kind === 'run') scene = { ...SCENES[['run-wall', 'run-wall-shoulder', 'sprint-wall'][i % 3]] };
    else { speed = 1; scene = { ...SCENES[['meet-man', 'meet-man-left', 'meet-man-sprint'][i % 3]] }; }
    if (only >= 0 && only !== i) continue;
    // ---- what the picture shows, 60 times a second
    let t = 0, hit = -1, seat = -1, hands = -1, both = 0, bothMost = 0, turned = 0, back1 = 0, spin = 0, still = -1, limp = -1, top = 0, late = 0, bent = 9, fastHand = 0, chestAt = -1, handAt = -1, give = 0, off = 0, sinks = 0, yaw0 = 0, yawed = 0, up = 0, lag = 0, stretch = 0, planted = 0, spun = 0, steps = 0; const was = new Float32Array(84), lie = [0, 0], from = [0, 0], dir = [Math.sin(a), Math.cos(a)]; let twist = 0, hangs = 0, hung = 0, hungAt = 0, lifts = 0; let had = false, landed = -1, near = 9, far = 0, moves = '', low = 9, body: Body | null = null, away = 0, armFirst = 9;
    const things = scene.things;
    Body.prototype.show = function (this: Body, pose) {
      show.call(this, pose); if (!pose || this.state === 'off' && !had) return; body = this; const { p, q } = this.out, dt = this.dt, B = this as unknown as { power: Float32Array; life: number; parts: { linvel(): { x: number; y: number; z: number } }[] };
      if (hit < 0) { hit = 0; from[0] = p[0]; from[1] = p[2]; yaw0 = yawOf(q); yawed = yaw0; } else t += dt;
      const hips = p[1], y = yawOf(q); let floorHand = 9; for (const j of [J.handL, J.handR]) floorHand = Math.min(floorHand, p[j * 3 + 1]);
      if (seat < 0 && this.state === 'down' && hips < 0.28) { low = floorHand; seat = t; armFirst = hands < 0 ? 9 : t - hands; } if (hands < 0 && floorHand < 0.16) hands = t;
      if (had && this.state === 'up') { const v = wrap(y - yawed) / dt * deg; const swings = this.steps.feet.some((f) => !f.planted); spin = Math.max(spin, Math.abs(v)); if (!swings && Math.abs(v) > spun) spun = Math.abs(v); turned = Math.max(turned, Math.abs(wrap(y - yaw0)) * deg); if (t > 0.95 && t < 1.15) back1 = Math.abs(wrap(y - yaw0)) * deg; } yawed = y;
      if (this.state === 'up') { const [l, m] = this.steps.feet; if (!l.planted && !m.planted) { both += dt; bothMost = Math.max(bothMost, both); } else both = 0; if (t < 0.2 && (l.planted || m.planted)) planted += dt; { const sole = (a: number) => Math.min(p[a * 3 + 1] - 0.075, p[a * 3 + 4] - 0.02); /* as drawn over the flat ground, not as meant, nor against the animator, who may lift him too */ lifts = Math.max(lifts, Math.min(sole(J.footL), sole(J.footR))); if (Math.min(sole(J.footL), sole(J.footR)) > 0.045) { hangs += dt; if (hangs > hung) { hung = hangs; hungAt = t; } } else hangs = 0; } steps = Math.max(steps, this.steps.count); up = Math.max(up, hips - pose.p[1]); lag = Math.max(lag, this.off); }
      if (kind === 'dead') { let s = 0; for (let i = 1; i < 13; i++) s = Math.max(s, strength(this, i)); if (limp < 0 && s < 0.12) limp = t; else if (s >= 0.12) limp = -1; let e = 0; for (const j of [0, 3, 5, 8, 9, 15, 16, 21, 22, 25, 26]) e = Math.max(e, Math.hypot(p[j * 3] - was[j * 3], p[j * 3 + 1] - was[j * 3 + 1], p[j * 3 + 2] - was[j * 3 + 2]) / dt); if (had && !this.frozen) { if (e > 0.25) { still = -1; if (t > 1.4) moves = `${t.toFixed(2)} ${e.toFixed(2)} ${[0, 3, 5, 8, 9, 15, 16, 21, 22, 25, 26].find((j) => Math.abs(Math.hypot(p[j * 3] - was[j * 3], p[j * 3 + 1] - was[j * 3 + 1], p[j * 3 + 2] - was[j * 3 + 2]) / dt - e) < 1e-6)}`; } else if (still < 0) still = t; } if (t > 1.45 && t < 1.55) top = Math.max(p[3 * 3 + 1], p[5 * 3 + 1]); late = Math.max(p[3 * 3 + 1], p[5 * 3 + 1]); }
      if (things) { const w = things(0).find((x) => x.kind === 'wall'); if (w) for (let s = 0; s < 2; s++) { const sh = s ? J.armR : J.armL, h = s ? J.handR : J.handL, arm = Math.hypot(p[h * 3] - p[sh * 3], p[h * 3 + 1] - p[sh * 3 + 1], p[h * 3 + 2] - p[sh * 3 + 2]), g = closest(w, p[h * 3], p[h * 3 + 1], p[h * 3 + 2]).d; const f = closest(w, p[9], p[10], p[11]), trunk = Math.min(f.d, closest(w, p[15], p[16], p[17]).d + 0.06); if (g < 0.115 && handAt < 0) { handAt = t; far = f.d; } if (had) { const u = [0, 1, 2].map((k) => (p[h * 3 + k] - was[h * 3 + k] - p[sh * 3 + k] + was[sh * 3 + k]) / dt); fastHand = Math.max(fastHand, Math.hypot(u[0], u[1], u[2])); } if (g < 0.16) bent = Math.min(bent, arm); if (trunk < near) { near = trunk; chestAt = t; } if (t > chestAt + 0.1) { const v = [(p[0] - was[0]) / dt, (p[2] - was[2]) / dt], n = closest(w, p[0], p[1], p[2]); off = Math.max(off, v[0] * n.nx + v[1] * n.nz); } give = far ? far - near : 0; } }
      if (kind === 'man') { const g = q.subarray(12, 16); twist = Math.max(twist, Math.abs(wrap(yawOf(g) - y)) * deg); for (let s = 0; s < 2; s++) { const sh = s ? J.armR : J.armL, h = s ? J.handR : J.handL; bent = Math.min(bent, Math.hypot(p[h * 3] - p[sh * 3], p[h * 3 + 1] - p[sh * 3 + 1], p[h * 3 + 2] - p[sh * 3 + 2])); } }
      for (let j = 0; j < 28; j++) sinks = Math.max(sinks, -p[j * 3 + 1]); if (this.state === 'down') { lie[0] = p[15] - (p[J.footL * 3] + p[J.footR * 3]) / 2; lie[1] = p[17] - (p[J.footL * 3 + 2] + p[J.footR * 3 + 2]) / 2; if (landed < 0 && t > seat + 0.35 && seat > 0) { landed = Math.acos(Math.max(-1, Math.min(1, Math.abs(lie[0] * dir[0] + lie[1] * dir[1]) / (Math.hypot(...lie as [number, number]) || 1)))) * deg; away = (p[0] - from[0]) * dir[0] + (p[2] - from[1]) * dir[1]; } }
      was.set(p.subarray(0, 84)); had = true; void stretch;
    };
    try { SCENES.__bar = scene; const o = await run('__bar', 'b', { folder, seed: i + 1, trace: !!process.env.TRACE }); const f = (x: number, d = 2) => +x.toFixed(d), base: Row = { to: `${(a * deg).toFixed(0)}° ${speed.toFixed(1)}`, jump: o.row['jump cm'] as number, jumps: `${o.row.joint} ${o.row.at}` };
      if (process.env.LOG) console.log(i, (body as Body | null)?.log.map((l) => `${l.t.toFixed(2)} ${l.what}`).join('; '));
      rows.push(kind === 'throw' ? { ...base, seat: f(seat), 'arms first': f(armFirst), 'hand at seat': f(low), 'off the way': f(landed, 0), went: f(away), steps, lag: f(lag) } : kind === 'dead' ? { ...base, limp: f(limp), still: f(still), 'at 1.5': f(top), end: f(late), seat: f(seat), moves } : kind === 'push' ? { ...base, both: f(bothMost), air: f(hung), 'air at': f(hungAt), 'air cm': f(lifts * 100, 0), up: f(up * 100, 1), spin: f(spin, 0), 'spin standing': f(spun, 0), turned: f(turned, 0), 'turned at 1 s': f(back1, 0), steps, lag: f(lag), '': 0 } : kind === 'man' ? { ...base, twist: f(twist, 0), arm: f(bent), steps } : { ...base, job: ((body as Body | null)?.hands ?? []).map((x) => x.job).join(),palm: f(handAt), trunk: f(chestAt), before: f(chestAt - handAt), fast: f(fastHand, 1), arm: f(bent), give: f(give), near: f(near), off: f(off), steps }); }
    finally { Body.prototype.show = show; }
  }
  return rows;
}
/** Which way his hips face. */
function yawOf(q: Float32Array) { const [x, y, z, w] = q; const fx = -(2 * (x * z + y * w)), fz = -(1 - 2 * (x * x + y * y)); return Math.atan2(-fx, -fz); }
/** The strength a muscle has now, 0 to 1. */
const strength = (b: Body, i: number) => b.effort[i];
void P;
export const table = (rows: Row[]) => { const keys = Object.keys(rows[0]).filter((k) => typeof rows[0][k] === 'number'); return Object.fromEntries(keys.map((k) => { const v = rows.map((r) => r[k] as number).sort((a, b) => a - b); return [k, `${v[0]} · ${v[v.length >> 1]} · ${v[v.length - 1]}`]; })); };
