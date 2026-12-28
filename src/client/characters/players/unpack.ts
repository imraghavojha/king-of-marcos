import type { PlayerState } from '../../../shared/types.ts';
import { B, FINGERS } from './data.ts';
import { rest } from './hands.ts';
import { clamp, mix, qeuler, qblend, rotate, smooth } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';

/** The body of the pack is rigid on joint 48. Take it around the right
 * elbow to the knees, with the front pocket facing up. Body space, metres. */
export class Unpack {
  private phase = 0;
  get out() { return this.phase > .02; }
  private slot = 0;
  private moved = -1;
  private pick = 0;
  private readonly rot = new Float32Array(4);
  private readonly v = new Float32Array(3);
  private readonly before = new Float32Array(12);
  step(dt: number, p: PlayerState, rig: Rig, pose: Pose) {
    const open = p.pack?.opened !== undefined;
    if (!open && !this.phase) return;
    if (!p.health || p.floored || p.vehicle !== null || p.stunt) { this.phase = 0; return; }
    const t = this.phase = clamp(this.phase + dt * (open ? 1.25 : -2.3));
    const { p: joints, q, local } = pose, a = B.pack*3, r = B.pack*4;
    if (p.pack?.moved !== undefined && p.pack.moved !== this.moved) {
      this.pick = 1;
      this.moved = p.pack.moved;
    }
    this.pick = Math.max(0,this.pick - dt*3);
    this.slot += clamp(((p.pack?.slot ?? 1) - 1)*0.07 - this.slot,-dt*.45,dt*.45);
    const arc = smooth(.17,.92,t), front = smooth(.45,.95,t), side = Math.sin(arc*Math.PI);
    const { v, rot, before } = this;
    const y = Math.max(joints[B.calfL*3+1],joints[B.calfR*3+1]) + .15;
    const z = Math.min(joints[B.calfL*3+2],joints[B.calfR*3+2]) - .04;
    // Rotate the pocket, not the point at which the straps were sewn on.
    qeuler(rot,0,0,-1.46,.08*side);
    qblend(q,r,q,r,rot,0,front);
    rotate(v,0,q,r,-rig.rest[a],1.245-rig.rest[a+1],.21-rig.rest[a+2]);
    joints[a] = mix(joints[a],.03-v[0],arc) + side*.53;
    joints[a+1] = mix(joints[a+1],y-v[1],arc);
    joints[a+2] = mix(joints[a+2],z-v[2],arc);
    const cx = joints[a]+v[0], cy = joints[a+1]+v[1], cz = joints[a+2]+v[2];
    for (const S of ['R','L'] as const) {
      const right = S === 'R', hand = right ? B.handR : B.handL;
      const amount = right ? smooth(0,.2,t) : smooth(.59,.94,t);
      if (!amount) continue;
      // The right wrist stays at the top seam through the swing. Once
      // the bag rests on the knee only the fingers travel to a loop.
      const x = right ? joints[a] + mix(.105,.025 + this.slot,front) : cx-.17;
      const h = right ? joints[a+1] + mix(-.046,.066,front) - .035*Math.sin(this.pick*Math.PI) : cy+.055;
      const depth = right ? joints[a+2] + mix(-.072,.122,front) : cz+.02;
      const start = (hand-2)*4;
      before.set(local.subarray(start,start+12));
      rig.reach(pose,hand-2,hand-1,hand,'arm',S,x,h,depth,right ? .82 : -.82,-.8,.47);
      qeuler(local,hand*4,right?-.12:.08,.12,right?-.2:.22);
      for (let j=0;j<3;j++) {
        qblend(local,start+j*4,before,j*4,local,start+j*4,amount);
        rig.joint(pose,hand-2+j);
      }
      // The oldest knuckle chain and the sleeve twist are not part of the
      // fifteen finger channels. Rebuild them from the wrists just moved.
      rig.joint(pose, hand+1);
      rig.joint(pose, hand+2);
      rig.joint(pose, right ? B.twistR : B.twistL);
      rig.joint(pose, right ? B.propR : B.propL);
      for (let j=0;j<15;j++) {
        const finger=FINGERS[S][j];
        rot.set(local.subarray(finger*4,finger*4+4));
        rest(rig,S,j,rot,amount,right ? .47 : .6,0,0);
        local.set(rot,finger*4);
        rig.joint(pose,finger);
      }
    }
  }
}
