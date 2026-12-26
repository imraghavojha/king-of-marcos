import type { Vec3 } from '../../src/shared/types.ts';

export type Fault = 'tow' | 'lift' | 'float' | 'jerk' | 'through' | 'snap' | 'statue' | 'slide';
export interface Sample {
  tick: number; act: string; step: string; key: string; who: string; at: Vec3; yaw: number; pose: string;
  by: string; vertical?: string; lying: boolean; upright: boolean; wet: boolean; hand: boolean; seat: boolean;
  gap: number; hit: boolean; push: boolean; native: boolean; script: boolean;
}
export interface Finding {
  kind: Fault; from: number; to: number; tick: number; act: string; step: string; key: string; who: string; at: Vec3;
  by: string; size: number; unit: string; detail: string;
}
export type Note = (s: Sample, kind: Fault, size: number, unit: string, detail?: string, by?: string) => void;
export class Trace {
  last?: Sample;
  speed?: number;
  vy?: number;
  pushed = -Infinity;
  down?: Sample;
  towed: { s: Sample; speed: number }[] = [];
  floating: Sample[] = [];
  inFloat = false;
  inTow = false;
  blows: { s: Sample; force: number; what: string }[] = [];
  nativeGravity = 0;
  read(s: Sample, note: Note) {
    const old = this.last;
    this.last = s;
    if (s.lying) this.down = s;
    if (s.upright && this.down) {
      const dt = s.tick - this.down.tick;
      if (dt < 15 && !s.seat) note(s, 'snap', dt/30, 's', 'down to upright', this.down.by);
      this.down = undefined;
    }
    if (!old) return;
    const dx = s.at[0]-old.at[0], dz = s.at[2]-old.at[2], dy = s.at[1]-old.at[1], vy = 30*dy;
    const air = s.gap > 0.06, landed = !air && (old.gap > 0.06 || (old.native && !old.script && (this.vy ?? 0) < -3));
    const accel = this.vy === undefined ? NaN : (vy - this.vy)*30;
    const gravity = Math.abs(accel + 9.81) <= 9.81*0.25;
    // Ordinary jumps and falls are integrated with -18 by movement.ts. Count that discrepancy
    // separately. A constant velocity in this state still fails. Never exempt scripted flight.
    const native = s.native && !s.script && Math.abs(accel + 18) < 0.6;
    if (air && native && !s.wet && !s.hand) this.nativeGravity++;
    const ballistic = gravity || native;
    const jump = s.native && !s.script && old.gap <= 0.06 && vy > 1 && !s.lying && air;
    const supported = s.wet || s.hand || s.seat;
    const loose = !supported && (s.lying || air);
    if (s.push || jump) this.pushed = s.tick;
    if (loose && dy > 0.0005 && s.tick - this.pushed > 6 && !ballistic)
      note(s, 'lift', dy, 'm', 'rise', s.vertical);
    if (!supported && air && !ballistic && !jump && Number.isFinite(accel)) {
      this.floating.push(s);
      if (this.floating.length >= 5) {
        for (const f of (this.inFloat ? [s] : this.floating)) note(f, 'float', f.gap, 'm', 'clearance', f.vertical);
        this.inFloat = true; this.floating.shift();
      }
    } else { this.inFloat = false; this.floating = []; }
    // Do not turn the geometry of a kerb or a stair into an impulse of the legs.
    const speed = 30 * Math.hypot(dx, dz, air || old.gap > 0.06 || s.lying ? dy : 0);
    const dv = Math.abs(speed - (this.speed ?? speed));
    if (dv > 3 && !(landed || s.hit || jump || s.seat || old.seat || s.push || s.wet !== old.wet))
      note(s, 'jerk', dv, 'm/s', 'change in speed');
    this.vy = vy; this.speed = speed;
    if (loose && speed > 0.03 && !(ballistic && !s.script)) {
      // Sliding range, not adjacent differences: a slow acceleration must not pass for a tow.
      this.towed.push({ s, speed });
      let min = speed, max = speed;
      for (let j = this.towed.length - 2; j >= 0; j--) {
        min = Math.min(min, this.towed[j].speed); max = Math.max(max, this.towed[j].speed);
        if (max > min*1.03) { this.inTow = false; this.towed.splice(0, j + 1); break; }
      }
      if (this.towed.length >= 13) {
        for (const f of (this.inTow ? this.towed.slice(-1) : this.towed)) note(f.s, 'tow', f.speed, 'm/s', 'constant speed');
        this.inTow = true; this.towed.shift();
      }
    } else { this.inTow = false; this.towed = []; }
    this.blows = this.blows.filter(({s: start, force, what}) => {
      const turn = s.yaw - start.yaw;
      if (s.hit || s.pose !== start.pose || Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 0.035 ||
          Math.hypot(s.at[0]-start.at[0], s.at[1]-start.at[1], s.at[2]-start.at[2]) > 0.025) return false;
      if (s.tick-start.tick < 12) return true;
      for (let i = 0; i < 12; i++) note({ ...start, tick: start.tick+i }, 'statue', force, 'force', what);
      return false;
    });
  }
}
