import { TileRoot } from './tile-root.ts';
import * as THREE from 'three/webgpu';
import type { Node } from '../render/tsl.ts';

/**
 * Many still meshes drawn as a few. three.js spends about as long on an object as on a hundred thousand triangles, so a town of
 * separate houses costs more on the processor than on the graphics chip. Here every mesh is copied into shared buffers and a lane
 * (one material, casting or not) draws all of its meshes at once, each camera only those it can see.
 *
 * Vertices are kept relative to the middle of a region of the map, which keeps them exact far from the origin.
 */
export interface Field { name: string; type: new (n: number) => ArrayBufferView & ArrayLike<number>; size: number; normalized?: boolean }
export interface LaneOptions { material: THREE.Material; casts?: boolean; order?: number; layer?: number; name?: string }
export type Source = Record<string, ArrayLike<number> & ArrayBufferView> & { index: Uint32Array | Uint16Array };

const REGION = 2048, VERTICES = 1 << 16;

/** Each draw of a batch looks up its row here. All rows say the same: the first matrix, which changes nothing. */
const STAY = new THREE.DataTexture(new Uint32Array(64 * 64), 64, 64, THREE.RedIntegerFormat, THREE.UnsignedIntType); STAY.needsUpdate = true;
const SAME = new THREE.DataTexture(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 4, 1, THREE.RGBAFormat, THREE.FloatType); SAME.needsUpdate = true;

interface Region { key: string; origin: THREE.Vector3; pages: Page[] }
/** Free stretches of a buffer, sorted, neighbours joined. */
class Space {
  private readonly free: [at: number, n: number][];
  constructor(size: number) { this.free = [[0, size]]; }
  take(n: number): number {
    // The tightest gap that fits, so that large ones stay whole.
    let best = -1;
    for (let i = 0; i < this.free.length; i++) if (this.free[i][1] >= n && (best < 0 || this.free[i][1] < this.free[best][1])) best = i;
    if (best < 0) return -1;
    const gap = this.free[best], at = gap[0];
    gap[0] += n; gap[1] -= n;
    if (!gap[1]) this.free.splice(best, 1);
    return at;
  }
  give(at: number, n: number): void {
    if (!n) return;
    let i = 0; while (i < this.free.length && this.free[i][0] < at) i++;
    this.free.splice(i, 0, [at, n]);
    for (const k of [i, i - 1]) { const a = this.free[k], b = this.free[k + 1]; if (a && b && a[0] + a[1] === b[0]) { a[1] += b[1]; this.free.splice(k + 1, 1); } }
  }
  fits(n: number): boolean { return this.free.some((g) => g[1] >= n); }
}

interface Page { region: Region; geometry: THREE.BufferGeometry; vertices: Space; indices: Space; lanes: Map<Lane, Strip>; after: () => void }

// Keep a single draw per building, even for a tower with many rooms.
// The ranges never move. A blast can only blank triangles in place.
const block = 128 * 3;
function blocks(position: Float32Array, index: Uint32Array | Uint16Array) {
  const cells: THREE.Box3[] = [];
  for (let i = 0; i < index.length; i += block) {
    let a = Infinity, b = Infinity, c = Infinity, x = -Infinity, y = -Infinity, z = -Infinity;
    const end = Math.min(index.length, i + block);
    for (let j = i; j < end; j++) {
      const p = index[j] * 3, u = position[p], v = position[p + 1], w = position[p + 2];
      if (u < a) a = u; if (v < b) b = v; if (w < c) c = w;
      if (u > x) x = u; if (v > y) y = v; if (w > z) z = w;
    }
    cells.push(new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(x, y, z)).expandByScalar(0.05));
  }
  return cells;
}

/** One mesh in the arena. */
export class Piece {
  cells?: THREE.Box3[];
  trim?: (camera: THREE.Camera, range: { first: number; count: number }) => void;
  readonly page: Page; lane: Lane; visible = true;
  readonly vertex: number; readonly vertices: number; readonly first: number; readonly count: number;
  /** In the region's own frame. */
  readonly box: THREE.Box3; readonly sphere = new THREE.Sphere();
  constructor(page: Page, lane: Lane, vertex: number, vertices: number, first: number, count: number, box: THREE.Box3) { this.page = page; this.lane = lane; this.vertex = vertex; this.vertices = vertices; this.first = first; this.count = count; this.box = box; box.getBoundingSphere(this.sphere); }
}
export interface Lane { readonly options: LaneOptions }

/** What one page draws in one lane. */
class Strip {
  readonly mesh: THREE.Mesh; readonly pieces = new Set<Piece>(); stale = true;
  private readonly frustum = new THREE.Frustum(); private readonly matrix = new THREE.Matrix4(); private readonly eye = new THREE.Vector3();
  private order: { d: number; first: number; count: number }[] = [];
  private readonly visibleOrder: typeof this.order = [];
  constructor(page: Page, options: LaneOptions) {
    const mesh = this.mesh = new THREE.Mesh(page.geometry, options.material), b = mesh as unknown as Node;
    mesh.name = options.name ?? 'Arena'; mesh.position.copy(page.region.origin); mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    mesh.castShadow = options.casts ?? false; mesh.receiveShadow = true; mesh.renderOrder = options.order ?? 0; mesh.layers.set(options.layer ?? 0);
    // three.js issues several draws from one object only for its BatchedMesh, so this mesh looks like one whose every row is "stay where you are".
    Object.assign(mesh, { isBatchedMesh: true, _updateDrawParameters() {}, perObjectFrustumCulled: false, sortObjects: false, _matricesTexture: SAME, _previousMatricesTexture: SAME, _indirectTexture: STAY, _colorsTexture: null, _multiDrawBytesPerElement: 4, _multiDrawCount: 0,
      _multiDrawStarts: new Int32Array(1), _multiDrawCounts: new Int32Array(1), _mergedDrawStarts: new Int32Array(16), _mergedDrawCounts: new Int32Array(16), _mergedDrawInstanceCounts: new Int32Array(16).fill(1), _mergedDrawCount: 0, boundingSphere: new THREE.Sphere() });
    mesh.onBeforeRender = (_r, _s, camera) => this.choose(camera, b, options.material.transparent);
  }
  /** Tells three.js where the lane is, so that a camera that sees none of it skips the whole object. */
  settle(): void {
    if (!this.stale) return;
    this.stale = false;
    const box = new THREE.Box3(); for (const p of this.pieces) if (p.visible) box.union(p.box);
    this.mesh.visible = !box.isEmpty();
    if (this.mesh.visible) box.getBoundingSphere((this.mesh as unknown as { boundingSphere: THREE.Sphere }).boundingSphere);
  }
  private choose(camera: THREE.Camera, b: Node, backToFront: boolean): void {
    const cam = camera as THREE.PerspectiveCamera & { reversedDepth: boolean };
    this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.mesh.matrixWorld);
    this.frustum.setFromProjectionMatrix(this.matrix, camera.coordinateSystem, cam.reversedDepth);
    this.eye.setFromMatrixPosition(camera.matrixWorld).sub(this.mesh.position);
    const { order } = this; let n = 0;
    for (const piece of this.pieces) {
      if (!piece.visible || !this.frustum.intersectsSphere(piece.sphere) || !this.frustum.intersectsBox(piece.box)) continue;
      let start = 0, end = piece.count;
      const cells = piece.cells;
      if (cells) {
        let first = 0, last = cells.length;
        while (first < last && !this.frustum.intersectsBox(cells[first])) first++;
        if (first === last) continue;
        while (last > first + 1 && !this.frustum.intersectsBox(cells[last - 1])) last--;
        start = first * block; end = Math.min(end, last * block);
      }
      const slot = order[n] ??= { d: 0, first: 0, count: 0 };
      slot.d = piece.box.distanceToPoint(this.eye);
      slot.first = start; slot.count = end - start;
      piece.trim?.(camera, slot);
      if (!slot.count) continue;
      slot.first += piece.first; n++;
    }
    // Near first hides what is behind. Glass goes the other way round.
    const list = this.visibleOrder;
    list.length = n;
    for (let i = 0; i < n; i++) list[i] = order[i];
    list.sort(backToFront ? (p, q) => q.d - p.d : (p, q) => p.d - q.d);
    if (b._mergedDrawStarts.length < n) { const size = n * 2; b._mergedDrawStarts = new Int32Array(size); b._mergedDrawCounts = new Int32Array(size); b._mergedDrawInstanceCounts = new Int32Array(size).fill(1); }
    for (let i = 0; i < n; i++) { const row = list[i]; b._mergedDrawStarts[i] = row.first * 4; b._mergedDrawCounts[i] = row.count; }
    b._mergedDrawCount = n; b._multiDrawCount = n; b._multiDrawStarts = b._mergedDrawStarts; b._multiDrawCounts = b._mergedDrawCounts;
  }
}

export class Arena {
  readonly group = new TileRoot();
  private readonly regions = new Map<string, Region>(); private readonly strips = new Set<Strip>();
  private readonly fields: Field[]; private readonly renderer: THREE.WebGPURenderer;
  private readonly span: number;
  private readonly indices = new Uint32Array(VERTICES);
  /** `span` is the width of a region in metres. 0 keeps everything in one, for meshes that reach across the whole map. */
  constructor(renderer: THREE.WebGPURenderer, fields: Field[], name = 'Arena', span = REGION) { this.renderer = renderer; this.fields = fields; this.span = span; this.group.name = name; for (const t of [STAY, SAME]) renderer.initTexture(t); }

  /** A kind of drawing: one material, one place in the order. */
  lane(options: LaneOptions): Lane { return { options }; }

  /** Copies a mesh in. `origin` is where its vertices are measured from. Null if there is nothing in it. */
  add(lane: Lane, source: Source, origin: THREE.Vector3Like, trim = false): Piece | null {
    const count = source.index.length, vertices = source.position.length / 3;
    if (!count || !vertices) return null;
    const region = this.regionAt(origin.x + source.position[0], origin.z + source.position[2]), page = this.room(region, vertices, count);
    const vertex = page.vertices.take(vertices), first = page.indices.take(count);
    const dx = origin.x - region.origin.x, dy = origin.y - region.origin.y, dz = origin.z - region.origin.z, position = new Float32Array(vertices * 3), box = new THREE.Box3();
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i] = source.position[i] + dx, y = position[i + 1] = source.position[i + 1] + dy, z = position[i + 2] = source.position[i + 2] + dz;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    box.min.set(x0, y0, z0); box.max.set(x1, y1, z1);
    for (const f of this.fields) this.write(page.geometry.getAttribute(f.name) as THREE.BufferAttribute, vertex * f.size, f.name === 'position' ? position : source[f.name]);
    // The first tile already has page-relative indices. For later ones
    // rebase in bounded portions. Both the CPU and GPU paths copy on
    // write, so the next portion can reuse the same staging array.
    const index = source.index;
    const direct = vertex === 0 && index instanceof Uint32Array;
    for (let offset = 0; offset < count; offset += this.indices.length) {
      const n = Math.min(this.indices.length, count - offset);
      if (!direct) for (let i = 0; i < n; i++) this.indices[i] = index[offset + i] + vertex;
      this.write(page.geometry.index!, first + offset, direct ? index.subarray(offset, offset + n) : this.indices.subarray(0, n));
    }
    const piece = new Piece(page, lane, vertex, vertices, first, count, box);
    if (trim && count >= block * 3) piece.cells = blocks(position, source.index);
    this.strip(page, lane).pieces.add(piece); this.strip(page, lane).stale = true;
    return piece;
  }
  remove(piece: Piece | null): void {
    if (!piece) return;
    const strip = piece.page.lanes.get(piece.lane);
    if (!strip?.pieces.delete(piece)) return;
    strip.stale = true; piece.page.vertices.give(piece.vertex, piece.vertices); piece.page.indices.give(piece.first, piece.count);
  }
  /** Draws a piece with another material from now on. Costs next to nothing. */
  move(piece: Piece | null, lane: Lane): void {
    if (!piece || piece.lane === lane) return;
    const from = piece.page.lanes.get(piece.lane), to = this.strip(piece.page, lane);
    if (!from?.pieces.delete(piece)) return;
    to.pieces.add(piece); from.stale = to.stale = true; piece.lane = lane;
  }
  show(piece: Piece | null, visible: boolean): void { if (piece && piece.visible !== visible) { piece.visible = visible; piece.page.lanes.get(piece.lane)!.stale = true; } }
  /** Empties some of a piece's triangles. `at` and `n` count its own indices. */
  blank(piece: Piece | null, at: number, n: number): void { if (piece && n > 0) this.write(piece.page.geometry.index!, piece.first + at, new Uint32Array(Math.min(n, piece.count - at)).fill(piece.vertex)); }
  /** Bounds in the world. */
  bounds(piece: Piece): THREE.Box3 { return piece.box.clone().translate(piece.page.region.origin); }
  /** Once per frame, before drawing. */
  update(): void {
    for (const strip of this.strips) strip.settle();
  }

  /** A page off camera may not get buffers for minutes. Check only pages
   * that actually reached a draw, once after all cameras have submitted.
   * A shadow pass alone may have allocated only positions and indices. */
  private releaseAfterDraw(geometry: THREE.BufferGeometry, lanes: Map<Lane, Strip>) {
    const pending = [...Object.values(geometry.attributes), geometry.index!] as THREE.BufferAttribute[];
    let queued = false;
    const release = () => {
      queued = false;
      for (let i = pending.length - 1; i >= 0; i--) {
        const a = pending[i];
        if (a.array.length) {
          const { known } = this.stored(a);
          if (!known.buffer && !known.bufferGPU) continue;
          a.array = a.array.slice(0, 0);
        }
        pending.splice(i, 1);
      }
      if (!pending.length) for (const { mesh } of lanes.values()) {
        if (mesh.onAfterRender === after) mesh.onAfterRender = THREE.Object3D.prototype.onAfterRender;
      }
    };
    const after = () => {
      if (!queued && pending.length) { queued = true; queueMicrotask(release); }
    };
    return after;
  }
  get objects(): number { let n = 0; for (const s of this.strips) if (s.mesh.visible) n++; return n; }

  private regionAt(x: number, z: number): Region {
    const { span } = this, i = span ? Math.floor(x / span) : 0, j = span ? Math.floor(z / span) : 0, key = `${i},${j}`; let region = this.regions.get(key);
    if (!region) this.regions.set(key, region = { key, origin: new THREE.Vector3((i + 0.5) * span, 0, (j + 0.5) * span), pages: [] });
    return region;
  }
  private room(region: Region, vertices: number, indices: number): Page {
    const found = region.pages.find((p) => p.vertices.fits(vertices) && p.indices.fits(indices));
    if (found) return found;
    // Most of the map needs little. Where the player is, a few large pages keep the number of objects low.
    const size = region.pages.length ? VERTICES * 2 : VERTICES, v = Math.max(size, vertices), n = Math.max(size * 3, indices), geometry = new THREE.BufferGeometry();
    for (const f of this.fields) geometry.setAttribute(f.name, new THREE.BufferAttribute(new f.type(v * f.size) as unknown as THREE.TypedArray, f.size, f.normalized ?? false));
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(n), 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-1e6, -1e6, -1e6), new THREE.Vector3(1e6, 1e6, 1e6));
    const lanes = new Map<Lane, Strip>();
    const page: Page = { region, geometry, vertices: new Space(v), indices: new Space(n), lanes, after: this.releaseAfterDraw(geometry, lanes) };
    region.pages.push(page);
    return page;
  }
  private strip(page: Page, lane: Lane): Strip {
    let strip = page.lanes.get(lane);
    if (!strip) { page.lanes.set(lane, strip = new Strip(page, lane.options)); strip.mesh.onAfterRender = page.after; this.strips.add(strip); this.group.add(strip.mesh); }
    return strip;
  }

  /**
   * Where three.js keeps the buffer of an attribute. Only ask for what is there: get() makes an empty entry for anything unknown, and on
   * WebGL2 three.js then believes the buffer exists and never creates it.
   */
  private stored(attribute: THREE.BufferAttribute) {
    const backend = this.renderer.backend as unknown as { has(a: object): boolean; get(a: object): { buffer?: GPUBuffer; bufferGPU?: WebGLBuffer }; device?: GPUDevice; gl?: WebGL2RenderingContext };
    return { backend, known: backend.has(attribute) ? backend.get(attribute) : {} as { buffer?: GPUBuffer; bufferGPU?: WebGLBuffer } };
  }

  /** Straight into the graphics memory once the buffer is there. Until then into the copy it will be made from, which is then let go. */
  private write(attribute: THREE.BufferAttribute, at: number, data: ArrayLike<number> & ArrayBufferView): void {
    const { backend, known } = this.stored(attribute), bytes = (attribute.array.constructor as unknown as { BYTES_PER_ELEMENT: number }).BYTES_PER_ELEMENT;
    if (known.buffer ?? known.bufferGPU) {
      if (attribute.array.length) attribute.array = attribute.array.slice(0, 0);
      if (backend.device) {
        // Writes have to be a multiple of four bytes long. Every field here is.
        backend.device.queue.writeBuffer(known.buffer!, at * bytes, data.buffer as ArrayBuffer, data.byteOffset, data.byteLength);
      } else { const gl = backend.gl!; gl.bindBuffer(gl.COPY_WRITE_BUFFER, known.bufferGPU!); gl.bufferSubData(gl.COPY_WRITE_BUFFER, at * bytes, data); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); }
    } else (attribute.array as Float32Array).set(data as ArrayLike<number>, at);
  }
}
