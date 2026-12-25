// The same sixteen men of each contingent against the same player on the same ground: open, with a dozen low walls.
// He stands for two seconds, then shoots like most people do; after twelve he goes behind a wall if asked to.
// What can be counted about how they fight, for tests/sim/manner.test.ts and `npm run lab -- armies`.
import { ANIMS } from '../../src/shared/constants.ts';
import { Button as B, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { Game, type Contingent } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

export const NAMES: Contingent[] = ['pilgrims', 'redBoar', 'orsola', 'guild', 'lantern', 'household'];
export interface Numbers {
  /** Mean metres between him and them. */
  distance: number;
  /** Shares of their time, 0 to 1. */
  hiding: number; charging: number; circling: number; retreating: number; standing: number; praying: number; shouting: number; working: number; inLine: number;
  /** Seconds to the first blow or missile that was begun, or the length of the clip. */
  firstBlow: number; firstThrow: number;
  /** Health he lost, men who fell, seconds. */
  lost: number; fell: number; seconds: number;
}
export interface Setting { from?: number; to?: number; shoots?: boolean; hides?: number; officerFalls?: number; halfFalls?: number; seed?: number; difficulty?: 'easy' | 'regular' | 'hard' }
const A = (name: string) => (ANIMS as readonly string[]).indexOf(name);
const PRAY = A('pray'), SHOUT = new Set([A('shout'), A('cheer')]), WORK = new Set([A('point'), A('throw')]);

export function clash(contingent: Contingent | undefined, { from = 0, to = 10, shoots = true, hides, officerFalls, halfFalls, seed = 1, difficulty }: Setting = {}, each?: (g: Game, second: number) => void): Numbers {
  const units: [UnitId, number][] = [['manAtArms', 5], ['spearman', 4], ['levy', 6], ['sergeant', 1]],
    turn = seed * 1.7,
    at = (x: number, z: number): Vec3 => [x * Math.cos(turn) + z * Math.sin(turn), 0, -x * Math.sin(turn) + z * Math.cos(turn)];
  const low = Array.from({ length: 14 }, (_, n) => { const [x, , z] = at(((n * 37) % 41) - 20, -9 - ((n * 23) % 19)); return wall([x, 0.7, z], [1.3, 0.7, 0.2], { health: 1e9, yaw: turn + n }); }),
    // His own, behind him.
    own = at(0, 3), shelter = wall([own[0], 1.4, own[2]], [2.2, 1.4, 0.2], { health: 1e9, yaw: turn });
  let row = 0;
  const g = new Game({ ...config(seed), ...(difficulty && { difficulty }) }, {
    capacity: 60,
    buildings: [building(...low, shelter)],
    mission: arena({ weapons: ['carbine'], setup: units.map(([unit, count]) => { const [x, y, z] = at(0, -23 - row++ * 1.4); return { spawn: { unit, count, at: [x, y, z] as Vec3, fixed: true, yaw: turn + Math.PI, group: 'men', ...(contingent && { contingent }) } }; }) }),
  });
  const p = g.s.players[0], f = g.s.kit[0].frame, a = g.s.army, b = a.view, sum = { distance: 0, hiding: 0, charging: 0, circling: 0, retreating: 0, standing: 0, praying: 0, shouting: 0, working: 0, inLine: 0 },
    last = new Float64Array(b.count * 2), out: Numbers = { ...sum, firstBlow: to, firstThrow: to, lost: 0, fell: 0, seconds: to - from };
  let n = 0, frames = 0, line = 0, target = -1;
  for (let t = 0; t < to * 30; t++) {
    const second = t / 30;
    p.health = 100; p.reserve = 120;
    f.moveX = f.moveY = f.buttons = 0;
    if (hides !== undefined && second >= hides) { const q = at(0, 4.2); p.position = [q[0], 0, q[2]]; p.velocity = [0, 0, 0]; }
    else if (shoots && second > 2) {
      // One after another, in short bursts, and not all of them hit.
      if (target < 0 || !(a.hp[target] > 0) || t % 60 === 0) { target = -1; let best = Infinity; for (let i = 0; i < b.count; i++) { const d = a.hp[i] > 0 && !g.world.covered(p.position[0], 1.5, p.position[2], b.x[i], b.y[i] + 1.2, b.z[i]) ? Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2]) : Infinity; if (d < best) { best = d; target = i; } } }
      if (target >= 0) { const dx = b.x[target] - p.position[0], dz = b.z[target] - p.position[2], d = Math.hypot(dx, dz); f.yaw = Math.atan2(-dx, -dz) + Math.sin(t * 0.37 + seed) * 0.03; f.pitch = Math.atan2(b.y[target] + 1.15 - p.position[1] - 1.55, d); f.buttons = B.aim | (t % 45 < 4 && !p.reloading ? B.fire : 0) | (p.ammo === 0 ? B.reload : 0); }
    }
    if (officerFalls !== undefined && Math.round(officerFalls * 30) === t) kill(g, (i) => i === 15);
    if (halfFalls !== undefined && Math.round(halfFalls * 30) === t) kill(g, (i) => i < 15 && i % 2 === 0);
    g.tick();
    each?.(g, second);
    for (const e of g.events) { if (e.type === 'playerHurt' && second >= from) out.lost += e.amount; if (e.type === 'projectile') out.firstThrow = Math.min(out.firstThrow, second); if (e.type === 'soldierDeath' && second >= from) out.fell++; }
    for (let i = 0; i < b.count; i++) if (a.wind[i] && a.hp[i] > 0 && !a.hurl[i]) out.firstBlow = Math.min(out.firstBlow, second);
    if (second < from) { for (let i = 0; i < b.count; i++) { last[i * 2] = b.x[i]; last[i * 2 + 1] = b.z[i]; } continue; }
    // How well they stand side by side: how little their distances from him differ.
    const deep: number[] = [];
    for (let i = 0; i < b.count; i++) {
      const dx = p.position[0] - b.x[i], dz = p.position[2] - b.z[i], d = Math.max(0.1, Math.hypot(dx, dz)), vx = (b.x[i] - last[i * 2]) * 30, vz = (b.z[i] - last[i * 2 + 1]) * 30;
      last[i * 2] = b.x[i]; last[i * 2 + 1] = b.z[i];
      // Whoever has been sent in to strike (drive.ts) does what all do who strike. This is about the others, whom manner.ts leads.
      if (!(a.hp[i] > 0) || a.sent[i]) continue;
      const ahead = (vx * dx + vz * dz) / d, aside = Math.abs(vx * dz - vz * dx) / d, anim = b.anim[i];
      n++; sum.distance += d; deep.push(d);
      if (g.world.covered(p.position[0], p.position[1] + 1.5, p.position[2], b.x[i], b.y[i] + 0.9, b.z[i])) sum.hiding++;
      if (ahead > 2.4) sum.charging++; else if (ahead < -1.2) sum.retreating++;
      if (aside > 2.2) sum.circling++;
      if (Math.hypot(vx, vz) < 0.25) sum.standing++;
      if (anim === PRAY) sum.praying++; else if (SHOUT.has(anim)) sum.shouting++; else if (WORK.has(anim)) sum.working++;
    }
    if (deep.length > 2) { deep.sort((x, y) => x - y); const cut = deep.slice(0, Math.ceil(deep.length * 0.75)); if (cut.at(-1)! - cut[0] < 2.6) line++; }
    frames++;
  }
  for (const key of Object.keys(sum) as (keyof typeof sum)[]) out[key] = sum[key] / Math.max(1, n);
  out.inLine = line / Math.max(1, frames);
  return out;
}
/** They fall where they stand, in the middle of the next tick, so that the others hear it. */
function kill(g: Game, which: (i: number) => boolean) {
  const a = g.s.army, settle = g.world.settle;
  g.world.settle = () => { g.world.settle = settle; for (let i = 0; i < a.view.count; i++) if (which(i) && a.hp[i] > 0) fall(g, i); };
  g.s.falls.push({ at: g.s.time + 1, building: 0, panels: [], seed: 0 });
}
import { wound } from '../../src/sim/combat.ts';
const fall = (g: Game, i: number) => wound(g, i, 1e6, [0, 0, 1], 'bullet');

const KEYS = ['distance', 'hiding', 'charging', 'circling', 'retreating', 'standing', 'praying', 'shouting', 'working', 'inLine', 'firstBlow', 'firstThrow'] as const;
export const mean = (list: Numbers[]): Numbers => Object.fromEntries(Object.keys(list[0]).map((k) => [k, list.reduce((n, x) => n + x[k as keyof Numbers], 0) / list.length])) as unknown as Numbers;
/** What an eye can tell apart: each number in steps that one would notice. */
const STEP: Record<(typeof KEYS)[number], number> = { distance: 5, hiding: 0.25, charging: 0.2, circling: 0.2, retreating: 0.15, standing: 0.25, praying: 0.15, shouting: 0.15, working: 0.15, inLine: 0.3, firstBlow: 4, firstThrow: 4 };
export const apart = (x: Numbers, y: Numbers) => Math.sqrt(KEYS.reduce((n, k) => n + Math.min(3, Math.abs(x[k] - y[k]) / STEP[k]) ** 2, 0));
/** Learns what each looks like from some fights and names the others. Share of those it gets right, and who is taken for whom. */
export function told(setting: Setting = {}, learn = 3, ask = 5) {
  const known = NAMES.map((name) => mean(Array.from({ length: learn }, (_, n) => clash(name, { ...setting, seed: 101 + n })))), taken: Record<string, number> = {};
  let right = 0;
  for (const name of NAMES) for (let n = 0; n < ask; n++) {
    const x = clash(name, { ...setting, seed: n + 1 }), guess = NAMES[known.map((k) => apart(x, k)).reduce((best, d, i, all) => (d < all[best] ? i : best), 0)];
    if (guess === name) right++; else taken[`${name} for ${guess}`] = (taken[`${name} for ${guess}`] ?? 0) + 1;
  }
  return { share: right / (NAMES.length * ask), taken };
}
export const table = (rows: Record<string, Numbers>) => { const names = Object.keys(rows), wide = Math.max(12, ...names.map((n) => n.length + 2)); return [''.padEnd(26) + names.map((n) => n.padStart(wide)).join(''), ...([['metres from him', 'distance', 1], ['out of his sight', 'hiding', 0], ['running at him', 'charging', 0], ['running round him', 'circling', 0], ['going back', 'retreating', 0], ['standing still', 'standing', 0], ['on their knees, praying', 'praying', 0], ['shouting', 'shouting', 0], ['pointing, throwing', 'working', 0], ['in one line', 'inLine', 0], ['seconds to the first blow', 'firstBlow', 1], ['seconds to the first throw', 'firstThrow', 1], ['health he lost', 'lost', 1], ['of them fell', 'fell', 1]] as [string, keyof Numbers, number][]).map(([label, key, digits]) => label.padEnd(26) + names.map((n) => (digits ? rows[n][key].toFixed(1) : `${Math.round(rows[n][key] * 100)}%`).padStart(wide)).join(''))].join('\n'); };

if (process.argv[1]?.endsWith('manners.ts')) {
  const rows: Record<string, Numbers> = {};
  for (const [name, setting] of [['first ten seconds', {}], ['ten to thirty', { from: 10, to: 30 }]] as [string, Setting][]) {
    for (const who of [undefined, ...NAMES]) rows[who ?? 'none'] = mean([1, 2, 3, 4].map((seed) => clash(who, { ...setting, seed })));
    console.log(`\n${name}\n${table(rows)}`);
  }
  const { share, taken } = told();
  console.log(`\nTold apart after ten seconds: ${Math.round(share * 100)}%`, taken);
}
