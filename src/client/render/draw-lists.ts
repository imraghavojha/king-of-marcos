import { OverList } from './over-list.ts';
import * as THREE from 'three/webgpu';
import type { Screen } from './screen.ts';
import type { Node } from './tsl.ts';

// Three builds and sorts both lists even when only one is drawn. Use the
// same classification as RenderList.push before projecting the mesh.
// Mixed material groups and occlusion queries need the full traversal.
export function filterPasses(renderer: THREE.WebGPURenderer, scene: THREE.Scene, main: THREE.Camera, screen: () => Pick<Screen, 'opaque' | 'over'> | null) {
  const overList = new OverList(), prepared = new WeakSet<THREE.Object3D>();
  const shadowPrepared = new WeakSet<THREE.Object3D>();
  const pipeline = renderer.drawingPipeline, cull = pipeline.isCulled;
  pipeline.isCulled = function (o, camera) {
    // Empty rubble batches can have trimming callbacks but never acquire
    // instances in a draw. Keep the initial upload for each kind of pass.
    if (o.userData.trimDebris && (o as THREE.InstancedMesh).count === 0 && !(o as Node).occlusionTest) {
      const warm = overList.collecting && camera === main ? prepared
        : (scene.overrideMaterial as Node)?.isShadowPassMaterial && renderer.getRenderObjectFunction() ? shadowPrepared : null;
      if (warm?.has(o)) return true;
      warm?.add(o);
    }
    // Vehicle shadow batches have instances only for an orthographic lens.
    if (o.userData.sunOnly && (camera as THREE.PerspectiveCamera).isPerspectiveCamera &&
        ((overList.collecting && camera === main) || (scene.overrideMaterial as Node)?.isShadowPassMaterial)) return true;
    // The WebGPU backend checks the instance count only after updating every
    // binding. Keep the first submission to warm its pipeline and buffers.
    // A camera-dependent batch can still fill itself in onBeforeRender.
    if (overList.collecting && camera === main && !o.frustumCulled && (o as THREE.InstancedMesh).isInstancedMesh &&
        (o as THREE.InstancedMesh).count === 0 && !(o as Node).occlusionTest &&
        o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && o.onAfterRender === THREE.Object3D.prototype.onAfterRender) {
      if (prepared.has(o)) return true;
      prepared.add(o);
    }
    if (camera === main && !overList.collecting && (!renderer.transparent || !renderer.opaque)) {
      const mat = (o as Node).material, target = renderer.getRenderTarget(), s = screen();
      if (s && (target === s.opaque || target === s.over) && mat && !Array.isArray(mat) && !(o as Node).occlusionTest) {
        const over = mat.transparent === true || mat.transmission > 0 || mat.transmissionNode?.isNode || mat.backdropNode?.isNode;
        if (over ? !renderer.transparent : !renderer.opaque) return true;
      }
    }
    // ShadowBaseNode also draws receivers in variance shadow maps.
    if ((scene.overrideMaterial as Node)?.isShadowPassMaterial && renderer.getRenderObjectFunction() && !o.castShadow &&
        !(o.receiveShadow && renderer.shadowMap.type === THREE.VSMShadowMap)) return true;
    if (camera.userData.sunCore?.contains(o)) return true;
    return cull.call(this, o, camera);
  };
  return overList;
}

// The sun and lamps only write nearest depth. Sorting also projects the
// centre of every surviving caster for each camera, even with one material.
export function depthOnly(renderer: Pick<THREE.WebGPURenderer, 'sortObjects'>, draw: () => void): void {
  const sort = renderer.sortObjects;
  renderer.sortObjects = false;
  try { draw(); } finally { renderer.sortObjects = sort; }
}
