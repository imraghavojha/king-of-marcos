// Where two feet stand. A foot is either down, and then it does not move in the world at all, or it is on its way to a place that was
// chosen when it left the ground. The clip gives the rhythm, the height of the swing and the roll of the shoe; the place is ours.
// No three.js, no clock, no chance: the same calls give the same feet. Nothing is allocated after `new Feet()`.
import { clamp, ease, mix, qaxis, qblend, qmul, rotate, smooth, wrap } from '../players/maths.ts';

/** Height of the floor at a place, not higher than `max`. */
export type Ground = (x: number, z: number, max: number) => number;
/** What the feet have to know each frame. One of these is kept and filled again. */
export interface Going {
  /** Where the simulation has the body, and how fast it really goes. */
  x: number; y: number; z: number; vx: number; vz: number;
  /** Which way the shoes should point, world radians, and how fast that turns. */
  yaw: number; spin: number;
  /** Legs are walking, and not standing. */
  walks: boolean;
  /** On the floor. In the air the feet belong to the clip. */
  floor: boolean;
  /** Seconds for two steps, and which share of it a foot is down. */
  cycle: number; duty: number;
  /** For left and right: how far through its own cycle, 0 where the clip puts it down. */
  at: [number, number];
  /** Where the clip has the ball of each foot: x and z in the world, how high above the floor it walks on, and the turn of the shoe. */
  clip: Float32Array;
  /** The share of the cycle each foot is down in the clip. */
  each: [number, number];
  /** Where a foot stands when nothing is going on: x and z in the world and which way it points. */
  home: Float32Array;
  /** He slides on by so many metres before he stands, x and z, and 1 if that is known: his feet go to where he will be. */ slide: Float32Array; /** Radians he still turns before he stands, 0 if he does not turn: his feet go to where they belong then. */ turns: number;
  /** Half the distance between the feet when walking, and how far each points outwards, radians. */
  wide: number; out: number;
  /** He is about to need his feet at once: aiming, shooting. They come under him sooner. */
  brisk: boolean;
  /** Freedom to open the step in a pivot. He settles into the narrow firing stance over the swing. */
  freeTurn: number;
  /** A step he takes away from a blow, see gives.ts: its number, 0 for none; the shoe that goes first; seconds since it began; seconds at which the two of them leave the ground, and how long each is in the air. */ away: number; leads: 0 | 1; since: number; shoes: readonly [number, number]; quick: number;
}
export const going = (): Going => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, spin: 0, walks: false, floor: true, cycle: 1, duty: 0.6, at: [0, 0.5], clip: new Float32Array(8), each: [0.6, 0.6], home: new Float32Array(6), slide: new Float32Array(3), turns: 0, wide: 0.1, out: 0.1, brisk: false, freeTurn: 0, away: 0, leads: 0, since: 9, shoes: [0, 0], quick: 0.2 });

export interface Foot {
  /** Ball of the foot in the world, and which way it points. */
  x: number; y: number; z: number; yaw: number;
  /** Carries weight. While this is true x, z and yaw do not change. */
  down: boolean; /** Seconds it has been so. */ since: number;
  /** The slope under the shoe along its length, radians. */ tilt: number;
  /** No floor above this is looked at for this step. */ most: number;
  /** 0 to 1 through the step, how long that takes, and where it began and where it ends. */
  t: number; took: number; sx: number; sy: number; sz: number; syaw: number; tx: number; ty: number; tz: number; tyaw: number; ttilt: number; stilt: number;
  /** How fast it was going when the step began or was changed, and how fast it goes now. */ vx: number; vz: number; mx: number; mz: number;
  /** Left the floor with this step, and did not only change its mind in the air. */ fresh: boolean;
  /** Floor under the step, height above that, and how much of that height was there when the step began and is still to fade. */ base: number; over: number; extra: number;
  /** When the place changes on the way, the foot does not jump: the rest of such a change, fading. x, z and height. */ dx: number; dz: number; slip: number;
  /** Height of a step of its own, and how much of the height the heel has to keep as well, because the shoe is still travelling. */ high: number; clear: number;
  /** A step taken only to stand better: the clip knows nothing of it, so it gets a lift of its own. */ own: boolean; /** He has changed his mind in the air; it goes down where it is. */ again: boolean; stays: boolean;
  /** How much this step is one of a running man, 0 to 1, where the foot was seen from the hips when it left, and how fast they went then and in the frame before this one. */ run: number; ox: number; oz: number; cx: number; cz: number; wx: number; wz: number;
  /** 1 while the weight is on it, 0 in the air, in between for the tenth of a second it needs. */ load: number;
}
const foot = (): Foot => ({ x: 0, y: 0, z: 0, yaw: 0, down: true, since: 1, tilt: 0, most: 0, again: false, stays: false, t: 1, took: 0.3, sx: 0, sy: 0, sz: 0, syaw: 0, tx: 0, ty: 0, tz: 0, tyaw: 0, ttilt: 0, stilt: 0, vx: 0, vz: 0, mx: 0, mz: 0, fresh: true, base: 0, over: 0, extra: 0, dx: 0, dz: 0, slip: 0, high: 0, clear: 0, own: false, run: 0, ox: 0, oz: 0, cx: 0, cz: 0, wx: 0, wz: 0, load: 1 });

/** Heel to ball, and ball to the tip of the shoe. */
export const SOLE = 0.185, TIP = 0.08;
/** Metres between two shoes on the ground at least, and between one that stands and one that swings by, while he stands or turns on the spot. */
const NEAR = 0.22, PASSES = 0.2;
/** How high a step of its own is: metres at least, more for every metre it goes, at most. And seconds after which a foot in the air gets no new step. */
const LIFTS = [0.04, 0.12, 0.1] as const, ALOFT = 0.3;
/** Steeper than this is a step or an edge and not a slope. */
const STEEP = 0.55;
/** How far the ball may be behind or ahead of the hips before the leg cannot hold it: standing legs reach 0.87 m, the hips are at 0.75 to 0.9. */
const AHEAD = 0.44, BEHIND = 0.56;
/** How high over the straight line a foot goes on stairs, up and down. Running: share of the step after which the foot is over its place, and how suddenly it turns round at both ends. */
const UP = 0.1, DOWN = 0.22, TOUCH = 0.9, TURN = 6;

const AT = new Float32Array(3);
export class Feet {
  readonly foot = [foot(), foot()];
  /** Height the hips rest on: the floor as the body feels it, without the edges of the stairs. Metres in the world, and its speed. */
  level = 0; private levelV = 0; private wanted = 0; private wantV = 0;
  /** How fast that goes up or down. */
  get climb() { return this.levelV; }
  /** Which of the two have gone already in the step away from a blow, and which step that is. */ private gone = [true, true]; private way = 0;
  private set = false; private walked = false; private air = false; private last = -1;

  /** Puts both feet where a standing man has them. For the first frame, after a jump through space, when joining late. */
  reset(g: Going, ground: Ground) {
    this.braced = false;
    for (let n = 0; n < 2; n++) { const f = this.foot[n]; f.x = g.home[n * 3]; f.z = g.home[n * 3 + 1]; f.yaw = g.home[n * 3 + 2]; f.y = ground(f.x, f.z, g.y + 0.45); if (Math.abs(f.y - g.y) > 0.45) f.y = g.y; f.tilt = this.slope(f.x, f.z, f.yaw, f.y, ground); f.down = true; f.since = 1; f.t = 1; f.load = 1; f.vx = f.vz = f.mx = f.mz = f.over = f.extra = 0; f.base = f.y; }
    this.level = this.wanted = g.y; this.levelV = this.wantV = 0; this.sway.fill(0); this.swayV.fill(0); this.set = true; this.walked = false; this.air = false; this.last = -1;
  }

  private braced = false;
  /** The floor under him moved, `y` metres up or down where he stands, and `at` says how far at any other place: what is kept in places of the world goes along. It is no stair, and he takes no step for it. */
  goesWith(y: number, at: (x: number, y: number, z: number) => ArrayLike<number>) {
    this.level += y; this.wanted += y;
    for (const f of this.foot) { const d = at(f.x, f.y, f.z); f.x += d[0]; f.y += d[1]; f.z += d[2]; f.base += d[1]; f.sx += d[0]; f.sy += d[1]; f.sz += d[2]; f.tx += d[0]; f.ty += d[1]; f.tz += d[2]; }
  }
  /** The feet have been put somewhere from outside. The hips rest on this height. */
  stands(y: number) { this.braced = true; this.level = this.wanted = y; this.levelV = this.wantV = 0; this.sway.fill(0); this.swayV.fill(0); this.set = true; this.walked = false; this.air = false; this.last = -1; }

  /** This foot hangs in the air above this floor, going so fast: it finishes its step. */
  hangs(n: number, floor: number, vx: number, vz: number, took: number) { const f = this.foot[n]; f.over = Math.max(0, f.y - floor); f.base = floor; f.mx = vx; f.mz = vz; f.own = true; f.high = 0.04; f.load = 0; this.leave(f, took); }

  /** The next frame starts from nothing, as after reset(). */
  forget() { this.set = false; }

  /** The foot that should go first when he starts to walk: the one further back, seen in the direction he goes. 0 left, 1 right. */
  first(g: Going): 0 | 1 { const [a, b] = this.foot, d = (b.x - a.x) * g.vx + (b.z - a.z) * g.vz; return !a.down ? 0 : !b.down ? 1 : d > 0 ? 0 : 1; }

  step(dt: number, g: Going, ground: Ground) {
    if (!this.set) this.reset(g, ground);
    if (!g.floor) { this.braced = false; this.level = this.wanted = g.y; this.levelV = this.wantV = 0; this.shift(dt, g); this.fly(dt, g); return; }
    const speed = Math.hypot(g.vx, g.vz);
    // An already balanced braking stance may differ a little from the idle take.
    // Keep it until a step, turn or change of support calls for a new foothold.
    if (this.braced) {
      const [l, r] = this.foot, x = r.x - l.x, z = r.z - l.z, c = Math.cos(g.yaw), s = Math.sin(g.yaw);
      const width = x * c - z * s, along = Math.abs(x * s + z * c);
      this.braced = l.down && r.down && !g.walks && !g.away && !g.slide[2] && !g.turns &&
        speed < 0.15 && Math.abs(g.spin) < 0.2 && width > 0.18 && width < 0.42 && along > 0.2 && along < 0.48;
    }
    if (this.air) { this.air = false; for (const f of this.foot) { f.base = g.y; f.over = Math.max(0, f.y - g.y); f.own = !g.walks; this.leave(f, g.walks ? 0.13 : 0.1); } }
    // Walking and standing choose their places differently. A foot in the air gets a new one, from where it is and with the speed it has.
    // Pushed about he changes his mind all the time: once in the air is all right, after that the shoe comes down first.
    // Coming to a stand with both in the air he stands on nothing: one goes down where it is, the one that has only just left or otherwise the one that is nearly there.
    else if (this.walked !== g.walks) {
      let first: Foot | null = null; if (!g.walks && this.foot.every((f) => !f.down)) { const [a, b] = this.foot, [young, old] = a.since < b.since ? [a, b] : [b, a]; first = young.since < 0.1 ? young : old; this.leave(first, first === young ? 0.08 : clamp((1 - old.t) * old.took, 0.07, 0.1)); first.own = first.again = first.stays = true; first.high = first === young ? 0 : 0.02; }
      for (const f of this.foot) if (!f.down && f !== first && (f.since < ALOFT || !f.again)) { const rest = (1 - f.t) * f.took; f.own = !g.walks; f.high = 0.04; this.leave(f, Math.max(rest, g.walks ? 0.12 : 0.17)); f.again = true; }
    }
    this.walked = g.walks; if (g.away !== this.way) { this.way = g.away; this.gone[0] = this.gone[1] = !g.away; } const away = !g.walks && g.away > 0 && !(this.gone[0] && this.gone[1]) && g.since < 0.7;
    // How long a leg can hold on to a foot at this speed. A sprinter's foot is on the ground for an eighth of a second.
    const quick = g.walks ? smooth(3.2, 5, speed) : 0, hold = g.walks ? Math.min(g.duty * g.cycle, (AHEAD + BEHIND) * 0.92 / Math.max(speed, 0.5)) : 1;
    for (let n = 0; n < 2; n++) {
      const f = this.foot[n], o = this.foot[1 - n], late = g.walks ? Math.max((g.duty * g.cycle - hold) * 0.45, mix(-1, g.each[n] * g.cycle - hold, quick)) : 0; f.since += dt;
      if (f.down) {
        // The floor under a foot can go: a lift, a door that falls, a cart. It goes with it.
        const h = ground(f.x, f.z, f.y + 0.3); if (Math.abs(h - f.y) < 0.3) f.y = h;
        if (g.walks) {
          const x = f.x - g.x, z = f.z - g.z, back = speed > 0.2 ? -(x * g.vx + z * g.vz) / speed : 0, far = Math.hypot(x, z), from = g.at[n] * g.cycle, due = from >= late && from < late + hold;
          if ((!due && f.since > 0.07 && (o.down || speed > 2.4 || o.t > 0.8)) || back > BEHIND || (far > 0.72 && f.since > 0.05)) {
            // Until the clip puts it down again. A foot that left late has less time, never less than a quick step needs.
            let left = (1 - g.at[n]) * g.cycle + late; if (left > g.cycle) left -= g.cycle; f.own = false; this.go(f, clamp(left, 0.15, 0.6)); f.run = quick; f.ox = f.x - g.x + g.vx * dt; f.oz = f.z - g.z + g.vz * dt; f.cx = f.wx = g.vx; f.cz = f.wz = g.vz;
          }
        } else if (away) {
          // Away from a blow: the shoe on that side at once, the other one when the first has the weight. One that is in the air already goes where he goes.
          const first = n === g.leads; if (!this.gone[n] && g.since >= g.shoes[first ? 0 : 1] && (first ? o.down || o.t > 0.8 : this.gone[1 - n] && (o.down || o.t > 0.9))) { this.gone[n] = true; this.stops(g, n, 0); const far = Math.hypot(AT[0] - f.x, AT[1] - f.z); f.own = true; f.high = clamp(0.05 + far * 0.06, 0.05, 0.09); this.go(f, g.quick); this.last = n; }
        } else {
          this.stops(g, 1 - n, 0); const ox = AT[0], oz = AT[1], oy = g.home[5 - n * 3] + AT[2]; this.stops(g, n, 0); const hy = g.home[n * 3 + 2] + AT[2], far = Math.hypot(AT[0] - f.x, AT[1] - f.z), turned = Math.abs(wrap(hy - f.yaw)), urgent = far > 0.3 || turned > 0.95, /* Turning on the spot the foot on the side he turns to opens first and the other one follows: the other way round his knees cross. */ opens = turned > 0.3 && g.slide[2] === 0 && Math.sign(wrap(hy - f.yaw)) === (n ? -1 : 1) ? 0.5 : 0, other = Math.hypot(ox - o.x, oz - o.z) + Math.abs(wrap(oy - o.yaw)) * 0.25;
          // One foot after the other, the one that stands worse first, and not the same one twice while the other is waiting.
          // During a free pivot the foot on the floor carries the turn until
          // the other sole lands. Keep the quick step for aiming and sliding.
          const pivot = !g.brisk && !g.slide[2] && Math.abs(g.spin) > 0.8;
          if ((o.down || !pivot) && (far > (this.braced ? 0.19 : 0.1) || turned > 0.4) && (o.down || (urgent && o.t > (g.slide[2] ? 0.6 : turned > 0.6 ? 0.72 : 0.92))) && o.since > (urgent ? 0 : 0.05) && (far + turned * 0.25 + opens >= other + (opens || g.slide[2] ? 0 : turned > 0.3 && o.down && this.last !== 1 - n && Math.abs(wrap(oy - o.yaw)) > 0.3 ? 0.5 : 0) || this.last !== n && other < 0.2 || (this.last === 1 - n && !o.down))) { f.own = true; f.high = clamp(0.035 + far * 0.08 + turned * 0.012, 0.035, 0.085); this.go(f, urgent || g.brisk ? (g.slide[2] ? 0.18 : 0.21) : pivot ? 0.25 : 0.29); this.last = n; }
        }
      }
      if (!f.down && away) this.gone[n] ||= f.t < 0.6;
      if (!f.down) this.swing(f, n, dt, g, ground, hold);
      f.load = ease(f.load, f.down ? 1 : 0, f.down ? 22 : 30, dt);
    }
    this.ride(dt, g); this.shift(dt, g);
  }

  /** How far the hips lean over the foot that carries, metres in the world. Nobody lifts a foot he still stands on. */
  readonly sway = new Float32Array(2); private swayV = new Float32Array(2);
  private shift(dt: number, g: Going) {
    const [a, b] = this.foot, h = Math.min(dt, 1 / 30), w = 13, stands = !g.walks && Math.hypot(g.vx, g.vz) < 0.5; let x = 0, z = 0;
    if (stands) {
      // Over the middle of the soles that carry; a foot that is about to land counts already.
      const la = Math.max(a.load, a.down ? 1 : smooth(0.6, 1, a.t)), lb = Math.max(b.load, b.down ? 1 : smooth(0.6, 1, b.t)), all = la + lb || 1, mid = SOLE * 0.45;
      x = (la * (a.x + Math.sin(a.yaw) * mid) + lb * (b.x + Math.sin(b.yaw) * mid)) / all - (g.home[0] + Math.sin(g.home[2]) * mid + g.home[3] + Math.sin(g.home[5]) * mid) / 2;
      z = (la * (a.z + Math.cos(a.yaw) * mid) + lb * (b.z + Math.cos(b.yaw) * mid)) / all - (g.home[1] + Math.cos(g.home[2]) * mid + g.home[4] + Math.cos(g.home[5]) * mid) / 2;
      const l = Math.hypot(x, z), most = 0.13; if (l > most) { x *= most / l; z *= most / l; }
    }
    for (let i = 0; i < 2; i++) { const to = i ? z : x; this.swayV[i] += ((to - this.sway[i]) * w * w - 2 * w * this.swayV[i]) * h; this.sway[i] += this.swayV[i] * h; }
  }

  /** The simulation climbs stairs in jumps. The hips do not: they go along the straight line from one foothold to the next. */
  private ride(dt: number, g: Going) {
    const [a, b] = this.foot, both = !a.down && !b.down, sa = both && a.t < b.t, sb = both && !sa;
    // A foot in the air counts where it will land; with both in the air the one that has just left still counts where it was.
    const ax = a.down ? a.x : sa ? a.sx : a.tx, ay = a.down ? a.y : sa ? a.sy : a.ty, az = a.down ? a.z : sa ? a.sz : a.tz, bx = b.down ? b.x : sb ? b.sx : b.tx, by = b.down ? b.y : sb ? b.sy : b.ty, bz = b.down ? b.z : sb ? b.sz : b.tz;
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l < 1e-4 ? 0.5 : clamp(((g.x - ax) * dx + (g.z - az) * dz) / l), want = clamp(ay + (by - ay) * t, g.y - 0.4, g.y + 0.4), w = 16, h = Math.min(dt, 1 / 30), jump = Math.abs(want - this.wanted) > 0.12;
    // Knowing how fast the line itself climbs, the spring does not hang behind it.
    this.wantV = ease(this.wantV, jump ? this.wantV : clamp((want - this.wanted) / Math.max(dt, 1e-3), -4, 4), 14, dt); this.wanted = want;
    this.levelV += ((want - this.level) * w * w + 2 * w * (this.wantV - this.levelV)) * h; this.level += this.levelV * h; if (Math.abs(this.level - g.y) > 0.6) { this.level = g.y; this.levelV = 0; }
  }

  private go(f: Foot, took: number) { f.down = f.again = f.stays = false; f.since = 0; f.mx = f.mz = f.over = 0; f.base = f.y; f.fresh = true; this.leave(f, took); f.fresh = true; }
  private leave(f: Foot, took: number) { f.down = false; f.fresh = false; f.run = 0; f.sx = f.x; f.sy = f.base; f.sz = f.z; f.syaw = f.yaw; f.stilt = f.tilt; f.vx = f.mx; f.vz = f.mz; f.t = 0; f.took = took; f.ty = f.base; f.tx = f.x; f.tz = f.z; f.tyaw = f.yaw; f.extra = NaN; }

  /** Where this foot will land: under the hips at the moment it does, and ahead of them by half of what the body travels while it stands there. */
  private aim(f: Foot, n: number, g: Going, ground: Ground, hold: number) {
    // It touches a little before the step is over: the last of it is the shoe settling.
    const left = Math.max(0, 0.9 - f.t) * f.took, side = n ? 1 : -1;
    if (g.walks) {
      const speed = Math.hypot(g.vx, g.vz) || 1e-3, yaw = g.yaw + g.spin * (left + hold * 0.3), half = Math.min(speed * hold * 0.47, AHEAD) / speed;
      // Across the way he goes a foot keeps to its own side; going sideways the one behind may come up to the other but not through it.
      const c = Math.cos(yaw), s = Math.sin(yaw); let x = g.x + g.vx * (left + half) + side * g.wide * c, z = g.z + g.vz * (left + half) - side * g.wide * s;
      const o = this.foot[1 - n]; if (o.down) { const apart = ((x - o.x) * c - (z - o.z) * s) * side, ahead = Math.abs((x - o.x) * s + (z - o.z) * c); const need = 0.085 * smooth(0.34, 0.2, ahead); if (apart < need) { x += (need - apart) * side * c; z -= (need - apart) * side * s; } }
      f.tx = x; f.tz = z; f.tyaw = yaw - side * g.out;
    } else {
      this.stops(g, n, left); f.tx = AT[0]; f.tz = AT[1]; f.tyaw = g.home[n * 3 + 2] + AT[2];
      // Never two shoes on one spot: beside the one that stands, on his own side of it.
      const o = this.foot[1 - n], ox = o.down ? o.x : o.tx, oz = o.down ? o.z : o.tz, dx = f.tx - ox, dz = f.tz - oz, near = Math.hypot(dx, dz); if (near < NEAR) { const c = Math.cos(f.tyaw) * side, s = -Math.sin(f.tyaw) * side, out = dx * c + dz * s, k = -out + Math.sqrt(Math.max(0, out * out + NEAR * NEAR - near * near)); f.tx += c * k; f.tz += s * k; }
    }
    // Onto the tread and not onto its edge: neither the toes in the next riser nor the ball over nothing.
    const hx = g.x + g.vx * left, hz = g.z + g.vz * left, way = Math.hypot(hx - g.x, hz - g.z), under = way > 0.1 ? ground(hx, hz, g.y + 0.5 + Math.min(way, 1) * 0.7) : g.y, body = Math.abs(under - g.y) < 0.3 + way ? under : g.y, most = body + 0.5, dx = -Math.sin(f.tyaw), dz = -Math.cos(f.tyaw); let h = ground(f.tx, f.tz, most);
    if (ground(f.tx + dx * TIP, f.tz + dz * TIP, most) - h > 0.07) { f.tx -= dx * TIP; f.tz -= dz * TIP; h = ground(f.tx, f.tz, most); }
    else if (h - ground(f.tx + dx * 0.03, f.tz + dz * 0.03, most) > 0.07 && ground(f.tx - dx * 0.05, f.tz - dz * 0.05, most) > h - 0.03) { f.tx -= dx * 0.045; f.tz -= dz * 0.045; }
    // Going down it is the heel that would be inside the step behind: the shoe goes forward, over the edge if it must.
    else for (let i = 0; i < 5 && ground(f.tx - dx * (SOLE + 0.012), f.tz - dz * (SOLE + 0.012), most) - h > 0.07 && Math.abs(ground(f.tx + dx * 0.03, f.tz + dz * 0.03, most) - h) < 0.03; i++) { f.tx += dx * 0.03; f.tz += dz * 0.03; }
    f.ty = Math.abs(h - body) < 0.5 ? h : body; f.most = most; f.ttilt = this.slope(f.tx, f.tz, f.tyaw, f.ty, ground);
  }

  /** Where this foot stands when he stands, `left` seconds from now: x, z and radians he has turned by then. Coming to a halt he knows how far he slides, and goes on turning. */
  private stops(g: Going, n: number, left: number) {
    const slides = g.slide[2] > 0, x = g.home[n * 3], z = g.home[n * 3 + 1], a = g.turns || clamp(g.spin * left * 0.8, -0.5, 0.5), c = Math.cos(a), s = Math.sin(a), dx = x - g.x, dz = z - g.z;
    AT[0] = g.x + (slides ? g.slide[0] : g.vx * left) + dx * c + dz * s; AT[1] = g.z + (slides ? g.slide[1] : g.vz * left) - dx * s + dz * c; AT[2] = a;
  }

  /** Metres between the place that was chosen and the one that would be right now. */
  private missing(f: Foot, n: number, g: Going, hold: number) {
    const left = Math.max(0, 0.9 - f.t) * f.took; if (!g.walks) { this.stops(g, n, left); return Math.hypot(AT[0] - f.tx, AT[1] - f.tz); }
    const speed = Math.hypot(g.vx, g.vz) || 1e-3, half = Math.min(speed * hold * 0.47, AHEAD) / speed, side = (n ? 1 : -1) * g.wide; return Math.hypot(g.x + g.vx * (left + half) + side * Math.cos(f.tyaw) - f.tx, g.z + g.vz * (left + half) - side * Math.sin(f.tyaw) - f.tz);
  }

  private swing(f: Foot, n: number, dt: number, g: Going, ground: Ground, hold: number) {
    const from = f.t; f.t = Math.min(1, f.t + dt / f.took); const t = f.t, before = f.ty;
    const px = f.tx, pz = f.tz;
    // The place is looked for during the first half of the way. After that it stands, unless he turned or ran off so far that he would miss it.
    if (!f.stays && (from < 0.5 || (from < 0.75 && this.missing(f, n, g, hold) > 0.16))) this.aim(f, n, g, ground, hold);
    // The farther it goes the higher it is lifted, also when that is decided in the air: a shoe that goes half a metre two centimetres over the floor slides for whoever looks.
    if (f.again && f.own && !g.walks && !f.stays) f.high = Math.max(f.high, ease(f.high, clamp(LIFTS[0] + Math.hypot(f.tx - f.sx, f.tz - f.sz) * LIFTS[1], LIFTS[0], LIFTS[2]), 30, dt));
    // Off the floor first, then forwards, and over its place before it comes down.
    const s = clamp((t - (f.fresh ? 0.07 : 0)) / (f.fresh ? 0.77 : 0.84)), u = s * s * s * (10 - 15 * s + 6 * s * s), v = f.fresh ? 0 : s * (1 - s) ** 3 * 0.84 * f.took, x = f.x, z = f.z, inv = 1 / Math.max(dt, 1e-3);
    const fade = Math.exp(-16 * dt), rest = 1 - smooth(0.6, 0.88, t), e = Math.min(1, t / TOUCH), k = e * e * e * (10 - 15 * e + 6 * e * e), held = mix(u, k, f.run), late = (1 - e) * f.took * TOUCH, b = late * e ** TURN, turn = f.run * (late * k - b);
    // He thinks again, or brakes, or turns: what that would move the foot by at once is taken back and let go slowly.
    f.dx = from > 0 ? (f.dx + (px - f.tx) * held + (g.vx - f.wx) * turn) * fade : 0; f.dz = from > 0 ? (f.dz + (pz - f.tz) * held + (g.vz - f.wz) * turn) * fade : 0; f.wx = g.vx; f.wz = g.vz;
    f.x = mix(f.sx, f.tx, u) + f.vx * v + f.dx * rest; f.z = mix(f.sz, f.tz, u) + f.vz * v + f.dz * rest; 
    // Running, the hips are gone before a foot that starts from rest has begun to move: the leg would hang behind him and then whip through.
    // So a running man's foot swings as seen from the hips. It leaves them as fast as the ground does, turns round within a tenth of a second, and comes back to that speed over its place.
    if (f.run > 0) { const T = f.took * TOUCH, q = 1 - e, a = T * e * q ** TURN, l = q * T, X = g.x + mix(f.ox, f.tx - g.x - g.vx * l, k) - f.cx * a + g.vx * b, Z = g.z + mix(f.oz, f.tz - g.z - g.vz * l, k) - f.cz * a + g.vz * b; f.x = mix(f.x, X + f.dx * rest, f.run); f.z = mix(f.z, Z + f.dz * rest, f.run); }
    // Round the shoe that stands and not through that leg.
    if (f.own && !g.walks) { const o = this.foot[1 - n], dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (o.down && d < PASSES && d > 1e-3) { const k = (PASSES - d) / d * smooth(0, 0.25, t) * (1 - smooth(0.75, 1, t)); f.x += dx * k; f.z += dz * k; } }
    // The free shoe opens in an arc while the other one carries. The straight chord between
    // the start and finish used to bring the shins together halfway through a quick pivot.
    if (f.own && !g.walks && !g.slide[2] && !g.away && !f.stays) {
      const open = smooth(1.4, 3.8, Math.abs(g.spin)) * smooth(0.14, 0.5, Math.abs(g.turns));
      const arc = Math.sin(Math.PI * u) * 0.155 * smooth(0, 1, g.freeTurn) * open * (n ? 1 : -1);
      const across = g.yaw + g.turns * 0.52;
      f.x += arc * Math.cos(across); f.z -= arc * Math.sin(across);
    }
    f.yaw = f.syaw + wrap(f.tyaw - f.syaw) * smooth(0.05, 0.82, t); f.tilt = mix(f.stilt, f.ttilt, smooth(0.3, 0.95, t)); f.mx = (f.x - x) * inv; f.mz = (f.z - z) * inv;
    // Up early and down late: over a step before the shoe gets there. How high it goes is up to the clip, but never less than a shoe needs.
    // Going up, the climb is part of that height: it counts from the hips, or the foot would end up in his ribs.
    // Over stairs it goes by how far it has come and not by the time, in an arc over the edges: else it is up under the hip before the hip has moved, or hangs on every tread.
    const wx = f.tx - f.sx, wz = f.tz - f.sz, ww = wx * wx + wz * wz, p = ww > 0.01 ? clamp(((f.x - f.sx) * wx + (f.z - f.sz) * wz) / ww) : smooth(0, 0.9, t), arc = 1 - (2 * p - 1) ** 4, line = (to: number) => f.sy + (to - f.sy) * p + Math.min(to > f.sy ? UP : DOWN, Math.abs(to - f.sy) * 0.8) * arc, way = line(f.ty); f.slip = from > 0 ? (f.slip + line(before) - way) * fade : 0; f.base = way + f.slip * (1 - smooth(0.6, 0.95, t)); const want = f.own ? Math.max(f.high * 4 * t * (1 - t), 0.03) : Math.max(g.clip[n * 4 + 2] - Math.max(0, f.base - this.level), 0.032); if (Number.isNaN(f.extra)) f.extra = f.over - want;
    f.over = (want + f.extra * (1 - smooth(0, f.fresh ? 0.2 : 0.5, t))) * (1 - smooth(0.75, 0.98, t));
    // Running, it is over its place late and away from the old one early: it comes down as it arrives, and does not skim.
    const off = f.run > 0 ? f.run * Math.min(0.06, 1.2 * Math.min(Math.hypot(f.x - f.tx, f.z - f.tz), Math.hypot(f.x - f.sx, f.z - f.sz))) : 0; f.over = Math.max(f.over, off); f.y = f.base + f.over; f.clear = 0.026 * smooth(0, 0.2, t) * (1 - smooth(0.78, 0.92, t)); if (t > 0.5) f.clear = Math.max(f.clear, off);
    if (t < 1) { const firm = smooth(0, 0.2, t) * (1 - smooth(0.8, 1, t)), most = f.most, heel = ground(f.x + Math.sin(f.yaw) * SOLE, f.z + Math.cos(f.yaw) * SOLE, most), floor = Math.max(heel, ground(f.x, f.z, most), ground(f.x - Math.sin(f.yaw) * TIP, f.z - Math.cos(f.yaw) * TIP, most)) + 0.025 * smooth(0, 0.15, t) * (1 - smooth(0.7, 0.94, t)); if (floor > f.y && floor - f.y < 0.35) { f.y += (floor - f.y) * firm; f.base = Math.max(f.base, f.base + (floor - 0.025 - f.base) * firm); } if (heel > f.base && heel - f.base < 0.35) f.base += (heel - f.base) * firm; }
    if (t >= 1) { f.down = true; f.stays = false; f.since = 0; f.x = f.tx; f.z = f.tz; f.yaw = f.tyaw; f.clear = 0; f.y = f.base = f.ty; f.tilt = f.ttilt; f.vx = f.vz = f.mx = f.mz = f.over = 0; }
  }

  /** In the air the feet are where the clip has them. */
  private fly(dt: number, g: Going) {
    const first = !this.air; this.air = true; for (let n = 0; n < 2; n++) { const f = this.foot[n], o = n * 4, k = first ? 0 : 1 - Math.exp(-18 * dt); if (first) { f.down = false; f.since = 0; f.sx = f.x - g.clip[o]; f.sz = f.z - g.clip[o + 1]; f.sy = f.y - g.y - g.clip[o + 2]; } f.sx *= 1 - k; f.sz *= 1 - k; f.sy *= 1 - k; f.x = g.clip[o] + f.sx; f.z = g.clip[o + 1] + f.sz; f.y = g.y + g.clip[o + 2] + f.sy; f.yaw += wrap(g.clip[o + 3] - f.yaw) * (1 - Math.exp(-14 * dt)); f.tilt = ease(f.tilt, 0, 12, dt); f.load = 0; f.mx = g.vx; f.mz = g.vz; }
  }

  private slope(x: number, z: number, yaw: number, h: number, ground: Ground) {
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw), a = ground(x + dx * 0.07, z + dz * 0.07, h + 0.25), b = ground(x - dx * 0.15, z - dz * 0.15, h + 0.25), k = (a - b) / 0.22;
    return Math.abs(k) < STEEP && Math.abs(h - (a * 0.15 + b * 0.07) / 0.22) < 0.03 ? Math.atan(k) : 0;
  }
}

/** The ankle over the ball of the foot in a shoe that stands flat, and the heel. Metres in the frame of the foot; the ball joint is 8 mm above the sole. */
const ANKLE_Y = 0.0639, ANKLE_Z = 0.1292, BALL = 0.0084;
const q0 = new Float32Array(4), v0 = new Float32Array(3), v1 = new Float32Array(3);
/**
 * Puts the shoe on. The clip rolls it from the heel over the ball; here it is turned to where the foot points, laid on the slope, kept out of
 * the floor, and the heel comes up when the leg would otherwise be too short, which is what a real foot does behind a walking man. Who stands
 * (`still` 1) lowers his hips by a few centimetres first: that is the caller's part.
 * `foot` and `toe` are the rotations of the clip in the body frame and are changed. `x y z` is the sole under the ball in the body frame.
 * Writes the ankle to `ankle`, and how far the clip's foot was turned as its fourth number, for the knee. Returns how far the leg is still too short.
 */
export function shoe(f: Foot, still: number, foot: Float32Array, toe: Float32Array, heading: number, x: number, y: number, z: number, hipX: number, hipY: number, hipZ: number, leg: number, ankle: Float32Array, rollOff = 0): number {
  const turn = (ax: number, ay: number, az: number, a: number) => { qaxis(q0, 0, ax, ay, az, a); qmul(foot, 0, q0, 0, foot, 0); };
  // Which way it points is read from the axis across the shoe: that one stays level when the heel comes up.
  rotate(v0, 0, foot, 0, 1, 0, 0); const by = wrap(heading - Math.atan2(-v0[2], v0[0])); qaxis(q0, 0, 0, 1, 0, by); qmul(foot, 0, q0, 0, foot, 0); qmul(toe, 0, q0, 0, toe, 0);
  ankle[3] = by; const c = Math.cos(heading), s = Math.sin(heading); rotate(v0, 0, foot, 0, 1, 0, 0); if (f.load > 0.01) turn(-s, 0, -c, Math.asin(clamp(v0[1], -1, 1)) * -f.load);
  if (Math.abs(f.tilt) > 0.002) turn(c, 0, -s, f.tilt);
  // Heel over or in the ground, as an angle about the ball. Positive is up.
  const fall = Math.sin(f.tilt), up = () => { rotate(v1, 0, foot, 0, 0, -BALL, SOLE); return Math.asin(clamp((v1[1] + BALL + fall * SOLE) / SOLE, -1, 1)); };
  // At push-off the ball stays fixed. A shorter stride still needs the heel to rise,
  // even if the extended leg could reach the floor without it.
  let lift = up(); const room = rollOff > 0 ? rollOff : -Math.asin(clamp((f.y - f.base - f.clear) / SOLE)); if (lift < room) { turn(c, 0, -s, lift - room); lift = room; } else if (lift > 0 && lift < 0.35 && still > 0) { const k = still * f.load * (1 - smooth(0.2, 0.35, lift)); turn(c, 0, -s, lift * k); lift *= 1 - k; }
  const put = () => { rotate(ankle, 0, foot, 0, 0, ANKLE_Y, ANKLE_Z); ankle[0] += x; ankle[1] += y + BALL; ankle[2] += z; return Math.hypot(ankle[0] - hipX, ankle[1] - hipY, ankle[2] - hipZ) - leg; };
  let short = put();
  // Heels do not go through the thigh: with less room than this between hip and ankle the foot hangs lower.
  if (f.load < 0.5 && short + leg < leg * 0.62) { const far = Math.hypot(ankle[0] - hipX, ankle[2] - hipZ), least = leg * 0.48, d = short + leg, to = d < least ? least + (leg * 0.03) * (d / least) : least + leg * 0.03 + (d - least) * 0.7857, y = hipY - Math.sqrt(Math.max(0, to * to - far * far)); ankle[1] = Math.min(ankle[1], Math.max(y, ankle[1] - Math.max(0, f.y - f.base - f.clear) * (1 - f.load))); }
  for (let i = 0; i < 4 && short > 0.001 + still * 0.035 && f.load > 0.3 && lift < 1.15; i++) { const dx = ankle[0] - hipX, dy = ankle[1] - hipY, dz = ankle[2] - hipZ, l = Math.hypot(dx, dy, dz), rx = ankle[0] - x, ry = ankle[1] - y, rz = ankle[2] - z; /* How fast the ankle nears the hip when the heel comes up. */ const vx = -s * ry, vz = -c * ry, vy = s * rx + c * rz, near = -(vx * dx + vy * dy + vz * dz) / l; if (near < 0.02) break; const a = Math.min((short - still * 0.035) / near, 0.4, 1.15 - lift); turn(c, 0, -s, -a); lift += a; short = put(); }
  if (f.load > 0.01) { qaxis(q0, 0, 0, 1, 0, heading); qblend(toe, 0, toe, 0, q0, 0, f.load); } if (Math.abs(f.tilt) > 0.002) { qaxis(q0, 0, c, 0, -s, f.tilt); qmul(toe, 0, q0, 0, toe, 0); }
  return short;
}

/**
 * Which way the knee points after the ankle has been moved. `v` is the direction the clip's knee had, (ax ay az) the clip's way from hip to ankle and
 * (bx by bz) the new one: the shortest turn from one to the other carries the knee along, so it can never jump to the other side of the leg.
 */
export function carry(v: Float32Array, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  let l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, w = 1 + ax * bx + ay * by + az * bz, n = Math.hypot(x, y, z, w); if (n < 1e-3) return;
  q0[0] = x / n; q0[1] = y / n; q0[2] = z / n; q0[3] = w / n; rotate(v, 0, q0, 0, v[0], v[1], v[2]);
}
