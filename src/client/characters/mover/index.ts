import { FireLine } from '../../combat/fire-line.ts';
import { Turn } from './turn.ts';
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
  readonly line = new FireLine();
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
  private stepping = new Turn();
  private planar = new Float32Array(4);
  private trunk = new Float32Array(24);
  private tracked = false;
  private last = new Float64Array(5);
  private elevation = NaN; private rise = 0;
  private yaw = 0; private turn = 0;
  private lower = 0; private timer = 0; private lastWish = 0;
  private air = 0; private land = 0;
  private hurt = 0; private hitFrom = 0; private hard = false;
  private fresh = true;
  private cadence = 1/60;
  private debt = 0;
  private driftTime = 0;
  private driftFrom = new Float32Array(3);
  private readonly counts = typeof window === 'undefined' ? { rootRecoveries: 0 } :
    ((window as Window & { __kom?: { rootRecoveries?: number } }).__kom ??= { rootRecoveries: 0 });
  private falling = 0;
  private handoff = 0;
  get transferring() { return this.handoff > 0; }
  private kneel = 0;
  recovering = false;
  private stride = 1;
  private pivot = 0;
  active = false;
  locomotionFrame = 0;
  private impact = -1;
  get frame() { return this.impact < 0 ? this.locomotionFrame : this.impact; }
  private upper = new Pose();
  private upperWeight = 0;
  masked = false;

  constructor(rig: Rig, db: Database) {
    this.rig = rig;
    this.db = db;
    this.counts.rootRecoveries ??= 0;
  }

  reset() {
    this.line.weapon = this.line.target = null;
    this.arms = new Arms();
    this.driftTime = 0;
    this.stepping.reset(); this.elevation = NaN; this.fresh = true; this.handoff = this.kneel = 0; this.active = false; this.debt = 0; this.cadence = 1/60;
    this.impact = -1; this.masked = false; this.upperWeight = 0;
    this.hurt = this.land = this.air = this.falling = 0;
  }

  hit(amount: number, from = 0) {
    this.arms.alert = 3;
    this.hitFrom = from;
    this.hurt = .28;
    this.hard = amount >= 25;
  }

  // Sole handoff to the scene / vehicle animator. It supplies a complete
  // destination pose on its frames. Only the transition offsets survive.
  update(dt: number, s: Shown, world: World | null, gun: GunMotion | null, a: Animator, legacy: () => void,
    reserved: boolean, gesture: boolean) {
    const p = s.state;
    // The impact tick already carries floored, one tick before the stance
    // becomes dive. Never hand that single standing frame to a second solver.
    const fall = p.floored && !p.play && p.deck === undefined && p.health > 0;
    // Crawl is face down. The legacy get-up starts on his back. Pass
    // through the recorded kneeling fall instead of twisting through the floor.
    const rescue = !a.scripted && p.stunt?.kind === 'grip' && p.stunt.with === undefined ? p.stunt : null;
    const down = p.stance === 'downed';
    const kneeling = !reserved && !p.stunt && !s.seat && !s.recovering && !p.swimming && !fall &&
      p.draggedBy === undefined && (down ? !this.fresh && this.kneel < .84 :
        this.kneel > 0 && (p.stance === 'stand' || p.stance === 'crouch'));
    this.recovering = kneeling;
    if (!kneeling) this.kneel = down ? .84 : 0;
    // Support belongs to locomotion even while the hands are occupied.
    // A body on a seat, rope, vehicle deck or in a stunt has its own supports.
    const use = !kneeling && !reserved && !s.seat && !s.recovering && !p.stunt && !p.swimming &&
      (!p.floored || !!fall) && p.vehicle === null && p.draggedBy === undefined &&
      (!!fall || p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'air');
    this.falling = use && fall ? this.falling + dt : 0;
    const oldYaw = a.yaw, changed = this.active !== use;
    const bridge = kneeling && (down ? !this.kneel : this.kneel >= .84);
    if ((changed || bridge) && !this.fresh) this.handoff = .2;
    const crossing = !this.fresh && (kneeling || this.handoff > 0 || p.stance === 'mantle' || p.stance === 'slide');
    if (crossing || this.falling) this.outgoing.copy(a.pose);
    if (changed && use && !this.fresh) this.outgoing.q.set(a.pose.q);
    this.active = use;
    this.masked = use && !fall && (gesture || s.helping || !!p.carrying || !!p.holding || !!p.arming ||
      p.dragging !== undefined || p.hooked !== undefined || !!p.netTicks);
    if (this.masked) {
      // A turn reads the previous toe positions before sampling a new
      // stride. The upper-body source has its own feet in this buffer.
      this.outgoing.p.set(a.pose.p);
      legacy();
      this.upper.copy(a.pose);
      a.pose.p.set(this.outgoing.p);
    }
    // A single stalled draw should not spend all its time on the next
    // picture. Pay back animation time gradually, keeping actual support
    // and the displacement bound tied to the current simulation sample.
    this.cadence = ease(this.cadence, clamp(dt, .008, .07), 3, dt);
    const h = clamp(dt+this.debt, 0, Math.min(.075, this.cadence*1.45));
    this.debt = Math.min(.06, this.debt+dt-h);
    if (use) {
      const [x,,z] = s.position;
      if (this.fresh || changed || Math.hypot(x-this.x,z-this.z) > 1.3 || Math.abs(s.position[1]-this.shownY)>1.3) {
        this.tracked = false; this.elevation = NaN; this.stepping.reset(); this.floor = NaN; this.shownY = s.position[1]; this.localY = 0;
        this.x = this.shownX = x; this.z = this.shownZ = z; this.yaw = this.fresh ? s.yaw : a.yaw;
        this.turn = this.locomotionFrame = this.timer = this.lower = this.lastWish = 0;
        this.left.reset(); this.right.reset(); this.blend.reset(); this.limits.reset();
        // A masked action may already have written the other animator's
        // legs into a.pose. Measure speed from the last pose on screen.
        if (changed && !this.fresh) this.limits.follow(this.outgoing,oldYaw);
      }
      // Keep the same sampling and support integration on a slow display.
      const steps = !this.fresh && !crossing && !this.falling &&
        Math.hypot(x-this.last[0],s.position[1]-this.last[1],z-this.last[2]) < 1.3 ?
        Math.max(1,Math.ceil(dt*60-.00001)) : 1;
      if (steps === 1) this.animate(Math.max(.0001,h),s,world,gun,a,oldYaw);
      else {
        const y=s.position[1], yaw=s.yaw, pitch=s.pitch, turn=wrap(yaw-this.last[3]);
        for(let i=1;i<=steps;i++) {
          const f=i/steps;
          s.position[0]=this.last[0]+(x-this.last[0])*f;
          s.position[1]=this.last[1]+(y-this.last[1])*f;
          s.position[2]=this.last[2]+(z-this.last[2])*f;
          s.yaw=this.last[3]+turn*f;
          s.pitch=this.last[4]+(pitch-this.last[4])*f;
          this.animate(dt/steps,s,world,gun,a,a.yaw);
        }
        s.position[0]=x; s.position[1]=y; s.position[2]=z; s.yaw=yaw; s.pitch=pitch;
        this.debt=0;
      }
      this.last.set(s.position); this.last[3]=s.yaw; this.last[4]=s.pitch;
    } else {
      this.impact = -1; this.upperWeight = 0; this.land = this.air = this.hurt = 0;
      if (kneeling) {
        const quick = this.kneel < .26 || this.kneel > .43 && this.kneel < .65;
        this.kneel = clamp(this.kneel + h*(down ? 1 : -.9)*(quick ? 1.1 : .55), 0, .84);
        this.rig.sample(a.pose,this.rig.motion.clips.deathKnees,this.kneel,1,0);
        a.pose.root[2] *= 1-smooth(.6,.84,this.kneel);
      } else {
        legacy();
        // The partner in a two-player lift supplies a continuous lift phase.
        // An NPC goes over the lip at tick 40 (handTick). Brace on a knee
        // during that pull, keeping the reaching arm until the last part.
        if (rescue && rescue.t > 18) {
          const w = smooth(18,40,rescue.t), { root, local } = a.pose;
          const knees = this.rig.motion.clips.deathKnees;
          this.rig.sample(this.next,knees,.28,1,0);
          for (let i=0;i<3;i++) root[i] += (this.next.root[i]-root[i])*w;
          this.rig.sample(this.next,knees,.84-.56*w,1,0);
          for (let j=0;j<28;j++)
            qblend(local,j*4,local,j*4,this.next.local,j*4,j<6 || j>=20 ? w : smooth(.48,1,w));
        }
      }
    }
    if (a.vaults.on && p.stance !== 'mantle') a.vaults.end();
    if (!use && crossing && !a.vaults.on) this.transfer(a.pose, oldYaw-a.yaw, h);
    if (kneeling && this.kneel === .84) this.handoff = .2+h;
    // A blend between two supported poses can put the toe below both
    // originals. Preserve ankle rotation and bend the knee until it clears.
    // On a moving floor both poses are in the deck frame. During a
    // standing transfer keep the lower sole in contact in that frame.
    const deck = a.deck.on && this.handoff > 0 && (p.stance === 'stand' || p.stance === 'crouch');
    if ((this.falling || kneeling || rescue || !use && (s.helping || this.handoff > 0)) &&
      !s.seat && (!p.stunt || rescue) && !p.swimming && p.stance !== 'mantle' && (!a.deck.on || deck) && !a.scripted) {
      const { pose } = a, { p: joints, q } = pose;
      this.rig.solve(pose,0,28);
      const left = Math.min(joints[67]-.072,joints[70]-.012);
      const right = Math.min(joints[79]-.072,joints[82]-.012);
      const support = left <= right ? 20 : 24;
      for (const j of [20,24]) {
        const i = j*3, y = joints[i+7];
        const height = j===20 ? left : right;
        const lift = deck ? clamp(-height,-.25,.25) : Math.min(.25,Math.max(.065-y,.01-joints[i+10]));
        if (lift <= 0 && !(deck && j===support && height>.065)) continue;
        this.next.q.set(q.subarray(4*j+8,4*j+12),0);
        this.rig.reach(pose,j,j+1,j+2,'leg',j===20?'L':'R',joints[i+6],y+lift,joints[i+8],
          joints[i+3]-joints[i],joints[i+4]-joints[i+1],joints[i+5]-joints[i+2]);
        this.rig.place(pose,j+2,this.next.q,0);
      }
    }
    if (use && !fall) this.checkRoot(a, dt);
    else this.driftTime = 0;
    // Keep the same joint envelope throughout an on-foot vault. Ending it
    // halfway up a wall would expose the old wrist rotation in one frame.
    if (!a.scripted && !a.deck.on)
      this.limits.solve(this.rig, a.pose, a.yaw, h, !!p.aiming);
    else this.rig.solve(a.pose);
    if (use && !this.masked && !crossing && this.upperWeight <= .001 && gun)
      this.arms.seat(a.pose,a.mountQuaternion);
    if (use && !this.stepping.active) {
      this.left.plant(a.pose,s.position);
      this.right.plant(a.pose,s.position);
    }
    this.handoff = Math.max(0, this.handoff-h);
    this.fresh = false;
  }

  // The group already follows the interpolated simulation position.
  // root is the complete local displacement from that position, in metres.
  private checkRoot(a: Animator, dt: number) {
    const r = a.pose.root, distance = Math.hypot(r[0], r[1], r[2]);
    if (distance <= .5 && (this.driftTime < .2 || this.driftTime >= .3)) { this.driftTime = 0; return; }
    const before = this.driftTime;
    this.driftTime += dt;
    if (this.driftTime < .2) return;
    if (before < .2) {
      this.counts.rootRecoveries = (this.counts.rootRecoveries ?? 0) + 1;
      this.driftFrom.set(r); this.handoff = 0;
      this.blend.reset(); this.left.reset(); this.right.reset(); this.stepping.reset();
      this.elevation = NaN; this.rise = this.lower = 0; this.tracked = false;
    }
    const t = smooth(.2, .3, this.driftTime);
    for (let i = 0; i < 3; i++) {
      const to = distance <= .5 ? r[i] : 0;
      const value = this.driftFrom[i] + (to - this.driftFrom[i]) * t;
      if (!this.masked) a.mountPosition[i] += value - r[i];
      r[i] = value;
    }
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
    const stationary = !this.falling && p.stance === 'stand' && speed < .14 && wants < .12;
    if (stationary && this.handoff <= 0) this.stepping.advance(dt,this.yaw,s.yaw,a.pose);
    else this.stepping.reset();
    const desired = this.falling ? this.yaw : stationary ? (this.stepping.active ? s.yaw : this.yaw) : aiming ? s.yaw : speed > .32 ? Math.atan2(-vx,-vz) :
      wants > .05 && speed > .04 ? Math.atan2(-wish.x,-wish.z) : this.yaw;
    let by = wrap(desired-this.yaw);
    const prev = db.take[Math.floor(this.locomotionFrame)];
    const sprint = speed > (prev.name === 'Sprint_Loop' ? 3.88 : 4.2) && !aiming && Math.abs(by) < 1;
    let action = this.action(dt, s, speed, world);
    // ACCAD recorded complete changes of pace. Start in either direction
    // of the transition only as long as the corresponding intent survives.
    if (!action && !aiming) {
      const going = wants > .25, plays = this.locomotionFrame < prev.last-.01;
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
        this.locomotionFrame = action.endsWith('Loop') && !action.startsWith('Jump') ? db.phase(this.locomotionFrame, t) : t.first + (action === 'Jump_Start' ? 4 : action === 'Death01' ? 14 : 0);
        changed = true;
      } else {
        rate = action === 'Pivot' || action === 'Halt' ? 2.4 :
          action === 'Brake' ? 2.1 : action === 'Launch' ? 1.9 : action === 'Start' ? 1.5 :
          action === 'Sprint_Loop' ? speed*(t.last-t.first)/(3.06*30) :
          this.falling ? (action === 'Death01' ? 2 : clamp((t.last-this.locomotionFrame)/(p.floored || 1), 1, 2.25)) :
          action === 'Crouch_Fwd_Loop' ? clamp(speed/.97,.6,1.65) :
          action === 'Jump_Start' ? 1.35 : action === 'Jump_Land' ? (p.stance === 'air' ? 0 : .78) : 1;
        this.locomotionFrame += 30*dt*rate;
        if (this.locomotionFrame >= t.last) {
          if (action.endsWith('Loop')) this.locomotionFrame -= t.last-t.first;
          else this.locomotionFrame = t.last;
        }
      }
      this.timer = 0;
    } else {
      this.timer -= dt;
      const still = speed < .14 && (wants < .12 || speed < .025);
      if (still && prev === db.clips.Stop && this.locomotionFrame < prev.last-2) {
        this.locomotionFrame = Math.min(this.locomotionFrame+30*dt,prev.last);
        this.timer = 0;
      } else if (still) {
        changed = prev !== db.clips.ID || this.locomotionFrame >= prev.last-3;
        this.locomotionFrame = changed ? 0 : Math.min(prev.last,this.locomotionFrame+30*dt);
        this.timer = 0;
      } else {
        if (this.timer <= 0 || this.locomotionFrame >= prev.last-16 || (this.lastWish < .05 && wants > 0)) {
          const blocked = speed < .2 && wants > 1 && this.lastWish > 1;
          const query = this.query.build(db, this.locomotionFrame, this.yaw, by, vx, vz,
            blocked ? vx : wish.x, blocked ? vz : wish.z, aiming);
          const f = db.search(this.locomotionFrame, query, speed <= 1.78 && wants < 1.82 && wants > .7 && Math.abs(by) < .5 && !aiming);
          changed = this.locomotionFrame !== f;
          this.locomotionFrame = f;
          this.timer = .135;
        }
        db.sample(this.locomotionFrame, sample, this.speed);
        const pace = Math.hypot(this.speed[0],this.speed[1]);
        // The Neutral walk was recorded at about 0.75 m/s. Move part of
        // its speed adjustment into step length instead of doubling cadence.
        const stretch = db.take[Math.floor(this.locomotionFrame)].name === 'FW' && speed < 2.1;
        this.stride = ease(this.stride,stretch ? 1+.47*clamp(speed/PACE.walk)*clamp(1.25-Math.abs(this.turn)*.72) : 1,18,dt);
        rate = (pace > .25 ? clamp(speed / pace, .77, 1.17) : 1)/this.stride;
        this.locomotionFrame = Math.min(db.take[Math.floor(this.locomotionFrame)].last, this.locomotionFrame+30*rate*dt);
      }
    }
    this.lastWish = wants;
    if (action || speed < .14) this.stride = 1;
    const contacts = db.sample(this.locomotionFrame, sample, this.speed);
    if (changed) db.sample(Math.min(db.take[Math.floor(this.locomotionFrame)].last,this.locomotionFrame+1), next, this.scratch);
    this.blend.apply(sample, dt, changed, next, 30*rate);
    a.pose.copy(sample);
    const pose = a.pose;
    // Data-driven displacement, exponential adjustment and clamping. The
    // character can follow the capsule. There is no feedback path to physics.
    const limit = this.stepping.active ? 4 : aiming ? 7.3 : 8 - 3*clamp(speed/PACE.sprint);
    const targetTurn = clamp(by*10+this.speed[2]*.35,-limit,limit);
    this.turn = ease(this.turn, targetTurn, 13, dt);
    this.yaw = a.yaw = wrap(this.yaw + clamp(dt*this.turn,-.255,.255));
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

    // Low-pass the offset from the moving capsule in the world frame.
    // The capsule itself answers the input immediately. A new take must
    // not reverse the offset velocity on a single frame.
    if (this.falling) { this.elevation = NaN; this.tracked = false; }
    if (!this.falling && !p.stroll && p.stance !== 'air' && !this.handoff) {
      const r = this.planar, rate = 19, e = Math.exp(-rate*dt);
      for (let i=0;i<2;i++) {
        const target = i ? c*root[2]-sn*root[0] : c*root[0]+sn*root[2];
        if (!this.tracked) { r[i]=target; r[i+2]=0; }
        const diff = r[i]-target, step = (r[i+2]+rate*diff)*dt;
        r[i] = target+(diff+step)*e; r[i+2] = (r[i+2]-rate*step)*e;
      }
      root[0] = c*r[0]-sn*r[1]; root[2] = sn*r[0]+c*r[1];
      const weight = 1-Math.exp(-14*dt);
      if (this.tracked) for(let i=0;i<24;i+=4) qblend(pose.local,i,this.trunk,i,pose.local,i,weight);
      this.trunk.set(pose.local.subarray(0,24));
      this.tracked = true;
    } else this.tracked = false;
    const g = a.going;
    g.vx = vx; g.vz = vz; g.wishX = wish.x; g.wishZ = wish.z; g.recorded = true;
    a.carried.speed = speed;
    // With one shoe uphill, raise the crouched pelvis enough to
    // preserve knee flexion before solving either leg.
    if (p.stance === 'crouch' && world) {
      const high = world.groundHeight(x-sn*.49,z-c*.49,s.position[1]+.38);
      root[1] += clamp(high-s.position[1],0,.28)*.42;
    }
    // The recorded landing is a deep squat. Ease out its last part
    // before foot placement, including the blend back to locomotion.
    if (action === 'Jump_Land' || (this.land > -.2 && p.stance === 'stand' && !this.falling)) {
      const dip = Math.max(0, -root[1] - .14);
      root[1] += dip * dip / (.18 + dip);
    }
    // The planted legs absorb a step or landing. Bound the change in the
    // hips before solving their reach, especially across a missed picture.
    if (!this.falling && !this.fresh) {
      const previous = p.stance === 'air' ? this.localY : this.shownY-s.position[1];
      const step = .008+(p.stance === 'air' ? 1.8 : 2.35)*Math.min(dt,this.cadence);
      root[1] += clamp(clamp(root[1],previous-step,previous+step)-root[1],-.16,.24);
    }
    // Track the source height. Clearance and leg corrections must not
    // accumulate into the next sample under a low ceiling.
    this.localY = root[1]; this.shownY = s.position[1]+root[1];
    // Give the lens a quieter version of the support change, without
    // passing the vertical movement of every stride to the camera.
    const ground = s.position[1]+.03;
    if (p.stance!=='stand' || this.falling || !world) this.floor = NaN;
    else if (!Number.isFinite(this.floor)) this.floor = ground;
    else this.floor = ease(this.floor,ground,18,dt);
    this.space.step(dt, rig, pose, s, world, c, sn);
    this.impact = -1;
    if (reeling(p.motion?.thrown) && this.hurt <= 0) this.hit(12);
    if (!this.falling && this.hurt > 0) {
      const clip = db.clips[this.hard && this.hurt > 0 ? 'Hit_Head' : 'Hit_Chest'];
      const age = .28-Math.max(0,this.hurt);
      this.impact = Math.min(clip.last,clip.first+age*30);
      db.sample(this.impact,next,this.scratch);
      const weight = .7*smooth(0,.055,age)*smooth(-.06,.11,this.hurt);
      for (let i=4;i<24;i+=4) qblend(pose.local,i,pose.local,i,next.local,i,weight);
      qaxis(next.q,0,-Math.cos(this.hitFrom),0,Math.sin(this.hitFrom),weight*(this.hard ? .13 : .072));
      qmul(pose.local,4,next.q,0,pose.local,4);
    }
    if (!this.masked) this.arms.update(dt, rig, pose, s, this.yaw, a.shotAge, this.line, a.mountPosition, a.mountQuaternion, gun, world);
    this.upperWeight = ease(this.upperWeight,this.masked ? 1 : 0,26,dt);
    if (this.upperWeight > .001) {
      for (let i=4;i<80;i+=4) qblend(pose.local,i,pose.local,i,this.upper.local,i,this.upperWeight*(i<24 ? .32 : 1));
      if (this.masked) pose.local.set(this.upper.local.subarray(28*4),28*4);
    }
    // During a handover the outgoing hips already include the reach of
    // the shoes. Put the last measured reach on the destination as well,
    // then let the next sample use the new measurement exactly once.
    const joining = this.handoff > 0 && !this.falling;
    if (joining) root[1] -= this.lower;
    if ((this.handoff > 0 || this.falling) && !this.fresh) this.transfer(pose, oldYaw-a.yaw, dt);
    const reach = Math.max(1, Math.hypot(root[0], root[2])/.15);
    root[0] /= reach; root[2] /= reach;
    if (this.stepping.active) root[1] -= .046;
    this.shownX = x+c*root[0]+sn*root[2];
    this.shownZ = z+c*root[2]-sn*root[0];
    rig.solve(pose, 0, 28);
    const inAir = p.stance === 'air';
    if (!this.falling && (!inAir || world)) {
      const landing = action === 'Jump_Land';
      const l = this.left.update(dt, rig, pose, s.position, c, sn, world, !!(contacts & 1) && (!landing || pose.p[70] < .048), inAir, this.stride, this.space.lift);
      const r = this.right.update(dt, rig, pose, s.position, c, sn, world, !!(contacts & 2) && (!landing || pose.p[82] < .048), inAir, this.stride, this.space.lift);
      this.lower = ease(this.lower, Math.min(.13, Math.max(l,r)), 32, dt);
      const target = s.position[1]+root[1]-(joining ? 0 : this.lower);
      if (!Number.isFinite(this.elevation) || inAir || this.handoff > 0 || p.stroll || Math.abs(target-this.elevation) > .6) {
        this.rise = 0; this.elevation = target;
      } else {
        const rate = 22, diff = this.elevation-target;
        const fall = Math.exp(-rate*dt), term = (this.rise+diff*rate)*dt;
        this.elevation = target+(diff+term)*fall;
        this.rise = (this.rise-rate*term)*fall;
      }
      if (landing && !inAir) this.elevation = Math.min(this.elevation,s.position[1]+.012);
      const before = root[1];
      root[1] = this.elevation-s.position[1];
      if (!this.masked) a.mountPosition[1] += root[1]-before;
      rig.joint(pose, 0); rig.joint(pose, 20); rig.joint(pose, 24);
      const support = Math.min(this.left.clearance, this.right.clearance);

      const settle = inAir ? 0 : Math.max(0,support-.005);
      this.left.solve(rig,pose,settle); this.right.solve(rig,pose,settle);
      if (!inAir && !this.stepping.active) {
        this.left.support(rig,pose,world,s.position);
        this.right.support(rig,pose,world,s.position);
        const near = this.left.clearance < this.right.clearance ? this.left : this.right;
        if (near.clearance > .002) near.drop(rig,pose,near.clearance);
      }
    } else {
      this.lower = 0; this.left.reset(); this.right.reset();
    }
    g.down[0] = this.left.locked; g.down[1] = this.right.locked;
    if (this.stepping.active) {
      this.stepping.solve(rig,pose,this.yaw,g.down);
      this.left.anchor(pose,s.position); this.right.anchor(pose,s.position);
    }
  }
}
