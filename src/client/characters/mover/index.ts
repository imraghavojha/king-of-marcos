import { Clearance } from './clearance.ts';
import { Limits } from './limits.ts';
import { PACE, reeling, wished } from '../../../shared/gait.ts';
import type { World } from '../../../sim/world.ts';
import type { Animator, GunMotion, Shown } from '../players/animator.ts';
import { clamp, ease, qaxis, qblend, qmul, smooth, wrap } from '../players/maths.ts';
import { Pose, type Rig } from '../players/skeleton.ts';
import { Arms } from './arms.ts';
import { Contact } from './contact.ts';
import { Database, Query } from './database.ts';
import { Inertial } from './inertial.ts';

export class Mover {
  private db: Database;
  private rig: Rig;
  private query = new Query();
  private space = new Clearance();
  private arms = new Arms();
  private next = new Pose();
  private sample = new Pose();
  private blend = new Inertial();
  readonly limits = new Limits();
  private outgoing = new Pose();
  private left = new Contact(true);
  private right = new Contact(false);
  private wish = { x: 0, z: 0 };
  private speed = new Float32Array(3);
  private scratch = new Float32Array(3);
  private x = 0; private z = 0;
  private shownY = 0;
  floor = NaN;
  private localY = 0;
  private shownX = 0; private shownZ = 0;
  private yaw = 0; private turn = 0;
  private lower = 0; private timer = 0; private lastWish = 0;
  private air = 0; private land = 0;
  private hurt = 0; private hard = false;
  private fresh = true;
  private cadence = 1/60;
  private debt = 0;
  private falling = 0;
  private handoff = 0;
  private kneel = 0;
  private stride = 1;
  private pivot = 0;
  active = false;
  frame = 0;

  constructor(rig: Rig, db: Database) {
    this.rig = rig;
    this.db = db;
  }

  reset() {
    this.fresh = true; this.handoff = this.kneel = 0; this.active = false; this.debt = 0; this.cadence = 1/60;
    this.hurt = this.land = this.air = this.falling = 0;
  }

  hit(amount: number) {
    this.hurt = .28;
    this.hard = amount >= 25;
  }

  // Sole handoff to the scene / vehicle animator. It supplies a complete
  // destination pose on its frames. Only the transition offsets survive.
  update(dt: number, s: Shown, world: World | null, gun: GunMotion | null, a: Animator, legacy: () => void,
    reserved: boolean) {
    const p = s.state;
    // The impact tick already carries floored, one tick before the stance
    // becomes dive. Never hand that single standing frame to a second solver.
    const fall = p.floored && !p.play && p.deck === undefined && p.health > 0;
    // Crawl is face down. The legacy get-up starts on his back. Pass
    // through the recorded kneeling fall instead of twisting through the floor.
    const down = p.stance === 'downed';
    const kneeling = !reserved && !p.stunt && !s.seat && !s.recovering && !p.swimming && !fall &&
      p.draggedBy === undefined && (down ? this.active || this.kneel > 0 && this.kneel < .84 :
        this.kneel > 0 && (p.stance === 'stand' || p.stance === 'crouch'));
    if (!kneeling) this.kneel = down ? .84 : 0;
    const use = !kneeling && !reserved && !s.seat && !s.recovering && !s.helping && !p.stunt && !p.swimming &&
      (!p.floored || !!fall) && !p.carrying && p.vehicle === null && p.draggedBy === undefined && p.dragging === undefined &&
      p.hooked === undefined && !p.netTicks && !p.holding && !p.arming && !p.reloading &&
      (!!fall || p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'air');
    this.falling = use && fall ? this.falling + dt : 0;
    const oldYaw = a.yaw, changed = this.active !== use;
    const bridge = kneeling && (down ? !this.kneel : this.kneel >= .84);
    if ((changed || bridge) && !this.fresh) this.handoff = .2;
    const crossing = !this.fresh && (kneeling || this.handoff > 0 || p.stance === 'mantle' || p.stance === 'slide');
    if (crossing || this.falling) this.outgoing.copy(a.pose);
    this.active = use;
    // A single stalled draw should not spend all its time on the next
    // picture. Pay back animation time gradually, keeping actual support
    // and the displacement bound tied to the current simulation sample.
    this.cadence = ease(this.cadence, clamp(dt, .008, .07), 3, dt);
    const h = clamp(dt+this.debt, 0, Math.min(.075, this.cadence*1.45));
    this.debt = Math.min(.06, this.debt+dt-h);
    if (use) {
      const [x,,z] = s.position;
      if (this.fresh || changed || Math.hypot(x-this.x,z-this.z) > 1.3) {
        this.floor = NaN; this.shownY = s.position[1]; this.localY = 0;
        this.x = this.shownX = x; this.z = this.shownZ = z; this.yaw = this.fresh ? s.yaw : a.yaw;
        this.turn = this.frame = this.timer = this.lower = this.lastWish = 0;
        this.left.reset(); this.right.reset(); this.blend.reset(); this.limits.reset();
        if (changed && !this.fresh) this.limits.follow(a.pose,oldYaw);
      }
      if (h || changed || this.fresh) this.animate(Math.max(.0001, h), s, world, gun, a, oldYaw);
    } else {
      this.land = this.air = this.hurt = 0;
      if (kneeling) {
        const quick = this.kneel < .26 || this.kneel > .43 && this.kneel < .65;
        this.kneel = clamp(this.kneel + h*(down ? 1 : -.9)*(quick ? 1.1 : .55), 0, .84);
        this.rig.sample(a.pose,this.rig.motion.clips.deathKnees,this.kneel,1,0);
        a.pose.root[2] *= 1-smooth(.6,.84,this.kneel);
      } else legacy();
    }
    if (!use && crossing && !a.vaults.on) this.transfer(a.pose, oldYaw-a.yaw, h);
    if (kneeling && this.kneel === .84) this.handoff = .2+h;
    // A blend between two supported poses can put the toe below both
    // originals. Preserve ankle rotation and bend the knee until it clears.
    if ((this.falling || kneeling || !use && (s.helping || this.handoff > 0)) &&
      !s.seat && !p.stunt && !p.swimming && p.stance !== 'mantle' && !a.deck.on && !a.scripted) {
      const { pose } = a, { p: joints, q } = pose;
      this.rig.solve(pose,0,28);
      for (const j of [20,24]) {
        const i = j*3, y = joints[i+7];
        const lift = Math.min(.25,Math.max(.065-y,.01-joints[i+10]));
        if (lift <= 0) continue;
        this.next.q.set(q.subarray(4*j+8,4*j+12),0);
        this.rig.reach(pose,j,j+1,j+2,'leg',j===20?'L':'R',joints[i+6],y+lift,joints[i+8],
          joints[i+3]-joints[i],joints[i+4]-joints[i+1],joints[i+5]-joints[i+2]);
        this.rig.place(pose,j+2,this.next.q,0);
      }
    }
    // Keep the same joint envelope throughout an on-foot vault. Ending it
    // halfway up a wall would expose the old wrist rotation in one frame.
    if (use || (crossing && !s.seat && !a.deck.on && !a.scripted))
      this.limits.solve(this.rig, a.pose, a.yaw, h, !!p.aiming);
    else this.rig.solve(a.pose);
    this.handoff = Math.max(0, this.handoff-h);
    this.fresh = false;
  }

  // Blend from the last *drawn* pose, in the incoming actor's frame.
  // Keep a single clock for legs, arms and pelvis. A standing-to-prone
  // change needs longer than a reload, even with the same nominal fade.
  private transfer(pose: Pose, turn: number, dt: number) {
    const { root, local } = this.outgoing, q = pose.local, p = pose.root;
    const c = Math.cos(turn), sn = Math.sin(turn), x = root[0], z = root[2];
    root[0] = c*x+sn*z; root[2] = c*z-sn*x;
    const r = this.next.q;
    qaxis(r,0,0,1,0,turn); qmul(local,0,r,0,local,0);
    const d = Math.hypot(root[0]-p[0],root[1]-p[1],root[2]-p[2]);
    const dot = Math.abs(local[0]*q[0]+local[1]*q[1]+local[2]*q[2]+local[3]*q[3]);
    const angle = Math.acos(Math.min(1,dot)), limit = Math.min(.129,dt*3.85);
    const step = angle > limit ? Math.sin(limit)/(Math.sin(limit)+Math.sin(angle-limit)) : 1;
    const left = this.handoff;
    const fraction = left <= dt ? 1 : 1-smooth(0,.2,left-dt)/smooth(0,.2,left);
    const t = Math.min(fraction,step,Math.min(.049,1.47*dt)/Math.max(.0001,d));
    if (t >= 1) return;
    if (left <= dt) this.handoff = 2*dt;
    for (let i=0;i<3;i++) p[i] = root[i]+(p[i]-root[i])*t;
    for (let i=0;i<q.length;i+=4) qblend(q,i,local,i,q,i,t);
  }

  private action(dt: number, s: Shown, speed: number, world: World | null) {
    const p = s.state;
    this.hurt -= dt;
    if (this.falling) return this.falling < .38 || (p.floored ?? 0) > 24 ? 'Death01' : 'LayToIdle';
    if (p.stance === 'air') {
      this.air += dt;
      // A single uncovered stair edge is a step, not a jump take.
      if (!p.motion?.leap && p.velocity[1] <= 0 && this.air < .16) return '';
      if (p.velocity[1] < -1) {
        const [x,y,z] = s.position;
        const floor = world?.groundHeight(x,z,y+.05) ?? 0;
        if (y-floor < .11*(-p.velocity[1]+.7)) return 'Jump_Land';
      }
      return this.air < .15 && p.velocity[1] > 0 ? 'Jump_Start' : 'Jump_Loop';
    }
    if (this.air >= .16) this.land = speed > 1 ? .13 : .29;
    this.air = 0;
    if (reeling(p.motion?.thrown)) return 'Hit_Chest';
    if (this.hurt > 0) return this.hard ? 'Hit_Head' : 'Hit_Chest';
    if ((this.land -= dt) > 0) return 'Jump_Land';
    if (p.stance === 'crouch') return speed > .18 ? 'Crouch_Fwd_Loop' : 'Crouch_Idle_Loop';
    return '';
  }

  private animate(dt: number, s: Shown, world: World | null, gun: GunMotion | null, a: Animator, oldYaw: number) {
    const { db, rig, wish, sample, next } = this;
    const p = s.state, [x,,z] = s.position, [vx,,vz] = p.velocity;
    const speed = Math.hypot(vx,vz), aiming = p.aiming || a.firing;
    wished(p.motion?.wish, wish);
    const wants = Math.hypot(wish.x,wish.z);
    const desired = this.falling ? this.yaw : aiming ? s.yaw : speed > .32 ? Math.atan2(-vx,-vz) :
      wants > .05 && speed > .04 ? Math.atan2(-wish.x,-wish.z) : this.yaw;
    let by = wrap(desired-this.yaw);
    const prev = db.take[Math.floor(this.frame)];
    const sprint = speed > (prev.name === 'Sprint_Loop' ? 3.88 : 4.2) && !aiming && Math.abs(by) < 1;
    let action = this.action(dt, s, speed, world);
    // ACCAD recorded complete changes of pace. Start in either direction
    // of the transition only as long as the corresponding intent survives.
    if (!action && !aiming) {
      const going = wants > .25, plays = this.frame < prev.last-.01;
      if (going && prev.name === 'Pivot' && plays && Math.abs(wrap(this.pivot-Math.atan2(-wish.x,-wish.z))) < .85)
        action = 'Pivot';
      else if (speed > 2.35 && vx*wish.x+vz*wish.z < -.83*speed*wants) {
        action = 'Pivot';
        this.pivot = Math.atan2(-wish.x,-wish.z);
      } else if (going && !this.lastWish && speed < .65) action = wants > 2 ? 'Launch' : 'Start';
      else if (going && plays && (prev.name === 'Launch' || prev.name === 'Start')) action = prev.name;
      else if (!going && this.lastWish > .25 && speed > .7) action = speed > 2 ? 'Brake' : 'Halt';
      else if (!going && plays && (prev.name === 'Brake' || prev.name === 'Halt')) action = prev.name;
      if (action === 'Pivot') {
        by = wrap(this.pivot-this.yaw);
        if (by > 2.2) by -= 2*Math.PI;
      }
    }
    if (!action && sprint) action = 'Sprint_Loop';
    let changed = false;
    let rate = 1;
    if (action) {
      const t = db.clips[action];
      if (t !== prev) {
        this.frame = action.endsWith('Loop') && !action.startsWith('Jump') ? db.phase(this.frame, t) : t.first + (action === 'Jump_Start' ? 4 : action === 'Death01' ? 14 : 0);
        changed = true;
      } else {
        rate = action === 'Pivot' || action === 'Halt' ? 2.4 :
          action === 'Brake' ? 2.1 : action === 'Launch' ? 1.9 : action === 'Start' ? 1.5 :
          action === 'Sprint_Loop' ? speed*(t.last-t.first)/(3.06*30) :
          this.falling ? (action === 'Death01' ? 2 : clamp((t.last-this.frame)/(p.floored || 1), 1, 2.25)) :
          action === 'Crouch_Fwd_Loop' ? clamp(speed/.97,.6,1.65) :
          action === 'Jump_Start' ? 1.35 : action === 'Jump_Land' ? (p.stance === 'air' ? 0 : .78) : 1;
        this.frame += 30*dt*rate;
        if (this.frame >= t.last) {
          if (action.endsWith('Loop')) this.frame -= t.last-t.first;
          else this.frame = t.last;
        }
      }
      this.timer = 0;
    } else {
      this.timer -= dt;
      const still = speed < .14 && (wants < .12 || speed < .025);
      if (still && prev === db.clips.Stop && this.frame < prev.last-2) {
        this.frame = Math.min(this.frame+30*dt,prev.last);
        this.timer = 0;
      } else if (still) {
        changed = prev !== db.clips.ID || this.frame >= prev.last-3;
        this.frame = changed ? 0 : Math.min(prev.last,this.frame+30*dt);
        this.timer = 0;
      } else {
        if (this.timer <= 0 || this.frame >= prev.last-16 || (this.lastWish < .05 && wants > 0)) {
          const blocked = speed < .2 && wants > 1 && this.lastWish > 1;
          const query = this.query.build(db, this.frame, this.yaw, by, vx, vz,
            blocked ? vx : wish.x, blocked ? vz : wish.z, aiming);
          const f = db.search(this.frame, query, speed <= 1.78 && wants < 1.82 && wants > .7 && Math.abs(by) < .5 && !aiming);
          changed = this.frame !== f;
          this.frame = f;
          this.timer = .135;
        }
        db.sample(this.frame, sample, this.speed);
        const pace = Math.hypot(this.speed[0],this.speed[1]);
        // The Neutral walk was recorded at about 0.75 m/s. Move part of
        // its speed adjustment into step length instead of doubling cadence.
        const stretch = db.take[Math.floor(this.frame)].name === 'FW' && speed < 2.1;
        this.stride = ease(this.stride,stretch ? 1+.47*clamp(speed/PACE.walk)*clamp(1.25-Math.abs(this.turn)*.72) : 1,18,dt);
        rate = (pace > .25 ? clamp(speed / pace, .77, 1.17) : 1)/this.stride;
        this.frame = Math.min(db.take[Math.floor(this.frame)].last, this.frame+30*rate*dt);
      }
    }
    this.lastWish = wants;
    if (action || speed < .14) this.stride = 1;
    const contacts = db.sample(this.frame, sample, this.speed);
    if (changed) db.sample(Math.min(db.take[Math.floor(this.frame)].last,this.frame+1), next, this.scratch);
    this.blend.apply(sample, dt, changed, next, 30*rate);
    a.pose.copy(sample);
    const pose = a.pose;
    // Data-driven displacement, exponential adjustment and clamping. The
    // character can follow the capsule. There is no feedback path to physics.
    const limit = aiming ? 10 : 9 - 3*clamp(speed/PACE.sprint);
    this.turn = ease(this.turn, clamp(by*12+this.speed[2]*.35,-limit,limit), 19, dt);
    this.yaw = a.yaw = wrap(this.yaw + dt*this.turn);
    const c = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    const rx = action ? vx : rate*this.stride*(c*this.speed[0]+sn*this.speed[1]);
    const rz = action ? vz : rate*this.stride*(c*this.speed[1]-sn*this.speed[0]);
    const dx = this.x + rx*dt - x, dz = this.z + rz*dt - z;
    const adjustment = Math.min(2**(-dt/.075), .145/Math.max(.001, Math.hypot(dx,dz)));
    this.x = x + dx*adjustment; this.z = z + dz*adjustment;
    const root = pose.root;
    root[0] += (c*dx-sn*dz)*adjustment; root[2] += (sn*dx+c*dz)*adjustment;
    // One isolated long draw can advance the capsule several ticks. Spend
    // the available visual slack before letting the pelvis jump with it.
    const mx = x+c*root[0]+sn*root[2]-this.shownX, mz = z+c*root[2]-sn*root[0]-this.shownZ;
    const travel = Math.hypot(mx,mz), step = .012+(speed+1.05)*Math.min(dt,this.cadence);
    if (travel > step) {
      const pull = 1-step/travel;
      root[0] -= (c*mx-sn*mz)*pull; root[2] -= (sn*mx+c*mz)*pull;
    }
    const bound = Math.max(1, Math.hypot(root[0], root[2])/.15);
    root[0] /= bound; root[2] /= bound;

    const g = a.going;
    g.vx = vx; g.vz = vz; g.wishX = wish.x; g.wishZ = wish.z; g.recorded = true;
    a.carried.speed = speed;
    // With one shoe uphill, raise the crouched pelvis enough to
    // preserve knee flexion before solving either leg.
    if (p.stance === 'crouch' && world) {
      const high = world.groundHeight(x-sn*.49,z-c*.49,s.position[1]+.38);
      root[1] += clamp(high-s.position[1],0,.28)*.42;
    }
    // The planted legs absorb a step or landing. Bound the change in the
    // hips before solving their reach, especially across a missed picture.
    if (!this.falling) {
      const previous = p.stance === 'air' ? this.localY : this.shownY-s.position[1];
      const step = .008+(p.stance === 'air' ? 1.8 : 2.35)*Math.min(dt,this.cadence);
      root[1] += clamp(clamp(root[1],previous-step,previous+step)-root[1],-.16,.24);
    }
    // Track the source height. Clearance and leg corrections must not
    // accumulate into the next sample under a low ceiling.
    this.localY = root[1]; this.shownY = s.position[1]+root[1];
    // The camera gets this sample on the next picture. See the riser
    // ahead of the supporting shoe. A drop waits for the trailing foot.
    this.floor = NaN;
    if (world && p.stance === 'stand' && !this.falling) {
      const y = s.position[1], ahead = Math.min(.1,.042+dt);
      const step = world.groundHeight(x+vx*ahead,z+vz*ahead,y+.38);
      this.floor = Math.max(y, Math.min(y+.38,step))+.03;
    }
    this.space.step(dt, rig, pose, s, world, c, sn);
    this.arms.update(dt, rig, pose, s, this.yaw, a.firing, a.mountPosition, a.mountQuaternion, gun, world);
    if ((this.handoff > 0 || this.falling) && !this.fresh) this.transfer(pose, oldYaw-a.yaw, dt);
    const reach = Math.max(1, Math.hypot(root[0], root[2])/.15);
    root[0] /= reach; root[2] /= reach;
    this.shownX = x+c*root[0]+sn*root[2];
    this.shownZ = z+c*root[2]-sn*root[0];
    rig.solve(pose, 0, 28);
    const inAir = p.stance === 'air';
    if (!this.falling && (!inAir || world)) {
      const landing = action === 'Jump_Land';
      const l = this.left.update(dt, rig, pose, s.position, c, sn, world, !!(contacts & 1) && (!landing || pose.p[70] < .048), inAir, this.stride, this.space.lift);
      const r = this.right.update(dt, rig, pose, s.position, c, sn, world, !!(contacts & 2) && (!landing || pose.p[82] < .048), inAir, this.stride, this.space.lift);
      this.lower = ease(this.lower, Math.min(.13, Math.max(l,r)), 32, dt);
      root[1] -= this.lower; a.mountPosition[1] -= this.lower;
      rig.joint(pose, 0); rig.joint(pose, 20); rig.joint(pose, 24);
      this.left.solve(rig, pose); this.right.solve(rig, pose);
    } else {
      this.lower = 0; this.left.reset(); this.right.reset();
    }
    g.down[0] = this.left.locked; g.down[1] = this.right.locked;
  }
}
