import type * as THREE from 'three/webgpu';

type Renderer = THREE.WebGPURenderer;
type Project = Renderer['drawingPipeline']['project'];
interface Item {
  object: THREE.Object3D;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  group: THREE.BufferGeometry['groups'][number] | null;
  groupOrder: number;
  z: number;
  clippingContext: unknown;
}
interface List {
  transparent: Item[];
  transparentDoublePass: Item[];
  lightsArray: THREE.Light[];
  pushLight(light: THREE.Light): void;
  bundles: unknown[];
  occlusionQueryCount: number;
}

/** Opaque and transparent share a lens, layers and a scene. Save the
 * transparent items before the renderer sorts the opaque ones. Its own
 * list may be reset and its item storage recycled between the two draws. */
export class OverList {
  private readonly items: Item[] = [];
  private readonly lights: THREE.Light[] = [];
  private ready = false;
  collecting = false;

  opaque(renderer: Renderer, scene: THREE.Scene, camera: THREE.Camera, reuse: boolean): void {
    this.ready = false;
    if (!reuse) { renderer.render(scene, camera); return; }
    const pipeline = renderer.drawingPipeline, project = pipeline.project;
    const capture: Project = (root, eye, order, raw, clip) => {
      pipeline.project = project;
      if (root !== scene || eye !== camera) return project.call(pipeline, root, eye, order, raw, clip);
      this.collecting = true;
      try { project.call(pipeline, root, eye, order, raw, clip); } finally { this.collecting = false; }
      const list = raw as List;
      if (list.bundles.length || list.occlusionQueryCount || list.transparent.some(t => t.clippingContext !== clip)) return;
      let n = 0;
      for (const t of list.transparent) {
        const item = this.items[n++] ??= { ...t };
        item.object = t.object; item.geometry = t.geometry; item.material = t.material;
        item.group = t.group; item.groupOrder = t.groupOrder;
        item.z = eye.reversedDepth ? -t.z : t.z;
      }
      this.items.length = n;
      this.lights.length = 0;
      for (const light of list.lightsArray) this.lights.push(light);
      list.transparent.length = list.transparentDoublePass.length = 0;
      this.ready = true;
    };
    pipeline.project = capture;
    try { renderer.render(scene, camera); } finally { pipeline.project = project; }
  }

  transparent(renderer: Renderer, scene: THREE.Scene, camera: THREE.Camera, changed: boolean): void {
    const reuse = this.ready && !changed;
    this.ready = false;
    if (!reuse) { renderer.render(scene, camera); return; }
    const pipeline = renderer.drawingPipeline, project = pipeline.project;
    pipeline.project = (root, eye, order, raw, clip) => {
      pipeline.project = project;
      if (root !== scene || eye !== camera) return project.call(pipeline, root, eye, order, raw, clip);
      for (const light of this.lights) (raw as List).pushLight(light);
      for (const t of this.items) pipeline.pushRenderItem(raw, t.object, t.geometry, t.material, t.groupOrder, t.z, t.group, clip);
    };
    try { renderer.render(scene, camera); } finally { pipeline.project = project; }
  }
}
