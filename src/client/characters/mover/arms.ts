import type { FireLine } from '../../combat/fire-line.ts';
import { offHand, type Reach } from '../../combat/handling.ts';
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Vec3, WeaponId } from '../../../shared/types.ts';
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

/** Metres from the grip to the butt plate, the same for all with a stock (tests/characters/butt.test.ts asks the models), and how far before the joint of the shoulder it stands. */
export const STOCK = .31, POCKET = .085, /** The top of a stock over the grip, and the underside of a jaw under the joint of the head. */ COMB = .075, JAW = .075, /** So much more where the gun hangs: its lower corner comes first. Metres its butt reaches down under the grip (tests/characters/butt.test.ts asks the models): the bent stocks of the hunting guns go twice as low as the straight ones, and stood 5 cm in his upper arm. */ CORNER = .045; export const BENT: Partial<Record<WeaponId, number>> = { pumpShotgun: .1, doubleBarrel: .093, huntingRifle: .09, leverAction: .09, autoShotgun: .071 };
/** The other hand holds a long gun so many metres nearer to the grip than at the far end of the fore-end, and no nearer to it than this: further out no arm reaches it while the butt is at the shoulder.
 *  One place for each gun: a hand that came and went along the barrel with every step looked worse than either. */
const NEARER = .16, NEAREST = .2, /** A belt-fed gun is carried with that hand under its box, so far back and so far down. */ BOX = { back: .27, down: .065 };
/** From the place in grips.json to where that hand holds the gun: up and back, metres. */
export function foreHand(id: WeaponId): readonly [up: number, back: number] {
  const h = HOLDS[id]; if (h.kind !== 'long' && h.kind !== 'heavy' || !h.support) return [0,0];
  return h.load === 'belt' ? [-BOX.down,BOX.back] : [0,Math.max(0,Math.min(NEARER,-h.support[2]-NEAREST))];
}
/** Low ready: how far the muzzle hangs and points to the other side, and how far the chest turns away behind it, radians. */
const LOWERED = { pitch: -.5, /** Crouched it lies over his knee. */ low: -.2, yaw: .3, blade: .3 }, /** And across his chest at a sprint. */ ACROSS = { pitch: -.4, yaw: 1.05, roll: .14 };

/** Radians a second his gun may go to the side of his body. */
const TURNS = 17, /** And upwards out of the low carry: any faster and the hand under the barrel is up to 16 cm behind it. */ RAISES = 7, /** For a shot from the hip he hurries. */ HURRIES = 8;

const reach = new Vector3(), collar = new Vector3(), base = new Vector3(), pull = new Quaternion();
/** How far the ribs of somebody who aims may hang forward, radians, and how softly that ends. */
const STOOPS = .16, EASES = .07;
export class Arms {
  private loading: Reach = { at:[0,0,0], reach:0 };
  alert = 0;
  private aim = 0;
  private sprint = 0;
  private span = new Vector3();
  private shove = new Float32Array(3);
  private yaw = 0;
  /** Radians from his body to where he wants to go while he comes round to it. */ way = 0; /** How far the head is turned for it, or to the view. */ private turns = 0; private looks = 0;
  private pitch = 0;
  private clear = new Clear(); private readonly near: Vec3[] = []; private readonly foe: Vec3 = [0,0,0];
  /** Metres the gun is held higher over a table. */
  private props = 0; private tips = 0;
  private low = 0;
  /** CORNER of what he holds. */ private corner = CORNER;
  /** How far a hand that holds nothing is closed, 0 to 1. */ private fist = 0;
  /** He lets go of the gun and takes it up again, 0 to 1. Neither it nor his arms get there in one picture. */
  private hold = NaN;
  private kept = new Float32Array(3); private keptQ = new Float32Array(4);
  /** His arms as the clip has them in this picture, and as they last held the gun: between the two they go while he takes it up or lets go of it. Which of them held it. */
  private bare = new Float32Array(20*4); private held = new Float32Array(20*4); private readonly holds = { L: false, R: false }; private readonly fingers = { L: new Float32Array(60), R: new Float32Array(60) };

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

  /** No stock goes through his chest: as far as the butt is behind the front of his shoulders, the gun goes forward along itself. One that passes beside his arm or stands upright before him is left alone. */
  private before(at: Flat, gun: Flat, joints: Flat, main: number, off: number) {
    rotate(v,0,gun,0,0,0,STOCK);
    const x = joints[main]-joints[off], z = joints[main+2]-joints[off+2], wide = Math.hypot(x,z) || 1, sx = x/wide, sz = z/wide, turn = main === 42 ? 1 : -1;
    // Backwards, square to the line between his shoulders.
    const bx = -sz*turn, bz = sx*turn, dx = at[0]+v[0]-joints[main], dy = at[1]+v[1]-joints[main+1], dz = at[2]+v[2]-joints[main+2];
    const deep = dx*bx+dz*bz+POCKET+this.corner*Math.min(1,Math.abs(v[1])/STOCK*1.7), back = (v[0]*bx+v[2]*bz)/STOCK, out = dx*sx+dz*sz;
    if (deep > 0 && back > .05) {
      const by = deep/Math.max(.45,back)*(1-smooth(.05,.12,out))*(1-smooth(.12,.2,dy))*smooth(.05,.35,back);
      for (let i = 0; i < 3; i++) at[i] -= v[i]/STOCK*by;
    }
    // And under his jaw: crouched he bends his head down to the sights, into the stock.
    const comb = at[1]+v[1]*.6+COMB, over = comb-(joints[16]-JAW), beside = Math.hypot(at[0]+v[0]*.6-joints[15],at[2]+v[2]*.6-joints[17]);
    if (over > 0) at[1] -= over*(1-smooth(.1,.2,beside))*(1-smooth(.15,.3,over));
  }

  /** The fore-end is further away than his other arm is long: the stock stays at his shoulder and the muzzle comes up and across to that hand. Drawn back as a whole instead, as far as
   * the hand needed, a shotgun stood 6 cm deep in his chest whenever he set off to the side. */
  private nears(at: Flat, gun: Flat, t: Flat | readonly number[], fore: readonly number[], joints: Flat, off: number, far: number, k: number) {
    rotate(v,0,gun,0,0,0,STOCK); base.fromArray(at).add(collar.fromArray(v));
    rotate(v,0,gun,0,t[0],t[1]+fore[0],t[2]+fore[1]); reach.fromArray(at).add(collar.fromArray(v)).sub(base);
    collar.fromArray(joints,off).sub(base);
    const L = reach.length(), D = collar.length(), most = Math.acos(clamp((L*L+D*D-far*far)/(2*L*D),-1,1)), by = Math.min(.45,reach.angleTo(collar)-most)*k;
    if (!(by > .0005)) return;
    collar.crossVectors(reach,collar).normalize();
    pull.setFromAxisAngle(collar,by).toArray(q); qmul(gun,0,q,0,gun,0);
    // About the butt: that stays where it is.
    rotate(v,0,gun,0,0,0,STOCK); at[0] = base.x-v[0]; at[1] = base.y-v[1]; at[2] = base.z-v[2];
  }

  /** 0 to 1, see Animator.droops. */ hangs = 0;
  update(dt: number, rig: Rig, pose: Pose, s: Shown, yaw: number, shotAge: number, line: FireLine,
    at: Flat, gun: Flat, motion: GunMotion | null, world: World | null) {
    const { state: p } = s, { local, p: joints } = pose, side = s.shoulder;
    const held = rig.grips[p.weapon], hold = HOLDS[p.weapon];
    // The last half second of getting up is for taking the gun again.
    const fore = foreHand(p.weapon); this.corner = BENT[p.weapon] ?? CORNER;
    const armed = (p.floored ?? 0) < 13 && !p.unarmed && !!held && !s.lowered;
    const before = this.hold;
    this.hold = Number.isNaN(before) ? +armed : clamp(before+(armed ? dt/.34 : -dt/.3));
    const hold01 = smooth(0,1,this.hold), taking = armed && this.hold < 1;
    // Until 1 January 2027 only who got up was led over. Everybody else's hand was at the grip in the first picture, up to 32 cm away.
    const between = this.hold > 0 && this.hold < 1;
    if (between) this.bare.set(local.subarray(0,20*4));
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
    // A long gun hangs lower: from there it comes further up to be ready.
    const alert = hold.kind === 'long' || hold.kind === 'heavy' ? .46 : .42;
    const target = !armed || p.reloading || line.sprint ? 0 :
      gunner ? (ready ? 1 : high ? alert : 0) : +(p.aiming || firing);
    // Lower to the alert carry over half a second. A sprint keeps its
    // own carry and has a longer return to the shoulder.
    const lower = target === alert ? 1-alert : 1;
    // Uphill, cover the longer arc before the next slow draw; but no faster than both arms can follow.
    const up = this.pitch-LOWERED.pitch, raise = Math.max(leaving ? .135 : mix(.065,.058,clamp((line.target?.[1] ?? 0)/.28)), up/(firing ? HURRIES : RAISES));
    const aim = this.aim = gunner ? this.aim+clamp(target-this.aim,-lower*dt/.5,dt/raise) :
      ease(this.aim,target,20,dt);
    const d = line.target;
    const by = wrap((d ? Math.atan2(-d[0],-d[2]) : s.yaw)-yaw);
    // No faster than his upper arms may turn, or the hand under the barrel is left behind.
    this.yaw += clamp(ease(this.yaw, clamp(by,-.56,.56), d ? 60 : 16, dt)-this.yaw,-TURNS*dt,TURNS*dt);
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
      // The search may lead his legs with a step out of a run, whose trunk hangs 25 degrees forward, or with one that hangs 8. Behind the sights he
      // holds it the same whichever it is.
      rotate(v,0,g,12,0,1,0);
      const most = mix(STOOPS,STOOPS+.42,this.low), over = Math.max(0,Math.atan2(-v[2],v[1])-most);
      const steadies = aim*(over-EASES*Math.tanh(over/EASES));
      for (let i = 1; i <= 5; i++) {
        const a = i <= 3 ? (look+blade)/3 : -blade/2;
        // The head came along with the trunk and keeps where it looks.
        qeuler(q, 0, a, pitch*.2+(i <= 3 ? steadies/3 : -steadies/2), 0);
        qmul(local, i*4, q, 0, local, i*4);
      }
    }
    // Low ready he stands behind his gun: the shoulder it leans on goes back, the other comes forward, or the hand under the barrel does not reach it.
    this.low = ease(this.low,p.stance === 'crouch' ? 1 : 0,9,dt);
    // Loose at rest and at a walk, a fist at a run, and never from one to the other in a picture.
    this.fist = ease(this.fist,.95*smooth(1.4,2.4,Math.hypot(p.velocity[0],p.velocity[2])),7,dt);
    const long = hold.kind === 'long' || hold.kind === 'heavy', stocked = armed && long;
    // It goes with the gun, also when he lets go of it.
    const behind = long ? (1-aim)*(1-this.sprint)*hold01 : 0;
    if (behind > .001) {
      qeuler(q,0,-side*LOWERED.blade*behind/3,0,0);
      for (let i = 1; i <= 3; i++) qmul(local,i*4,q,0,local,i*4);
      qeuler(q,0,side*LOWERED.blade*behind/2,0,0);
      for (let i = 4; i <= 5; i++) qmul(local,i*4,q,0,local,i*4);
    }
    // Once the gun is lowered, allow the eyes and head to follow the view
    // without winding the spine around a stationary pair of feet.
    const free = 1-aim;
    if (free > .001 && !p.floored) {
      // Before he turns on his feet he looks where he is going: a key to the side changes no view, and his hips used to come round before his head.
      const goes = Math.abs(this.way) > .3, to = goes ? clamp(this.way*.9,-.8,.8) : this.yaw*.9;
      // Twice eased: a head gathers way like any other weight. Once eased it set off at full speed, seven g in one picture of a slow machine.
      this.looks = ease(this.looks,to,goes ? 34 : 11,dt); this.turns = ease(this.turns,this.looks,34,dt);
      qeuler(q, 0, free*this.turns*.5, free*this.pitch*.21, 0);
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
      qeuler(q,0,side*(stocked ? mix(LOWERED.yaw,ACROSS.yaw,run) : mix(.16,carry.yaw ?? 0,run))*(1-aim),
        (stocked ? mix(mix(LOWERED.pitch,LOWERED.low,this.low),ACROSS.pitch,run) : mix(-.44,carry.pitch ?? 0,run))*(1-aim),side*mix(.08,stocked ? ACROSS.roll : carry.roll ?? 0,run)*(1-aim));
      qmul(gun, 0, yawQ, 0, q, 0);
      for (let i = 0; i < 3; i++) v[i] = mix(carry.at[i], hold.aim.at[i], aim);
      if (gunner) {
        const short = hold.kind === 'short';
        v[1] = mix(mix(-.09,carry.at[1]+(short?0:.025),run),hold.aim.at[1],aim);
        v[2] = mix(mix(short?-.36:-.17,carry.at[2]+(short?0:.064),run),hold.aim.at[2]+(short?.04:.05),aim);
      }
      rotate(at, 0, yawQ, 0, side*v[0], v[1], v[2]);
      for (let i = 0; i < 3; i++) at[i] += (joints[21+i]+joints[42+i])/2;
      const main = side === 1 ? 42 : 21, off = side === 1 ? 21 : 42;
      if (stocked && aim < 1) {
        // Its butt against his shoulder, the rest hangs before him.
        rotate(v,0,gun,0,0,0,-STOCK);
        const c = Math.cos(look), n = Math.sin(look), k = 1-aim, far = POCKET+this.corner*Math.min(1,Math.abs(v[1])/STOCK*1.7);
        at[0] = mix(at[0],joints[main]+v[0]-side*.03*c-far*n,k);
        // The middle of a bent butt is lower under the grip: he holds that gun higher, or the corner stands in his upper arm.
        at[1] = mix(at[1],joints[main+1]+v[1]-.02+(this.corner-CORNER),k);
        at[2] = mix(at[2],joints[main+2]+v[2]+side*.03*n-far*c,k);
      }
      // He has just got up, or something comes down: the gun hangs, its muzzle aside, and comes back when his hands are free of it.
      const hangs = this.hangs*(1-aim)*(1-s.zoom);
      if (hangs > .001) { at[1] -= hangs*.168; qaxis(q,0,0,1,0,-.23*side*hangs); qmul(gun,0,q,0,gun,0); }
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      const [x,y,z] = s.position, bore = SOCKETS[p.weapon].muzzle;
      origin[0] = x+c*at[0]+sn*at[2]; origin[1] = y+at[1]+bore[1]; origin[2] = z+c*at[2]-sn*at[0];
      rotate(v, 0, gun, 0, 0, 0, -1);
      muzzle[0] = c*v[0]+sn*v[2]; muzzle[1] = v[1]; muzzle[2] = c*v[2]-sn*v[0];
      // An enemy at arm's length is in the way of a gun that is not up yet, like a friend. Aiming and firing it points at him.
      this.near.length = 0;
      if (s.beside) for (const one of s.beside) this.near.push(one);
      if (s.threat && !ready) { const f = this.foe; f[0] = s.threat[0]; f[1] = s.threat[1]-1.6; /* told by his head */ f[2] = s.threat[2]; this.near.push(f); }
      this.clear.step(dt, world, s.position, origin, muzzle, -bore[2], v[1]<-.35, aim>.5, !!world, s.cars, this.near);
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
      if (stocked) this.before(at,gun,joints,main,off);
      if (stocked && aim < 1 && held.support && !hand) this.nears(at,gun,held.support[side===1 ? 'L' : 'R'].p,fore,joints,off,rig.length[side===1 ? 'upperL' : 'upperR']+rig.length[side===1 ? 'foreL' : 'foreR']+.01,1-aim);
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
        rotate(v,0,gripQ,0,t[0],t[1]+fore[0],t[2]+fore[1]+(hold.cycle==='pump' ? motion?.stroke?.[2] ?? 0 : 0));
        reach.fromArray(origin).add(base.fromArray(v)).sub(collar.fromArray(joints,S==='L'?21:42));
        const far = rig.length['upper'+S]+rig.length['fore'+S]+.015;
        const extra=reach.length()-far;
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
        // To the magazine and back it goes from where it holds.
        const kept = sign !== side ? 1-(hand?.reach ?? 0) : 0;
        if (kept > 0 && (fore[0] || fore[1])) { rotate(q,0,gripQ,0,0,fore[0]*kept,fore[1]*kept); for (let i=0;i<3;i++) v[i] += q[i]; }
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
      const first = S === 'L' ? 6 : 13;
      if (armed) { this.holds[S] = !!grasp; if (grasp) this.held.set(local.subarray(first*4,(first+4)*4),first*4); }
      // The gun comes off his back or goes there, and his hand goes with it. Getting up, the palm still carries his weight when that begins.
      if (between && this.holds[S])
        for (let i=first*4;i<(first+4)*4;i+=4) qblend(local,i,this.bare,i,this.held,i,hold01);
      for (let j = 0; j < 15; j++) {
        const i = FINGERS[S][j]*4;
        if (grasp) {
          for (let k = 0; k < 4; k++) local[i+k] = grasp.fingers[j*4+k];
          if (j < 3 && held.trigger && sign === side)
            qblend(local, i, local, i, held.trigger[S], j*4, firing ? 1 : aim*.8);
          this.fingers[S].set(local.subarray(i,i+4),j*4);
        }
        if (!grasp || between) {
          q.fill(0); q[3] = 1;
          rest(rig, S, j, q, 1, this.fist, 0, 0);
          if (between && this.holds[S]) qblend(local,i,q,0,this.fingers[S],j*4,hold01);
          else local.set(q, i);
        }
      }
    }
  }
}
