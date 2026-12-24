import * as T from 'three/webgpu';
import { surface } from '../render/api.ts';
import data from './company.json' with { type: 'json' };

export type Pose = keyof typeof data.clips;
type Part = keyof typeof data.pieces;
type Outfit = [
  head: Part,
  hair: Part,
  shirt: number,
  denim: number,
  skin: number,
  width: number,
  height: number,
  ...kit: Part[],
];
const cast: Record<string, Outfit> = {
  neighbour: ['head_14', 'hair_short', 0xa44a39, 0x384655, 0xb07857, 0.94, 0.94],
  student: ['head_08', 'hair_cropped', 0xdeaa52, 0x444c52, 0x79513b, 0.9, 1.02],
  roommate: ['head_13', 'hair_long', 0x55767a, 0x35495e, 0xbf8562, 0.86, 0.92],
  prisoner: ['head_00', 'hair_short', 0x989182, 0x3c4453, 0xd49878, 0.95, 0.99],
  // Eight people who were on the road, or at work, or walking a dog when the army came.
  held0: ['head_04', 'hair_receding', 0x3d4a3a, 0x2b2c30, 0xb98463, 1.06, 0.98, 'feet_boots'],
  held1: ['head_13', 'hair_long', 0x6a3230, 0x23252b, 0xc49272, 0.84, 0.91],
  held2: ['head_08', 'hair_cropped', 0x27303c, 0x4a4338, 0x6b442f, 0.98, 1.04, 'feet_boots'],
  held3: ['head_14', 'hair_short', 0xa9a294, 0x3a3029, 0xa8714f, 0.92, 0.94, 'over_apron'],
  held4: ['head_11', 'hair_receding', 0x4d3b2a, 0x31353d, 0xc08b69, 1.12, 1.01, 'hands_leather'],
  held5: ['head_13', 'hair_cropped', 0x35495e, 0x54493c, 0x8a5a3e, 0.86, 0.95],
  held6: ['head_00', 'hair_long', 0x57503f, 0x26282d, 0xcd9a7c, 0.9, 0.99, 'feet_boots'],
  held7: ['head_04', 'hair_short', 0x5e2f22, 0x3b4148, 0x7d5139, 0.99, 0.96],
  mechanic: ['head_11', 'hair_cropped', 0x385474, 0x485566, 0xb98462, 1.08, 0.99, 'feet_boots', 'hands_leather'],
  owner: ['head_04', 'hair_receding', 0x586447, 0x574639, 0xcf9473, 0.93, 0.97, 'feet_boots', 'beard_short'],
  cook: ['head_14', 'hair_cropped', 0xddd6c8, 0x34343a, 0xb27f61, 1.04, 0.95, 'over_apron'],
};

export const roles = Object.keys(cast);

const cloth = surface(new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.83 }), {
  porosity: 0.93,
  puddles: 0,
});
const geometries = new Map<string, T.BufferGeometry>();
let source: ArrayBuffer;
export async function wardrobe(bytes?: ArrayBuffer) {
  if (source) return;
  if (!bytes) {
    const response = await fetch(new URL('./company.bin.gz', import.meta.url));
    if (!response.ok) throw Error('Stage wardrobe unavailable');
    bytes = await response.arrayBuffer();
  }
  source =
    new Uint8Array(bytes)[0] === 31
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      : bytes;
}
function geometry(role: string) {
  const cached = geometries.get(role);
  if (cached) return cached;
  const [head, hair, shirt, pants, hands, , , ...kit] = cast[role];
  const parts: Part[] = [head, hair, 'legs_hose', ...kit];
  parts.push('over_hoodie', 'arms_hoodie');
  if (!parts.includes('feet_boots')) parts.push('feet_shoes');
  if (!parts.includes('hands_leather')) parts.push('hands_bare');
  const g = new T.BufferGeometry(),
    pos: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    skin: number[] = [],
    weights: number[] = [],
    index: number[] = [],
    mouth: number[] = [];
  const tint = new T.Color(),
    n = new T.Vector3(),
    bytes = new Uint8Array(source),
    view = new DataView(source);
  for (const part of parts) {
    const [start, count, offset, num] = data.pieces[part],
      base = pos.length / 3;
    for (const i of new Uint16Array(source, offset, num)) index.push(base + i);
    for (let i = 0; i < count; i++) {
      const p = start + i * 24,
        mat = bytes[p + 11];
      for (let j = 0; j < 3; j++) {
        let x = (view.getUint16(p + 2 * j, true) / 65535 - 0.5) * 6.5536;
        // Looser trouser cut over the ankle and calf.
        if (part === 'legs_hose' && j !== 1) x += 0.012 * (j === 0 ? Math.sign(x) * 0.5 : Math.sign(x + 0.018));
        pos.push(x);
        mouth.push((view.getInt8(p + 21 + j) * 0.04) / 128);
      }
      const x = bytes[p + 6] / 127.5 - 1,
        y = bytes[p + 7] / 127.5 - 1,
        z = 1 - Math.abs(x) - Math.abs(y);
      n.set(z < 0 ? Math.sign(x) * (1 - Math.abs(y)) : x, z < 0 ? Math.sign(y) * (1 - Math.abs(x)) : y, z).normalize();
      normal.push(n.x, n.y, n.z);
      for (let j = 0; j < 4; j++) {
        skin.push(bytes[p + 12 + j]);
        weights.push(bytes[p + 16 + j]);
      }
      if ((mat === 0 || mat === 16) && part === head)
        tint.setRGB(bytes[p + 8] / 255, bytes[p + 9] / 255, bytes[p + 10] / 255, T.SRGBColorSpace);
      else
        tint.set(
          mat === 0
            ? hands
            : mat === 9
              ? role === 'owner'
                ? 0xa39c8c
                : 0x3b302b
              : part === 'legs_hose'
                ? pants
                : part === 'over_apron'
                  ? 0xe0ceb0
                  : mat === 13
                    ? 0xd8ae5a
                    : mat === 7
                      ? 0x49362c
                      : mat === 2 || mat === 3 || mat === 1
                        ? 0x727373
                        : mat === 10
                          ? 0xe2d9c8
                          : shirt,
        );
      tint.multiplyScalar(0.45 + (0.55 * bytes[p + 20]) / 255);
      color.push(tint.r, tint.g, tint.b);
    }
  }
  g.setIndex(index);
  for (const [k, v] of Object.entries({ position: pos, normal, color }))
    g.setAttribute(k, new T.Float32BufferAttribute(v, 3));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4));
  g.setAttribute('skinWeight', new T.Uint8BufferAttribute(weights, 4, true));
  g.morphTargetsRelative = true;
  g.morphAttributes.position = [new T.Float32BufferAttribute(mouth, 3)];
  geometries.set(role, g);
  return g;
}

const q = new T.Quaternion(),
  target = new T.Quaternion(),
  pelvis = new T.Vector3();
export function performer(name: string) {
  const role = cast[name] ? name : 'student';
  const bones = data.parents.map(() => new T.Bone());
  data.parents.forEach((p, i) => {
    bones[i].position.fromArray(data.joints[i]);
    if (p >= 0) bones[p].add(bones[i]);
  });
  const mesh = new T.SkinnedMesh(geometry(role), cloth);
  mesh.add(bones[0]);
  mesh.bind(new T.Skeleton(bones));
  const [, , , , , width, height] = cast[role];
  mesh.scale.set(width, height, width);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.23);
  const stride = 3 + 4 * bones.length;
  let last = '',
    frame = -1,
    blendUntil = -1,
    keys: Int16Array;
  return {
    mesh,
    animate(clip: Pose, time: number, talk: boolean, carried = false, fall = 0) {
      if (carried) {
        const sway = 0.061 * Math.sin(time * 4.5);
        if (last !== 'draped') {
          for (const bone of bones) bone.quaternion.identity();
          bones[0].position.set(0, 0, 0);
          mesh.boundingSphere!.center.set(0, -0.25, -0.2);
          bones[0].rotation.x = -0.71;
          bones[1].rotation.x = -0.56;
          bones[2].rotation.x = -0.32;
          bones[4].rotation.x = -0.57;
          bones[5].rotation.y = 0.47;
          bones[21].rotation.x = bones[25].rotation.x = -0.46;
          last = 'draped';
        }
        bones[3].rotation.x = -0.165 + sway * 0.35;
        for (const side of [-1, 1]) {
          const i = side < 0 ? 7 : 14;
          bones[i].rotation.set(1.76 + sway, 0, -side * 0.74, 'XYZ');
          bones[i + 1].rotation.set(-0.39, 0.62 * side, 0);
          bones[side < 0 ? 20 : 24].rotation.x = 0.93 + side * 0.09 + sway;
        }
        return;
      }
      if (last === 'draped') {
        last = '';
        mesh.boundingSphere!.center.set(0, 0.9, 0);
      }

      mesh.morphTargetInfluences![0] = talk ? 0.52 + 0.44 * Math.sin(29 * time) : 0;
      const f = Math.floor(time * 30);
      if (last === clip && frame === f) return;
      if (last !== clip) {
        if (last) blendUntil = f + 5;
        keys = new Int16Array(source, data.clips[clip], stride * 12);
        last = clip;
      }
      const mix = f >= blendUntil ? 1 : Math.min(1, (f - frame + 1) / (blendUntil - f + 1));
      frame = f;
      const speed =
        clip === 'run'
          ? 1.44
          : clip === 'walk' || clip === 'carry'
            ? 1.02
            : clip === 'wait' || clip === 'sit'
              ? 0.26
              : 0.59;
      const at = (time * speed * 12) % 12,
        k = Math.floor(at),
        t = at - k;
      const a = k * stride,
        b = ((k + 1) % 12) * stride;
      pelvis
        .set(
          (1 - t) * keys[a] + t * keys[b],
          (1 - t) * keys[a + 1] + t * keys[b + 1],
          (1 - t) * keys[a + 2] + t * keys[b + 2],
        )
        .multiplyScalar(1 / 30000);
      bones[0].position.lerp(pelvis, mix);
      for (let i = 0, j = 3; i < bones.length; i++, j += 4) {
        target
          .fromArray(keys, a + j)
          .normalize()
          .slerp(q.fromArray(keys, b + j).normalize(), t);
        bones[i].quaternion.slerp(target, mix);
        if (fall) {
          const bend = Math.sin(fall * Math.PI);
          if (i === 7 || i === 14) bones[i].rotateZ((i === 7 ? 1 : -1) * (0.41 * fall + 0.7 * bend));
          if (i === 20 || i === 24) bones[i].rotateX(0.54 * bend);
          if (i === 21 || i === 25) bones[i].rotateX(-1.13 * bend);
          if (i === 3) bones[i].rotateX(-0.37 * bend);
          if (i === 5) bones[i].rotateY(0.38 * fall);
        } else if (clip === 'wait' || clip === 'sit' || clip === 'hide') {
          if (i === 3) bones[i].rotateX(0.019 * Math.sin(time * 2.38));
          if (i === 5) bones[i].rotateY(0.11 * Math.sin(time * 1.2) + 0.062 * Math.sin(time * 2.7));
          if (i === 0) bones[i].rotateZ(0.016 * Math.sin(time * 1.37));
        }
      }
    },
  };
}
