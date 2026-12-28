import { tread } from './treads.ts';
import type { World } from '../../../sim/world.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
import { clamp, qaxis, qmul, rotate, smooth, wrap } from '../players/maths.ts';

// Alternate supports about a stationary capsule. Keep the planted toe in
// the room while its partner clears the floor and catches up to the view.
export class Turn {
  private angles = [0,0];
  private rest = new Float32Array(4);
  private from = new Float32Array(2);
  /** How far his legs fell short of the floor in the last picture. */
  short = 0;
  private quick = 0;
  private start = 0;
  private end = 0;
  private phase = 1;
  private swing = 0;
  private q = new Float32Array(4);
  private v = new Float32Array(3);
  active = false;
  reset() { this.active = false; this.short = 0; }

  advance(dt: number, yaw: number, view: number, pose: Pose) {
    const delta = wrap(view-yaw);
    this.quick = .8*dt;
    if (!this.active) {
      if (Math.abs(delta) < .74) return;
      this.angles.fill(yaw);
      this.rest[0]=pose.p[69]; this.rest[1]=pose.p[71];
      this.rest[2]=pose.p[81]; this.rest[3]=pose.p[83];
      this.swing = delta > 0 ? 1 : 0;
      this.active = true;
      this.phase = 1;
    }
    if (this.phase >= 1) {
      this.swing ^= 1;
      this.start = this.angles[this.swing];
      this.from.set(this.rest.subarray(2*this.swing,2*this.swing+2));
      if (Math.abs(delta)<.05 && this.angles.every(x=>Math.abs(wrap(x-view))<.08)) {
        this.active = false;
        return;
      }
      this.end = yaw+clamp(delta,-.64,.64);
      this.phase = 0;
    }
    this.phase = Math.min(1,this.phase+dt/.18);
    this.angles[this.swing] = this.start+wrap(this.end-this.start)*smooth(0,1,this.phase);
  }

  solve(rig: Rig, pose: Pose, yaw: number, down: boolean[], world: World | null, at: Vec3) {
    const C = Math.cos(yaw), S = Math.sin(yaw);
    const height = (x: number, z: number) => {
      const y = world ? tread(world,at[0]+C*x+S*z,at[2]+C*z-S*x,at[1]+.38) : undefined;
      return y !== undefined && Number.isFinite(y) && y >= at[1]-.26 ? y-at[1] : 0;
    };
    const {q} = pose;
    // Out of a stop his shoes are often far apart. Each comes down where
    // he stands at ease, or he goes round with his legs in a split.
    const leg = this.swing, t = smooth(0,1,this.phase);
    for (let k=0;k<2;k++) this.rest[2*leg+k] = this.from[k]+(pose.p[(leg ? 81 : 69)+2*k]-this.from[k])*t;
    let short = -.14;
    for (let i=0;i<2;i++) {
      const j = 20+i*4;
      const d = wrap(this.angles[i]-yaw), c = Math.cos(d), s = Math.sin(d);
      const lift = this.swing===i ? .087*Math.sin(Math.PI*this.phase)**2 : 0;
      const x = this.rest[2*i], z = this.rest[2*i+1];
      qaxis(this.q,0,0,1,0,d);
      qmul(this.q,0,this.q,0,q,4*(j+2));
      const k = 3*(j+3), v = this.v;
      rotate(v,0,this.q,0,rig.offset[k],rig.offset[k+1],rig.offset[k+2]);
      const tx=c*x+s*z, tz=c*z-s*x, ax=tx-v[0], az=tz-v[2];
      const floor = Math.max(height(ax,az)+.075,height(tx,tz)+.012-v[1]);
      const side = i?'R':'L', h = 3*j, along = rig.length['thigh'+side]+rig.length['calf'+side]-.012;
      const flat = Math.hypot(ax-pose.p[h],az-pose.p[h+2]);
      short = Math.max(short,pose.p[h+1]-floor-lift-Math.sqrt(Math.max(0,along*along-flat*flat)));
      rig.reach(pose,j,j+1,j+2,'leg',i?'R':'L',ax,floor+lift,az,-s,0,-c);
      rig.place(pose,j+2,this.q,0); rig.joint(pose,j+2); rig.joint(pose,j+3);
      down[i] = lift < .005;
    }
    this.short = clamp(this.short+clamp(short,-this.quick,this.quick),0,.14);
  }
}
