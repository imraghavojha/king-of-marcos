// What stands within 1.5 m of the lens and in the picture, second by second, from midnight to the look back. No GPU needed.
// node --experimental-strip-types --no-warnings docs/handoff/mission-4/lens-dbg.ts [seed] [--each]   (--each: a line for every find)
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { direction } from '../../../src/client/core/aim.ts';
import { guideOf } from '../../../src/lab/adapter.ts';
import { Game } from '../../../src/sim/index.ts';
import { Button as B, type SimEvent, type Vec3 } from '../../../src/shared/types.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { person } from '../../../tools/lab/person.ts';
import { bowl, local } from '../../../content/missions/04-new-year/places.ts';
import { LADDER, TOWER } from '../../../content/missions/04-new-year/moment.ts';
import { Stand } from '../../../src/client/stage/stand.ts';
import { Bowl } from '../../../src/client/stage/bowl/index.ts';
import { Army } from '../../../src/client/characters/army/index.ts';
import { Timeline } from '../../../src/client/stage/score.ts';
import { Build } from '../../../src/client/stage/siege/build.ts';
import { watchtower } from '../../../src/client/stage/bowl/watchtower.ts';
const seed = Number(process.argv[2] ?? 2), each = process.argv.includes('--each'), level = await levelFor('04-new-year');
const g = new Game({ mission: '04-new-year', seed, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
Object.assign(Bowl.prototype, { init() {}, update() {}, reset() {} }); Object.assign(Army.prototype, { async init() {}, update() {}, reset() {} });
g.tick(); g.runtime.act({ weaponsLowered: false }); g.s.players.forEach((p) => { p.position = bowl(2, 38, 0.3); });
for (let k = 0; k < 40; k++) g.tick();
g.s.counters.round = 4; g.s.counters.broken = g.s.time; g.s.counters.cause = 5;
const stand = new Stand(), eye = { x: 0, y: 0, z: 0 }, ctx = { level: { mission: g.mission, world: g.world }, tier: 'high', camera: { position: eye }, alpha: 1, params: new URLSearchParams(), transport: { playerId: 0 } };
await stand.init(ctx as never);
const wood = new Build(1); watchtower(wood); const W = wood as unknown as { pos: number[]; idx: number[] };
/** Metres from `p` to the nearest board of the tower, and where that is. */
function board(p: Vec3): [number, Vec3] {
  let best = 1e9, at: Vec3 = [0, 0, 0];
  const v = (i: number): Vec3 => [W.pos[i * 3], W.pos[i * 3 + 1], W.pos[i * 3 + 2]], sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let t = 0; t < W.idx.length; t += 3) {
    const a = v(W.idx[t]), e = sub(v(W.idx[t + 1]), a), f = sub(v(W.idx[t + 2]), a), d = sub(p, a), ee = dot(e, e), ff = dot(f, f), ef = dot(e, f), de = dot(d, e), df = dot(d, f), D = ee * ff - ef * ef;
    if (D < 1e-12) continue;
    let u = (ff * de - ef * df) / D, w = (ee * df - ef * de) / D;
    if (u < 0 || w < 0 || u + w > 1) { // the nearest of its three edges
      const on = [[Math.min(1, Math.max(0, de / ee)), 0], [0, Math.min(1, Math.max(0, df / ff))]], h = sub(f, e), k = Math.min(1, Math.max(0, dot(sub(d, e), h) / dot(h, h))); on.push([1 - k, k]);
      [u, w] = on.reduce((m, q) => { const l = (x: number[]) => Math.hypot(...d.map((c, i) => c - e[i] * x[0] - f[i] * x[1])); return l(q) < l(m) ? q : m; }) as [number, number];
    }
    const q: Vec3 = [a[0] + e[0] * u + f[0] * w, a[1] + e[1] * u + f[1] * w, a[2] + e[2] * u + f[2] * w], l = Math.hypot(...sub(p, q));
    if (l < best) { best = l; at = q; }
  }
  return [best, at];
}
const who = person(g, seed), cam = new ChaseCamera(), three = { position: { fromArray() {} }, rotation: { set() {} }, fov: 56, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never, time = new Timeline();
const KINDS = ['soldier', 'crowd', 'wood', 'mast', 'load'];
const table = new Map<string, Record<string, number>>(), rows = new Map<number, string[]>();
let last: SimEvent[] = [], snap = g.tick().snapshot;
for (let k = 0; k < 30 * 130 && g.runtime.id; k++) {
  const c = g.s.counters, p = g.s.players[0], up = p.position[1] > LADDER[1] + 9, f = who.play(snap);
  if (!c['tm/midnight']) { const to = up ? bowl(TOWER.x - 6, TOWER.z) : Math.hypot(p.position[0] - LADDER[0], p.position[2] - LADDER[2]) < 1.2 ? bowl(TOWER.x - 3, TOWER.z) : LADDER; Object.assign(f, { yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), moveX: 0, moveY: 1, buttons: B.sprint }); }
  g.input(0, { ...f, seq: k });
  const out = g.tick(); snap = out.snapshot; last = out.events;
  for (const e of last) if (e.type === 'brought') who.brought(e.yaw);
  for (const q of g.s.players) if (q.stance !== 'downed') q.health = 100;
  [cam.yaw, cam.pitch] = who.look; cam.guide = guideOf(g); cam.army = snap.soldiers; cam.others = snap;
  cam.update(1 / 30, p, p.position, g.world, three, null);
  // As in core/game.ts: first the lens, then the stage.
  [eye.x, eye.y, eye.z] = cam.position;
  const fr = time.read(g.mission, snap, last); stand.update(fr, ctx as never, 1 / 30);
  if (!c['tm/midnight'] || g.runtime.id !== 'The tower') { if (c['tm/midnight']) break; continue; }
  const t = (g.s.time - c['tm/midnight']) / 30, step = g.runtime.big || '-', L = cam.position as Vec3, look = direction(cam.yaw, cam.pitch), row = table.get(step) ?? {}; table.set(step, row);
  row.all = (row.all ?? 0) + 1;
  const seen = (q: Vec3) => { const d = [q[0] - L[0], q[1] - L[1], q[2] - L[2]], l = Math.hypot(...d) || 1; return (d[0] * look[0] + d[1] * look[1] + d[2] * look[2]) / l > 0.55 || l < 0.45; };
  const found: string[] = [], hit = (kind: string, d: number, text = '') => { found.push(`${kind} ${d.toFixed(2)}${text}`); };
  for (const [kind, v] of [['soldier', snap.soldiers], ['crowd', (stand as unknown as { view: typeof snap.soldiers }).view]] as const) for (let i = 0; i < v.count; i++) {
    const x = v.x[i], z = v.z[i]; if (Math.hypot(x - L[0], z - L[2]) > 2) continue;
    const flat = v.anim[i] === ANIMS.indexOf('death'), y = Math.min(v.y[i] + (flat ? 0.3 : 1.7), Math.max(v.y[i], L[1])), d = Math.max(0, Math.hypot(x - L[0], y - L[1], z - L[2]) - 0.28);
    if (d < 1.5 && seen([x, y, z])) hit(kind, d, `:${UNITS[v.unit[i]]}${flat ? '/dead' : ''}${kind === 'soldier' ? '/' + g.s.army.groups[g.s.army.group[i]] + '/' + ANIMS[v.anim[i]] : ''}`);
  }
  const run = g.world.course!, pose = run.poseAt(run.piece('tower'), g.s.time), r = pose.r, o = [L[0] - pose.p[0], L[1] - pose.p[1], L[2] - pose.p[2]], [d, at] = board([r[0] * o[0] + r[1] * o[1] + r[2] * o[2], r[3] * o[0] + r[4] * o[1] + r[5] * o[2], r[6] * o[0] + r[7] * o[1] + r[8] * o[2]]);
  if (d < 1.5 && seen(toWorld(pose, at))) hit('wood', d, `@${at.map((q) => q.toFixed(1)).join(',')}`);
  // The mast, from the moment it lets go: a line of 25.4 m, half a metre thick.
  const M = run.piece('mast'); if (run.state.starts[M] > 0) { const q = run.poseAt(M, g.s.time), a = toWorld(q, [0, 0, 0]), b = toWorld(q, [0, 25, 0]), e = b.map((n, i) => n - a[i]), u = Math.min(1, Math.max(0, e.reduce((n, h, i) => n + h * (L[i] - a[i]), 0) / 625)), near = a.map((n, i) => n + e[i] * u) as Vec3, d = Math.hypot(...near.map((n, i) => n - L[i])) - 0.26; if (d < 1.5 && seen(near)) hit('mast', d); }
  for (const l of run.loose(run.piece('tower'), g.s.time)) if (!l.off) { const e = Math.hypot(l.at[0] - L[0], l.at[1] + 0.4 - L[1], l.at[2] - L[2]) - 0.4; if (e < 1.5 && seen([l.at[0], l.at[1] + 0.4, l.at[2]])) hit('load', e); }
  for (const kind of KINDS) if (found.some((q) => q.startsWith(kind))) row[kind] = (row[kind] ?? 0) + 1;
  if (found.length) row.any = (row.any ?? 0) + 1;
  const s = Math.floor(t); if (!rows.has(s)) rows.set(s, [`${step} lens ${local(L).map((q) => q.toFixed(1))} me ${local(p.position).map((q) => q.toFixed(1))} yaw ${((cam.yaw * 57.3) % 360).toFixed(0)}/${(cam.pitch * 57.3).toFixed(0)}`]);
  if (found.length) { const l = rows.get(s)!; l.push(...found.map((q) => q.replace(/ .*?([:@]|$)/, '$1'))); if (each) console.log(t.toFixed(2), found.join('  ')); }
}
for (const [s, [head, ...l]] of rows) { const n = new Map<string, number>(); for (const q of l) { const key = q.includes('@') ? q.replace(/@(.*)/, (_, a) => '@' + a.split(',').map((v: string) => Math.round(Number(v) * 2) / 2).join(',')) : q; n.set(key, (n.get(key) ?? 0) + 1); } console.log(String(s).padStart(3), head, '|', [...n].map(([a, b]) => `${a} x${b}`).join(' ')); }
for (const [step, r] of table) console.log(step.padEnd(10), 'something near in', ((100 * (r.any ?? 0)) / r.all).toFixed(0).padStart(3) + ' %', '  ', KINDS.map((q) => `${q} ${((100 * (r[q] ?? 0)) / r.all).toFixed(0)} %`).join('  '));
