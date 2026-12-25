import type { ClientContext } from '../core/context.ts';
import { BONES, type ArmyData, type Clip, type MotionData } from '../characters/army/data.ts';
import { pose, type Man } from '../characters/army/march.ts';
import { PartFlag, type Outfit } from '../characters/army/outfit.ts';
import { bone, Rig } from '../characters/army/rig.ts';
import { CONTINGENTS, type Look } from '../../shared/look.ts';

type Range = [first: number, count: number];
export interface Pose { first: number; count: number; loop: boolean; seconds: number; stride: number; hit?: number | null }
export interface MenInfo { vertices: number; indices: number; frames: number; stances: string[]; kinds: { unit: number; contingent: number; stance: string; held: string; levels: Range[] }[]; poses: Record<string, Pose>; anims: string[] }
/** What the renderer reads: a table of men sorted into groups that share a mesh, their clothes, and the poses worked out live. */
export interface Group { kind: number; level: number; first: number; count: number }

const byteOf = (v: number): number => Math.round(Math.sqrt(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255);
/** What does not differ from man to man: white, metal, wood, gold, dark, sign colours, rope, green, blood. */
const FIXED: Record<number, number> = { 0: 0xd8d2c4, 5: 0x8f9296, 8: 0x7a5c3c, 9: 0xb08a3a, 10: 0x1a1a1c, 12: 0xa02420, 13: 0xd9a51c, 14: 0xe6e6e0, 15: 0x8a7650, 16: 0x2f5a34, 17: 0x4a0c0a };
const NAMED: Record<string, string> = { idle_a: 'idle0', idle_b: 'idle1', guard_a: 'guard', walk_a: 'walk0', walk_c: 'walk1', march: 'walk2', run_a: 'run0', run_c: 'run1' };
export const MOST = 1024, LIVE = 48, DRESSES = 2048;
const STRIDE = BONES * 12;

/** Where a corner of the part at hand went, or -1. A part never has more than 16-bit numbers can count. */
const HAD = new Int32Array(65536);
/**
 * Draws the army's men for the lean renderer in place of the WebGL crowd. The army itself decides everything as always; here a man becomes
 * a row in a table. Whoever is close, staged or falling has his bones worked out as in the full game, everybody else shows a baked pose.
 */
export class LeanCrowd {
  /** Metres up to which men come here instead of becoming flat figures. */
  readonly reach = 260;
  readonly data: MotionData; readonly commands = new Uint32Array(36); readonly info: MenInfo;
  readonly table = new Float32Array(MOST * 12); rows = 0; readonly groups: Group[] = []; readonly dress = new Uint8Array(DRESSES * 128); dressRows = 1; dressFrom = 0; readonly live = new Float32Array(STRIDE * LIVE); liveRows = 0;
  /** Meshes made while playing, for whoever is not in the baked file. The renderer takes them from here. */
  readonly fresh: { vertices: Uint8Array; indices: Uint32Array }[] = [];
  private vertexCount: number; private indexCount: number; private readonly rig: Rig; private readonly kinds = new Map<string, number[]>(); private readonly made = new Map<string, number>(); private readonly looks = new Map<number, number>(); private readonly found = new Map<string, Pose>();
  private readonly raw = new Float32Array(MOST * 9); private readonly order = new Float64Array(MOST); private n = 0;
  /** Where somebody stands, for the dark spot under him. */
  readonly spots = new Float32Array(MOST * 4); spotCount = 0; private spotted = 0;
  constructor(data: MotionData, info: MenInfo) {
    this.data = data; this.info = { ...info, kinds: [...info.kinds] }; this.rig = new Rig(data); this.vertexCount = info.vertices; this.indexCount = info.indices;
    info.kinds.forEach((k, i) => { const key = `${k.unit}/${k.contingent}`, l = this.kinds.get(key); if (l) l.push(i); else this.kinds.set(key, [i]); });
  }
  available(): boolean { return this.n < MOST; }

  private wear(look: Look, key: number): number {
    const had = this.looks.get(key); if (had !== undefined) return had;
    const row = this.dressRows < DRESSES - 1 ? this.dressRows++ : 1 + Math.abs(key) % (DRESSES - 2), o = row * 128, put = (slot: number, c: number): void => { this.dress[o + slot * 4] = byteOf(((c >> 16) & 255) / 255); this.dress[o + slot * 4 + 1] = byteOf(((c >> 8) & 255) / 255); this.dress[o + slot * 4 + 2] = byteOf((c & 255) / 255); this.dress[o + slot * 4 + 3] = 255; };
    for (let i = 0; i < 32; i++) put(i, 0x6a5a48); for (const [slot, c] of Object.entries(FIXED)) put(Number(slot), c);
    put(1, look.house.field); put(2, look.cloth); put(3, look.under); put(4, look.leather); put(6, look.skin); put(7, look.hair); put(11, look.mount?.coat ?? look.dog?.coat ?? 0x5a4630);
    this.dressFrom = Math.min(this.dressFrom, row); this.looks.set(key, row); return row;
  }
  private kind(outfit: Outfit, unit: number, seed: number, offset: number): number {
    const contingent = CONTINGENTS.indexOf(outfit.look.contingent), list = outfit.look.mount ? undefined : this.kinds.get(`${unit}/${contingent}`); if (list) return list[Math.floor(offset * 997) % list.length];
    const key = unit === 16 ? `boss ${seed & 1023}` : `${unit}/${contingent}`; let k = this.made.get(key); if (k === undefined) this.made.set(key, k = this.build(outfit, unit, contingent)); return k;
  }
  /** One outfit as a finished mesh in the baked file's own format, see tools/lean/men.mjs. */
  build(outfit: Outfit, unit: number, contingent: number, finest = outfit.look.boss ? 1 : 2): number {
    if (!('vertices' in this.data)) return 0;
    const pack = this.data as ArmyData, words = pack.vertices, indices = new Uint16Array(pack.indices.buffer, pack.indices.byteOffset), out: number[] = [], levels: Range[] = [];
    // Made while people play, so nothing here makes an object for every corner. `at` has where a corner lies, `slims` whether it is worn under something.
    let at = new Uint32Array(8192), slims = new Uint8Array(8192), count = 0;
    for (const level of [finest, 3]) {
      const first = this.indexCount + out.length;
      outfit.parts.forEach((p, i) => {
        const flag = outfit.flags[i]; if (flag & PartFlag.cards) return; const [from, n] = p.lods[Math.min(level, p.lods.length - 1)], slim = flag & PartFlag.under ? 1 : 0, had = HAD.fill(-1);
        for (let q = from; q < from + n; q++) { const k = indices[q]; let to = had[k]; if (to < 0) { if (count === at.length) { const a = new Uint32Array(count * 2), s = new Uint8Array(count * 2); a.set(at); s.set(slims); at = a; slims = s; } had[k] = to = this.vertexCount + count; at[count] = (p.vertexBase + k) * 6; slims[count++] = slim; } out.push(to); }
      });
      levels.push([first, this.indexCount + out.length - first]);
    }
    const bytes = new Uint8Array(count * 24), view = new DataView(bytes.buffer), int = (v: number): number => Math.max(-32768, Math.min(32767, Math.round(v * 12000))), of = (v: number): number => ((v / 65535) * 2 - 1) * pack.range;
    for (let i = 0; i < count; i++) {
      const b = i * 24, o = at[i], w0 = words[o], w1 = words[o + 1]; let px = of(w0 & 65535), pz = of(w1 & 65535), x = ((w1 >>> 16) & 255) / 127.5 - 1, y = (w1 >>> 24) / 127.5 - 1; const py = of(w0 >>> 16), z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const was = x; x = (1 - Math.abs(y)) * Math.sign(x); y = (1 - Math.abs(was)) * Math.sign(y); }
      const l = Math.hypot(x, y, z), nx = x / l, ny = y / l, nz = z / l; if (slims[i]) { px -= nx * 0.012; pz -= nz * 0.012; }
      view.setInt16(b, int(px), true); view.setInt16(b + 2, int(py), true); view.setInt16(b + 4, int(pz), true); view.setInt8(b + 8, Math.round(nx * 127)); view.setInt8(b + 9, Math.round(ny * 127)); view.setInt8(b + 10, Math.round(nz * 127));
      const w = words[o + 3], s = words[o + 4], v5 = words[o + 5], one = s & 255, two = (s >>> 8) & 255; bytes[b + 6] = w & 255; bytes[b + 7] = (w >>> 8) & 255; bytes[b + 11] = v5 & 255; bytes[b + 12] = Math.round(one / Math.max(1, one + two) * 255); bytes[b + 13] = (v5 >>> 21) & 31; bytes[b + 14] = (v5 >>> 16) & 31; bytes[b + 15] = (v5 >>> 8) & 255;
      view.setUint16(b + 16, words[o + 2] & 65535, true); view.setUint16(b + 18, words[o + 2] >>> 16, true); bytes[b + 20] = Math.max(0, Math.min(255, Math.round(py * 100)));
    }
    this.fresh.push({ vertices: bytes, indices: Uint32Array.from(out) }); this.vertexCount += count; this.indexCount += out.length;
    return this.info.kinds.push({ unit, contingent, stance: outfit.stance, held: outfit.look.held, levels }) - 1;
  }
  /** Whoever stands right in front of the lens is worth his own clothes. One outfit every six pictures is made, the rest wait a moment. */
  private ownKind(m: Man): number | null {
    const key = m.outfit.parts.map((p) => p.id).join(), had = this.made.get(key); if (had !== undefined) return had; if (this.rest || this.vertexCount > this.room) return null; this.rest = 6;
    const k = this.build(m.outfit, m.unit, CONTINGENTS.indexOf(m.outfit.look.contingent), 1); this.made.set(key, k); return k;
  }
  /** Pictures until the next outfit may be made. Seven in a row were one long halt on a small chip. */ private rest = 0; /** Vertices there is room for, see the renderer. */ room = 0;
  private baked(clip: Clip, stance: string, offset: number): Pose {
    const key = `${stance}/${clip.name}`; let p = this.found.get(key); if (p) return p; const { poses } = this.info, own = (n: string): Pose | undefined => poses[`${stance}/${n}`] ?? poses[`onehand/${n}`], v = Math.floor(offset * 6);
    p = own(NAMED[clip.name] ?? '-') ?? poses[`any/${clip.name}`] ?? own(clip.anim) ?? (clip.anim === 'walk' || clip.anim === 'climb' ? own(`walk${v % 3}`) : clip.anim === 'run' ? own(`run${v & 1}`) : clip.anim === 'flee' ? poses['any/flee_a'] : clip.anim === 'death' ? poses['any/death_side'] : clip.anim === 'brace' || clip.anim === 'shieldWall' ? own('guard') : poses[`any/${clip.anim}`]) ?? own(clip.stride ? 'walk0' : 'idle0')!;
    this.found.set(key, p); return p;
  }

  private put(kind: number, level: number, x: number, y: number, z: number, scale: number, yaw: number, frame: number, dress: number, mud: number): void {
    const n = this.n; if (n >= MOST) return; const o = n * 9, r = this.raw; r[o] = x; r[o + 1] = y; r[o + 2] = z; r[o + 3] = scale; r[o + 4] = Math.cos(yaw); r[o + 5] = Math.sin(yaw); r[o + 6] = frame; r[o + 7] = dress; r[o + 8] = mud; this.order[n] = (level * 4096 + kind) * 65536 + n; this.n++;
  }
  add(m: Man & { fine?: boolean }, ctx: ClientContext, dt: number, time: number, fresh: boolean, seat: number): void {
    const { outfit } = m, look = outfit.look, near = m.distance < 14 || !!look.boss && m.distance < 40; pose(this, m, 0, ctx, dt, time, fresh, near, seat);
    const own = m.distance < (m.fine ? 7 : 6) && !outfit.look.mount && this.data.part.size ? this.ownKind(m) : null; m.fine = own !== null; const kind = own ?? this.kind(outfit, m.unit, m.seed, m.offset), dress = this.wear(look, m.unit * 65536 + m.seed), level = m.distance < (m.level === 0 ? 13.5 : 12) || !!look.boss && m.distance < 25 ? 0 : 1; m.level = level;
    this.spots.set([m.position[0] + m.seatX, m.position[1], m.position[2] + m.seatZ, m.alive ? 0.55 : 0.8], this.spotted++ * 4);
    const alive = m.alive || !m.dying, close = near || m.distance < 30 && (seat !== 0 || !m.alive || m.seatY !== 0), h = look.height, mud = 0.45 + look.dirt * 0.75;
    if (close && this.liveRows < LIVE) {
      // Whoever lies still is not worked out again.
      const rig = this.rig, saved = (m.saved ??= new Float32Array(STRIDE)), done = !alive && !fresh && m.cycle >= 1 && m.blend >= 1 && m.drawn >= 0 && (m as { rested?: boolean }).rested;
      if (!done) { rig.sample(m, time); for (let b = 0; b < BONES; b++) bone(saved, b * 12, rig.q[b], rig.p[b], rig.rest[b], h); skirts(saved, rig, h); rig.p[5].toArray(m.head); rig.p[3].toArray(m.chest); (m as { rested?: boolean }).rested = !alive && m.cycle >= 1 && m.blend >= 1; }
      this.live.set(saved, this.liveRows * STRIDE); this.put(kind, level, 0, 0, 0, 1, 0, -1 - this.liveRows++, dress, mud); return;
    }
    const p = this.baked(m.body, outfit.stance, m.offset), f = p.loop ? Math.floor((m.cycle - Math.floor(m.cycle)) * p.count) : Math.round(Math.min(1, Math.max(0, m.cycle)) * (p.count - 1)), [x, y, z] = m.position, tall = alive ? 1 : 0.2;
    this.put(kind, level, x + m.seatX + m.staggerX, y + m.seatY, z + m.seatZ + m.staggerZ, h, m.yaw, p.first + f, dress, mud); m.head[0] = m.chest[0] = x; m.head[2] = m.chest[2] = z; m.head[1] = y + m.seatY + 1.62 * h * tall; m.chest[1] = y + m.seatY + 1.25 * h * tall;
  }
  addHorse(_ctx: ClientContext, outfit: Outfit, rows: Float32Array): boolean {
    if (this.liveRows >= LIVE || !this.data.part.has('horse_body')) return false; const look = outfit.look, name = outfit.parts.map((p) => p.name).join(); let k = this.made.get(name); if (k === undefined) this.made.set(name, k = this.build(outfit, 7, CONTINGENTS.indexOf(look.contingent)));
    this.live.set(rows, this.liveRows * STRIDE); this.put(k, 0, 0, 0, 0, 1, 0, -1 - this.liveRows++, this.wear(look, -1 - (look.mount?.coat ?? 0)), 0.5); return true;
  }
  /** An army has added all of its men. There may be a second one: the people in a stand, a host before the walls. */
  flush(): void { this.told = true; }
  private told = false;
  /** Before the picture is drawn. Men who share a mesh come to stand next to each other, so that one draw takes them all. A picture for which no army has said anything shows the last one again. */
  finish(): void {
    if (!this.told) return; this.told = false;
    const { n, raw, table, groups } = this, sorted = this.order.subarray(0, n).sort(); groups.length = 0; let last = -1;
    for (let r = 0; r < n; r++) {
      const key = Math.floor(sorted[r] / 65536), o = (sorted[r] % 65536) * 9, q = r * 12; if (key !== last) { groups.push({ kind: key % 4096, level: Math.floor(key / 4096), first: r, count: 0 }); last = key; } groups[groups.length - 1].count++;
      for (let i = 0; i < 9; i++) table[q + i] = raw[o + i];
    }
    this.spotCount = this.spotted; this.spotted = 0; this.rows = n; this.uploads = this.liveRows; this.n = this.liveRows = 0; if (this.rest) this.rest--;
  }
  /** Live rows of the last finished frame. */
  uploads = 0;
}

/** Skirts have no bones in the clips. The front follows the leg that is ahead, the back the one behind, the sides their own. */
const ONE = { x: 0, y: 0, z: 0 };
function skirts(out: Float32Array, rig: Rig, h: number): void {
  const down = (b: number): number => { const q = rig.q[b], r = rig.q[0]; ONE.x = 2 * (q.y * q.z + q.w * q.x); return ONE.x - 2 * (r.y * r.z + r.w * r.x); }, [front, back] = down(20) > down(24) ? [20, 24] : [24, 20];
  for (const [b, leg, k] of [[32, front, 0.8], [33, back, 0.8], [34, 20, 0.6], [35, 24, 0.6]] as const) { SPARE.copy(rig.q[0]).slerp(rig.q[leg], k); bone(out, b * 12, SPARE, rig.p[b], rig.rest[b], h); }
}
import { Quaternion } from 'three/webgpu';
const SPARE = new Quaternion();
