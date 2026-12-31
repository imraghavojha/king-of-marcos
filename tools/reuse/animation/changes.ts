// The same keys on foot, ours and the cross fades of AnimationMixer: jolts of joints, shoes that slide, how soon the picture answers.
//   node --experimental-strip-types --no-warnings tools/reuse/animation/changes.ts [seconds of fade ...]     none: ours
import { stepMovement } from '../../../src/shared/movement.ts';
import { Button } from '../../../src/shared/types.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { Fade } from '../../../src/client/characters/reuse/fade.ts';
import { player } from './rig.ts';
type Key = [seconds: number, x: number, y: number, buttons: number, yawPerSecond: number];
const run = Button.sprint, aim = Button.aim, low = Button.crouch;
const COURSES: Record<string, Key[]> = {
  'walk, stop': [[0.6, 0, 0, 0, 0], [1.4, 0, 0.45, 0, 0], [1.2, 0, 0, 0, 0]], 'jog, stop': [[0.6, 0, 0, 0, 0], [1.6, 0, 1, 0, 0], [1.2, 0, 0, 0, 0]], 'jog, sprint, stop': [[0.6, 0, 0, 0, 0], [1, 0, 1, 0, 0], [1.6, 0, 1, run, 0], [1.4, 0, 0, 0, 0]],
  'jog, back at once': [[0.6, 0, 0, 0, 0], [1.4, 0, 1, 0, 0], [1.4, 0, -1, 0, 0], [0.8, 0, 0, 0, 0]], 'jog in a bend': [[0.6, 0, 0, 0, 0], [3, 0, 1, 0, 1.8], [0.8, 0, 0, 0, 0]], 'left, right': [[0.6, 0, 0, 0, 0], [0.8, -1, 0, 0, 0], [0.8, 1, 0, 0, 0], [0.8, -1, 0, 0, 0], [0.8, 0, 0, 0, 0]],
  'aim, step aside': [[0.6, 0, 0, aim, 0], [1.2, -1, 0, aim, 0], [1.2, 1, 0, aim, 0], [1.2, 0, -1, aim, 0], [0.8, 0, 0, aim, 0]], 'turn on the spot': [[0.6, 0, 0, 0, 0], [1.2, 0, 0, 0, 2.6], [1, 0, 0, 0, 0], [0.5, 0, 0, 0, -6], [1, 0, 0, 0, 0]], 'down, sneak, up': [[0.6, 0, 0, 0, 0], [0.8, 0, 0, low, 0], [1.4, 0, 1, low, 0], [1, 0, 0, 0, 0]],
};
const JOINTS = [B.pelvis, B.chest, B.head, B.handL, B.handR, B.calfL, B.calfR, B.footL, B.footR], CORE = [B.pelvis, B.chest, B.head];
function film(keys: Key[], fade: number | null, fps = 60) {
  const { a, s } = player(); if (fade !== null) a.mover!.fade = new Fade(fade); const slides: number[] = []; const from: (number[] | null)[] = [null, null]; let old = s.state.position, yaw = 0, tick = 0, t = 0, jolt = 0, core = 0, slip = 0, ms = 0, worst = '', n = 0, answer = Infinity; const was: Float32Array[] = []; let still: Float32Array | null = null, begin = 0;
  for (const [seconds, x, y, buttons, spin] of keys) { const end = t + seconds; if (!begin && (x || y)) { begin = t; still = was.at(-1)!; }
    while (t < end - 1e-6) {
      t += 1 / fps; while (tick < t * 30) { yaw += spin / 30; old = s.state.position; s.state = stepMovement(s.state, { seq: tick++, buttons, moveX: x, moveY: y, yaw, pitch: 0, weaponSlot: 0 }); }
      const k = 1 - (tick - t * 30); s.position = s.state.position.map((v, i) => old[i] + (v - old[i]) * Math.min(1, Math.max(0, k))) as typeof s.position; s.yaw = yaw - spin / 30 * (1 - k); s.zoom = buttons & aim ? 1 : 0;
      const t0 = performance.now(); a.update(1 / fps, s, null, null); ms += performance.now() - t0; n++;
      const c = Math.cos(a.yaw), i = Math.sin(a.yaw), { p } = a.pose, w = new Float32Array(84); for (let j = 0; j < 28; j++) { w[j * 3] = s.position[0] + c * p[j * 3] + i * p[j * 3 + 2]; w[j * 3 + 1] = s.position[1] + p[j * 3 + 1]; w[j * 3 + 2] = s.position[2] + c * p[j * 3 + 2] - i * p[j * 3]; }
      const o = was.at(-1), oo = was.at(-2); if (o && oo && t > 0.3) for (const j of JOINTS) { const d = Math.hypot(...[0, 1, 2].map((q) => w[j * 3 + q] - 2 * o[j * 3 + q] + oo[j * 3 + q])); if (d > jolt) { jolt = d; worst = `${t.toFixed(2)} s ${Object.entries(B).find(([, v]) => v === j)![0]}`; } if (CORE.includes(j)) core = Math.max(core, d); }
      if (still && answer === Infinity && JOINTS.some((j) => Math.hypot(w[j * 3] - still![j * 3], w[j * 3 + 1] - still![j * 3 + 1], w[j * 3 + 2] - still![j * 3 + 2]) > 0.03)) answer = t - begin;
      if (t > 0.3) for (const f of [0, 1]) { const j = (f ? B.toeR : B.toeL) * 3; if (a.going.down[f]) { from[f] ??= [w[j], w[j + 2], 0]; from[f]![2] = Math.max(from[f]![2], Math.hypot(w[j] - from[f]![0], w[j + 2] - from[f]![1])); } else if (from[f]) { slides.push(from[f]![2]); slip = Math.max(slip, from[f]![2]); from[f] = null; } }
      was.push(w); if (was.length > 3) was.shift();
    } }
  return { worst, jolt, core, slip, slides, answer, ms: ms / n };
}
const wants = process.argv.slice(2).map(Number); for (const fade of [null, ...wants]) {
  console.log(`${fade === null ? 'ours (inertialisation)' : `AnimationMixer, cross fade ${fade} s`}\ncourse              jolt cm/picture: any joint  trunk+head | worst slide of a planted toe cm, mean | answers after s | ms`); let all: number[] = [];
  for (const [name, keys] of Object.entries(COURSES)) { const r = film(keys, fade); all = all.concat(r.slides); console.log(`${name.padEnd(20)} ${(r.jolt * 100).toFixed(1).padStart(6)} ${(r.core * 100).toFixed(1).padStart(6)} | ${(r.slip * 100).toFixed(1).padStart(5)} ${(100 * r.slides.reduce((x, y) => x + y, 0) / Math.max(1, r.slides.length)).toFixed(2)} | ${Number.isFinite(r.answer) ? r.answer.toFixed(3) : '-'} | ${r.ms.toFixed(3)} | ${r.worst}`); }
}
