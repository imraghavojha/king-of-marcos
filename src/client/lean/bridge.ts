import { fetchFile } from '../core/fetch-file.ts';
import * as THREE from 'three/webgpu';
import { note, Program, sees, type GL, type Mat } from './gl.ts';
import { Hidden, type Sight } from './hidden.ts';
import { BY_NAME, BY_THING, KIND, THING_SHADERS } from './things.ts';

/**
 * Draws what the game's modules put into their three.js scene: props, people, weapons, film sets, loose pieces, sparks. three.js itself draws
 * nothing. A thing needs no code of its own here. Materials written in the shader language say what they roughly look like in
 * `userData.lean`; without it, the colours of their corners are used, or else their plain colour. `unknown` lists what had neither.
 */
export interface LeanLook {
  color?: THREE.ColorRepresentation; /** Unlit and bright, in nits. */ glow?: number; opacity?: number; skip?: boolean; /** Soft round spot instead of the whole square. */ spot?: boolean;
  /** One of the kinds in things.ts, and the pictures and tables it reads. */
  kind?: keyof typeof KIND; map?: THREE.Texture; map2?: THREE.Texture; rows?: THREE.Texture; rig?: THREE.Texture; looks?: THREE.Texture; live?: boolean;
  /** Pictures stacked in one texture, what is thrown away of them, and the mains for small things and for lamps. */
  layers?: THREE.Texture; cut?: number; power?: { value: number }[];
}
/** `near` tells a program which lamps and furnished rooms reach a ball. A negative radius: ask for all of them. */
export interface Lit { apply(p: Program): void; near(p: Program, x: number, y: number, z: number, r: number, rooms: boolean): void }

/** One list of numbers on the chip. Many shapes may read it: a car's levels share their corners. */
interface Store { gl: WebGLBuffer; version: number; size: number; users: number }
interface Shape { vao: WebGLVertexArrayObject; /** What each attribute was bound to. */ buffers: Map<string, { source: object; store: Store }>; /** The same as a short list, and how many attributes there were: one look says that nothing has changed. -1: look again. */ held: { name: string; b: object; source: { version: number }; store: Store }[]; names: number; /** Whose copies, from which on and in which colours the chip was last pointed at. */ copies: object | null; from: number; tint: WebGLBuffer | null; index: Store | null; indexSource: object | null; indexType: number; count: number; keys: string; box: THREE.Sphere }
interface Item { object: THREE.Mesh; material: THREE.Material; group: { start: number; count: number } | null; key: number; far: number; /** The ball it lies in, if anybody knows. */ x: number; y: number; z: number; r: number; /** Which copies to draw, as pairs of first and how many, for the lens and for the shadows. Null: all of them. */ runs: number[] | null; near: number[] | null }
/** Copies of one thing that stand still, sorted into patches of the map: of each patch the ball around it. */
interface Spread { version: number; count: number; moved: number; all: THREE.Sphere; one: number; order: Uint32Array | null; patches: { from: number; count: number; x: number; y: number; z: number; r: number; sight?: Sight }[] }
const PATCH = 14;
const AT: Record<string, number> = { position: 0, normal: 1, uv: 2, color: 3, skinIndex: 4, skinWeight: 5, look: 11, size: 12, finish: 13, tint: 3, extra: 11, info: 3, slot: 11, under: 12, phaseHeatFadeFlip: 11, sootColor: 12, burstState: 11, burstTint: 12, burstMorph: 13, place: 11, age: 3, breath: 11, blaze: 11, armyCurrent: 11, armyColor: 3, armyState: 12, kind: 12, own: 11, stand: 12, spot: 11, way: 12, strength: 11 };
const FLAGS = { SKIN: 1, INSTANCED: 2, MAP: 4, VCOLOR: 8, GLOW: 16, CUT: 32, PIECE: 64, FINISH: 128, MORPH: 256 } as const;

export class Bridge {
  private readonly gl: GL; private readonly shapes = new WeakMap<THREE.BufferGeometry, Shape>(); private readonly pictures = new WeakMap<THREE.Texture, { gl: WebGLTexture; version: number }>(); private readonly programs = new Map<number, Program>();
  private readonly stores = new WeakMap<object, Store>();
  private readonly bones = new WeakMap<THREE.Skeleton, { gl: WebGLTexture; rows: number; stamp: number }>(); private readonly morphs = new WeakMap<THREE.BufferGeometry, { gl: WebGLTexture; width: number; count: number } | null>();
  private readonly solid: Item[] = []; private readonly clear: Item[] = []; private readonly casters: Item[] = []; private stamp = 0;
  private readonly white: WebGLTexture; /** Stands in for a picture that is still being unpacked. */ private readonly nothing: WebGLTexture; private readonly sphere = new THREE.Sphere(); private readonly m = new THREE.Matrix4(); private readonly f32 = new Float32Array(16); private readonly color = new THREE.Color(); private readonly flat = new Float32Array(76 * 16);
  private readonly strange = new WeakSet<THREE.Material>(); /** Materials whose colour nobody has told this renderer. For the tools. */ readonly unknown: string[] = [];
  draws = 0; triangles = 0; objects = 0;
  /** For measuring: called with the name of each kind before the first of it is drawn. */
  onKind: ((name: string) => void) | null = null;
  /** What stands behind walls. */ readonly hidden: Hidden; private readonly sights = new WeakMap<THREE.Object3D, Sight>();
  constructor(gl: GL) {
    this.gl = gl; this.hidden = new Hidden(gl); const one = (v: number): WebGLTexture => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([v, v, v, v])); return t; }; this.white = one(255); this.nothing = one(0);
    // What the game is known to need is built behind the title card. Anything else is built when it is first seen.
    for (const k of [0, 4, 8, 12, 128 | 8, 2, 2 | 8, 2 | 64, 1 | 8, 1, 1 | 8 | 256, 1 | 256, 16, 16 | 8, 16 | 4, 16 | 4 | 8, 16 | 2, 32 | 4, 4 | 8 | 32]) this.program(k, false); for (const k of [0, 1, 2, 32 | 4]) this.program(k, true);
    const of = (kind: keyof typeof KIND, flags: number): Program => this.program(KIND[kind] * 4096 | flags, false); for (const k of ['smoke', 'spark'] as const) of(k, 4 | 8 | 16); for (const k of ['plume', 'burst', 'fireball'] as const) of(k, 2 | 4 | 16); of('dust', 2 | 16); of('breath', 16); of('sigh', 2 | 16); of('puff', 16); of('banner', 4); of('hole', 0); of('arrow', 8); of('flame', 16); of('steam', 16); of('beam', 16); of('glow', 2 | 16); of('cloth', 1 | 256); of('skin', 1 | 4 | 256); of('hair', 1 | 4 | 256); of('wall', 0); of('prop', 0); of('car', 0); of('carGlass', 0); of('carShade', 16); this.program(KIND.car * 4096, true);
  }
  finish(): void { this.hidden.finish(); for (const p of this.programs.values()) p.finish(); }
  /** Programs the driver is still working on. */
  get pending(): number { let n = 0; for (const p of this.programs.values()) if (!p.ready(this.stamp)) n++; return n; }
  /** Starts the programs of everything below, hidden or not, so that they are there when it is shown. */
  announce(roots: readonly THREE.Object3D[]): void {
    for (const root of roots) root.traverse((o) => {
      const mesh = o as THREE.Mesh; if (!(mesh.isMesh || (o as THREE.Sprite).isSprite) || !mesh.geometry?.attributes.position || !mesh.material) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) { const look = m.userData.lean as LeanLook | undefined; if (look?.skip) continue; const key = this.keyOf(mesh, m); if (this.strange.has(m) && (m.transparent || m.blending === THREE.AdditiveBlending)) continue; this.program(key, false); this.bring(mesh, key, look, key & 4 ? look?.map ?? (m as THREE.MeshStandardMaterial).map : null); if (o.castShadow && !m.transparent && !(look?.kind && MOVED.has(look.kind))) this.program(shadowKey(key), true); }
    });
  }
  /** For the tools: what had to be built after the title card had gone. */
  readonly late: string[] = []; playing = false;
  private program(key: number, depth: boolean): Program {
    const k = key + (depth ? 1 << 20 : 0); let p = this.programs.get(k);
    if (!p) { const d: Record<string, number> = depth ? { DEPTH: 1 } : {}; d.KIND = key >> 12; for (const [n, bit] of Object.entries(FLAGS)) if (key & bit) d[n] = 1; this.programs.set(k, p = new Program(this.gl, `thing ${k}`, THING_SHADERS[0], THING_SHADERS[1], d)); if (this.playing) this.late.push(`${KIND_NAMES[key >> 12]} ${key & 4095}${depth ? ' shadow' : ''}`); }
    return p;
  }

  private readonly frustum = new THREE.Frustum();
  /** Goes through the scene once a frame and lists what this camera may see. */
  gather(scene: THREE.Scene, vp: Mat, eye: ArrayLike<number>, seen: Float32Array): void {
    this.stamp++; this.spent = 0; this.solid.length = this.clear.length = this.casters.length = 0; this.draws = this.triangles = this.objects = 0;
    this.frustum.setFromProjectionMatrix(this.m.fromArray(vp));
    const visit = (o: THREE.Object3D): void => {
      if (!o.visible) return;
      const mesh = o as THREE.Mesh;
      if ((mesh.isMesh || (o as THREE.Sprite).isSprite) && mesh.geometry && mesh.material) this.list(mesh, eye, seen);
      for (const c of o.children) visit(c);
    };
    for (const c of scene.children) visit(c);
    this.solid.sort((a, b) => a.key - b.key || a.far - b.far); this.clear.sort((a, b) => a.object.renderOrder - b.object.renderOrder || b.far - a.far);
  }
  private list(o: THREE.Mesh, eye: ArrayLike<number>, seen: Float32Array): void {
    const g = o.geometry, count = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).count : (g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? (g as THREE.InstancedBufferGeometry).instanceCount : 1;
    if (!count || !g.attributes.position) return; const e = o.matrixWorld.elements; let far = Math.hypot(e[12] - eye[0], e[13] - eye[1], e[14] - eye[2]), out = false, bx = 0, by = 0, bz = 0, br = -1, runs: number[] | null = null, close: number[] | null = null;
    if (!(o as THREE.InstancedMesh).isInstancedMesh) {
      if (!g.boundingSphere) g.computeBoundingSphere(); const s = this.sphere; s.copy((o as THREE.SkinnedMesh).isSkinnedMesh ? PERSON : g.boundingSphere!).applyMatrix4(o.matrixWorld); const { x, y, z } = s.center, r = s.radius;
      if (Number.isFinite(r) && !(g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) { bx = x; by = y; bz = z; br = r; }
      if (Number.isFinite(r) && o.frustumCulled) { far = Math.hypot(x - eye[0], y - eye[1], z - eye[2]); if (far - r > 420 || r < far * 0.0014) return;
        // For rigid objects use the sphere itself. The surrounding cube still crosses a side plane long after the shape has left.
        // Animated bodies and shaders that move their vertices keep the wider margin.
        const rigid = br >= 0 && !(o as THREE.SkinnedMesh).isSkinnedMesh && !o.morphTargetInfluences && !Array.isArray(o.material) && o.isMesh && !ownWay(o);
        out = rigid ? !this.frustum.intersectsSphere(s) : !sees(seen, x - r, y - r, z - r, x + r, y + r, z + r);
        if (!out && !(g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) out = this.behind(o, g, 1, x, y, z, r, eye); if (out && (!o.castShadow || far - r > 26)) return; }
    } else {
      // Many copies of one thing. Those that stand still are measured once: where they all lie, and how large the largest is.
      const s = ownWay(o) ? null : this.spreadOf(o as THREE.InstancedMesh, g, count); if (s) {
        this.sphere.copy(s.all).applyMatrix4(o.matrixWorld); const { x, y, z } = this.sphere.center, r = this.sphere.radius; bx = x; by = y; bz = z; br = r; far = Math.hypot(x - eye[0], y - eye[1], z - eye[2]); const m = o.material as THREE.MeshStandardMaterial, limit = m.emissive && m.emissiveIntensity > 100 ? 0.0006 : 0.0014;
        const scale = o.matrixWorld.getMaxScaleOnAxis();
        if (far - r > 420 || s.one * scale < (far - r) * limit) return;
        if (s.order) {
          runs = []; close = []; for (const q of s.patches) {
            const c = this.sphere.center.set(q.x, q.y, q.z).applyMatrix4(o.matrixWorld), radius = this.sphere.radius = q.r * scale;
            const d = Math.hypot(c.x - eye[0], c.y - eye[1], c.z - eye[2]) - radius;
            if (d < 420 && s.one * scale >= d * limit && this.frustum.intersectsSphere(this.sphere) && !this.hidden.ask(q.sight ??= Hidden.sight(), sides(g) * q.count, c.x, c.y, c.z, radius, eye)) { if (runs.length && runs.at(-2)! + runs.at(-1)! === q.from) runs[runs.length - 1] += q.count; else runs.push(q.from, q.count); }
            if (o.castShadow && d < 26) { if (close.length && close.at(-2)! + close.at(-1)! === q.from) close[close.length - 1] += q.count; else close.push(q.from, q.count); }
          }
          out = !runs.length; if (out && !close.length) return; if (close.length) far = Math.min(far, 25);
        } else if (o.frustumCulled) { out = !this.frustum.intersectsSphere(this.sphere) || this.behind(o, g, count, x, y, z, r, eye); if (out && (!o.castShadow || far - r > 26)) return; }
      }
    }
    this.objects++;
    const put = (m: THREE.Material, group: Item['group']): void => {
      const look = m.userData.lean as LeanLook | undefined; if (!m.visible || look?.skip || (m.transparent && m.opacity < 0.004)) return; const item: Item = { object: o, material: m, group, key: this.keyOf(o, m), far, x: bx, y: by, z: bz, r: br, runs, near: close }; if (this.strange.has(m) && (m.transparent || m.blending === THREE.AdditiveBlending)) return; // Lit air, glass and stains nobody has described would be plain sheets before the lens.
     
      if (o.castShadow && far < 30 && (!close || close.length) && !m.transparent && !(look?.kind && MOVED.has(look.kind))) this.casters.push(item); if (out || o.layers.mask === 4) return; (m.transparent || m.blending === THREE.AdditiveBlending ? this.clear : this.solid).push(item);
    };
    if (Array.isArray(o.material)) for (const part of g.groups) { const m = o.material[part.materialIndex ?? 0]; if (m) put(m, part); } else put(o.material, null);
  }
  /** Whether walls stand before it. Not asked where a shader puts the corners somewhere else than the ball says. */
  private behind(o: THREE.Mesh, g: THREE.BufferGeometry, count: number, x: number, y: number, z: number, r: number, eye: ArrayLike<number>): boolean {
    const kind = Array.isArray(o.material) ? undefined : (o.material.userData.lean as LeanLook | undefined)?.kind; if (kind && MOVED.has(kind)) return false;
    let s = this.sights.get(o); if (!s) this.sights.set(o, s = Hidden.sight()); return this.hidden.ask(s, sides(g) * count, x, y, z, r, eye);
  }
  private readonly spreads = new WeakMap<THREE.InstancedMesh, Spread>();
  private spreadOf(o: THREE.InstancedMesh, g: THREE.BufferGeometry, count: number): Spread | null {
    const { version } = o.instanceMatrix; let s = this.spreads.get(o); if (s && s.version === version && s.count === count) return s; if (s && s.moved > 8) return null; // Moves all the time.
    if (!g.boundingSphere) g.computeBoundingSphere(); const ball = g.boundingSphere!, a = o.instanceMatrix.array, all = new THREE.Sphere(), at = this.v, box = this.box.makeEmpty(), mid = new Float32Array(count * 3); let one = 0; if (!Number.isFinite(ball.radius)) return null;
    for (let i = 0; i < count; i++) {
      const k = i * 16, size = Math.max(Math.hypot(a[k], a[k + 1], a[k + 2]), Math.hypot(a[k + 4], a[k + 5], a[k + 6]), Math.hypot(a[k + 8], a[k + 9], a[k + 10])), { x, y, z } = ball.center; at.set(a[k] * x + a[k + 4] * y + a[k + 8] * z + a[k + 12], a[k + 1] * x + a[k + 5] * y + a[k + 9] * z + a[k + 13], a[k + 2] * x + a[k + 6] * y + a[k + 10] * z + a[k + 14]); mid.set([at.x, at.y, at.z], i * 3); if (size < 1e-6) continue; one = Math.max(one, size * ball.radius); box.expandByPoint(at);
    }
    box.getBoundingSphere(all); all.radius = Math.max(0, all.radius) + one; s = { version, count, moved: s ? s.moved + 1 : 0, all, one, order: null, patches: [] }; this.spreads.set(o, s);
    // Only what no shader of its own puts somewhere else, and only where leaving out some of it can pay. Copies with numbers of their own would have to be sorted too.
    if (count < 4 || all.radius < 12 || s.moved > 3 || Object.values(g.attributes).some((q) => (q as THREE.InstancedBufferAttribute).isInstancedBufferAttribute)) return s;
    const cell = Float64Array.from({ length: count }, (_, i) => Math.floor(mid[i * 3] / PATCH) * 4096 + Math.floor(mid[i * 3 + 2] / PATCH)); s.order = Uint32Array.from({ length: count }, (_, i) => i).sort((i, j) => cell[i] - cell[j] || i - j);
    for (let from = 0; from < count;) { let to = from; const b = this.box.makeEmpty(); while (to < count && cell[s.order[to]] === cell[s.order[from]]) { const i = s.order[to++] * 3; b.expandByPoint(at.set(mid[i], mid[i + 1], mid[i + 2])); } b.getBoundingSphere(this.sphere); const { x, y, z } = this.sphere.center; s.patches.push({ from, count: to - from, x, y, z, r: this.sphere.radius + one }); from = to; }
    return s;
  }
  private readonly v = new THREE.Vector3(); private readonly box = new THREE.Box3();
  private keyOf(o: THREE.Mesh, m: THREE.Material): number {
    const s = m as THREE.MeshStandardMaterial, a = o.geometry.attributes, look = m.userData.lean as LeanLook | undefined, unlit = look?.glow !== undefined || (m as THREE.MeshBasicMaterial).isMeshBasicMaterial || (m as unknown as { isMeshBasicNodeMaterial?: boolean }).isMeshBasicNodeMaterial;
    const kind = look?.kind ? KIND[look.kind] : BY_NAME[m.name] ?? BY_THING[o.name] ?? 0;
    // A colour worked out by a node usually starts from the colours of the corners.
    const strange = !kind && !look && !!(m as unknown as { colorNode?: unknown }).colorNode, corners = a.color && (m.vertexColors || strange && a.color.itemSize >= 3);
    if (strange && !corners && !s.map && !this.strange.has(m)) { this.strange.add(m); this.unknown.push(`${path(o)} / ${m.name || m.type}: ${Object.keys(a).join(' ')}`); }
    return kind * 4096 | ((o as THREE.SkinnedMesh).isSkinnedMesh ? 1 : 0) | ((o as THREE.InstancedMesh).isInstancedMesh ? 2 : 0) | (s.map || look?.map ? 4 : 0) | (corners ? 8 : 0) | (unlit ? 16 : 0) | (m.alphaTest > 0 ? 32 : 0) | (!kind && a.look && a.size ? 64 : 0) | (a.finish && a.finish.itemSize === 3 ? 128 : 0) | (o.morphTargetInfluences?.length && a.position.count < 60000 ? 256 : 0);
  }

  // ---- what three.js holds, on this chip
  private shape(g: THREE.BufferGeometry): Shape {
    const s = this.shapes.get(g); return s && same(s, g.attributes as Record<string, unknown>) ? s : this.renew(g);
  }
  /** Sends whatever of a shape is new or has changed. */
  private renew(g: THREE.BufferGeometry): Shape {
    const { gl } = this; let s = this.shapes.get(g); const a = g.attributes as Record<string, THREE.BufferAttribute>;
    if (!s) {
      s = { vao: gl.createVertexArray()!, buffers: new Map(), held: [], names: -1, copies: null, from: 0, tint: null, index: null, indexSource: null, indexType: gl.UNSIGNED_SHORT, count: 0, keys: '', box: new THREE.Sphere() }; this.shapes.set(g, s); g.addEventListener('dispose', () => this.forget(g)); if (!a.normal && a.position) g.computeVertexNormals();
      if (g.index) { const i = g.index.array as Uint16Array | Uint32Array; gl.bindVertexArray(null); s.index = this.store(g.index, i, gl.ELEMENT_ARRAY_BUFFER); s.index.users++; s.indexSource = g.index; gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.index.gl); s.indexType = i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; s.count = i.length; } else s.count = a.position.count;
    }
    let empty = false; for (const [name, usual] of Object.entries(AT)) {
      const b = a[name]; if (!b) continue; const at = placeOf(a, name, usual); if (at < 0) continue; const inter = b as unknown as { isInterleavedBufferAttribute?: boolean; data?: THREE.InterleavedBuffer; offset?: number }, source = inter.isInterleavedBufferAttribute ? inter.data! : b, had = s.buffers.get(name); if (had && had.source === source && had.store.version === source.version) continue;
      const array = source.array as Float32Array; if (!array.length) { empty = true; continue; } const store = this.store(source, array, gl.ARRAY_BUFFER); if (had?.source === source && had.store === store) continue; if (had) this.leave(had.source, had.store); store.users++; s.buffers.set(name, { source, store });
      const bytes = array.BYTES_PER_ELEMENT, stride = inter.isInterleavedBufferAttribute ? inter.data!.stride * bytes : 0, type = array instanceof Float32Array ? gl.FLOAT : (array as unknown) instanceof Uint8Array ? gl.UNSIGNED_BYTE : (array as unknown) instanceof Int8Array ? gl.BYTE : (array as unknown) instanceof Uint16Array ? gl.UNSIGNED_SHORT : (array as unknown) instanceof Int16Array ? gl.SHORT : gl.UNSIGNED_INT;
      gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, store.gl); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, b.itemSize, (b as unknown as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute ? gl.HALF_FLOAT : type, b.normalized ?? false, stride, (inter.offset ?? 0) * bytes); gl.vertexAttribDivisor(at, (b as unknown as THREE.InstancedBufferAttribute).isInstancedBufferAttribute ? 1 : 0);
    }
    s.held = []; for (const [name, { source, store }] of s.buffers) if (a[name]) s.held.push({ name, b: a[name], source: source as { version: number }, store }); s.names = empty ? -1 : countOf(a);
    return s;
  }
  /** The numbers of one attribute on the chip, sent again only where they changed. */
  private store(source: THREE.BufferAttribute | THREE.InterleavedBuffer, array: Float32Array | Uint16Array | Uint32Array, target: number): Store {
    const { gl } = this; let s = this.stores.get(source); if (s && s.version === source.version) return s; gl.bindVertexArray(null);
    if (!s || s.size !== array.byteLength) { if (s) gl.deleteBuffer(s.gl); const users = s?.users ?? 0; s = { gl: gl.createBuffer()!, version: source.version, size: array.byteLength, users }; this.stores.set(source, s); gl.bindBuffer(target, s.gl); gl.bufferData(target, array, (source.usage ?? 0) === THREE.StaticDrawUsage ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); return s; }
    gl.bindBuffer(target, s.gl); const ranges = source.updateRanges ?? []; if (ranges.length) for (const r of ranges) gl.bufferSubData(target, r.start * array.BYTES_PER_ELEMENT, array, r.start, r.count); else gl.bufferSubData(target, 0, array); s.version = source.version; source.clearUpdateRanges?.(); return s;
  }
  private leave(source: object, s: Store): void { if (--s.users > 0) return; this.gl.deleteBuffer(s.gl); if (this.stores.get(source) === s) this.stores.delete(source); }
  private forget(g: THREE.BufferGeometry): void { const s = this.shapes.get(g); if (!s) return; for (const { source, store } of s.buffers.values()) this.leave(source, store); if (s.index) this.leave(s.indexSource!, s.index); this.gl.deleteVertexArray(s.vao); this.shapes.delete(g); }

  private readonly unpacked = new WeakMap<THREE.Texture, ImageBitmap | null>();
  /** Unpacks a picture file away from the page's own thread and sends it to the chip. A small laptop stands still for half a second if that happens at the first explosion. */
  prepare(t: THREE.Texture): void {
    const image = t.image as unknown; if (!(image instanceof HTMLImageElement)) { this.picture(t); return; } if (this.unpacked.has(t)) return; this.unpacked.set(t, null);
    void fetchFile(image.currentSrc || image.src, r => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: t.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((b) => { this.unpacked.set(t, b); this.picture(t); this.unpacked.set(t, null); b.close(); }, (e) => { this.unpacked.delete(t); this.plain.add(t); console.warn('A picture could not be unpacked ahead:', String(e)); });
  }
  private readonly plain = new WeakSet<THREE.Texture>();
  /** A picture as three.js describes it: an image, a canvas, plain numbers or compressed blocks. */
  picture(t: THREE.Texture): WebGLTexture {
    const { gl } = this, had = this.pictures.get(t); if (had && had.version === t.version) return had.gl;
    if (t.image instanceof HTMLImageElement && !this.unpacked.get(t) && !this.plain.has(t)) { this.prepare(t); return had?.gl ?? this.nothing; }
    const image = (this.unpacked.get(t) ?? t.image) as (TexImageSource & { width: number; height: number; data?: ArrayBufferView | null }) | undefined, packed = t as THREE.CompressedTexture, ready = packed.isCompressedTexture ? !!packed.mipmaps?.length : !!image && (image.width > 0 || (image as unknown as HTMLImageElement).naturalWidth > 0); if (!ready) return had?.gl ?? this.white;
    const id = had?.gl ?? gl.createTexture()!; this.pictures.set(t, { gl: id, version: t.version }); if (!had) t.addEventListener('dispose', () => { gl.deleteTexture(id); this.pictures.delete(t); });
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, id); const srgb = t.colorSpace === THREE.SRGBColorSpace; let mips = true;
    if (packed.isCompressedTexture) {
      const ext = gl.getExtension('EXT_texture_compression_bptc')!, s3 = gl.getExtension('WEBGL_compressed_texture_s3tc')!, s3s = gl.getExtension('WEBGL_compressed_texture_s3tc_srgb')!, format = ({ [THREE.RGBA_BPTC_Format]: srgb ? ext.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : ext.COMPRESSED_RGBA_BPTC_UNORM_EXT, [THREE.RGB_S3TC_DXT1_Format]: srgb ? s3s.COMPRESSED_SRGB_S3TC_DXT1_EXT : s3.COMPRESSED_RGB_S3TC_DXT1_EXT, [THREE.RGBA_S3TC_DXT5_Format]: srgb ? s3s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT : s3.COMPRESSED_RGBA_S3TC_DXT5_EXT } as Record<number, number>)[packed.format as number];
      if (!format) return this.white; packed.mipmaps.forEach((m, i) => { const d = m.data as Uint8Array | null; if (d) gl.compressedTexImage2D(gl.TEXTURE_2D, i, format, m.width, m.height, 0, d); }); mips = packed.mipmaps.length > 1; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, packed.mipmaps.length - 1);
    } else {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const inside = srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8;
      if (image!.data) { const d = image!.data as Uint8Array; if (d instanceof Float32Array) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, image!.width, image!.height, 0, gl.RGBA, gl.FLOAT, d); mips = false; } else if (d.length === image!.width * image!.height) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, image!.width, image!.height, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); } else gl.texImage2D(gl.TEXTURE_2D, 0, inside, image!.width, image!.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); }
      else gl.texImage2D(gl.TEXTURE_2D, 0, inside, gl.RGBA, gl.UNSIGNED_BYTE, image!);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    }
    const wrap = (w: number): number => (w === THREE.RepeatWrapping ? gl.REPEAT : w === THREE.MirroredRepeatWrapping ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap(t.wrapS)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap(t.wrapT));
    // Tables of whole numbers may not be smoothed: the chip would answer with zeros.
    const table = image?.data instanceof Float32Array; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, table ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, table || t.magFilter === THREE.NearestFilter ? gl.NEAREST : gl.LINEAR); return id;
  }
  /** Compressed pictures that share one texture, a layer each. */
  private stack(t: THREE.Texture): WebGLTexture {
    const { gl } = this, had = this.pictures.get(t); if (had && had.version === t.version) return had.gl; const c = t as THREE.CompressedArrayTexture, id = had?.gl ?? gl.createTexture()!, ext = gl.getExtension('EXT_texture_compression_bptc')!, format = t.colorSpace === THREE.SRGBColorSpace ? ext.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : ext.COMPRESSED_RGBA_BPTC_UNORM_EXT; this.pictures.set(t, { gl: id, version: t.version });
    gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D_ARRAY, id); const depth = (c.image as unknown as { depth: number }).depth; if (!c.isCompressedTexture) return id;
    c.mipmaps.forEach((m, i) => { gl.compressedTexImage3D(gl.TEXTURE_2D_ARRAY, i, format, m.width, m.height, depth, 0, m.data as unknown as Uint8Array); }); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, c.mipmaps.length - 1); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT); return id;
  }
  private skeleton(o: THREE.SkinnedMesh): { gl: WebGLTexture; rows: number } {
    const { gl } = this, k = o.skeleton, n = k.boneInverses.length || k.bones.length; let s = this.bones.get(k);
    if (!s) { s = { gl: gl.createTexture()!, rows: n, stamp: -1 }; this.bones.set(k, s); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, s.gl); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, n); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); }
    if (s.stamp !== this.stamp) { s.stamp = this.stamp; k.update(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, s.gl); const data = k.boneMatrices as Float32Array; if (data) { if (data.length >= n * 16) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, n, gl.RGBA, gl.FLOAT, data.subarray(0, n * 16)); else { this.flat.set(data); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, n, gl.RGBA, gl.FLOAT, this.flat.subarray(0, n * 16)); } } }
    return s;
  }
  /** Faces and folds: every shape is a stretch of rows with the way each vertex moves. */
  private morph(g: THREE.BufferGeometry): { gl: WebGLTexture; width: number; count: number } | null {
    let m = this.morphs.get(g); if (m !== undefined) return m; const { gl } = this, list = g.morphAttributes.position; if (!list?.length) { this.morphs.set(g, null); return null; }
    const n = list[0].count, width = 1024, rows = Math.ceil(n / width), count = Math.min(6, list.length), data = new Float32Array(width * rows * count * 4); for (let k = 0; k < count; k++) { const a = list[k], plain = a.itemSize === 3 && !a.normalized && !(a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute ? a.array : null; if (plain) for (let i = 0, o = k * rows * width * 4, p = 0; i < n; i++, o += 4, p += 3) { data[o] = plain[p]; data[o + 1] = plain[p + 1]; data[o + 2] = plain[p + 2]; } else for (let i = 0; i < n; i++) { const o = (k * rows * width + i) * 4; data[o] = a.getX(i); data[o + 1] = a.getY(i); data[o + 2] = a.getZ(i); } }
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, rows * count, 0, gl.RGBA, gl.FLOAT, data); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    m = { gl: t, width: rows, count }; this.morphs.set(g, m); return m;
  }

  private spent = 0;
  /** Sends what a thing needs to the chip before it is drawn for the first time. In the middle of play that gets a few milliseconds of each picture, and what is not there yet comes in with the next. */
  private bring(o: THREE.Mesh, key: number, look: LeanLook | undefined, map: THREE.Texture | null): boolean {
    const g = o.geometry; if (this.shapes.has(g) && (!map || this.pictures.has(map))) return true;
    const step = (what: string, send: () => void): boolean => { if (this.playing && this.spent > ENOUGH) return false; const t = performance.now(); send(); this.spent += performance.now() - t; note(`${what} of ${path(o)}`); return true; };
    if (map && !this.pictures.has(map) && !step('picture', () => { this.picture(map); })) return false; const second = look?.map2; if (second && !this.pictures.has(second) && !step('second picture', () => { this.picture(second); })) return false;
    if (key & 256 && this.morphs.get(g) === undefined && !step('morphs', () => { this.morph(g); })) return false;
    return this.shapes.has(g) || step('shape', () => { this.shape(g); });
  }
  private paint(list: Item[], light: Lit | null, clip: Mat | null): void {
    const { gl } = this; let last: Program | null = null, side = -1, blend = '';
    let named = -1; for (const { object: o, material: mat, group, key: full, x, y, z, r, runs, near } of list) {
      const key = clip ? shadowKey(full) : full, p = this.program(key, !!clip); if (!p.ready(this.stamp)) continue; const m = mat as THREE.MeshStandardMaterial, look = mat.userData.lean as LeanLook | undefined; if (!this.bring(o, key, look, key & 4 ? look?.map ?? m.map : null)) continue;
      if (p !== last) { last = p; if (clip) p.use().mat('uLight', clip); else light!.apply(p); p.int('uMap', 1).int('uBones', 2).int('uMorphs', 3).int('uMap2', 4).int('uWalls', 5).int('uRows', 6).int('uRig', 7).int('uLooks', 8).int('uLayers', 10); }
      if (this.onKind && !clip && full >> 12 !== named) { named = full >> 12; this.onKind(`${KIND_NAMES[named]}${full & 1 ? ' skinned' : ''}`); }
      if (!clip) light!.near(p, x, y, z, r, named < 0 ? !(full >> 12 >= KIND.car && full >> 12 <= KIND.carShade) : !(named >= KIND.car && named <= KIND.carShade));
      const wanted = mat.side === THREE.DoubleSide || o.matrixWorld.determinant() < 0 || clip || look?.kind === 'beam' ? 0 : mat.side === THREE.BackSide ? 2 : 1; if (wanted !== side) { side = wanted; if (side) { gl.enable(gl.CULL_FACE); gl.cullFace(side === 2 ? gl.FRONT : gl.BACK); } else gl.disable(gl.CULL_FACE); }
      if (!clip) {
        const adds = mat.blending === THREE.AdditiveBlending || (mat.blending === THREE.CustomBlending && mat.blendDst === THREE.OneFactor), spark = full >> 12 === KIND.spark, b = mat.transparent || adds ? `${spark ? 'spark' : adds ? 'add' : 'mix'}${mat.depthWrite}` : 'none'; if (b !== blend) { blend = b; if (b === 'none') gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); if (spark) gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, adds ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); } gl.depthMask(b === 'none' || mat.depthWrite); }
        p.float('uAdditive', adds || spark ? 1 : 0);
        if (look?.color !== undefined) this.color.set(look.color); else if (this.strange.has(m)) this.color.setRGB(0.24, 0.23, 0.21); else if (m.color) this.color.copy(m.color); else this.color.setRGB(1, 1, 1);
        p.vec('uColor', this.color.r, this.color.g, this.color.b, look?.opacity ?? mat.opacity).float('uCut', mat.alphaTest).float('uGlow', look?.glow ?? 0).vec('uShine', 1 - (m.roughness ?? 0.9), m.metalness ?? 0, 0).int('uSpot', look?.spot ? 1 : 0); const e = m.emissive; if (e) { const k = m.emissiveIntensity ?? 1; p.vec('uEmit', e.r * k, e.g * k, e.b * k); } else p.vec('uEmit', 0, 0, 0);
      }
      if (key & 4) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.picture(look?.map ?? m.map!)); }
      if (look?.map2) this.on(4, look.map2); if (look?.rows) { this.on(6, look.rows); if (look.rig) this.on(7, look.rig); if (look.looks) this.on(8, look.looks); p.int('uLive', look.live ? 1 : 0); }
      if (look?.layers && !clip) { const id = this.stack(look.layers); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D_ARRAY, id); p.float('uCut', look.cut ?? 0).vec('uPower', look.power?.[0].value ?? 1, look.power?.[1].value ?? 1); }
      if (!clip) p.float('uSide', mat.side === THREE.DoubleSide ? 1 : 0);
      const g = o.geometry, s = this.shape(g); if (key & 1) { const b = this.skeleton(o as THREE.SkinnedMesh); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, b.gl); const k = (o as THREE.SkinnedMesh); this.f32.set(k.bindMatrix.elements); p.mat('uBind', this.f32); this.f32.set(k.bindMatrixInverse.elements); p.mat('uUnbind', this.f32); }
      if (key & 256) { const f = this.morph(g), w = o.morphTargetInfluences!; if (f) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, f.gl); p.int('uMorphRows', f.width).int('uMorphCount', f.count).vec('uMorphA', w[0] ?? 0, w[1] ?? 0, w[2] ?? 0, w[3] ?? 0).vec('uMorphB', w[4] ?? 0, w[5] ?? 0); } else p.int('uMorphCount', 0); }
      this.f32.set(o.matrixWorld.elements); p.mat('uModel', this.f32); gl.bindVertexArray(s.vao); let instances = 0;
      if (key & 2) { const im = o as THREE.InstancedMesh; instances = im.count; this.instances(im, s); } else if ((g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) instances = (g as THREE.InstancedBufferGeometry).instanceCount;
      const from = Math.max(group?.start ?? 0, g.drawRange.start), count = Math.min(s.count - from, group?.count ?? Infinity, g.drawRange.count); if (count <= 0) continue; this.draws++; const draw = (n: number): void => { this.triangles += count / 3 * Math.max(1, n); if (s.index) { const at = from * (s.indexType === gl.UNSIGNED_INT ? 4 : 2); if (n) gl.drawElementsInstanced(gl.TRIANGLES, count, s.indexType, at, n); else gl.drawElements(gl.TRIANGLES, count, s.indexType, at); } else if (n) gl.drawArraysInstanced(gl.TRIANGLES, from, count, n); else gl.drawArrays(gl.TRIANGLES, from, count); };
      const some = clip ? near : runs; if (some) for (let i = 0; i < some.length; i += 2) { this.first(o as THREE.InstancedMesh, s, some[i]); draw(some[i + 1]); } else draw(instances);
    }
    gl.disable(gl.BLEND); gl.depthMask(true); gl.cullFace(gl.BACK); gl.bindVertexArray(null);
  }
  private readonly tables = new WeakMap<THREE.InstancedMesh, { gl: WebGLBuffer; version: number; tint: WebGLBuffer | null; tinted: number; order: Uint32Array | null }>();
  private instances(o: THREE.InstancedMesh, s: Shape): void {
    const { gl } = this; let t = this.tables.get(o); const a = o.instanceMatrix, c = o.instanceColor, order = this.spreads.get(o)?.order ?? null;
    if (!t) { t = { gl: gl.createBuffer()!, version: -1, tint: null, tinted: -1, order }; this.tables.set(o, t); gl.bindBuffer(gl.ARRAY_BUFFER, t.gl); gl.bufferData(gl.ARRAY_BUFFER, (a.array as Float32Array).byteLength, gl.DYNAMIC_DRAW); }
    if (t.order !== order) { t.order = order; t.version = t.tinted = -1; }
    const send = (from: ArrayLike<number>, n: number): void => { let list = from as Float32Array; if (order) { list = new Float32Array(order.length * n); order.forEach((i, k) => { for (let q = 0; q < n; q++) list[k * n + q] = from[i * n + q]; }); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, o.count * n); };
    if (t.version !== a.version) { gl.bindBuffer(gl.ARRAY_BUFFER, t.gl); t.version = a.version; send(a.array, 16); }
    if (c) { if (!t.tint) { t.tint = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, t.tint); gl.bufferData(gl.ARRAY_BUFFER, (c.array as Float32Array).byteLength, gl.DYNAMIC_DRAW); } if (t.tinted !== c.version) { gl.bindBuffer(gl.ARRAY_BUFFER, t.tint); t.tinted = c.version; send(c.array, 3); } } else gl.vertexAttrib3f(10, 1, 1, 1);
    this.first(o, s, 0);
  }
  /** Points the chip at the copies from number `from` on. It remembers that for each shape, so mostly there is nothing to say. */
  private first(o: THREE.InstancedMesh, s: Shape, from: number): void {
    const { gl } = this, t = this.tables.get(o)!, tint = o.instanceColor ? t.tint : null; if (s.copies === t && s.from === from && s.tint === tint) return; s.copies = t; s.from = from; s.tint = tint; gl.bindBuffer(gl.ARRAY_BUFFER, t.gl); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(6 + i); gl.vertexAttribPointer(6 + i, 4, gl.FLOAT, false, 64, from * 64 + i * 16); gl.vertexAttribDivisor(6 + i, 1); }
    if (tint) { gl.bindBuffer(gl.ARRAY_BUFFER, t.tint); gl.enableVertexAttribArray(10); gl.vertexAttribPointer(10, 3, gl.FLOAT, false, 0, from * 12); gl.vertexAttribDivisor(10, 1); } else gl.disableVertexAttribArray(10);
  }
  private on(unit: number, t: THREE.Texture): void { const { gl } = this, id = this.picture(t); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, id); }
  drawSolid(light: Lit): void { this.paint(this.solid, light, null); }
  drawClear(light: Lit): void { this.paint(this.clear, light, null); }
  drawShadows(clip: Mat): void { this.paint(this.casters, null, clip); }
}
/** Where a thing without a name hangs. For the tools. */
const path = (o: THREE.Object3D): string => { const names: string[] = []; for (let p: THREE.Object3D | null = o; p && names.length < 3; p = p.parent) if (p.name) names.push(p.name); const g = (o as THREE.Mesh).geometry, r = g?.boundingSphere?.radius; return `${names.join(' < ') || o.type}${r ? ` (${g.type}, ${r.toFixed(1)} m)` : ''}`; };
const KIND_NAMES = Object.keys(KIND);
const countOf = (a: object): number => { let n = 0; for (const _ in a) n++; return n; };
/** Whether the chip still has everything as three.js holds it. */
const same = (s: Shape, a: Record<string, unknown>): boolean => { const { held } = s; if (s.names !== countOf(a)) return false; for (let i = 0; i < held.length; i++) { const h = held[i]; if (a[h.name] !== h.b || h.store.version !== h.source.version) return false; } return true; };
/** Milliseconds of one picture that may go into things nobody has seen yet. */
const ENOUGH = 5;
/** For its shadow a thing needs bones, copies, holes and the wheels of a car, and nothing else. */
const shadowKey = (key: number): number => key & 3 | ((key & 36) === 36 ? 36 : 0) | (key >> 12 === KIND.car ? KIND.car * 4096 : 0);
/** These put their corners somewhere only their own shader knows. They throw no shadow here. */
const sides = (g: THREE.BufferGeometry): number => Math.min(g.index?.count ?? g.attributes.position.count, g.drawRange.count) / 3;
const MOVED = new Set(['banner', 'hole', 'arrow', 'breath', 'puff', 'flame', 'steam', 'rank']);
/** Copies that their own shader puts in place, whatever their matrices say. */
const ownWay = (o: THREE.Mesh): boolean => { const m = o.material; if (Array.isArray(m)) return false; const kind = (m.userData.lean as LeanLook | undefined)?.kind; return kind ? kind !== 'prop' : m.name in BY_NAME || o.name in BY_THING; };
/** A person by his bones reaches farther than his mesh at rest. */
const PERSON = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.9);
/** Pieces of real walls carry both a tint and their own notes. Which building they belong to does not matter here. Rubble brings the colour of its breaks beside that of the piece. */
const placeOf = (a: Record<string, unknown>, name: string, usual: number): number => (a.tint && a.info ? name === 'info' ? 11 : name === 'slot' ? -1 : usual : name === 'own' && a.look && a.size ? 3 : usual);

