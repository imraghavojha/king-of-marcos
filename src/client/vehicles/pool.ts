import { HALF } from '../core/near.ts';
import * as THREE from 'three/webgpu';
import { Layer, render } from '../render/api.ts';
import { slice, type Library, type Model } from './library.ts';
import { GOES, LIVE, materials, shadeMaterial, STILL, type Look } from './material.ts';

export interface Reach { /** Metres at which each level gives way to the next, for a 60 degree lens. The last is where cars stop. */ parked: number[]; hero: number[]; /** First level that uses the plain surface. */ plain: number }
export const REACH: Record<'lean' | 'low' | 'medium' | 'high', Reach> = {
  lean: { parked: [0, 4, 12, 32, 220], hero: [0, 9, 22, 60, 500], plain: 2 },
  low: { parked: [0, 6.5, 18, 48, 260], hero: [0, 16, 40, 110, 600], plain: 2 },
  medium: { parked: [0, 14, 38, 110, 650], hero: [0, 24, 60, 160, 900], plain: 3 },
  high: { parked: [5.5, 19, 52, 140, 900], hero: [13, 32, 80, 200, 1200], plain: 3 },
};

interface Draw { solid?: THREE.Material | THREE.Material[]; mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; slots: THREE.InstancedBufferAttribute; count: number }
interface Batch { model: Model; open: Draw[]; clear: Draw[]; shadow: Draw; fixed?: Draw; members: number[]; /** Those of them that are anywhere near, and for how many pictures, for which lens and from where that holds. */ near: number[]; stale: number; lens: number; at: THREE.Vector3 }

/** The baker puts the cut-out decals last. If any face breaks that rule,
 * keep the original material on this entire level. Return an index count. */
export function bodyIndices(model: Model, [start, count]: [number, number], decal: number): number {
  if (decal < 0) return 0;
  const index = model.index32.array, info = model.attributes.info.array;
  let body = count;
  for (let i = 0; i < count; i++) {
    if (info[index[start + i] * 4] === decal) {
      if (body === count) body = i;
    } else if (body < count) return 0;
  }
  return body % 3 ? 0 : body;
}

/** Many vehicles that share one table of rows. Draws each model once per distance level. */
export class Pool {
  readonly group = new THREE.Group();
  readonly data: Float32Array; readonly texture: THREE.DataTexture;
  readonly width: number;
  readonly buffer?: THREE.StorageBufferAttribute;
  /** Rows left on the GPU unchanged, including all part matrices and their previous poses. */
  readonly resting = new Set<number>();
  /** Model per row, or null when the row is free. */
  readonly models: (Model | null)[];
  /** Centre and radius of each vehicle, for culling. */
  readonly spheres: Float32Array;
  shown = 0; triangles = 0;
  /** Rows that make room for the lens, and how far each has gone, 0 to 1. One that drives takes its shadow with it; the shadows of parked ones are drawn once and kept, so theirs stay. */
  readonly gone = new Map<number, number>();
  private readonly look: Look; private readonly batches = new Map<Model, Batch>(); private readonly free: number[] = [];
  private readonly far: Float32Array; private readonly coarse: Uint8Array;
  private readonly frustum = new THREE.Frustum(); private readonly matrix = new THREE.Matrix4(); private readonly sphere = new THREE.Sphere();
  private readonly under: { mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; slots: THREE.InstancedBufferAttribute; size: THREE.InstancedBufferAttribute };
  private readonly live: boolean; private readonly reach: Reach; private readonly library: Library;

  constructor(library: Library, capacity: number, live: boolean, tier: keyof typeof REACH) {
    this.library = library; this.live = live; this.reach = REACH[tier]; this.width = live ? LIVE.width : STILL.width;
    this.data = new Float32Array(this.width * 4 * capacity); this.models = Array(capacity).fill(null); this.spheres = new Float32Array(capacity * 4); this.far = new Float32Array(capacity); this.coarse = new Uint8Array(capacity);
    this.texture = new THREE.DataTexture(this.data, this.width, capacity, THREE.RGBAFormat, THREE.FloatType); this.texture.name = live ? 'Vehicles' : 'Parked cars'; this.texture.needsUpdate = true;
    for (let i = capacity - 1; i >= 0; i--) this.free.push(i);
    if (live && tier !== 'lean') this.buffer = new THREE.StorageBufferAttribute(this.data, 4);
    this.look = materials(library, this.texture, live, tier === 'low' || tier === 'lean', this.buffer); this.group.name = this.texture.name;
    const geometry = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), slots = new THREE.InstancedBufferAttribute(new Float32Array(200), 1), size = new THREE.InstancedBufferAttribute(new Float32Array(800), 4);
    geometry.index = quad.index; geometry.setAttribute('position', quad.attributes.position); geometry.setAttribute('normal', quad.attributes.normal); geometry.setAttribute('slot', slots); geometry.setAttribute('under', size); geometry.instanceCount = 0;
    const mesh = new THREE.Mesh(geometry, shadeMaterial(this.texture, live, this.buffer)); mesh.frustumCulled = false; mesh.renderOrder = -3; mesh.name = 'Shade under cars'; this.group.add(mesh);
    this.under = { mesh, geometry, slots, size };
  }

  take(name: string): number {
    const model = this.library.models.get(name);
    if (!model) return -1;
    const row = this.free.pop();
    if (row === undefined) return -1;
    this.models[row] = model; this.data.fill(0, row * this.width * 4, (row + 1) * this.width * 4);
    let batch = this.batches.get(model);
    if (!batch) this.batches.set(model, batch = this.prepare(model));
    batch.members.push(row); batch.stale = 0;
    return row;
  }
  release(row: number): void {
    const model = this.models[row]; if (!model) return;
    const batch = this.batches.get(model)!, { members } = batch; members.splice(members.indexOf(row), 1); batch.stale = 0;
    this.setRest(row, false); this.coarse[row] = 0; this.models[row] = null; this.free.push(row);
  }
  clear(): void { this.models.forEach((m, i) => { if (m) this.release(i); }); }

  /** Only shadow membership changes. The colour, glass, marks and contact shade passes
   * still use a single instance list each, so that waking never doubles or drops a car. */
  setRest(row: number, rest: boolean): void {
    if (rest === this.resting.has(row)) return;
    const batch = this.batches.get(this.models[row]!)!;
    if (rest) this.resting.add(row); else this.resting.delete(row);
    if (batch.fixed) batch.fixed.mesh.visible = batch.members.some(i => this.resting.has(i));
    render.staticChanged(this.ball(row).getBoundingBox(new THREE.Box3()));
  }

  /** Keep pending ranges until Three consumes them. A car can go to sleep out of sight
   * before the first draw of the batch, or wake again while another one moves. */
  upload(): void {
    const { buffer, models, resting } = this;
    if (!buffer) { if (models.some((m, i) => m && !resting.has(i))) this.texture.needsUpdate = true; return; }
    const size = 4 * this.width;
    let dirty = false;
    for (let i = 0; i < models.length; i++) {
      if (!models[i] || resting.has(i)) continue;
      dirty = true;
      if (!buffer.updateRanges.some(r => r.start === i * size)) buffer.addUpdateRange(i * size, size);
    }
    if (dirty) buffer.needsUpdate = true;
  }

  private prepare(model: Model): Batch {
    const draw = (range: [number, number], material: THREE.Material, order: number): Draw => {
      const slots = new THREE.InstancedBufferAttribute(new Float32Array(16), 1); slots.setUsage(THREE.DynamicDrawUsage);
      const geometry = slice(model, range, slots), mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = order; mesh.receiveShadow = true; mesh.visible = false; mesh.name = `${model.name} ${range[1] / 3}`;
      if (!this.live) mesh.layers.set(Layer.fixed);
      this.group.add(mesh);
      return { mesh, geometry, slots, count: 0 };
    };
    const batch: Batch = { model, open: [], clear: [], members: [], near: [], stale: 0, lens: 0, at: new THREE.Vector3(), shadow: draw(model.shadow, this.look.shadow, 0) };
    model.lods.forEach(([open, clear], i) => {
      if (i < model.first) return;
      batch.open[i] = draw(open, i >= this.reach.plain ? this.look.far : this.look.open, Math.min(0, i - 4)); // near cars first, they hide the rest
      if (this.reach === REACH.high && i < this.reach.plain && model.name !== 'glassBoat') {
        const d = batch.open[i], count = bodyIndices(model, open, this.library.materials.indexOf('decal'));
        if (count === open[1]) d.solid = this.look.body;
        else if (count) {
          d.geometry.addGroup(open[0], count, 0);
          d.geometry.addGroup(open[0] + count, open[1] - count, 1);
          d.solid = [this.look.body, this.look.open];
        }
        if (d.solid) d.mesh.material = d.solid;
      }
      if (clear[1]) batch.clear[i] = draw(clear, this.look.clear, 10);
    });
    // Each map asks for the cars in its own frustum. Moving and fixed casters use
    // separate slots because both passes may run during the same picture.
    const cast = (shadow: Draw, fixed: boolean) => {
      shadow.mesh.castShadow = true;
      shadow.mesh.userData.sunOnly = true; // Perspective lamps always receive zero instances below.
      shadow.mesh.visible = !this.live || !fixed;
      shadow.mesh.layers.set(fixed ? Layer.fixed : Layer.shadowOnly);
      shadow.mesh.onBeforeRender = (_renderer, _scene, camera) => {
        shadow.count = 0;
        if ((camera as THREE.OrthographicCamera).isOrthographicCamera) {
          this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
          for (const row of batch.members) {
            if (this.live && this.resting.has(row) !== fixed) continue;
            if (this.frustum.intersectsSphere(this.ball(row))) this.push(shadow, row);
          }
        }
        this.finish(shadow);
      };
    };
    cast(batch.shadow, !this.live);
    if (this.live && model.class === 'hero') cast(batch.fixed = draw(model.shadow, this.look.shadow, 0), true);
    return batch;
  }
  private ball(row: number): THREE.Sphere { const o = row * 4, s = this.spheres; this.sphere.center.set(s[o], s[o + 1], s[o + 2]); this.sphere.radius = s[o + 3]; return this.sphere; }
  private push(draw: Draw, row: number, share = 0): void {
    if (draw.count === draw.slots.array.length) {
      const bigger = new THREE.InstancedBufferAttribute(new Float32Array(draw.count * 2), 1); bigger.setUsage(THREE.DynamicDrawUsage); (bigger.array as Float32Array).set(draw.slots.array as Float32Array);
      draw.slots = bigger; draw.geometry.setAttribute('slot', bigger);
    }
    (draw.slots.array as Float32Array)[draw.count++] = row + share * GOES;
  }
  private finish(draw: Draw): void { draw.geometry.instanceCount = draw.count; if (draw.count) draw.slots.needsUpdate = true; }

  /** Chooses what to draw from this camera. */
  cull(camera: THREE.PerspectiveCamera): void {
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    const lens = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.zoom / 0.57735, eye = camera.position, s = this.spheres;
    this.shown = this.triangles = 0; let shaded = 0; const { slots, size } = this.under;
    for (const batch of this.batches.values()) {
      for (const d of batch.open) if (d) { d.count = 0; if (d.solid) d.mesh.material = d.solid; }
      for (const d of batch.clear) if (d) d.count = 0;
      const { model } = batch, levels = model.class === 'parked' ? this.reach.parked : this.reach.hero, big = Math.max(1, model.radius / 3.2);
      // Of many cars, those far out of reach are only looked for now and then: in twelve pictures nobody comes thirty metres closer.
      // A car that is being pushed has a radius below nothing here and is drawn by the other pool. It stays on the list, for it comes back between two looks and has to be there in that picture.
      const few = this.live || batch.members.length < 24; if (few || --batch.stale < 0 || lens > batch.lens * 1.02 || lens < batch.lens * 0.98 || eye.distanceToSquared(batch.at) > 100) {
        batch.stale = 12; batch.lens = lens; batch.at.copy(eye); const { near } = batch; near.length = 0;
        for (const row of batch.members) { const o = row * 4; if (few || Math.hypot(s[o] - eye.x, s[o + 1] - eye.y, s[o + 2] - eye.z) - Math.max(0, s[o + 3]) * 0.6 < levels[4] * big / lens * 1.03 + 30) near.push(row); }
      }
      for (const row of batch.near) { const o = row * 4, x = s[o] - eye.x, y = s[o + 1] - eye.y, z = s[o + 2] - eye.z; this.far[row] = Math.max(0, Math.sqrt(x * x + y * y + z * z) - s[o + 3] * 0.6) * lens / big; }
      // The list stays nearly sorted from frame to frame, so this pass is short.
      const list = batch.near; for (let i = 1; i < list.length; i++) { const row = list[i], d = this.far[row]; let j = i - 1; while (j >= 0 && this.far[list[j]] > d) { list[j + 1] = list[j]; j--; } list[j + 1] = row; }
      for (const row of list) {
        const far = this.far[row];
        if (far > levels[4]) break;
        if ( !this.frustum.intersectsSphere(this.ball(row))) continue;
        // Measure the 60 m boundary from the centre, with the same lens and size
        // correction as the other levels. A hit alone must never swap the mesh.
        if (this.live) {
          const distance = far + s[row * 4 + 3] * 0.6 * lens / big;
          if (distance < 59) this.coarse[row] = 0;
          else if (distance > 60 && this.resting.has(row)) this.coarse[row] = 1;
        }
        let level = this.coarse[row] ? 4 : model.first;
        while (level < 4 && far > levels[level]) level++;
        // Lens clearance is a material effect. The row and shadow never leave the draw lists for it.
        const gone = Math.min(HALF, this.gone.get(row) ?? 0);
        const open = batch.open[level];
        // A single material draws the entire range, including any decal group.
        if (gone && open.solid) open.mesh.material = this.look.open;
        this.push(open, row, gone);
        if (batch.clear[level]) this.push(batch.clear[level], row, gone);
        if (far < 70 && shaded < 200 && model.name !== 'glassBoat') {
          const wide = model.class === 'parked' || model.parts.length > 15 ? 0.9 : 0.62;
          (slots.array as Float32Array)[shaded] = row; (size.array as Float32Array).set([model.max.x * wide, (model.max.z - model.min.z) / 2, (model.max.z + model.min.z) / 2, Math.min(1, (70 - far) / 25)], shaded++ * 4);
        }
        this.shown++; this.triangles += (model.lods[level][0][1] + model.lods[level][1][1]) / 3;
      }
      for (const list of [batch.open, batch.clear]) for (const d of list) if (d) { d.mesh.visible = d.count > 0; if (d.count) this.finish(d); }
    }
    this.under.mesh.visible = shaded > 0; this.under.geometry.instanceCount = shaded; slots.needsUpdate = size.needsUpdate = true;
  }
}
