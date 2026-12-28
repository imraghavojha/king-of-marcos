import * as THREE from 'three/webgpu';
import type { Node } from './tsl.ts';

/**
 * Shows one of every kind of thing while the title card still covers the screen.
 *
 * three.js writes and compiles a shader the first time a material meets a new kind of mesh or a new pass. In a fight that is a stutter:
 * 60 to 1,000 ms on a fast laptop, seconds on a slow one. So everything in the scene, hidden or not, sends a stand-in with the same
 * geometry and material through the real passes, shrunk to nothing. Things that only appear later are announced with `render.prepare()`.
 */
export class Parade {
  /** True until every kind has been drawn once and the title card is gone. */
  active = true;
  /** Kinds drawn so far, and shaders written since the title card opened. */
  shown = 0;
  private readonly seen = new Set<string>();
  private readonly queue: { twin: THREE.Object3D; kind: string }[] = [];
  /** Shapes their owners have thrown away while a stand-in was waiting. Ground lets go of its numbers once the chip has them, so drawing it again would find nothing. */
  private readonly gone = new WeakSet<THREE.BufferGeometry>();
  private readonly batches = new WeakMap<THREE.Object3D, THREE.InstancedMesh>();
  private readonly restore: (() => void)[] = [];
  private readonly group = new THREE.Group();
  private readonly scene: THREE.Scene;
  private rest = 0; private pace = 16; private started = 0;
  /** Shapes that are measured, and those that are with the chip or on their way. */
  private readonly measured = new WeakSet<THREE.BufferGeometry>(); private readonly carried = new WeakSet<THREE.BufferGeometry>();
  /** Takes a shape to the chip ahead of its first picture. False: it is there already, or this renderer cannot. Set by whoever draws. */
  send: (shape: THREE.BufferGeometry) => boolean = () => false;

  constructor(scene: THREE.Scene) { this.scene = scene; this.group.name = 'Parade'; this.group.matrixAutoUpdate = false; }

  /** Scene sweeps need one shader per layout. Explicit preparations also need every vertex and index buffer. */
  scan(root: THREE.Object3D): number {
    let found = 0;
    root.traverse((o) => {
      if (o.parent === this.group || !(o as THREE.Mesh).material) return;
      const shape = (o as THREE.Mesh).geometry;
      if (root !== this.scene && this.active && shape) shape.userData.warmGeometry = true;
      const kind = kindOf(o as THREE.Mesh);
      if (root === this.scene && this.active && shape) this.carry(o as THREE.Mesh);
      if (this.seen.has(kind)) return;
      // Made for none, so its list is empty, and one stand-in would ask the chip for more than there is. The next of its kind gets the chance.
      if ((o as THREE.InstancedMesh).isInstancedMesh && !(o as THREE.InstancedMesh).instanceMatrix.array.length) return;
      this.seen.add(kind);
      const twin = standIn(o as THREE.Mesh);
      if (twin) { this.add(twin, kind); found++; }
      // three.js adds the colours of instances when the first one is painted, and a mesh with colours has another shader. Nobody has
      // used this one yet, so it may still get them.
      const batch = o as THREE.InstancedMesh;
      if (twin && batch.isInstancedMesh && root !== this.scene && this.active && !batch.count && !batch.visible) this.batches.set(twin, batch);
      if (batch.isInstancedMesh && !batch.instanceColor && (!batch.count || !batch.visible)) {
        const painted = standIn(batch) as THREE.InstancedMesh; painted.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
        const also = kindOf(painted); if (!this.seen.has(also)) { this.seen.add(also); this.add(painted, also); found++; }
      }
    });
    return found;
  }

  /**
   * What stands around the player is there from the first picture, but three.js measures a shape and carries it to the chip when it first comes into view.
   * The first look over the shoulder brought forty megabytes of walls and skyline and measured every parked car, and that picture took 57 to 100 ms.
   * So it is done here. Measured is everything; carried only what is shown, for a piece of a later act may never come.
   */
  private carry(o: THREE.Mesh): void {
    const shape = o.geometry, place = shape.attributes.position as THREE.BufferAttribute | undefined;
    if (!place?.count || place.usage !== THREE.StaticDrawUsage) return;
    if (!this.measured.has(shape)) { this.measured.add(shape); if (!shape.boundingSphere) shape.computeBoundingSphere(); }
    if (this.carried.has(shape)) return;
    for (let p: THREE.Object3D | null = o; p && p !== this.scene; p = p.parent) if (!p.visible) return;
    this.carried.add(shape); this.send(shape);
  }

  private add(twin: THREE.Object3D, kind: string): void {
    this.queue.push({ twin, kind }); const shape = (twin as THREE.Mesh).geometry; if (!shape) return;
    const drop = (): void => { this.gone.add(shape); shape.removeEventListener('dispose', drop); }; shape.addEventListener('dispose', drop);
  }
  /** Before the passes of a frame: puts the next few stand-ins in the scene. False if there is nothing to show. */
  enter(): boolean {
    if (this.active && this.rest-- <= 0) { this.rest = 6; this.scan(this.scene); }
    if (!this.queue.length) return false;
    // Behind the title a frame may take a while. Later on it may not, so then they come one by one.
    for (const { twin, kind } of this.queue.splice(0, this.active ? this.pace : 1)) {
      // The next of its kind gets another chance.
      if (this.gone.has((twin as THREE.Mesh).geometry)) { this.seen.delete(kind); continue; }
      // Three also builds a node graph per batch. A stand-in alone leaves that work for the first visible frame.
      const batch = this.batches.get(twin);
      if (this.active && batch && !batch.count && !batch.visible && batch.parent && !batch.children.length) {
        const parent = batch.parent, at = parent.children.indexOf(batch), world = batch.matrixWorld.clone(), cull = batch.frustumCulled;
        batch.matrixWorld.copy(NOTHING); batch.visible = true; batch.count = 1; batch.frustumCulled = false;
        this.group.add(batch);
        this.restore.push(() => {
          batch.matrixWorld.copy(world); batch.visible = false; batch.count = 0; batch.frustumCulled = cull;
          parent.add(batch); parent.children.pop(); parent.children.splice(at, 0, batch);
        });
      } else this.group.add(twin);
      this.shown++;
    }
    this.scene.add(this.group); this.started = performance.now();
    return true;
  }
  leave(): void {
    const ms = performance.now() - this.started;
    // A slow machine draws every frame slowly, whatever is in it. Few and full frames get it to the game sooner than many small ones.
    this.pace = Math.min(64, Math.max(12, Math.round(this.pace * (ms > 500 ? 0.6 : ms < 250 ? 1.6 : 1))));
    this.scene.remove(this.group); this.group.clear();
    while (this.restore.length) this.restore.pop()!();
  }
  get waiting(): boolean { return this.queue.length > 0; }
}

/**
 * Behind the title card the graphics chip's programs are built side by side. three.js asks for them one at a time and the browser then builds
 * them one after the other when they are first drawn with, which on a first visit took a minute and a half. Things whose program is not
 * there yet are left out of the picture, which nobody sees.
 */
export class Forge {
  /** Programs still being built. */
  pending = 0;
  private stop: (() => void) | null = null;
  start(renderer: THREE.WebGPURenderer): void {
    const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean; createRenderPipeline(o: Node, promises: Promise<void>[] | null): void; draw(o: Node, info: unknown): void; get(o: object): { pipeline?: unknown } };
    if (!backend.isWebGPUBackend || this.stop) return;
    const { createRenderPipeline, draw } = backend;
    backend.createRenderPipeline = (o, promises) => {
      if (promises) { createRenderPipeline.call(backend, o, promises); return; }
      const made: Promise<void>[] = []; createRenderPipeline.call(backend, o, made);
      for (const p of made) { this.pending++; void p.finally(() => { this.pending--; }); }
    };
    backend.draw = (o, info) => { if (backend.get(o.pipeline).pipeline) draw.call(backend, o, info); };
    this.stop = () => { backend.createRenderPipeline = createRenderPipeline; backend.draw = draw; };
  }
  /** From here on every program is waited for where it is needed. Call it only when nothing is pending. */
  end(): void { this.stop?.(); this.stop = null; }
  /** Things whose program was only ordered in the middle of the game, for whoever looks for them. */
  readonly late: string[] = [];
  /**
   * While one plays. Now and then something is seen for the first time that the parade could not show, and a large program takes the chip up to two seconds,
   * in which the game stands still. So the ones for the picture itself are built beside it as well, and the thing appears when its program is there.
   * Shadows and the small passes are waited for as before: their programs are short, and what they draw is often kept.
   */
  meanwhile(renderer: THREE.WebGPURenderer): void {
    const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean; createRenderPipeline(o: Node, promises: Promise<void>[] | null): void; draw(o: Node, info: unknown): void; get(o: object): { pipeline?: unknown } };
    if (!backend.isWebGPUBackend || this.stop) return;
    const { createRenderPipeline, draw } = backend; let building = 0;
    backend.createRenderPipeline = (o, promises) => {
      if (promises || !((o.context?.textures?.length ?? 0) > 1)) { createRenderPipeline.call(backend, o, promises); return; }
      const made: Promise<void>[] = []; createRenderPipeline.call(backend, o, made);
      if (this.late.length < 64) this.late.push(nameOf(o));
      for (const p of made) {
        if (!building++) backend.draw = (thing, info) => { if (backend.get(thing.pipeline).pipeline) draw.call(backend, thing, info); };
        void p.finally(() => { if (!--building) backend.draw = draw; });
      }
    };
    this.stop = () => { backend.createRenderPipeline = createRenderPipeline; backend.draw = draw; };
  }
}
/** What it is and in what it hangs, from the inside out. */
function nameOf(o: Node): string {
  const names: string[] = []; for (let at = o.object; at && names.length < 6; at = at.parent) names.push(at.name || at.type);
  return `${names.join(' < ')} (${o.material?.name || o.material?.type})`;
}

/** three.js's own bookkeeping of shapes, so that a shape carried early is known, renewed and thrown away like any other. */
export function sender(renderer: THREE.WebGPURenderer): (shape: THREE.BufferGeometry) => boolean {
  const { _geometries: shapes, backend } = renderer as unknown as { _geometries?: { has(g: object): boolean; initGeometry(g: object): void; updateAttribute(a: object, type: number): void }; backend: { isWebGPUBackend?: boolean } };
  if (!backend.isWebGPUBackend || !shapes?.initGeometry || !shapes.updateAttribute) return () => false;
  return (shape) => {
    const all = Object.values(shape.attributes) as (THREE.BufferAttribute & { data?: { array: ArrayLike<number> }; isStorageBufferAttribute?: boolean; isStorageInstancedBufferAttribute?: boolean })[];
    // Numbers that are not there yet, or that a shader writes, are left to the first real picture.
    if (shapes.has(shape) || shape.index?.array.length === 0 || all.some((a) => !(a.data?.array ?? a.array)?.length || a.isStorageBufferAttribute || a.isStorageInstancedBufferAttribute)) return false;
    shapes.initGeometry(shape);
    for (const a of all) shapes.updateAttribute(a, 1);
    if (shape.index) shapes.updateAttribute(shape.index, 2);
    return true;
  };
}

/** Two meshes of one kind need the same shaders. */
function kindOf(o: THREE.Mesh): string {
  const m = o.material, any = o as unknown as Node, g = o.geometry as THREE.BufferGeometry | undefined;
  const layout = g ? Object.keys(g.attributes).sort().map((name) => { const a = g.attributes[name] as THREE.BufferAttribute; return `${name}${a.itemSize}${a.normalized ? 'n' : ''}${a.array?.constructor.name}`; }).join() : '';
  // Three sizes the matrix uniform array from capacity. A visible count of zero says nothing about that layout.
  const batch = any.isInstancedMesh ? (o as THREE.InstancedMesh) : null;
  return [(Array.isArray(m) ? m : [m]).map((x) => x.id).join('+'), layout, o.type, batch ? `i${batch.instanceMatrix.count}${batch.instanceColor ? 'c' : ''}` : '', any.isSkinnedMesh ? 's' : '', any.isBatchedMesh ? 'b' : '',
    g && (g.userData.warmGeometry || Object.keys(g.morphAttributes).length) ? g.id : '', o.receiveShadow ? 'r' : '', o.castShadow ? 'c' : '', o.layers.mask].join('|');
}

const NOTHING = new THREE.Matrix4().makeScale(0, 0, 0);

function standIn(o: THREE.Mesh): THREE.Object3D | null {
  const any = o as unknown as Node, m = o.material as THREE.Material;
  let twin: Node;
  // These carry their own lists of what to draw. They show themselves, and are in view from the start.
  if (any.isBatchedMesh || (!any.isInstancedMesh && any.count > 1)) return null;
  if (any.isInstancedMesh) {
    twin = new THREE.InstancedMesh(o.geometry, m, 1);
    twin.instanceMatrix = any.instanceMatrix; twin.instanceColor = any.instanceColor; twin.morphTexture = any.morphTexture; twin.count = 1;
  } else if (any.isSkinnedMesh) { twin = new THREE.SkinnedMesh(o.geometry, m); if (any.skeleton) twin.bind(any.skeleton, any.bindMatrix); }
  else if (any.isSprite) twin = new THREE.Sprite(m as unknown as THREE.SpriteMaterial);
  else if (any.isLineSegments) twin = new THREE.LineSegments(o.geometry, m);
  else if (any.isLine) twin = new THREE.Line(o.geometry, m);
  else if (any.isPoints) twin = new THREE.Points(o.geometry, m);
  else if (any.isMesh) twin = new THREE.Mesh(o.geometry, m);
  else return null;
  // Its owner has not said yet how many there are. The shader is made all the same, only nothing is drawn.
  const g = o.geometry as THREE.InstancedBufferGeometry | undefined;
  if (g?.isInstancedBufferGeometry && !Number.isFinite(g.instanceCount)) g.instanceCount = 0;
  if (any.morphTargetInfluences) { twin.morphTargetInfluences = any.morphTargetInfluences; twin.morphTargetDictionary = any.morphTargetDictionary; }
  twin.name = o.name; twin.userData = o.userData; twin.customDepthMaterial = any.customDepthMaterial;
  twin.castShadow = o.castShadow; twin.receiveShadow = o.receiveShadow; twin.layers.mask = o.layers.mask; twin.renderOrder = o.renderOrder;
  twin.frustumCulled = false; twin.matrixAutoUpdate = false; twin.matrix.copy(NOTHING); twin.matrixWorld.copy(NOTHING);
  return twin;
}
