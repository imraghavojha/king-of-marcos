// Holden contact_update and Ponton's toe-space targets. The character's
// existing analytic two-bone solver uses the same law-of-cosines construction.
import type { World } from '../../../sim/world.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { clamp, qeuler, qmul, rotate, type Flat } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
import { wallAt } from '../players/clear.ts';
import { decay } from './inertial.ts';
import { LEAD } from './stairs.ts';
import { tread, type Went } from './treads.ts';

const q = new Float32Array(4), v = new Float32Array(3);

const origin: Vec3 = [0,0,0], way: Vec3 = [0,0,0], normal: Vec3 = [0,0,0];
export class Contact {
  clearance = 0;
  canSettle = false;
  private shoe = new Float32Array(3);
  private tracked = false;
  private base = new Float32Array(3);
  private air = false; private dt = 0; private folded = 0; private ground = 0; private body = 0; private atX = NaN; private atZ = 0;
  private moveX = 0; private moveZ = 0; private sole = 1; private wanted = 0; private strain = 0;
  private c = 1; private s = 0;
  private state = false; /** It was to stand already and was too high or too far off: it is still on its way. */ private comes = false;
  /** Taken over standing: it keeps standing until its recorded stride agrees. */
  private age = 0; private held = 0; private room = .25;
  private previousX = 0; private previousZ = 0;
  private swing = 0; private over = 0;
  locked = false;
  /** It stands, and the leg still reaches it. */
  get firm() { return this.locked && this.strain < .006; }
  private x = 0;
  private y = 0;
  private z = 0;
  /** Metres to his right of where the recording has this shoe: he stands wider. Changed with `steps`, or the shoe stays where it is. */ apart = 0;
  /** It lets go of the ground in the next picture and is set down where it belongs. */ steps = false;
  private offset = new Float32Array(3);
  private velocity = new Float32Array(3);
  private target = new Float32Array(3);
  private foot = new Float32Array(4);
  private pole = new Float32Array(3);
  private roll = 0;
  /** What is left of the shoe as it was taken over: heel up, toe out, radians. */
  private tilt = 0; private twist = 0;
  private leg: number;
  private side: 'L' | 'R';
  constructor(left: boolean) {
    this.leg = left ? 20 : 24;
    this.side = left ? 'L' : 'R';
  }

  reset() {
    this.age = this.swing = this.roll = this.held = this.tilt = this.twist = this.apart = 0; this.steps = false;
    this.tracked = false; this.state = this.locked = this.comes = false;
    this.offset.fill(0); this.velocity.fill(0); this.atX = NaN;
  }

  /** The floor it stands on took it along. */
  goesWith(at: Went) {
    const d = at(this.x,this.y,this.z);
    this.x += d[0]; this.y += d[1]; this.z += d[2];
    this.previousX += d[0]; this.previousZ += d[2]; this.atX += d[0]; this.atZ += d[2];
  }

  update(dt: number, rig: Rig, pose: Pose, at: Vec3, c: number, s: number, world: World | null, down: boolean, airborne = false, stride = 1, lift = 0, folded = 0, alone = false, lower = false, course = 0, sprint = false, jog = false, riseX = 0, riseZ = 0) {
    this.dt = dt; this.c = c; this.s = s; this.air = airborne;
    this.body = Number.isFinite(this.atX) ? Math.min(6,Math.hypot(at[0]-this.atX,at[2]-this.atZ)/dt) : 0;
    this.moveX = this.body ? at[0]-this.atX : 0; this.moveZ = this.body ? at[2]-this.atZ : 0;
    this.atX = at[0]; this.atZ = at[2];
    const { p } = pose, i = this.leg, a = (i+2)*3, b = a+3;
    // How much further the knees fold than in the recorded pose, on landing.
    this.folded = folded; lift += folded;
    this.base.set(p.subarray(a,a+3)); this.base[1] -= folded;
    // The straight recording steps along the body. Turn its steps, longer or
    // shorter, into the way he really goes. Beside himself one shoe passes
    // in front of the other.
    const reach = (p[b+2]+.12)*stride, aside = Math.sin(course);
    const wide = clamp(reach*aside,-.3,.3)+this.apart;
    const step = clamp(reach*Math.cos(course)-p[b+2]-.12+(course ? (i===20 ? -.07 : .07)*aside*aside : 0),course ? -.3 : -.15,course ? .3 : .15);
    this.base[0] += wide; if (course) this.base[2] += step;
    const X0 = p[b]+wide;
    const x = at[0]+c*X0+s*(p[b+2]+step), z = at[2]+c*(p[b+2]+step)-s*X0;
    // As high over the slope as it was recorded over the floor. Counted from his own place, the shoe in front was drawn
    // along the ground uphill, and the one behind him downhill, for three or four pictures of every stride.
    const y = at[1]+p[b+1]-lift+clamp(riseX*(x-at[0])+riseZ*(z-at[2]),-.2,.2);
    const ground = (X: number, Z: number) => {
      const h = world ? tread(world, X, Z, at[1]+.38+(airborne ? Math.max(0,p[b+1]) : 0)) : at[1];
      return airborne ? (Number.isFinite(h) ? h : at[1]-.5) : Number.isFinite(h) && h >= at[1]-.42 ? Math.min(h,at[1]+.34) : at[1];
    };
    let toe = ground(x,z), heel = ground(at[0]+c*(p[a]+wide)+s*(p[a+2]+step), at[2]+c*(p[a+2]+step)-s*(p[a]+wide));
    const { offset, velocity, target, foot } = this;
    const footSpeed = Math.hypot(this.previousX-x,this.previousZ-z)/dt;
    this.previousX = x; this.previousZ = z;
    // Low is not standing: in a walk the shoe that swings passes a finger's width above the ground at 4 or 5 m/s. Taken
    // for a support it was pressed down there, let go two pictures later and set down a second time.
    const flat = p[a+1]-lift < .107 && p[b+1]-lift < .055 && footSpeed < 3.6;
    const want = !airborne && (down || flat);
    this.age += dt; this.held -= dt;
    // It comes down where the step ends, not halfway there.
    const late = this.tracked && !airborne ? Math.hypot(at[0]+this.shoe[0]-this.moveX-x-offset[0],at[2]+this.shoe[2]-this.moveZ-z-offset[2]) : 0;
    this.wanted = want ? 1 : 0;
    // He stands still, and a shoe that is on its way to him arrives first: set down on the way, as soon as it was low enough, it
    // stayed out there, and he stood with his legs apart and never came up all the way (out of a fall, 1 in 100).
    const comes = this.comes && this.body < .3 && footSpeed > .5;
    if (!this.locked && want && !comes && late < .16+this.body*dt && ((!this.state && !this.swing) || this.age > .16) && p[b+1]-lift < .07) {
      this.x = x+offset[0]; this.y = toe+.012; this.z = z+offset[2];
      this.locked = true;
      this.age = this.swing = this.roll = 0;
      offset.fill(0); velocity.fill(0);
    }
    // Going slowly, one shoe always carries him. The recorded feet of a turn
    // or a side step may both be on their way at the same time, his may not.
    if (alone && lower && !this.locked && this.tracked && this.sole < .034) {
      const sx = at[0]+this.shoe[0], sz = at[2]+this.shoe[2];
      if (Math.hypot(sx-this.moveX-x,sz-this.moveZ-z) < .3) {
        // On its heel it stands too. The ball comes down after it.
        this.x = sx-this.moveX; this.y = Math.max(toe+.012,at[1]+this.shoe[1]); this.z = sz-this.moveZ;
        this.locked = true; this.age = .001; this.swing = this.roll = 0;
        offset.fill(0); velocity.fill(0);
      }
    }
    // Release the trailing toe before the thigh has to drag the lock.
    // The recorded jog sets its shoe down while it still glides. The real one stands from the first touch, so the two are up to
    // 30 cm apart in the middle of the support and together again at its end. Let go in between, he was dragged on and set down a second time.
    const behindHip = s*(this.x-at[0])+c*(this.z-at[2]);
    // Through the end of the push the heel can still roll over the toe.
    // Release as soon as the leg strains or the recorded heel lifts away.
    const push = sprint && behindHip > .24 && p[a+1] < .26 && this.strain < .018;
    if (this.locked && (this.steps || (alone ? Math.hypot(this.x-x,this.z-z) > .33 || this.strain > .02 : !want && !push && this.held <= 0 || (stride <= 1 && behindHip > (push ? .49 : .4)) || Math.hypot(this.x-x, Math.max(0, y-this.y), this.z-z) > (want && this.strain < .018 && (jog || down && Math.abs(behindHip) < .3) ? .36 : .223)))) {
      this.age = 0;
      this.swing = Math.max(clamp(footSpeed/3), clamp(Math.hypot(this.x-x,this.z-z)/.19));
      this.locked = false;
      offset[0] = this.x-x; offset[1] = this.y-y; offset[2] = this.z-z;
      for (let j = 0; j < 3; j++) velocity[j] = clamp((offset[j]-this.last[j])/dt, -2, 2);
    }
    this.steps = false;
    // A touch that was refused, too far or too high still, is tried again in the next picture. Counted as made, it let
    // the shoe glide through the whole support.
    this.state = want && (this.locked || this.state); this.comes = want && !this.locked;
    this.canSettle = this.locked || (!this.swing && footSpeed < .75);
    if (this.locked) {
      offset[0] = this.x-x; offset[1] = this.y-y; offset[2] = this.z-z;
      this.last.set(offset);
    } else {
      decay(offset, velocity, dt, .039);
      // Off the ground at once: held down by the floor it has left, the toe was dragged for three pictures.
      if (jog) offset[1] *= Math.exp(-60*dt);
      if (this.age >= .16) this.swing = 0;
    }

    // Probe the actual planted contact, not the incoming foot sweeping
    // underneath a different part of the ramp during a transition.
    if (this.locked && world) {
      toe = ground(this.x,this.z);
      heel = ground(this.x+c*(p[a]-p[b])-s*(p[b+2]-p[a+2]),
                    this.z+s*(p[b]-p[a])+c*(p[a+2]-p[b+2]));
      // Taken over in the middle of a step, it still has to come down.
      this.y = Math.max(Math.min(this.y,toe+.012),this.y-.8*dt);
      offset[1] = this.last[1] = this.y-y;
    }
    // Resolve the shoe about the ball of the foot. A riser is a step, not
    // a steep slope. Keep the sole level on either side of its edge.
    const slope = Math.abs(toe-heel) < .065 ? Math.atan2(toe-heel, .13) : 0;
    qeuler(q, 0, 0, down ? slope : 0, 0);
    qmul(foot, 0, q, 0, pose.q, (i+2)*4);
    rotate(v, 0, foot, 0, rig.offset[b], rig.offset[b+1], rig.offset[b+2]);
    target[0] = X0+c*offset[0]-s*offset[2]-v[0];
    target[1] = Math.max(heel+.075-at[1], Math.max(toe+.012, y+offset[1])-at[1]-v[1]);
    target[2] = p[b+2]+step+s*offset[0]+c*offset[2]-v[2];
    // Clearance in the release of a large IK correction. Don't drag a
    // planted shoe along the pavement while the other leg takes the load.
    if (this.swing) {
      const lift = .071*this.swing*Math.sin(Math.PI*this.age/.16);
      const gap = Math.min(target[1]+at[1]-heel-.075,target[1]+v[1]+at[1]-toe-.012);
      target[1] += lift*clamp(1-gap/.10);
    }
    if (this.tracked && !airborne && !this.locked) {
      // A shoe that travels far steps over the ground, it does not skate.
      const over = .05*clamp((footSpeed-3.5)/3.5);
      this.over += (over-this.over)*(1-Math.exp(-dt*(over>this.over ? 40 : 22)));
      const gap = clamp((footSpeed-.75)*.012,0,.022)+this.over;
      target[1] = Math.max(target[1],Math.max(heel+.075,toe+.012-v[1])+gap-at[1]);
    }
    // Probe above a riser. Keep the swinging shoe on the player's side
    // of a wall, without shortening a step onto the next stair.
    // Resolve the initial anchor too. A transition can bring a toe into
    // contact on the far side of a partition in just one sample.
    if (world?.ray && (!this.locked || this.age === 0)) {
      const toeX = target[0]+v[0], toeZ = target[2]+v[2];
      const heelFirst = Math.hypot(target[0],target[2]) > Math.hypot(toeX,toeZ);
      const u = heelFirst ? target[0] : toeX, w = heelFirst ? target[2] : toeZ, length = Math.hypot(u,w);
      if (length > .22) {
        origin[0] = at[0]; origin[1] = at[1]+Math.max(.35,target[1]); origin[2] = at[2];
        way[0] = (c*u+s*w)/length; way[2] = (c*w-s*u)/length;
        const far = wallAt(world,undefined,origin,way,length+.045,normal);
        const back = clamp(length+.045-far,0,.2)/length;
        target[0] -= back*u; target[2] -= back*w;
        if (this.locked && back > 0) {
          this.x -= back*length*way[0]; this.z -= back*length*way[2];
          this.last[0] = this.x-x; this.last[2] = this.z-z;
        }
      }
    }
    // Beyond midstance the ankle travels forward as the heel rises.
    // Pivot about the fixed toe instead of stretching a straight knee.
    const h = i*3, length = rig.length['thigh'+this.side]+rig.length['calf'+this.side]-.008;
    const behind = target[2]-p[h+2];
    const excess = Math.hypot(target[0]-p[h],target[1]-p[h+1],behind)-length;
    const roll = this.locked && (stride > 1.05 || push) ? clamp(behind/.24)*clamp(8.3*(excess+.018),0,.92) : 0;
    this.roll += (roll-this.roll)*(1-Math.exp(-dt*(roll>this.roll ? 52 : 20)));
    const left = Math.exp(-dt*(this.locked ? 9 : 16)); this.tilt *= left; this.twist *= left;
    if (this.roll > .001 || Math.abs(this.tilt)+Math.abs(this.twist) > .002) {
      target[0] += v[0]; target[1] += v[1]; target[2] += v[2];
      qeuler(q, 0, 0, -this.roll-this.tilt, 0); qmul(foot,0,foot,0,q,0);
      if (this.twist) { qeuler(q, 0, this.twist, 0, 0); qmul(foot,0,q,0,foot,0); }
      rotate(v,0,foot,0,rig.offset[b],rig.offset[b+1],rig.offset[b+2]);
      target[0] -= v[0]; target[1] -= v[1]; target[2] -= v[2];
      qeuler(q, 0, 0, this.roll+Math.max(0,this.tilt), 0); qmul(pose.local,(i+3)*4,q,0,pose.local,(i+3)*4);
    }
    const from = this.base, d = Math.hypot(target[0]-from[0],target[1]-from[1],target[2]-from[2]);
    // A shoe that carries him may stay further behind the recorded one.
    this.room = this.locked ? .38 : Math.max(.25,this.room-1.5*dt);
    if (d > this.room) for (let j = 0; j < 3; j++) target[j] = from[j]+(target[j]-from[j])*this.room/d;
    if (this.locked || airborne) this.over = 0;
    this.ground = toe-at[1];
    this.clearance = Math.min(target[1]+at[1]-heel-.075,target[1]+v[1]+at[1]-toe-.012);
    rotate(this.pole, 0, pose.q, i*4, 0, 0, -1);
    if (!this.locked) return 0;
    // His hips take a moment to come down, and he goes on meanwhile: a slow
    // walker's leg is asked for where he will be then, or it lifts the shoe.
    const lead = alone && this.body && dt > 0 ? LEAD/dt*Math.min(1,2.2/this.body) : 0;
    const short = (by: number) => Math.hypot(target[0]-p[h]-by*(c*this.moveX-s*this.moveZ),target[1]-p[h+1],target[2]-p[h+2]-by*(s*this.moveX+c*this.moveZ))-length;
    return Math.max(0,short(0),lead ? short(lead) : 0);
  }
  // The ankle may not reach the intended tread, putting its toe across
  // a riser. Recheck the achieved footprint before publishing the skeleton.
  support(rig: Rig, pose: Pose, world: World | null, at: Vec3) {
    if (!world) return;
    const {p} = pose, i = this.leg, a = (i+2)*3;
    let up = -Infinity;
    for (let j=a; j<=a+3; j+=3) {
      const y = tread(world,at[0]+this.c*p[j]+this.s*p[j+2],at[2]+this.c*p[j+2]-this.s*p[j],at[1]+.38);
      if (Number.isFinite(y)) up = Math.max(up,y-at[1]+(j===a ? .072 : .012)+(this.canSettle ? 0 : .012)-p[j+1]);
    }
    this.clearance = Number.isFinite(up) ? -up : 0;
    if (up < .002) return;
    const u = this.pole;
    rig.reach(pose,i,i+1,i+2,'leg',this.side,p[a],p[a+1]+Math.min(.2,up),p[a+2],u[0],u[1],u[2]);
    rig.place(pose,i+2,this.foot,0);
    rig.joint(pose,i+2); rig.joint(pose,i+3);
  }
  drop(rig: Rig, pose: Pose, by: number) {
    const {p} = pose, i = this.leg, a = (i+2)*3, u = this.pole;
    const reach = Math.sqrt(Math.max(0,.25**2-(p[a]-this.base[0])**2-(p[a+2]-this.base[2])**2));
    const y = Math.max(this.base[1]-reach,p[a+1]-by);
    if(y>=p[a+1])return;
    rig.reach(pose,i,i+1,i+2,'leg',this.side,p[a],y,p[a+2],u[0],u[1],u[2]);
    rig.place(pose,i+2,this.foot,0);
    rig.joint(pose,i+2); rig.joint(pose,i+3);
  }
  // When a step is longer than the leg can reach, plant where the
  // toe really got to. Chasing the unreachable target drags the shoe.
  plant(pose: Pose, at: Vec3) {
    if (this.locked && this.age===0) {
      const i = (this.leg+3)*3, p = pose.p;
      this.x = at[0]+this.c*p[i]+this.s*p[i+2];
      this.z = at[2]+this.c*p[i+2]-this.s*p[i];
    }
  }
  anchor(pose: Pose, at: Vec3) {
    const p = pose.p, i = (this.leg+3)*3;
    this.x = at[0]+this.c*p[i]+this.s*p[i+2];
    this.z = at[2]+this.c*p[i+2]-this.s*p[i];
    this.y = at[1]+p[i+1]; this.locked = true; this.age = this.swing = 0;
    this.shoe[0] = this.x-at[0]; this.shoe[1] = p[i+1]; this.shoe[2] = this.z-at[2];
  }
  // From a flight, where Stairs led the shoe.
  take(x: number, y: number, z: number, at: Vec3, planted: boolean, heel = 0, out = 0) {
    this.shoe[0] = x-at[0]; this.shoe[1] = y-at[1]; this.shoe[2] = z-at[2];
    this.x = x; this.y = y; this.z = z;
    this.atX = at[0]; this.atZ = at[2];
    this.previousX = x; this.previousZ = z;
    this.locked = this.state = planted; this.comes = false; this.tracked = true; this.held = planted ? .1 : 0;
    this.age = planted ? .001 : 0; this.swing = this.over = this.strain = 0;
    // The heel stays as high and the toe turned as far as it was drawn: about the
    // ball of the foot it comes to the recorded one by degrees.
    this.roll = 0; this.tilt = heel; this.twist = out;
    this.offset.fill(0); this.velocity.fill(0);
  }
  /** Where the shoe was drawn. */
  read(out: Flat, y: number) { out[0] = this.atX+this.shoe[0]; out[1] = y+this.shoe[1]; out[2] = this.atZ+this.shoe[2]; return this.tracked && Number.isFinite(this.atX); }
  private last = new Float32Array(3);

  solve(rig: Rig, pose: Pose, settle = 0) {
    const { leg: i, target: t, pole: u } = this;
    if (!this.canSettle) settle = Math.min(settle,Math.max(0,this.clearance-.022));
    if (settle && !this.locked) {
      const a = 3*(i+2), p = pose.p;
      const reach = Math.sqrt(Math.max(0,.25**2-(t[0]-p[a])**2-(t[2]-p[a+2])**2));
      t[1] = Math.max(p[a+1]-this.folded-reach,t[1]-settle);
    }
    // Limit how fast a free toe catches up when a take or a foothold
    // changes. A moving capsule and a turn are different reference frames.
    const { shoe, c, s } = this;
    const b = (i+3)*3, offset = rig.offset;
    rotate(v,0,this.foot,0,offset[b],offset[b+1],offset[b+2]);
    // plant() keeps the place that is reached in the picture of the touch.
    if (this.tracked && (!this.locked || this.age === 0)) {
      const dx = t[0]+v[0]-(c*shoe[0]-s*shoe[2]);
      const dz = t[2]+v[2]-(s*shoe[0]+c*shoe[2]);
      const far = Math.hypot(dx,dz);
      // A step that is still to be made is made through the air. The shoe
      // leaves the ground first, or it is dragged along with the body.
      const pending = this.air || this.locked ? 0 : clamp((far-.06)*.4,0,.075)*Math.max(clamp(3.5-this.body),this.swing,this.wanted);
      if (pending > this.clearance) t[1] += pending-this.clearance;
      const dy = t[1]+v[1]-shoe[1], room = shoe[1]-this.ground-.012;
      const cap = Math.min(7.45,4+1.15*this.body)*this.dt*(pending ? clamp(Math.max(.12+room/.022,this.body-2.5)) : 1);
      if (far>cap) {
        const by = 1-cap/far;
        t[0] -= dx*by; t[2] -= dz*by;
      }
      t[1] -= dy-clamp(dy,-7.45*this.dt,7.45*this.dt);
    }
    rig.reach(pose, i, i+1, i+2, 'leg', this.side, t[0],t[1],t[2], u[0],u[1],u[2]);
    rig.place(pose, i+2, this.foot, 0);
    rig.joint(pose, i+2); rig.joint(pose, i+3);
    const p = pose.p;
    shoe[0] = c*p[b]+s*p[b+2]; shoe[1] = p[b+1]; shoe[2] = c*p[b+2]-s*p[b];
    // The leg does not reach back to it any longer.
    this.strain = this.locked && this.age ? Math.hypot(this.atX+shoe[0]-this.x,this.atZ+shoe[2]-this.z) : 0;
    this.sole = Math.min(p[b+1]-this.ground-.012,p[b-2]-this.ground-.06);
    this.tracked = true;
  }
}
