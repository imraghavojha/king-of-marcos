// The people in a vehicle, as the game seats them: the game's own animator poses the game's own bodies on the seats of specs.ts.
// Written as a raw mesh in the vehicle's frame for preview.py, with a list of where heads and hands end up.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3, WeaponId } from '../../../src/shared/types.ts';
import { Animator, SEATED, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, BONES } from '../../../src/client/characters/players/data.ts';
import { SPECS, type SpecId } from '../../../src/client/vehicles/specs.ts';
import { loadRig } from '../../characters/players/whole.ts';

const FOLDER = 'assets/built/characters/players', WHO = ['raghav', 'aadin', 'dhruv', 'mohit'];
interface Kind { name: string; vertices: number; position: number; normal: number; color: number; skinIndex: number; skinWeight: number; levels: [number, number][][] }

/** lower drops everybody who sits in the cab by that much, to try a seat height before it is in specs.ts. */
export function seatAll(kind: SpecId, steer = 0, only: number[] | null = null, lower = 0, name: string = kind): string[] {
  const rig = loadRig(FOLDER, []), spec = structuredClone(SPECS[kind]), said: string[] = [], chunks: { pos: Float32Array; nrm: Float32Array; tri: Uint32Array; mat: number }[] = [];
  if (lower) for (const s of spec.seats) if (s.door) { s.hip[1] -= lower; if (s.name !== 'driver') s.hands.forEach((h) => { h[1] -= lower; }); s.feet.forEach((f) => { f[1] -= lower; }); }
  spec.seats.forEach((seat, i) => {
    if (only && !only.includes(i)) return;
    const id = WHO[i % 4], stand = seat.pose === 'stand', turn = steer * -1.1, { center, tilt } = spec.steering;
    // The wheel's rim carries the hands of whoever drives, as Car.grips does.
    const held = seat.hands.map((h): Vec3 => { if (i || spec.steering.kind === 'bars') return h; const d = h.map((x, k) => x - center[k]), n = [0, Math.sin(tilt), Math.cos(tilt)], c = Math.cos(turn), s = Math.sin(turn), dot = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], x = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]]; return [0, 1, 2].map((k) => center[k] + d[k] * c + x[k] * s + n[k] * dot * (1 - c)) as Vec3; });
    const near = (p: readonly number[]): Vec3 => [p[0] - seat.hip[0] + SEATED[0], p[1] - seat.hip[1] + SEATED[1], p[2] - seat.hip[2] + SEATED[2]];
    const p = { id: i, character: id, position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine' as WeaponId, ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: 0, ackSeq: 0, motion: newMotion() } as unknown as PlayerState;
    const s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: { hands: [near(held[0]), near(held[1])], feet: [near(seat.feet[0]), near(seat.feet[1])], pose: seat.pose, drives: i === 0, window: stand || !seat.door ? 0 : Math.sign(seat.hip[0]), recline: seat.lean }, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
    const random = Math.random; let r = 1; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const a = new Animator(rig); for (let k = 0; k < 90; k++) a.update(1 / 60, s, null, null); Math.random = random;
    const m = new Float32Array(BONES * 16); rig.write(a.pose, m);
    const shift = stand ? [seat.feet[0][0] / 2 + seat.feet[1][0] / 2, seat.feet[0][1], seat.feet[0][2]] : seat.hip.map((x, k) => x - SEATED[k]);
    const info = JSON.parse(readFileSync(`${FOLDER}/${id}.json`, 'utf8')) as { groups: string[]; kinds: Kind[] }, raw = gunzipSync(readFileSync(`${FOLDER}/${id}.bin.gz`)), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
    const low = [9, 9, 9], high = [-9, -9, -9];
    for (const k of info.kinds) {
      const n = k.vertices, P = new Float32Array(blob, k.position, n * 3), N = new Int8Array(blob, k.normal, n * 4), j = new Uint8Array(blob, k.skinIndex, n * 4), w = new Uint8Array(blob, k.skinWeight, n * 4), q = new Float32Array(n * 3), t = new Float32Array(n * 3);
      for (let v = 0; v < n; v++) for (let c = 0; c < 4; c++) { const f = w[v * 4 + c] / 255; if (!f) continue; const o = j[v * 4 + c] * 16; for (let e = 0; e < 3; e++) { q[v * 3 + e] += f * (m[o + e] * P[v * 3] + m[o + 4 + e] * P[v * 3 + 1] + m[o + 8 + e] * P[v * 3 + 2] + m[o + 12 + e]); t[v * 3 + e] += f * (m[o + e] * N[v * 4] + m[o + 4 + e] * N[v * 4 + 1] + m[o + 8 + e] * N[v * 4 + 2]) / 127; } }
      for (let v = 0; v < n * 3; v++) q[v] += shift[v % 3];
      const parts = k.levels.flatMap((g, at) => (['under', 'hairfar', 'pack', 'rig', 'extras'].includes(info.groups[at]) ? [] : [new Uint32Array(blob, g[1][0], g[1][1])])), tri = new Uint32Array(parts.reduce((x, y) => x + y.length, 0)); let at = 0; for (const x of parts) { tri.set(x, at); at += x.length; }
      if (!tri.length) continue; for (const v of tri) for (let e = 0; e < 3; e++) { low[e] = Math.min(low[e], q[v * 3 + e]); high[e] = Math.max(high[e], q[v * 3 + e]); }
      chunks.push({ pos: q, nrm: t, tri, mat: { cloth: 0, skin: 1, limb: 1, hair: 2, brow: 2, glass: 3 }[k.name] ?? 0 });
    }
    const bone = (b: number) => [0, 1, 2].map((e) => (a.pose.p[b * 3 + e] + shift[e]).toFixed(2)).join(' ');
    said.push(`${seat.name.padEnd(12)} top ${high[1].toFixed(2)}  knees/feet front ${low[2].toFixed(2)}  back ${high[2].toFixed(2)}  head ${bone(B.head)}  chest ${bone(B.chest)}  hands ${bone(B.handL)} | ${bone(B.handR)}`);
  });
  const mats = ['riderCloth', 'riderSkin', 'riderHair', 'riderGlass'], head = Buffer.from(JSON.stringify({ name: `${kind}-riders`, mats, parts: [{ name: 'body' }], meta: {}, chunks: chunks.map((c) => ({ v: c.pos.length / 3, t: c.tri.length / 3, mat: c.mat, part: 0, detail: 0 })) })), pad = Buffer.alloc((4 - (head.length % 4)) % 4, 32), size = Buffer.alloc(4); size.writeUInt32LE(head.length + pad.length);
  const out: Buffer[] = [size, head, pad];
  for (const c of chunks) { const n = c.pos.length / 3, v = new Float32Array(n * 10); for (let i = 0; i < n; i++) { v.set(c.pos.subarray(i * 3, i * 3 + 3), i * 10); v.set(c.nrm.subarray(i * 3, i * 3 + 3), i * 10 + 3); v[i * 10 + 8] = 1; } out.push(Buffer.from(v.buffer), Buffer.from(c.tri.buffer)); }
  mkdirSync('data/raw/vehicles/riders', { recursive: true }); writeFileSync(`data/raw/vehicles/riders/${name}.raw`, Buffer.concat(out));
  return said;
}
