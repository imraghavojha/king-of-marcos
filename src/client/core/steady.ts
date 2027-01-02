import type { Vec3 } from '../../shared/types.ts';
import type { Down } from './fallen.ts';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const limit = (x: number, bound: number) => Math.max(-bound, Math.min(bound, x));
const RETURN = 0.95, DOWN = 25 * Math.PI / 180, RATE = Math.PI / 2;
/** Metres over his feet at which the lens hangs at most when he falls, and how fast it comes down to that. */
const TALL = 2.6, SINKS = 3;
const sides = [0, 0.19, -0.19, 0.38, -0.38, 0.6, -0.6, 0.9, -0.9, 1.25, -1.25, 1.57, -1.57, 2.1, -2.1, Math.PI];
type Free = (target: Vec3, eye: Vec3, wallOnly?: boolean) => boolean;

/** The shoulder, the blast and the fall can each move the lens. Keep a single budget
 * for the finished shot and remember where the lens actually stood before the hit. */
export class Steady {
  closeUp = 0;
  private last: Vec3 | null = null;
  private previous: Vec3 | null = null;
  private yaw = 0;
  private pitch = 0;
  private height = 0;
  private takeoff = 0;
  private catchTime = 0;
  private catchRadius = 0;
  private catchAngle = 0;
  private catchHeight = 0;
  private flank = 1;
  private side = 0;
  private radius = 0;
  private left = 0;
  private age = 0;
  private bearing = 0;
  // The return after a catch belongs to its orbit, not to a fall.
  private catching = false;
  get holding() { return this.left > 0 && !this.catching; }
  release() { this.left = this.catchTime = this.closeUp = 0; }
  remember(eye: Vec3) { this.last = [...eye]; }
  /** Another lens has him, see arm.ts: from there this one goes on, not from where it last stood. */
  follows(eye: Vec3, foot: Vec3, yaw: number, pitch: number) { this.last = [...eye]; this.previous = [...foot]; this.yaw = yaw; this.pitch = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, pitch)); this.release(); this.catching = false; }

  frame(dt: number, foot: Vec3, body: Down | null, falling: boolean, eye: Vec3, yaw: number, pitch: number,
    turn: number, tilt: number, free: Free, reset: boolean, impending: boolean, grip?: {lip: Vec3; normal: number; slide?: boolean}, shoulder = false, crowded = false, guided = false, star = false): [number, number] {
    const old = this.last, was = this.previous;
    const up = star && !falling && !impending && !grip ? 1.25 : Math.PI / 4;
    if (reset) this.closeUp = 0;
    const approach = crowded || (falling && this.closeUp > 0);
    this.closeUp = Math.max(0, Math.min(1, this.closeUp + (approach ? 2 : -1)*dt));
    this.previous = [...foot];
    if (!old || !was || (reset && !grip) || (shoulder && !this.left && !falling && !impending && !grip)) {
      this.left = 0;
      this.catchTime = 0;
      this.yaw = yaw;
      this.pitch = falling ? limit(pitch, DOWN) : Math.min(up, Math.max(-Math.PI / 4, pitch));
      return [yaw, this.pitch];
    }

    if (falling || impending || grip) {
      this.catching = !!grip;
      if (!this.left) {
        this.height = old[1];
        this.takeoff = was[1];
        // A wide shot of a breaking wall can leave the falling player beyond the rubble.
        // Close the gap with the same travel budget used to move around an obstacle.
        this.radius = Math.max(2.75, Math.min(3.5, Math.hypot(old[0]-was[0], old[2]-was[2])));
        this.side = this.bearing = Math.atan2(old[0]-was[0], old[2]-was[2]);
        this.age = 0;
      }
      this.left = RETURN;
    } else {
      // Coming off a grip, a rail can hold the orbit on the wrong side
      // until the last instant. Finish the arc before giving the eye back.
      const behind = this.catching && this.left > 0 && this.age < 2.75 &&
        Math.hypot(eye[0]-old[0],eye[2]-old[2]) > 0.18 + Math.hypot(foot[0]-was[0],foot[2]-was[2]);
      this.left = Math.max(behind ? 0.001 : 0, this.left-dt);
    }

    if (grip) {
      // Travel on an arc about him. A chord from the shoulder to the open
      // side can go through his jacket when the deck is behind him.
      const { lip, normal } = grip;
      if (!this.catchTime) {
        this.catchAngle = Math.atan2(old[0]-foot[0], old[2]-foot[2]);
        this.catchRadius = Math.hypot(old[0]-foot[0], old[2]-foot[2]);
        this.catchHeight = old[1];
        const angle = wrap(this.catchAngle-normal);
        this.flank = angle < 0 ? -1 : 1;
        this.side = normal + this.flank*Math.max(0.62,Math.min(1.12,Math.abs(angle)));
      }
      this.catchTime += dt;
      const f = Math.min(1,this.catchTime/(grip.slide ? 0.55 : 0.4)), t = f*f*(3-2*f);
      const high = Math.min(lip[1]+0.5, Math.max(lip[1]-0.28, foot[1]+1.72));
      const level = this.catchHeight + t*(high-this.catchHeight);
      this.height = Math.min(old[1]+1.5*dt, level);
      this.takeoff = foot[1];
      // The stick still turns the view. Its orbit stops at the deck and
      // short of the player's back until both boots are on top.
      const prior = this.side;
      const orbit = this.flank*wrap(this.side+turn-normal);
      this.side = normal + this.flank*Math.max(0.45, Math.min(1.2, orbit));
      // Once the orbit reaches the edge, the unused stick motion must not
      // turn the aim away from both climbers while the eye remains still.
      turn = wrap(this.side-prior);
      const start = this.catchAngle, radius = Math.max(0.85, this.catchRadius + t*(2.94-this.catchRadius));
      const at: Vec3 = [lip[0]+0.2*Math.sin(normal), (foot[1]+lip[1]+1.35)/2, lip[2]+0.2*Math.cos(normal)];
      const point = (angle: number, r: number): Vec3 => [foot[0]+r*Math.sin(angle),this.height,foot[2]+r*Math.cos(angle)];
      const bearing = start + t*wrap(this.side-start);
      let place = point(bearing,radius);
      let blocked = !free(at,place,true);
      if (blocked && grip.slide) {
        // Until the catch the eye is still crossing the deck. Keep the same
        // bearing on the near side of a rail instead of jumping past the rim.
        for (let r = radius-0.15; r >= 1.4; r -= 0.15) {
          const q = point(bearing,r);
          if (free(at,q,true)) { place = q; blocked = false; break; }
        }
      }
      if (blocked) {
        // Stay on the same side of the helper if a post occupies the ideal orbit.
        outer: for (const r of [2.7,2.52,2.1,1.6,1.05,0.85]) {
          for (const off of [0,0.15,-0.15,0.3,-0.3,0.48,-0.48]) {
            const a = bearing + off;
            if (Math.sin(a-normal)*this.flank < 0 || Math.cos(a-normal) < 0.12) continue;
            const q = point(a,r);
            if (free(at,q,true)) { place = q; break outer; }
          }
        }
      }
      this.bearing = Math.atan2(place[0]-foot[0],place[2]-foot[2]);
      this.radius = Math.hypot(place[0]-foot[0],place[2]-foot[2])-0.75;
      this.age = 0.55;
      for (let i=0;i<3;i++) eye[i]=place[i];
      const x = eye[0]-at[0], z = eye[2]-at[2];
      yaw = Math.atan2(x,z);
      pitch = Math.atan2(at[1]-eye[1],Math.max(0.1,Math.hypot(x,z)));
    } else if (this.left) {
      if (this.catchTime) { this.side = this.bearing; this.catchTime = 0; }
      this.age += dt;
      const t = this.left / RETURN, k = t*t*(3-2*t);
      // Follow the ground track. The pelvis and head tell us where to look, not how high to fly.
      const hips = body?.hips ?? [0, falling ? 0.35 : 1, 0], head = body?.head ?? hips;
      const at: Vec3 = [foot[0]+hips[0]*0.65+head[0]*0.35, foot[1]+Math.max(0.3, hips[1]*0.85+head[1]*0.15), foot[2]+hips[2]*0.65+head[2]*0.35];
      if (falling && foot[1] < this.takeoff - 0.25) {
        // Follow a real drop to a lower landing. Ignore the small vertical motion of a roll.
        const drop = this.takeoff - 0.25 - foot[1];
        this.height -= drop;
        this.takeoff -= drop;
      }
      // Out of the door of a bus the lens hangs eight metres over him, and he lies on the road below the picture. From there it comes down to him.
      if (falling && !this.catching && this.height > foot[1] + TALL) this.height = foot[1] + TALL + (this.height - foot[1] - TALL) * Math.exp(-SINKS * dt);
      this.side += turn;
      this.bearing += turn;
      const back = Math.atan2(eye[0]-foot[0],eye[2]-foot[2]);
      const bearing = this.side + (1-k)*wrap(back-this.side);
      const draw = Math.min(1, this.age/0.55);
      const normal = this.radius+0.75*draw*draw*(3-2*draw);
      const radius = (normal+this.closeUp*(2.55-normal))*k + (1-k)*Math.hypot(eye[0]-foot[0],eye[2]-foot[2]);
      const level = (this.height+this.closeUp*0.32)*k + (1-k)*eye[1];
      const towards = (foot[0]-was[0])*Math.cos(bearing)-(foot[2]-was[2])*Math.sin(bearing);
      // Search along the same horizontal arc. Prefer his direction of travel when both sides are open.
      let best = Infinity, point: Vec3 | null = null;
      for (const off of sides) {
        const a = bearing + off, cost = Math.abs(off) + 0.7*Math.abs(wrap(a-this.bearing)) + (off*towards < 0 ? 0.12 : 0);
        if (cost >= best) continue;
        const q: Vec3 = [foot[0]+radius*Math.sin(a),level,foot[2]+radius*Math.cos(a)];
        if (free(at,q)) { point = q; best = cost; if (!off) break; }
      }
      // A passing vehicle can force the nearest clear view to the far side.
      // Keep the target near the centre as the view turns around it.
      const straight: Vec3 = [foot[0]+radius*Math.sin(bearing),level,foot[2]+radius*Math.cos(bearing)];
      if (k === 1 && free(at,straight,true)) {
        const wanted = point ? Math.atan2(point[0]-foot[0],point[2]-foot[2]) : bearing;
        const a = this.bearing + limit(wrap(wanted-this.bearing), 0.1);
        point = [foot[0]+radius*Math.sin(a),level,foot[2]+radius*Math.cos(a)];
      }
      point ??= [eye[0],level,eye[2]];
      if (this.catching) {
        // A straight chord to the far side crosses his head. Keep the
        // returning eye within the turn the view can follow.
        const dx = point[0]-foot[0], dz = point[2]-foot[2];
        const heading = this.yaw + turn, angle = wrap(Math.atan2(dx,dz)-heading);
        if (Math.abs(angle) > 0.44) {
          const a = heading + limit(angle,0.44), r = Math.hypot(dx,dz);
          const arc: Vec3 = [foot[0]+r*Math.sin(a),level,foot[2]+r*Math.cos(a)];
          if (free(at,arc,true)) point = arc;
        }
      }
      {
        // Ease behind the push. Stay on the safe side if the chord cuts a corner.
        // Orbit the previous eye by the hand's full turn before easing
        // the remaining translation. A wall can still stop that orbit.
        const u0=old[0]-was[0], v0=old[2]-was[2];
        const ox=was[0]+u0*Math.cos(turn)+v0*Math.sin(turn), oz=was[2]+v0*Math.cos(turn)-u0*Math.sin(turn);
        const dx = point[0]-ox, dz = point[2]-oz, dist = Math.hypot(dx,dz);
        const travel = Math.hypot(foot[0]-was[0], foot[2]-was[2]);
        const budget = travel + 6*dt + radius*Math.abs(turn);
        const step = Math.min(1-Math.exp(-12*dt), (travel+6*dt)/Math.max(0.001,dist));
        const next: Vec3 = [ox+step*dx,level,oz+step*dz];
        // The future path of a passing horse may block every intermediate ray.
        // Keep moving laterally rather than cutting to the other side in a single frame.
        let position = next;
        if (!free(at, next, true)) {
          // A moving plank can close the old ray too. Slide the proposed step along
          // its face, keeping the lateral progress until we clear the end.
          const x = next[0]-foot[0], z = next[2]-foot[2], r = Math.hypot(x,z);
          const safe = free(at, old, true);
          position = safe ? old : eye;
          for (let i = 0; i < (safe ? 4 : 12); i++) {
            const trim = safe ? budget*(i+1)/4 : 0.12+i*0.32;
            if (r-trim < 1.35) break;
            const u = next[0]-x*trim/r-old[0], v = next[2]-z*trim/r-old[2];
            const scale = safe ? Math.min(1, budget/Math.max(0.001, Math.hypot(u,v))) : 1;
            const closer: Vec3 = [old[0]+u*scale, level, old[2]+v*scale];
            if (free(at, closer, true)) { position = closer; break; }
          }
          // In a stairwell even the short arc can be solid. Keep the camera
          // behind the shoulder, inside the wall, before accepting an overhead view.
          if (position === eye) {
            const a = this.bearing;
            for (const d of [1.35, 1.15, 0.95, 0.75, 0.55]) {
              const close: Vec3 = [foot[0]+d*Math.sin(a), Math.max(level-0.55, Math.min(level, at[1]+d*Math.tan(DOWN)+0.12)), foot[2]+d*Math.cos(a)];
              if (free(at,close)) { position = close; break; }
            }
          }
        }
        // Leave the low shoulder as the wall recedes, without a vertical cut.
        if (position !== eye && position[1] > old[1]+2*dt) {
          const eased: Vec3 = [position[0], old[1]+2*dt, position[2]];
          if (free(at,eased,true)) position = eased;
        }
        this.bearing = Math.atan2(position[0]-foot[0],position[2]-foot[2]);
        for (let i=0;i<3;i++) eye[i]=position[i];
        const x = eye[0]-at[0], z = eye[2]-at[2];
        // During handover, aim from the actual eye. The other camera can
        // still be on the opposite side of him as the arc clears a wall.
        const face = Math.atan2(x,z);
        yaw = face + (1-k)*limit(wrap(yaw-face),0.24);
        // After getting up during a guided scene, lift the view back onto
        // the action before the orbit settles. Keep the usual angular limit.
        const hold = guided && !falling && !impending ? k*k : k;
        pitch += hold*(Math.atan2(at[1]-eye[1],Math.max(0.1,Math.hypot(x,z)))-pitch);
      }
    }
    // Apply the hand immediately. Only the correction has to fit the angular budget.
    const down = falling || impending ? DOWN : Math.PI/4;
    // A fresh downward input stops at the fall limit. An already steep view
    // still has to return at the usual angular speed.
    const y = this.yaw+turn, p = Math.max(Math.min(this.pitch,-down),Math.min(Math.max(this.pitch,up),this.pitch+tilt));
    const dx = wrap(yaw-y), dy = Math.max(-down,Math.min(pitch,up))-p;
    const rate = Math.min(1,dt*RATE / Math.max(1e-9,Math.hypot(dx,dy)));
    this.yaw = wrap(y+rate*dx);
    this.pitch = p+rate*dy;
    return [this.yaw,this.pitch];
  }
}
