// Active motion in free flight. The physical pelvis supplies the spin. Work in its frame so the knees
// stay on the right side of the body even when he is knocked backwards or sideways.
import { B } from '../players/data.ts';
import { clamp, mix, qblend, qeuler, qinvmul, rotate, smooth } from '../players/maths.ts';
import { Pose, type Rig } from '../players/skeleton.ts';
import type { Shown } from '../players/animator.ts';
import type { Ground } from './ground.ts';
import { apart } from './body.ts';

const joints = [B.spine1, B.spine2, B.chest, B.neck, B.head, B.thighL, B.calfL, B.footL, B.thighR, B.calfR, B.footR,
  B.upperarmL, B.forearmL, B.handL, B.upperarmR, B.forearmR, B.handR];
const v = new Float32Array(3), q = new Float32Array(4), identity = Float32Array.of(0, 0, 0, 1);
const gravity = 9.81;

export class Flight {
  private readonly target = new Pose();
  private floorLaunch = false;
  private time = 0;
  private weight = 0;
  private brace = 0;
  private lead = 1;
  private phase = 0;
  private pace = 0;
  private turn = 0;
  private gaze = 0;

  get active() { return this.weight > 0; }
  get airborne() { return this.time > 0; }

  launch(floor: boolean) {
    if (!floor) this.clear();
    this.floorLaunch = floor;
  }
  clear() { this.floorLaunch = false; this.time = this.weight = this.brace = 0; }

  step(dt: number, rig: Rig, pose: Pose, s: Shown, yaw: number, ground: Ground, seen: Float32Array, drop = false) {
    const p = s.state, [x,y,z] = s.position, [vx,up,vz] = p.velocity;
    if (p.health <= 0 || p.stance === 'dead' || p.stance === 'downed') { this.clear(); return; }
    if (!p.floored) this.floorLaunch = false;
    const flying = drop || (this.floorLaunch && !!p.floored);
    if (!flying && !this.weight) return;
    const floor = flying && (up || drop) ? ground.floor(x, z, y + 0.05) : y;
    const high = Math.max(0, y - floor);
    const left = (up + Math.sqrt(up * up + 2 * gravity * high)) / gravity;
    if (drop && up < 0 || this.floorLaunch && p.floored && up && (this.time || left > 0.32 || high > 0.16)) {
      const c = Math.cos(yaw), d = Math.sin(yaw), side = vx * c - vz * d, ahead = -vx * d - vz * c;
      if (!this.time) {
        this.lead = p.id % 2 ? -1 : 1;
        this.phase = (p.id * 1.43) % (2 * Math.PI);
        this.pace = 7.5 + (p.id * 7 % 5) * 0.38;
        this.turn = clamp(side / 5, -1, 1);
        this.brace = this.gaze = 0;
      }
      this.time += dt;
      // Recheck at the landing point. A receding launch deck under his heels is a poor indication of time left.
      const t = clamp(left, 0.04, 0.25);
      const bed = up < 0 ? ground.floor(x + vx*t, z + vz*t, y + 0.05) : floor;
      const until = (up + Math.sqrt(up * up + 2 * gravity * Math.max(0, y - bed))) / gravity;
      // At the lip the deck may still be under his heels for a few ticks. Give the limbs
      // time to trail before he gathers, even when that deck is the only floor in reach.
      const gather = drop ? smooth(0.15, 0.35, this.time) : 1;
      this.brace += clamp(gather * smooth(0.265, 0.018, until) - this.brace, -5*dt, 8*dt);
      this.weight = smooth(0, 0.145, this.time);
      this.move(dt, rig, pose, side, ahead, up);
    } else {
      if (!this.weight) return;
      this.time = 0;
      this.weight = Math.max(0, this.weight - dt / 0.13);
    }
    const { local } = pose;
    for (const b of joints) {
      const o = b * 4;
      qblend(local, o, local, o, this.target.local, o, this.weight);
      const angle = apart(local, o, seen, o), limit = dt * (b < B.upperarmL ? 9 : 17);
      if (angle > limit) qblend(local, o, seen, o, local, o, limit / angle);
    }
    // Do not let a spinning hip lag outside the simulation capsule. Leave the vertical movement
    // of the fall and the contact solver alone within its full metre of travel.
    const [X,Y,Z] = pose.p, excess = Y - clamp(Y, 0, 1);
    const off = Math.hypot(X, excess, Z);
    if (off > 0.149) {
      const k = 1 - 0.149 / off;
      pose.root[0] -= X*k; pose.root[1] -= excess*k; pose.root[2] -= Z*k;
    }
    rig.solve(pose);
  }

  private move(dt: number, rig: Rig, pose: Pose, side: number, ahead: number, up: number) {
    const a = this.target, l = a.local, { time, pace, phase, lead, brace } = this;
    a.copy(pose);
    const work = smooth(0.075, 0.32, time), trail = 1 - work, cycle = pace*time + phase;
    const heave = Math.sin(cycle), twist = 0.19*lead + 0.16*heave*work;
    for (const b of [B.spine1, B.spine2, B.chest]) {
      qeuler(l, b*4, twist*(1-brace)/3, -(0.23 + 0.31*trail + 0.21*brace + 0.09*Math.cos(cycle))/3, (this.turn*0.34*trail + 0.13*heave)/3);
    }
    rig.solve(a);
    // Look along the horizontal velocity and down into the fall, within the neck's range.
    qinvmul(q, 0, a.q, B.chest*4, identity, 0);
    rotate(v, 0, q, 0, side, Math.min(-2, up - 3), -ahead);
    const look = clamp(Math.atan2(-v[0], -v[2]), -1.06, 1.06), nod = clamp(Math.atan2(v[1], Math.hypot(v[0], v[2])), -0.79, 0.4);
    this.gaze += clamp(look - this.gaze, -5*dt, 5*dt);
    for (const b of [B.neck, B.head]) qeuler(l, b*4, this.gaze*0.5, nod*0.5, -0.08*lead);
    for (const S of ['L','R'] as const) {
      const sign = S === 'L' ? -1 : 1, first = sign === lead;
      const beat = cycle + (first ? 0 : 2.74) + (first ? 0 : time*0.7);
      const kick = Math.sin(beat), gather = Math.cos(beat);
      const hip = mix(mix(first ? 0.49 : 0.18, 0.73 + 0.42*kick, work), first ? 1.38 : 1.16, brace);
      const knee = mix(mix(first ? 1.24 : 0.73, 1.04 + 0.43*gather, work), first ? 1.44 : 1.69, brace);
      const leg = S === 'L' ? B.thighL : B.thighR;
      qeuler(l, leg*4, -sign*0.14, hip, sign*(0.12 + 0.09*gather) - 0.23*this.turn*trail);
      qeuler(l, (leg+1)*4, 0, -knee, 0);
      qeuler(l, (leg+2)*4, 0, -0.18 + 0.24*gather + 0.32*brace, 0);
      // Open the elbows, sweep out and back, then reach forward with one hand before the other.
      const arm = S === 'L' ? B.upperarmL : B.upperarmR, o = arm*3;
      const stroke = beat*0.91 + (first ? 0.5 : 1.1);
      const wide = mix(0.22, 0.34 + 0.11*Math.cos(stroke), work);
      const reach = mix(0.12, -0.13 - 0.19*Math.sin(stroke), work);
      const lift = mix(-0.36, 0.015 + 0.22*Math.cos(stroke), work);
      const guard = first ? brace : brace*brace;
      rotate(v, 0, a.q, B.chest*4, sign*mix(wide, 0.07, guard), mix(lift, first ? 0.1 : -0.09, guard), mix(reach, -0.48, guard));
      const X = a.p[o]+v[0], Y = a.p[o+1]+v[1], Z = a.p[o+2]+v[2];
      rotate(v, 0, a.q, B.chest*4, sign*0.42, -0.72, 0.85);
      qeuler(l, (arm+2)*4, -0.1*sign, -0.13*lift, 0.08*sign);
      rig.reach(a, arm, arm+1, arm+2, 'arm', S, X, Y, Z, v[0], v[1], v[2]);
    }
  }
}
