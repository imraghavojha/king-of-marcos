// Rest frame from SKELETON.md. Keep this small backup independent of installed packs.
import * as T from 'three/webgpu';
import type { Clip, MotionData } from './data.ts';
export const names = [
  'pelvis',
  'spine1',
  'spine2',
  'chest',
  'neck',
  'head',
  'clavL',
  'upperarmL',
  'forearmL',
  'handL',
  'fingAL',
  'fingBL',
  'thumbL',
  'clavR',
  'upperarmR',
  'forearmR',
  'handR',
  'fingAR',
  'fingBR',
  'thumbR',
  'thighL',
  'calfL',
  'footL',
  'toeL',
  'thighR',
  'calfR',
  'footR',
  'toeR',
  'eyeL',
  'eyeR',
  'propR',
  'propL',
  'skirtF',
  'skirtB',
  'skirtL',
  'skirtR',
  'cloak1',
  'cloak2',
  'cloak3',
  'loose',
];
const parents = [
  -1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 10, 9, 3, 13, 14, 15, 16, 17, 16, 0, 20, 21, 22, 0, 24, 25, 26, 5, 5, 16, 8, 0, 0, 0, 0, 3, 36, 37, 3,
];
export const rest = new Float32Array([
  0, 0.9476, -0.007, 0, 1.0356, 0.0254, 0, 1.1059, 0.0163, 0, 1.1669, 0.0273, 0, 1.5155, -0.0145, 0, 1.6112, -0.0461, -0.0233, 1.4392,
  -0.0271, -0.1887, 1.4098, -0.02, -0.3566, 1.2188, -0.0198, -0.4886, 1.0934, -0.206, -0.5373, 1.0367, -0.2826, -0.5441, 1.0138, -0.3007,
  -0.4906, 1.0873, -0.255, 0.0233, 1.4392, -0.0271, 0.1887, 1.4098, -0.02, 0.3566, 1.2188, -0.0198, 0.4886, 1.0934, -0.206, 0.5373,
  1.0367, -0.2826, 0.5441, 1.0138, -0.3007, 0.4906, 1.0873, -0.255, -0.1117, 0.9386, 0.0037, -0.1538, 0.5141, -0.0306, -0.1953, 0.0723,
  -0.0164, -0.1981, 0.0084, -0.1456, 0.1117, 0.9386, 0.0037, 0.1538, 0.5141, -0.0306, 0.1953, 0.0723, -0.0164, 0.1981, 0.0084, -0.1456,
  -0.0296, 1.6502, -0.1305, 0.0296, 1.6502, -0.1305, 0.5203, 1.0566, -0.2558, -0.4226, 1.1561, -0.1129, 0, 0.9676, -0.127, 0, 0.9676,
  0.113, -0.15, 0.9676, -0.007, 0.15, 0.9676, -0.007, 0, 1.3269, 0.1473, 0, 0.9469, 0.2273, 0, 0.5469, 0.2673, 0, 1.1669, 0.1773,
]);

export function backup(): MotionData {
  const list = ['idle_a', 'walk_a', 'run_a', 'cut_high', 'death_back'];
  const frames = new Uint32Array(32 * list.length * 64),
    raw = new Int16Array(frames.buffer),
    pos = new Float32Array(frames.buffer);
  const clip = new Map<string, Clip>();
  list.forEach((name, j) => {
    const moving = j === 1 || j === 2;
    const c: Clip = {
      name,
      anim: ['idle', 'walk', 'run', 'attackHigh', 'death'][j],
      layer: 'full',
      loop: j < 3,
      start: j * 32,
      count: 32,
      seconds: j === 4 ? 1.1 : 1,
      stride: moving ? (j === 1 ? 1.55 : 2.6) : 0,
    };
    clip.set(name, c);
    for (let i = 0; i < 32; i++) {
      const f = c.start + i,
        t = i / 31,
        a = moving ? Math.sin(t * Math.PI * 2) * (j === 1 ? 0.45 : 0.76) : 0;
      const q = new T.Quaternion(),
        e = new T.Euler();
      for (let b = 0; b < 30; b++) {
        const leg = b === 20 || b === 24,
          knee = b === 21 || b === 25,
          arm = b === 7 || b === 14,
          side = b === 20 || b === 21 || b === 7 ? 1 : -1;
        const pitch = leg
          ? a * side
          : knee
            ? -Math.max(0, -side * a)
            : arm
              ? 0.42 - side * a * 0.5 + (j === 3 && b === 14 ? 1.6 * Math.sin(Math.PI * t) : 0)
              : b === 0 && j === 4
                ? t * Math.PI * 0.5
                : 0;
        q.setFromEuler(e.set(pitch, 0, arm ? side * 0.61 : 0));
        const o = f * 128 + b * 4;
        raw[o] = q.x * 32767;
        raw[o + 1] = q.y * 32767;
        raw[o + 2] = q.z * 32767;
        raw[o + 3] = q.w * 32767;
      }
      pos[f * 64 + 61] = j === 4 ? -0.81 * t : 0.008 * Math.sin(t * Math.PI * 2);
    }
  });
  for (const name of ['death_spin', 'death_knees', 'death_side', 'death_sit', 'death_thrown']) clip.set(name, clip.get('death_back')!);
  for (const name of ['kneel', 'hit_front', 'hit_leg', 'hit_left', 'hit_right']) clip.set(name, clip.get('idle_a')!);
  for (const name of ['walk_b', 'walk_c', 'walk_d', 'walk_e', 'march', 'march_b', 'walk_limp']) clip.set(name, clip.get('walk_a')!);
  for (const name of ['run_b', 'run_c', 'run_d', 'run_e', 'flee_a', 'flee_b']) clip.set(name, clip.get('run_a')!);
  return { part: new Map(), clip, clips: [...clip.values()], frames, skeletons: [{ rest, parents }] };
}

export interface Model {
  p: number[];
  n: number[];
  j: number[];
  t: number[];
  i: number[];
}
export function simple(dst: Model, kit: number) {
  const add = (bone: string, tint: number, g: T.BufferGeometry, x: number, y: number, z: number) => {
    const offset = dst.j.length;
    g.translate(x, y, z);
    for (const i of g.index!.array) dst.i.push(offset + i);
    dst.p.push(...g.attributes.position.array);
    dst.n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) {
      dst.j.push(names.indexOf(bone));
      dst.t.push(tint);
    }
    g.dispose();
  };
  const oval = (bone: string, tint: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    add(bone, tint, new T.SphereGeometry(1, 9, 7).scale(w, h, d), x, y, z);
  oval('chest', 1, 0, 1.24, 0, 0.211, 0.324, 0.145);
  oval('neck', 6, 0, 1.5, 0, 0.076, 0.111, 0.076);
  oval('head', 6, 0, 1.635, -0.055, 0.092, 0.128, 0.102);
  oval('head', 7, 0, 1.58, -0.101, 0.081, 0.069, 0.065);
  oval('head', 5, 0, 1.719, -0.049, 0.123, 0.083, 0.132);
  add('head', 5, new T.CylinderGeometry(0.132, 0.157, 0.019, 12), 0, 1.681, -0.045);
  oval('pelvis', 4, 0, 0.944, 0, 0.202, 0.152, 0.136);
  add('pelvis', 1, new T.CylinderGeometry(0.18, 0.248, 0.34, 12).scale(1, 1, 0.73), 0, 0.897, 0);
  add('spine1', 4, new T.CylinderGeometry(0.196, 0.19, 0.065, 12).scale(1, 1, 0.77), 0, 1.044, 0);
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    for (const b of ['upperarm', 'forearm', 'thigh', 'calf']) {
      const index = names.indexOf(b + k),
        a = new T.Vector3().fromArray(rest, index * 3),
        end = new T.Vector3().fromArray(rest, (index + 1) * 3);
      const r = b === 'thigh' ? 0.095 : 0.069,
        center = a.clone().lerp(end, 0.5);
      const piece = new T.CylinderGeometry(r * 1.15, r * 0.79, a.distanceTo(end) + 0.051, 8);
      piece.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), end.sub(a).normalize()));
      add(b + k, b === 'upperarm' ? 1 : b === 'forearm' ? 5 : 4, piece, center.x, center.y, center.z);
    }
    oval('hand' + k, 4, s * 0.516, 1.061, -0.25, 0.062, 0.085, 0.071);
    oval('foot' + k, 4, s * 0.19, 0.068, -0.076, 0.075, 0.067, 0.145);
    oval('head', 7, s * 0.032, 1.647, -0.149, 0.017, 0.008, 0.01);
  }
  if (kit === 1) oval('propL', 1, -0.42, 1.15, -0.21, 0.306, 0.44, 0.059);
  add('propR', kit === 2 ? 4 : 5, new T.BoxGeometry(0.043, kit === 2 ? 2.32 : 0.86, 0.025), 0.52, 1.36, -0.26);
}
