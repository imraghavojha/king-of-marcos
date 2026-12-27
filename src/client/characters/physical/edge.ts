// The hanging pose is in a new frame facing the wall. Keep the last airborne
// pose in world space while the first arm takes his weight on the moving lip.
import { Quaternion, Vector3, type Object3D } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Animator, Shown } from '../players/animator.ts';
import { B, STORED } from '../players/data.ts';
import { clamp, qblend, qturn, smooth } from '../players/maths.ts';
import { Pose, type Rig } from '../players/skeleton.ts';

const sides = ['L', 'R'] as const;
const axis = new Vector3(0, 1, 0), across = new Vector3(), base = new Vector3(), out = new Vector3();
const hip = new Vector3(), delta = new Vector3(), pole = new Vector3(), fist = new Vector3();
const turn = new Quaternion(), wall = new Quaternion(), inv = new Quaternion(), q = new Quaternion();
const tmp = new Float32Array(4);
const DURATION = 0.54, SECOND = 0.20;
const legs = [B.thighL, B.thighR] as const;
const shoulder = { L: B.upperarmL, R: B.upperarmR };

/** Drawing only. ?edgeCatch=0 restores the ordinary change of pose. */
export class EdgeCatch {
  private readonly free = new Pose();
  private readonly from = new Pose();
  private readonly neck = new Quaternion();
  private readonly head = new Quaternion();
  private readonly rotation = new Quaternion();
  private readonly start = new Vector3();
  private readonly pelvis = new Vector3();
  private readonly last = new Quaternion();
  private readonly hands = { L: new Vector3(), R: new Vector3() };
  private readonly u = { L: 0, R: 0 };
  private ready = false;
  private time = -1;
  private settling = 0;
  private side: 'L' | 'R' = 'L';
  private on = -1;
  clear() { this.settling = 0; this.ready = false; this.time = -1; }

  step(dt: number, ctx: ClientContext, rig: Rig, a: Animator, s: Shown, frame?: Object3D) {
    const p = s.state, st = p.stunt, course = ctx.level?.world.course, pose = a.pose;
    if (ctx.params.get('edgeCatch') === '0' || !frame || !course || ctx.film?.active || p.vehicle !== null || p.swimming) { this.clear(); return false; }
    // A friend may take his arm before he finishes turning to the wall.
    // Carry the remaining turn into that first heave, then give the pose back.
    if (this.settling > 0 && (st?.kind === 'held' || st?.kind === 'pull') && st.on === this.on) {
      turn.fromArray(pose.q).premultiply(frame.quaternion);
      this.last.rotateTowards(turn, Math.min(0.25, 7.4*dt));
      this.settling = Math.max(this.last.angleTo(turn) > 0.001 ? dt : 0, this.settling - dt);
      turn.copy(this.last).premultiply(inv.copy(frame.quaternion).invert()).toArray(pose.local);
      rig.solve(pose);
    } else this.settling = st?.kind === 'hang' ? 0.16 : 0;
    if (st?.kind !== 'hang') {
      this.time = -1;
      this.ready = st ? st.kind === 'held' || st.kind === 'skid' || st.kind === 'swept' || st.kind === 'leap'
        : p.stance === 'air' || p.stance === 'dive' || p.stance === 'slide' || !!p.floored;
      let preparing = false;
      if (this.ready && !st && p.stance === 'air' && p.velocity && p.velocity[1] < -1 && course.def?.edges) {
        let closest = Infinity, reach = 0, pick: 'L' | 'R' = 'L';
        for (let i = 0; i < course.def.edges.length; i++) {
          const def = course.def.edges[i];
          if (!course.open(def)) continue;
          const e = course.edge(i, (p.clock ?? course.now) - 1 + ctx.alpha);
          base.fromArray(e.a); across.set(e.tx, e.ty, e.tz);
          const u = delta.subVectors(frame.position, base).dot(across);
          if (u < 0 || u > e.length) continue;
          const y = e.a[1] + u*e.ty - frame.position.y;
          if (y < 0.38 || y > 1.8) continue;
          const gap = (frame.position.x - e.a[0])*e.ox + (frame.position.z - e.a[2])*e.oz;
          if (gap < 0 || gap > (def.reach ?? (def.hand ? 2.2 : 0.85)) + 0.08) continue;
          for (const S of sides) {
            delta.fromArray(pose.p, (shoulder[S]+2)*3).applyQuaternion(frame.quaternion).add(frame.position);
            const at = clamp(delta.sub(base).dot(across), 0, e.length);
            const d = delta.addScaledVector(across, -at).length();
            if (d >= closest || d > 1.45) continue;
            closest = d; pick = S; reach = smooth(0.38, 1.12, y);
            fist.copy(base).addScaledVector(across, at);
            wall.setFromAxisAngle(axis, Math.atan2(e.ox, e.oz));
          }
        }
        if (reach > 0) {
          preparing = true;
          const j = shoulder[pick], sign = pick === 'L' ? -1 : 1;
          inv.copy(frame.quaternion).invert();
          // Bring the fist to the edge, so the wrist is already turned
          // the way it will be when the fingers close on the next tick.
          qturn(tmp, 0, rig.forward[pick], rig.fist[pick], 0, 0.72, -0.7, -sign, 0, 0);
          q.fromArray(tmp).premultiply(wall);
          fist.sub(delta.fromArray(rig.grip[pick]).applyQuaternion(q));
          q.premultiply(inv).toArray(tmp);
          fist.sub(frame.position).applyQuaternion(inv);
          const L = (rig.length[`upper${pick}`] + rig.length[`fore${pick}`])*0.97;
          delta.fromArray(pose.p, j*3).sub(fist);
          if (delta.length() > L) {
            delta.multiplyScalar((L/delta.length() - 1)*reach);
            for (let i = 0; i < 3; i++) pose.root[i] += delta.getComponent(i);
            rig.solve(pose);
          }
          this.free.copy(pose);
          pole.set(sign*0.75, -0.6, 0.3).applyQuaternion(wall).applyQuaternion(inv);
          rig.reach(pose, j, j+1, j+2, 'arm', pick, fist.x, fist.y, fist.z, pole.x, pole.y, pole.z);
          rig.place(pose, j+2, tmp, 0);
          for (let b = j*4; b < (j+3)*4; b += 4) qblend(pose.local, b, this.free.local, b, pose.local, b, reach);
          rig.solve(pose);
        }
      }
      if (this.ready) {
        this.from.copy(pose);
        this.rotation.fromArray(pose.q).premultiply(frame.quaternion);
        this.start.fromArray(pose.p).applyQuaternion(frame.quaternion).add(frame.position);
        for (const S of sides) this.hands[S].fromArray(pose.p, (shoulder[S]+2)*3).applyQuaternion(frame.quaternion).add(frame.position);
      }
      return preparing;
    }
    if (!this.ready && (this.time < 0 || this.on !== st.on)) {
      this.on = st.on;
      this.last.fromArray(pose.q).premultiply(frame.quaternion);
      return false;
    }
    const e = course.edge(st.on, (p.clock ?? course.now) - 1 + ctx.alpha);
    base.fromArray(e.a); across.set(e.tx, e.ty, e.tz); out.set(e.ox, 0, e.oz);
    wall.setFromAxisAngle(axis, Math.atan2(e.ox, e.oz));
    inv.copy(frame.quaternion).invert();
    const way = Math.sign(e.oz*e.tx - e.ox*e.tz) || 1;
    if (this.ready) {
      this.ready = false; this.on = st.on; this.time = 0;
      this.last.copy(this.rotation);
      this.neck.fromArray(this.from.local, B.neck*4);
      this.head.fromArray(this.from.local, B.head*4);
      const dist = (S: 'L' | 'R') => {
        const hand = this.hands[S];
        const u = clamp(delta.subVectors(hand, base).dot(across), 0, e.length);
        return delta.copy(base).addScaledVector(across, u).distanceToSquared(hand);
      };
      this.side = dist('R') < dist('L') ? 'R' : 'L';
      const u = clamp(delta.subVectors(this.hands[this.side], base).dot(across), 0, e.length);
      this.u[this.side] = u;
      this.pelvis.copy(this.start);
      this.start.sub(base);
    }
    this.time = Math.min(DURATION, this.time + dt);
    const t = this.time, k = smooth(0, DURATION, t);

    // Turn the pelvis in the world, independent of the heading the animator
    // has already adopted. Rotate the rest of the chain in its local joints.
    // A half turn can take longer than the swing, especially on a slow frame.
    // Finish it at the same rate instead of snapping over on the last picture.
    turn.fromArray(pose.q).premultiply(frame.quaternion);
    if (t < DURATION) turn.slerp(this.rotation, 1-k);
    this.last.rotateTowards(turn, Math.min(0.25, 7.4*dt));
    const turning = this.last.angleTo(turn) > 0.0001;
    turn.copy(this.last).premultiply(inv).toArray(pose.local);
    if (t < DURATION) {
      for (let j = 4; j < STORED*4; j += 4) qblend(pose.local, j, this.from.local, j, pose.local, j, k);
      const swing = Math.sin(Math.PI*t/DURATION);
      for (const j of legs) {
        q.setFromAxisAngle(across, -way * 0.42 * swing);
        turn.fromArray(pose.local, j*4).premultiply(this.last).premultiply(q);
        turn.premultiply(q.copy(this.last).invert()).toArray(pose.local, j*4);
      }
      hip.fromArray(pose.p).applyQuaternion(frame.quaternion).add(frame.position);
      hip.lerp(delta.copy(this.start).add(base), 1-k).addScaledVector(out, 0.10*swing);
      hip.sub(frame.position).applyQuaternion(inv);
      for (let j = 0; j < 3; j++) pose.root[j] = hip.getComponent(j) - rig.rest[j];
      rig.solve(pose);
    }
    else if (turning) rig.solve(pose);
    // Facing the wall can take the look target across the yaw wrap. Let
    // the eyes lead instead of snapping the neck to the opposite shoulder.
    this.neck.rotateTowards(q.fromArray(pose.local, B.neck*4), 6*dt).toArray(pose.local, B.neck*4);
    this.head.rotateTowards(q.fromArray(pose.local, B.head*4), 8*dt).toArray(pose.local, B.head*4);
    this.free.copy(pose);
    const slide = smooth(0.12, DURATION, t);
    // Anchor in metres along the lip. The second hand reaches only once
    // the chest has come around. A bent elbow straightens under load.
    for (const S of sides) {
      const first = S === this.side, sign = S === 'L' ? -1 : 1;
      if (!first) this.u[S] = clamp(this.u[this.side] + way*sign*0.42, 0, e.length);
      const h = a.stunts.hands[S], reach = first ? 1 : smooth(0.045, SECOND, t);
      if (!reach) continue;
      const aim = this.hands[S];
      q.fromArray(h.q).premultiply(wall);
      fist.fromArray(rig.grip[S]).applyQuaternion(q);
      // Follow the ordinary traverse along the moving edge without ever
      // blending the supporting wrist back into the aiming pose.
      const along = delta.fromArray(h.p).applyQuaternion(wall).add(fist).add(frame.position).sub(base).dot(across);
      const u = this.u[S] + (clamp(along, 0, e.length) - this.u[S])*slide;
      aim.copy(base).addScaledVector(across, u).sub(fist).sub(frame.position).applyQuaternion(inv);
      const j = shoulder[S], length = (rig.length[`upper${S}`] + rig.length[`fore${S}`]) * 0.97;
      delta.fromArray(pose.p, j*3).sub(aim);
      const d = delta.length();
      if (d > length) {
        delta.multiplyScalar((length/d-1)*reach);
        for (let b = 0; b < 3; b++) pose.root[b] += delta.getComponent(b);
        rig.solve(pose);
      }
    }
    // At low draw rates a falling lip can travel farther in one picture
    // than the hips can follow. Let the elbows extend before the next swing.
    hip.fromArray(pose.p).applyQuaternion(frame.quaternion).add(frame.position);
    delta.subVectors(hip, this.pelvis);
    if (delta.lengthSq() > 0.346 ** 2) {
      this.pelvis.add(delta.setLength(0.346));
      delta.subVectors(this.pelvis, hip).applyQuaternion(inv);
      for (let b = 0; b < 3; b++) pose.root[b] += delta.getComponent(b);
      rig.solve(pose);
    } else this.pelvis.copy(hip);
    for (const S of sides) {
      const first = S === this.side, j = shoulder[S], reach = first ? 1 : smooth(0.045, SECOND, t);
      if (!reach) continue;
      const aim = this.hands[S];

      pole.set(S === 'L' ? -0.75 : 0.75, -0.6, 0.3).applyQuaternion(wall).applyQuaternion(inv);
      rig.reach(pose, j, j+1, j+2, 'arm', S, aim.x, aim.y, aim.z, pole.x, pole.y, pole.z);
      q.fromArray(a.stunts.hands[S].q).premultiply(wall).premultiply(inv).toArray(tmp);
      rig.place(pose, j+2, tmp, 0);
      for (let b = j*4; b < (j+3)*4; b += 4) qblend(pose.local, b, this.free.local, b, pose.local, b, reach);
    }
    rig.solve(pose); // Include the finger and prop bones attached to each wrist.
    return true;
  }
}
