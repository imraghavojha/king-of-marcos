import * as T from 'three/webgpu';
import { Layer } from './shadows.ts';

interface Casters {
  camera: T.PerspectiveCamera;
  matrix: T.Matrix4;
  blocker?: T.Mesh;
  poses?: { id: number; geometry: number; vertices: number; positionVersion: number; indices: number; indexVersion: number; material: number; version: number; world: T.Matrix4 }[];
}

// Only plain solid meshes have a complete description in their geometry
// and world matrix. Animated masks, custom vertices and draws stay live.
function rigid(m: T.Mesh) {
  const mat = m.material as T.NodeMaterial & T.MeshStandardMaterial, g = m.geometry;
  return !(m as T.SkinnedMesh).isSkinnedMesh && !(m as T.InstancedMesh).isInstancedMesh &&
    !(m as T.BatchedMesh).isBatchedMesh && !(g as T.InstancedBufferGeometry).isInstancedBufferGeometry &&
    !m.morphTargetInfluences && !Array.isArray(mat) && mat.visible && !mat.transparent && !mat.alphaTest &&
    !mat.positionNode && !mat.castShadowPositionNode && !mat.maskNode && !mat.maskShadowNode &&
    !mat.castShadowNode && !mat.vertexNode && !mat.displacementMap &&
    m.onBeforeRender === T.Object3D.prototype.onBeforeRender && m.onBeforeShadow === T.Object3D.prototype.onBeforeShadow &&
    g.drawRange.start === 0 && g.drawRange.count === Infinity && g.attributes.position instanceof T.BufferAttribute;
}

const moving = 1 << Layer.dynamic | 1 << Layer.shadowOnly;

/** A slot can keep the completed map only after a clean frame without
 * moving casters. The first frame after a person leaves still has to erase
 * their silhouette. Unknown, procedural and animated casters veto reuse. */
export class LampCasters {
  private readonly view = new T.Frustum();
  private readonly candidates: T.Mesh[] = [];
  private ready = false;
  private readonly collect = (o: T.Object3D) => {
    const m = o as T.Mesh;
    if (m.isMesh && m.castShadow && (m.layers.mask & moving) && !m.userData.sunOnly) this.candidates.push(m);
  };

  begin() { this.ready = false; this.candidates.length = 0; }

  private reaches(m: T.Mesh) {
    if ((m as T.InstancedMesh).isInstancedMesh && !(m as T.InstancedMesh).count) return false;
    // Three tests this same sphere. Do not guess at the extent of a
    // procedural mesh whose own callback decides what the light sees.
    return !m.frustumCulled || this.view.intersectsObject(m);
  }

  quiet(scene: T.Scene, slot: Casters) {
    this.view.setFromProjectionMatrix(slot.matrix, slot.camera.coordinateSystem, slot.camera.reversedDepth);
    // Most lamps see the same moving person on consecutive frames.
    // Try them first without walking the scene.
    const last = slot.blocker;
    if (last?.castShadow && (last.layers.mask & moving) && this.reaches(last)) {
      let parent: T.Object3D | null = last;
      while (parent && parent !== scene && parent.visible) parent = parent.parent;
      if (parent === scene) return false;
    }
    if (!this.ready) { scene.traverseVisible(this.collect); this.ready = true; }
    const poses = slot.poses ??= [];
    let n = 0, same = true;
    for (const m of this.candidates) {
      if (!this.reaches(m)) continue;
      if (!rigid(m)) { slot.blocker = m; return false; }
      const g = m.geometry, mat = m.material as T.Material;
      const p = poses[n++] ??= { id: -1, geometry: -1, vertices: -1, positionVersion: -1, indices: -1, indexVersion: -1, material: -1, version: -1, world: new T.Matrix4() };
      const positions = g.attributes.position as T.BufferAttribute, indices = g.index?.id ?? -1, version = g.index?.version ?? -1;
      if (p.id === m.id && p.geometry === g.id && p.vertices === positions.id && p.positionVersion === positions.version &&
          p.indices === indices && p.indexVersion === version &&
          p.material === mat.id && p.version === mat.version && p.world.equals(m.matrixWorld)) continue;
      same = false;
      p.id = m.id; p.geometry = g.id; p.vertices = positions.id; p.positionVersion = positions.version;
      p.indices = indices; p.indexVersion = version;
      p.material = mat.id; p.version = mat.version; p.world.copy(m.matrixWorld);
    }
    slot.blocker = undefined;
    if (n !== poses.length) { poses.length = n; return false; }
    return same;
  }
}
