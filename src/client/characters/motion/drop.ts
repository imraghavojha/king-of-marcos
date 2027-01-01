// The eight ticks called 'roll' by movement are time to absorb an impact. A deliberate dive has its own roll.
// These are corrections to the recorded motion. Neither a contact nor a catch step moves the player.
import type { Vec3 } from '../../../shared/types.ts';
import type { Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { press } from '../players/hands.ts';
import { clamp, ease, mix, qblend, qeuler, qturn, smooth, wrap } from '../players/maths.ts';
import type { Rig, Pose } from '../players/skeleton.ts';

/** Only the visible contacts. No authority to move a character or change a panel. */
interface Support {
  groundHeight(x: number, z: number, max: number): number;
  blocked?(x: number, y: number, z: number, radius: number, height: number): boolean;
  around?(x: number, z: number, radius: number): readonly number[];
  active(i: number): boolean;
  boxes: readonly { maxY: number; c: number; s: number; panel: { center: Vec3; half: Vec3; kind: string } }[];
}

const sides = ['L', 'R'] as const, turn = new Float32Array(4), old = new Float32Array(4);
const ankle = 0.0723;
export function landing(height: number, forward: number) {
  if (height < 1.55 && forward < 4.5) return 'step';
  return height > 3.25 || (height > 1.9 && forward > 3.4) ? 'stumble' : 'brace';
}

export class Drop {
  private top = NaN;
  private speed = 0;
  private air = 0;
  private beyond = 0;
  private since = -1;
  private duration = 0;
  private type: ReturnType<typeof landing> = 'step';
  private spread = 0;
  private ready = 0;
  private weight = 0;
  private bend = 0;
  private grab = 0;
  private rail = -1;
  private push = 0;
  private readonly toe: Vec3 = [0,0,0];
  private check = 0;
  private readonly bar: Vec3 = [0, 0, 0];
  private readonly plant: Vec3 = [0, 0, 0];
  private readonly palm: Vec3 = [0, 0, 0];
  private heading = 0;
  private anchored = false;
  private hand = 0;
  private lastY = NaN;
  /** One edge per impact. A frame can contain several steps of the animator. */
  impact = 0;
  get wind() { return this.spread * this.weight; }
  get catching() { return this.since >= 0; }

  forget() {
    this.top = this.lastY = NaN;
    this.rail = this.since = -1;
    this.check = this.air = this.beyond = this.speed = this.ready = this.spread = this.weight = this.bend = this.grab = this.push = this.impact = 0;
    this.anchored = false;
  }

  /** Before choosing a clip. Only a descent observed in the air can take over an automatic roll. */
  step(dt: number, s: Shown, world: Support | null, yaw: number, free: boolean) {
    const p = s.state, [x, y, z] = s.position, [vx, vy, vz] = p.velocity;
    const action = p.motion?.action, roll = p.stance === 'dive' && action === 'roll';
    if (!free || p.floored || p.stunt || s.seat || p.swimming || p.hooked !== undefined ||
        !(p.stance === 'air' || p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'mantle' || roll)) {
      this.forget();
      return false;
    }
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    this.railAt(dt, s, world, cy, sy);
    if (p.stance === 'air') {
      if (!this.air) {
        this.top = Number.isFinite(this.lastY) ? this.lastY : y;
        this.since = -1;
        this.beyond = this.speed = this.ready = this.weight = 0;
        this.anchored = false;
      }
      this.air += dt;
      this.speed = Math.max(this.speed, -vy);
      // Distinguish a jump back onto the same floor from a drop beyond the edge.
      const floor = world?.groundHeight(x, z, y + 0.12) ?? y;
      const below = this.top - floor;
      // A running jump can spend half a second over the takeoff floor. Start opening
      // the arms when he clears the edge, even if he has been airborne for longer.
      this.beyond = below > 0.45 ? this.beyond + dt : 0;
      this.weight = Math.max(this.weight, smooth(0.12, 0.73, this.top - y),
        smooth(0.45, 1, below) * smooth(0.01, 0.2, this.beyond));
      const time = world ? Math.max(0, y - floor) / Math.max(1, -vy) : 0;
      this.ready = vy < -2 ? smooth(0.25, 0.045, time) : 0;
      this.spread = smooth(0.03, 0.37, this.air) * (1 - 0.76 * this.ready);
      this.bend = 0;
    } else if (this.air) {
      // The state can reach the ground a tick before the interpolated feet.
      const height = this.top - p.position[1];
      if ((roll || p.stance === 'stand' || p.stance === 'crouch') && this.speed > 3 && (height >= 0.72 || roll)) {
        this.type = landing(height, -vx * sy - vz * cy);
        this.duration = this.type === 'step' ? 0.29 : this.type === 'brace' ? 0.46 : 0.58;
        this.since = 0;
        this.weight = 1;
        this.anchored = false;
      } else this.weight = this.spread = this.ready = 0;
      this.air = 0;
    }
    if (this.catching) {
      if (!this.anchored && y - p.position[1] < 0.045) {
        this.anchored = true;
        this.impact = this.speed;
        this.heading = yaw;
        // The forward shoe and then the palm have places in the world, even when he keeps moving.
        const lead = 0.12 + clamp((-vx * sy - vz * cy) * 0.045, 0, 0.19);
        this.plant[0] = x + 0.16 * cy - lead * sy;
        this.plant[2] = z - 0.16 * sy - lead * cy;
        this.plant[1] = world?.groundHeight(this.plant[0], this.plant[2], y + 0.28) ?? y;
        this.hand = 0;
      }
      if (this.anchored) this.since += dt;
      const t = this.since, step = this.type === 'step';
      this.weight = smooth(this.duration, this.duration * 0.36, t);
      this.bend = smooth(0, step ? 0.115 : 0.16, t);
      this.spread = 0.24 * smooth(0.13, 0, t);
      this.ready = 1;
      if (t >= this.duration && !roll) this.since = -1;
    }
    this.lastY = y;
    return roll && this.catching;
  }

  /** Find a real rail spanning a drop. Never reach for an imaginary edge beside a wall or on level ground. */
  private railAt(dt: number, s: Shown, w: Support | null, c: number, n: number) {
    const [x,y,z] = s.position, p = s.state;
    this.check -= dt;
    if (w?.around && !s.simple && !p.aiming && p.stance === 'stand' && s.pitch < -0.12 && this.check <= 0) {
      this.check = 0.08;
      if (this.rail < 0 && w.groundHeight(x - n * 1.15, z - c * 1.15, y + 0.36) < y - 0.8) {
        const hx = x - 0.24 * c - 0.36 * n, hz = z + 0.24 * n - 0.36 * c;
        let best = 0.42;
        for (const i of w.around(x,z,1)) {
          const b = w.boxes[i], { center: a, half: h, kind } = b.panel;
          if (kind !== 'rail' || !w.active(i) || b.maxY < y + 0.78 || b.maxY > y + 1.3) continue;
          const u = clamp((hx-a[0])*b.c - (hz-a[2])*b.s, -h[0], h[0]);
          const v = clamp((hx-a[0])*b.s + (hz-a[2])*b.c, -h[2], h[2]);
          const X = a[0]+u*b.c+v*b.s, Z = a[2]-u*b.s+v*b.c, d = Math.hypot(X-hx,Z-hz);
          if (d >= best || (x-X)*n + (z-Z)*c < 0.1) continue;
          this.rail = i; best = d;
          this.bar[0] = X; this.bar[1] = b.maxY + 0.04; this.bar[2] = Z;
        }
      }
    }
    // On a vault, one ball of the foot pushes off where the hand just was. Do not pin a
    // jumping leg to a rail below its reach, or reach back after passing the last upright.
    const h = this.bar[1]-0.04-y;
    const carries = this.rail >= 0 && w?.active(this.rail) && h > -0.08 && h < 0.33 &&
      Math.hypot(this.bar[0]-x,this.bar[2]-z) < 0.46 && (p.stance === 'mantle' || p.stance === 'air');
    if (carries && this.push === 0) {
      this.toe[0] = this.bar[0]+0.12*n; this.toe[2] = this.bar[2]+0.12*c; this.toe[1] = this.bar[1]-0.04+ankle;
    }
    this.push = clamp(this.push + dt * (carries ? 18 : -12));
    const on = this.rail >= 0 && w?.active(this.rail) && !p.aiming &&
      Math.hypot(this.bar[0]-x, this.bar[2]-z) < 0.71 && this.bar[1]-y > 0.72 && this.bar[1]-y < 1.38 &&
      (this.bar[0]-x)*n + (this.bar[2]-z)*c < 0 && s.pitch < 0.03;
    this.grab = ease(this.grab, on ? 1 : 0, on ? 22 : 14, dt);
    if (!on && !this.push && this.grab < 0.005) { this.grab = 0; this.rail = -1; }
  }

  /** After the gait has planned its steps, before hands and gun. The gait keeps advancing underneath the catch. */
  body(rig: Rig, pose: Pose, s: Shown, c: number, n: number, yaw: number) {
    const k = this.weight, r = this.grab;
    if (!k && !r && !this.push) return;
    const {p,q,root,local} = pose, [x,y,z] = s.position;
    const small = this.type === 'step', t = this.since, b = this.bend;
    const low = b * (small ? 0.22 : this.type === 'brace' ? 0.435 : 0.47);
    const tip = 0.17 + this.ready * 0.14 + b * (small ? 0.28 : 1.05);
    const w = Math.max(k,r) * (1 - s.zoom * 0.85);
    // Hips go back as the spine folds. The left shoulder comes lower for the palm.
    if (k) {
      root[0] = mix(root[0], -0.035 * b, k);
      root[1] = mix(root[1], 0.891 - rig.rest[1] - low, k);
      root[2] = mix(root[2], 0.095 * b, k);
    }
    const lean = mix(0.32, tip, k), twist = (0.13 * this.spread - 0.16 * b) * k;
    for (let i = 0; i <= B.head; i++) {
      const pitch = i === 0 ? -lean * 0.55 : i <= B.chest ? -lean * 0.15 : (lean - 0.67) * 0.5;
      qeuler(turn,0,i === 0 ? -twist : i <= B.chest ? twist * 0.65 : 0, pitch,
        i === 0 ? 0.05 * b : i <= B.chest ? 0.06 * b : 0);
      qblend(local,i*4,local,i*4,turn,0,w);
      rig.joint(pose,i);
    }

    for (const S of sides) {
      const right = S === 'R', sign = right ? 1 : -1, foot = B[`foot${S}`], o = foot * 3;
      let X = p[o], Y = p[o+1], Z = p[o+2], angle = 0;
      old.set(q.subarray(foot*4,foot*4+4));
      // During the fall the trailing knee comes through. Extend the lead leg only on the approach to the floor.
      let take = k;
      if (!k || this.air || !this.anchored) {
        const tuck = 1 - this.ready;
        X = sign * 0.16; Y = ankle + (right ? 0.16 : 0.32) * tuck + (right ? 0 : 0.06);
        Z = right ? -0.17 : 0.07 + 0.2 * tuck;
      } else if (right) {
        const dx = this.plant[0]-x, dz = this.plant[2]-z, d = Math.hypot(dx,dz);
        X = dx*c-dz*n; Z = dx*n+dz*c; Y = this.plant[1]-y+ankle;
        angle = wrap(this.heading-yaw);
        take = Math.min(smooth(this.duration * 0.88, this.duration * 0.51, t), smooth(0.54,0.34,d));
        if (Math.abs(Y-ankle)>0.32) take = 0;
      } else {
        // The other shoe steps past the first. Its destination already belongs to the walking planner.
        take = smooth(small ? 0.13 : 0.21,0,t);
        X = -0.16; Y = ankle + 0.06 + 0.11 * Math.sin(Math.PI*take); Z = 0.07;
      }
      if (!right && this.push) {
        const dx = this.toe[0]-x, dz = this.toe[2]-z;
        X = dx*c-dz*n; Y = this.toe[1]-y; Z = dx*n+dz*c;
        take = this.push;
      }
      rig.joint(pose,foot-2);
      rig.reach(pose,foot-2,foot-1,foot,'leg',S,mix(p[o],X,take),mix(p[o+1],Y,take),mix(p[o+2],Z,take),sign*(0.1+0.37*b),0,-1);
      qeuler(turn,0,angle,0,0); qblend(turn,0,old,0,turn,0,take);
      rig.place(pose,foot,turn,0); rig.joint(pose,foot);
      qeuler(turn,0,0,0,0); qblend(local,(foot+1)*4,local,(foot+1)*4,turn,0,take); rig.joint(pose,foot+1);
    }
  }

  /** On the recorded body: the left hand on a rail where he looks down over a drop. The catch of a fall it does not draw, but it watches the fall, or a roll that follows
   * is a somersault, head through the floor: until 31 December 2026 everybody who dropped three or four metres did that. */
  holds(rig: Rig, pose: Pose, s: Shown, world: Support | null, c: number, n: number, last: Record<'L' | 'R', Float32Array>) { this.hands(rig, pose, s, world, c, n, last, 0); }

  hands(rig: Rig, pose: Pose, s: Shown, world: Support | null, c: number, n: number, last: Record<'L' | 'R', Float32Array>, weight = this.weight) {
    const k = weight, r = this.grab;
    if (!k && !r || s.state.aiming || s.state.reloading || s.state.holding || s.state.carrying) return;
    const [x,y,z] = s.position, {p,q} = pose;
    const brace = this.type !== 'step' && this.catching;
    for (const S of sides) {
      const right = S === 'R', sign = right ? 1 : -1;
      if (right && !s.state.unarmed && !s.lowered) continue;
      const h = B[`hand${S}`], o = h*3, a = (h-2)*3;
      const lift = this.spread, b = this.bend, reach = right ? 0 : r;
      let X = sign * (0.43 + 0.21 * lift), Y = p[a+1] - 0.28 + lift * (right ? 0.55 : 0.67), Z = -0.25 + (right ? 0.36 : 0.13) * lift;
      let flat = reach;
      if (right && brace) { Z += b * 0.42; Y += b * 0.3; }
      if (!right && brace) {
        const down = smooth(0,0.145,this.since) * smooth(0.34,0.235,this.since);
        if (!this.hand && down > 0.72) {
          this.palm[0] = x - 0.34*c - 0.45*n; this.palm[2] = z + 0.34*n - 0.45*c;
          this.palm[1] = world?.groundHeight(this.palm[0],this.palm[2],y+0.28) ?? y;
          this.hand = 1;
        }
        const dx = this.palm[0]-x, dz = this.palm[2]-z;
        const touch = this.hand && Math.abs(this.palm[1]-y)<0.26;
        X = mix(X,touch ? dx*c-dz*n : -0.34,down);
        Z = mix(Z,touch ? dx*n+dz*c : -0.45,down);
        Y = mix(Y,touch ? this.palm[1]-y+0.052 : 0.09,down);
        flat = down;
      }
      if (reach) {
        const dx = this.bar[0]-x, dz = this.bar[2]-z;
        X = dx*c-dz*n; Z = dx*n+dz*c; Y = this.bar[1]-y;
      }
      const much = Math.max(k,reach);
      if (!much) continue;
      if (world?.blocked && !reach && !s.simple && world.blocked(x+X*c+Z*n,y+Y-0.045,z-X*n+Z*c,0.075,0.11)) {
        X *= 0.52; Z *= 0.6;
      }
      old.set(q.subarray(h*4,h*4+4));
      rig.reach(pose,h-2,h-1,h,'arm',S,mix(p[o],X,much),mix(p[o+1],Y,much),mix(p[o+2],Z,much),sign,-0.4,0.65);
      qturn(turn,0,rig.forward[S],rig.fist[S],sign * 0.17,-0.04,-1,-sign,0,0);
      qblend(turn,0,old,0,turn,0,flat * much);
      rig.place(pose,h,turn,0); rig.joint(pose,h);
      press(rig,pose,S,flat * much,0);
      // The catch blends from the last hand that was drawn. The fall moved it after
      // the ordinary arm solver remembered its target, sometimes by a full arm's length.
      const was = last[S];
      was[0] = p[o]; was[1] = p[o+1]; was[2] = p[o+2];
      for (let i = 0; i < 4; i++) was[i+3] = q[h*4+i];
    }
  }
}
