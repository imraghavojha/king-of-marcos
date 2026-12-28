import { Incline, animalFloor, clothFloor, RESTING } from './incline.ts';
import type { WorldQuery } from '../../core/context.ts';
import { casts } from '../../core/near.ts';
import { settleHorses } from './horse-fall.ts';
import { hangTail, shortCloaks } from './riding.ts';
import { fitHorse } from './tack.ts';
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
const prepared = new WeakSet<MotionData>();
export function prepareBeasts(data: MotionData) {
  if (prepared.has(data)) return;
  prepared.add(data);
  if ('vertices' in data) {
    shortCloaks(data as ArmyData);
    hangTail(data as ArmyData);
    try {
      fitHorse(data as ArmyData);
    } catch (error) {
      console.warn('Using original horse tack.', error);
    }
  }
  if (!data.skeletons[1]) data.skeletons.push(HORSE);
  if (!data.skeletons[2]) data.skeletons.push(DOG);
  settleHorses(data);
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
  dress[43] &= ~RESTING;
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

/** A gait takes over from the last one in this many seconds. */
const FADE = 0.22;
/** Metres per second at which a horse changes up and down. Down later than up, or it would flicker at the border. */
const UP = [0.22, 2.4, 5.5], DOWN = [0.1, 2, 4.9];
/** Radians by which it is drawn turned towards the way it goes, away from where the snapshot says that it looks. As far as a rider's hips can turn under his shoulders. */
const TURNS = 0.8;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Both species share the human index and pose dispatches, with their own inverse binds. */
export class Beast {
  slot: number;
  outfit: Outfit;
  cycle: number;
  frame = -1;
  riding = false;
  /** How far the horse is turned from where its rider looks. His hips go with it. */
  aside = 0;
  /** The hooves that are down stay where they are, gaits fade. Off: ?hooves=0, as it was before. */
  stands = true;
  private gait = 0;
  private back = false;
  private last?: Clip;
  private now?: Clip;
  private fade = 1;
  private idle?: Clip;
  private walk?: Clip;
  private trot?: Clip;
  private run?: Clip;
  private fall?: Clip;
  private bed?: Incline;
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
  draw(c: Crowd, m: Man, dog: boolean, frame: number, dt: number, world?: WorldQuery) {
    this.riding = false;
    if (this.slot < 0 || c.commandCount >= c.budget.live - (dog ? 0 : 1)) return false;
    const lod = m.distance < 6 ? 0 : m.distance < 16 ? 1 : m.distance < 39 ? 2 : 3;
    // It stands before the player or right at the lens: as with a man, see index.ts.
    const veiled = m.veil > 0.03 && c.cards.add(this.slot | 32768, lod, this.outfit.solid[lod]);
    if (!veiled && !c.solid.add(this.slot, lod, this.outfit.solid[lod])) return false;
    c.cards.add(this.slot, lod, this.outfit.cards[lod]);
    if (m.distance < 44 && casts(m.veil)) c.shadow.add(this.slot, 3, this.outfit.solid[3]);
    const o = c.command(),
      a = c.commands;
    a.fill(0, o, o + COMMAND_WORDS);
    // Keep the mount's own fall at the take-off point while its rider flies.
    const p = m.dying?.saddle ?? m.position;
    a[o] = bits(p[0]);
    a[o + 1] = bits(p[1]);
    a[o + 2] = bits(p[2]);
    const stands = this.stands && !dog,
      fresh = this.frame !== frame - 1;
    if (stands && m.alive) this.heed(m, dt, fresh);
    else this.aside = 0;
    const yaw = m.yaw + this.aside;
    a[o + 3] = bits(m.dying?.baseYaw ?? yaw);
    if (!m.alive && world) {
      const bed = this.bed ??= new Incline();
      if (animalFloor(bed, world, p, m.dying?.baseYaw ?? yaw, dog) && clothFloor(this.outfit.dress, this.outfit.parts.length, bed))
        c.redress(this.slot, 29, 44);
      const t = Math.min(1, m.elapsed * 1.3);
      a[o + 1] = bits(p[1] + bed.lift * t);
      a[o + 16] = half2(bed.dx * t, bed.dz * t);
    } else if (this.bed) {
      this.bed = undefined;
      if (clothFloor(this.outfit.dress, this.outfit.parts.length)) c.redress(this.slot, 43, 44);
    }
    const attack = dog
      ? (this.attacks[m.anim - 5] ?? (m.anim === 3 ? c.data.clip.get('dog_growl') : undefined))
      : m.anim === 11
        ? c.data.clip.get('horse_rear')
        : undefined;
    const clip = !m.alive
      ? this.fall
      : (attack ??
        (stands
          ? [this.idle, this.walk, this.trot, this.run][this.gait]
          : m.speed < 0.18
            ? this.idle
            : m.speed < (dog ? 1.8 : 2.4)
              ? this.walk
              : !dog && m.speed < 5.5
                ? this.trot
                : this.run));
    // Sideways and back only that part of the way counts which goes along the horse.
    const along = stands && m.speed > 0.05 ? Math.cos(this.slant(m)) : 1;
    this.cycle = (this.cycle + (clip?.stride ? (m.travel * along) / clip.stride : dt / (clip?.seconds ?? 2)) + 1) % 1;
    if (clip !== this.now) {
      this.last = this.now;
      this.now = clip;
      this.fade = fresh || !stands || !m.alive || !this.last?.loop || !clip?.loop ? 1 : 0;
    }
    this.fade = Math.min(1, this.fade + dt / FADE);
    if (clip) {
      const f = clip.loop
        ? this.cycle * clip.count
        : Math.min(1, clip.hit ? m.phase * clip.hit : m.elapsed / clip.seconds) * (clip.count - 1);
      const old = this.fade < 1 && this.last ? this.last : undefined,
        w = old ? 1 - this.fade * this.fade * (3 - 2 * this.fade) : 0,
        i = this.put(a, o + 4, clip, f),
        g = old ? this.cycle * old.count : 0;
      if (old) this.put(a, o + 5, old, g);
      a[o + 8] = unorm2(f - i, g - Math.floor(g));
      a[o + 10] = unorm2(w, 0);
      if (!dog && m.alive) {
        const at = this.seat(c.data, clip, f, 1 - w, [0, 0, 0]);
        if (old) this.seat(c.data, old, g, w, at);
        const sn = Math.sin(yaw),
          cs = Math.cos(yaw);
        m.seatX += at[0] * cs + at[2] * sn;
        m.seatZ += at[2] * cs - at[0] * sn;
        m.seatY = at[1];
        this.riding = true;
      }
    }
    // The pose shader keeps the hooves (`hooves` in compute.ts): 1 while it goes, 2 while it stands.
    a[o + 35] = stands && m.alive && clip !== undefined && clip.loop ? (this.gait ? 1 : 2) : 0;
    a[o + 17] = this.slot | (this.frame === frame - 1 ? 0 : 8192) | ((dog ? 2 : 1) << 16);
    a[o + 18] = half2(1, 1);
    a[o + 19] = half2(Math.min(1, m.speed * 0.52), m.alive ? 0 : Math.min(1, m.elapsed * 1.3));
    a[o + 24] = veiled ? Math.round(m.veil * 255) : 0;
    a[o + 31] = bits(this.cycle);
    a[o + 32] = clip ? 0 : 1;
    this.frame = frame;
    return true;
  }
  /** Two frames of a clip into one word. */
  private put(a: Uint32Array, o: number, clip: Clip, f: number) {
    const i = Math.min(clip.count - 1, Math.floor(f)),
      j = i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i;
    a[o] = (clip.start + i) | ((clip.start + j) << 16);
    return i;
  }
  private seat(data: ArmyData, clip: Clip, f: number, w: number, out: [number, number, number]) {
    const tr = seatTrack(data, clip),
      i = Math.min(clip.count - 1, Math.floor(f)),
      j = i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i,
      t = f - i;
    for (let k = 0; k < 3; k++) out[k] += (tr[i * 3 + k] * (1 - t) + tr[j * 3 + k] * t) * w;
    return out;
  }
  /** Radians between the horse as it is drawn and the way it goes. */
  private slant(m: Man) {
    return wrap(Math.atan2(-m.vx, -m.vz) - m.yaw - this.aside);
  }
  /** Which gait, and where the horse looks. */
  private heed(m: Man, dt: number, fresh: boolean) {
    const v = m.speed;
    if (fresh) {
      this.gait = v > UP[2] ? 3 : v > UP[1] ? 2 : v > UP[0] ? 1 : 0;
      this.aside = 0;
    } else if (this.gait < 3 && v > UP[this.gait]) this.gait++;
    else if (this.gait && v < DOWN[this.gait - 1]) this.gait--;
    let want = 0;
    if (Math.hypot(m.vx, m.vz) > 0.3) {
      const way = wrap(Math.atan2(-m.vx, -m.vz) - m.yaw),
        far = Math.abs(way);
      // Once it goes backward it does so until the way is clearly ahead of it again.
      this.back = far > (this.back ? 1.4 : 1.9);
      want = Math.max(-TURNS, Math.min(TURNS, this.back ? wrap(way + Math.PI) : way));
    }
    const step = (want - this.aside) * (1 - Math.exp(-8 * dt));
    this.aside += Math.max(-3 * dt, Math.min(3 * dt, step));
  }
}
