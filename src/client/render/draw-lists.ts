import * as THREE from 'three/webgpu';
import type { Screen } from './screen.ts';
import type { Node } from './tsl.ts';

// Three builds and sorts both lists even when only one is drawn. Use the
// same classification as RenderList.push before projecting the mesh.
// Mixed material groups and occlusion queries need the full traversal.
export function filterPasses(renderer: THREE.WebGPURenderer, scene: THREE.Scene, main: THREE.Camera, screen: () => Pick<Screen, 'opaque' | 'over'> | null) {
  const pipeline = renderer.drawingPipeline, cull = pipeline.isCulled;
  pipeline.isCulled = function (o, camera) {
    if (camera === main && (!renderer.transparent || !renderer.opaque)) {
      const mat = (o as Node).material, target = renderer.getRenderTarget(), s = screen();
      if (s && (target === s.opaque || target === s.over) && mat && !Array.isArray(mat) && !(o as Node).occlusionTest) {
        const over = mat.transparent === true || mat.transmission > 0 || mat.transmissionNode?.isNode || mat.backdropNode?.isNode;
        if (over ? !renderer.transparent : !renderer.opaque) return true;
      }
    }
    // ShadowBaseNode also draws receivers in variance shadow maps.
    if ((scene.overrideMaterial as Node)?.isShadowPassMaterial && renderer.getRenderObjectFunction() && !o.castShadow &&
        !(o.receiveShadow && renderer.shadowMap.type === THREE.VSMShadowMap)) return true;
    return cull.call(this, o, camera);
  };
}
