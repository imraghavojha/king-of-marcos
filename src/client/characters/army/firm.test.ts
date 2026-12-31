// Clips that cut a man in half with the floor: the squat had its knees 15 cm in the ground, a fallen man one thigh 35 cm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Sample, quaternions, vectors } from './rig.ts';
import { settleClips } from './firm.ts';
import { Vector3 } from 'three/webgpu';
import type { Clip, MotionData } from './data.ts';

const dir = new URL('../../../../assets/built/characters/army/', import.meta.url), skip = !existsSync(new URL('motion.json', dir));
function pack() {
  const motion = JSON.parse(readFileSync(new URL('motion.json', dir), 'utf8')), f = readFileSync(new URL('motion.bin', dir));
  const words = new Uint32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength));
  return { frames: words, clips: motion.clips as Clip[], skeletons: motion.skeletons.map((s: { parents: number[]; rest: number[][] }) => ({ parents: s.parents, rest: Float32Array.from(s.rest.flat()) })) } as unknown as MotionData;
}
/** Joints and what is halfway between two of them, with half of how thick he is there. */
const PARTS: [string, number, number, number][] = [['hips', 0, 0, .1], ['thigh', 20, 21, .07], ['thigh', 24, 25, .07], ['knee', 21, 21, .055], ['knee', 25, 25, .055], ['shin', 21, 22, .045], ['shin', 25, 26, .045],
  ['toe', 23, 23, .006], ['toe', 27, 27, .006], ['elbow', 8, 8, .045], ['elbow', 15, 15, .045], ['hand', 9, 9, .03], ['hand', 16, 16, .03]];
const sample = new Sample(), p = vectors(), q = quaternions(), v = new Vector3();
function measure(data: MotionData, clip: Clip) {
  const { frames: f, skeletons: [{ parents, rest }] } = data, raw = new Int16Array(f.buffer), pos = new Float32Array(f.buffer), before = vectors();
  let deep = 0, where = '', step = 0, end = 0, ends = '';
  for (let n = 0; n < clip.count; n++) {
    sample.set(clip, clip.loop ? n / clip.count : n / (clip.count - 1));
    sample.hips(p[0], pos).add(v.fromArray(rest, 0)); sample.joint(q[0], raw, 0);
    for (let i = 1; i < 28; i++) { const a = parents[i]; sample.joint(q[i], raw, i).premultiply(q[a]); p[i].fromArray(rest, 3 * i).sub(v.fromArray(rest, 3 * a)).applyQuaternion(q[a]).add(p[a]); }
    for (const [name, a, b, thick] of PARTS) {
      const d = thick - (p[a].y + p[b].y) / 2;
      if (d > deep) { deep = d; where = `${name} at picture ${n}`; }
      if (n === clip.count - 1 && d > end) { end = d; ends = name; }
    }
    // The tip of his toes: 7.5 cm before their joint.
    for (const t of [23, 27]) { const d = .006 - p[t].y - v.set(0, 0, -.075).applyQuaternion(q[t]).y; if (d > deep) { deep = d; where = `tip of the toes at picture ${n}`; } if (n === clip.count - 1 && d > end) { end = d; ends = 'tip of the toes'; } }
    if (n) for (let i = 0; i < 28; i++) step = Math.max(step, p[i].distanceTo(before[i]));
    p.forEach((a, i) => before[i].copy(a));
  }
  return { deep, where, step, end, ends };
}

test('no clip puts a part of him into the ground, and none of them jumps for it', { skip }, () => {
  const raw = pack(), data = pack(); settleClips(data);
  let worst = 0;
  for (const clip of data.clips) {
    // These hang from an edge or sit on one, with their legs below it.
    if (clip.skeleton || clip.layer === 'arms' || /^(life_ledge|life_ledge_b|life_upLedge|climb)$/.test(clip.name)) continue;
    const was = measure(raw, clip), now = measure(data, clip), falls = clip.anim === 'death' || clip.anim === 'knockdown';
    worst = Math.max(worst, was.deep);
    // Somebody who falls may touch the floor with a knee before he lies on it. He does not stay in it.
    if (falls) assert.ok(now.end < .025, `${clip.name}: his ${now.ends} lies ${(100 * now.end).toFixed(1)} cm deep`);
    else assert.ok(now.deep < .035, `${clip.name}: ${now.where} ${(100 * now.deep).toFixed(1)} cm deep`);
    assert.ok(now.step < was.step + .03, `${clip.name}: a joint goes ${(100 * now.step).toFixed(1)} cm in one picture, ${(100 * was.step).toFixed(1)} as it was keyed`);
  }
  assert.ok(worst > .3, 'the pack still needs it');
});

test('a second time, or a clip that stands well, changes nothing', { skip }, () => {
  const raw = pack(), data = pack(); settleClips(data);
  const once = data.frames.slice(); settleClips(data);
  assert.deepEqual(data.frames, once);
  // The walks were in this list with all their joints. Measured with the tips of the toes, those are 2 to 7 cm in the ground when he pushes off
  // (walk_b 7.0, run_b 4.1): there the toes bend now, and everything else has to be as it was recorded.
  const TOES = [23, 27];
  for (const name of ['idle_a', 'walk_a', 'run_a', 'guard_a']) {
    const c = data.clips.find((c) => c.name === name)!, walks = c.stride !== undefined && c.stride !== 0;
    for (let n = c.start; n < c.start + c.count; n++) for (let w = 0; w < 64; w++) {
      if (walks && TOES.includes(w >> 1)) continue;
      assert.equal(data.frames[n * 64 + w], raw.frames[n * 64 + w], `${name}, picture ${n - c.start}, word ${w}`);
    }
  }
});
