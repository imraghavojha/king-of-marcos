/**
 * Loads the weapon files in assets/built/weapons. Written for src/client/combat to import or copy: it returns the same
 * group per weapon that loadModels() returned, with the same part and socket names.
 */
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface PartMotion {
  /** Unit direction of travel, or the axis to turn about. Model space. */
  axis?: [number, number, number];
  /** Point the part turns about. Model space. Not called pivot, which three.js applies by itself. */
  hinge?: [number, number, number];
  travel?: number;
  /** Degrees at full stroke. */
  angle?: number;
}

export function weaponLoader(renderer: T.WebGPURenderer, transcoderPath: string) {
  const ktx2 = new KTX2Loader().setTranscoderPath(transcoderPath).detectSupport(renderer);
  const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
  return {
    async parse(data: ArrayBuffer, id: string) {
      const gltf = await loader.parseAsync(data, '');
      const root = new T.Group();
      root.name = id;
      root.add(...gltf.scene.children);
      root.traverse((node) => {
        const mesh = node as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
        if (!mesh.isMesh) return;
        const glass = mesh.material.transparent;
        mesh.castShadow = !glass;
        mesh.receiveShadow = true;
        for (const map of [mesh.material.map, mesh.material.normalMap, mesh.material.roughnessMap]) if (map) map.anisotropy = 8;
      });
      setLevel(root, 0);
      return root;
    },
    dispose: () => ktx2.dispose(),
  };
}

/** 0 hero, 1 a few metres away, 2 across the street, 3 on the ground or in other hands (one draw). Missing levels use the next one down. */
export function setLevel(root: T.Object3D, level: number) {
  const carried = root.getObjectByName('carried');
  if (carried) carried.visible = level >= 3;
  for (const part of root.children) {
    if (!('part' in part.userData)) continue;
    const levels = part.children.filter((c) => /_\d$/.test(c.name));
    const pick = level >= 3 ? undefined : levels.find((c) => Number(c.name.slice(-1)) >= level) ?? levels.at(-1);
    for (const c of levels) c.visible = c === pick;
  }
}

const move = new T.Vector3(), about = new T.Vector3();

/** Put a part at a fraction of its stroke, sliding along or turning about its own pivot. */
export function setPart(root: T.Object3D, name: string, slide: number, swing = 0) {
  const part = root.getObjectByName(name), m = part?.userData as PartMotion | undefined;
  if (!part || !m?.axis) return;
  move.fromArray(m.axis);
  part.position.set(0, 0, 0);
  part.quaternion.identity();
  if (m.angle && m.hinge) {
    part.quaternion.setFromAxisAngle(move, swing * T.MathUtils.degToRad(m.angle));
    about.fromArray(m.hinge);
    part.position.copy(about).sub(about.applyQuaternion(part.quaternion));
  }
  if (m.travel) part.position.addScaledVector(move.fromArray(m.axis).normalize(), slide * m.travel);
}
