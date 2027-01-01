// One clock for eyes, balance and hands. Sampled on the render side of the same
// course as sim/heed. A warning is not spent when somebody looks at it.
import { blows, blowsOf, feels, middle, type Blow, type Felt } from '../../../shared/blow.ts';
import { TICK_RATE } from '../../../shared/constants.ts';
import type { Course } from '../../../shared/course.ts';
import type { SimEvent, Vec3 } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';
import { clamp, mix, smooth, wrap } from '../players/maths.ts';

export class Surroundings {
  tick = -Infinity;
  course?: Course | null;
  list: Blow[] = [];
  private centres = new Map<Blow, Vec3>();
  centre(b: Blow) {
    if (!this.course) return b.at;
    let at = this.centres.get(b);
    if (!at) this.centres.set(b, at = middle(this.course, b, this.tick));
    return at;
  }
  private slopes = new Map<number, { fold: number; rate: number }>();
  // A falling wall gets harder to dodge as it speeds up. Measure its tilt
  // and the last 0.4 seconds once per piece, independent of yaw.
  lean(piece: number) {
    if (!this.course || piece < 0) return;
    let v = this.slopes.get(piece);
    if (!v) {
      const angle = Math.acos(clamp(this.course.poseAt(piece, this.tick).r[4], -1, 1));
      const before = Math.acos(clamp(this.course.path(piece, this.tick - 0.4 * TICK_RATE).r[4], -1, 1));
      v = { fold: smooth(0.32, 0.64, angle), rate: (angle - before) / 0.4 };
      this.slopes.set(piece, v);
    }
    return v;
  }
  private bursts: Blow[] = [];
  private moving = new Map<Blow, number>();
  // A wall can tip for several seconds before the two-second danger
  // warning. Start the gaze when the wall moves, never while it is waiting
  // on its first key. Do not extend the sim warning or move a dust front.
  private notice(course: Course, tick: number) {
    const { starts, ends, gone } = course.state;
    for (let i = 0; i < starts.length; i++) {
      if (!starts[i] || !course.moving(i, tick) || gone.includes(i)) continue;
      for (const b of blowsOf(course, i)) {
        if (b.kind !== 'above' || b.radius < 2.5 || b.force < 0.3 || b.hit <= tick ||
            b.hit - tick > 7 * TICK_RATE || ends?.some(([k, end]) => k === i && end < b.hit)) continue;
        if (tick >= b.warn) continue;
        if (!this.moving.has(b)) {
          const a = course.poseAt(i, tick - 1), z = course.poseAt(i, tick);
          let distance = 0;
          for (let n = 0; n < 3; n++) distance += (z.p[n] - a.p[n]) ** 2;
          for (let n = 0; n < 9; n++) distance += (b.radius * (z.r[n] - a.r[n])) ** 2;
          if (distance < 0.000004) continue;
          this.moving.set(b, tick);
        }
        this.list.push(b);
      }
    }
    for (const b of this.moving.keys()) if (tick > b.hit || !this.list.includes(b)) this.moving.delete(b);
  }
  seen(b: Blow) { return this.moving.get(b) ?? b.warn; }
  // A cracking wall is not the floor. The same piece must not also
  // trigger the older random stumble in Peril.
  announced(i: number) {
    return this.list.some(b => b.piece === i && b.kind !== 'wave' && b.force >= 0.3);
  }

  // Combat explosions have no warning. Give their first frame to shock.ts,
  // then catch up with the same response as for a falling piece.
  burst(e: Extract<SimEvent, { type: 'explosion' }>, hit: number) {
    const at = e.position, r = e.radius;
    this.bursts.push({ id: ~e.seed, piece: -1, warn: hit, hit, rest: hit, kind: 'above',
      at, own: at, v: [0, 0, 0], radius: 0, outline: [[at[0], at[2]]],
      force: clamp(r / 5, 0.3, 1), reach: Math.min(38, 11 + 4 * r) });
    this.tick = -Infinity;
  }
  frame(course: Course | null | undefined, tick: number) {
    if (this.tick === tick && this.course === course) return this;
    if (tick < this.tick || this.course !== course) this.moving.clear();
    if (tick < this.tick) this.bursts.length = 0;
    this.course = course;
    this.tick = tick;
    this.centres.clear();
    this.slopes.clear();
    this.list = blows(course, tick);
    if (course) this.notice(course, tick);
    if (this.bursts.length) {
      this.bursts = this.bursts.filter(b => tick <= b.hit + 2 * TICK_RATE);
      this.list.push(...this.bursts);
    }
    return this;
  }
}

const scenes = new WeakMap<ClientContext, Surroundings>();
function scene(ctx: ClientContext) {
  let s = scenes.get(ctx);
  if (!s) scenes.set(ctx, s = new Surroundings());
  return s;
}
const clock = (ctx: ClientContext) => ctx.local?.state.clock ?? ctx.snapshot?.players[0]?.clock ?? ctx.level?.world.course?.now ?? ctx.snapshot?.tick ?? 0;
export function explosions(ctx: ClientContext, events: readonly SimEvent[]) {
  for (const e of events) if (e.type === 'explosion') scene(ctx).burst(e, clock(ctx));
}
export const forgetBlows = (ctx: ClientContext) => scenes.delete(ctx);
export const surroundings = (ctx: ClientContext) => scene(ctx).frame(ctx.level?.world.course, clock(ctx) - 1 + (ctx.alpha ?? 1));

function variation(id: number, b: Blow) {
  let h = Math.imul(id + 57, 0x9e3779b1) ^ Math.imul(b.id + 31, 0x85ebca6b) ^ b.hit;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return (h ^ (h >>> 15)) >>> 0;
}
const felt: Felt = { in: 0, d: 0, kind: 'floor', force: 0, push: [0, 0] };

/** Distances are to the outline. One dominant response even where several
 * storeys land together. Smooth the change of direction, never add the bends. */
export class Reaction {
  drop = 0; tip = 0; turn = 0; roll = 0;
  nod = 0; away = 0; guard = 0; balance = 0; lower = 0;
  /** Something is coming down on him and he knows it. */ get fears() { return this.guard > 0.01 || this.drop > 0.005 || Math.abs(this.tip) > 0.01; }
  spread = 0; check = 0; shove = 0;
  rail = 0;
  brace = 0;
  facing = 0;
  readonly hand: Vec3 = [0, 0, 0];
  private last = -Infinity;
  private hitAge = Infinity;
  private covering?: Blow;
  private shoulder = 0;
  private kick = 0;
  // Only a real contact may throw the hips forward. An arch hitting the
  // ground can be a second or more ahead of the moving air reaching him.
  contact(push: Vec3, yaw: number) {
    this.kick = clamp(-(push[0] * Math.sin(yaw) + push[2] * Math.cos(yaw)) / 3, -1, 1);
    this.hitAge = 0;
  }

  step(field: Surroundings | undefined, at: Vec3, yaw: number, id: number, dt: number, busy = 0, grips = false, airborne = false) {
    this.brace = 0;
    if (!field || field.tick < this.last || field.tick - this.last > 10) {
      this.drop = this.tip = this.turn = this.roll = this.nod = this.away = this.guard = this.balance = this.spread = this.check = this.shove = this.lower = this.rail = 0;
      this.last = field?.tick ?? -Infinity;
      this.covering = undefined;
      if (!field) { this.hitAge = Infinity; return; }
    }
    const { course, tick, list } = field;
    this.last = tick;
    this.hitAge += dt;
    const kick = this.kick * smooth(0, 0.09, this.hitAge) * smooth(0.39, 0.16, this.hitAge);
    if (!list.length && !kick && !this.shove && !this.check && !this.lower && !this.rail && !this.away && !this.nod && !this.turn) return;
    let on: number | undefined, covering: Blow | undefined, shoulder = 0;
    let best = 0, tip = 0, drop = 0, turn = 0, roll = 0, nod = 0, away = 0, guard = 0, balance = 0, spread = 0, lower = 0, check = 0;
    for (const b of list) {
      if (Math.abs(at[0] - b.at[0]) > b.radius + b.reach || Math.abs(at[2] - b.at[2]) > b.radius + b.reach) continue;
      if (b.piece >= 0 && course) on ??= course.under(at, tick);
      const f = feels(b, at, tick, on ?? -1, null, felt);
      if (f.force <= 0.012) continue;
      const h = variation(id, b), wave = f.kind === 'wave';
      // Explosions above a balcony or below a bridge still have a blast
      // and debris. Only course pieces can crack in midair on the way down.
      const floor = f.kind === 'floor' && (b.piece >= 0 || b.kind === 'floor');
      if (airborne && floor) continue;
      const delay = 0.025 + (h & 255) * 0.00052;
      const t = -f.in - delay, age = (tick - field.seen(b)) / TICK_RATE - delay;
      // Eyes lead the shoulders. A moving front reaches each body separately.
      const riding = on !== undefined && on >= 0 && on === b.piece;
      const overhead = b.kind === 'above' && !riding;
      const high = floor && overhead && b.piece >= 0;
      // A crack half way down the wall draws the eyes. It does not throw
      // out a hand or outrank the warning of the wall reaching the street.
      const watch = wave ? 0 : smooth(0, 0.22, age) * smooth(0.14, -0.12, t) *
        (overhead ? 0.56 + 0.44 * smooth(-2.5, -1.2, t) : smooth(-2.2, -1.75, t));
      const ready = smooth(0, 0.34, age) * smooth(wave ? -0.55 : -1.6, -0.08, t) * smooth(0.28, 0.02, t);
      const catchStep = smooth(0, 0.16, t) * smooth(0.66, 0.19, t);
      const stay = smooth(0, 0.24, t) * smooth(1.97 - delay - busy * 0.78, 1.43 - busy * 0.89, t);
      const glance = overhead && !high ? smooth(0.92, 1.43, t) : 0;
      const back = glance * smooth(2 - delay, 1.66, t) * (1 - busy);
      const power = clamp(Math.sqrt(f.force) * (1.18 + ((h >>> 8) & 255) / 1150));
      const score = power * Math.max(0.42 * watch, high ? 0 : 0.6 * ready, high ? 0 : stay + catchStep * 0.42, high ? 0 : back * 0.36);
      if (score <= best) continue;
      best = score;
      const opening = riding && floor && b.force === 1 && grips ? course?.def.pieces?.[b.piece]?.braceAt : undefined;
      const target = opening ?? (course && watch && !riding ? field.centre(b) : b.at);
      const dx = at[0] - target[0], dz = at[2] - target[2];
      const angle = wrap(Math.atan2(dx, dz) - yaw), look = clamp(angle, -1.3, 1.3);
      // Look into the stop as soon as the warning reaches the rider. Give
      // the hand and knees time to take the weight before the last second.
      this.brace = opening ? smooth(0, 0.55, age) * smooth(0.16, 0, -f.in) * (1 - busy) : 0;
      if (opening) this.facing = Math.atan2(dx, dz);
      // As the top passes across the sightline the nearer shoulder changes.
      // Shift the load through centre instead of snapping from left to right.
      const side = clamp(Math.sin(angle) * 2.25 + (h & 65536 ? 0.32 : -0.32), -1, 1);
      const close = smooth(0.35, 0.8, f.force);
      const focus = power * (watch + back * 0.75) * (1 - busy * (0.8 - 0.42 * close));
      const k = power * (1 - busy * (0.43 - 0.32 * close));
      const cough = wave ? Math.pow(Math.max(0, Math.sin((t - 0.42) * 15)), 5) * smooth(0.4, 0.6, t) * stay : 0;
      // Shift onto the back foot first. As the wall pitches through
      // 20–37 degrees, soften the knees and bring the head down.
      const lean = overhead && !high && t < 0.15 && b.radius >= 2.5 ? field.lean(b.piece) : undefined;
      const duck = lean ? lean.fold * smooth(-2, -1.35, t) * smooth(0, 0.32, age) * smooth(0.15, -0.15, t) : 0;
      check = overhead ? (1 - duck * 0.78) * k * watch * smooth(0.08, 0.42, age) * smooth(-0.03, -0.65, t) : 0;
      const bend = high ? 0 : k * (0.32 * ready + 0.59 * duck + 0.8 * stay + 0.35 * catchStep + 0.21 * cough);
      drop = (floor ? 0.22 : 0.19) * bend + 0.065 * check + 0.024 * duck + 0.065 * close * ready * (1 - stay) * (1 - duck * 0.6);
      tip = (floor ? 0.32 : 0.49) * bend - check * 0.14;
      turn = look * focus * 0.27 - side * (check * 0.45 * smooth(0.98, 1.3, age) + bend * (floor ? 0.15 : 0.45));
      // Once the arm is up, offer the shoulder to the debris. Keep
      // the sights steady when the player takes aim.
      const shield = duck * smooth(-1.05, -0.28, t) * (1 - busy);
      // The centre can pass right across the sightline. Keep the
      // shoulder chosen when the hand left the rifle until contact.
      shoulder = this.covering === b ? this.shoulder : side >= 0 ? 1 : -1;
      turn = mix(turn, -shoulder * k * 0.74, shield);
      roll = high ? 0 : side * k * ((floor ? 0.24 : 0.16) * catchStep + 0.065 * stay + 0.085 * back);
      nod = (high ? 0 : k * (0.34 * stay + 0.17 * catchStep + 0.18 * cough)) - focus * (1 - 0.93 * duck) * clamp(Math.atan2(target[1] - at[1] - 1.55, Math.hypot(dx, dz)), -0.32, 0.55);
      away = look * focus * 0.79 * (1 - shield) - shoulder * k * 0.42 * shield - (high ? 0 : side * k * stay * (wave ? 0.87 : 0.62 * (1 - glance)));
      // The knees release their preload on impact. The hand must stay up
      // while that happens, even as the torso folds underneath it.
      // A fast outer edge gets the hand moving earlier than a slow slab.
      const fast = lean ? smooth(4.5, 5.4, b.radius * lean.rate) : 0;
      // Do not drop the wrist if the last key brakes a fast rotation.
      const early = Math.max(duck * fast, this.covering === b && t < 0 ? this.guard : 0);
      covering = early > 0 ? b : undefined;
      const raise = wave ? smooth(0, 0.27, t) : Math.max(early, smooth(-0.6, -0.1, t) * smooth(0, 0.31, age));
      guard = floor ? 0 : clamp(power * (wave ? 2.4 : 1.58)) * raise * smooth(wave ? 1.36 : 1.98 - delay, wave ? 0.88 : 1.52, t) * (1 - busy);
      balance = floor && !high ? clamp(power * (ready * 0.76 + stay + catchStep * 0.3)) : 0;
      // On a distant floor impact the knees prepare first. Only somebody
      // riding the moving floor reaches out before it actually jerks.
      spread = riding ? balance : floor && !high ? power * catchStep * 0.68 : 0;
      if (this.brace > 0) {
        drop = Math.max(drop, 0.19 * this.brace);
        tip = Math.max(tip, 0.26 * this.brace);
        nod = Math.max(nod, 0.29 * this.brace);
        balance = spread = Math.max(balance, this.brace);
      }
      lower = Math.max(bend, this.brace);
    }
    const blend = 1 - Math.exp(-dt * (kick ? 32 : best ? 21 : 10));
    this.drop = mix(this.drop, drop, blend);
    this.tip = mix(this.tip, tip, blend);
    this.turn = mix(this.turn, turn, blend);
    this.roll = mix(this.roll, roll, blend);
    this.nod = mix(this.nod, nod, blend);
    this.away = mix(this.away, away, blend);
    this.covering = covering;
    this.shoulder = shoulder;
    this.guard = mix(this.guard, guard, blend);
    this.spread = mix(this.spread, spread, blend);
    this.balance = mix(this.balance, balance, blend);
    this.check = mix(this.check, check, blend);
    this.shove = mix(this.shove, kick, blend);
    this.lower = mix(this.lower, lower, blend);
    const hold = grips && balance > 0.02 && (spread > 0.01 || this.rail > 0.02) && course?.handhold(at, tick, 0.73);
    let reach = 0;
    if (hold) {
      const x = hold.at[0] - at[0], z = hold.at[2] - at[2], s = Math.sin(yaw), c = Math.cos(yaw);
      const right = x * c - z * s, behind = x * s + z * c;
      if (behind < 0.24 && Math.hypot(right + 0.18, behind) < 0.65) {
        this.hand[0] = right; this.hand[1] = hold.at[1] - at[1]; this.hand[2] = behind;
        reach = clamp(balance * 1.6) * (1 - busy);
      }
    }
    this.rail = mix(this.rail, reach, blend);
    if (!best && !kick && Math.abs(this.shove) < 0.001 && this.lower < 0.0001 && this.rail < 0.0001 && Math.abs(this.away) + Math.abs(this.nod) < 0.001) {
      this.drop = this.tip = this.turn = this.roll = this.nod = this.away = this.guard = this.balance = this.spread = this.check = this.shove = this.lower = this.rail = 0;
    }
  }
}
