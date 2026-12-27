// Holden contact_update and Ponton's toe-space targets. The character's
// existing analytic two-bone solver uses the same law-of-cosines construction.
import type { World } from '../../../sim/world.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { clamp, qeuler, qmul, rotate } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
import { wallAt } from '../players/clear.ts';
import { decay } from './inertial.ts';

const q = new Float32Array(4), v = new Float32Array(3);

const origin: Vec3 = [0,0,0], way: Vec3 = [0,0,0], normal: Vec3 = [0,0,0];
export class Contact {
  clearance = 0;
  private shoe = new Float32Array(3);
  private tracked = false;
  private base = new Float32Array(3);
  private dt = 0;
  private c = 1; private s = 0;
  private state = false;
  private age = 0;
  private previousX = 0; private previousZ = 0;
  private swing = 0;
  locked = false;
  private x = 0;
  private y = 0;
  private z = 0;
  private offset = new Float32Array(3);
  private velocity = new Float32Array(3);
  private target = new Float32Array(3);
  private foot = new Float32Array(4);
  private pole = new Float32Array(3);
  private roll = 0;
  private leg: number;
  private side: 'L' | 'R';
  constructor(left: boolean) {
    this.leg = left ? 20 : 24;
    this.side = left ? 'L' : 'R';
  }

  reset() {
    this.age = this.swing = this.roll = 0;
    this.tracked = false; this.state = this.locked = false;
    this.offset.fill(0); this.velocity.fill(0);
  }

  update(dt: number, rig: Rig, pose: Pose, at: Vec3, c: number, s: number, world: World | null, down: boolean, airborne = false, stride = 1, lift = 0) {
    this.dt = dt; this.c = c; this.s = s;
    const { p } = pose, i = this.leg, a = (i+2)*3, b = a+3;
    this.base.set(p.subarray(a,a+3));
    const step = clamp((p[b+2]+.12)*(stride-1),-.15,.15);
    const x = at[0]+c*p[b]+s*(p[b+2]+step), y = at[1]+p[b+1]-lift, z = at[2]+c*(p[b+2]+step)-s*p[b];
    const ground = (X: number, Z: number) => {
      const h = world?.groundHeight(X, Z, at[1]+.38+(airborne ? Math.max(0,p[b+1]) : 0)) ?? at[1];
      return airborne ? (Number.isFinite(h) ? h : at[1]-.5) : Number.isFinite(h) && h >= at[1]-.26 ? Math.min(h,at[1]+.25) : at[1];
    };
    let toe = ground(x,z), heel = ground(at[0]+c*p[a]+s*p[a+2], at[2]+c*p[a+2]-s*p[a]);
    const { offset, velocity, target, foot } = this;
    const footSpeed = Math.hypot(this.previousX-x,this.previousZ-z)/dt;
    this.previousX = x; this.previousZ = z;
    const flat = p[a+1]-lift < .107 && p[b+1]-lift < .055;
    const want = !airborne && (down || flat);
    this.age += dt;
    if (!this.locked && want && ((!this.state && !this.swing) || this.age > .16) && p[b+1]-lift < .07) {
      this.x = x+offset[0]; this.y = toe+.012; this.z = z+offset[2];
      this.locked = true;
      this.age = this.swing = this.roll = 0;
      offset.fill(0); velocity.fill(0);
    }
    // Release the trailing toe before the thigh has to drag the lock.
    const behindHip = s*(this.x-at[0])+c*(this.z-at[2]);
    if (this.locked && (!want || (stride <= 1 && behindHip > .4) || Math.hypot(this.x-x, Math.max(0, y-this.y), this.z-z) > .223)) {
      this.age = 0;
      this.swing = Math.max(clamp(footSpeed/3), clamp(Math.hypot(this.x-x,this.z-z)/.19));
      this.locked = false;
      offset[0] = this.x-x; offset[1] = this.y-y; offset[2] = this.z-z;
      for (let j = 0; j < 3; j++) velocity[j] = clamp((offset[j]-this.last[j])/dt, -2, 2);
    }
    this.state = want;
    if (this.locked) {
      offset[0] = this.x-x; offset[1] = this.y-y; offset[2] = this.z-z;
      this.last.set(offset);
    } else {
      decay(offset, velocity, dt, .039);
      if (this.age >= .16) this.swing = 0;
    }

    // Probe the actual planted contact, not the incoming foot sweeping
    // underneath a different part of the ramp during a transition.
    if (this.locked && world) {
      toe = ground(this.x,this.z);
      heel = ground(this.x+c*(p[a]-p[b])-s*(p[b+2]+step-p[a+2]),
                    this.z+s*(p[b]-p[a])+c*(p[a+2]-p[b+2]-step));
    }
    // Resolve the shoe about the ball of the foot. A riser is a step, not
    // a steep slope. Keep the sole level on either side of its edge.
    const slope = Math.abs(toe-heel) < .065 ? Math.atan2(toe-heel, .13) : 0;
    qeuler(q, 0, 0, down ? slope : 0, 0);
    qmul(foot, 0, q, 0, pose.q, (i+2)*4);
    rotate(v, 0, foot, 0, rig.offset[b], rig.offset[b+1], rig.offset[b+2]);
    target[0] = p[b]+c*offset[0]-s*offset[2]-v[0];
    target[1] = Math.max(heel+.075-at[1], Math.max(toe+.012, y+offset[1])-at[1]-v[1]);
    target[2] = p[b+2]+step+s*offset[0]+c*offset[2]-v[2];
    // Clearance in the release of a large IK correction. Don't drag a
    // planted shoe along the pavement while the other leg takes the load.
    if (this.swing) {
      const lift = .071*this.swing*Math.sin(Math.PI*this.age/.16);
      target[1] += lift*clamp(1-(target[1]+at[1]-heel-.08)/.10);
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
    const roll = this.locked && stride > 1.05 ? clamp(behind/.24)*clamp(8.3*(excess+.018),0,.92) : 0;
    this.roll += (roll-this.roll)*(1-Math.exp(-dt*(roll>this.roll ? 52 : 20)));
    if (this.roll > .001) {
      target[0] += v[0]; target[1] += v[1]; target[2] += v[2];
      qeuler(q, 0, 0, -this.roll, 0); qmul(foot,0,foot,0,q,0);
      rotate(v,0,foot,0,rig.offset[b],rig.offset[b+1],rig.offset[b+2]);
      target[0] -= v[0]; target[1] -= v[1]; target[2] -= v[2];
      qeuler(q, 0, 0, this.roll, 0); qmul(pose.local,(i+3)*4,q,0,pose.local,(i+3)*4);
    }
    const d = Math.hypot(target[0]-p[a],target[1]-p[a+1],target[2]-p[a+2]);
    if (d > .25) for (let j = 0; j < 3; j++) target[j] = p[a+j]+(target[j]-p[a+j])*.25/d;
    this.clearance = Math.min(target[1]+at[1]-heel-.075,target[1]+v[1]+at[1]-toe-.012);
    rotate(this.pole, 0, pose.q, i*4, 0, 0, -1);
    return this.locked ? Math.max(0, Math.hypot(target[0]-p[h],target[1]-p[h+1],target[2]-p[h+2])-length) : 0;
  }
  // The ankle may not reach the intended tread, putting its toe across
  // a riser. Recheck the achieved footprint before publishing the skeleton.
  support(rig: Rig, pose: Pose, world: World | null, at: Vec3) {
    if (!world) return;
    const {p} = pose, i = this.leg, a = (i+2)*3;
    let up = -Infinity;
    for (let j=a; j<=a+3; j+=3) {
      const y = world.groundHeight(at[0]+this.c*p[j]+this.s*p[j+2],at[2]+this.c*p[j+2]-this.s*p[j],at[1]+.38);
      if (Number.isFinite(y)) up = Math.max(up,y-at[1]+(j===a ? .072 : .012)-p[j+1]);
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
  private last = new Float32Array(3);

  solve(rig: Rig, pose: Pose, settle = 0) {
    const { leg: i, target: t, pole: u } = this;
    if (settle && !this.locked) {
      const a = 3*(i+2), p = pose.p;
      const reach = Math.sqrt(Math.max(0,.25**2-(t[0]-p[a])**2-(t[2]-p[a+2])**2));
      t[1] = Math.max(p[a+1]-reach,t[1]-settle);
    }
    // Limit how fast a free toe catches up when a take or a foothold
    // changes. A moving capsule and a turn are different reference frames.
    const { shoe, c, s } = this;
    const b = (i+3)*3, offset = rig.offset;
    rotate(v,0,this.foot,0,offset[b],offset[b+1],offset[b+2]);
    if (this.tracked && !this.locked) {
      const dx = t[0]+v[0]-(c*shoe[0]-s*shoe[2]);
      const dy = t[1]+v[1]-shoe[1];
      const dz = t[2]+v[2]-(s*shoe[0]+c*shoe[2]);
      const len = Math.hypot(dx,dy,dz), cap = 7.45*this.dt;
      if (len>cap) {
        const by = 1-cap/len;
        t[0] -= dx*by; t[1] -= dy*by; t[2] -= dz*by;
      }
    }
    rig.reach(pose, i, i+1, i+2, 'leg', this.side, t[0],t[1],t[2], u[0],u[1],u[2]);
    rig.place(pose, i+2, this.foot, 0);
    rig.joint(pose, i+2); rig.joint(pose, i+3);
    const p = pose.p;
    shoe[0] = c*p[b]+s*p[b+2]; shoe[1] = p[b+1]; shoe[2] = c*p[b+2]-s*p[b];
    this.tracked = true;
  }
}
