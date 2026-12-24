import { CONTINGENTS, HOUSES, lookOf } from '../../shared/look.ts';
import type { SoldierView } from '../../shared/types.ts';
import type { Men, MenInfo, Pose } from './renderer.ts';

const byteOf = (v: number): number => Math.round(Math.sqrt(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255);
/** What does not differ from man to man: white, metal, wood, gold, dark, sign colours, rope, green, blood. */
const FIXED: Record<number, number> = { 0: 0xd8d2c4, 5: 0x8f9296, 8: 0x7a5c3c, 9: 0xb08a3a, 10: 0x1a1a1c, 12: 0xa02420, 13: 0xd9a51c, 14: 0xe6e6e0, 15: 0x8a7650, 16: 0x2f5a34, 17: 0x4a0c0a };
const most = 1000, STANCE_FALLBACK = 'onehand';

interface Man { seed: number; unit: number; kind: number; dress: number; height: number; mud: number; offset: number; x: number; z: number; cycle: number; stamp: number; fallen: number; near: boolean; clips: Pose[] }

/**
 * Turns the simulation's soldiers into rows for the renderer. Nothing is posed here: a man is a place, a turn, the number of a pose and
 * the number of his clothes.
 */
export class Ranks implements Men {
  readonly table = new Float32Array(1024 * 12); rows = 0; readonly groups: Men['groups'] = []; readonly dress = new Uint8Array(2048 * 128); dressRows = 1; dressFrom = 0;
  private readonly info: MenInfo; private readonly men = new Map<number, Man>(); private readonly byKit = new Map<string, number[]>(); private readonly looks = new Map<number, [row: number, height: number, mud: number]>();
  private readonly order = new Float64Array(most); private readonly at = new Float32Array(most * 5); private readonly who: Man[] = []; private frame = 0;
  constructor(info: MenInfo) {
    this.info = info; info.kinds.forEach((k, i) => { for (const key of [`${k.unit}/${k.contingent}`, `*/${k.contingent}`]) { const l = this.byKit.get(key); if (l) l.push(i); else this.byKit.set(key, [i]); } });
  }

  private wear(unit: number, seed: number): [number, number, number] {
    const key = unit * 65536 + seed; let had = this.looks.get(key); if (had) return had;
    const look = lookOf(unit, seed), row = this.dressRows < 2047 ? this.dressRows++ : 1 + key % 2046, o = row * 128, put = (slot: number, c: number): void => { this.dress[o + slot * 4] = byteOf(((c >> 16) & 255) / 255); this.dress[o + slot * 4 + 1] = byteOf(((c >> 8) & 255) / 255); this.dress[o + slot * 4 + 2] = byteOf((c & 255) / 255); this.dress[o + slot * 4 + 3] = 255; };
    for (let i = 0; i < 32; i++) put(i, 0x6a5a48); for (const [slot, c] of Object.entries(FIXED)) put(Number(slot), c);
    put(1, look.house.field); put(2, look.cloth); put(3, look.under); put(4, look.leather); put(6, look.skin); put(7, look.hair); put(11, look.mount?.coat ?? look.dog?.coat ?? 0x5a4630);
    this.looks.set(key, had = [row, look.height, 0.45 + look.dirt * 0.75]); return had;
  }
  private make(id: number, unit: number, seed: number): Man {
    const k = Math.imul(seed ^ (id * 139), 2654435761) >>> 0, contingent = CONTINGENTS.indexOf(HOUSES[(seed >> 10) & 15].contingent), list = this.byKit.get(`${unit}/${contingent}`) ?? this.byKit.get(`*/${contingent}`)!, kind = list[(k >>> 8) % list.length], [dress, height, mud] = this.wear(unit, seed);
    const { poses, anims } = this.info, stance = this.info.kinds[kind].stance, own = (n: string): Pose => poses[`${stance}/${n}`] ?? poses[`${STANCE_FALLBACK}/${n}`] ?? poses[`${stance}/guard`], any = (n: string): Pose => poses[`any/${n}`] ?? own('guard');
    const clips = anims.map((a): Pose => {
      if (a === 'idle') return own(`idle${k & 1}`); if (a === 'walk' || a === 'climb') return own(`walk${k % 3}`); if (a === 'run') return own(`run${k & 1}`); if (a === 'flee') return any('flee_a'); if (a === 'stagger') return any(['hit_front', 'hit_left', 'hit_right'][k % 3]);
      if (a === 'knockdown') return any('knockdown'); if (a === 'getUp') return any('get_up'); if (a === 'death') return any(['death_back', 'death_knees', 'death_side', 'death_spin', 'death_sit'][k % 5]); if (a === 'kneel' || a === 'cheer' || a === 'operate' || a === 'carry') return any(a);
      return poses[`${stance}/${a}`] ?? own('guard');
    });
    return { seed, unit, kind, dress, height, mud, offset: k / 4294967296, x: NaN, z: 0, cycle: k / 4294967296, stamp: 0, fallen: 0, near: false, clips };
  }

  /** `t` is how far the picture is between the two snapshots. */
  update(now: SoldierView, before: SoldierView, t: number, dt: number, eye: ArrayLike<number>, yaw: number, reach: number, close: number): void {
    this.frame++; this.rows = this.groups.length = 0; let n = 0; const fx = -Math.sin(yaw), fz = -Math.cos(yaw), { at, order } = this, was = this.index; for (let i = 0; i < before.count; i++) was[before.id[i]] = i;
    for (let i = 0; i < now.count && n < most; i++) {
      const id = now.id[i], j0 = was[id], j = j0 < before.count && before.id[j0] === id ? j0 : -1, x = j < 0 ? now.x[i] : before.x[j] + (now.x[i] - before.x[j]) * t, y = j < 0 ? now.y[i] : before.y[j] + (now.y[i] - before.y[j]) * t, z = j < 0 ? now.z[i] : before.z[j] + (now.z[i] - before.z[j]) * t;
      const dx = x - eye[0], dz = z - eye[2], d = Math.hypot(dx, dz);
      let m = this.men.get(id); if (!m || m.seed !== now.look[i] || m.unit !== now.unit[i]) this.men.set(id, m = this.make(id, now.unit[i], now.look[i]));
      const travel = m.stamp === this.frame - 1 && Number.isFinite(m.x) ? Math.hypot(x - m.x, z - m.z) : 0; m.x = x; m.z = z; m.stamp = this.frame;
      const anim = now.anim[i], clip = m.clips[anim] ?? m.clips[0];
      if (clip.stride) m.cycle += Math.min(travel, 2) / Math.abs(clip.stride * m.height); else if (clip.loop) m.cycle += dt / clip.seconds; else m.cycle = this.info.anims[anim] === 'death' ? (m.fallen = Math.min(1, m.fallen + dt / clip.seconds)) : now.phase[i]; if (this.info.anims[anim] !== 'death') m.fallen = 0;
      // Behind the lens nobody is drawn, but whoever stands just there still throws a shadow into the picture.
      if (d > reach || (d > 9 && dx * fx + dz * fz < d * 0.3)) continue;
      m.near = d < (m.near ? close + 1.5 : close); let turn = now.yaw[i]; if (j >= 0) { let a = now.yaw[i] - before.yaw[j]; a = Math.atan2(Math.sin(a), Math.cos(a)); turn = before.yaw[j] + a * t; }
      const f = clip.loop ? Math.floor((m.cycle - Math.floor(m.cycle)) * clip.count) : Math.round(Math.min(1, Math.max(0, m.cycle)) * (clip.count - 1)), o = n * 5;
      at[o] = x; at[o + 1] = y; at[o + 2] = z; at[o + 3] = turn; at[o + 4] = clip.first + f; this.who[n] = m; order[n] = ((m.near ? 0 : 1) * 4096 + m.kind) * 65536 + n; n++;
    }
    // Men who share a mesh stand next to each other in the table, so that one draw takes them all.
    const sorted = order.subarray(0, n).sort(); let last = -1;
    for (let r = 0; r < n; r++) {
      const key = Math.floor(sorted[r] / 65536), i = sorted[r] % 65536, o = i * 5, m = this.who[i], q = r * 12, T = this.table;
      if (key !== last) { this.groups.push({ kind: key % 4096, level: key >= 4096 ? 1 : 0, first: r, count: 0 }); last = key; } this.groups[this.groups.length - 1].count++;
      T[q] = at[o]; T[q + 1] = at[o + 1]; T[q + 2] = at[o + 2]; T[q + 3] = m.height; T[q + 4] = Math.cos(at[o + 3]); T[q + 5] = Math.sin(at[o + 3]); T[q + 6] = at[o + 4]; T[q + 7] = m.dress; T[q + 8] = m.mud;
    }
    this.rows = n;
  }
  private readonly index = new Uint16Array(65536);
}
