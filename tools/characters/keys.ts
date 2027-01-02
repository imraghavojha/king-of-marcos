// The keys of a film of tools/play, without a graphics chip: the real game plays them, the real Body draws him, and every tick says what his shoes, hands and place do.
// What a reviewer saw in a picture is found here as a number, before and after a repair.
// node --experimental-strip-types --no-warnings tools/characters/keys.ts <mission> [act] --at x,y,z [--yaw r] --keys "w 1; w+shift 0.5 turn 90 0" [--from 2 --to 4] [--players 2] [--hold brick]
import './contact/asked.ts';
import * as THREE from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { B } from '../../src/client/characters/players/data.ts';
import { readyEngine } from '../../src/client/characters/physical/hook.ts';
import type { Body } from '../../src/client/characters/players/index.ts';
import { inventory } from '../../src/sim/players.ts';
import { Session } from '../../src/lab/session.ts';
import { Button, type Snapshot, type Vec3, type WeaponId } from '../../src/shared/types.ts';
import { levelFor } from '../lab/level.ts';
// @ts-expect-error a plain script without types
import { read } from '../play/hands.mjs';
import { Crew } from './contact/crew.ts';

type V = [number, number, number];
const KEYS: Record<string, number> = { space: Button.jump, shift: Button.sprint, c: Button.crouch, x: Button.dive, r: Button.reload, f: Button.melee, e: Button.use, g: Button.throwItem, q: Button.swapShoulder, lmb: Button.fire, rmb: Button.aim };
/** One tick: seconds since the first key, the place of the game and its speed, both shoes (toe joint and ankle) and both hands as drawn, metres each shoe went while it was down. */
export interface Row { t: number; keys: string; stance: string; action: string; at: V; v: number; yaw: number; drawn: number; toe: [V, V]; foot: [V, V]; hand: [V, V]; head: V; hips: V; /** Height of the lower of toe and ankle over what is under it. */ up: [number, number]; slid: [number, number]; clip: string; locks: string; held: string | null; reloads: boolean }
export interface Play { mission: string; act?: string; at?: V; yaw?: number; keys: string; players?: number; hold?: string; seed?: number; weapon?: string; each?: (s: Session, tick: number) => void; /** Every picture of him, for who asks more of it than a row tells. */ drawn?: (b: Body, r: Row) => void }

const levels = new Map<string, Awaited<ReturnType<typeof levelFor>>>();
export async function play({ mission, act, at, yaw = 0, keys, players = 1, hold, seed = 1, weapon, each, drawn }: Play): Promise<Row[]> {
  let level = levels.get(mission); if (!level) levels.set(mission, (level = await levelFor(mission))); await readyEngine();
  const names = ['raghav', 'dhruv', 'aadin', 'mohit'], s = new Session({ mission, act, seed, players: names.slice(0, players).map((character, id) => ({ id, character, name: '' })), difficulty: 'regular' } as never, level()), { world } = s.game;
  if (at) s.do({ do: 'teleport', player: 0, to: at } as never); s.do({ do: 'god', on: true } as never); if (weapon) s.game.s.kit[0] = inventory([weapon as WeaponId], yaw); if (weapon) { const p = s.game.s.players[0], k = s.game.s.kit[0]; p.weapon = weapon as WeaponId; p.ammo = k.clips[0]; p.reserve = k.spare[0] = 60; } if (hold) s.do({ do: 'holds', player: 0, what: hold } as never);
  const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), local: Record<string, unknown> = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 0], shake() {} };
  const ctx = { renderer: { backend: {} }, scene: new THREE.Scene(), camera, tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [1.5, 0, 0.6] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(''), alpha: 1, snapshot: null, previous: null, local, level: { world, mission: s.game.mission },
    world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, y: number) => world.groundHeight(x, z, y), raycast: (o: Vec3, d: Vec3, l: number) => (world.ray(...o, ...d, l) >= 0 ? { distance: world.distance, point: [0, 1, 2].map((k) => o[k] + d[k] * world.distance), normal: [0, 1, 0] } : null) } } as unknown as ClientContext;
  const crew = new Crew(), rows: Row[] = []; let snap: Snapshot | null = null, seq = 0, pitch = 0, slot = 0, tick = 0; const SETTLES = 15;
  const step = (names_: string[], first: boolean) => {
    const on = new Set(names_), own0 = s.game.s.players[0]; let buttons = 0; for (const k of names_) buttons |= KEYS[k] ?? 0; slot = 0; if (first) for (const k of names_) if (/^[1-9]$/.test(k)) slot = Number(k);
    each?.(s, tick); const old = snap, out = s.step(s.game.s.players.map((p, i) => ({ seq: ++seq, moveX: i ? 0 : +on.has('d') - +on.has('a'), moveY: i ? 0 : +on.has('w') - +on.has('s'), yaw: i ? p.yaw : yaw, pitch: i ? 0 : pitch, buttons: i ? 0 : buttons, weaponSlot: i ? 0 : slot })) as never); void own0;
    snap = structuredClone(out.snapshot) as Snapshot; const own = snap.players[0], X = -Math.sin(yaw) * Math.cos(pitch), Z = -Math.cos(yaw) * Math.cos(pitch);
    camera.position.set(own.position[0] - X * 2.4 - Z * 0.5, own.position[1] + 1.7, own.position[2] - Z * 2.4 + X * 0.5); camera.lookAt(camera.position.x + X, camera.position.y + Math.sin(pitch), camera.position.z + Z); camera.updateMatrixWorld();
    Object.assign(local, { state: own, position: [...own.position], seen: [...own.position], yaw, pitch, zoom: own.aiming ? 1 : 0, aim: [own.position[0] + X * 20, own.position[1] + 1.45 + Math.sin(pitch) * 20, own.position[2] + Z * 20] }); Object.assign(ctx, { snapshot: snap, previous: old ?? snap });
    for (const e of out.events) crew.event(e); crew.update(1 / 30, ctx, snap); tick++;
  };
  for (let i = 0; i < SETTLES; i++) { step([], false); if (i < 8) await new Promise((r) => setTimeout(r, 2)); }
  let t = 0; for (const o of read(keys) as { keys: string[]; seconds: number; by: [number, number] }[]) {
    const n = Math.max(1, Math.round(o.seconds * 30)); for (let i = 0; i < n; i++) {
      yaw -= (o.by[0] * Math.PI) / 180 / n; pitch = Math.max(-1.3, Math.min(1.3, pitch + (o.by[1] * Math.PI) / 180 / n)); step(o.keys, i === 0); t++;
      const b = crew.bodies.get(0)!, p = snap!.players[0], M = (b.animator as unknown as { mover?: { db?: { take?: { name: string }[] }; locomotionFrame: number; left: { locked: boolean }; right: { locked: boolean } } }).mover, two = (l: number, r: number): [V, V] => [Crew.at(b, l), Crew.at(b, r)], toe = two(B.toeL, B.toeR), foot = two(B.footL, B.footR), last = rows.at(-1);
      const ground = (q: V) => world.groundHeight(q[0], q[2], q[1] + 0.35), up = [0, 1].map((k) => Math.min(toe[k][1] - 0.02 - ground(toe[k]), foot[k][1] - 0.09 - ground(foot[k]))) as [number, number], v3 = Math.hypot(p.velocity[0], p.velocity[2]);
      const slid = [0, 1].map((k) => { if (!last || up[k] > 0.02 || last.up[k] > 0.02) return 0; /* A heel that swings passes 3 to 4 cm over the ground: that one is not down. */ const d = (a: V, c: V) => Math.hypot(a[0] - c[0], a[2] - c[2]); return Math.min(d(toe[k], last.toe[k]), d(foot[k], last.foot[k])); }) as [number, number];
      rows.push({ t: t / 30, keys: o.keys.join('+') || '-', stance: p.stance, action: p.motion?.action ?? '', at: [...p.position] as V, v: v3, yaw: p.yaw, drawn: b.animator.yaw, toe, foot, hand: two(B.handL, B.handR), head: Crew.at(b, B.head), hips: Crew.at(b, B.pelvis), up, slid, clip: M?.db?.take?.[Math.floor(M.locomotionFrame)]?.name ?? '', locks: M ? `${+M.left.locked}${+M.right.locked}` : '', held: p.holding ?? null, reloads: !!p.reloading }); drawn?.(b, rows.at(-1)!);
    }
  }
  return rows;
}
/** Every stretch in which a shoe that is down goes on: where, when, how far. */
export function slides(rows: Row[]) {
  const all: { shoe: 'left' | 'right'; from: number; to: number; metres: number; stance: string }[] = [];
  for (const k of [0, 1] as const) { let open: (typeof all)[number] | null = null; for (const r of rows) { if (r.slid[k] > 0.004) { if (!open) all.push((open = { shoe: k ? 'right' : 'left', from: r.t, to: r.t, metres: 0, stance: r.stance })); open.to = r.t; open.metres += r.slid[k]; } else open = null; } }
  return all.filter((a) => a.metres > 0.03).sort((a, b) => b.metres - a.metres);
}
if (process.argv[1]?.endsWith('characters/keys.ts')) {
  const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(`--${k}`); return i < 0 ? undefined : args.splice(i, 2)[1]; }, at = opt('at')?.split(',').map(Number) as V | undefined, yaw = Number(opt('yaw') ?? 0), keys = opt('keys') ?? 'w 1', from = Number(opt('from') ?? 0), to = Number(opt('to') ?? 1e9), players = Number(opt('players') ?? 1), hold = opt('hold');
  const rows = await play({ mission: args[0], act: args[1], at, yaw, keys, players, hold }), f = (v: number, n = 2) => v.toFixed(n).padStart(n + 3);
  for (const r of rows) if (r.t >= from && r.t <= to) console.log(`${f(r.t)} ${r.keys.padEnd(8)} ${r.stance.padEnd(7)}${r.action.padEnd(7)} at ${r.at.map((v) => v.toFixed(2)).join(' ')} v${f(r.v)} turned ${f(r.drawn - r.yaw)}  shoes up ${f(r.up[0])}${f(r.up[1])} slid cm ${f(r.slid[0] * 100, 1)}${f(r.slid[1] * 100, 1)} locks ${r.locks}  hands ${r.hand.map((h) => f(h[1] - r.at[1])).join('')}  head ${f(r.head[1] - r.at[1])} hips ${f(r.hips[1] - r.at[1])}  ${r.clip}`);
  for (const s of slides(rows)) console.log(`SLIDES ${s.shoe} ${s.from.toFixed(2)}-${s.to.toFixed(2)} ${(s.metres * 100).toFixed(1)} cm ${s.stance}`); process.exit(0);
}
