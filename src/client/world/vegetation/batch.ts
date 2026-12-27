import * as THREE from 'three/webgpu';
import type { Instances, PlantData, Variant } from './data.ts';
import type { Damage } from './damage.ts';
import { shared, type Node } from './materials.ts';
import type { Tier } from './tiers.ts';
import { Leafage, LOW } from './leafage.ts';

const FLOATS = 10, VIEWS = 10, CELL = 32;

/** Rows of `instances` sorted into square cells, for quick range and view tests. */
class Cells {
  start: number[] = []; end: number[] = []; box: number[] = [];
  private x = Infinity;
  private z = Infinity;
  private reach = 0;
  private candidates: number[] = [];
  /** The same eye is used by all shadow and colour views. An expanded
   * candidate set avoids revisiting the whole map for each pass. */
  within(x: number, z: number, radius: number) {
    if (Math.hypot(x - this.x, z - this.z) + radius <= this.reach) return this.candidates;
    this.x = x; this.z = z; this.reach = radius + 24;
    this.candidates.length = 0;
    const box = this.box;
    for (let c = 0; c < this.start.length; c++) {
      const o = c * 6, dx = Math.max(box[o] - x, 0, x - box[o + 3]), dz = Math.max(box[o + 2] - z, 0, z - box[o + 5]);
      if (dx*dx + dz*dz <= this.reach*this.reach) this.candidates.push(c);
    }
    return this.candidates;
  }
  constructor(data: Float32Array, from: number, to: number) {
    let key = '';
    for (let i = from; i < to; i++) {
      const x = data[i * 8], y = data[i * 8 + 1], z = data[i * 8 + 2], k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; let c = this.start.length - 1;
      if (k !== key) { key = k; this.start.push(i); this.end.push(i); this.box.push(x, y, z, x, y, z); c++; }
      this.end[c] = i + 1; const b = this.box, o = c * 6; b[o] = Math.min(b[o], x); b[o + 1] = Math.min(b[o + 1], y); b[o + 2] = Math.min(b[o + 2], z); b[o + 3] = Math.max(b[o + 3], x); b[o + 4] = Math.max(b[o + 4], y); b[o + 5] = Math.max(b[o + 5], z);
    }
  }
}

interface View { camera: THREE.Camera; index: number; stamp: number; frame: number; matrix: Float32Array; starts: Record<'bark' | 'leaf', Int32Array>; counts: Record<'bark' | 'leaf', Int32Array>; sizes: Record<'bark' | 'leaf', Int32Array>; draws: Record<'bark' | 'leaf', number>; from: Int32Array; size: Int32Array }

/** Metres from the middle to the stems or boughs of a tree at 1.6 m, measured in plants.bin. The others stand on one trunk. */
const WIDE: Record<string, number> = { crepe: 0.6, juniper: 0.9 };

/**
 * Draws every nearby plant with one draw per mesh level in use. Lists are rebuilt for each camera that looks at the scene,
 * so shadow cascades and reflections get their own. Every camera has its own stretch of the buffer, because three.js
 * records shadow passes while the main pass is still open.
 */
export class PlantBatch {
  readonly meshes: THREE.Mesh[] = [];
  readonly fallback: { mesh: THREE.Mesh; buffer: THREE.InstancedInterleavedBuffer; bucket: number; kind: 'bark' | 'leaf' }[] = [];
  readonly stats = { instances: 0, triangles: 0 };
  frame = 0; mainCamera: THREE.Camera | null = null;
  private readonly buffer: THREE.InstancedInterleavedBuffer; private readonly views: View[] = []; private readonly trees: Cells; private readonly low: Cells;
  private readonly capacity: number; private readonly picked: Int32Array; private readonly bucketOf: Int32Array; private readonly fades: Float32Array; private readonly modes: Uint8Array; private readonly fill: Int32Array;
  private readonly frustum = new THREE.Frustum(); private readonly m = new THREE.Matrix4(); private readonly sphere = new THREE.Sphere(); private readonly bounds = new THREE.Box3();
  /** Share of the full range at which small plants still show. */
  crowns = new Float32Array(0);
  private readonly sight: Float32Array;
  /** Trees that make room for the lens, by their row, and how far each has gone, 0 to 1. Only the player's own picture knows of it; the shadow stays. */
  readonly gone = new Map<number, number>();
  /** Trees whose trunk stands within `radius` of a place, and how wide they are at the height of a man's eyes: a crape myrtle stands on many stems that lean apart, a juniper has its boughs down there. */
  trunksNear(x: number, z: number, radius: number, visit: (row: number, trunk: number) => void): void {
    const { data } = this.instances, { box } = this.trees; for (const c of this.trees.within(x, z, radius)) if (x > box[c * 6] - radius && x < box[c * 6 + 3] + radius && z > box[c * 6 + 2] - radius && z < box[c * 6 + 5] + radius) for (let i = this.trees.start[c]; i < this.trees.end[c]; i++) { const r = i * 8; if (Math.hypot(data[r] - x, data[r + 2] - z) < radius && !this.damage.slotOf[i]) { const v = this.plants.variants[data[r + 7]]; visit(i, (WIDE[v.name] ?? v.trunk) * data[r + 4]); } }
  }
  /** Plants with leaves at the height of a lens, and whether it stands in them (2) or right beside them (1). */
  leavesNear(x: number, y: number, z: number, visit: (row: number, inside: 0 | 1 | 2) => void): void {
    const { data } = this.instances, { variants } = this.plants;
    for (const [cells, reach] of [[this.trees, 9], [this.low, 3]] as const) for (const c of cells.within(x, z, reach)) for (let i = cells.start[c]; i < cells.end[c]; i++) {
      const r = i * 8, size = data[r + 4], v = variants[data[r + 7]]; if (!(size > 0) || v.boundHeight < LOW || (cells === this.trees && this.damage.slotOf[i])) continue;
      // Leafage stores model-space rings. Undo the same crown lift used for drawing.
      const inv = this.crowns[i], height = y - data[r + 1];
      const away = Math.hypot(data[r] - x, data[r + 2] - z) / size;
      const high = (inv ? (height - 2.95) / (1 - 2.95 * inv) : height) / data[r + 5]; if (away > v.boundRadius + 1 || high < -0.5 || high > v.boundHeight + 1) continue; visit(i, this.leafage.at(data[r + 7], away, high));
    }
  }
  private readonly leafage: Leafage;
  private clock = 0; private keys = new Float64Array(1024); private readonly sorted = new Uint32Array(16384);
  private readonly plants: PlantData; private readonly instances: Instances; private readonly tier: Tier; private readonly damage: Damage;

  constructor(plants: PlantData, instances: Instances, tier: Tier, damage: Damage, materials: { bark: Node; leaf: Node }, webgpu: boolean) {
    this.leafage = new Leafage(plants.variants, plants.leaf.attributes.position.array, plants.leaf.index!.array);
    this.plants = plants; this.instances = instances; this.tier = tier; this.damage = damage;
    this.sight = Float32Array.from(plants.variants, (v) => Math.min(1, v.boundHeight < 0.2 ? 0.75 : 0.42 + v.boundHeight * 0.55));
    this.trees = new Cells(instances.data, 0, instances.trees); this.low = new Cells(instances.data, instances.trees, instances.count);
    this.capacity = 14000; this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(this.capacity * VIEWS * FLOATS), FLOATS); // Version and ranges are set by build(). Dynamic usage would upload the whole buffer again for the second mesh.
    this.picked = new Int32Array(this.capacity); this.bucketOf = new Int32Array(this.capacity); this.fades = new Float32Array(this.capacity); this.modes = new Uint8Array(this.capacity); this.fill = new Int32Array(plants.variants.length * 3 + 1);
    for (const kind of ['bark', 'leaf'] as const) {
      if (webgpu) {
        const g = plants[kind]; this.attach(g, this.buffer); const mesh = new THREE.Mesh(g, materials[kind]); this.prepare(mesh, kind); this.meshes.push(mesh);
      } else for (let b = 0; b < plants.variants.length * 3; b++) {
        const [start, count] = plants.variants[(b / 3) | 0].lods[b % 3][kind]; if (!count) continue;
        const g = new THREE.InstancedBufferGeometry(); for (const [name, a] of Object.entries(plants[kind].attributes)) g.setAttribute(name, a); g.setIndex(plants[kind].index); g.setDrawRange(start, count);
        const buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(1200 * FLOATS), FLOATS); this.attach(g, buffer); g.instanceCount = 0;
        const mesh = new THREE.Mesh(g, materials[kind]); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; this.fallback.push({ mesh, buffer, bucket: b, kind }); this.meshes.push(mesh);
      }
    }
    for (const f of this.fallback) f.mesh.onBeforeRender = (_r, _s, camera) => this.feed(f, camera);
  }

  private attach(g: THREE.BufferGeometry, buffer: THREE.InstancedInterleavedBuffer): void {
    g.setAttribute('place', new THREE.InterleavedBufferAttribute(buffer, 4, 0)); g.setAttribute('form', new THREE.InterleavedBufferAttribute(buffer, 4, 4)); g.setAttribute('extra', new THREE.InterleavedBufferAttribute(buffer, 2, 8));
  }

  /** three.js issues many instanced draws from one object only for its BatchedMesh, so this mesh presents the same draw lists. */
  private prepare(mesh: THREE.Mesh, kind: 'bark' | 'leaf'): void {
    const identity = new THREE.DataTexture(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 4, 1, THREE.RGBAFormat, THREE.FloatType); identity.needsUpdate = true;
    const zero = new THREE.DataTexture(new Uint32Array(1), 1, 1, THREE.RedIntegerFormat, THREE.UnsignedIntType); zero.needsUpdate = true;
    Object.assign(mesh, { isBatchedMesh: true, _updateDrawParameters() {}, perObjectFrustumCulled: false, sortObjects: false, _matricesTexture: identity, _previousMatricesTexture: identity, _indirectTexture: zero, _colorsTexture: null, _multiDrawBytesPerElement: 1, _multiDrawCount: 0,
      _multiDrawStarts: new Int32Array(1), _multiDrawCounts: new Int32Array(1), _mergedDrawStarts: new Int32Array(1), _mergedDrawCounts: new Int32Array(1), _mergedDrawInstanceCounts: new Int32Array(1), _mergedDrawCount: 0 });
    mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    mesh.onBeforeRender = (_r, _s, camera) => {
      const view = this.view(camera), b = mesh as Node;
      b._mergedDrawStarts = view.starts[kind]; b._mergedDrawCounts = view.counts[kind]; b._mergedDrawInstanceCounts = view.sizes[kind]; b._mergedDrawCount = view.draws[kind];
    };
  }

  private feed(f: PlantBatch['fallback'][number], camera: THREE.Camera): void {
    const view = this.view(camera), g = f.mesh.geometry as THREE.InstancedBufferGeometry, from = view.from[f.bucket] * FLOATS, n = Math.min(view.size[f.bucket], 1200);
    g.instanceCount = n; if (n) { (f.buffer.array as Float32Array).set((this.buffer.array as Float32Array).subarray(from, from + n * FLOATS)); f.buffer.needsUpdate = true; }
  }

  /**
   * WebGL2 needs one mesh per plant and level, some 300, and three.js spends time on each in every pass even if it is empty. Just before
   * three.js looks through the scene for a camera, this hides those that camera has none of.
   */
  sift(scene: THREE.Scene): void {
    if (!this.fallback.length) return;
    const before = scene.onBeforeRender;
    scene.onBeforeRender = (...a) => {
      before.apply(scene, a);
      const [renderer, , camera] = a as unknown as [THREE.WebGPURenderer, THREE.Scene, THREE.Camera];
      const wanted = renderer.opaque && this.fallback[0].mesh.layers.test(camera.layers), size = wanted ? this.view(camera).size : null;
      for (const f of this.fallback) f.mesh.visible = size !== null && size[f.bucket] > 0;
    };
  }

  private view(camera: THREE.Camera): View {
    let view = this.views.find((q) => q.camera === camera);
    if (!view) {
      if (this.views.length < VIEWS) { view = { camera, index: this.views.length, stamp: 0, frame: -1, matrix: new Float32Array(16), starts: {} as never, counts: {} as never, sizes: {} as never, draws: { bark: 0, leaf: 0 }, from: new Int32Array(this.plants.variants.length * 3), size: new Int32Array(this.plants.variants.length * 3) }; for (const k of ['bark', 'leaf'] as const) { const n = this.plants.variants.length * 3 + 1; view.starts[k] = new Int32Array(n); view.counts[k] = new Int32Array(n); view.sizes[k] = new Int32Array(n); } this.views.push(view); }
      else { view = this.views.reduce((a, b) => (a.stamp < b.stamp ? a : b)); view.camera = camera; view.frame = -1; }
    }
    view.stamp = ++this.clock;
    this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (view.frame === this.frame && this.m.elements.every((e, i) => Math.fround(e) === view.matrix[i])) return view;
    view.frame = this.frame; view.matrix.set(this.m.elements); this.build(view); return view;
  }

  /** Picked rows sorted by distance, so that what is in front is drawn first and hides the rest. */
  private nearFirst(n: number): Uint32Array {
    const { data } = this.instances, eye = shared.eye.value as THREE.Vector3; if (this.keys.length < n) this.keys = new Float64Array(n * 2);
    for (let j = 0; j < n; j++) { const r = this.picked[j] * 8; this.keys[j] = Math.round(Math.hypot(data[r] - eye.x, data[r + 2] - eye.z) * 8) * 16384 + j; }
    const keys = this.keys.subarray(0, n).sort(); for (let j = 0; j < n; j++) this.sorted[j] = keys[j] % 16384; return this.sorted;
  }

  private build(view: View): void {
    const { data } = this.instances, { variants } = this.plants, eye = shared.eye.value as THREE.Vector3, main = view.camera === this.mainCamera, shadow = !main && (view.camera as THREE.OrthographicCamera).isOrthographicCamera === true;
    const cam = view.camera as THREE.PerspectiveCamera; this.frustum.setFromProjectionMatrix(this.m, cam.coordinateSystem, (cam as Node).reversedDepth);
    const zoom = main ? Math.min(Math.max(0.577 / Math.tan((cam.fov * Math.PI) / 360 / (cam.zoom || 1)), 1), 3) : 1, [l0, l1, l2] = this.tier.lod.map((d) => d * zoom), [s0, s1] = this.tier.shadowLod;
    let n = 0; this.fill.fill(0);
    const put = (i: number, bucket: number, fade: number, mode = 0) => { if (n < this.capacity) { this.picked[n] = i; this.bucketOf[n] = bucket; this.fades[n] = fade; this.modes[n] = mode; n++; this.fill[bucket]++; } };
    const visit = (cells: Cells, range: number, tree: boolean) => {
      const reach = range * 1.06, { box } = cells;
      for (const c of cells.within(eye.x, eye.z, reach)) {
        const o = c * 6, dx = Math.max(box[o] - eye.x, 0, eye.x - box[o + 3]), dz = Math.max(box[o + 2] - eye.z, 0, eye.z - box[o + 5]); if (dx * dx + dz * dz > reach * reach) continue;
        const pad = tree ? 11 : 3; this.bounds.min.set(box[o] - pad, box[o + 1] - 2, box[o + 2] - pad); this.bounds.max.set(box[o + 3] + pad, box[o + 4] + (tree ? 34 : 6), box[o + 5] + pad); if (!this.frustum.intersectsBox(this.bounds)) continue;
        for (let i = cells.start[c]; i < cells.end[c]; i++) {
          const r = i * 8, vi = data[r + 7], variant: Variant = variants[vi], h = variant.boundHeight * data[r + 5]; if (tree && this.damage.slotOf[i]) continue;
          const d = Math.hypot(data[r] - eye.x, data[r + 1] + h * 0.4 - eye.y, data[r + 2] - eye.z); if (d > reach) continue;
          this.sphere.center.set(data[r], data[r + 1] + h * 0.5, data[r + 2]); this.sphere.radius = Math.hypot(h * 0.5, variant.boundRadius * data[r + 4]) + (tree ? 3 : 0.5); if (!this.frustum.intersectsSphere(this.sphere)) continue;
          const b = vi * 3; if (!tree && d > range * this.sight[vi]) continue;
          if (tree) {
            // Big trees hold their detail for longer than small ones.
            const e = d / Math.min(Math.max(h / 11, (variant.boundRadius * data[r + 4]) / 8, 0.7), 1.35);
            if (shadow) { if (d < l2 * 0.98) put(i, b + (e < s0 ? 0 : e < s1 ? 1 : 2), 1); continue; }
            const gone = main && this.gone.size ? this.gone.get(i) ?? 0 : 0; if (gone) { if (gone < 1) put(i, b, 1 - gone); continue; }
            const w0 = band(e, l0), w1 = band(e, l1), w2 = band(d, l2);
            if (w0 > 0) put(i, b, w0); if (w0 < 1 && w1 > 0) put(i, b + 1, w0 > 0 ? -w0 : w1); if (w1 < 1 && w2 > 0) put(i, b + 2, w1 > 0 ? -w1 : w2);
          } else {
            if (shadow) { if (variant.boundHeight > 0.3 && d < range * 0.55) put(i, b + (d < range * 0.11 ? 1 : 2), 1); continue; }
            const gone = main && this.gone.size ? this.gone.get(i) ?? 0 : 0; if (gone) { if (gone < 1) put(i, b, 1 - gone); continue; }
            const reach_ = range * this.sight[vi], near = band(d, reach_ * 0.2), mid = band(d, reach_ * 0.5), last = Math.min(Math.max((reach_ - d) / (reach_ * 0.22), 0), 1);
            if (near > 0) put(i, b, near); if (near < 1 && mid > 0) put(i, b + 1, near > 0 ? -near : mid); if (mid < 1 && last > 0) put(i, b + 2, mid > 0 ? -mid : last);
          }
        }
      }
    };
    visit(this.trees, l2, true); visit(this.low, this.tier.undergrowth * Math.min(zoom, 1.6), false);
    this.damage.forEachDrawn((i, mode, x, y, z, r, extraSlot) => {
      const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z); this.sphere.center.set(x, y, z); this.sphere.radius = r; if (d > 900 || !this.frustum.intersectsSphere(this.sphere)) return;
      put(i, data[i * 8 + 7] * 3 + (d < l0 ? 0 : d < l1 * 1.3 ? 1 : 2), 1, extraSlot + 1); void mode;
    });

    // Counting sort into buckets, then one draw per bucket.
    const base = this.capacity * view.index, out = this.buffer.array as Float32Array; let at = 0;
    for (const k of ['bark', 'leaf'] as const) { view.starts[k][0] = 0; view.counts[k][0] = 0; view.sizes[k][0] = base; view.draws[k] = 1; }
    let triangles = 0;
    for (let q = 0; q < variants.length * 3; q++) { // nearest level first, so close trees hide what is behind them
      const vi = q % variants.length, level = (q / variants.length) | 0, b = vi * 3 + level;
      const size = this.fill[b], start = at; at += size; this.fill[b] = start; view.from[b] = base + start; view.size[b] = size; if (!size) continue; const lod = variants[vi].lods[level];
      for (const k of ['bark', 'leaf'] as const) { const q = view.draws[k]++; view.starts[k][q] = lod[k][0]; view.counts[k][q] = lod[k][1]; view.sizes[k][q] = size; triangles += (lod[k][1] / 3) * size; }
    }
    const order = main ? this.nearFirst(n) : null;
    for (let q = 0; q < n; q++) {
      const j = order ? order[q] : q, i = this.picked[j] * 8, o = (base + this.fill[this.bucketOf[j]]++) * FLOATS;
      for (let e = 0; e < 7; e++) out[o + e] = data[i + e]; out[o + 7] = this.crowns[this.picked[j]] ?? 0; out[o + 8] = this.modes[j] ? this.modes[j] - 1 : 0; out[o + 9] = this.fades[j];
    }
    if (n) { this.buffer.addUpdateRange(base * FLOATS, n * FLOATS); this.buffer.needsUpdate = true; }
    if (main) { this.stats.instances = n; this.stats.triangles = triangles; }
  }
}

/** 1 well inside the distance, 0 well outside, with a short overlap where both levels are drawn. */
function band(d: number, limit: number): number { return Math.min(Math.max((limit * 1.05 - d) / (limit * 0.1), 0), 1); }
