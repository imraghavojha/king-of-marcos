import type { ClientContext } from '../../core/context.ts';
import type { SimEvent, Vec3, WeaponId } from '../../../shared/types.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';
import { splash, contactSound } from './land.ts';
import type { Man } from './march.ts';

type EventOf<T> = Extract<SimEvent, { type: T }>;
export type Strike = EventOf<'soldierHit'>;
export type Fatal = EventOf<'soldierDeath'>;
type Shot = EventOf<'shot'>;
type Blast = EventOf<'explosion'>;
export const clamp01 = (a: number) => Math.max(0, Math.min(1, a));
const kinds: WeaponId[] = ['pistol', 'pumpShotgun', 'carbine', 'beltFed', 'battleRifle', 'leverAction', 'huntingRifle', 'fiftyCal'];

export function floorAt(ctx: ClientContext, x: number, y: number, z: number) {
  return ctx.world.floorBelow?.(x, z, y) ?? ctx.world.groundHeight(x, z);
}

// The local prediction path can consume the shot echo. Magnitude identifies
// a weapon family when the impact is all that survives a snapshot.
function identify(e: Fatal, ctx: ClientContext, shot?: Shot): WeaponId | undefined {
  if (e.cause !== 'bullet') return;
  const magnitude = Math.hypot(...e.impulse);
  if (shot && Math.abs(WEAPON_STATS[shot.weapon].knockback - magnitude) < 0.18) return shot.weapon;
  // A predicted local echo may have been consumed on a preceding frame.
  // Disambiguate equal knockback (e.g. carbine and double barrel) by ray.
  const local = ctx.local,
    gun = local?.state.weapon;
  if (local && gun && Math.abs(WEAPON_STATS[gun].knockback - magnitude) < 0.18) {
    const x = e.position[0] - local.position[0],
      z = e.position[2] - local.position[2];
    const dot = x * e.impulse[0] + z * e.impulse[2];
    if (dot > 0.94 * Math.hypot(x, z) * Math.hypot(e.impulse[0], e.impulse[2])) return gun;
  }
  for (const kind of kinds) if (Math.abs(WEAPON_STATS[kind].knockback - magnitude) < 0.18) return kind;
}
export class DeathMotion {
  descent?: import('./stairs.ts').Descent;
  age = 0;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  dx: number;
  dz: number;
  spin: number;
  pitch: number;
  roll = 0;
  support = 0;
  transfer = 1;
  delay = 0;
  rate = 1;
  stepCount = 0;
  linger = false;
  sever = false;
  splash = false;
  sleeping = false;
  readonly struck: number;
  readonly side: number;
  readonly weapon?: WeaponId;
  readonly heavy: boolean;
  readonly blast: boolean;
  readonly wet: number;
  readonly mounted: boolean;
  readonly saddle?: Vec3;
  readonly random: number;
  readonly clip: string;
  readonly baseYaw: number;
  readonly hitHeight: number;

  readonly startY: number;

  gear = 0;

  constructor(m: Man, e: Fatal, ctx: ClientContext, hit?: Strike, shot?: Shot, blast?: Blast) {
    const weapon = (this.weapon = identify(e, ctx, shot));
    const seed = Math.imul(m.seed ^ (m.id * 571) ^ (shot?.seed ?? blast?.seed ?? 0), 0x9e3779b1) >>> 0;
    const noise = (this.random = seed / 4294967296);
    this.wet = ctx.environment.wetness;
    this.baseYaw = m.yaw;
    const cs = Math.cos(m.yaw),
      sn = Math.sin(m.yaw);
    this.x = m.position[0] + m.seatX + m.staggerX;
    this.startY = this.y = m.position[1];
    this.z = m.position[2] + m.seatZ + m.staggerZ;
    this.mounted = !!(m.flags & 8 || m.outfit.look.mount);
    this.heavy = m.outfit.look.body === 'plate' || m.unit === 5;
    const weight = this.heavy ? 0.73 : m.outfit.look.body === 'mail' ? 0.87 : 1;
    let x = e.impulse[0],
      z = e.impulse[2],
      range = Infinity;
    const power = Math.hypot(x, z);
    const blown = (this.blast = e.cause === 'blast');
    if (blown && blast) {
      x = this.x - blast.position[0];
      z = this.z - blast.position[2];
    }
    if (weapon) {
      if (shot && shot.weapon === weapon) range = Math.hypot(this.x - shot.origin[0], this.z - shot.origin[2]);
      else if (ctx.snapshot)
        for (const p of ctx.snapshot.players) range = Math.min(range, Math.hypot(this.x - p.position[0], this.z - p.position[2]));
    }
    const length = Math.hypot(x, z);
    const dx = (this.dx = length > 0.01 ? x / length : sn),
      dz = (this.dz = length > 0.01 ? z / length : cs);
    const part = hit?.part;
    const offset = hit ? (hit.position[0] - m.position[0]) * cs - (hit.position[2] - m.position[2]) * sn : 0;

    this.hitHeight = hit ? hit.position[1] - this.y : 1.23;
    const side = (this.side = offset < -0.035 ? -1 : offset > 0.035 ? 1 : noise > 0.5 ? 1 : -1);
    this.struck = part === 'head' ? 5 : part === 'arm' ? (side < 0 ? 7 : 14) : part === 'leg' ? (side < 0 ? 21 : 25) : 3;
    const running = Math.hypot(m.vx, m.vz) > 2.1;
    const scatter = weapon === 'pumpShotgun' || weapon === 'doubleBarrel' || weapon === 'autoShotgun';
    const magnum = weapon === 'fiftyCal',
      rifle = weapon === 'battleRifle' || weapon === 'huntingRifle' || weapon === 'leverAction';
    const near = clamp01((24 - range) / 16);
    let recoil = 1.1 + noise * 0.55,
      lift = 0.05;
    this.spin = side * (0.4 + noise * 1.4);
    this.pitch = 1.1;
    let clip = 'death_back';
    if (blown) {
      const k = clamp01(blast ? 1 - Math.hypot(x, this.y + 1 - blast.position[1], z) / blast.radius : e.impulse[1] / 8);
      recoil = 2.4 + k * 5.55;
      lift = 2.2 + k * 5.6;
      this.pitch = (noise > 0.5 ? 1 : -1) * (3.8 + 4.6 * k);
      this.spin = side * (1.6 + noise * 2.5);
      clip = 'death_thrown';
      this.sever = k > 0.66 && noise < 0.46;
    } else if (e.cause === 'vehicle' || this.mounted) {
      recoil = Math.min(8, Math.max(3, power * 0.67));
      lift = 2.2;
      this.pitch = 4.7;
      clip = 'death_thrown';
    } else if (scatter) {
      // Keep the punch inside eight metres, then lose the lift and torque
      // along with the shove. At the edge of the pattern the knees give way.
      const spread = clamp01((21 - range) / 13);
      const force = spread * spread * (3 - 2 * spread);
      this.transfer = 0.19 + 0.81 * force;
      recoil = 0.38 + 2.82 * force;
      lift = 0.01 + 0.5 * force;
      this.pitch = 0.34 + (1.91 + noise * 1.4) * force;
      this.spin *= this.transfer;
      clip = force > 0.45 ? 'death_thrown' : noise < 0.45 ? 'death_knees' : 'death_back';
    } else if (rifle || magnum) {
      recoil = magnum ? 6.6 : (weapon === 'battleRifle' ? 2.85 : 3.45) + near * 0.8;
      // It throws him back and takes his feet from under him. It lifts nobody.
      lift = magnum ? 0.2 : 0.05 + near * 0.1;
      this.pitch = magnum ? 3.4 : 2.25 + noise * 1.4;
      this.sever = magnum && part === 'leg';
      clip = 'death_thrown';
    } else if (weapon === 'beltFed') {
      recoil = 2.25 + noise;
      lift = 0.56;
      this.pitch = 2;
      this.spin *= 2.3;
      clip = 'death_spin';
    } else if (running) {
      recoil *= 0.4;
      clip = 'death_knees';
      this.pitch = 2.7;
    } else if (weapon === 'pistol' || weapon === 'carbine' || weapon === 'crossbow') {
      this.delay = 0.43 + noise * 0.23;
      this.stepCount = noise < 0.5 ? 2 : 3;
      recoil = 1.35 + noise * 0.62;
      clip = noise < 0.5 ? 'death_knees' : 'death_back';
    } else if (e.cause === 'fire' || e.cause === 'fall') {
      recoil = 0.25;
      clip = 'death_knees';
    }
    if (!blown && e.cause === 'bullet') {
      if (part === 'head') {
        this.delay = 0;
        this.pitch *= 0.5;
        this.rate = 1.85;
        lift *= 0.38;
        recoil *= magnum || scatter ? 0.92 : 0.69;
        clip = 'death_back';
      } else if (part === 'leg') {
        this.delay = 0;
        this.pitch = -3.9;
        lift *= 0.24;
        recoil *= 0.48;
        clip = 'death_knees';
      } else if (part === 'arm' || Math.abs(offset) > 0.18) {
        this.delay = 0;
        this.spin = side * (5.6 + noise * 2.6) * this.transfer;
        clip = this.transfer < 0.5 ? 'death_side' : 'death_spin';
      }
    }
    if (weapon === 'beltFed' && !this.mounted && part !== 'leg') {
      // Keep the incoming translation. A grazing hit turns one shoulder
      // down while another man pitches over his planted foot.
      const runSign = dx * m.vx + dz * m.vz >= 0 ? 1 : -1;
      // Immediate head collapses still follow the runner's momentum.
      const head = part === 'head';
      if (part === 'arm' || Math.abs(offset) > 0.18 || noise < (head ? 0.23 : 0.32)) {
        this.roll = side * (3.6 + noise * 1.8);
        this.pitch *= 0.27;
        clip = 'death_side';
      } else if (noise < (head ? 0.5 : 0.74)) {
        this.pitch = running ? (head ? 2.1 : 3.5) * runSign : head ? -1.6 : -2.65;
        clip = running ? 'death_knees' : 'death_spin';
      } else {
        if (!head) this.pitch = 2.6;
        clip = 'death_back';
      }
    } else if (running && !blown && part !== 'head' && !magnum && !scatter && !rifle) {
      this.pitch = dx * m.vx + dz * m.vz >= 0 ? 3.5 : -3.5;
      clip = 'death_knees';
    }
    if (
      !blown &&
      !running &&
      !magnum &&
      !scatter &&
      !rifle &&
      !this.mounted &&
      weapon !== 'beltFed' &&
      part === 'torso' &&
      (seed & 7) === 0 &&
      range > 8
    ) {
      let alone = true;
      if (ctx.snapshot)
        for (const player of ctx.snapshot.players)
          if (Math.hypot(player.position[0] - this.x, player.position[2] - this.z) < 7) alone = false;
      const formation = ctx.snapshot?.soldiers;
      if (formation && alone)
        for (let i = 0; i < formation.count; i++) {
          if (
            formation.id[i] !== m.id &&
            Math.abs(formation.y[i] - this.y) < 2 &&
            Math.hypot(formation.x[i] - this.x, formation.z[i] - this.z) < 2
          ) {
            alone = false;
            break;
          }
        }
      if (alone) {
        this.linger = true;
        clip = 'death_sit';
        this.delay = 0;
        this.rate = 0.59;
        recoil = 0.43;
      }
    }
    this.clip = clip;
    const scale = weight * (0.91 + 0.18 * noise);
    const carry = running ? 1.06 : 0.69;
    this.vx = m.vx * carry + dx * recoil * scale;
    this.vz = m.vz * carry + dz * recoil * scale;
    this.vy = m.vy * 0.66 + lift * scale + (running && !blown ? 0.2 : 0);
    if (part === 'leg' && !blown) {
      this.vx -= sn * 1.9;
      this.vz -= cs * 1.9;
    }
    if (this.mounted) {
      this.saddle = [m.position[0], m.position[1], m.position[2]];
      this.y += m.seatY;
    }
    if (this.heavy) {
      this.spin *= 0.66;
      this.pitch *= 0.76;
      this.roll *= 0.76;
      this.rate *= 1.14;
    }
  }
  // Outside the articulated budget let a prepared pose ride a ballistic root.
  // Route is retained after the animation freezes, including through culling.
  animate(m: Man, dt: number, ctx: ClientContext) {
    if (m.frozen) {
      m.position[0] = this.x;
      m.position[1] = this.y;
      m.position[2] = this.z;
      m.yaw = this.baseYaw + this.spin * 0.36;
      return;
    }
    this.age += dt;
    if (!this.sleeping) {
      const oldY = this.y;
      const x = this.x + this.vx * dt,
        z = this.z + this.vz * dt;
      const grounded = this.age <= this.delay;
      const wall = ctx.level?.world.blocked(x, oldY + 0.18, z, 0.15, 0.49, true);
      if (wall) {
        this.descent = undefined;
        this.vx *= -0.14;
        this.vz *= -0.14;
      } else {
        this.x = x;
        this.z = z;
      }
      const floor = floorAt(ctx, this.x, oldY + 0.34, this.z);
      const water = ctx.level?.world.waterHeight(this.x, this.z) ?? -Infinity;
      if (!grounded) this.vy -= dt * 10.8;
      this.y = Math.max(floor, oldY + dt * this.vy);
      if (!this.splash && this.y < water) {
        this.splash = true;
        splash(ctx, x, water, z, Math.abs(this.vy), m.id);
      }
      this.y = Math.max(water - 0.15, this.y);
      if (this.y === floor || this.y <= water - 0.15) {
        this.vy = 0;
        if (!grounded) {
          const slope = this.descent;
          if (slope && !this.splash && this.age > this.delay + 0.28) {
            const { foot, dx, dz, acceleration } = slope;
            const left = (foot[0] - this.x) * dx + (foot[2] - this.z) * dz;
            if (left < 0.55 || this.y < foot[1] - 0.2 || this.age > this.delay + 3.2) this.descent = undefined;
            else {
              const along = this.vx * dx + this.vz * dz;
              const speed = Math.min(3.4, along + acceleration * dt);
              const across = (this.vx * dz - this.vz * dx) * Math.exp(-dt * 6);
              this.vx = speed * dx + across * dz;
              this.vz = speed * dz - across * dx;
            }
          } else {
            const drag = Math.exp(-dt * (4.8 - this.wet * 2.6));
            this.vx *= drag;
            this.vz *= drag;
          }
        }
        if (this.age > this.delay + 1.6 && Math.hypot(this.vx, this.vz) < 0.1) this.sleeping = true;
      }
    }
    if (m.distance < 42 && this.age > 0.32) {
      if (!(this.gear & 1) && this.age > 0.72 && m.outfit.shieldAt >= 0 && m.shield) {
        this.gear |= 1;
        contactSound(ctx, 'shield', this.x, this.y, this.z, 3.8);
      }
      if (!(this.gear & 2) && this.age > 0.93 && m.outfit.heldAt >= 0) {
        this.gear |= 2;
        contactSound(ctx, 'weapon', this.x, this.y, this.z, 4.4);
      }
    }
    m.position[0] = this.x;
    m.position[1] = this.y;
    m.position[2] = this.z;
    m.yaw = this.baseYaw + this.spin * 0.36 * (1 - Math.exp(-this.age * 3.6));
    const h = Math.max(0.15, 1 - clamp01((this.age - this.delay) * this.rate * 1.14));
    m.head[0] = m.chest[0] = this.x;
    m.head[2] = m.chest[2] = this.z;
    m.head[1] = this.y + 1.65 * h;
    m.chest[1] = this.y + 1.28 * h;
  }
}

/** What a blast does to those it does not wound: near it they are pushed off their feet's line, further out they duck. Runs in the frame of the flash. */
export function shock(men: readonly (Man | undefined)[], e: Blast) {
  if (e.kind === 'firework') return;
  const [x, y, z] = e.position,
    far = e.radius * 4.5;
  for (const m of men) {
    if (!m?.alive || m.physics) continue;
    const dx = m.position[0] - x,
      dz = m.position[2] - z,
      d = Math.hypot(dx, dz);
    if (d > far || Math.abs(m.position[1] - y) > e.radius * 2) continue;
    const near = clamp01(1 - (d - e.radius * 0.6) / (e.radius * 1.9)),
      cs = Math.cos(m.yaw),
      sn = Math.sin(m.yaw),
      ux = dx / Math.max(d, 0.01),
      uz = dz / Math.max(d, 0.01);
    m.flinch = 1;
    // The sound is there before anybody can think. Only how long they stay down differs.
    m.duck = 0.45 + 0.75 * near + 0.5 * m.offset;
    m.freeze = near > 0.25 || m.offset < 0.4 ? 0.3 + 0.4 * near : 0;
    m.staggerX = Math.max(-0.45, Math.min(0.45, m.staggerX + ux * 0.42 * near));
    m.staggerZ = Math.max(-0.45, Math.min(0.45, m.staggerZ + uz * 0.42 * near));
    m.push = 0.5 * near * (ux * sn + uz * cs);
    m.side = 0.5 * near * (ux * cs - uz * sn);
  }
}
