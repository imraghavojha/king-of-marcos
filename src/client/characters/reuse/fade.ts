// An experiment, not the game: docs/audit/reuse-animation.md. Loaded only for `?fade=<seconds>`.
// AnimationMixer of three.js (MIT) plays the recordings of the mover and leads one over into the next with its own cross fade, instead of mover/inertial.ts.
// Which recording plays and from where stays the choice of mover/index.ts: only the change is on trial.
import { AnimationClip, AnimationMixer, Bone, LoopRepeat, QuaternionKeyframeTrack, VectorKeyframeTrack, type AnimationAction } from 'three/webgpu';
import { B } from '../players/data.ts';
import type { Pose } from '../players/skeleton.ts';
import { bones, type Database, type Take } from '../mover/database.ts';

const clips = new WeakMap<Database, Map<Take, AnimationClip>>(), WIDTH = 122;
function clipOf(db: Database, take: Take) {
  let all = clips.get(db); if (!all) clips.set(db, (all = new Map())); let c = all.get(take); if (c) return c;
  const n = take.last - take.first + 1, times = Float32Array.from({ length: n }, (_, i) => i / 30), tracks = [], root = new Float32Array(n * 3);
  for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) root[f * 3 + k] = db.data[(take.first + f) * WIDTH + k]; tracks.push(new VectorKeyframeTrack('b0.position', times, root));
  bones.forEach((bone, i) => { const v = new Float32Array(n * 4); for (let f = 0; f < n; f++) for (let k = 0; k < 4; k++) v[f * 4 + k] = db.data[(take.first + f) * WIDTH + 7 + i * 4 + k]; tracks.push(new QuaternionKeyframeTrack(`b${bone}.quaternion`, times, v)); });
  all.set(take, (c = new AnimationClip(take.name, n / 30, tracks))); return c;
}

export class Fade {
  private readonly root = new Bone(); private readonly all: Bone[]; private readonly mixer: AnimationMixer; private readonly seconds: number; private now: AnimationAction | null = null; private take: Take | null = null;
  /** Two of each, so that a recording can fade into another place of itself. */
  private readonly actions = new Map<Take, [AnimationAction, AnimationAction]>();
  constructor(seconds: number) { this.seconds = seconds; this.all = Array.from({ length: 28 }, (_, i) => { const b = new Bone(); b.name = `b${i}`; this.root.add(b); return b; }); this.mixer = new AnimationMixer(this.root); }
  reset() { this.mixer.stopAllAction(); this.now = null; this.take = null; }
  step(dt: number, db: Database, frame: number, changed: boolean, rate: number, pose: Pose) {
    const take = db.take[Math.floor(frame)];
    if (!this.now || changed || take !== this.take) {
      let pair = this.actions.get(take); if (!pair) { const c = clipOf(db, take); this.actions.set(take, (pair = [this.mixer.clipAction(c), this.mixer.clipAction(c.clone())])); }
      const old = this.now, next = old === pair[0] ? pair[1] : pair[0]; next.reset(); next.setLoop(LoopRepeat, Infinity); next.play(); next.time = (frame - take.first) / 30 - dt * rate; if (old && this.seconds > 0) next.crossFadeFrom(old, this.seconds, false); else if (old) old.stop(); this.now = next; this.take = take;
    }
    this.now.setEffectiveTimeScale(rate); this.now.time = Math.max(0, (frame - take.first) / 30 - dt * rate); this.mixer.update(dt);
    for (const i of bones) this.all[i].quaternion.toArray(pose.local, i * 4); this.all[B.pelvis].position.toArray(pose.root);
  }
}
