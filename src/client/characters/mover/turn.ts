import type { Pose, Rig } from '../players/skeleton.ts';
import { clamp, qaxis, qmul, rotate, smooth, wrap } from '../players/maths.ts';

// Alternate supports about a stationary capsule. Keep the planted toe in
// the room while its partner clears the floor and catches up to the view.
export class Turn {
  private angles = [0,0];
  private rest = new Float32Array(4);
  private start = 0;
  private end = 0;
  private phase = 1;
  private swing = 0;
  private q = new Float32Array(4);
  private v = new Float32Array(3);
  active = false;
  reset() { this.active = false; }

  advance(dt: number, yaw: number, view: number, pose: Pose) {
    const delta = wrap(view-yaw);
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

  solve(rig: Rig, pose: Pose, yaw: number, down: boolean[]) {
    const {q} = pose;
    for (let i=0;i<2;i++) {
      const j = 20+i*4;
      const d = wrap(this.angles[i]-yaw), c = Math.cos(d), s = Math.sin(d);
      const lift = this.swing===i ? .087*Math.sin(Math.PI*this.phase)**2 : 0;
      const x = this.rest[2*i], z = this.rest[2*i+1];
      qaxis(this.q,0,0,1,0,d);
      qmul(this.q,0,this.q,0,q,4*(j+2));
      const k = 3*(j+3), v = this.v;
      rotate(v,0,this.q,0,rig.offset[k],rig.offset[k+1],rig.offset[k+2]);
      rig.reach(pose,j,j+1,j+2,'leg',i?'R':'L',c*x+s*z-v[0], Math.max(.075,.012-v[1])+lift,c*z-s*x-v[2],s*-1,0,-c);
      rig.place(pose,j+2,this.q,0); rig.joint(pose,j+2); rig.joint(pose,j+3);
      down[i] = lift < .005;
    }
  }
}
