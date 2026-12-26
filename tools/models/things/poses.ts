// The falcon in the poses the game puts it in, for looking at without the game: node --experimental-strip-types poses.ts <built folder> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { Bird } from '../../../src/client/combat/falcon.ts';
import { unpack } from '../../../src/client/stage/small.ts';

const [folder, out] = process.argv.slice(2), raw = gunzipSync(readFileSync(folder + '/falcon.bin'));
const shapes = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer).get('falcon')!, bird = new Bird(shapes, new T.MeshBasicMaterial(), 0);
const poses: Record<string, [Parameters<Bird['pose']>[0], number]> = {
  glide: [{ beat: 0, power: 0, fold: 0, strike: 0, pitch: 0.1 }, 0], up: [{ beat: 1.9, power: 1, fold: 0, strike: 0, pitch: 0.1 }, 0], down: [{ beat: 5, power: 1, fold: 0, strike: 0, pitch: 0.1 }, 0], rising: [{ beat: 0, power: 1, fold: 0, strike: 0, pitch: 0.1 }, 0],
  half: [{ beat: 0, power: 0, fold: 0.5, strike: 0, pitch: 0.7 }, 0], dive: [{ beat: 0, power: 0, fold: 1, strike: 0, pitch: 0.9 }, 0], strike: [{ beat: 1.2, power: 0.4, fold: 0, strike: 1, pitch: -0.5 }, 0], far: [{ beat: 1, power: 0.6, fold: 0, strike: 0, pitch: 0.1 }, 2], low: [{ beat: 0.4, power: 0.6, fold: 0, strike: 0, pitch: 0.1 }, 1],
};
const all: Record<string, unknown> = {}, v = new T.Vector3(), n = new T.Matrix4(), one = new T.Matrix4();
for (const [name, [pose, level]] of Object.entries(poses)) {
  bird.pose(pose); bird.mesh.geometry = shapes[level]; bird.mesh.rotation.set(pose.pitch, 0, 0, 'YXZ'); bird.mesh.updateMatrixWorld(true); bird.mesh.skeleton.update();
  const g = shapes[level].attributes, position: number[] = [], normal: number[] = [];
  for (let i = 0; i < g.position.count; i++) {
    v.fromBufferAttribute(g.position, i); bird.mesh.applyBoneTransform(i, v); v.applyMatrix4(bird.mesh.matrixWorld); position.push(...v.toArray());
    n.makeScale(0, 0, 0); for (let k = 0; k < 2; k++) { one.multiplyMatrices(bird.mesh.skeleton.bones[g.skinIndex.getComponent(i, k)].matrixWorld, bird.mesh.skeleton.boneInverses[g.skinIndex.getComponent(i, k)]); for (let j = 0; j < 16; j++) n.elements[j] += one.elements[j] * g.skinWeight.getComponent(i, k); }
    v.fromBufferAttribute(g.normal, i).transformDirection(n); normal.push(...v.toArray());
  }
  all[name] = { position, normal, uv: [...g.uv.array], color: [...g.color.array], finish: [...g.finish.array], index: [...shapes[level].index!.array] };
}
writeFileSync(out, JSON.stringify(all));
