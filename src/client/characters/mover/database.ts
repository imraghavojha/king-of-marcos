import { fetchFile } from '../../core/fetch-file.ts';
// Pose database and trajectory features after Holden's database.h and Ponton's
// LinearMotionMatchingSearch. See CREDITS.md and tools/characters/mover/bake.py.
import { drive } from '../../../shared/gait.ts';
import { clamp, mix, qaxis, qblend, qinvmul, qmul, type Flat } from '../players/maths.ts';
import type { Pose } from '../players/skeleton.ts';

export const bones = [0,1,2,3,4,5,6,7,8,9,13,14,15,16,20,21,22,23,24,25,26,27];
const WIDTH = 122, DIM = 27, WRONG = .06;
export interface Take { name: string; first: number; last: number }
// Where the left shoe comes down in the cycles.
const LEFT: Record<string, number> = { Jog_Loop: 3089, Sprint_Loop: 11987, Walk_Loop: 12695 };
/** Degrees by which the crouch of the recording is raised, joint by joint, as seen from beside him: loins, ribs, neck, head, upper arms. The recorded man folds double, with his ribs 67 degrees forward and
 * his face to the floor, his crown a metre up. Somebody who sneaks round a corner looks where he is going. So he still has a hand's width under the 1.29 metres that he needs. */
const RAISED: readonly (readonly [joint: number, parent: number, by: number])[] = [[2,1,12],[3,2,31],[4,3,36],[5,4,35],[7,6,10],[14,13,10]];
/** Metres his hips go down as he sets off. The recorded man leaves like a sprinter out of the blocks, 15 cm down for half a second, and every jog began with a squat: his head 21 cm lower. */
const SINKS = .045;
const weights = [1.55, 1.55, .78, .78, .9, 1.7, .45, 1.45, .5, 1.23, .45];
const sizes = [3,3,3,3,3,2,2,2,2,2,2];

export class Database {
  readonly data: Float32Array;
  readonly features: Float32Array;
  readonly scale = new Float32Array(DIM);
  readonly take: Take[] = [];
  readonly clips: Record<string, Take> = {};
  readonly end: number;

  constructor(file: ArrayBuffer) {
    const header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 0, 512))) as Record<string, number>;
    const src = new Int16Array(file, 512);
    for (const [name, count] of Object.entries(header)) {
      const first = this.take.length;
      const t = this.clips[name] = { name, first, last: first + count - 1 };
      for (let i = 0; i < count; i++) this.take.push(t);
    }
    if (this.take.length * WIDTH !== src.length) throw new Error('Incorrect mover database length');
    this.end = this.clips.TR1.last;
    // One whole stride out of the straight run, both feet alike. Its frames
    // stay where they are, inside FR.
    this.clips.Jog_Loop = { name: 'Jog_Loop', first: 3075, last: 3094 };
    this.data = Float32Array.from(src, (v, i) => v / (i % WIDTH >= 7 && i % WIDTH < 95 ? 32767 : 1000));
    for (const name of ['Crouch_Idle_Loop','Crouch_Fwd_Loop']) this.raise(this.clips[name]);
    for (let f = this.clips.Launch.first; f <= this.clips.Launch.last; f++) {
      const y = this.data[f*WIDTH+1], over = -y-SINKS;
      if (over > 0) this.data[f*WIDTH+1] = -SINKS-over*.12;
    }
    const features = this.features = new Float32Array((this.end + 1) * DIM);
    for (let i = 0; i <= this.end; i++) {
      for (let j = 0; j < DIM; j++) features[i * DIM + j] = this.data[i * WIDTH + 95 + j];
    }
    // One standard deviation per group, preserving relative direction.
    for (let start = 0, k = 0; k < sizes.length; start += sizes[k++]) {
      let sigma = 0;
      for (let j = start; j < start + sizes[k]; j++) {
        let s = 0, ss = 0;
        for (let at = j; at < features.length; at += DIM) {
          const x = features[at]; s += x; ss += x*x;
        }
        const n = this.end + 1;
        sigma += Math.sqrt(ss/n - (s/n)**2);
      }
      this.scale.fill(weights[k] * sizes[k] / sigma, start, start + sizes[k]);
    }
    for (let i = 0; i < features.length; i++) features[i] *= this.scale[i % DIM];
  }

  private raise(take: Take) {
    const q = new Float32Array(15*4), turn = new Float32Array(4), back = new Float32Array(4), by = new Float32Array(15);
    for (const [j,,d] of RAISED) by[j] = d*Math.PI/180;
    by[6] = by[13] = by[3];
    for (let f = take.first; f <= take.last; f++) {
      const at = (j: number) => f*WIDTH+7+4*bones.indexOf(j);
      q.set(this.data.subarray(at(0),at(0)+4));
      for (const [j,p] of [[1,0],[2,1],[3,2],[4,3],[5,4],[6,3],[7,6],[13,3],[14,13]]) qmul(q,j*4,q,p*4,this.data,at(j));
      for (const [j,p] of RAISED) {
        qaxis(turn,0,1,0,0,by[j]-by[p]);
        qinvmul(back,0,q,p*4,turn,0); qmul(this.data,at(j),back,0,q,j*4);
      }
    }
  }

  sample(frame: number, pose: Pose, velocity: Flat) {
    const f = Math.floor(frame), a = f * WIDTH, b = Math.min(f+1, this.take[f].last) * WIDTH, t = frame-f;
    for (let j = 0; j < 3; j++) {
      pose.root[j] = mix(this.data[a+j], this.data[b+j], t);
      velocity[j] = mix(this.data[a+j+3], this.data[b+j+3], t);
    }
    for (let i = 0; i < bones.length; i++) {
      const j = 7 + 4*i;
      qblend(pose.local, bones[i]*4, this.data, a+j, this.data, b+j, t);
    }
    return this.data[(t < .5 ? a : b)+6];
  }

  // Enter a cyclic action on the matching foot, never on a fixed side.
  phase(frame: number, take: Take) {
    // From run to run at the same moment between two steps.
    const from = this.take[Math.floor(frame)], jog = this.clips.Jog_Loop;
    const left = frame >= jog.first && frame < jog.last ? LEFT.Jog_Loop : LEFT[from.name];
    const to = LEFT[take.name];
    if (left && to) {
      const long = left === LEFT.Jog_Loop ? jog.last-jog.first : from.last-from.first;
      const at = to+(frame-left)/long*(take.last-take.first);
      return at < take.first ? at+take.last-take.first : at >= take.last ? at-take.last+take.first : at;
    }
    const current = Math.floor(frame)*WIDTH+95;
    let best = take.first, cost = Infinity;
    for (let i = take.first; i < take.last; i++) {
      let d = 0;
      for (let j=0; j<12; j++) {
        const delta = this.data[i*WIDTH+95+j]-this.data[current+j];
        d += delta*delta*(j<6 ? 1 : .002);
      }
      if (d < cost) { best = i; cost = d; }
    }
    return best;
  }

  // The frame of a cycle at which this shoe has so much of its step behind it.
  at(take: Take, left: boolean, phase: number) {
    const long = take.last-take.first, f = LEFT[take.name]-take.first+(left ? 0 : long/2)-(1-phase)*long/2;
    return take.first+((f%long)+long)%long;
  }

  // The same from the feet as they were drawn. A turn or a stop leaves them
  // elsewhere than its recording, and the shoe that carries him must go on
  // carrying him in the stride that follows.
  enter(take: Take, pose: Pose, left: boolean, right: boolean, last = take.last) {
    const { p } = pose, d = this.data, down = (left ? 1 : 0)+(right ? 2 : 0);
    let best = take.first, cost = Infinity;
    for (let i = take.first; i < last; i++) {
      const a = i*WIDTH+95, wrong = (d[i*WIDTH+6]^down) & 3;
      const c = (d[a]-p[69])**2+(d[a+2]-p[71])**2+(d[a+3]-p[81])**2+(d[a+5]-p[83])**2+
        WRONG*((wrong & 1)+(wrong >> 1));
      if (c < cost) { best = i; cost = c; }
    }
    return best;
  }

  search(frame: number, query: Flat, walk: boolean) {
    const f = Math.floor(frame), features = this.features;
    let best = -1, cost = Infinity;
    const first = walk ? this.clips.FW.first : this.clips.ID.last+1;
    const end = walk ? this.clips.FW.last : this.end;
    if (f >= first && f <= end && f + 15 < this.take[f].last) {
      best = frame;
      cost = -3.5;
      for (let j = 0; j < DIM; j++) cost += (query[j] - features[f*DIM+j]) ** 2;
    }
    // The continuation already beat the lowest possible transition cost.
    if (cost <= 0) return frame;
    // Try the continuation before paying the cost of changing takes.
    for (let i = first; i <= end; i += 2) {
      if (i+15 >= this.take[i].last || (Math.abs(i-f) < 10 && cost < Infinity)) continue;
      let d = 0;
      for (let j = 15; j < DIM && d < cost; j++) d += (features[i*DIM+j] - query[j]) ** 2;
      for (let j = 0; j < 15 && d < cost; j++) d += (features[i*DIM+j] - query[j]) ** 2;
      if (d < cost) { best = i; cost = d; }
    }
    return best;
  }
}

export class Query {
  private q = new Float32Array(DIM);
  private v: [number, number, number] = [0,0,0];

  build(db: Database, frame: number, yaw: number, turn: number, vx: number, vz: number,
    wx: number, wz: number, aiming: boolean) {
    const { q, v } = this, c = Math.cos(yaw), s = Math.sin(yaw);
    const f = Math.floor(frame);
    for (let i = 0; i < 12; i++) q[i] = db.features[f*DIM+i] ?? db.data[f*WIDTH+95+i]*db.scale[i];
    q[12] = (v[0] = c*vx-s*vz) * db.scale[12];
    q[13] = 0;
    q[14] = (v[2] = s*vx+c*vz) * db.scale[14];
    // Predict on a copy with the actual deterministic drive, never on the capsule.
    // Neutral's fastest runs top out just below four metres a second.
    // Search in recording time, then apply the same ratio to playback.
    const rate = clamp(Math.hypot(vx,vz)/4.1, 1, 1.25);
    let x = 0, z = 0, a = 0;
    for (let k = 15; k < DIM; k += 4) {
      for (let i = 0; i < 5; i++) {
        drive(v, c*wx-s*wz, s*wx+c*wz, 1, 1/30, aiming);
        x += v[0]/(30*rate); z += v[2]/(30*rate);
      }
      a += clamp(turn-a, -.85, .85);
      q[k] = x*db.scale[k]; q[k+1] = z*db.scale[k+1];
      q[k+2] = Math.sin(a)*db.scale[k+2]; q[k+3] = Math.cos(a)*db.scale[k+3];
    }
    return q;
  }
}

export async function recordings() {
  if (typeof location === 'undefined' || new URLSearchParams(location.search).get('mover') === '2') return;
  return new Database(await fetchFile(new URL('./poses.bin', import.meta.url), r => r.arrayBuffer()));
}
