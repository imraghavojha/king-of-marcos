import type { FireLine } from '../../combat/fire-line.ts';
import { offHand, type Reach } from '../../combat/handling.ts';
import { Quaternion, Vector3 } from 'three/webgpu';
import type { World } from '../../../sim/world.ts';
import { SOCKETS } from '../../combat/sockets.ts';
import type { GunMotion, Shown } from '../players/animator.ts';
import { Clear } from '../players/clear.ts';
import { FINGERS } from '../players/data.ts';
import { rest } from '../players/hands.ts';
import { HOLDS } from '../players/holds.ts';
import { clamp, ease, mix, qaxis, qblend, qeuler, qmul, rotate, smooth, wrap, type Flat } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';

const yawQ = new Float32Array(4), gripQ = new Float32Array(4), q = new Float32Array(4);
const v = new Float32Array(3), origin = new Float32Array(3), muzzle = new Float32Array(3);

const reach = new Vector3(), collar = new Vector3(), base = new Vector3(), pull = new Quaternion();
export class Arms {
  private loading: Reach = { at:[0,0,0], reach:0 };
  alert = 0;
  private aim = 0;
  private sprint = 0;
  private span = new Vector3();
  private shove = new Float32Array(3);
  private yaw = 0;
  private pitch = 0;
  private clear = new Clear();
  /** Metres the gun is held higher over a table. */
  private props = 0; private tips = 0;
  /** He lets go of the gun and takes it up again, 0 to 1. Neither it nor his arms get there in one picture. */
  private hold = NaN;
  private kept = new Float32Array(3); private keptQ = new Float32Array(4);
  private bare = new Float32Array(20*4);

  // The limits can delay one arm on the first picture of recoil. Pivot
  // about the main grip to follow the two actual wrists, in body space.
  seat(pose: Pose, gun: Flat) {
    if (!this.span.lengthSq()) return;
    reach.fromArray(pose.p,48).sub(base.fromArray(pose.p,27));
    pull.setFromUnitVectors(this.span.normalize(),reach.normalize());
    // A borrowed pose or a sudden shoulder swap must not turn the muzzle around.
    if (pull.w < .995) return;
    pull.toArray(q);
    qmul(gun,0,q,0,gun,0);
  }

  update(dt: number, rig: Rig, pose: Pose, s: Shown, yaw: number, shotAge: number, line: FireLine,
    at: Flat, gun: Flat, motion: GunMotion | null, world: World | null) {
    const { state: p } = s, { local, p: joints } = pose, side = s.shoulder;
    const held = rig.grips[p.weapon], hold = HOLDS[p.weapon];
    // The last half second of getting up is for taking the gun again.
    const armed = (p.floored ?? 0) < 13 && !p.unarmed && !!held && !s.lowered;
    const before = this.hold;
    this.hold = Number.isNaN(before) ? +armed : clamp(before+(armed ? dt/.34 : -dt/.2));
    const hold01 = smooth(0,1,this.hold), taking = armed && this.hold < 1;
    const rising = taking && p.floored;
    if (rising) this.bare.set(local.subarray(0,20*4));
    const clock = motion?.load;
    if (clock) { clock.step(p,dt); clock.moved = true; }
    const hand = clock?.open ? offHand(p.weapon,clock,this.loading) : null;
    const gunner = hold.kind !== 'hand' && hold.kind !== 'pole';
    const firing = !!line.target || shotAge < .24;
    this.alert = Math.max(0,this.alert-dt);
    line.sprint = Math.hypot(p.velocity[0],p.velocity[2])>4.2 && !firing && !p.aiming;
    const leaving = this.sprint>0;
    this.sprint = clamp(this.sprint + (line.sprint ? dt/.18 : -dt/.135));
    const high = line.near || this.alert>0 || (shotAge>=.24 && shotAge<3);
    const ready = line.target || shotAge<2 || p.aiming;
    const target = !armed || p.reloading || line.sprint ? 0 :
      gunner ? (ready ? 1 : high ? .42 : 0) : +(p.aiming || firing);
    // Lower to the alert carry over half a second. A sprint keeps its
    // own carry and has a longer return to the shoulder.
    const lower = target === .42 ? .58 : 1;
    // Uphill, cover the longer arc before the next slow draw.
    const raise = leaving ? .135 : mix(.065,.058,clamp((line.target?.[1] ?? 0)/.28));
    const aim = this.aim = gunner ? this.aim+clamp(target-this.aim,-lower*dt/.5,dt/raise) :
      ease(this.aim,target,20,dt);
    const d = line.target;
    const by = wrap((d ? Math.atan2(-d[0],-d[2]) : s.yaw)-yaw);
    this.yaw = ease(this.yaw, clamp(by,-.56,.56), d ? 60 : 16, dt);
    const elevation = d ? Math.asin(clamp(d[1],-1,1)) : s.pitch;
    this.pitch = ease(this.pitch, clamp(elevation,-1.05,1.05), d ? 30 : 18, dt);
    const look = this.yaw * aim, pitch = this.pitch * (gunner && high ? 1 : aim);
    if (aim > .001) {
      // Aim relative to the photographed twist, keeping the pelvis and
      // shoulders within their shared range even on a sudden direction change.
      rig.solve(pose, 0, 4);
      const g = pose.q;
      const natural = wrap(2*Math.atan2(g[3]*g[13]-g[1]*g[15]-g[2]*g[12]+g[0]*g[14],
        g[0]*g[12]+g[1]*g[13]+g[2]*g[14]+g[3]*g[15]));
      const blade = clamp(look + hold.blade[0]*side*aim+natural, -.54, .54) - natural - look;
      for (let i = 1; i <= 5; i++) {
        const a = i <= 3 ? (look+blade)/3 : -blade/2;
        qeuler(q, 0, a, pitch*.2, 0);
        qmul(local, i*4, q, 0, local, i*4);
      }
    }
    // Once the gun is lowered, allow the eyes and head to follow the view
    // without winding the spine around a stationary pair of feet.
    const free = 1-aim;
    if (free > .001 && !p.floored) {
      qeuler(q, 0, free*this.yaw*.45, free*this.pitch*.21, 0);
      qmul(local, 16, q, 0, local, 16); qmul(local, 20, q, 0, local, 20);
    }
    if (aim > .001) {
      // A strafe may already be looking over one shoulder. Share the
      // remaining turn to the sight between neck and head in body space.
      rig.solve(pose,0,6);
      rotate(v,0,pose.q,20,0,0,-1);
      const by = aim*wrap(look-Math.atan2(-v[0],-v[2]));
      qaxis(q,0,0,1,0,by*.45);
      qmul(gripQ,0,q,0,pose.q,16);
      rig.place(pose,4,gripQ,0);
      rig.joint(pose,4);
      qaxis(q,0,0,1,0,by);
      qmul(gripQ,0,q,0,pose.q,20);
      rig.place(pose,5,gripQ,0);
    }
    rig.solve(pose, 0, 20);
    if (armed) {
      const carry = hold.rest;
      qeuler(yawQ, 0, look, pitch, 0);
      const run = gunner ? this.sprint : 1;
      qeuler(q,0,side*mix(.16,carry.yaw ?? 0,run)*(1-aim),
        mix(-.44,carry.pitch ?? 0,run)*(1-aim),side*mix(.08,carry.roll ?? 0,run)*(1-aim));
      qmul(gun, 0, yawQ, 0, q, 0);
      for (let i = 0; i < 3; i++) v[i] = mix(carry.at[i], hold.aim.at[i], aim);
      if (gunner) {
        const short = hold.kind === 'short';
        v[1] = mix(mix(-.09,carry.at[1]+(short?0:.025),run),hold.aim.at[1],aim);
        v[2] = mix(mix(short?-.36:-.17,carry.at[2]+(short?0:.064),run),hold.aim.at[2]+(short?.04:.05),aim);
      }
      // The belt-fed gun's support is 45 cm ahead of the receiver.
      // Centre its weight between the shoulders to leave room for both elbows.
      if (p.weapon === 'beltFed') v[0] = -.045;
      rotate(at, 0, yawQ, 0, side*v[0], v[1], v[2]);
      for (let i = 0; i < 3; i++) at[i] += (joints[21+i]+joints[42+i])/2;
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      const [x,y,z] = s.position, bore = SOCKETS[p.weapon].muzzle;
      origin[0] = x+c*at[0]+sn*at[2]; origin[1] = y+at[1]+bore[1]; origin[2] = z+c*at[2]-sn*at[0];
      rotate(v, 0, gun, 0, 0, 0, -1);
      muzzle[0] = c*v[0]+sn*v[2]; muzzle[1] = v[1]; muzzle[2] = c*v[2]-sn*v[0];
      this.clear.step(dt, world, s.position, origin, muzzle, -bore[2], v[1]<-.35, aim>.5, !!world, s.cars, s.beside);
      const h = Math.hypot(v[0],v[2]) || 1;
      Clear.tip(gun, -v[2]/h, v[0]/h, this.clear.turn);
      for (let j = 0; j < 3; j++) at[j] -= this.clear.back*v[j];
      // Landing right before a table his knees give, and the hand under the
      // barrel and its elbow went through the top. They stay above it.
      let need = 0;
      if (world && aim < .5) for (const far of [.12,.33]) {
        const top = world.groundHeight(origin[0]+muzzle[0]*far, origin[2]+muzzle[2]*far, origin[1]+.2);
        if (top > y+.55) need = Math.max(need, top+.17-(at[1]+y+v[1]*.33));
      }
      // As far as his cheek. What is still missing at a wall to his chest the muzzle gives, upwards: lifted all the way the stock was in his face.
      const lifts = clamp(joints[13]-.19-at[1],0,Math.min(.26,need)), tips = Math.min(.9,Math.atan((need-lifts)/.33));
      this.props = ease(this.props,lifts,lifts > this.props ? 30 : 7,dt);
      this.tips = ease(this.tips,tips,tips > this.tips ? 30 : 7,dt);
      at[1] += this.props;
      if (this.tips > .002) Clear.tip(gun,-v[2]/h,v[0]/h,this.tips);
      if (motion) {
        qmul(gripQ, 0, gun, 0, motion.quaternion, 0);
        // Absorb translation together. Both wrists still see the full
        // recoil rotation and the moving grip on this picture.
        const push = motion.position;
        for (let i=0;i<3;i++) this.shove[i] = gunner ? ease(this.shove[i],push[i],14,dt) : push[i];
        rotate(origin, 0, gun, 0, this.shove[0],this.shove[1],this.shove[2]);
      } else { gripQ.set(gun); origin.fill(0); }
      for (let i = 0; i < 3; i++) origin[i] += at[i];
      // A long fore-end can outrun a straight support arm. Bring the
      // whole gun back before either arm reaches for its grip.
      if (gunner && held.support && !hand) {
        const S = side===1 ? 'L' : 'R', t=held.support[S].p;
        rotate(v,0,gripQ,0,t[0],t[1],t[2]+(hold.cycle==='pump' ? motion?.stroke?.[2] ?? 0 : 0));
        reach.fromArray(origin).add(base.fromArray(v)).sub(collar.fromArray(joints,S==='L'?21:42));
        const extra=reach.length()-rig.length['upper'+S]-rig.length['fore'+S]-.015;
        if(extra>0) {
          reach.setLength(extra);
          origin[0]-=reach.x; origin[1]-=reach.y; origin[2]-=reach.z;
        }
      }
    } else {
      this.clear.forget();
      at[0] = -.18; at[1] = joints[10]; at[2] = .24;
      qeuler(gun, 0, 0, 1.48, .2);
    }
    // On its way between his hands and his back.
    if (armed) { this.kept.set(at); this.keptQ.set(gun); }
    if (taking) {
      at[0] = mix(-.18,at[0],hold01); at[1] = mix(joints[10],at[1],hold01); at[2] = mix(.24,at[2],hold01);
      qeuler(q,0,0,1.48,.2); qblend(gun,0,q,0,gun,0,hold01);
    } else if (!armed && this.hold > 0) {
      for (let i=0;i<3;i++) at[i] = mix(at[i],this.kept[i],hold01);
      qblend(gun,0,gun,0,this.keptQ,0,hold01);
    }
    this.span.set(0,0,0);
    for (const S of ['L','R'] as const) {
      const sign = S === 'R' ? 1 : -1;
      const grasp = armed && (sign === side ? held.main[S] : held.support?.[S]);
      if (grasp) {
        const wrist = S === 'R' ? 16 : 9, t = grasp.p;
        // The off hand follows the actual magazine, including reload tilt.
        if (hand && sign !== side && hold.support) {
          const h = hold.support, u = hand.at;
          rotate(v,0,gripQ,0,t[0]-sign*(u[0]-h[0])*hand.reach,
            t[1]+(u[1]-h[1])*hand.reach,t[2]+(u[2]-h[2])*hand.reach);
        } else if (motion?.stroke && hold.cycle && (sign !== side) === (hold.cycle === 'pump')) {
          const u = motion.stroke;
          rotate(v,0,gripQ,0,t[0]+u[0],t[1]+u[1],t[2]+u[2]);
        } else rotate(v, 0, gripQ, 0, t[0],t[1],t[2]);
        if (gunner && motion && !hand && held.support)
          this.span.addScaledVector(base.fromArray(v),sign);
        // A reach starts at the collar. Protract it when the wrist target
        // would fully straighten the elbow. The weapon transform stays fixed.
        const start = wrist-2, clav = start-1;
        reach.set(origin[0]+v[0]-joints[start*3], origin[1]+v[1]-joints[start*3+1], origin[2]+v[2]-joints[start*3+2]);
        // Keep the supporting shoulder forward through the whole stroke.
        const extra = gunner && sign !== side ? .045 :
          reach.length()-rig.length['upper'+S]-rig.length['fore'+S]+.028;
        if (extra > 0) {
          collar.fromArray(joints,start*3).sub(base.fromArray(joints,clav*3));
          reach.setLength(Math.min(.065, extra*1.3)).add(collar).normalize();
          pull.setFromUnitVectors(collar.normalize(),reach).toArray(q);
          qmul(q, 0, q, 0, pose.q, clav*4);
          rig.place(pose,clav,q,0); rig.joint(pose,clav); rig.joint(pose,start);
        }
        qeuler(yawQ, 0, look, pitch, 0);
        rotate(q, 0, yawQ, 0, sign*.46, -1, .32);
        rig.reach(pose, wrist-2, wrist-1, wrist, 'arm', S,
          origin[0]+v[0], origin[1]+v[1], origin[2]+v[2], q[0], q[1], q[2]);
        qmul(q, 0, gripQ, 0, grasp.q, 0);
        rig.place(pose, wrist, q, 0);
        // Share pronation with the forearm, preserving the wrist target.
        const axis = rig.bone['fore'+S], k = wrist*4;
        const d = local[k]*axis[0]+local[k+1]*axis[1]+local[k+2]*axis[2];
        const roll = clamp(.95*wrap(2*Math.atan2(d,local[k+3]))*.55,-1.25,1.25);
        qaxis(yawQ, 0, axis[0],axis[1],axis[2],roll);
        qmul(local, k-4, local, k-4, yawQ, 0);
        rig.joint(pose, wrist-1);
        rig.place(pose, wrist, q, 0);
      }
      // Getting up, the palm still carries his weight when the gun
      // starts to come off his back. Reach for it over the same interval.
      if (rising && grasp) {
        const collar = S === 'L' ? 6 : 13;
        for (let i=collar*4;i<(collar+4)*4;i+=4) qblend(local,i,this.bare,i,local,i,hold01);
      }
      for (let j = 0; j < 15; j++) {
        const i = FINGERS[S][j]*4;
        if (grasp) {
          for (let k = 0; k < 4; k++) local[i+k] = grasp.fingers[j*4+k];
          if (j < 3 && held.trigger && sign === side)
            qblend(local, i, local, i, held.trigger[S], j*4, firing ? 1 : aim*.8);
        }
        if (!grasp || rising) {
          q.fill(0); q[3] = 1;
          rest(rig, S, j, q, 1, .18 + .52*clamp(Math.hypot(p.velocity[0],p.velocity[2])/4), 0, 0);
          if (grasp) qblend(local,i,q,0,local,i,hold01);
          else local.set(q, i);
        }
      }
    }
  }
}
