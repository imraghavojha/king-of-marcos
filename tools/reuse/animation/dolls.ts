// Falls: `physical/` beside a plain Rapier ragdoll (src/client/characters/reuse/doll.ts), the same throw, the same pose, the same ground.
//   node --experimental-strip-types tools/reuse/animation/dolls.ts [scene,scene] [--film <folder>]
// He is thrown or shot and stays down: getting up again is no work of a ragdoll and is not compared. DOLL_PULL, DOLL_TIRES, DOLL_LEFT tune the plain one.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { run, SCENES, type Which } from '../../characters/physical/course.ts';
import { closest } from '../../../src/client/characters/physical/ground.ts';
import { J, LIMIT, P, PARENT, PARTS, TURN } from '../../../src/client/characters/physical/parts.ts';
import { DOLL } from '../../../src/client/characters/reuse/doll.ts';
for (const k of ['pull', 'tires', 'left', 'rounds'] as const) { const v = process.env[`DOLL_${k.toUpperCase()}`]; if (v) DOLL[k] = +v; }
const at = process.argv.indexOf('--film'), film = at > 0 ? process.argv[at + 1] : '', only = process.argv[2]?.startsWith('--') ? undefined : process.argv[2]?.split(',');
type Throw = NonNullable<(typeof SCENES)[string]['blows']>[number];
const put = (name: string, from: string, dead: boolean, seconds: number, blow?: (b: Throw) => Throw) => { const s = SCENES[from]; SCENES[name] = { ...s, title: name, seconds, blows: s.blows!.map((b) => { const c = blow ? blow(b) : b; return [c[0], c[1], { ...c[2], caught: undefined, dead, floored: 9999 }] as Throw; }) }; return name; };
const turn = (x: number, z: number) => (b: Throw): Throw => [b[0], { ...b[1], push: [x, b[1].push[1], z] }, b[2]];
const names = [put('dead, falls back', 'dead', true, 4), put('dead, falls forward', 'dead', true, 4, turn(0.3, -1.8)), put('dead, falls aside', 'dead', true, 4, turn(1.8, 0.2)), put('dead at a run', 'run-shot', true, 4.5),
  put('horse, thrown', 'push-horse', false, 4), put('blast at 3 m', 'blast-3', false, 4), put('car', 'car-thrown', false, 4), put('killed by a car', 'car-dead', true, 4), put('down the stairs', 'stairs', false, 5), put('over a low wall', 'over-wall', false, 4), put('off a ledge', 'ledge-back', false, 5)];
delete SCENES['over a low wall'].over; delete SCENES['off a ledge'].over;
const ENDS = [[J.pelvis, J.spine1], [J.spine2, J.neck], [J.neck, J.head], [J.armL, J.foreL], [J.foreL, J.handL], [J.armR, J.foreR], [J.foreR, J.handR], [J.thighL, J.calfL], [J.calfL, J.footL], [J.footL, J.toeL], [J.thighR, J.calfR], [J.calfR, J.footR], [J.footR, J.toeR]], THICK = [0.11, 0.12, 0.1, 0.045, 0.036, 0.045, 0.036, 0.07, 0.05, 0.035, 0.07, 0.05, 0.035];
/** Limbs that hang on each other are always in each other. */ const pairs: [number, number][] = []; for (let a = 0; a < PARTS; a++) for (let b = a + 1; b < PARTS; b++) if (PARENT[a] !== b && PARENT[b] !== a && !(PARENT[a] === PARENT[b]) && !(PARENT[PARENT[b]] === a && b !== P.foreL && b !== P.foreR) && !(a === P.pelvis && (b === P.armL || b === P.armR))) pairs.push([a, b]);
/** Least distance of two segments, by going to and fro between them. */
const gap = (p: number[], q: number[], r: number[], s: number[]) => { let u = 0.5, v = 0.5; const near = (a: number[], b: number[], x: number[]) => { const d = b.map((k, i) => k - a[i]), l = d.reduce((n, k) => n + k * k, 0) || 1; return Math.max(0, Math.min(1, d.reduce((n, k, i) => n + k * (x[i] - a[i]), 0) / l)); }, on = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k); for (let i = 0; i < 12; i++) { v = near(r, s, on(p, q, u)); u = near(p, q, on(r, s, v)); } const a = on(p, q, u), b = on(r, s, v); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
const rows: Record<string, unknown>[] = [];
for (const name of names) { if (only && !only.some((o) => name.includes(o))) continue;
  for (const by of ['b', 'd'] as Which[]) {
    let hit = NaN, down = NaN, still = NaN, deep = 0, wall = 0, over = 0, overAt = '', own = 0, ownFor = 0, far = 0, jump = 0, sum = 0, most = 0, n = 0, high = 0; let last: number[] = [], older: number[] = [];
    const r = await run(name, by, { folder: 'assets/built/characters/players', ...(film && { size: 210, every: 12, cols: 8 }), watch(t, w, ground, things, truth, falls, ms, q) {
      const p: number[] = []; for (let j = 0; j < 28; j++) for (let k = 0; k < 3; k++) p.push(w(j, k)); const was = last, old = older; older = last; last = p; if (!falls) return; if (Number.isNaN(hit)) hit = t; const since = t - hit; n++; sum += ms; most = Math.max(most, n > 3 ? ms : 0);
      const floor = (j: number) => ground.floor(p[j * 3], p[j * 3 + 2], p[j * 3 + 1] + 0.25), hips = p[1] - floor(0); if (Number.isNaN(down) && hips < 0.3) down = since; high = Math.max(high, hips);
      let fast = 0; if (old.length && since > 0.1) for (let j = 0; j < 28; j++) { const v = Math.hypot(p[j * 3] - was[j * 3], p[j * 3 + 1] - was[j * 3 + 1], p[j * 3 + 2] - was[j * 3 + 2]) * 60; fast = Math.max(fast, v); jump = Math.max(jump, Math.hypot(...[0, 1, 2].map((k) => p[j * 3 + k] - 2 * was[j * 3 + k] + old[j * 3 + k]))); } if (fast > 0.08 || since < 0.2) still = NaN; else if (Number.isNaN(still)) still = since;
      for (let j = 0; j < 28; j++) { deep = Math.max(deep, floor(j) - p[j * 3 + 1]); for (const th of things) if (th.kind !== 'car' && Math.abs(p[j * 3 + 1] - th.y) < th.hy) wall = Math.max(wall, -closest(th, p[j * 3], p[j * 3 + 1], p[j * 3 + 2]).d); }
      far = Math.hypot(p[0] - truth[0], p[2] - truth[2]);
      for (let i = 1; i < PARTS; i++) { const a = TURN[PARENT[i]] * 4, b = TURN[i] * 4, ax = -q[a], ay = -q[a + 1], az = -q[a + 2], aw = q[a + 3], bx = q[b], by_ = q[b + 1], bz = q[b + 2], bw = q[b + 3], x = aw * bx + ax * bw + ay * bz - az * by_, y = aw * by_ - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by_ - ay * bx + az * bw, W = aw * bw - ax * bx - ay * by_ - az * bz, s = W < 0 ? -2 : 2; if (i === P.foreL || i === P.foreR) continue; const e = [x, y, z].map((v) => Math.asin(Math.max(-1, Math.min(1, v))) * s); for (let k = 0; k < 3; k++) { const o = Math.max(LIMIT[i][k * 2] - e[k], e[k] - LIMIT[i][k * 2 + 1]) * 57.3; if (since > 0.3 && o > over) { over = o; overAt = `${Object.keys(P)[i]} ${'xyz'[k]}`; } } }
      let worst = 0; const J3 = (j: number) => p.slice(j * 3, j * 3 + 3); for (const [a, b] of pairs) worst = Math.max(worst, THICK[a] + THICK[b] - gap(J3(ENDS[a][0]), J3(ENDS[a][1]), J3(ENDS[b][0]), J3(ENDS[b][1]))); if (since > 0.2) { own = Math.max(own, worst); if (worst > 0.04) ownFor++; }
    } });
    const cm = (v: number) => +(v * 100).toFixed(1); rows.push({ scene: name, by: by === 'b' ? 'ours' : 'plain', 'down s': +down.toFixed(2), 'still s': +still.toFixed(2), 'highest hips m': +high.toFixed(2), 'under ground cm': cm(deep), 'in wall cm': cm(wall), 'past a limit deg': `${over.toFixed(0)} ${overAt}`, 'limb in body cm': cm(own), 'share %': Math.round(ownFor / n * 100), 'jolt cm': cm(jump), 'from the game m': +far.toFixed(2), 'ms': +(sum / n).toFixed(3), 'ms most': +most.toFixed(2) });
    if (film && r.picture) { mkdirSync(film, { recursive: true }); const c = r.picture; spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${c.width}x${c.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${film}/${name.replace(/\W+/g, '-')}-${by === 'b' ? 'ours' : 'plain'}.jpg`], { input: c.pixels }); }
  } }
console.table(rows);
