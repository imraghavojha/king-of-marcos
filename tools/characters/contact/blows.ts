// Does the weapon that hurts a player reach him in the picture? People play a mission; of every blow that takes health, the nearest the drawn weapon comes to his drawn body is measured, from three ticks before the wound to eight after it.
// No browser, no graphics chip.   node --experimental-strip-types --no-warnings tools/characters/contact/blows.ts 16 [--seconds 40] [--act id] [--seed 1] [--at x,y,z] [--walk 0.8]
import './asked.ts';
import * as THREE from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { PartFlag } from '../../../src/client/characters/army/outfit.ts';
import { readyEngine } from '../../../src/client/characters/physical/hook.ts';
import { led } from '../../../src/lab/adapter.ts';
import { Session } from '../../../src/lab/session.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import type { Snapshot } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { person } from '../../lab/person.ts';
import { Crew } from './crew.ts';
import { Troop, points } from './troop.ts';

type V = [number, number, number];
/** One blow: gap in metres between weapon and body at its nearest (0: it touches), ticks after the wound when that was, distance of the two men, and how many others stood or fell between them. */
export interface Blow { mission: string; act: string; tick: number; at: V; unit: string; held: string; anim: string; amount: number; gap: number; when: number; apart: number; between: number; speed: number; /** How far towards him the weapon comes from the middle of his own feet, no more than 35 cm beside the line, metres. */ reach: number; /** Where his body is drawn: metres from the middle of the other man's feet to his hips. */ hips: number }
const BEFORE = 3, AFTER = 8, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Metres between two stretches. */
export function between(p: V, p2: V, q: V, q2: V) {
  const d = sub(p2, p), e = sub(q2, q), r = sub(p, q), a = dot(d, d) || 1e-9, b = dot(d, e), c = dot(d, r), f = dot(e, r), g = dot(e, e) || 1e-9, m = a * g - b * b;
  let s = m > 1e-9 ? clamp((b * f - c * g) / m) : 0, t = (b * s + f) / g; if (t < 0 || t > 1) { t = clamp(t); s = clamp((b * t - c) / a); }
  return Math.hypot(r[0] + d[0] * s - e[0] * t, r[1] + d[1] * s - e[1] * t, r[2] + d[2] * s - e[2] * t);
}
/** Joints from and to, and how thick he is there with his clothes, metres. */
const LIMBS = [[B.pelvis, B.neck, 0.17], [B.neck, B.head, 0.11], [B.upperarmL, B.forearmL, 0.06], [B.forearmL, B.handL, 0.05], [B.upperarmR, B.forearmR, 0.06], [B.forearmR, B.handR, 0.05], [B.thighL, B.calfL, 0.09], [B.thighR, B.calfR, 0.09], [B.calfL, B.footL, 0.06], [B.calfR, B.footR, 0.06]] as const;
/** Towards the nearest of them who stands. */
function facing(s: Snapshot, was: readonly number[]): [number, number] {
  const p = s.players[0].position, a = s.soldiers; let best = 1e9, yaw = was[0]; for (let i = 0; i < a.count; i++) { const x = a.x[i] - p[0], z = a.z[i] - p[2], d = x * x + z * z; if (ANIMS[a.anim[i]] !== 'death' && Math.abs(a.y[i] - p[1]) < 2 && d < best) { best = d; yaw = Math.atan2(-x, -z); } } return [yaw, 0];
}
export async function blows(mission: string, { seconds = 40, act, seed = 1, at, walk = 0 }: { seconds?: number; act?: string; seed?: number; /** He stands here and lets them come, instead of a person who keeps away from them. */ at?: V; /** Steps left and right while he stands: seconds one way. */ walk?: number } = {}): Promise<Blow[]> {
  await readyEngine(); const session = new Session({ mission, seed, players: [{ id: 0, character: 'raghav', name: '' }], difficulty: 'regular', ...(act ? { act } : {}) } as never, (await levelFor(mission))()), { game } = session, { world } = game, who = person(game, seed, 0), out: Blow[] = [], open: { blow: Blow; id: number; until: number }[] = [];
  const copy = (s: Snapshot): Snapshot => ({ ...s, players: structuredClone(s.players), vehicles: structuredClone(s.vehicles), soldiers: Object.fromEntries(Object.entries(s.soldiers).map(([k, a]) => [k, ArrayBuffer.isView(a) ? (a as Uint8Array).slice(0, s.soldiers.count) : a])) }) as Snapshot;
  let snap = { tick: 0, players: game.s.players, soldiers: game.s.army.view, vehicles: game.s.vehicles, objective: game.s.objective, props: game.s.props, people: game.s.people, pickups: game.s.pickups } as unknown as Snapshot;
  const chase = new ChaseCamera(), camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), local = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 0], shake() {} };
  const ctx = { renderer: { backend: {} }, scene: new THREE.Scene(), camera, tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [1.5, 0, 0.6] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(''), alpha: 1, snapshot: null, previous: null, local, level: { world, mission: game.mission },
    world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, y: number) => world.groundHeight(x, z, y), raycast: () => null } } as unknown as ClientContext, troop = new Troop(ctx), crew = new Crew();
  const ends = new Map<number, [V, V]>(), HAND: V = [0.52, 1.06, -0.26], far = (a: V, b: V) => Math.hypot(...sub(a, b));
  const weapon = (id: number) => { let e = ends.get(id); if (!e) { const all = points(troop.data, troop.data.parts[id], 30) as V[]; let a = HAND, b = HAND; for (const p of all) if (far(p, HAND) > far(a, HAND)) a = p; for (const p of all) if (far(p, a) > far(b, a)) b = p; ends.set(id, (e = [a, b])); } return e; };
  if (at) session.do({ do: 'teleport', player: 0, to: at } as never); let seq = 0;
  const gaps = new Map<number, number[]>(), until = session.tick + seconds * 30; while (session.tick < until && game.s.objective) {
    const old = copy(snap), health = game.s.players[0].health, look: [number, number] = at ? facing(snap, who.look) : who.look, step = at ? session.step([{ seq: ++seq, moveX: walk ? (Math.floor(session.tick / 30 / walk) % 2 ? 1 : -1) : 0, moveY: 0, yaw: look[0], pitch: 0, buttons: 0, weaponSlot: 0 }] as never, look) : session.step([who.play(led(game, snap))], who.look); snap = step.snapshot; const me = snap.players[0], t = session.tick, S = snap.soldiers; void health;
    [chase.yaw, chase.pitch] = at ? look : who.look; chase.update(1 / 30, me, me.position, world, camera, null); camera.updateMatrixWorld(); Object.assign(local, { state: me, position: [...me.position], yaw: chase.yaw, pitch: chase.pitch, seen: [...me.position], aim: [me.position[0] - Math.sin(chase.yaw) * 20, me.position[1] + 1.45, me.position[2] - Math.cos(chase.yaw) * 20] }); Object.assign(ctx, { snapshot: snap, previous: old });
    for (const e of step.events) { troop.army.event?.(e, ctx); crew.event(e); } troop.army.update(1 / 30, ctx); crew.update(1 / 30, ctx, snap); const body = crew.bodies.get(0)!;
    const limbs = LIMBS.map(([a, b, r]) => [Crew.at(body, a), Crew.at(body, b), r] as const), men = [...troop.men(S.count, S.id)], near = new Map<number, number>(), long = new Map<number, number>(), P0 = me.position;
    for (const m of men) { if (!m.alive || m.beast || m.distance > 12 || far(m.position as V, me.position as V) > 6) continue; const held = m.outfit.heldAt, has = held >= 0 && !(m.outfit.dress[held] & PartFlag.hidden), [a, b] = has ? weapon(m.outfit.parts[held].id).map((p) => troop.at(m.slot, 30, p)) : [troop.at(m.slot, 15), troop.at(m.slot, 16)], sh = m.outfit.shieldAt >= 0 ? troop.at(m.slot, 31) : null;
      let gap = 9; for (const [p, q, r] of limbs) { gap = Math.min(gap, between(a, b, p, q) - r, between(troop.at(m.slot, 15), troop.at(m.slot, 16), p, q) - r - 0.05, between(troop.at(m.slot, 8), troop.at(m.slot, 9), p, q) - r - 0.05); if (sh) gap = Math.min(gap, between(sh, sh, p, q) - r - 0.3); } near.set(m.id, Math.max(0, gap)); const M = m.position, dx = P0[0] - M[0], dz = P0[2] - M[2], d0 = Math.hypot(dx, dz) || 1; let r0 = 0; for (let k = 0; k <= 12; k++) { const q = [0, 1, 2].map((n) => a[n] + ((b[n] - a[n]) * k) / 12), x = q[0] - M[0], z = q[2] - M[2]; if (Math.abs(x * dz - z * dx) / d0 < 0.35 && q[1] > M[1] + 0.1 && q[1] < M[1] + 1.95) r0 = Math.max(r0, (x * dx + z * dz) / d0); } long.set(m.id, r0); }
    for (const [id, g] of near) { const l = gaps.get(id) ?? []; gaps.set(id, l); l.push(g); if (l.length > BEFORE + 1) l.shift(); } for (const id of gaps.keys()) if (!near.has(id)) gaps.delete(id);
    for (const o of open) { const g = near.get(o.id); if (g !== undefined && g < o.blow.gap) { o.blow.gap = g; o.blow.when = t - o.blow.tick; } o.blow.reach = Math.max(o.blow.reach, long.get(o.id) ?? 0); } for (let k = open.length - 1; k >= 0; k--) if (open[k].until <= t) open.splice(k, 1);
    for (const e of step.events) if (e.type === 'playerHurt' && e.player === 0) { const f = e.from as V; let i = -1; for (let k = 0; k < S.count; k++) if (Math.abs(S.x[k] - f[0]) + Math.abs(S.z[k] - f[2]) < 0.35 && Math.abs(S.y[k] + 1.42 - f[1]) < 0.3) i = k; if (i < 0) continue; const id = S.id[i], had = gaps.get(id); if (!had) continue;
      const gap = Math.min(...had), P = me.position as V, d = Math.hypot(S.x[i] - P[0], S.z[i] - P[2]); let n = 0; for (const m of men) { if (m.id === id || m.beast) continue; const low = troop.at(m.slot, 0), high = troop.at(m.slot, 4), x = (low[0] + high[0]) / 2 - f[0], z = (low[2] + high[2]) / 2 - f[2], along = (x * (P[0] - f[0]) + z * (P[2] - f[2])) / d, off = Math.abs(x * (P[2] - f[2]) - z * (P[0] - f[0])) / d; if (along > 0.25 && along < d - 0.25 && off < 0.3 && high[1] > P[1] + 0.9) n++; }
      const m = men.find((q) => q.id === id)!, blow: Blow = { mission, act: game.s.objective?.id ?? '', tick: t, at: [...P] as V, unit: UNITS[S.unit[i]], held: m.outfit.look.held, anim: ANIMS[S.anim[i]], amount: e.amount, gap, when: had.indexOf(gap) - had.length + 1, apart: d, between: n, speed: Math.hypot(me.velocity[0], me.velocity[2]), reach: long.get(id) ?? 0, hips: Math.hypot(Crew.at(body, B.pelvis)[0] - S.x[i], Crew.at(body, B.pelvis)[2] - S.z[i]) }; out.push(blow); open.push({ blow, id, until: t + AFTER }); }
    const p = game.s.players[0]; if (p.health > 0 && p.stance !== 'downed') p.health = 100;
  }
  return out;
}
if (process.argv[1]?.endsWith('contact/blows.ts')) {
  const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(`--${k}`); return i < 0 ? undefined : args.splice(i, 2)[1]; }, seconds = Number(opt('seconds') ?? 40), act = opt('act'), seed = Number(opt('seed') ?? 1), at = opt('at')?.split(',').map(Number) as V | undefined, walk = Number(opt('walk') ?? 0);
  const all = (await Promise.all([blows(args[0], { seconds, act, seed, at, walk })])).flat(); for (const b of all) console.log(`${b.mission} ${b.act} ${b.tick} ${b.unit} ${b.held} ${b.anim} took ${b.amount.toFixed(0)}: gap ${(b.gap * 100).toFixed(0)} cm, ${b.when} ticks after, ${b.apart.toFixed(2)} m apart, ${b.between} between, he goes ${b.speed.toFixed(1)}, weapon comes ${b.reach.toFixed(2)} m, his hips at ${b.hips.toFixed(2)}`);
  console.log(`${all.length} blows, ${all.filter((b) => b.gap > 0.1).length} more than 10 cm short, ${all.filter((b) => b.between).length} through somebody`);
}
