// A soldier is kicked off his feet by the simulation itself and gets up: what is drawn beside what the game has him do. Nothing is told by hand.
import { spawnSync } from 'node:child_process';
import { PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import type { Crowd } from '../../../src/client/characters/army/crowd.ts';
import { BONES as ALL } from '../../../src/client/characters/army/data.ts';
import { Falls } from '../../../src/client/characters/army/falls.ts';
import { Man, pose as march } from '../../../src/client/characters/army/march.ts';
import { dressUp } from '../../../src/client/characters/army/outfit.ts';
import { ArmyBodies } from '../../../src/client/characters/physical/army.ts';
import { engine } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { lookOf } from '../../../src/shared/look.ts';
import { Button as B, type UnitId } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../../../tests/sim/arenas.ts';
import { lasts, ready } from './course.ts';
import { Picture, sheet } from './picture.ts';
import { army } from './soldiers.ts';

export interface Kicked { who: string; id: number; way: string; /** Seconds after the kick: hips on the ground, begins to rise, the game says up, walks, strikes, head over 1.45 m again, his clips have him alone. */ down: number; rises: number; up: number; walks: number; strikes: number; stands: number; free: number; /** Seconds on one knee without going on. */ knee: number; feet: number; off: number; jump: number; at: number; lost: number }
export async function kicked(unit: UnitId, o: { folder?: string; id?: number; stays?: boolean; sheets?: string; seconds?: number } = {}): Promise<Kicked> {
  const { skin, rig } = await ready(o.folder ?? 'assets/built/characters/players'), d = army(), id = o.id ?? 1;
  const g = new Game(config(3), { mission: arena({ weapons: ['pistol'], setup: [{ spawn: { unit, at: [0, 0, -1.5], fixed: true, count: 1 } }] as never }), capacity: 32 }); let r = g.tick(); g.input(0, { seq: 1, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: B.sprint | B.melee });
  const ctx = { camera: new PerspectiveCamera(), world: { groundHeight: () => 0 }, environment: { wetness: 0 }, params: new URLSearchParams({ body: process.env.BODY ?? '2' }), tier: process.env.TIER ?? 'high', snapshot: r.snapshot } as unknown as ClientContext, drawn = new Float32Array(ALL * 12);
  const crowd = { data: d, budget: { near: 240 }, commands: new Uint32Array(64), setBones: (_: number, rows: Float32Array) => drawn.set(rows), redress() {}, solid: { add: () => true }, alloc: () => -1, hide() {}, outfits: [] as unknown[] } as unknown as Crowd;
  const m = new Man(d, dressUp(d, lookOf(unit, 33)), id, UNITS.indexOf(unit), 33); m.slot = 1; m.distance = 4; crowd.outfits[1] = m.outfit; while (!engine()) await new Promise((q) => setTimeout(q, 5));
  const falls = new Falls(crowd), many = new ArmyBodies(ctx, crowd, falls, () => m), tiles: Picture[] = [], matrix = new Float32Array(80 * 16), last = new Float32Array(84), older = new Float32Array(84); for (let i = 0; i < 14; i++) many.update(0, ctx, 3, 0);
  const out: Kicked = { who: unit, id, way: '-', down: -1, rises: -1, up: -1, walks: -1, strikes: -1, stands: -1, free: -1, knee: 0, feet: -9, off: 0, jump: 0, at: 0, lost: 0 }, copy = () => { const v = structuredClone(g.s.army.view); return v; }; let prev = copy(), now = copy(), kick = -1, time = 3, lay = false, held = -1;
  let due = 0, passed = 0, dt = lasts(0); const told: typeof r.events = [];
  for (let f = 0; passed < (o.seconds ?? 4.6); passed += dt, f++) {
    dt = lasts(f); told.length = 0; for (due += dt; due > 1e-6; due -= 1 / 30) { prev = now; r = g.tick(); told.push(...r.events); g.input(0, { seq: 2 + f, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.s.players[0].health = 100; now = copy(); if (o.stays && out.up >= 0) { now.x[0] = prev.x[0]; now.z[0] = prev.z[0]; now.anim[0] = ANIMS.indexOf('idle'); } /* as if the game had nothing for him to do */ }
    const t = passed - kick; m.sample(now, 0, prev, 0, 1 + due * 30, dt, f === 0); m.seen = f; m.drawn = f - 1; m.unease = 1; for (const e of told) { const b = e.type === 'body' && !e.player ? e : null, k = e.type === 'kick' || e.type === 'tumble' ? e : null; if (k && kick < 0) kick = passed; if (b?.what === 'up' && out.up < 0) out.up = t; if (b) many.event(b, m, time, f - 1); if (k) many.thrown(k, m, time, f - 1); }
    time += dt; if (m.physics) march(many.spare as never, m, 0, ctx, dt, time, f === 0, true, 0); else { march(crowd as never, m, 0, ctx, dt, time, f === 0, true, 0); plain(); } many.update(dt, ctx, time, f); if (!m.physics) plain(); if (kick < 0) continue;
    const s = many.bodies.find((x) => x.man === m), an = ANIMS[m.anim], T = passed - kick, hips = at(0, 1); if (out.down < 0 && hips < 0.32) { out.down = T; } if (hips < 0.4) lay = true; if (s && s.up.time >= 0) { if (out.rises < 0) { out.rises = T; out.way = s.up.way; } if (s.up.time === held) out.knee += dt; held = s.up.time; }
    if (out.up >= 0 && out.walks < 0 && Math.hypot(m.vx, m.vz) > 0.7) out.walks = T; if (out.up >= 0 && out.strikes < 0 && /attack|thrust|shoot/.test(an)) out.strikes = T; if (lay && out.stands < 0 && at(J.head, 1) > 1.45 * m.outfit.look.height) out.stands = T; if (lay && out.free < 0 && !m.physics) out.free = T;
    if (s) { out.feet = Math.max(out.feet, at(J.footL, 1) - hips, at(J.footR, 1) - hips); out.off = Math.max(out.off, Math.hypot(at(0, 0) - m.position[0], at(0, 2) - m.position[2])); }
    let e = 0; for (let j = 0; j < 28; j++) for (let a = 0; a < 3; a++) { const v = at(j, a), i = j * 3 + a; e = Math.max(e, Math.abs(v - 2 * last[i] + older[i])); older[i] = last[i]; last[i] = v; } if (T > 0.1 && e > out.jump) { out.jump = e; out.at = T; }
    if (o.sheets && f % 6 === 0) { const pic = new Picture(170, 150, [m.position[0], 0.75, m.position[2]], [1.2, 0.14, 4]); pic.floor(() => 0, m.position[0], m.position[2], 4); for (let i = 0; i < ALL; i++) { for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++) matrix[i * 16 + c * 4 + a] = drawn[i * 12 + a * 4 + c]; matrix[i * 16 + 15] = 1; } for (let i = 28; i < rig.parent.length; i++) { let b = i; while (b >= 28) b = rig.parent[b]; matrix.copyWithin(i * 16, b * 16, b * 16 + 16); } pic.skin(skin, matrix, [0, 0, 0], 0); tiles.push(pic); }
  }
  function at(j: number, a: number) { const R = falls.rig.rest[j], n = j * 12 + a * 4; return drawn[n] * R.x + drawn[n + 1] * R.y + drawn[n + 2] * R.z + drawn[n + 3]; }
  function plain() { falls.rig.sample(m, time); const h = m.outfit.look.height; for (let i = 0; i < ALL; i++) { const { x, y, z, w } = falls.rig.q[i], p = falls.rig.p[i], R = falls.rig.rest[i], n = i * 12, k = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], P = [p.x, p.y, p.z]; for (let a = 0; a < 3; a++) { const [A, C, D] = [k[a * 3] * h, k[a * 3 + 1] * h, k[a * 3 + 2] * h]; drawn[n + a * 4] = A; drawn[n + a * 4 + 1] = C; drawn[n + a * 4 + 2] = D; drawn[n + a * 4 + 3] = P[a] - A * R.x - C * R.y - D * R.z; } } }
  if (o.sheets) { const p = sheet(tiles, 12); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${p.width}x${p.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${o.sheets}/kicked-${unit}-${id}${o.stays ? '-stays' : ''}.jpg`], { input: p.pixels }); }
  out.lost = many.lost; for (const k of ['down', 'rises', 'up', 'walks', 'strikes', 'stands', 'free', 'knee', 'feet', 'off', 'jump', 'at'] as const) out[k] = +out[k].toFixed(2); return out;
}
