import * as T from 'three/webgpu';
import type { Course } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import { B, type Motion as Bones } from '../characters/players/data.ts';
import { mix, qeuler, qturn, rotate, smooth } from '../characters/players/maths.ts';
import { Pose, Rig } from '../characters/players/skeleton.ts';
import type { Body } from './folk/body.ts';
import type { Motion } from './folk/data.ts';

// Somebody of the story pulls a player over an edge. One knee down at the edge, the other foot braced, his hand round the wrist of the one who
// hangs there, and he leans back on the pull. common.ts says who holds whom (`grip` in the snapshot). The wrist is read from the player's body as
// it is drawn in this very picture, so the two hands cannot come apart, however the two are moved. See tests/stage/hand.test.ts.

interface Help { player: number; /** Where the lip is, in the world. */ lip: Vec3; /** 0 while he only holds, then 0 to 1 while the other one comes up. */ part: number; /** Seconds since the simulation let go. */ gone: number; /** How far the body has taken the pose. */ k: number; asked: boolean }
const helps = new Map<string, Help>();
export const hands = { scene: null as T.Object3D | null, course: null as Course | null };
/** Every picture in which `key` holds a player. */
export function help(key: string, player: number, lip: Vec3, part: number) {
  const h = helps.get(key);
  if (h) Object.assign(h, { player, lip, part, gone: 0, asked: true });
  else helps.set(key, { player, lip, part, gone: 0, k: 0, asked: true });
}
export const helping = (key: string) => helps.has(key);
export const letGo = () => helps.clear();

const skin = new T.Matrix4(), inverse = new T.Matrix4(), spot = new T.Vector3(), lip = new T.Vector3(), q = new Float32Array(4), v = new Float32Array(3), pose = new Pose();
let rig: Rig | null = null;
const rigOf = (m: Motion) => (rig ??= new Rig({ parent: m.parent, rest: m.rest, clips: {}, frames: new Int16Array(0), tips: { pinkyL: end(m, 'L'), pinkyR: end(m, 'R') } } as unknown as Bones, {}));
/** The outer end of the knuckles: as far to that side of the middle finger as the first finger is to the other. */
function end(m: Motion, S: 'L' | 'R') { return [0, 1, 2].map((k) => 2 * m.rest[B[`fingA${S}`] * 3 + k] - m.rest[B[`indexA${S}`] * 3 + k]); }

/** The wrist of a player as he is drawn now, in the world. */
export function wristOf(id: number, rest: ArrayLike<number>, out: T.Vector3) {
  const body = hands.scene?.getObjectByName('player:' + id), mesh = body?.children.find((o) => (o as T.SkinnedMesh).isSkinnedMesh) as T.SkinnedMesh | undefined, m = mesh?.skeleton.boneMatrices;
  if (!body || !m) return false;
  body.updateWorldMatrix(true, false);
  out.fromArray(rest as number[], B.handL * 3).applyMatrix4(skin.fromArray(m, 16 * B.handL)).applyMatrix4(body.matrixWorld);
  return true;
}
/** Metres a foot has gone back when the body has gone `m`: it stands, and then it steps. */
const KNEE = 0.06, STEP = 0.5, foot = (m: number, ahead: number) => { const n = (m + ahead) / STEP, i = Math.floor(n); return STEP * (i + smooth(0.5, 1, n - i)); };
const lifted = (m: number, ahead: number) => { const n = (m + ahead) / STEP; return 0.06 * Math.sin(Math.PI * smooth(0.5, 1, n - Math.floor(n))); };

/** After the body has worked out its own pose. True while he has to be worked out in every picture. */
export function pull(key: string, body: Body, motion: Motion, world: T.Matrix4, speed: number, dt: number) {
  const h = helps.get(key);
  if (!h) return false;
  if (!h.asked) h.gone += dt;
  h.asked = false;
  // Up he is. A moment to breathe on his knee, unless the story calls him away.
  const backStep = key === 'person:lee' && h.gone > 0 && h.part > 0.85;
  const over = backStep || h.gone > 0.5 || (h.gone > 0 && speed > 0.5);
  h.k = over ? h.k - dt / (backStep ? 0.54 : 0.4) : Math.min(1, h.k + dt / 0.2);
  if (h.k <= 0 && !(backStep && h.gone < 1)) return helps.delete(key), false;
  const r = rigOf(motion), tall = body.tall, u = h.gone ? 1 : h.part, lean = smooth(0.05, 0.6, u), k = smooth(0, 1, h.k);
  inverse.copy(world).invert();
  const edge = lip.fromArray(h.lip).applyMatrix4(inverse).z / tall, holds = !h.gone && wristOf(h.player, motion.rest, spot), on = holds ? 1 - smooth(0.9, 1, u) : 0;
  if (holds) spot.applyMatrix4(inverse).divideScalar(tall);
  // The middle of his fist lies on the other one's wrist. His own wrist follows from it.
  qturn(q, 0, r.forward.L, r.fist.L, 0, mix(-1, -0.25, lean), mix(-0.1, -1, lean), 0.5, 0, -0.85);
  rotate(v, 0, q, 0, r.grip.L[0], r.grip.L[1], r.grip.L[2]);
  const x = spot.x - v[0], y = spot.y - v[1], z = spot.z - v[2], back = Math.max(0, -edge - 0.4 / tall), most = (r.length.upperL + r.length.foreL) * 0.955;
  const hip = edge + 0.36 + back + lean * 0.1, a = B.upperarmL * 3;
  const go = [0, 0, 0], trunk = (pitch: number) => {
    pose.root[0] = go[0]; pose.root[1] = mix(0.47, 0.53, lean) + go[1] - r.rest[1]; pose.root[2] = hip + go[2] - r.rest[2];
    qeuler(q, 0, 0, pitch * 0.7, 0); pose.local.set(q, 0); qeuler(q, 0, 0, pitch * 0.1, 0);
    for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(q, b * 4);
    r.solve(pose, 0, B.chest + 1); r.joint(pose, B.clavL); r.joint(pose, B.upperarmL);
    return Math.hypot(pose.p[a] - x, pose.p[a + 1] - y, pose.p[a + 2] - z);
  };
  pose.local.set(body.local);
  // He leans back as far as his arm lets him, and no further forward than he has to.
  let pitch = mix(-1.5, 0.25, lean);
  if (on > 0 && trunk(pitch) > most) {
    // The bend that brings his shoulder nearest to the wrist, and then as much of it as it takes. If even that is too far, the hips come along.
    let a0 = -2.15, a1 = pitch;
    for (let i = 0; i < 14; i++) { const m = (a1 - a0) / 3; if (trunk(a0 + m) < trunk(a1 - m)) a1 -= m; else a0 += m; }
    let far = (a0 + a1) / 2, near = pitch; const d = trunk(far), short = d - most;
    if (short > 0) { const w = (short / d) * on; go[0] = (x - pose.p[a]) * w; go[1] = (y - pose.p[a + 1]) * w; go[2] = (z - pose.p[a + 2]) * w; }
    else for (let i = 0; i < 12; i++) { const m = (near + far) / 2; if (trunk(m) > most) near = m; else far = m; }
    pitch = mix(pitch, far, on);
  }
  trunk(pitch);
  for (const S of ['R', 'L'] as const) {
    const s = S === 'L' ? -1 : 1, thigh = S === 'L' ? B.thighL : B.thighR, brace = S === 'R', ahead = brace ? 0.2 : 0;
    r.joint(pose, thigh);
    // The knee lies on the floor in front of the hip, however low that is, and the shin behind it. When the body goes back they follow in steps.
    const h = thigh * 3, low = pose.p[h + 1] - KNEE, reach = Math.sqrt(Math.max(0, r.length.thighL ** 2 - low * low)), shin = pose.p[h + 2] - back - reach + r.length.calfL * 0.99;
    r.reach(pose, thigh, thigh + 1, thigh + 2, 'leg', S, s * (brace ? 0.2 : 0.13), (brace ? 0.09 : 0.1) + lifted(back, ahead), (brace ? edge + 0.16 : shin) + foot(back, ahead) - foot(0, ahead), s * (brace ? 0.35 : 0.1), brace ? 0.8 : -low / Math.max(reach, 0.05), -1);
    qeuler(q, 0, -s * 0.15, brace ? 0 : -1.1, 0); r.place(pose, thigh + 2, q, 0); r.solve(pose, thigh + 2, thigh + 4);
  }
  // The other hand pushes on the raised knee.
  const knee = (B.thighR + 1) * 3; r.joint(pose, B.clavR); r.joint(pose, B.upperarmR);
  // The other hand is on his knee. While his shoulder is lower than that he leans on the edge with it, or it would point at the sky.
  const s0 = B.upperarmR * 3, up = smooth(-0.02, 0.22, pose.p[s0 + 1] - pose.p[knee + 1]), hipR = B.thighR * 3, rest = [mix(pose.p[s0] + (pose.p[s0] > 0 ? 0.12 : -0.12), pose.p[knee] + 0.02, up), mix(0.05, pose.p[knee + 1] + 0.1, up), mix(edge - 0.08, pose.p[knee + 2] + 0.05, up)];
  // It pushes, so its elbow is bent: when the knee gets too far away the hand slides up the thigh.
  const thigh = [0, 1, 2].map((c) => (pose.p[hipR + c] - pose.p[knee + c]) * up), room = (r.length.upperR + r.length.foreR) * 0.88;
  for (let i = 0; i < 12 && Math.hypot(rest[0] - pose.p[s0], rest[1] - pose.p[s0 + 1], rest[2] - pose.p[s0 + 2]) > room; i++) for (let c = 0; c < 3; c++) rest[c] += thigh[c] * 0.06;
  r.reach(pose, B.upperarmR, B.forearmR, B.handR, 'arm', 'R', rest[0], rest[1], rest[2], 1, mix(0.8, 0.1, up), mix(-0.5, 0.4, up));
  r.solve(pose, B.neck, B.head + 1); r.joint(pose, B.upperarmL);
  // Over the lip his elbow points out into the air, away from the concrete under it. Above it, it points to his side.
  const pole = [mix(-0.5, -1, lean), mix(0.2, -0.6, lean), mix(-1, 0.4, lean)] as const;
  const knees = (B.thighL + 1) * 3;
  r.reach(pose, B.upperarmL, B.forearmL, B.handL, 'arm', 'L', mix(pose.p[knees] - 0.04, x, on), mix(pose.p[knees + 1] + 0.2, y, on), mix(pose.p[knees + 2], z, on), ...pole);
  body.take(pose, k, () => {
    if (backStep) {
      // Stand on the tucked foot first. Bring the braced boot back under the hip,
      // then set down the other foot behind it where the standing pose takes over.
      const b = body as unknown as Pose, travel = Math.max(0, -edge * tall - 1.5);
      for (const S of ['L', 'R'] as const) {
        const left = S === 'L', thigh = left ? B.thighL : B.thighR, ankle = (thigh + 2) * 3;
        const step = left ? smooth(0.47, 0.85, h.gone) : smooth(0.2, 0.49, h.gone);
        // If the way back is blocked the feet stay under him.
        const away = left ? 0.25 + Math.min(0.62, travel * 1.35) : Math.min(0.38, travel * 2.4);
        const w = smooth(0, 0.12, h.gone) * (1 - smooth(0.83, 1, h.gone));
        const z = (mix(left ? 0.25 : -0.16, away, step) - travel) / tall;
        r.reach(b, thigh, thigh + 1, thigh + 2, 'leg', S, mix(b.p[ankle], left ? -0.13 : 0.17, w), mix(b.p[ankle + 1], 0.09 + 0.09 * Math.sin(Math.PI * step), w), mix(b.p[ankle + 2], z, w), left ? -0.12 : 0.2, 0.3, -1);
      }
    }
    if (on <= 0) return;
    const { p } = body as unknown as Pose, h0 = B.handL * 3;
    r.reach(body as unknown as Pose, B.upperarmL, B.forearmL, B.handL, 'arm', 'L', mix(p[h0], x, on), mix(p[h0 + 1], y, on), mix(p[h0 + 2], z, on), ...pole);
    qturn(q, 0, r.forward.L, r.fist.L, 0, mix(-1, -0.25, lean), mix(-0.1, -1, lean), 0.5, 0, -0.85);
    if (on > 0.5) r.place(body as unknown as Pose, B.handL, q, 0);
  });
  return true;
}
