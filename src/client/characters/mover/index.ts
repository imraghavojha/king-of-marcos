import type { Went } from './treads.ts';
import { FireLine } from '../../combat/fire-line.ts';
import { Turn } from './turn.ts';
import { Clearance } from './clearance.ts';
import { Limits } from './limits.ts';
import { PACE, reeling, wished } from '../../../shared/gait.ts';
import type { World } from '../../../sim/world.ts';
import type { Animator, GunMotion, Shown } from '../players/animator.ts';
import { clamp, ease, qaxis, qblend, qinvmul, qmul, rotate, smooth, wrap } from '../players/maths.ts';
import { B } from '../players/data.ts';
import { Pose, type Rig } from '../players/skeleton.ts';
import { Arms } from './arms.ts';
import { Contact } from './contact.ts';
import { Kick } from './kick.ts';
import { Sprint } from './sprint.ts';
import { Database, Query } from './database.ts';
import { Inertial } from './inertial.ts';
import { Stairs } from './stairs.ts';

/** Seconds in which a blow that he survives goes through him. Shorter, and a film at thirty pictures a second did not show it. */
const HIT = .42;
/** Where on the recorded fall to the knees he waits while he helps himself, seconds. */ const KNEELS = .36;

/** Metres per second his hips get downwards as he comes to stand out of a sprint: 3 cm at most. */
const SETTLES = .95;
export class Mover {
  private db: Database;
  private rig: Rig;
  private query = new Query();
  private space = new Clearance();
  readonly line = new FireLine();
  private arms = new Arms();
  private next = new Pose();
  private sample = new Pose();
  private swing = new Pose(); private swings = 0; private swung = 11984; private lands = false; private close = new Float32Array(4);
  private blend = new Inertial();
  readonly limits = new Limits();
  /** Previous pose in the new support frame, consumed once on crossing. */
  tilt: Float32Array | null = null;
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
  private stairs = new Stairs(); private soles = new Float32Array(4); private heels = new Float32Array(4); private settle = 0; private rested = 0; private toes = new Float32Array(7).fill(NaN); private toeV = new Float32Array(6); private lastY = 0; private strides = 0; private aslant = false;
  private planar = new Float32Array(4);
  private trunk = new Float32Array(24);
  private tracked = false;
  private last = new Float64Array(5);
  private elevation = NaN; private rise = 0;
  private yaw = 0; private turn = 0;
  private lower = 0; private timer = 0; private lastWish = 0;
  private air = 0; private land = 0;
  private jogging = false; private hits = [0,0,0,0,0,0,0]; private climb = 0; private heads = NaN;
  private way = 0; private backing = false;
  private fell = 0; private settles = false; private dip = 0; private sink = 0; private give = 9; private rounding = false; private whirls = false; private slows = 0; private pace = 0; private faced = 0; private landed = 0; private struck = 0; private drop = 0; private fromY = 0; private raised = 0; private unfold = 0;
  private wasReeling = false; /** How fast he gives ground under a blow, metres a second, x and z in the world. */ private readonly gives = new Float32Array(2); /** How far he still goes for it, and for which step that was. */ private readonly left_ = new Float32Array(2); private given = 0;
  private hurt = 0; private hitFrom = 0; private hard = false;
  private fresh = true;
  private cadence = 1/60;
  private debt = 0;
  private driftTime = 0;
  private driftFrom = new Float32Array(3);
  private readonly counts = typeof window === 'undefined' ? { rootRecoveries: 0 } :
    ((window as Window & { __kom?: { rootRecoveries?: number } }).__kom ??= { rootRecoveries: 0 });
  private falling = 0; private prone = false; private fallYaw = 0; /** Ticks he still lies, running with the picture and not from tick to tick. */ private lies = 0;
  private handoff = 0;
  /** He stands with his feet apart for a shock that is coming, and for how long he has been about it, seconds. */ private braced = 0; private braces = 1;
  get transferring() { return this.handoff > 0; }
  private kneel = 0;
  recovering = false;
  /** How far his hand is at his side, 0 to 1. */ private nurses = 0; private readonly side = new Float32Array(3);
  private stride = 1;
  /** What a friend at his shoulder takes from his speed or adds to it, metres a second, x and z in the world, and for how long already. */ private readonly kept = new Float32Array(2); private short = 0;
  private pivot = 0;
  active = false;
  locomotionFrame = 0; private seam = false; /** Seconds since he last touched a wall, counted down from a quarter. */ private walled = 0;
  readonly kick = new Kick();
  private readonly sprint = new Sprint();
  private impact = -1;
  get frame() { return this.impact < 0 ? this.locomotionFrame : this.impact; }
  private upper = new Pose();
  private upperWeight = 0; private upperPart = 0; private backPart = 0;
  /** How much of it his back takes: most of a blow, a third of what only his hands do. */
  private backs = .32;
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
    this.impact = -1; this.masked = false; this.upperWeight = this.upperPart = this.backPart = 0; this.kick.reset(); this.sprint.reset();
    this.wasReeling = false;
    this.hurt = this.land = this.air = this.falling = this.short = 0; this.kept.fill(0);
    this.jogging = false; this.fell = this.dip = this.sink = this.landed = this.raised = this.unfold = 0;
  }

  /** Something in him was no number: he begins again from the pose that is shown. */
  anew() { const on = this.active; this.reset(); this.active = on; this.toes.fill(NaN); this.toeV.fill(0); }

  /** Metres before his hips to the next thing a shoe would go into: from the shin to the hip, for a table is not a wall. */
  private before(world: World | null, s: Shown) {
    let free = 9; if (!world?.ray) return free;
    const n = Math.sin(this.yaw), c = Math.cos(this.yaw), [x,y,z] = s.position;
    for (const h of [.5,.85]) if (world.ray(x,y+h,z,-n,0,-c,1.2) >= 0) free = Math.min(free,world.distance);
    return free;
  }

  /** The leg that is further forward: the other one has half a metre to go before it is beside him, and the blow is there already. Standing, the right one. */
  kicks(pose: Pose) { this.kick.begin(pose.p[80] - pose.p[68] > 0.05 ? 20 : 24); }

  hit(amount: number, from = 0) {
    this.arms.alert = 3;
    this.hitFrom = from;
    this.hurt = HIT;
    this.hard = amount >= 25;
  }

  /**
   * His legs run the way he really makes. Shoulder to shoulder with a friend his speed says 3 m/s ahead and the bodies let him have 2.3, or
   * round the friend. The jog was played for the 3: every step was a quarter too long, and each shoe was dragged back or set down twice.
   */
  private getsOn(dt: number, s: Shown) {
    const p = s.state, vx = p.velocity[0]+this.gives[0], vz = p.velocity[2]+this.gives[1], v = Math.hypot(vx,vz);
    const x = (s.position[0]-this.last[0])/dt-vx, z = (s.position[2]-this.last[2])/dt-vz, off = Math.hypot(x,z);
    const on = !this.fresh && !p.floored && (p.stance === 'stand' || p.stance === 'crouch') && v > .5;
    // A picture or two behind is the line, or a start. Only what lasts counts, and nothing that no body does to another.
    this.short = on && off > .07*v && off < v*1.2 ? this.short+dt : 0;
    const now = this.short > .1;
    this.kept[0] = on ? ease(this.kept[0],now ? x : 0,12,dt) : 0; this.kept[1] = on ? ease(this.kept[1],now ? z : 0,12,dt) : 0;
  }

  private goesWith(x: number, y: number, z: number, at: Went) {
    this.x += x; this.z += z; this.shownX += x; this.shownZ += z; this.shownY += y;
    this.floor += y; this.elevation += y; this.fromY += y; this.lastY += y;
    this.last[0] += x; this.last[1] += y; this.last[2] += z;
    for (let i=0;i<6;i+=3) { const d = at(this.toes[i],this.toes[i+1],this.toes[i+2]); for (let k=0;k<3;k++) this.toes[i+k] += d[k]; }
    this.left.goesWith(at); this.right.goesWith(at); this.stairs.goesWith(y,at);
  }

  // Sole handoff to the scene / vehicle animator. It supplies a complete
  // destination pose on its frames. Only the transition offsets survive.
  update(dt: number, s: Shown, world: World | null, gun: GunMotion | null, a: Animator, legacy: () => void,
    reserved: boolean, gesture: boolean) {
    const p = s.state;
    // The impact tick already carries floored, one tick before the stance
    // becomes dive. Never hand that single standing frame to a second solver.
    const fall = p.floored && !a.thrown && !p.play && p.deck === undefined && p.health > 0;
    // Crawl is face down. The legacy get-up starts on his back. Pass
    // through the recorded kneeling fall instead of twisting through the floor.
    const rescue = !a.scripted && p.stunt?.kind === 'grip' && p.stunt.with === undefined ? p.stunt : null;
    const down = p.stance === 'downed';
    // Helping himself he gathers himself as far as the knee while the key is
    // held, and goes on from there when the game has him up. Lying there as
    // before for two seconds he looked as if nothing came of the key.
    const tries = down && p.use === 'help' && !p.on && !p.aiming ? p.done ?? 0 : 0;
    const kneeling = !reserved && !p.stunt && !s.seat && !s.recovering && !p.swimming && !fall &&
      p.draggedBy === undefined && (down ? !this.fresh && (this.kneel < .84 || tries > 0) :
        this.kneel > 0 && (p.stance === 'stand' || p.stance === 'crouch'));
    this.recovering = kneeling;
    if (!kneeling) this.kneel = down ? .84 : 0;
    // Support belongs to locomotion even while the hands are occupied.
    // A body on a seat, rope, vehicle deck or in a stunt has its own supports.
    // Who helps a friend up does it on one knee, and that is his whole body. With the legs of his stance under it he stood upright and waved his hands over him.
    const helps = s.helping && !gesture && !fall && p.carrying === undefined && p.dragging === undefined && Math.hypot(p.velocity[0],p.velocity[2]) < .6;
    const use = !kneeling && !helps && !reserved && !s.seat && !s.recovering && !p.stunt && !p.swimming &&
      (!p.floored || !!fall) && p.vehicle === null && p.draggedBy === undefined &&
      (!!fall || p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'air');
    this.falling = use && fall ? this.falling + dt : 0;
    const oldYaw = a.yaw, changed = this.active !== use;
    const bridge = kneeling && (down && !tries ? !this.kneel : this.kneel >= .84);
    const tilt = this.tilt;
    this.tilt = null;
    if ((changed || bridge || tilt) && !this.fresh) this.handoff = .2;
    // Out of the air into the catch of a fall: the ground does not wait for a fade. Over a fifth of a second, at the speed of somebody who kneels down, he was
    // half way down when the catch was over, on his toes and with his palm half a metre over the floor.
    const lands = !use && a.drop.catching; if (lands && changed && !this.fresh) this.handoff = .1;
    const crossing = !this.fresh && (kneeling || this.handoff > 0 || p.stance === 'mantle' || p.stance === 'slide');
    if (crossing || this.falling) this.outgoing.copy(a.pose);
    if (changed && use && !this.fresh) this.outgoing.q.set(a.pose.q);
    if (tilt && !this.fresh) {
      const { root, local, q } = this.outgoing;
      // root is an offset from the rest pelvis. Turn about the floor.
      const { rest } = this.rig;
      rotate(root,0,tilt,0,root[0]+rest[0],root[1]+rest[1],root[2]+rest[2]);
      for (let i=0;i<3;i++) root[i] -= rest[i];
      qmul(local,0,tilt,0,local,0);
      // The velocity limiter reads global joint rotations on return to land.
      if (changed && use) for (let i=0;i<q.length;i+=4) qmul(q,i,tilt,0,q,i);
    }
    this.active = use;
    this.masked = use && !fall && (gesture || s.helping || !!p.carrying || !!p.holding && p.holding !== 'tray' || !!p.arming ||
      p.dragging !== undefined || p.hooked !== undefined || !!p.netTicks);
    if (this.masked) {
      // A turn reads the previous toe positions before sampling a new
      // stride. The upper-body source has its own feet in this buffer.
      this.outgoing.p.set(a.pose.p);
      legacy();
      // In the picture in which a throw ends the other animator is back in
      // its own stance at once. He comes out of the throw instead.
      if (!gesture || a.acts || !this.upperWeight) { this.upper.copy(a.pose); this.backs = a.strikes ? .8 : .32; }
      a.pose.p.set(this.outgoing.p);
    }
    // A single stalled draw should not spend all its time on the next
    // picture. Pay back animation time gradually, keeping actual support
    // and the displacement bound tied to the current simulation sample.
    this.cadence = ease(this.cadence, clamp(dt, .008, .07), 3, dt);
    const h = clamp(dt+this.debt, 0, Math.min(.075, this.cadence*1.45));
    this.debt = Math.min(.06, this.debt+dt-h);
    let limitDt = h;
    // On a deck too steep to be his frame the floor takes his shoes along.
    const went = use && !this.fresh && !a.deck.on ? a.borneBy(dt,s,world) : null;
    if (went) { const d = went(...p.position); this.goesWith(d[0],d[1],d[2],went); };
    // Struck, he gives ground: in the picture alone, with steps of his own.
    if (use && !this.masked) a.feels(dt,s,world);
    this.gives[0] = dt > 0 ? a.yielded.dx/dt : 0; this.gives[1] = dt > 0 ? a.yielded.dz/dt : 0;
    if (dt > 0) this.getsOn(dt,s);
    if (use) {
      const [x,,z] = s.position;
      if (this.fresh || changed || Math.hypot(x-this.x,z-this.z) > 1.3 || Math.abs(s.position[1]-this.shownY)>1.3) {
        this.tracked = false; this.elevation = NaN; this.stepping.reset(); this.floor = NaN; this.shownY = s.position[1]; this.localY = 0;
        this.x = this.shownX = x; this.z = this.shownZ = z; this.yaw = this.fresh ? s.yaw : a.yaw;
        this.turn = this.locomotionFrame = this.timer = this.lower = this.lastWish = 0;
        this.left.reset(); this.right.reset(); this.stairs.reset(); this.blend.reset(); this.limits.reset();
        // A masked action may already have written the other animator's
        // legs into a.pose. Measure speed from the last pose on screen.
        if (changed && !this.fresh) this.limits.follow(this.outgoing,oldYaw);
      }
      // Keep the same sampling and support integration on a slow display.
      const steps = !this.fresh && !crossing && !this.falling &&
        Math.hypot(x-this.last[0],s.position[1]-this.last[1],z-this.last[2]) < 1.3 ?
        Math.max(1,Math.ceil(dt*60-.00001)) : 1;
      if (steps > 1) limitDt = dt/steps;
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
          if (i < steps) {
            this.limits.solve(this.rig,a.pose,a.yaw,dt/steps,!!p.aiming);
            if (!this.stepping.active && !this.stairs.on) {
              if (this.kick.leg !== 20) this.left.plant(a.pose,s.position);
              if (this.kick.leg !== 24) this.right.plant(a.pose,s.position);
            }
          }
        }
        s.position[0]=x; s.position[1]=y; s.position[2]=z; s.yaw=yaw; s.pitch=pitch;
        this.debt=0;
      }
      this.last.set(s.position); this.last[3]=s.yaw; this.last[4]=s.pitch;
    } else {
      this.impact = -1; this.upperWeight = this.upperPart = this.backPart = 0; this.kick.reset(); this.sprint.reset(); this.land = this.air = this.hurt = 0;
      this.jogging = false; this.fell = this.dip = this.sink = this.landed = this.raised = this.unfold = 0;
      this.wasReeling = false;
      if (kneeling) {
        // Before a wall he goes down along it. The recording went through it with his head.
        if (down) a.yaw = wrap(a.yaw+a.makesRoom(dt,s,world,wrap(a.yaw-a.room.off)));
        const quick = this.kneel < .26 || this.kneel > .43 && this.kneel < .65;
        // With the key held from the first moment he still goes down, as far as the knee.
        const sinks = down && (!tries || this.kneel < KNEELS);
        const goes = this.kneel + h*(sinks ? 1 : -.9)*(quick ? 1.1 : .55);
        // Not at once and then still: he gets there shortly before the key has done its work.
        this.kneel = tries && sinks ? Math.min(goes,KNEELS) : tries ? Math.max(goes,Math.min(this.kneel,.84-(.84-KNEELS)*Math.min(1,tries*1.2))) : clamp(goes,0,.84);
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
    // On to a ladder and off it each boot is taken up and set there. Blended, it was drawn along the floor.
    const steps = !use && a.rungs_ && crossing && this.handoff > 0;
    if (steps) { this.rig.solve(a.pose,0,28); this.ankles.set(a.pose.p.subarray(66,69),0); this.ankles.set(a.pose.p.subarray(78,81),3); }
    if (!use && crossing && !a.vaults.on) this.transfer(a.pose, oldYaw-a.yaw, h, lands ? 3 : a.rungs_ && this.handoff <= 0 ? 2 : 1); // Over the last rung his hips stand still and the game carries him up at two metres a second: held back, he was lifted off it.
    if (steps) {
      const { p } = a.pose; this.rig.solve(a.pose,0,28);
      for (let i=0;i<2;i++) { const b = 66+12*i, off = Math.hypot(this.ankles[3*i]-p[b],this.ankles[3*i+2]-p[b+2]); if (off > .03) this.raise(a.pose,20+4*i,p[b+1]+Math.min(.09,off*.5)); }
    }
    if (kneeling && this.kneel === .84) this.handoff = .2+h;
    this.nurses = ease(this.nurses, kneeling && (tries || !down && this.nurses > .01 && this.kneel > .2) ? 1 : 0, tries ? 6 : 9, dt);
    if (this.nurses > .01 && !use) this.nurse(a.pose, this.nurses); else if (use) this.nurses = 0;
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
        this.raise(pose,j,y+lift);
      }
    }
    if (use && !fall) this.checkRoot(a, dt);
    else this.driftTime = 0;
    // Keep the same joint envelope throughout an on-foot vault. Ending it
    // halfway up a wall would expose the old wrist rotation in one frame.
    if (!a.scripted && !a.deck.on)
      this.limits.solve(this.rig, a.pose, a.yaw, limitDt, !!p.aiming, s.seat && s.seat.pose !== 'stand' || p.stunt?.kind === 'hang' ? 61 : 0, a.rolls);
    else this.rig.solve(a.pose);
    if (use && !this.masked && !crossing && this.upperWeight <= .001 && gun)
      this.arms.seat(a.pose,a.mountQuaternion);
    if (use) this.stairs.plant(a.pose,s.position,a.yaw);
    if (use && !this.stepping.active && !this.stairs.on) {
      if (this.kick.leg !== 20) this.left.plant(a.pose,s.position);
      if (this.kick.leg !== 24) this.right.plant(a.pose,s.position);
    }
    this.handoff = Math.max(0, this.handoff-h); this.came.set(s.position);
    this.fresh = false;
  }

  // The knee of a fall is bent and turned as it was recorded. The solver has a
  // hinge of its own: only what the lift changes in it is taken over, or the
  // first millimetre would turn the whole leg in one picture.
  /** His left hand goes to his side, where it hurts. */
  private nurse(pose: Pose, w: number) {
    this.rig.solve(pose,0,28);
    const { p, q } = pose, h = B.handL*3, at = this.side;
    rotate(at,0,q,B.spine2*4,-.13,-.06,-.15);
    for (let k=0;k<3;k++) at[k] = p[h+k]+(p[B.spine2*3+k]+at[k]-p[h+k])*w;
    // The elbow comes round with the hand and not before it.
    const u = B.upperarmL*3, v = 1-w;
    this.rig.reach(pose,B.upperarmL,B.forearmL,B.handL,'arm','L',at[0],at[1],at[2],
      (p[u+3]-p[u])*v-.17*w,(p[u+4]-p[u+1])*v-.12*w,(p[u+5]-p[u+2])*v+.17*w);
    this.rig.solve(pose,B.upperarmL,B.clavR);
  }

  private raise(pose: Pose, j: number, y: number) {
    const { p, q } = pose, i = j*3, S = j===20 ? 'L' : 'R', old = this.next.q, ref = this.sample.q;
    const x = p[i+6], z = p[i+8], bx = p[i+3]-p[i], by = p[i+4]-p[i+1], bz = p[i+5]-p[i+2];
    old.set(q.subarray(4*j,4*j+12),0);
    this.rig.reach(pose,j,j+1,j+2,'leg',S,x,p[i+7],z,bx,by,bz);
    ref.set(q.subarray(4*j,4*j+8),0);
    this.rig.reach(pose,j,j+1,j+2,'leg',S,x,y,z,bx,by,bz);
    for (let k=0;k<2;k++) {
      // new * ref^-1 * old, in the space of the body
      qinvmul(ref,16,ref,4*k,old,4*k); qmul(old,4*k,q,4*(j+k),ref,16);
    }
    for (let k=0;k<3;k++) { this.rig.place(pose,j+k,old,4*k); this.rig.joint(pose,j+k); }
    this.rig.joint(pose,j+3);
  }

  // The group already follows the interpolated simulation position.
  // root is the complete local displacement from that position, in metres.
  private checkRoot(a: Animator, dt: number) {
    // His hips go half a metre down when he kneels and ducks. That is no drift: only beside his place, over it, or under the floor he is lost.
    const r = a.pose.root, distance = Math.max(Math.hypot(r[0], r[2]), r[1], -r[1]-.35);
    if (distance <= .5 && (this.driftTime < .2 || this.driftTime >= .3)) { this.driftTime = 0; return; }
    const before = this.driftTime;
    this.driftTime += dt;
    if (this.driftTime < .2) return;
    if (before < .2) {
      this.counts.rootRecoveries = (this.counts.rootRecoveries ?? 0) + 1;
      this.driftFrom.set(r); this.handoff = 0;
      this.blend.reset(); this.left.reset(); this.right.reset(); this.stairs.reset(); this.stepping.reset();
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
  private transfer(pose: Pose, turn: number, dt: number, pace = 1) {
    const { root, local } = this.outgoing, q = pose.local, p = pose.root;
    const c = Math.cos(turn), sn = Math.sin(turn), x = root[0], z = root[2];
    root[0] = c*x+sn*z; root[2] = c*z-sn*x;
    const r = this.next.q;
    qaxis(r,0,0,1,0,turn); qmul(local,0,r,0,local,0);
    const d = Math.hypot(root[0]-p[0],root[1]-p[1],root[2]-p[2]);
    const dot = Math.abs(local[0]*q[0]+local[1]*q[1]+local[2]*q[2]+local[3]*q[3]);
    const angle = Math.acos(Math.min(1,dot)), limit = pace*Math.min(.129,dt*3.85);
    const step = angle > limit ? Math.sin(limit)/(Math.sin(limit)+Math.sin(angle-limit)) : 1;
    const left = this.handoff;
    const fraction = left <= dt ? 1 : 1-smooth(0,.2,left-dt)/smooth(0,.2,left);
    const t = Math.min(fraction,step,pace*Math.min(.049,1.47*dt)/Math.max(.0001,d));
    this.rises = this.active && !this.falling && t < 1 && (this.rises || p[1]-root[1] > .25);
    if (t >= 1) return;
    if (left <= dt) this.handoff = 2*dt;
    if (this.rises) {
      this.rig.solve(this.outgoing,0,28); this.rig.solve(pose,0,28);
      for (let i=0;i<2;i++) { this.ankles.set(pose.p.subarray(66+12*i,69+12*i),3*i); this.soleTurns.set(pose.q.subarray(88+16*i,92+16*i),4*i); }
    }
    for (let i=0;i<3;i++) p[i] = root[i]+(p[i]-root[i])*t;
    for (let i=0;i<q.length;i+=4) qblend(q,i,local,i,q,i,t);
    if (this.rises && !this.stairs.on) this.gathers(pose,dt);
  }

  /** Where his shoes were drawn as he came off his back, for the steps that follow: the other gait led them until now. */
  private rose() {
    const { p } = this.outgoing, [x,y,z] = this.came, c = Math.cos(this.yaw), sn = Math.sin(this.yaw), { stairs } = this;
    for (let i=0;i<2;i++) {
      const b = 69+12*i, at = stairs.shoes[i].at, foot = i ? this.right : this.left;
      at[0] = x+c*p[b]+sn*p[b+2]; at[1] = y+p[b+1]; at[2] = z+c*p[b+2]-sn*p[b];
      foot.locked = Math.min(p[b+1]-.012,p[b-2]-.075) < .05;
    }
    Stairs.drawn(this.rig,this.outgoing,stairs.flat,this.soles);
    return Number.isFinite(x);
  }

  private readonly came = new Float32Array([NaN,0,0]); private rises = false; private risen = false; private readonly ankles = new Float32Array(6); private readonly soleTurns = new Float32Array(8);
  /** Up from the ground, out of a roll: his shoes go under him and his hips come up over them. Joint by joint, from tucked to standing, his legs would be straight half way, out in the air before him. */
  private gathers(pose: Pose, dt: number) {
    const { p, q } = this.outgoing, k = 1-Math.exp(-12*dt);
    this.rig.solve(pose,0,28);
    for (let i=0;i<2;i++) {
      const j = 20+4*i, a = 3*(j+2), to = this.ankles, x = to[3*i]-p[a], y = to[3*i+1]-p[a+1], z = to[3*i+2]-p[a+2];
      const by = Math.min(k,7*dt/Math.max(.001,Math.hypot(x,y,z)));
      this.rig.reach(pose,j,j+1,j+2,'leg',i ? 'R' : 'L',p[a]+x*by,Math.max(.075,p[a+1]+y*by),p[a+2]+z*by,0,.35,-1);
      qblend(this.soleTurns,4*i,q,4*(j+2),this.soleTurns,4*i,by);
      this.rig.place(pose,j+2,this.soleTurns,4*i); this.rig.joint(pose,j+2); this.rig.joint(pose,j+3);
    }
  }

  /** The way he looks, or the nearest to it in which there is room for him to go down on his hands: beside a wall he turns off it, and does not go through it. */
  private clear(world: World | null, [x,y,z]: readonly number[]) {
    if (world?.blocked) for (const off of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,Math.PI]) {
      const yaw = this.yaw+off;
      if (![.5,.9,1.3].some(d => world.blocked!(x-Math.sin(yaw)*d,y+.1,z-Math.cos(yaw)*d,.2,.6))) return yaw;
    }
    return this.yaw;
  }

  private action(dt: number, s: Shown, speed: number, world: World | null) {
    const p = s.state;
    this.hurt -= dt;
    if (this.falling) return this.falling < .38 || this.lies > 24 ? 'Death01' : 'LayToIdle';
    if (p.stance === 'air') {
      this.air += dt;
      // A single uncovered stair edge is a step, not a jump take.
      if (!p.motion?.leap && p.velocity[1] <= 0 && this.air < .16) return '';
      if (p.velocity[1] < -1) {
        const [x,y,z] = s.position;
        const floor = world?.groundHeight(x,z,y+.05) ?? 0;
        if (y-floor < .11*(-p.velocity[1]+.7)) return 'Jump_Land';
      }
      // The recorded leap lasts as long as he flies: the leading knee opens
      // towards the ground instead of hanging in one pose.
      const start = this.db.clips.Jump_Start, f = this.locomotionFrame;
      return (this.air < .15 && p.velocity[1] > 0) || (f > start.first && f < start.last-1) ? 'Jump_Start' : 'Jump_Loop';
    }
    if (this.air >= .16) this.land = speed > 1 ? .13 : .29;
    this.air = 0;
    if ((this.land -= dt) > 0) return 'Jump_Land';
    if (p.stance === 'crouch') return speed > .18 ? 'Crouch_Fwd_Loop' : 'Crouch_Idle_Loop';
    return '';
  }

  private animate(dt: number, s: Shown, world: World | null, gun: GunMotion | null, a: Animator, oldYaw: number) {
    const { db, rig, wish, sample, next } = this;
    const p = s.state, [x,,z] = s.position, vx = p.velocity[0]+this.gives[0]+this.kept[0], vz = p.velocity[2]+this.gives[1]+this.kept[1];
    const pushed = !!reeling(p.motion?.thrown);
    const speed = Math.hypot(vx,vz), aiming = p.aiming || a.firing;
    wished(p.motion?.wish, wish);
    const wants = Math.hypot(wish.x,wish.z), yields = wants < .12 && Math.hypot(this.gives[0],this.gives[1]) > .05;
    // A push takes him the way it goes: over his knees onto his hands when it
    // comes from behind, onto his back when it comes from before him, and from
    // the side he turns with it to the nearer of the two.
    this.lies -= 30*dt;
    if (Math.abs(this.lies-(p.floored ?? 0)) > 1.2) this.lies = p.floored ?? 0;
    if (this.falling && this.falling <= dt*1.01+.0001) {
      const along = -(vx*Math.sin(this.yaw)+vz*Math.cos(this.yaw));
      // Straight down, off a roof or a ladder: knees, then hands, then a step. He sat down backwards into nothing.
      const drop = speed <= .6;
      this.prone = drop || along > .12*speed;
      this.fallYaw = drop ? this.clear(world,s.position) : Math.atan2(this.prone ? -vx : vx,this.prone ? -vz : vz);
    }
    const stationary = !this.falling && p.stance === 'stand' && speed < .14 && wants < .12;
    // First he comes to a stand on both shoes. Only then he may come round to where he looks.
    this.rested = stationary && !this.stairs.on ? this.rested+dt : 0;
    if (stationary && this.handoff <= 0 && (this.stepping.active || this.rested > (aiming ? 0 : .22))) this.stepping.advance(dt,this.yaw,s.yaw,a.pose);
    else this.stepping.reset();
    // From what comes down before him he goes one step back with his eyes on it. Running he turns.
    const backs = a.reaction.fears && speed < 1.7 && vx*Math.sin(this.yaw)+vz*Math.cos(this.yaw) > .5*speed;
    const desired = this.falling ? this.fallYaw : (pushed || yields || backs) && !aiming ? this.yaw : stationary ? (this.stepping.active ? s.yaw : this.yaw) : aiming ? s.yaw : speed > .32 ? Math.atan2(-vx,-vz) :
      wants > .05 && speed > .04 ? Math.atan2(-wish.x,-wish.z) : this.yaw;
    let by = wrap(desired-this.yaw);
    const prev = this.jogging ? db.clips.Jog_Loop : db.take[Math.floor(this.locomotionFrame)];
    const sprint = speed > (prev.name === 'Sprint_Loop' ? 3.88 : 4.2) && !aiming && Math.abs(by) < 1;
    let action = this.action(dt, s, speed, world);
    // ACCAD recorded complete changes of pace. Start in either direction
    // of the transition only as long as the corresponding intent survives.
    if (!action && !aiming && !pushed) {
      const going = wants > .25 && !(p.motion?.pressing && speed < .025);
      // A jog is under way with the first step. The rest of that recording is a sprinter's, bent over and low.
      const plays = this.locomotionFrame < prev.last-.01 && !(prev.name === 'Launch' && wants < 4.4 && this.locomotionFrame > prev.first+13);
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
    if (!action && sprint && !pushed) action = 'Sprint_Loop';
    // W alone is what he does most of the time. The search would change the
    // recording several times a second for it and never finish a stride.
    if (!action && !aiming && !pushed && wants > 1.8 && speed > (this.jogging ? 1.55 : 1.85) && Math.abs(by) < (this.jogging ? 1 : .7) &&
      vx*wish.x+vz*wish.z > .6*speed*wants) action = 'Jog_Loop';
    // The same at a walk. The search went from bend to bend of the recording there, about once a second and in any
    // part of the stride, and the shoe that stood already was lifted and set down once more.
    if (!action && !aiming && !pushed && wants > .9 && wants <= 1.8 && speed > (prev.name === 'Walk_Loop' ? .9 : 1.1) && speed < 2.3 &&
      Math.abs(by) < (prev.name === 'Walk_Loop' ? 1 : .7) && vx*wish.x+vz*wish.z > .6*speed*wants) action = 'Walk_Loop';
    this.jogging = action === 'Jog_Loop';
    const straight = this.jogging || action === 'Sprint_Loop' || action === 'Walk_Loop';
    let changed = false;
    let rate = 1;
    // Where he goes, seen from where he faces: the straight cycles step there.
    const cycles = straight || action === 'Crouch_Fwd_Loop';
    let way = cycles && speed > .3 ? wrap(Math.atan2(-vx,-vz)-this.yaw) : 0;
    this.backing = action === 'Crouch_Fwd_Loop' && Math.abs(way) > (this.backing ? 1.75 : 1.95);
    if (this.backing) way = wrap(way-Math.PI);
    if (!cycles) this.way = 0;
    else this.way += wrap(clamp(way,straight ? -.7 : -1.95,straight ? .7 : 1.95)-this.way)*(1-Math.exp(-14*dt));
    if (action) {
      const t = db.clips[action];
      if (t !== prev) {
        this.locomotionFrame = this.stairs.on && straight ? db.at(t,this.stairs.steps === 0,this.stairs.phase) :
          action.endsWith('Loop') && !action.startsWith('Jump') ?
          (speed < 1 || prev.name.endsWith('_Loop') ? db.phase(this.locomotionFrame, t) : db.enter(t, a.pose, this.left.locked, this.right.locked)) :
          // Out of a run at the step for which his shoes stand right.
          action === 'Brake' && speed < 4 ? db.enter(t, a.pose, this.left.locked, this.right.locked, t.first+26) :
          t.first + (action === 'Jump_Start' ? 4 : action === 'Death01' ? 14 : 0);
        changed = true;
      }
      rate = action === 'Pivot' || action === 'Halt' ? 2.4 :
          action === 'Brake' ? 2.1 : action === 'Launch' ? 1.9 : action === 'Start' ? 1.5 :
          action === 'Jog_Loop' ? clamp(.62+.12*speed,.7,1.1) : action === 'Walk_Loop' ? clamp(.5+.3*speed,.75,1.15) : action === 'Sprint_Loop' ? speed*(t.last-t.first)/(3.06*30) :
          this.falling ? (action === 'Death01' ? 2 : clamp((t.last-this.locomotionFrame)/Math.max(1,this.lies), .6, 2.25)) :
          action === 'Crouch_Fwd_Loop' ? clamp(speed/.97,.6,1.65) :
          action === 'Jump_Start' ? (this.air < .15 ? 1.35 : 1.8) : action === 'Jump_Land' ? (p.stance === 'air' ? 0 : .78) : 1;
      if (!changed) {
        this.locomotionFrame += 30*dt*(this.backing ? -rate : rate);
        changed = this.seam && this.jogging;
        if (this.locomotionFrame < t.first) this.locomotionFrame += t.last-t.first;
        if (this.locomotionFrame >= t.last) {
          if (action.endsWith('Loop')) { this.locomotionFrame -= t.last-t.first; changed ||= this.jogging; }
          else this.locomotionFrame = t.last;
        }
      }
      this.timer = 0;
      if (this.stairs.touched) this.strides++; if (t !== prev) this.strides = this.jogging && prev.name === 'Launch' ? -1 : 0;
    } else {
      this.strides = 9;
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
    const planted = !this.lastWish && this.left.locked && this.right.locked;
    this.lastWish = wants;
    if (this.jogging) this.stride = ease(this.stride,clamp(speed/(2.1*rate),1,1.6),14,dt);
    else if (action === 'Walk_Loop') this.stride = ease(this.stride,clamp(speed/(1.7*rate),.7,1.3),14,dt);
    else if (action || speed < .14) this.stride = 1;
    const contacts = db.sample(this.locomotionFrame, sample, this.speed);
    this.seam = false;
    if (changed) db.sample(Math.min(db.take[Math.floor(this.locomotionFrame)].last,this.locomotionFrame+1), next, this.scratch);
    if (this.falling && this.prone) for (const to of changed ? [sample,next] : [sample]) {
      const t = to === next ? 1/30 : 0, knees = rig.motion.clips.deathKnees;
      // Down as recorded. The recording ends in a blow on the floor, so he does
      // not go back through that: he pushes himself up onto his knees and rises.
      const up = clamp(1-(this.lies-30*t-2)/23), flat = 1-smooth(0,.62,up);
      const lying = .27+.59*clamp((this.falling+t)/.44)**1.5, u = Math.min(lying,.64-.34*smooth(.5,1,up));
      rig.sample(to,knees,u,1,0);
      to.root[2] *= 1-smooth(.6,.84,u);
      if (lying > .64 && flat > 0) {
        const { swing } = this;
        rig.sample(swing,knees,lying,1,0); swing.root[2] *= 1-smooth(.6,.84,lying);
        for (let i=0;i<3;i++) to.root[i] += (swing.root[i]-to.root[i])*flat;
        for (let i=0;i<112;i+=4) qblend(to.local,i,to.local,i,swing.local,i,flat);
      }
    }
    // The straight run was recorded with the hands held still before the
    // belly, the leaps from a stand with the arms spread. The arms of the
    // sprint swing for both, at the same moment of the stride.
    const run = db.clips.Sprint_Loop, long = run.last-run.first;
    const leaps = action.startsWith('Jump_') && (speed > 1.5 || this.swings > 0);
    if (action === 'Sprint_Loop') this.swung = this.locomotionFrame;
    else if (this.jogging) this.swung = db.phase(this.locomotionFrame,run);
    else if (leaps && p.stance === 'air') {
      // The stride goes on in the air, as fast as he comes down: the shoe
      // in front reaches the ground when he does.
      const vy = p.velocity[1], over = Math.max(0,s.position[1]-(world?.groundHeight(s.position[0],s.position[2],s.position[1]+.05) ?? 0));
      const time = (vy+Math.sqrt(vy*vy+19.62*Math.min(over,4)))/9.81, ahead = (left: boolean) => (db.at(run,left,.96)-this.swung+2*long)%long;
      if (changed && action === 'Jump_Start') this.lands = ahead(true) > 2 && (ahead(true) < ahead(false) || ahead(false) <= 2);
      const way = ahead(this.lands);
      if (way < long*.8) this.swung += Math.min(way,way/Math.max(dt,time)*dt);
    } else this.swung += 30*dt*.45;
    if (this.swung >= run.last) this.swung -= long;
    this.swings = leaps || this.jogging || action === 'Sprint_Loop' ? ease(this.swings,leaps ? .92 : clamp(.24*speed,0,.8),11,dt) :
      this.swings < .01 ? 0 : ease(this.swings,0,11,dt);
    if (this.swings && action !== 'Sprint_Loop') for (const to of changed ? [sample,next] : [sample]) {
      const at = this.swung+(to === next ? 1 : 0);
      db.sample(at >= run.last ? at-long : at,this.swing,this.scratch);
      for (const j of [6,7,8,9,13,14,15,16]) qblend(to.local,j*4,to.local,j*4,this.swing.local,j*4,this.swings);
      // So do his legs. The leaps from a stand land in a wide squat.
      if (leaps) for (let j=20;j<28;j++) {
        // The hips lean otherwise in the leap. The thighs keep their own way.
        if (j % 4) this.close.set(this.swing.local.subarray(j*4,j*4+4));
        else { qmul(this.close,0,this.swing.local,0,this.swing.local,j*4); qinvmul(this.close,0,to.local,0,this.close,0); }
        qblend(to.local,j*4,to.local,j*4,this.close,0,.92*smooth(1,2.5,speed));
      }
    }
    if (action.startsWith('Jump_')) for (const to of changed ? [sample,next] : [sample]) for (const j of [20,24]) {
      qaxis(this.close,0,0,0,1,(j === 20 ? .15 : -.15)*(1-smooth(1,2.5,speed)));
      qmul(to.local,j*4,this.close,0,to.local,j*4);
    }
    // The recorded jump ends in a half-metre squat that begins only once he
    // stands. His knees take the speed he really comes down with, from the
    // moment the shoes touch, and give back what they took.
    // The knees unfold with the blend into the next take, not in one picture.
    if (this.raised) {
      const y = 2*Math.LN2/.036, e = Math.exp(-y*dt), step = (this.unfold+y*this.raised)*dt;
      this.raised = (this.raised+step)*e; this.unfold = (this.unfold-y*step)*e;
      if (this.raised < .001) this.raised = this.unfold = 0;
    }
    if (action === 'Jump_Land') {
      this.unfold = 0;
      if (p.stance !== 'air') this.raised = -sample.root[1];
      sample.root[1] = next.root[1] = 0;
    }
    if (p.stance === 'air') this.fell = Math.max(0,-p.velocity[1]);
    else if (this.fell > 0) {
      if (this.fell > 1.6 && !this.falling) {
        this.give = speed > 1 ? 8.5 : 7;
        this.sink -= Math.min(8.5,this.fell)*(p.stance === 'crouch' ? .3 : 1);
        this.landed = .2; this.struck = this.fell;
      }
      this.fell = 0;
    }
    // The picture is still a few centimetres above the floor on which the
    // simulation has already put him. One fall, not both at once.
    const sinks = this.fromY-s.position[1];
    // Once he has stood there for a moment, or goes down faster than he
    // came, it is the next kerb or stair. His knees take that one.
    if (this.landed > 0 && (this.landed < .165 && sinks < .002 || sinks > this.struck*1.25*dt+.01)) this.landed = 0;
    this.drop = this.landed > 0 && p.stance !== 'air' ? clamp(sinks,0,.35) : 0;
    this.dip += this.drop; this.landed -= dt;
    this.fromY = s.position[1];
    // Out of a sprint he comes to stand within a quarter of a second, and his knees still take the weight of it: he goes on down a little and comes up from there.
const heavy = this.sprint.heavy && p.stance === 'stand';
    if (heavy && speed > 1.2) this.settles = true; else if (this.settles) { this.settles = false; if (heavy) { this.sink -= SETTLES; this.give = 13; } }
    if (this.dip || this.sink) {
      const e = Math.exp(-this.give*dt), step = (this.sink+this.give*this.dip)*dt;
      this.dip = Math.min(.05,(this.dip+step)*e); this.sink = (this.sink-this.give*step)*e;
      if (Math.abs(this.dip) < .0005 && Math.abs(this.sink) < .01) this.dip = this.sink = 0;
    }
    this.blend.apply(sample, dt, changed, next, this.falling && this.prone ? 30 : 30*rate);
    a.pose.copy(sample);
    const pose = a.pose;
    // Data-driven displacement, exponential adjustment and clamping. The
    // character can follow the capsule. There is no feedback path to physics.
    const limit = this.stepping.active ? 4 : aiming ? 7.3 : 8 - 3*clamp(speed/PACE.sprint);
    const targetTurn = clamp(by*10+this.speed[2]*.35,-limit,limit);
    this.turn = ease(this.turn, targetTurn, 13, dt);
    let turned = clamp(dt*this.turn,-.255,.255);
    // His shot has fallen and its flash waits for the barrel (fire-line.ts), 0.08 s at most. The waist alone gives half a radian. What is
    // beyond that the whole body turns in those few pictures: he used to fire up to 130 degrees beside the man who fell.
    const shot = this.line.target;
    if (shot && !this.falling) {
      const beyond = wrap(Math.atan2(-shot[0],-shot[2])-this.yaw-turned), most = Math.max(0,Math.abs(beyond)-.3);
      const swings = Math.sign(beyond)*most*(1-Math.exp(-dt*52));
      turned += swings;
      this.limits.carry(swings);
    }
    this.yaw = a.yaw = wrap(this.yaw + turned);
    const c = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    const rx = action || yields ? vx : rate*this.stride*(c*this.speed[0]+sn*this.speed[1]);
    const rz = action || yields ? vz : rate*this.stride*(c*this.speed[1]-sn*this.speed[0]);
    const dx = this.x + rx*dt - x, dz = this.z + rz*dt - z;
    const adjustment = Math.min(2**(-dt/.075), .145/Math.max(.001, Math.hypot(dx,dz)));
    this.x = x + dx*adjustment; this.z = z + dz*adjustment;
    const root = pose.root;
    root[0] += (c*dx-sn*dz)*adjustment; root[2] += (sn*dx+c*dz)*adjustment;
    // The launch recording starts between the feet. Put the weight over
    // the supporting shoe as the other leaves, easing back before it lands.
    // The same hip filter as for a stop carries it across to the next foot.
    if ((action === 'Launch' || action === 'Start') && this.stairs.on && Math.abs(by) < .4) {
      root[0] += (this.stairs.leg ? -1 : 1)*.064*(1-smooth(.26,.8,this.stairs.phase));
    }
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
    if (!this.falling && p.stance !== 'air' && !this.handoff) {
      const r = this.planar, rate = 19, e = Math.exp(-rate*dt);
      // A wall stops the capsule within one tick. The body has weight and
      // some room before its chest: it goes on a little and comes back.
      // Only then: a correction from the net moves him without a jolt.
      const h = this.hits, gx = dt > 0 ? (x-h[4])/dt : h[2], gz = dt > 0 ? (z-h[5])/dt : h[3];
      h[6] = Math.hypot(h[0]-vx,h[1]-vz) > 1.2 && speed < Math.hypot(h[0],h[1]) ? .09 : h[6]-dt;
      const less = Math.hypot(h[2]-gx,h[3]-gz);
      if (this.tracked && h[6] > 0 && less > .5 && less < 7) { r[2] += h[2]-gx; r[3] += h[3]-gz; }
      h[2] = gx; h[3] = gz;
      for (let i=0;i<2;i++) {
        const target = i ? c*root[2]-sn*root[0] : c*root[0]+sn*root[2];
        if (!this.tracked) { r[i]=target; r[i+2]=0; }
        const diff = r[i]-target, step = (r[i+2]+rate*diff)*dt;
        r[i] = target+(diff+step)*e; r[i+2] = (r[i+2]-rate*step)*e;
      }
      root[0] = c*r[0]-sn*r[1]; root[2] = sn*r[0]+c*r[1];
      const weight = p.stroll ? 1 : 1-Math.exp(-14*dt);
      if (this.tracked) for(let i=0;i<24;i+=4) qblend(pose.local,i,this.trunk,i,pose.local,i,weight);
      this.trunk.set(pose.local.subarray(0,24));
      this.tracked = true;
    } else this.tracked = false;
    this.hits[0] = vx; this.hits[1] = vz; this.hits[4] = x; this.hits[5] = z;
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
    if (!this.falling && !this.fresh) {
      const previous = p.stance === 'air' || this.drop > 0 ? this.localY : this.shownY-s.position[1];
      const step = .008+(p.stance === 'air' ? 1.8 : 2.35)*Math.min(dt,this.cadence);
      root[1] += clamp(clamp(root[1],previous-step,previous+step)-root[1],-.16,.24);
    }
    // Track the source height. Clearance and leg corrections must not
    // accumulate into the next sample under a low ceiling.
    this.localY = root[1]; this.shownY = s.position[1]+root[1];
    root[1] += this.dip-a.sinks;
    // Give the lens a quieter version of the support change, without
    // passing the vertical movement of every stride to the camera.
    const ground = s.position[1]+.03;
    if (p.stance!=='stand' || this.falling || !world) this.floor = NaN;
    else if (!Number.isFinite(this.floor)) this.floor = ground;
    else this.floor = ease(this.floor,ground,18,dt);
    this.space.step(dt, rig, pose, s, world, c, sn);
    this.impact = -1;
    if (pushed && !this.wasReeling && this.hurt <= 0) this.hit(12,wrap(Math.atan2(vx,vz)-this.yaw));
    this.wasReeling = pushed;
    if (!this.falling && this.hurt > 0) {
      const clip = db.clips[this.hard && this.hurt > 0 ? 'Hit_Head' : 'Hit_Chest'];
      const age = HIT-Math.max(0,this.hurt);
      this.impact = Math.min(clip.last,clip.first+age*30);
      db.sample(this.impact,next,this.scratch);
      const weight = .7*smooth(0,.055,age)*smooth(-.06,.11,this.hurt);
      for (let i=4;i<24;i+=4) qblend(pose.local,i,pose.local,i,next.local,i,weight);
      qaxis(next.q,0,-Math.cos(this.hitFrom),0,Math.sin(this.hitFrom),weight*(this.hard ? .27 : .15));
      qmul(pose.local,4,next.q,0,pose.local,4);
    }
    if (!this.falling) a.cowers(pose,s.zoom);
    // The back first: turned afterwards it took the hand off the gun.
    // Something stands where he wants to go and pushes him along itself.
    const along = this.jogging && vx*wish.x+vz*wish.z < .8*wants*wants &&
      world?.blocked?.(s.position[0]+wish.x/wants*.13,s.position[1]+.42,s.position[2]+wish.z/wants*.13,.31,.95) ? Math.sign(wish.z*vx-wish.x*vz) : 0;
    this.sprint.straightens(dt,rig,pose,this.jogging && !this.masked,along);
    // What bends his way while he runs, not what starts or stops him. A jolt from the net is none of his.
    const heads = speed > 1.8 ? Math.atan2(-vx,-vz) : NaN, bent = dt > 0 ? wrap(heads-this.heads)/dt : 0; this.heads = heads;
    const upright = p.stance !== 'stand' || this.falling || speed <= .5;
    // Nor does he lean into a wall that turns him aside: he jerks along it, and his back went to and fro with every jerk.
    this.walled = p.motion?.pressing ? .25 : Math.max(0,this.walled-dt);
    this.sprint.leans(dt,rig,pose,upright ? 0 : this.climb/speed,upright || !Number.isFinite(bent) || aiming || this.walled > 0 ? 0 : -clamp(bent*speed,-24,24)*Math.cos(wrap(heads-this.yaw)),
      upright || aiming || !(this.slows > 0) ? 0 : this.slows*Math.max(0,Math.cos(wrap(Math.atan2(-vx,-vz)-this.yaw))));
    this.sprint.step(dt,rig,pose,action === 'Sprint_Loop' && !this.masked && !this.stairs.on && !this.kick.on);
    this.arms.way = speed > .4 && !aiming && !this.falling && p.stance === 'stand' ? by : 0;
    a.recovers(dt,s,p.stance !== 'air'); this.arms.hangs = p.aiming || p.reloading ? 0 : a.droops;
    if (!this.masked) this.arms.update(dt, rig, pose, s, this.yaw, a.shotAge, this.line, a.mountPosition, a.mountQuaternion, gun, world);
    if (!this.masked) a.reaches(dt,s,world,pose);
    // It gathers and dies away like any movement of a body. An exponential began at full speed:
    // more than half of a throw in the first picture of a slow machine, his head 6 cm aside.
    // The arm of a blow is there at once, his trunk goes after it.
    this.upperPart = clamp(this.upperPart+(this.masked ? dt/(a.strikes ? .1 : .2) : -dt/.2));
    this.backPart = clamp(this.backPart+(this.masked ? dt : -dt)/.22);
    this.upperWeight = Math.max(smooth(0,1,this.upperPart),smooth(0,1,this.backPart)); const back = smooth(0,1,this.backPart)*this.backs, arm = smooth(0,1,this.upperPart);
    if (this.upperWeight > .001) {
      for (let i=4;i<80;i+=4) qblend(pose.local,i,pose.local,i,this.upper.local,i,i<24 ? back : arm);
      if (this.masked) pose.local.set(this.upper.local.subarray(28*4),28*4);
    }
    // During a handover the outgoing hips already include the reach of
    // the shoes. Put the last measured reach on the destination as well,
    // then let the next sample use the new measurement exactly once.
    const joining = this.handoff > 0 && !this.falling;
    if (joining) root[1] -= this.lower;
    if ((this.handoff > 0 || this.falling) && !this.fresh) this.transfer(pose, oldYaw-a.yaw, dt);
    // Out of a gap he was drawn beside his place. He comes back at a step's
    // pace: the usual bound would throw all of him there in one picture.
    const beside = joining && !this.fresh ? Math.hypot(this.outgoing.root[0],this.outgoing.root[2]) : 0;
    const reach = Math.max(1, Math.hypot(root[0], root[2])/Math.max(.15,beside));
    root[0] /= reach; root[2] /= reach;
    if (this.stepping.active) root[1] -= .046+this.stepping.short;
    this.shownX = x+c*root[0]+sn*root[2];
    this.shownZ = z+c*root[2]-sn*root[0];
    rig.solve(pose, 0, 28);
    const inAir = p.stance === 'air';
    if (!this.falling && (!inAir || world)) {
      const landing = action === 'Jump_Land', raised = this.raised && Math.max(0,this.raised+root[1]);
      const { stairs } = this;
      // Aiming he walks slantwise as no recording does.
      const lead = Math.abs(Math.sin(Math.atan2(-vx,-vz)-this.yaw)), rim = this.aslant ? .1 : 0;
      this.aslant = !this.falling && speed > (this.aslant ? .3 : .6) && speed < 2.4 && (p.stance === 'crouch' || p.aiming && lead > .4-rim && lead < .9+rim*.5);
      // From a full stop the two planted shoes choose the first support.
      // A player already moving when he comes into view has no such plant.
      // Finish that step even if his chest has already turned to follow it.
      const starting = (action === 'Launch' || action === 'Start') && (Math.abs(by) > .65 || stairs.on || planted);
      // While his body still comes round to the way he runs, no recording
      // fits: those for running sideways were made for somebody who goes on.
      this.rounding = !this.falling && !p.aiming && p.stance === 'stand' && speed > .6 && Math.abs(by) > (this.rounding ? .18 : .45);
      // His chest whips round over slow feet: no recording takes these steps.
      const whirl = dt > 0 ? Math.abs(wrap(this.yaw-this.faced))/dt : 0; this.faced = this.yaw;
      this.whirls = !this.falling && !p.aiming && p.stance === 'stand' && speed > .14 && whirl > (this.whirls ? 1 : 2.5);
      // Out of a run into a walk is as short as a stop, and has no recording either.
      this.slows = dt > 0 ? ease(this.slows,(this.pace-speed)/dt,20,dt) : this.slows; this.pace = speed;
      const checks = !this.falling && p.stance === 'stand' && speed > .6 && this.slows > (stairs.on ? 1.5 : 6);
      // The recording takes over from a shoe that is drawn standing, and only if the other one is about where it has it.
      const meets = stairs.on && stairs.apart(pose.p,s.position,this.yaw,true) < .24;
      // Out of a roll no recording knows where his shoes are: the one that is down stands, the other one comes under him in a step. He may be up before it has landed: it lands first.
      this.risen = this.rises || this.risen && stairs.on;
      const flight = !inAir && !this.stepping.active && (this.handoff <= 0 || this.risen) && !p.floored && (stairs.look(world,s.position,vx,vz,this.yaw) || this.rises ||
        // A stop and a turn round are never as long as their recording. The
        // steps are chosen for the way he really has, then handed back.
        (p.stance === 'stand' || p.stance === 'crouch') && (starting || yields || !!stairs.goal || action === 'Brake' || action === 'Halt' || action === 'Pivot' || this.aslant || this.rounding || this.whirls || checks ||
          stairs.on && !(speed < .25 ? stairs.settled : stairs.missed < .1 && (stairs.touched && this.strides > 6 && meets && stairs.apart(pose.p,s.position,this.yaw) < .16 || this.strides > 0 && stairs.touched && !!(contacts & (stairs.leg ? 1 : 2)) && stairs.apart(pose.p,s.position,this.yaw) < .12 ||
            // Walking straight on, the recording sets the same shoe down two or three pictures later. It is held that long.
            this.strides > 0 && (stairs.touched || stairs.phase > .8) && action === 'Walk_Loop' && stairs.apart(pose.p,s.position,this.yaw) < .16 ||
            // Running at an even pace he lands farther before his hips than a chosen step does. Where a shoe pushes off the two agree: there he gets his own stride back.
            this.strides > 0 && !contacts && (this.jogging || action === 'Sprint_Loop') && stairs.apart(pose.p,s.position,this.yaw) < .15 && stairs.phase < .8 && meets))));
      if (flight !== stairs.on) {
        const [a0,b0] = stairs.shoes;
        if (flight) {
          const ready = this.rises ? this.rose() : this.left.read(a0.at,this.lastY) && this.right.read(b0.at,this.lastY);
          if (ready) {
            stairs.begin(s.position,this.yaw,this.left.locked,this.right.locked,vx,vz,this.soles,this.toes[6] && !this.rises ? this.toeV : undefined);
          }
        } else {
          stairs.reset();
          Stairs.drawn(rig,pose,stairs.flat,this.heels);
          this.left.take(a0.at[0],a0.at[1],a0.at[2],s.position,a0.down,clamp(this.heels[0]-this.soles[0],-.9,.9),clamp(wrap(this.soles[1]-this.heels[1]),-.9,.9));
          this.right.take(b0.at[0],b0.at[1],b0.at[2],s.position,b0.down,clamp(this.heels[2]-this.soles[2],-.9,.9),clamp(wrap(this.soles[3]-this.heels[3]),-.9,.9));
        }
      }
      stairs.low = p.stance === 'crouch';
      stairs.near = this.risen;
      // Under a blow each shoe takes one step, to where he will stand.
      const { yielded } = a;
      stairs.goal = yielded.on && yielded.since < .7 && wants < .12 ? this.left_ : null;
      if (stairs.goal) { this.left_[0] = yielded.leftX; this.left_[1] = yielded.leftZ; if (this.given !== yielded.step_) stairs.opens = yielded.leads; }
      this.given = yielded.step_;
      if (stairs.on) {
        const halts = action === 'Brake' || action === 'Halt' || action === 'Pivot' && vx*wish.x+vz*wish.z < 0;
        // On the flat he walks at the time of the recording, or its long steps and these short ones never meet and he never gets his own stride back.
        const beat = action === 'Walk_Loop' && !stairs.treads ? .5/rate : action === 'Sprint_Loop' || wants > 4 ? .25 : .3;
        stairs.step(dt,world,s.position,pose.p,root,this.yaw,vx,vz,beat,speed > .5 ? this.climb/speed : 0,action === 'Brake' || action === 'Halt' || action === 'Pivot' && speed > 1 ? .16 : 0,
          halts ? Math.max(8,this.slows) : this.slows,halts ? 0 : wants,action === 'Pivot');
        // Arms and trunk keep the time of the steps.
        if (straight) {
          const t = db.clips[action], long = t.last-t.first;
          let off = db.at(t,stairs.steps === 0,stairs.phase)-this.locomotionFrame;
          off -= Math.round(off/long)*long;
          // The walk takes over at the landing and must be there by then: late, it lifted the shoe that had just come down.
          this.locomotionFrame += off*(1-Math.exp(-(action === 'Walk_Loop' ? 28 : 9)*dt));
          // The jog does not close: its hips tilt 8 degrees otherwise at its end. Over that seam the next picture has to blend, whoever led the frame there.
          const was = this.locomotionFrame;
          if (this.locomotionFrame < t.first) this.locomotionFrame += long; else if (this.locomotionFrame >= t.last) this.locomotionFrame -= long;
          this.seam = this.jogging && was !== this.locomotionFrame;
        }
      }
      const slow = !inAir && !this.jogging && speed < (action === 'Pivot' ? 9 : action === 'Sprint_Loop' ? 2.2 : 4) && this.handoff <= 0, low = Math.min(pose.p[70]-.012,pose.p[67]-.075) <= Math.min(pose.p[82]-.012,pose.p[79]-.075);
      // Only in full flight. A cut or brake still needs a support below
      // him straight away, just like a shorter stride.
      const driving = action === 'Sprint_Loop' && speed > 4.6 && wants > 4 && Math.abs(by) < .4;
      // Out of a roll his shoes are led from where they were drawn. Lengthened again in every picture they ran away before him.
      const long = this.rises ? 1 : this.stride, way = this.rises ? 0 : this.way;
      const rise = speed > .5 && !inAir ? clamp(this.climb/speed,-.45,.45)/speed : 0, riseX = rise*vx, riseZ = rise*vz;
      // Before a floor that jerks under him he sets his feet apart, one after the other, and together again when it is over.
      const wide = a.reaction.balance > (this.braced ? .12 : .3) && stationary && !this.stepping.active && !stairs.on ? 1 : 0;
      if (wide !== this.braced) { this.braced = wide; this.braces = 0; }
      if (this.braces < .5) {
        const was = this.braces; this.braces += dt;
        for (const [foot,sign,when] of [[this.right,1,0],[this.left,-1,.17]] as const)
          if (was <= when && this.braces > when && foot.apart !== sign*.11*wide) { foot.apart = sign*.11*wide; foot.steps = true; }
      }
      const l = stairs.on ? stairs.solve(rig,pose,s.position,this.yaw,dt,false,this.limits) : this.left.update(dt, rig, pose, s.position, c, sn, world, !!(contacts & 1) && (!landing || pose.p[70]-raised < .048), inAir, long, this.space.lift, raised, slow && !this.right.firm, low, way, driving, this.jogging, riseX, riseZ);
      const r = stairs.on ? 0 : this.right.update(dt, rig, pose, s.position, c, sn, world, !!(contacts & 2) && (!landing || pose.p[82]-raised < .048), inAir, long, this.space.lift, raised, slow && !this.left.firm, !low, way, driving, this.jogging, riseX, riseZ);
      this.lower = ease(this.lower, Math.min(.13, Math.max(l,r)), 32, dt);
      let target = s.position[1]+root[1]-this.dip-(joining ? 0 : this.lower);
      // At takeoff the displayed position can already be rising while
      // the stance still has a planted shoe. Carry the drawn height into
      // the push so the leg extension and the leap share one rise.
      if (inAir && p.velocity[1] > 0 && this.handoff <= 0 && target-this.elevation > 0 && target-this.elevation < .6) {
        const push = 3.3 + 2.1*smooth(0,.07,this.air);
        this.elevation = Math.max(target-.24, Math.min(target,this.elevation+push*dt));
        this.rise = 0;
      } else if (inAir && this.handoff <= 0 && this.elevation > target && this.elevation-target < .6) {
        // Off a kerb or a stair and straight into the air: his hips are still
        // up where the last tread was. The leap comes up to them, or in a
        // fall they come down a little faster than he does.
        const up = p.velocity[1];
        this.elevation = Math.max(target, Math.min(target+.4, this.elevation+(up > 0 ? 1.2 : up-1.5)*dt));
        this.rise = 0;
      } else if (!Number.isFinite(this.elevation) || inAir || this.handoff > 0 || (p.stroll && speed < .3) || Math.abs(target-this.elevation) > .6) {
        this.rise = 0; this.elevation = target;
      } else if (this.drop > 0) {
        this.rise = 0; this.elevation = target+(joining ? 0 : this.lower);
      } else {
        // On stairs the hips go with the flight, not a step behind it: too
        // high above the next tread going down, dragged after him going up.
        let climb = 0;
        if (world && speed > .5) {
          const ux = .45*vx/speed, uz = .45*vz/speed, y = s.position[1];
          const ahead = world.groundHeight(x+ux,z+uz,y+.5)-y, behind = world.groundHeight(x-ux,z-uz,y+.5)-y;
          if (Math.abs(ahead) < .5 && Math.abs(behind) < .5) climb = (ahead-behind)/.9*speed;
        }
        this.climb = ease(this.climb,climb,12,dt);
        const rate = 22;
        target += this.climb*(this.climb > 0 ? .5 : 2)/rate-clamp(-this.climb)*.06;
        const diff = this.elevation-target;
        const fall = Math.exp(-rate*dt), term = (this.rise+diff*rate)*dt;
        this.elevation = target+(diff+term)*fall;
        this.rise = (this.rise-rate*term)*fall;
      }
      const before = root[1];
      root[1] = this.elevation-s.position[1]+this.dip;
      if (!this.masked) a.mountPosition[1] += root[1]-before;
      // The hips as far round as they get, or they take the leg with them that stands.
      if (stairs.on) this.limits.reaches(pose.local,0,0,this.yaw,dt);
      rig.joint(pose, 0); rig.joint(pose, 20); rig.joint(pose, 24);
      if (stairs.on) stairs.solve(rig,pose,s.position,this.yaw,dt,true,this.limits);
      const support = stairs.on ? 0 : Math.min(this.left.clearance, this.right.clearance);

      // During the flight phase, pulling the nearer shoe all the way down
      // makes it skim the surface and rebound before the real footfall.
      // Into it by degrees: both legs shot down 13 cm in the first picture of every stride.
      // A jog has its flight too. Drawn down in it, the shoe that comes to land glided over the floor for three pictures.
      const flies = this.jogging && !this.left.firm && !this.right.firm;
      const settles = inAir || flies ? 0 : Math.max(0,support-.005)*(driving ? .7 : 1);
      const settle = this.settle = driving && settles ? ease(this.settle,settles,22,dt) : settles;
      // While he turns on the spot Turn leads both shoes, from the recorded stand.
      if (!stairs.on && !this.stepping.active) { this.left.solve(rig,pose,settle); this.right.solve(rig,pose,settle); }
      if (!inAir && !stairs.on && !this.stepping.active) {
        this.left.support(rig,pose,world,s.position);
        this.right.support(rig,pose,world,s.position);
        const near = this.left.clearance < this.right.clearance ? this.left : this.right;
        const drop = near.clearance - (near.canSettle ? 0 : .022);
        if (drop > .002 && (!driving && !flies || near.canSettle)) near.drop(rig,pose,drop);
      }
    } else {
      this.lower = 0; this.left.reset(); this.right.reset(); this.stairs.reset();
    }
    this.lastY = s.position[1];
    if (!this.stairs.known) { db.sample(0,next,this.scratch); this.stairs.learn(rig,next); }
    Stairs.drawn(rig,pose,this.stairs.flat,this.soles);
    for (let i=0;i<6;i+=3) {
      const j = i ? 81 : 69, C = Math.cos(this.yaw), S = Math.sin(this.yaw), { toes } = this;
      const X = x+C*pose.p[j]+S*pose.p[j+2], Y = s.position[1]+pose.p[j+1], Z = z+C*pose.p[j+2]-S*pose.p[j];
      if (dt > 0) { this.toeV[i] = (X-toes[i])/dt; this.toeV[i+1] = (Y-toes[i+1])/dt; this.toeV[i+2] = (Z-toes[i+2])/dt; }
      // Only from the second picture on, and not across a jump of the whole man.
      if (i) toes[6] = Math.hypot(this.toeV[0],this.toeV[2],this.toeV[3],this.toeV[5]) < 30 ? 1 : 0;
      toes[i] = X; toes[i+1] = Y; toes[i+2] = Z;
    }
    g.down[0] = this.left.locked; g.down[1] = this.right.locked;
    if (this.stairs.on) for (let i=0;i<2;i++) g.down[i] = this.stairs.shoes[i].down;
    if (this.stepping.active) {
      this.stepping.solve(rig,pose,this.yaw,g.down,world,s.position);
      this.left.anchor(pose,s.position); this.right.anchor(pose,s.position);
    }
    if (!this.falling && !this.stairs.on) this.sprint.folds(rig,pose,g.down);
    if (!this.falling && this.kick.on) { this.kick.step(dt,rig,pose,this.before(world,s)); if (this.kick.leg) g.down[this.kick.leg === 20 ? 0 : 1] = false; }
  }
}
