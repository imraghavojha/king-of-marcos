// The feet on a flight of stairs. No recording knows where the next tread
// lies, so each step is chosen: a tread for the shoe, a way over the edges in
// between, and the time his hips need to come midway between both shoes.
import type { World } from '../../../sim/world.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { clamp, ease, mix, qaxis, qmul, rotate, smooth, wrap, type Flat } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
import { tread, type Went } from './treads.ts';
import type { Limits } from './limits.ts';

const q = new Float32Array(4), v = new Float32Array(3), knee = new Float32Array(3);
/** Radians a second by which a knee turns about the line from hip to ankle: half of what the thigh can do, for it swings as well. */ const KNEES = 9.4;
/** From the ball of the foot to the tip of the shoe and to the back of the heel. */
const TIP = .085, HEEL = .185, SOLE = .012, /** Two shoes side by side, middle to middle. */ BESIDE = .215;
/** Seconds his hips are behind what the legs ask for (the two filters in index.ts). */
export const LEAD = .05;

class Shoe {
  /** The ball of the foot over the ground, and the yaw the shoe stands in. */
  readonly at = new Float32Array(3); yaw = 0; pitch = 0;
  readonly from = new Float32Array(3); readonly to = new Float32Array(3);
  down = true; turned = 0; tilted = 0;
}

/** Metres before his hips that the first shoe lands out of a roll. In full stride it is up to twice that. */
const NEAR = .05;
export class Stairs {
  on = false;
  /** Which shoe is on its way, and how far, from one touch to the next. */
  leg = 0; phase = 0;
  readonly shoes = [new Shoe(),new Shoe()];
  /** How much the hips have to come down for the legs to reach. */
  need = 0;
  private rise = 0; private spent = 0; private still = 0; private stepping = false;
  private dx = 0; private dz = -1; private clear = .06; private long = .3;
  /** He crouches: his shoes stand as recorded for that. */
  low = false;
  /** Under a blow he gives ground: metres he still goes, x and z in the world. Both shoes go to where he will stand, one step each. */
  goal: Flat | null = null; /** Which shoe opens then. */ opens: 0 | 1 | -1 = -1;
  /** Where the balls of both shoes are when he stands, beside and behind his middle. */
  private stands = Float32Array.of(-.11,-.12,.11,-.12);
  readonly flat = new Float32Array(16); private foot = new Float32Array(4); known = false;
  private chest = 0; private quiet = 0; private keep = false; private kept = 0; private gap = 0; private tight = 0; private slope = 0; private brakes = 0;
  /** How hard he slows down, or below zero gathers speed, until he goes
   * as fast as he wants. And how far he still goes if he wants to stand. */
  private slows = 0; private wants = 0; private rest = Infinity;
  /** A shoe came down in this picture. */
  touched = false; settled = false; private enter = false; private falls = 0; /** The tread under his middle while he stands. */ private level = NaN; private age = 0; treads = false; private slip = new Float32Array(3);

  /** How far this step goes. Of one taken over on its way, how far for what is left of it. */
  private far = 0; private vx = 0; private vz = 0;

  /** How fast the shoe came along that he was drawn swinging, and since when: it does not stop in the air. */
  private fling = new Float32Array(3); private flung = 9; private aloft = false;

  /** How far the shoe that carries him is drawn from where it stands: over a wall it comes down a few pictures late. */ missed = 0;
  reset() { this.on = false; this.need = this.missed = 0; }

  /** The floor took everything he stands on and steps to along. */
  goesWith(y: number, at: Went) {
    this.level += y;
    for (const f of this.shoes) for (const o of [f.at,f.from,f.to]) { const d = at(o[0],o[1],o[2]); for (let k = 0; k < 3; k++) o[k] += d[k]; }
  }

  /** The shoe whose step `phase` counts. In the picture in which it lands `leg` is the other one already: led by that
   *  one, arms and trunk were pulled back towards the opposite half of the stride at every landing. */
  get steps() { return this.touched ? this.leg^1 : this.leg; }
  /** Are there treads where he goes? One kerb or one step is none. */
  look(world: World | null, at: Vec3, vx: number, vz: number, yaw: number): boolean {
    this.treads = false;
    if (!world) return false;
    const speed = Math.hypot(vx,vz);
    if (speed > .25) { this.dx = vx/speed; this.dz = vz/speed; }
    else if (!this.on) { this.dx = -Math.sin(yaw); this.dz = -Math.cos(yaw); }
    let edges = 0, before = NaN, way = 0;
    for (let i = -9; i <= 17; i++) {
      const y = tread(world,at[0]+this.dx*i*.07,at[2]+this.dz*i*.07,at[1]+.42+Math.max(0,i)*.055);
      const step = y-before;
      if (Math.abs(step) > .09 && Math.abs(step) < .26 && (!way || Math.sign(step) === way)) { edges++; way = Math.sign(step); }
      else if (Math.abs(step) >= .26) break;
      before = y;
    }
    return this.treads = edges >= (this.on ? 1 : 2);
  }

  /** The shoes are where they were drawn last, whatever led them there. */
  begin(at: Vec3, yaw: number, left: boolean, right: boolean, vx = 0, vz = 0, drawn?: Flat, pace?: Flat) {
    const speed = Math.hypot(vx,vz);
    if (speed > .25) { this.dx = vx/speed; this.dz = vz/speed; }
    for (let i = 0; i < 2; i++) {
      const f = this.shoes[i];
      // With the heel as high and the toe turned as far as in the last picture:
      // a shoe that was flat all at once pulled the whole calf along.
      f.yaw = yaw+(drawn ? clamp(drawn[2*i+1],-.62,.62) : 0); f.turned = yaw;
      f.pitch = f.tilted = drawn ? clamp(drawn[2*i],-2.2,.5) : 0; f.down = i ? right : left;
    }
    const ahead = (f: Shoe) => (f.at[0]-at[0])*this.dx+(f.at[2]-at[2])*this.dz;
    this.aloft = false;
    if (this.shoes[0].down && this.shoes[1].down) { this.leg = ahead(this.shoes[0]) < ahead(this.shoes[1]) ? 0 : 1; this.stepping = false; }
    else {
      // Neither stands: the lower one carries him now.
      this.aloft = !this.shoes[0].down && !this.shoes[1].down;
      if (this.aloft) this.shoes[this.shoes[0].at[1] < this.shoes[1].at[1] ? 0 : 1].down = true;
      this.leg = this.shoes[0].down ? 1 : 0; this.stepping = false;
    }
    this.flung = pace && !this.shoes[this.leg].down ? 0 : 9;
    if (pace) for (let j = 0; j < 3; j++) this.fling[j] = clamp(pace[3*this.leg+j],-13,13);
    this.on = this.enter = true; this.age = this.phase = this.spent = this.still = this.quiet = 0;
  }

  /** How the shoes of a drawn pose stand: the pitch and the turn out of each. */
  static drawn(rig: Rig, pose: Pose, flat: Flat, out: Flat) {
    for (let i = 0; i < 2; i++) {
      const j = 22+4*i, b = 3*(j+1), x = rig.offset[b], y = rig.offset[b+1], z = rig.offset[b+2];
      rotate(v,0,flat,8*i,x,y,z);
      const lies = Math.atan2(v[1],Math.hypot(v[0],v[2])), out0 = Math.atan2(-v[0],-v[2]);
      rotate(v,0,pose.q,4*j,x,y,z);
      let up = Math.atan2(v[1],Math.hypot(v[0],v[2])), turn = Math.hypot(v[0],v[2]) > .03 ? wrap(Math.atan2(-v[0],-v[2])-out0) : 0;
      // Behind a runner the sole looks up at the sky: the toe points back.
      if (Math.abs(turn) > 1.6) { turn = wrap(turn+Math.PI); up = -Math.PI-up; }
      out[2*i] = up-lies; out[2*i+1] = turn;
    }
  }
  /** The nearest place to (x,z) along his way where a shoe with this yaw stands, or NaN. `level`: he stands
   * still there. Both shoes belong on that tread, or one knee stays up as long as he waits. */
  private hold(world: World, x: number, z: number, max: number, yaw: number, low: number, level: number): number {
    const hx = -Math.sin(yaw), hz = -Math.cos(yaw);
    let best = NaN, cost = Infinity;
    for (let i = -11; i <= 11; i++) {
      const o = i*.025, X = x+this.dx*o, Z = z+this.dz*o;
      const ball = tread(world,X,Z,max+.3);
      if (!(ball > low && ball < max)) continue;
      const price = Math.abs(o);
      if (price > cost) continue;
      // Nothing higher under the tip or the heel, and the ball on the tread.
      if (tread(world,X+hx*TIP,Z+hz*TIP,ball+.4) > ball+.05 || tread(world,X-hx*HEEL,Z-hz*HEEL,ball+.4) > ball+.05) continue;
      if (tread(world,X+hx*.02,Z+hz*.02,max) < ball-.05 || tread(world,X-hx*.045,Z-hz*.045,max) < ball-.05) continue;
      const hangs = tread(world,X-hx*(HEEL-.03),Z-hz*(HEEL-.03),max) < ball-.05 ? .09 :
        tread(world,X+hx*.05,Z+hz*.05,max) < ball-.05 ? .02 : 0, other = Math.abs(ball-level) > .05 ? .3 : 0;
      if (price+hangs+other < cost) { cost = price+hangs+other; best = o; }
    }
    return best;
  }

  private aim(world: World | null, f: Shoe, x: number, z: number, at: Vec3, yaw: number, keep: boolean) {
    const max = at[1]+.66, o = world ? this.hold(world,x,z,max,yaw,at[1]-.66,this.still > 0 ? this.level : NaN) : 0;
    const by = Number.isFinite(o) ? o : 0, X = x+this.dx*by, Z = z+this.dz*by;
    const moved = Math.hypot(X-f.to[0],Z-f.to[2]);
    if (keep && moved < .14) return;
    if (keep) this.far += moved;
    this.keep = keep;
    const y = world ? tread(world,X,Z,max) : at[1];
    f.to[0] = X; f.to[1] = (Number.isFinite(y) && y > at[1]-.7 ? y : at[1])+SOLE; f.to[2] = Z; f.turned = yaw;
    // How high he has to lift it over what lies in between.
    let need = .055;
    // And what it is over already: a ledge that stops him, or the shoe came back to him through it.
    const over = Math.max(f.to[1],f.from[1],f.at[1])+.3;
    const hx = -Math.sin(yaw), hz = -Math.cos(yaw);
    if (world) for (let i = 1; i < 12; i++) {
      const t = i/12, s = this.pace(f,t), px = mix(f.from[0],X,s), pz = mix(f.from[2],Z,s);
      const h = Math.max(tread(world,px+hx*.06,pz+hz*.06,over),tread(world,px,pz,over),tread(world,px-hx*.1,pz-hz*.1,over));
      if (Number.isFinite(h)) need = Math.max(need,(h+SOLE+.05-this.height(f,t))/Math.max(.35,Math.sin(Math.PI*t)));
    }
    need = Math.min(f.to[1] < f.from[1]-.05 ? .15 : .28,need);
    this.clear = keep ? Math.max(this.clear,need) : need;
  }
  /** Up a step the shoe goes up before it goes forward, or it kicks the riser. */
  private pace(f: Shoe, t: number) { return smooth(f.to[1] > f.from[1]+.05 ? .08 : 0,f.to[1] < f.from[1]-.05 ? .9 : .94,t); }
  private height(f: Shoe, t: number) {
    return mix(f.from[1],f.to[1],f.to[1] > f.from[1] ? smooth(0,.55,t) : smooth(.34,1,t));
  }

  /** He comes up from the ground, out of a roll: the first step lands close before him, so that his hips come up over a shoe and not behind it. */ near = false;
  /** `p` is the recorded pose: where the shoes are when he stands. `brakes`: they land ahead of him. */
  step(dt: number, world: World | null, at: Vec3, p: Flat, hips: Flat, yaw: number, vx: number, vz: number, beat: number, slope: number, brakes: number, slows = 0, wants = -1, turns = false) {
    const speed = Math.hypot(vx,vz);
    this.slows = Math.abs(slows) > 1 ? slows : 0; this.wants = Math.max(0,wants);
    this.rest = slows > 0 && !wants ? speed*speed/(2*slows) : Infinity;
    if (speed > .25) { this.dx = vx/speed; this.dz = vz/speed; }
    const { dx, dz, goal } = this;
    this.vx = vx; this.vz = vz;
    this.slope = slope; this.brakes = brakes; this.touched = false;
    // While his chest comes round, "beside" it is somewhere else by the time
    // the shoe lands: no long step out for a side that is not his side then.
    const spin = dt > 0 && this.age > 0 ? wrap(yaw-this.chest)/dt : 0, spins = Math.abs(spin);
    this.chest = yaw;
    const { shoes } = this;
    const hx = at[0]+Math.cos(yaw)*hips[0]+Math.sin(yaw)*hips[2], hz = at[2]+Math.cos(yaw)*hips[2]-Math.sin(yaw)*hips[0];
    const moves = speed > .25 && !goal;
    this.still = moves ? 0 : goal ? .1 : this.still+dt;
    let f = shoes[this.leg], o = shoes[this.leg^1];
    // Nobody who stops steps past the place where he will stand.
    // The first shoe holds him from a little ahead of it, the second comes
    // to where it stands when he stands, so that no third step is needed. For a
    // turn back the first stands farther out and the second stays behind:
    // that is where he goes next.
    const holds = (o.at[0]-hx)*dx+(o.at[2]-hz)*dz > this.rest+.02;
    const ends = this.treads ? Infinity : this.rest+(holds ? turns ? -.25 : -.03 : turns ? .27 : .15);
    let crossed = false;
    const side = (leg: number, k: number) => (leg ? 1 : -1)*k*.085;
    const place = (leg: number, along: number): [number,number] => {
      // Beside him seen from his chest, ahead seen from where he goes.
      if (!moves && (goal || !this.treads)) { const b = leg ? 81 : 69, X = this.low ? p[b] : this.stands[2*leg], Z = this.low ? p[b+2] : this.stands[2*leg+1]; 
        const C = Math.cos(yaw), S = Math.sin(yaw), x = at[0]+(goal ? goal[0] : 0)+C*X+S*Z, z = at[2]+(goal ? goal[1] : 0)+C*Z-S*X;
        // Not across the shoe that stands: that one comes after him first.
        const by = this.treads ? 1 : ((x-shoes[leg^1].at[0])*C-(z-shoes[leg^1].at[2])*S)*(leg ? 1 : -1), out = by < .12 ? (BESIDE+.005-by)*(leg ? 1 : -1) : 0;
        crossed = !!out;
        return [x+C*out,z-S*out];
      }
      // The steps that end his run go to where he will stand, not onto the narrow lane he runs on: he stayed
      // with 13 cm between his ankles after every jog, and stands with 22.
      const w = this.treads || this.rest === Infinity ? side(leg,1) : (leg ? 1 : -1)*Math.max(.085,Math.abs(this.low ? p[81]-p[69] : this.stands[2]-this.stands[0])/2);
      const X = hx+Math.cos(yaw)*w+dx*along, Z = hz-Math.sin(yaw)*w+dz*along;
      // Sideways one shoe goes out and the other comes up to it, not past it.
      // The two foot lanes on a flight are already 17 cm apart. Adding
      // another 10 cm on both sides leaves the knee out over the edge.
      if (this.treads) return [X,Z];
      const by = ((X-o.at[0])*Math.cos(yaw)-(Z-o.at[2])*Math.sin(yaw))*(leg ? 1 : -1), out = clamp(.1-by,0,spins > 2.5 ? .18 : 1)*(leg ? 1 : -1);
      return [X+Math.cos(yaw)*out,Z-Math.sin(yaw)*out];
    };
    const taken = (leg: number) => { crossed = false; place(leg,0); return crossed; };
    if (!this.stepping) {
      let go = moves;
      if (!moves) {
        // He stands. A shoe left far behind or ahead comes to him.
        this.kept = 0;
        const far = (leg: number) => { const [X,Z] = place(leg,0); return Math.hypot(X-shoes[leg].at[0],Z-shoes[leg].at[2]); };
        if (far(0) > far(1)) this.leg = 0; else this.leg = 1;
        // Down into a crouch one shoe goes 60 cm out before him. Set there first it had to carry him alone while
        // the other one moved: the one that comes to stand under him goes first.
        if (this.low && !this.treads && far(this.leg^1) > .16) {
          const [X,Z] = place(this.leg,0);
          if (Math.hypot(X-hx,Z-hz) > .4) this.leg ^= 1;
        }
        // Not onto the other shoe: that one goes first then.
        if (this.opens >= 0) { this.leg = this.opens; this.opens = -1; this.quiet = 0; }
        if (taken(this.leg) && !taken(this.leg^1)) this.leg ^= 1;
        // His own height may lie between two treads: under many flights of the city there is a slope.
        this.level = world && this.treads ? tread(world,at[0],at[2],at[1]+.3) : NaN;
        const other = (f: Shoe) => f.down && Math.abs(f.at[1]-SOLE-this.level) > .08;
        if (other(shoes[this.leg^1]) && !other(shoes[this.leg])) this.leg ^= 1;
        // Nor does he rest half over an edge.
        const loose = (f: Shoe) => !!world && Math.abs(tread(world,f.at[0],f.at[2],f.at[1]+.3)-f.at[1]) > .05;
        if (loose(shoes[this.leg^1]) && !loose(shoes[this.leg])) this.leg ^= 1;
        go = this.still > .08 && (far(this.leg) > (this.treads ? .24 : .16) || other(shoes[this.leg]) || loose(shoes[this.leg])) && this.quiet < (this.treads ? 3 : 4);
        this.settled = !go && this.still > .1;
        if (go) this.quiet++;
      } else {
        this.quiet = 0; this.settled = false;
        // The shoe that lies behind makes the step, also when he has turned back.
        const ahead = (f.at[0]-o.at[0])*dx+(f.at[2]-o.at[2])*dz;
        if (ahead > .25 && f.down && o.down) this.leg ^= 1;
      }
      f = shoes[this.leg]; o = shoes[this.leg^1];
      if (go) {
        this.stepping = true; this.phase = this.spent = this.kept = 0; this.keep = false; this.clear = .055;
        f.from.set(f.at); f.tilted = f.pitch; f.down = true;
        // Two treads at once, never three of a steep flight.
        this.long = clamp(Math.max(speed,Math.min(this.wants,speed-this.slows*.7*beat))*beat*(this.brakes ? .8 : 1),.26,Math.min(.8,.37/Math.max(.1,Math.abs(slope))));
        const S = (o.at[0]-hx)*dx+(o.at[2]-hz)*dz;
        // Caught in full flight: the shoe in front comes down where it is, not a
        // step from the one that has already left the ground behind him.
        if (this.enter && moves && this.aloft) this.long = clamp((f.at[0]-o.at[0])*dx+(f.at[2]-o.at[2])*dz,this.long,1.4);
        // Nor does a shoe that swings forward turn round in the air for a shorter
        // step: it comes down a little farther on than it is.
        if (this.enter && moves && !this.flung) {
          const on = (f.at[0]-hx)*dx+(f.at[2]-hz)*dz+clamp((this.fling[0]*dx+this.fling[2]*dz-speed)*.03,-.1,.15);
          this.long = Math.max(this.long,Math.min(on,ends,.42+speed*.3)-S);
        }
        const [X,Z] = place(this.leg,moves ? Math.min(ends,clamp(S+this.long,.05,(this.near ? NEAR : .42)+speed*.3)) : 0);
        this.aim(world,f,X,Z,at,yaw,false);
        this.far = Math.hypot(f.to[0]-f.at[0],f.to[2]-f.at[2]);
        if (this.enter && moves) {
          // This shoe is already on its way. Go on from there, not from a stand.
          const a = (f.at[0]-o.at[0])*dx+(f.at[2]-o.at[2])*dz, t = clamp(.5+.5*a/this.long,.1,.62);
          if (f.at[1] > o.at[1]+.03) {
            const u = this.pace(f,t);
            // Counted from where this shoe leaves, not from where the other took over.
            const both = this.both(true,speed);
            this.phase = both+(1-both)*t;
            f.from[0] = (f.at[0]-f.to[0]*u)/(1-u); f.from[2] = (f.at[2]-f.to[2]*u)/(1-u); f.from[1] = o.at[1];
            f.down = false; this.kept = 1-t;
            this.far = Math.hypot(f.to[0]-f.at[0],f.to[2]-f.at[2])/(1-t);
            this.slip[0] = this.slip[2] = 0;
            this.slip[1] = f.at[1]-this.height(f,t)-this.clear*Math.sin(Math.PI*t);
          }
        }
        this.enter = false;
      }
    } else {
      const S = (o.at[0]-hx)*dx+(o.at[2]-hz)*dz;
      const left = moves ? this.left(f,o,hx,hz,speed) : 0;
      // Late in the step only when he stopped or turned and it leads nowhere.
      const lost = Math.hypot(f.to[0]-hx-dx*speed*left,f.to[2]-hz-dz*speed*left) > (this.treads ? .5 : .64) || f.to[1]-at[1] > .5;
      // He has let go or wants back while this leg was still going forward:
      // it does not finish the long step, it comes down where it is and he
      // pushes off from there.
      const past = (f.to[0]-hx)*dx+(f.to[2]-hz)*dz;
      const turned = !this.treads && speed < 1.2 && this.phase < .8 && f.at[1] > at[1]+SOLE+.05 &&
        (moves ? past < -.24 : Math.abs(past) > .3);
      // While he comes round, its place comes round with him a little longer.
      if (!(!moves && !turned && taken(this.leg)) && this.phase < (spins > 2.5 ? .7 : .55) || ((lost || turned) && this.phase < .85)) {
      const here = (f.at[0]-hx)*dx+(f.at[2]-hz)*dz;
      let [X,Z] = place(this.leg,turned ? clamp(here,-.45,.45) : moves ? Math.min(ends,clamp(S+this.long,.05,(this.near ? NEAR : .45)+speed*left)) : 0);
      const x0 = f.to[0], z0 = f.to[2];
      // He crouches while the last step of his walk is under way: that shoe must not be sent the 60 cm out either, or it
      // carries him alone while the other one comes. It lands near him, and goes out when the other one stands.
      if (this.low && !moves && !goal && !this.treads && Math.hypot(X-hx,Z-hz) > .4) {
        const [x,z] = place(this.leg^1,0), stands = o.at;
        if (Math.hypot(x-stands[0],z-stands[2]) > .16) {
          const far = Math.hypot(x0-hx,z0-hz), k = far > .3 ? .3/far : 1;
          X = hx+(x0-hx)*k; Z = hz+(z0-hz)*k;
        }
      }
      this.aim(world,f,X,Z,at,yaw,true);
      // All but down on a ledge that stops him, and now it has to come back to him: a step of its own, off the edge and then down.
      // In what was left of the old one it went through the ledge and was with him in one picture.
      if (!this.treads && this.phase > .6 && Math.hypot(f.to[0]-x0,f.to[2]-z0) > .25 && f.at[1]-f.to[1] > .2) {
        f.from.set(f.at); this.phase = .2; this.spent = Math.min(this.spent,.12);
      }
      }
    }
    // Out of a run the other shoe may be far behind before this one is down.
    // It leaves the ground and comes along until it is its turn.
    const back = (hx-o.at[0])*dx+(hz-o.at[2])*dz;
    // Sideways on a flight too: he turns round on the treads, and it stood half a metre out.
    const out = this.treads ? (o.at[0]-hx)*Math.cos(yaw)-(o.at[2]-hz)*Math.sin(yaw) : 0, away = Math.abs(out);
    // Nor does it stay up there while he goes two treads down.
    // Nor, off a heap or a ledge, half a metre over the floor he is on by now: that knee was drawn up to his chest.
    const high = o.at[1]-at[1], above = high > .3 && back > .42 && this.treads || high > .5;
    if (this.stepping && moves && (back > .54 || away > .34 || above || (this.tight > .05 && speed > 1.6 && back > .3 && this.phase > .75) || !o.down)) {
      o.down = false;
      const go = Math.max(0,speed*(back > .3 || away > .34 ? 1 : .5)*dt);
      o.at[0] += dx*go; o.at[2] += dz*go;
      const comes = Math.sign(out)*Math.min(Math.max(0,away-.34),1.5*dt);
      o.at[0] -= Math.cos(yaw)*comes; o.at[2] += Math.sin(yaw)*comes;
      // Over the edge with all of the shoe before it goes down.
      const edge = (by: number) => tread(world!,o.at[0]+dx*by,o.at[2]+dz*by,at[1]+.5);
      const floor = !world ? at[1] : above ? Math.max(edge(.1),edge(0),edge(-.13)) : edge(.1);
      // Going down it sinks with him.
      const rise = at[1]+.2-o.at[1];
      o.at[1] = Math.max(o.at[1]+(rise > 0 ? Math.min((1.1+.35*speed)*dt,rise) : this.treads ? Math.max(rise,-2.6*dt) : above ? Math.max(rise,-6*dt) : 0),Number.isFinite(floor) ? Math.min(floor+SOLE,o.at[1]+6*dt) : -Infinity);
      o.pitch = ease(o.pitch,-.6,14,dt);
    }
    // Taken over in the air, it comes to rest on the ground, not through it.
    this.age += dt;
    if (this.age < .3) for (const w of shoes) {
      const y = world ? tread(world,w.at[0],w.at[2],w.at[1]+.2) : at[1];
      // At a kerb the new support may still be a whole riser plus the
      // running clearance above the street. Finish that descent without
      // reaching down a drop or pulling the swinging foot through a riser.
      const gap = w.at[1]-y-SOLE;
      if (!Number.isFinite(gap) || gap < -.2 || gap > .34) continue;
      if (w.down && !(this.stepping && w === f)) w.at[1] = Math.max(w.at[1]-4.2*dt,ease(w.at[1],y+SOLE,28,dt));
      else w.at[1] = Math.max(w.at[1],y+SOLE);
    }
    // A shoe turns on its ball before the knee is twisted.
    for (const w of shoes) w.yaw = yaw+clamp(wrap(w.yaw-yaw),-.62,.62);
    if (this.stepping) {
      this.spent += dt;
      // When his weight goes far from the shoe that stands, the other one hurries.
      const hurry = this.treads && moves ? 1-.5*clamp((away-.26)/.14) : 1;
      const left = Math.max(dt,hurry*Math.min(moves ? this.left(f,o,hx,hz,speed) : (goal ? .2 : .3)*(1-this.phase),Math.max(.05,Math.max(.42,beat)-this.spent)),hurry*(1-this.phase)*Math.max(.15,this.far/9),
        // He stands all of a sudden and the shoe was nearly down half a metre ahead: it is brought back to him, not there at once.
        !this.treads && speed < 1.2 ? Math.hypot(f.to[0]-f.at[0],f.to[2]-f.at[2])/5 : 0);
      // How much lower the ground under him will be then.
      this.falls = moves ? this.slope*left*speed : 0;
      this.phase = Math.min(1,this.phase+dt/left*(1-this.phase));
      const both = this.both(moves,speed), t = clamp((this.phase-both)/(1-both));
      const was = f.yaw;
      if (t > 0) {
        f.down = false;
        const s = this.pace(f,t);
        const lx = f.at[0], ly = f.at[1], lz = f.at[2];
        f.at[0] = mix(f.from[0],f.to[0],s); f.at[2] = mix(f.from[2],f.to[2],s);
        f.at[1] = this.height(f,t)+this.clear*Math.sin(Math.PI*t);
        // Another tread than he had in mind. The shoe turns to it on its way.
        const { slip } = this, aims = this.keep;
        if (this.keep) {
          this.keep = false; this.kept = 1-t;
          slip[0] = lx+(f.at[0]-lx)*.35-f.at[0]; slip[1] = ly+(f.at[1]-ly)*.35-f.at[1]; slip[2] = lz+(f.at[2]-lz)*.35-f.at[2];
        }
        if (this.kept) { const w = smooth(0,1,(1-t)/this.kept); for (let j = 0; j < 3; j++) f.at[j] += slip[j]*w; }
        if (aims) this.flung = 9;
        // Round the shoe that stands, not over it.
        if (!moves) {
          const room = Math.min(BESIDE,Math.hypot(f.to[0]-o.at[0],f.to[2]-o.at[2]),Math.hypot(f.from[0]-o.at[0],f.from[2]-o.at[2])), X = f.at[0]-o.at[0], Z = f.at[2]-o.at[2], near = Math.hypot(X,Z);
          if (near < room && near > .01) { f.at[0] = o.at[0]+X/near*room; f.at[2] = o.at[2]+Z/near*room; }
        }
        if (this.flung < .3) {
          const { fling } = this;
          if (!this.flung) { fling[0] -= (f.at[0]-lx)/dt; fling[1] -= (f.at[1]-ly)/dt; fling[2] -= (f.at[2]-lz)/dt; }
          this.flung += dt;
          const w = this.flung*Math.exp(-this.flung/.055)*(1-smooth(.7,.95,t));
          for (let j = 0; j < 3; j++) f.at[j] += fling[j]*w;
          // Still on its way it keeps off the ground, however fast it came down.
          f.at[1] = Math.max(f.at[1],Math.min(f.from[1],f.to[1])+.045*(1-smooth(.8,1,t)));
        }
        // On a descent the old tread can already be several steps above
        // the hips' path by mid-swing. Once the ball clears its edge let
        // the leg unfold with the body, keeping clearance over each step:
        // never slower than he goes down himself, and two metres a second more.
        if (world && this.treads && moves && f.at[1] > at[1]+.22 && slope < -.12) {
          const ground = tread(world,f.at[0],f.at[2],f.at[1]+.14);
          f.at[1] = Math.min(f.at[1],Math.max(ly-dt*Math.max(2.6,2-slope*speed),at[1]+.22,ground+SOLE+.04));
        }
        // While he comes round it lands the way he will face then, not the way he faced when it was aimed.
        const lands = spins > 1 ? yaw+clamp(spin*left,-.5,.5) : f.turned;
        f.yaw = was+wrap(lands-was)*Math.min(1,dt*14);
        // The heel leaves first and the ball of the foot lands first.
        const falls = clamp((f.from[1]-f.to[1])/.2,0,1);
        f.pitch = f.tilted*(1-smooth(.1,.6,t))-.34*Math.sin(Math.PI*clamp(t*1.6))*(1-t)-(.12+.2*falls)*smooth(.55,.85,t)*(1-smooth(.94,1,t)*.4);
      }
      if (this.phase >= .985) {
        f.at.set(f.to); f.down = true; if (spins <= 1) f.yaw = f.turned; this.stepping = false; this.touched = true; this.leg ^= 1;
      }
    }
  }
  /** Slowly, both shoes carry him for so much of a step before one leaves. */
  private both(moves: boolean, speed: number) { return moves ? .14*clamp((2-speed)/1.2) : 0; }
  /** How far the shoe that carries him is from the recorded one. */
  apart(p: Flat, at: Vec3, yaw: number, swings = false) {
    const o = swings ? this.leg : this.leg^1, b = o ? 81 : 69, f = this.shoes[o].at, c = Math.cos(yaw), s = Math.sin(yaw);
    return Math.hypot(at[0]+c*p[b]+s*p[b+2]-f[0],at[2]+c*p[b+2]-s*p[b]-f[2]);
  }
  private left(f: Shoe, o: Shoe, hx: number, hz: number, speed: number) {
    // He is midway between both shoes when this one lands, nearer to it going
    // down, so that the leg reaches it, and farther from it going up.
    const long = (f.to[0]-o.at[0])*this.dx+(f.to[2]-o.at[2])*this.dz;
    const k = .5-this.brakes-clamp(.28*(f.to[1]-o.at[1])/Math.max(.15,long),-.16,.13);
    const mid = (o.at[0]-hx)*this.dx+(o.at[2]-hz)*this.dz+long*k;
    this.gap = long*(1-k);
    if (mid <= 0) return .001;
    // Slowing down he needs longer for the same way, setting off he is there
    // sooner, and from then on he goes as fast as he wants.
    const a = this.slows, w = this.wants, turns = a ? (speed*speed-w*w)/(2*a) : 0;
    if (!a || turns <= 0) return clamp(mid/speed,.001,.4);
    if (mid >= turns) return clamp((speed-w)/a+(w > .1 ? (mid-turns)/w : .4),.001,.4);
    return clamp((speed-Math.sqrt(speed*speed-2*a*mid))/a,.001,.4);
  }

  /** The shoe that has just come down stands where it was really drawn: out of a sprint the thigh does not swing as fast as it was planned, and from then on the shoe
   *  was pulled 10 cm along the ground to its place. Not on a flight: there its place is a tread. */
  plant(pose: Pose, at: Vec3, yaw: number) {
    if (!this.on) return;
    const i = this.leg^1, f = this.shoes[i], b = i ? 81 : 69, { p } = pose, c = Math.cos(yaw), s = Math.sin(yaw);
    const X = at[0]+c*p[b]+s*p[b+2], Z = at[2]+c*p[b+2]-s*p[b];
    if (this.touched && !this.treads && f.down && Math.hypot(X-f.at[0],Z-f.at[2]) < .2) { f.at[0] = X; f.at[2] = Z; }
    this.missed = Math.hypot(X-f.at[0],at[1]+p[b+1]-f.at[1],Z-f.at[2]);
  }
  /** The legs for these shoes. Returns how far short they fall of them. */
  solve(rig: Rig, pose: Pose, at: Vec3, yaw: number, dt: number, draw: boolean, limits?: Limits): number {
    const c = Math.cos(yaw), s = Math.sin(yaw), { p } = pose;
    let short = 0;
    for (let i = 0; i < 2; i++) {
      const f = this.shoes[i], leg = 20+4*i, j = leg+2, b = (leg+3)*3, h = leg*3, side = i ? 'R' : 'L';
      const X = f.at[0]-at[0], Z = f.at[2]-at[2], x = c*X-s*Z, y = f.at[1]-at[1], z = s*X+c*Z;
      const turn = wrap(f.yaw-yaw), reach = rig.length['thigh'+side]+rig.length['calf'+side]-.012;
      let pitch = f.pitch, d = 0;
      const set = (t: number) => {
        qaxis(q,0,0,1,0,turn); qmul(this.foot,0,q,0,this.flat,8*i);
        // Heel up: about the ball of the foot, across the shoe.
        qaxis(q,0,Math.cos(turn),0,-Math.sin(turn),t);
        qmul(this.foot,0,q,0,this.foot,0);
        // The ball stays where it is planned, with the foot as far round as it gets: out of a sprint it came down with the sole still up.
        limits?.reaches(this.foot,0,j,yaw,dt);
        rotate(v,0,this.foot,0,rig.offset[b],rig.offset[b+1],rig.offset[b+2]);
        d = Math.hypot(x-v[0]-p[h],y-v[1]-p[h+1],z-v[2]-p[h+2])-reach;
      };
      set(pitch);
      if (f.down) {
        // Behind him the heel comes up, as far as the leg asks for it.
        const back = clamp(((this.dx*(at[0]-f.at[0])+this.dz*(at[2]-f.at[2]))-.08)/.3);
        // Low over it the ankle gives no more, so the heel leaves sooner.
        const low = clamp((.62-(p[h+1]-y))/.3), least = this.still > 0 ? 0 : -(.42+.7*low)*clamp(back+.35*low*Number(back > 0))*Math.max(0,-(this.dx*Math.sin(f.yaw)+this.dz*Math.cos(f.yaw)));
        let t = least;
        set(t);
        while (d > 0 && t > -.95) set(t -= .05);
        pitch = draw ? f.pitch = ease(f.pitch,t,30,dt) : t;
        set(pitch);
        // His hips take a moment to come down, and he goes on meanwhile: the
        // leg behind him is asked for where he will be then.
        if (!draw && d > -.06) {
          const lead = LEAD*Math.min(1,2.2/Math.max(.1,Math.hypot(this.vx,this.vz)));
          const X = x-v[0]-p[h]-lead*(c*this.vx-s*this.vz), Z = z-v[2]-p[h+2]-lead*(s*this.vx+c*this.vz);
          short = Math.max(short,Math.hypot(X,y-v[1]-p[h+1],Z)-reach);
        }
        short = Math.max(short,d); if (draw) this.tight = Math.max(d,i ? this.tight : 0);
      } else if (!draw && this.phase > .3) {
        // The hips are low enough when the shoe comes down, not afterwards.
        const h = Math.hypot(this.still ? 0 : this.gap,p[3*leg+1]-.13-(f.to[1]-at[1])+this.falls)-reach;
        short = Math.max(short,h*smooth(.3,.9,this.phase));
      }
      if (!draw) continue;
      // Taken over from a recording, the knee comes round by degrees. At once, the hip did not follow and pulled the shoe away that stood.
      const a = x-v[0]-p[h], e = y-v[1]-p[h+1], g = z-v[2]-p[h+2], n = Math.hypot(a,e,g) || 1;
      let X1 = -.35*Math.sin(turn)+(i ? .06 : -.06), Y1 = .25, Z1 = -1;
      if (limits?.front(knee,leg,yaw)) {
        const A = a/n, E = e/n, G = g/n, off = (k: number, x: number, y: number, z: number) => { const o = x*A+y*E+z*G; return k ? k === 1 ? y-o*E : z-o*G : x-o*A; };
        const x0 = off(0,knee[0],knee[1],knee[2]), y0 = off(1,knee[0],knee[1],knee[2]), z0 = off(2,knee[0],knee[1],knee[2]), l0 = Math.hypot(x0,y0,z0);
        const x1 = off(0,X1,Y1,Z1), y1 = off(1,X1,Y1,Z1), z1 = off(2,X1,Y1,Z1), l1 = Math.hypot(x1,y1,z1);
        if (l0 > .1 && l1 > .1) {
          const angle = Math.atan2(A*(y0*z1-z0*y1)+E*(z0*x1-x0*z1)+G*(x0*y1-y0*x1),x0*x1+y0*y1+z0*z1), most = KNEES*dt;
          if (Math.abs(angle) > most) {
            const t = Math.sign(angle)*most, C = Math.cos(t), S = Math.sin(t);
            X1 = x0*C+(E*z0-G*y0)*S; Y1 = y0*C+(G*x0-A*z0)*S; Z1 = z0*C+(A*y0-E*x0)*S;
          }
        }
      }
      rig.reach(pose,leg,leg+1,j,'leg',side,x-v[0],y-v[1],z-v[2],X1,Y1,Z1);
      rig.place(pose,j,this.foot,0);
      // The toes stay flat while the heel is up.
      const up = f.down ? clamp(-pitch,0,.8) : .3*clamp(-pitch,0,.8);
      qaxis(q,0,1,0,0,up); qmul(pose.local,(j+1)*4,q,0,this.flat,8*i+4);
      rig.joint(pose,j); rig.joint(pose,j+1);
    }
    return this.need = Math.max(0,short);
  }
  /** A shoe flat on the ground, as in the recorded stand. */
  learn(rig: Rig, stand: Pose) {
    if (this.known) return;
    this.known = true;
    rig.solve(stand,0,28);
    for (let i = 0; i < 2; i++) {
      const j = 22+4*i;
      this.flat.set(stand.q.subarray(4*j,4*j+4),8*i);
      this.flat.set(stand.local.subarray(4*j+4,4*j+8),8*i+4);
      this.stands[2*i] = stand.p[3*j+3]; this.stands[2*i+1] = stand.p[3*j+5];
    }
  }
}
