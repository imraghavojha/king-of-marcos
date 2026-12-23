import type { Man } from './march.ts';
import { Quaternion, Vector3 } from 'three/webgpu';
import type { ArmyData, Clip, MotionData } from './data.ts';
import { bits, half2, unorm2, type Crowd } from './crowd.ts';
import { COMMAND_WORDS } from './compute.ts';
import { PartFlag, type Outfit } from './outfit.ts';

// Fallback rest frames from tools/characters/army/beasts.py for meshes arriving before the clips.
const HORSE = {
  parents: [
    -1, 0, 1, 2, 3, 4, 5, 2, 7, 8, 9, 0, 11, 12, 2, 14, 15, 16, 5, 5, 0, 20, 21, 22, 0, 24, 25, 26, 5, 5, 1, 5, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  rest: new Float32Array([
    0, 1.33, 0.52, 0, 1.36, 0.2, 0, 1.36, -0.32, 0, 1.34, -0.74, 0, 1.6, -1.05, 0, 1.8, -1.32, 0, 1.66, -1.33, -0.2, 1.16, -0.52, -0.25,
    0.9, -0.37, -0.277, 0.5, -0.41, -0.277, 0.2, -0.365, 0, 1.47, 0.84, 0, 1.12, 0.98, 0, 0.72, 0.95, 0.2, 1.16, -0.52, 0.25, 0.9, -0.37,
    0.277, 0.5, -0.41, 0.277, 0.2, -0.365, -0.07, 1.86, -1.33, 0.07, 1.86, -1.33, -0.17, 1.2, 0.48, -0.215, 0.93, 0.36, -0.2, 0.6, 0.655,
    -0.195, 0.21, 0.52, 0.17, 1.2, 0.48, 0.215, 0.93, 0.36, 0.2, 0.6, 0.655, 0.195, 0.21, 0.52, -0.09, 1.7, -1.45, 0.09, 1.7, -1.45, 0,
    1.6, -0.04, 0, 1.52, -1.58, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52,
    0, 1.33, 0.52,
  ]),
};
const DOG = {
  parents: [
    -1, 0, 1, 2, 3, 4, 5, 2, 7, 8, 9, 0, 11, 12, 2, 14, 15, 16, 5, 5, 0, 20, 21, 22, 0, 24, 25, 26, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  rest: new Float32Array([
    0, 0.62, 0.3, 0, 0.63, 0.12, 0, 0.62, -0.17, 0, 0.66, -0.3, 0, 0.77, -0.38, 0, 0.86, -0.43, 0, 0.83, -0.47, -0.08, 0.55, -0.27, -0.09,
    0.41, -0.19, -0.09, 0.17, -0.21, -0.09, 0.06, -0.22, 0, 0.62, 0.42, 0, 0.5, 0.52, 0, 0.36, 0.57, 0.08, 0.55, -0.27, 0.09, 0.41, -0.19,
    0.09, 0.17, -0.21, 0.09, 0.06, -0.22, -0.05, 0.93, -0.42, 0.05, 0.93, -0.42, -0.08, 0.56, 0.3, -0.09, 0.38, 0.22, -0.09, 0.2, 0.38,
    -0.09, 0.06, 0.35, 0.08, 0.56, 0.3, 0.09, 0.38, 0.22, 0.09, 0.2, 0.38, 0.09, 0.06, 0.35, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0,
    0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3,
  ]),
};
/** Straight spans between the leather rings cut into the curved hide.
 * Move the control points clear once at load, including the lower detail
 * meshes. The final ring sits between the two gripping hands. */
function fitLeather(pack: ArmyData) {
  const tack = pack.part.get('horse_tack');
  if (!tack) return;
  const words = pack.vertices,
    scale = pack.range / 32767.5;
  for (let i = 0; i < tack.vertexCount; i++) {
    const at = (tack.vertexBase + i) * 6;
    if (((words[at + 5] >>> 21) & 31) !== 4) continue;
    const x = ((words[at] & 65535) - 32767.5) * scale;
    const y = ((words[at] >>> 16) - 32767.5) * scale;
    const z = ((words[at + 1] & 65535) - 32767.5) * scale;
    let dx = 0,
      dy = 0,
      dz = 0;
    if (z < -0.32 && y > 1.15 && y < 1.26) {
      // Breast collar. The chest broadens towards the shoulder.
      dx = x * 0.092;
      dz = z > -0.4 ? 0.15 : (z + 0.34) * 0.05;
    } else if (z < -0.67 && z > -1.28 && y > 1.4 && y < 1.55 && Math.abs(x) < 0.161) {
      // Reins along the cheek and neck, between the bit and the hands.
      dx = Math.sign(x) * (z < -1.04 ? 0.054 : 0.106);
    } else if (z > -0.47 && z < -0.43 && y > 1.7 && y < 1.74 && Math.abs(x) < 0.08) {
      // Bend around the crest before the reins meet at the rider's grip.
      dx = Math.sign(x) * 0.135;
      dz = -0.07;
      dy = 0.034;
    } else if (z > -0.36 && z < -0.32 && y > 1.76 && y < 1.8 && Math.abs(x) < 0.08) {
      dx = 0.04;
      dy = -0.046;
      dz = -0.068;
    } else continue;
    words[at] = (Math.round((y + dy) / scale + 32767.5) << 16) | Math.round((x + dx) / scale + 32767.5);
    words[at + 1] = (words[at + 1] & 0xffff0000) | Math.round((z + dz) / scale + 32767.5);
  }
}
export function prepareBeasts(data: MotionData) {
  if ('vertices' in data) fitLeather(data as ArmyData);
  if (!data.skeletons[1]) data.skeletons.push(HORSE);
  if (!data.skeletons[2]) data.skeletons.push(DOG);
}

export function beastKit(source: Outfit, data: MotionData, dog: boolean): Outfit {
  const l = source.look;
  const names = dog
    ? ['dog_body', l.dog?.collar === 'none' ? '' : 'dog_collar', l.dog?.collar === 'coat' ? 'dog_coat' : '']
    : [
        'horse_body',
        l.mount?.barding === 'none' ? 'horse_mane' : 'horse_tail',
        'horse_tack',
        'horse_barding_' + (l.mount?.barding ?? 'cloth'),
      ];
  const parts = names.flatMap((n) => data.part.get(n) ?? []),
    dress = source.dress.slice();
  dress.fill(0, 0, 32);
  dress.fill(0, 45);
  const flags = parts.map((p) => PartFlag.worn | (/horse_(mane|tail)/.test(p.name) ? PartFlag.cards : 0));
  parts.forEach((p, i) => {
    dress[i] = p.id | flags[i];
  });
  const count = (cards: boolean) =>
    [0, 1, 2, 3].map((k) => parts.reduce((sum, p, i) => sum + (!!(flags[i] & PartFlag.cards) === cards ? p.lods[k][1] : 0), 0));
  return {
    ...source,
    parts,
    dress,
    flags,
    helmet: -1,
    heldAt: -1,
    shieldAt: -1,
    solid: count(false),
    cards: count(true),
  };
}

// The seat chain is croup -> loin -> saddle. Cache its track once per clip,
// avoiding both a GPU readback and per-rider forward kinematics.
const seats = new WeakMap<Clip, Float32Array>();
function seatTrack(data: ArmyData, clip: Clip) {
  let track = seats.get(clip);
  if (track) return track;
  const rest = data.skeletons[1].rest,
    base = new Vector3().fromArray(rest, 0);
  const loin = new Vector3().fromArray(rest, 3),
    saddle = new Vector3().fromArray(rest, 90).sub(loin);
  loin.sub(base);
  const q = new Quaternion(),
    r = new Quaternion(),
    point = new Vector3(),
    offset = new Vector3();
  const raw = new Int16Array(data.frames.buffer, data.frames.byteOffset, data.frames.length * 2);
  const root = new Float32Array(data.frames.buffer, data.frames.byteOffset, data.frames.length);
  track = new Float32Array(clip.count * 3);
  for (let i = 0; i < clip.count; i++) {
    const f = i + clip.start;
    q.fromArray(raw, f * 128).normalize();
    r.fromArray(raw, f * 128 + 4).normalize();
    point
      .copy(saddle)
      .applyQuaternion(r)
      .add(loin)
      .applyQuaternion(q)
      .add(base)
      .add(offset.fromArray(root, f * 64 + 60));
    point.y -= 0.86;
    point.toArray(track, i * 3);
  }
  seats.set(clip, track);
  return track;
}

/** Both species share the human index and pose dispatches, with their own inverse binds. */
export class Beast {
  slot: number;
  outfit: Outfit;
  cycle: number;
  frame = -1;
  riding = false;
  private idle?: Clip;
  private walk?: Clip;
  private trot?: Clip;
  private run?: Clip;
  private fall?: Clip;
  private attacks: (Clip | undefined)[];
  constructor(c: Crowd, m: Man, dog: boolean) {
    this.outfit = beastKit(m.outfit, c.data, dog);
    this.slot = c.alloc(this.outfit);
    this.cycle = m.offset;
    const get = (s: string) => c.data.clip.get((dog ? 'dog_' : 'horse_') + s);
    this.idle = get('idle');
    this.walk = get('walk');
    this.trot = get('trot');
    this.run = dog ? get('run') : get(m.seed & 1 ? 'gallop_b' : 'gallop');
    this.fall = get(!dog && m.id % 2 ? 'death_b' : 'death');
    this.attacks = dog ? [get('leap'), get('leap_attackLow'), get('leap_thrust')] : [];
  }
  draw(c: Crowd, m: Man, dog: boolean, frame: number, dt: number) {
    this.riding = false;
    if (this.slot < 0 || c.commandCount >= c.budget.live - (dog ? 0 : 1)) return false;
    const lod = m.distance < 6 ? 0 : m.distance < 16 ? 1 : m.distance < 39 ? 2 : 3;
    if (!c.solid.add(this.slot, lod, this.outfit.solid[lod])) return false;
    c.cards.add(this.slot, lod, this.outfit.cards[lod]);
    if (m.distance < 44) c.shadow.add(this.slot, 3, this.outfit.solid[3]);
    const o = c.command(),
      a = c.commands;
    a.fill(0, o, o + COMMAND_WORDS);
    const p = m.position;
    a[o] = bits(p[0]);
    a[o + 1] = bits(p[1]);
    a[o + 2] = bits(p[2]);
    a[o + 3] = bits(m.yaw);
    const attack = dog
      ? (this.attacks[m.anim - 5] ?? (m.anim === 3 ? c.data.clip.get('dog_growl') : undefined))
      : m.anim === 11
        ? c.data.clip.get('horse_rear')
        : undefined;
    const clip = !m.alive
      ? this.fall
      : (attack ?? (m.speed < 0.18 ? this.idle : m.speed < (dog ? 1.8 : 2.4) ? this.walk : !dog && m.speed < 5.5 ? this.trot : this.run));
    this.cycle = (this.cycle + (clip?.stride ? m.travel / clip.stride : dt / (clip?.seconds ?? 2))) % 1;
    if (clip) {
      const f = clip.loop
        ? this.cycle * clip.count
        : Math.min(1, clip.hit ? m.phase * clip.hit : m.elapsed / clip.seconds) * (clip.count - 1);
      const i = Math.floor(f),
        j = i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i;
      a[o + 4] = (clip.start + i) | ((clip.start + j) << 16);
      a[o + 8] = unorm2(f - i, 0);
      if (!dog && m.alive) {
        const tr = seatTrack(c.data, clip),
          t = f - i;
        const x = tr[i * 3] * (1 - t) + tr[j * 3] * t,
          z = tr[i * 3 + 2] * (1 - t) + tr[j * 3 + 2] * t;
        const sn = Math.sin(m.yaw),
          cs = Math.cos(m.yaw);
        m.seatX += x * cs + z * sn;
        m.seatZ += z * cs - x * sn;
        m.seatY = tr[i * 3 + 1] * (1 - t) + tr[j * 3 + 1] * t;
        this.riding = true;
      }
    }
    a[o + 17] = this.slot | (this.frame === frame - 1 ? 0 : 8192) | ((dog ? 2 : 1) << 16);
    a[o + 18] = half2(1, 1);
    a[o + 19] = half2(Math.min(1, m.speed * 0.52), m.alive ? 0 : Math.min(1, m.elapsed * 1.3));
    a[o + 31] = bits(this.cycle);
    a[o + 32] = clip ? 0 : 1;
    this.frame = frame;
    return true;
  }
}
