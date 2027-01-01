import { clamp, qaxis, qblend, qinvmul, qmul, rotate, wrap, type Flat } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';

// RIG's drawing limits in palette order. Angles are parent-relative,
// speeds are in the world, including the turn of the whole character.
const degrees = [180,36,36,40,52,80,55,158,145,105,115,115,120,55,158,145,105,115,115,120,135,158,83,85,135,158,83,85];
const rates = [650,700,700,800,800,920,920,1200,1350,1500,1800,1800,1800,920,1200,1350,1500,1800,1800,1800,1100,1350,1450,1600,1100,1350,1450,1600];
const halfRad = Math.PI/360;
const twist = new Float32Array(4), turn = new Float32Array(4), from = new Float32Array(4), real = Float32Array.of(0,0,0,1);

function constrain(q: Flat, i: number, base: Flat, radians: number) {
  const dot = Math.abs(q[i]*base[0]+q[i+1]*base[1]+q[i+2]*base[2]+q[i+3]*base[3]);
  if (dot >= Math.cos(radians)) return false;
  const left = Math.acos(dot)-radians;
  qblend(q, i, base, 0, q, i, Math.sin(radians)/(Math.sin(radians)+Math.sin(left)));
  return true;
}

/** The short way from where a joint was to where it shall be can lead through the angles it may not take: then every picture takes it to
 * that edge and is put back, and the arm stays there, up and behind the shoulder. It goes back the way it can go, past its rest;
 * but only to a place well inside of its limits (`least`): beside the edge he would swing to and fro. */
function round(q: Flat, i: number, base: Flat, up: Flat, radians: number, least: number) {
  qinvmul(was, 0, up, 0, base, 0); qinvmul(shall, 0, up, 0, q, i);
  const dot = (base[0]*q[i]+base[1]*q[i+1]+base[2]*q[i+2]+base[3]*q[i+3])*(was[3] < 0 ? -1 : 1)*(shall[3] < 0 ? -1 : 1);
  if (dot >= 0 || Math.abs(shall[3]) < least) return false;
  const all = Math.acos(Math.max(-1,dot)), t = Math.min(1,radians/all), n = Math.sin(all);
  if (n < 1e-4) return false;
  const a = Math.sin((1-t)*all)/n*(was[3] < 0 ? -1 : 1), b = Math.sin(t*all)/n*(shall[3] < 0 ? -1 : 1);
  for (let k = 0; k < 4; k++) q[i+k] = base[k]*a+q[i+k]*b;
  return true;
}
/** Does the short way from `base` to `q` lead through what this joint may not do, though it may be at both ends? */
function across(q: Flat, i: number, base: Flat, up: Flat, least: number) {
  qinvmul(was, 0, up, 0, base, 0); qinvmul(shall, 0, up, 0, q, i);
  return Math.abs(shall[3]) >= least && (base[0]*q[i]+base[1]*q[i+1]+base[2]*q[i+2]+base[3]*q[i+3])*(was[3] < 0 ? -1 : 1)*(shall[3] < 0 ? -1 : 1) < 0;
}
const was = new Float32Array(4), shall = new Float32Array(4), above = new Float32Array(4);

export class Limits {
  private previous = new Float32Array(112);
  private yaw = 0;
  private ready = false; /** Seconds for which each joint has been held at the wrong edge. */ private readonly stuck = new Float32Array(28);
  /** How far the chest may turn beyond the hips just now, degrees. */ private cap = 34;
  clipped = 0;

  reset() { this.ready = false; }

  follow(pose: Pose, yaw: number) {
    for (let i=0;i<this.previous.length;i++) this.previous[i] = pose.q[i];
    this.ready = true;
    this.yaw = yaw;
  }

  /** As far towards `q` as joint `j` gets in this picture, and where the front of its bone was in the last one. For whoever plants a shoe: asked for more than
   *  that, the joint is held back afterwards, and the shoe that stands is dragged along with it. */
  reaches(q: Flat, i: number, j: number, yaw: number, dt: number) {
    if (!this.ready) return;
    qaxis(turn, 0, 0,1,0, this.yaw-yaw); qmul(from, 0, turn, 0, this.previous, 4*j);
    constrain(q, i, from, halfRad*(j ? rates[j]*dt*.97 : Math.min(14.75,dt*440)*.99));
  }
  front(out: Flat, j: number, yaw: number) {
    if (!this.ready) return false;
    qaxis(turn, 0, 0,1,0, this.yaw-yaw); qmul(from, 0, turn, 0, this.previous, 4*j); rotate(out, 0, from, 0, 0, 0, -1); return true;
  }

  /** The whole body has been turned round at once, joints and all: none of them moved for it. */
  carry(yaw: number) { this.yaw += yaw; }

  solve(rig: Rig, pose: Pose, yaw: number, dt: number, aiming: boolean, /** Degrees the chest may turn further than the hips where the feet cannot follow, see players/saddle.ts. */ seated = 0, /** He rolls over his shoulder: his hips go round as fast as that, or his head stays down and goes through the floor. */ rolls = false) {
    const { q, local } = pose;
    qaxis(turn, 0, 0,1,0, this.yaw-yaw);
    this.clipped = 0;
    // It opens at once and closes like a movement: in the picture somebody let go of the sights his chest sprang back by ten degrees, and with it the hand he hung by, 5 cm along the edge.
    const cap = seated || (aiming ? 44 : 34); this.cap = this.ready ? Math.max(cap,this.cap-60*dt) : cap;
    for (let j = 0; j < 28; j++) {
      const i = 4*j;
      if (j && constrain(local, i, real, (degrees[j]-.15)*halfRad)) this.clipped++;
      rig.joint(pose, j);
      if (this.ready) {
        qmul(from, 0, turn, 0, this.previous, i);
        const most = halfRad*(j ? rates[j]*dt*(j < 20 ? .85 : .985) : rolls ? dt*1400 : Math.min(14.75,dt*440));
        if (j) for (let k = 0, p = rig.parent[j]*4; k < 4; k++) above[k] = q[p+k];
        // Stuck at the far edge with a place to go to that is allowed, for longer than a moment: then it goes round however near to the edge that place is.
        // On the first rung of a tilted ladder he held on for most of a second with his left hand turned the wrong way, 160 degrees.
        this.stuck[j] = j && across(q,i,from,above,Math.cos((degrees[j]-3)*halfRad)) ? this.stuck[j]+dt : 0;
        if (j && round(q, i, from, above, most, Math.cos((degrees[j]-(this.stuck[j] > .1 ? 3 : 30))*halfRad)) || constrain(q, i, from, most)) {
          rig.place(pose, j, q, i);
          if (j) constrain(local, i, real, (degrees[j]-.15)*halfRad);
          rig.joint(pose, j);
          this.clipped++;
        }
      }
      if (j === 3) {
        qinvmul(from,0,q,0,q,i);
        const yaw = wrap(2*Math.atan2(from[1],from[3])), cap = this.cap*2*halfRad;
        if (Math.abs(yaw) > cap) {
          qaxis(twist,0,0,1,0,clamp(yaw,-cap,cap)-yaw);
          qmul(from,0,twist,0,from,0); qmul(from,0,q,0,from,0);
          rig.place(pose,j,from,0);
          constrain(local,i,real,(degrees[j]-.15)*halfRad);
          rig.joint(pose,j); this.clipped++;
        }
      }
      for (let k = i; k < i+4; k++) this.previous[k] = q[k];
    }
    this.yaw = yaw;
    this.ready = true;
    rig.solve(pose, 28);
  }
}
