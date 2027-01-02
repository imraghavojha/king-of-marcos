import type { Falling } from './falling.ts';
import type { AssetStore } from '../core/context.ts';
import type { Bridge } from './bridge.ts';
import { DRESSES, LIVE, MOST, type LeanCrowd, type MenInfo } from './crowd.ts';
import { unzip } from './files.ts';
import { Clock, Program, Table, mat, multiply, nearest, note, perspective, planes, vertexArray, type Attribute, type GL, type Mat } from './gl.ts';
import { ACROSS, DOWN } from './eye.ts';
import type { Ground } from './ground.ts';
import type { Light } from './light.ts';
import { Plants } from './plants.ts';
import { CURVE, SHADERS, type ShaderName } from './shaders.ts';
import { BATCH, Batches } from './batches.ts';
import type { Touch, Town } from './town.ts';

/** What the modules hand over for one picture. Nothing here knows about missions. */
export interface LeanFrame {
  /** Metres a second. */ wind: ArrayLike<number>;
  eye: ArrayLike<number>; /** World to camera, and the camera's turn. */ view: ArrayLike<number>; world: ArrayLike<number>; fov: number; aspect: number; time: number;
  /** What the shadows are drawn around: the player, or the camera in a film. */ centre: ArrayLike<number>;
  light: Light; skies: [string, string]; skyMix: number; lamps: Lamp[]; spots: Float32Array; spotCount: number; marks: Marks; /** Nits behind the glass of a lit room, and of a lit shop. */ panes: number[]; grade: Finish; /** Before sunrise: how far the hour counts, what mirrors keep of the brighter sky, and the soft light beside the lens. */ dawn: { print: number; mirror: number; lens: number }; rooms: Rooms; /** 0 in the open, 1 under a roof. */ indoor: number;
}
/** `cone` is the cosine of its edge, -2 for all round. The colour is radiance on a white surface one metre away. */
export interface Lamp { at: ArrayLike<number>; reach: number; color: [number, number, number]; to: ArrayLike<number>; cone: number; /** Square of the width of what glows, in metres. */ core: number; /** How much of all directions it shines into. */ solid: number; /** The room it may not leave. */ low: ArrayLike<number>; high: ArrayLike<number> }
/** The baked light of up to four furnished places, stacked in one 3D picture. */
export interface Rooms { count: number; low: Float32Array; scale: Float32Array; rows: Float32Array; gain: number[]; data: Uint16Array; version: number; height: number }
/** What the last pass does to the whole picture. */
export interface Finish { film: number[]; pull: number[]; gain: number[]; /** Colour of the whole picture, and how far warm light is kept out of it. */ tint: number[]; shadows: ArrayLike<number>; highlights: ArrayLike<number>; grain: number }
export interface Marks { data: Float32Array; count: number; version: number; capacity: number }

/** How far things reach, and how fine the picture is. These are the knobs when a machine does not make it. */
export interface Knobs { pixels: number; detail: number; rooms: number; trees: number; cards: number; shadows: 0 | 1 | 2; /** Metres within which the depth of houses is drawn before their colours. */ first: number; /** 1: lamps and rooms are only looked at where they reach. 2: and what none of them reaches gets a shorter program. */ near: 0 | 1 | 2; /** 1: the clock counts every kind of thing for itself. */ split: 0 | 1; /** 0: no film curve, to see what it costs. 2: the last pass also gets what it needs to work the film out itself, for `exactfilm` in tools/lean/freeze.mjs. */ film: 0 | 1 | 2; /** 1: a picture is drawn at the start of the next step, so that chip and processor work at the same time. */ ahead: 0 | 1 }
export const KNOBS: Knobs = { pixels: 1280 * 720, detail: 105, rooms: 40, trees: 42, cards: 420, shadows: 2, first: 40, near: 2, split: 0, film: 1, ahead: 1 };
/** Light on a surface that nobody can tell from none, in the units of the film curve. */
const LEAST_SEEN = 0.0012;
/** Square of the metres from which a lamp is soft enough for the corners of the ground, which lie two metres apart. */
const SOFT = 36;
/** Different sets of lamps in one picture. */
const SLOTS = 96, /** Metres from which on a thing has no single place any more. */ WIDE = 8;
const NEAR_MAP = 1024, FAR_MAP = 2048, NEAR_HALF = 26, FAR_HALF = 190, DEEP = 700, /** Corners and triangle ends there is room for from the start, for outfits made while playing: all that the crowd may ever make, and one more. */ MORE = [840_000, 2_620_000], SPOTS = 1100, MARKS = 1536;

export class LeanRenderer {
  /** Rain and snow, if somebody makes any. */ falling: Falling | null = null;
  readonly gl: GL; readonly clock: Clock; readonly knobs: Knobs; readonly programs = {} as Record<ShaderName, Program>; readonly canvas: HTMLCanvasElement; readonly plants: Plants;
  /** Triangles since somebody last asked, by layer. */
  readonly parts: Record<string, number> = {};
  town!: Town; ground!: Ground; bridge!: Bridge; crowd: LeanCrowd | null = null; draws = 0; triangles = 0; width = 0; height = 0;
  /** Share of the picture's width and height that is drawn, when the machine cannot keep up. */
  share = 1;
  private men: MenInfo | null = null; private menVao!: WebGLVertexArrayObject; private menBuffers!: [WebGLBuffer, WebGLBuffer]; private menRoom = [0, 0]; private menUsed = [0, 0]; private readonly menTable: Table; private readonly live: Table; private readonly dress: WebGLTexture; private poses!: WebGLTexture;
  private readonly spotVao: WebGLVertexArrayObject; private readonly spotBuffer: WebGLBuffer; private readonly markVao: WebGLVertexArrayObject; private readonly markBuffer: WebGLBuffer; private marked = -1;
  private walls!: WebGLTexture; private readonly skies = new Map<string, WebGLTexture>(); private readonly skyAsked = new Set<string>(); private grain!: WebGLTexture; private readonly empty: WebGLVertexArrayObject; private assets!: AssetStore;
  private shadow!: WebGLTexture; private still!: WebGLTexture; private shadowTo!: WebGLFramebuffer; private stillTo!: WebGLFramebuffer; private picture: WebGLTexture | null = null; private depth: WebGLRenderbuffer | null = null; private to: WebGLFramebuffer | null = null;
  private readonly proj = mat(); readonly vp = mat(); private readonly viewM = mat(); private readonly nearM = mat(); private readonly farM = mat(); private readonly nearClip = mat(); private readonly farClip = mat(); readonly seen = new Float32Array(24); private readonly cast = new Float32Array(24);
  private nearAt = [Infinity, 0, 0]; private farAt = [Infinity, 0, 0]; private sunAt = [0, 0, 0]; private readonly turn = new Float32Array(9); /** Core and solid of each lamp. */ private readonly lampMore = new Float32Array(16); private readonly lampA = new Float32Array(32); private readonly lampB = new Float32Array(32); private readonly lampC = new Float32Array(24); /** The strongest of its three colours. */ private readonly lampMost = new Float64Array(8); private readonly shine = new Float64Array(8); private readonly lampLow = new Float32Array(24); private readonly lampHigh = new Float32Array(24); private probes: WebGLTexture | null = null; private probed = -1; private stale = false; private staleFar = false; private staleAge = 0;

  constructor(canvas: HTMLCanvasElement, knobs: Partial<Knobs> = {}) {
    this.canvas = canvas; this.knobs = { ...KNOBS, ...knobs };
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' })!;
    if (!gl) throw new Error('This browser has no WebGL 2');
    this.pass = new Batches(gl, this.drawn);
    gl.getExtension('EXT_color_buffer_half_float'); this.clock = new Clock(gl); this.empty = gl.createVertexArray()!;
    for (const [name, [v, f, d]] of Object.entries(SHADERS)) {
      const batch = this.pass.multi && (name === 'men' || name === 'menFar' || name === 'menDepth');
      this.programs[name as ShaderName] = new Program(gl, name, v, f, batch ? { ...d, DRAWS: BATCH } : d);
    }
    this.plants = new Plants(gl, this.programs, { trees: this.knobs.trees, cards: this.knobs.cards });
    this.menTable = new Table(gl, 3, MOST); this.live = new Table(gl, 120, LIVE); this.dress = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.dress); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 32, DRESSES); nearest(gl, gl.TEXTURE_2D);
    const instanced = (rows: number, floats: number): [WebGLBuffer, WebGLVertexArrayObject] => { const b = gl.createBuffer()!, vao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, rows * floats * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < floats / 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, floats * 4, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return [b, vao]; };
    [this.spotBuffer, this.spotVao] = instanced(SPOTS, 4); [this.markBuffer, this.markVao] = instanced(MARKS, 12);
  }

  async load(assets: AssetStore, felled?: Parameters<Plants['load']>[1]): Promise<void> {
    this.assets = assets; const { gl } = this, [men, menData, walls] = await Promise.all([assets.json<MenInfo>('lean/men.json'), assets.buffer('lean/men.bin').then(unzip), assets.buffer('city/buildings/textures/low/a.bc7'), this.plants.load(assets, felled)]);
    // Room for the outfits that are only made when somebody in them turns up.
    const V = men.vertices + MORE[0], I = men.indices + MORE[1], vb = gl.createBuffer()!, ib = gl.createBuffer()!, bytes = new Uint8Array(menData, 0, men.vertices * 24);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V * 24, gl.STATIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bytes); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I * 4, gl.STATIC_DRAW); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, new Uint32Array(menData, men.vertices * 24, men.indices));
    const MEN: Attribute[] = this.menShape = [[0, 3, gl.SHORT, 0, true], [1, 2, gl.UNSIGNED_BYTE, 6, false, true], [2, 3, gl.BYTE, 8, true], [3, 1, gl.UNSIGNED_BYTE, 11, true], [4, 1, gl.UNSIGNED_BYTE, 12, true], [5, 2, gl.UNSIGNED_BYTE, 13, false, true], [6, 1, gl.UNSIGNED_BYTE, 15, true], [7, 2, gl.HALF_FLOAT, 16], [8, 1, gl.UNSIGNED_BYTE, 20, true]];
    this.menVao = vertexArray(gl, vb, 24, MEN, ib); this.menBuffers = [vb, ib]; this.menUsed = [men.vertices, men.indices]; this.menRoom = [V, I]; this.men = men; this.menRaw = [bytes, new Uint32Array(menData, men.vertices * 24, men.indices)];
    this.poses = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.poses); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 120, men.frames); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 120, men.frames, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(menData, men.vertices * 24 + men.indices * 4, 120 * men.frames * 4)); nearest(gl, gl.TEXTURE_2D);
    this.wallPictures(new Uint8Array(walls)); this.noise(); this.shadowMaps(); this.plants.portraits();
  }
  get menInfo(): MenInfo { return this.men!; }
  finish(): void { for (const p of Object.values(this.programs)) p.finish(); this.bridge.finish(); }

  /** Walls as the game has them: BC7, all levels of one layer after the other in one file. */
  private wallPictures(data: Uint8Array): void {
    const { gl } = this, bptc = gl.getExtension('EXT_texture_compression_bptc'), soft = gl.getExtension('EXT_texture_filter_anisotropic'); if (!bptc) throw new Error('This graphics chip cannot read the compressed pictures');
    const sizes: number[] = []; for (let s = 512; s >= 4; s >>= 1) sizes.push((s >> 2) ** 2 * 16); const layers = Math.round(data.length / (sizes.reduce((a, b) => a + b, 0) + 32)), t = this.walls = gl.createTexture()!; let at = 0;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, sizes.length, bptc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT, 512, 512, layers); sizes.forEach((n, l) => { gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, 0, 512 >> l, 512 >> l, layers, bptc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT, data.subarray(at, at + n * layers)); at += n * layers; });
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT); if (soft) gl.texParameteri(gl.TEXTURE_2D_ARRAY, soft.TEXTURE_MAX_ANISOTROPY_EXT, 2);
  }
  /** Fine noise around one half, the same average on every level. */
  private noise(): void {
    const { gl } = this, N = 256, a = new Uint8Array(N * N), f = new Float32Array(N * N); let s = 7; const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [cells, k] of [[256, 0.5], [128, 0.45], [64, 0.35], [16, 0.25], [8, 0.2]]) { const g = Float32Array.from({ length: cells * cells }, () => rnd() - 0.5), w = N / cells, at = (p: number, q: number): number => g[(q % cells) * cells + p % cells]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / w, v = y / w, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j; f[y * N + x] += k * ((at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv); } }
    for (let i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(255, 127.5 + f[i] * 48));
    this.grain = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, a); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  private frameOf(attach: () => void): WebGLFramebuffer { const { gl } = this, f = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); attach(); return f; }
  private shadowMaps(): void {
    const { gl } = this, map = (w: number, h: number): WebGLTexture => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }, only = (t: WebGLTexture) => () => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); };
    this.shadow = map(FAR_MAP, FAR_MAP + NEAR_MAP); this.shadowTo = this.frameOf(only(this.shadow)); this.still = map(NEAR_MAP, NEAR_MAP); this.stillTo = this.frameOf(only(this.still));
  }
  /** The canvas and the picture behind it, for a window of this many pixels. */
  resize(w: number, h: number): void {
    const { gl, knobs } = this, k = Math.min(1, Math.sqrt(knobs.pixels / (w * h))), W = Math.max(16, Math.round(w * k)), H = Math.max(16, Math.round(h * k)), out = Math.min(1, Math.sqrt(1280 * 800 / (w * h))); this.canvas.width = Math.round(w * Math.max(out, k)); this.canvas.height = Math.round(h * Math.max(out, k)); if (W === this.width && H === this.height) return; this.width = W; this.height = H;
    if (this.picture) { gl.deleteTexture(this.picture); gl.deleteRenderbuffer(this.depth); gl.deleteFramebuffer(this.to); }
    const t = this.picture = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    this.depth = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
    this.to = this.frameOf(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth); });
  }
  private sky(name: string): WebGLTexture | null {
    const had = this.skies.get(name); if (had || !name || this.skyAsked.has(name)) return had ?? null; this.skyAsked.add(name); const { gl } = this;
    void this.assets.buffer(`lean/sky/${name}`).then(async (b) => { const im = await createImageBitmap(new Blob([b]), { imageOrientation: 'flipY' }), t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); im.close(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.skies.set(name, t); }).catch((e: unknown) => console.warn('No sky', name, (e as Error).message)); return null;
  }
  get settled(): boolean { return this.town.settled && this.ground.settled && this.skies.size >= this.skyAsked.size; }

  private readonly bind = (unit: number, target: number, texture: WebGLTexture): void => { this.gl.activeTexture(this.gl.TEXTURE0 + unit); this.gl.bindTexture(target, texture); };
  private readonly drawn = (triangles: number): void => { this.draws++; this.triangles += triangles; };
  private readonly pass: Batches;

  // ---- shadows
  /** Something that stands has changed. The kept maps are drawn again soon, together with whatever else changes until then. */
  dirty(x: number, z: number): void { if (Math.hypot(x - this.nearAt[0], z - this.nearAt[2]) < 120) this.stale = true; if (Math.hypot(x - this.farAt[0], z - this.farAt[2]) < 400) this.staleFar = true; }
  private aim(clip: Mat, uv: Mat, at: number[], sun: number[], half: number): void {
    // Light space: z towards the sun, x flat.
    const [x, y, z] = sun, l = Math.hypot(x, z) || 1, X = [z / l, 0, -x / l], Y = [y * X[2] - z * X[1], z * X[0] - x * X[2], x * X[1] - y * X[0]], c = (A: number[]): number => A[0] * at[0] + A[1] * at[1] + A[2] * at[2], size = half === NEAR_HALF ? NEAR_MAP : FAR_MAP, texel = 2 * half / size, cx = Math.round(c(X) / texel) * texel, cy = Math.round(c(Y) / texel) * texel, cz = c(sun);
    for (let i = 0; i < 3; i++) { clip[i * 4] = X[i] / half; clip[i * 4 + 1] = Y[i] / half; clip[i * 4 + 2] = -sun[i] / DEEP * 2; clip[i * 4 + 3] = 0; } clip[12] = -cx / half; clip[13] = -cy / half; clip[14] = cz / DEEP * 2; clip[15] = 1;
    for (let i = 0; i < 16; i++) uv[i] = i % 4 === 3 ? clip[i] : clip[i] * 0.5 + (i > 11 ? 0.5 : 0);
  }
  private castTown(clip: Mat, x: number, z: number, detail: number, plants: boolean): void {
    const { gl, cast } = this; planes(cast, clip); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); const p = this.programs.townDepth.use(); p.mat('uLight', clip).float('uScale', 1 / 128); this.town.draw(p, cast, x, z, detail, 0, this.pass); if (plants) this.plants.cast(clip); gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  private menShape: Attribute[] = [];
  /** Larger buffers for the outfits, with everything that is in them. Without room an outfit was left out, and whoever wore it was not there. It should never come to this: it costs one picture of 150 to 300 ms on a small chip, so there is room for all from the start. */
  private enlarge(corners: number, ends: number): void {
    const { gl } = this, room = [corners, ends].map((n, i) => n > this.menRoom[i] ? Math.ceil(n * 1.15) : this.menRoom[i]); gl.bindVertexArray(null);
    this.menBuffers = this.menBuffers.map((old, i) => {
      if (room[i] === this.menRoom[i]) return old; const size = i ? 4 : 24, b = gl.createBuffer()!, target = i ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
      gl.bindBuffer(target, b); gl.bufferData(target, room[i] * size, gl.STATIC_DRAW); gl.bindBuffer(gl.COPY_READ_BUFFER, old); gl.copyBufferSubData(gl.COPY_READ_BUFFER, target, 0, 0, this.menUsed[i] * size); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.deleteBuffer(old); return b;
    }) as [WebGLBuffer, WebGLBuffer];
    gl.deleteVertexArray(this.menVao); this.menVao = vertexArray(gl, this.menBuffers[0], 24, this.menShape, this.menBuffers[1]); this.menRoom = room; note(`room for outfits: ${room.join(' corners, ')} triangle ends`);
  }
  /** The baked meshes, until the crowd has made its coarsest form of them. */ private menRaw: [Uint8Array, Uint32Array] | null = null;
  setCrowd(crowd: LeanCrowd): void { this.crowd = crowd; if (this.menRaw) crowd.fresh.push({ vertices: new Uint8Array(0), indices: crowd.coarsen(...this.menRaw) }); this.menRaw = null; }
  private menPass(p: Program): void { const { gl } = this; p.int('uTable', 2).int('uPoses', 3).int('uDress', 4).int('uLive', 5); this.bind(2, gl.TEXTURE_2D, this.menTable.texture); this.bind(3, gl.TEXTURE_2D, this.poses); this.bind(4, gl.TEXTURE_2D, this.dress); this.bind(5, gl.TEXTURE_2D, this.live.texture); gl.bindVertexArray(this.menVao); gl.disable(gl.CULL_FACE); }
  private shadows(f: LeanFrame): void {
    const { gl, knobs } = this, sun = f.light.sunDirection, moved = Math.hypot(sun[0] - this.sunAt[0], sun[1] - this.sunAt[1], sun[2] - this.sunAt[2]) > 0.006; if (!knobs.shadows || f.light.sun[1] <= 0 || sun[1] < 0.005) return; this.staleAge++;
    const at = Array.from(f.centre), w = f.world, l = Math.hypot(w[8], w[10]) || 1, fx = -w[8] / l, fz = -w[10] / l; if (moved) { this.sunAt = [...sun]; this.nearAt[0] = this.farAt[0] = Infinity; }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); let kept = false; const again = this.staleAge > 12;
    if (Math.hypot(at[0] - this.farAt[0], at[2] - this.farAt[2]) > 40 || this.staleFar && again && !this.stale) { this.staleFar = false; this.staleAge = 0; kept = true; this.farAt = [at[0] + fx * 60, at[1], at[2] + fz * 60]; this.aim(this.farClip, this.farM, this.farAt, sun, FAR_HALF); this.farAt = [...at]; this.clock.begin('far shadows'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo); gl.viewport(0, 0, FAR_MAP, FAR_MAP); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, FAR_MAP, FAR_MAP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); this.castTown(this.farClip, at[0], at[2], -1, false); this.clock.end(); }
    const ahead = [at[0] + fx * 14, at[1], at[2] + fz * 14];
    if ((Math.hypot(ahead[0] - this.nearAt[0], ahead[2] - this.nearAt[2]) > 5 || Math.abs(ahead[1] - this.nearAt[1]) > 6 || this.stale && again) && (!kept || !Number.isFinite(this.nearAt[0]))) { this.stale = false; this.staleAge = 0; this.nearAt = ahead; this.aim(this.nearClip, this.nearM, ahead, sun, NEAR_HALF); this.clock.begin('near shadows'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.stillTo); gl.viewport(0, 0, NEAR_MAP, NEAR_MAP); gl.clear(gl.DEPTH_BUFFER_BIT); this.castTown(this.nearClip, ahead[0], ahead[2], 140, true); this.clock.end(); }
    // The kept map, and on top of it whoever moves.
    this.clock.begin('moving shadows'); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.stillTo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.shadowTo); gl.blitFramebuffer(0, 0, NEAR_MAP, NEAR_MAP, 0, FAR_MAP, NEAR_MAP, FAR_MAP + NEAR_MAP, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    if (knobs.shadows === 2) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo); gl.viewport(0, FAR_MAP, NEAR_MAP, NEAR_MAP); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, FAR_MAP, NEAR_MAP, NEAR_MAP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
      const { crowd } = this; if (crowd?.rows) { const p = this.programs.menDepth.use().mat('uLight', this.nearClip); this.menPass(p); this.pass.men(p, crowd, 'shadow'); }
      this.bridge.drawShadows(this.nearClip); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.SCISSOR_TEST);
    }
    this.clock.end();
  }

  /** Brightness of what the camera sees at the spots of eye.ts, as powers of two in nits, before any exposure and a few frames late. `readings` counts them since the last cut. */
  readonly levels = new Float32Array(ACROSS * DOWN); readings = 0; private asked_ = 0; private meterTo!: WebGLFramebuffer; private readonly reads: { buffer: WebGLBuffer; fence: WebGLSync | null; exposure: number; era: number }[] = []; private readonly byte = new Uint8Array(ACROSS * DOWN * 4); private beat = 0; /** Looks this many times in quick succession, after a cut. */ hasty = 8;
  /** A reading from before a cut says nothing about what comes after it. */
  forget(): void { this.asked_++; this.readings = 0; this.hasty = 8; }
  /** Asks every few frames and never waits for the answer. */
  private curve: WebGLTexture | null = null; private curveTo: WebGLFramebuffer[] = []; private readonly developed = new Float64Array(17).fill(NaN);
  /** Works out the film for every colour of the table, when the look has changed by more than anyone could see. */
  private develop(g: Finish): void {
    const { gl, developed: d } = this, now = [g.film[0], g.film[1], g.film[2], g.pull[0], g.pull[1], g.pull[2], g.pull[3], g.shadows[0], g.shadows[1], g.shadows[2], g.highlights[0], g.highlights[1], g.highlights[2], g.tint[0], g.tint[1], g.tint[2], g.tint[3]];
    if (now.every((v, i) => Math.abs(v - d[i]) < 0.003)) return; d.set(now);
    if (!this.curve) {
      const t = this.curve = gl.createTexture()!; this.bind(3, gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGB10_A2, CURVE, CURVE, CURVE);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, side, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      for (let i = 0; i < CURVE; i++) this.curveTo.push(this.frameOf(() => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, i)));
    }
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, null); gl.viewport(0, 0, CURVE, CURVE); gl.bindVertexArray(this.empty); const p = this.programs.curve.use().vec('uFilm', now[0], now[1], now[2], 0).vec('uPull', now[3], now[4], now[5], now[6]).vec('uShadows', now[7], now[8], now[9]).vec('uHighlights', now[10], now[11], now[12]).vec('uTint', now[13], now[14], now[15], now[16]);
    for (let i = 0; i < CURVE; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.curveTo[i]); p.float('uSeed', i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  }
  /** Picks up what `meter` measured. Before anything of this frame has been sent: reading waits until the driver has gone through all that came before. */
  private read(): void {
    const { gl, reads } = this; for (const r of reads) if (r.fence && gl.getSyncParameter(r.fence, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(r.fence); r.fence = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, r.buffer); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.byte); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); if (r.era !== this.asked_) continue; const off = Math.log2(r.exposure); for (let y = 0; y < DOWN; y++) for (let x = 0; x < ACROSS; x++) { const o = ((DOWN - 1 - y) * ACROSS + x) * 4; this.levels[y * ACROSS + x] = (this.byte[o] + this.byte[o + 1] / 255) / 256 * 18 - 14 - off; } this.readings++; }
  }
  private meter(W: number, H: number): void {
    const { gl, reads } = this;
    if (++this.beat % (this.hasty > 0 ? 4 : 16)) return; if (this.hasty > 0) this.hasty--; let r = reads.find((q) => !q.fence); if (!r) { if (reads.length > 2) return; const b = gl.createBuffer()!; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, this.byte.length, gl.STREAM_READ); reads.push(r = { buffer: b, fence: null, exposure: 1, era: 0 }); } r.exposure = this.f.light.exposure; r.era = this.asked_;
    if (!this.meterTo) { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, ACROSS, DOWN); this.meterTo = this.frameOf(() => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.meterTo); gl.viewport(0, 0, ACROSS, DOWN); this.programs.meter.use().int('uPicture', 1).vec('uShare', W / this.width, H / this.height); this.bind(1, gl.TEXTURE_2D, this.picture!); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, r.buffer); gl.readPixels(0, 0, ACROSS, DOWN, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); r.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  }

  private f!: LeanFrame; private lampCount = 0; private readonly right = [1, 0, 0]; private readonly up = [0, 1, 0]; private side = 0;
  private readonly frameData = new Float32Array(140); private frameBlock: WebGLBuffer | null = null; private nearBlock: WebGLBuffer | null = null; /** Whether this picture's light has gone to the chip. */ private told = false;
  /** Lamps that reach something, as the mask of `reaching`, and where in the buffer they lie. */
  private readonly slots = new Map<number, number>(); private nearData = new Float32Array(0); private stride = 0; private slot = -1; private readonly asked = new Set<number>();
  /** Everything that is the same for the whole picture, see BLOCKS in shaders.ts. The sets of lamps the last picture needed go along, because this one will need nearly the same. */
  private tell(): void {
    const { gl, f, frameData: d } = this, l = f.light, r = f.rooms; let at = 0; const put = (a: ArrayLike<number>, n: number, last = 0): void => { for (let i = 0; i < n; i++) d[at + i] = a[i]; if (n === 3) d[at + 3] = last; at += n === 3 ? 4 : n; }; this.told = true;
    put(this.vp, 16); put(this.nearM, 16); put(this.farM, 16); put(l.air, 4); put(l.mist, 4); put(f.eye, 3, f.indoor); put(l.sunDirection, 3, l.exposure); put(l.sun, 3, f.dawn.lens); put(l.skyUp, 3, f.dawn.mirror); put(l.skySide, 3, f.dawn.print); put(l.bounce, 3, this.falling?.wet ?? 0); put(l.fog, 3, this.falling?.white ?? 0); put(l.fogSun, 3); put(r.gain, 3);
    for (const v of [r.low, r.scale]) for (let i = 0; i < 4; i++) { for (let k = 0; k < 3; k++) d[at + k] = v[i * 3 + k]; at += 4; } put(r.rows, 16);
    if (!this.frameBlock) { this.frameBlock = gl.createBuffer(); this.nearBlock = gl.createBuffer(); const step = (gl.getParameter(gl.UNIFORM_BUFFER_OFFSET_ALIGNMENT) as number) || 256; this.stride = Math.ceil(640 / step) * step / 4; this.nearData = new Float32Array(this.stride * SLOTS); }
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.frameBlock); gl.bufferData(gl.UNIFORM_BUFFER, d, gl.STREAM_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.frameBlock);
    // Slot 0 has all lamps. It also serves whoever comes when there is no slot left.
    const all = (1 << this.lampCount) - 1, before = [...this.asked]; this.slots.clear(); this.asked.clear(); this.lay(all, 0); for (const mask of before) if (mask !== all && !((mask | mask >> 8) & 255 & ~all) && this.slots.size < SLOTS / 2) this.lay(mask, this.slots.size);
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.nearBlock); gl.bufferData(gl.UNIFORM_BUFFER, this.nearData, gl.STREAM_DRAW); this.slot = -1; this.reachOf(0);
  }
  /** The lamps that count move together, so that the shader has nothing to skip: first those for pixels, bits 0 to 7, then those for corners, 8 to 15. */
  private lay(key: number, slot: number): void {
    const { nearData: d, lampA, lampB, lampC, lampLow, lampHigh } = this, o = slot * this.stride; this.slots.set(key, slot); let n = 0;
    for (let q = 0; q < 16; q++) { const i = q & 7; if (!(key >> q & 1)) continue; for (let k = 0; k < 4; k++) { d[o + n * 4 + k] = lampA[i * 4 + k]; d[o + 32 + n * 4 + k] = lampB[i * 4 + k]; } for (let k = 0; k < 3; k++) { d[o + 64 + n * 4 + k] = lampC[i * 3 + k]; d[o + 96 + n * 4 + k] = lampLow[i * 3 + k]; d[o + 128 + n * 4 + k] = lampHigh[i * 3 + k]; } d[o + 67 + n * 4] = this.lampMore[i * 2]; d[o + 99 + n * 4] = this.lampMore[i * 2 + 1]; n++; }
  }
  /** Points the shaders at a set of lamps and says how many there are. */
  private reachOf(mask: number): number {
    const { gl } = this, all = (1 << this.lampCount) - 1; let slot = mask ? this.slots.get(mask) : 0; if (mask) this.asked.add(mask);
    if (slot === undefined) { if (this.slots.size < SLOTS) { slot = this.slots.size; this.lay(mask, slot); gl.bindBuffer(gl.UNIFORM_BUFFER, this.nearBlock); gl.bufferSubData(gl.UNIFORM_BUFFER, slot * this.stride * 4, this.nearData, slot * this.stride, 160); } else { slot = 0; mask = all; } }
    if ((mask || this.slot < 0) && slot !== this.slot) { this.slot = slot; gl.bindBufferRange(gl.UNIFORM_BUFFER, 1, this.nearBlock, slot * this.stride * 4, 640); }
    let n = 0; for (let m = mask & 255; m; m &= m - 1) n++; return n;
  }
  /** The bridge selects lamps for each object. Avoid binding a default set that it immediately replaces. */
  private bindLight(p: Program): void {
    if (!this.told) this.tell();
    p.use().int('uShadow', 0).int('uProbes', 9);
  }
  /** Gives a program everything that light needs. */
  readonly lit = (p: Program, lamps = 8): Program => {
    this.bindLight(p); this.setReach(p, (1 << Math.min(lamps, this.lampCount)) - 1 | this.f.rooms.count << 8);
    return p;
  };
  /**
   * Which lamps and rooms reach a box. Bits 0 to 7: one for each lamp that adds anything one could see there, 8 to 10: the last furnished room that touches it, plus one,
   * 11 and 12: the first. Every lamp in the list is worked out for every pixel, so a wall must not carry those that shine elsewhere.
   * With `fine` corners, bits 13 to 20 take the lamps that shine all round from so far away that nobody could tell whether pixels or corners were lit.
   */
  private reaching(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, most: number, rooms = true, fine = false): number {
    const { lampA: A, lampMost: M, lampLow: L, lampHigh: H, f } = this, r = f.rooms, n = this.lampCount, { shine } = this; if (!this.knobs.near) return (1 << Math.min(most, n)) - 1 | (rooms ? r.count << 8 : 0); const least = LEAST_SEEN / f.light.exposure; let lamps = 0, first = 0, last = 0, many = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 4, k = i * 3; if (x1 < L[k] || x0 > H[k] || y1 < L[k + 1] || y0 > H[k + 1] || z1 < L[k + 2] || z0 > H[k + 2]) continue;
      const a = Math.max(x0 - A[o], 0, A[o] - x1), b = Math.max(y0 - A[o + 1], 0, A[o + 1] - y1), c = Math.max(z0 - A[o + 2], 0, A[o + 2] - z1), d2 = a * a + b * b + c * c, fade = 1 - (d2 / (A[o + 3] * A[o + 3])) ** 2, thin = Math.max(d2 + this.lampMore[i * 2], 0.12);
      if (fade > 0 && M[i] * fade * fade > least * thin) { lamps |= 1 << (fine && d2 > SOFT && this.lampB[o + 3] < -1 ? i + 13 : i); shine[i] = x1 - x0 > WIDE ? -i : M[i] * fade * fade / thin; many++; }
    }
    // More than it may carry: the weakest go, and from something wide, like a ceiling, those furthest from the lens, where the list ends. With the first four for everything, whatever stood under a lamp further off was black on a bright floor.
    for (; many > most; many--) { let weak = -1; for (let i = 0; i < n; i++) if (lamps >> i & 1 && (weak < 0 || shine[i] < shine[weak])) weak = i; if (weak < 0) break; lamps &= ~(1 << weak); }
    if (rooms) for (let i = 0; i < r.count; i++) { const o = i * 3, q = i * 4, l = r.low, s = r.scale, m = r.rows; if (x1 + 0.25 > l[o] - 0.5 / s[o] && x0 - 0.25 < l[o] + (m[q] - 0.5) / s[o] && y1 + 0.25 > l[o + 1] - 0.5 / s[o + 1] && y0 - 0.25 < l[o + 1] + (m[q + 1] - 0.5) / s[o + 1] && z1 + 0.25 > l[o + 2] - 0.5 / s[o + 2] && z0 - 0.25 < l[o + 2] + (m[q + 2] - 0.5) / s[o + 2]) { if (!last) first = i; last = i + 1; } }
    return lamps | last << 8 | first << 11;
  }
  /** Tells a program which lamps and rooms to work out. */
  private setReach(p: Program, state: number): void { const soft = state >> 13; let n = 0; for (let m = soft; m; m &= m - 1) n++; p.int('uVolumes', state >> 8 & 7).int('uVolFrom', state >> 11 & 3).int('uLamps', this.reachOf(state & 255 | soft << 8)).int('uSmooth', this.slot ? n : 0); }
  /** Up to three programs that draw the same thing: bare, with lamps, with lamps and rooms. Each is made ready the first time a picture needs it. */
  private family(ready: (p: Program) => void, bare: Program, lamps: Program, rooms: Program | null = null, fine = false): Touch & { begin(): Program } {
    const all = [bare, lamps, rooms ?? lamps], group = (state: number): number => (this.knobs.near < 2 || state >> 8 & 31 ? 2 : state & 255 ? 1 : 0); let done = new Set<Program>();
    return {
      of: (x0, y0, z0, x1, y1, z1) => this.reaching(x0, y0, z0, x1, y1, z1, 8, !!rooms, fine), group,
      set: (p, state) => { const q = all[group(state)]; if (!done.has(q)) { done.add(q); ready(q); } else if (q !== p) q.use(); this.setReach(q, state); return q; },
      begin: () => { done = new Set(); return bare; },
    };
  }
  /** The same for things from the scene, some of which turn to the lens or burn. */
  private readonly litThings = { near: (p: Program, x: number, y: number, z: number, r: number, rooms: boolean): void => this.setReach(p, r < 0 ? (1 << Math.min(4, this.lampCount)) - 1 | (rooms ? this.f.rooms.count << 8 : 0) : this.reaching(x - r, y - r, z - r, x + r, y + r, z + r, 4, rooms)), apply: (p: Program): void => { this.bindLight(p); const { gl } = this; gl.uniform3f(p.loc('uRight'), this.right[0], this.right[1], this.right[2]); gl.uniform3f(p.loc('uUp'), this.up[0], this.up[1], this.up[2]); p.float('uTime', this.f.time).float('uSunSide', this.side); } };

  /** The two lamps that shine brightest on each man, three on whoever is near, written into his row. One set for all of them left everybody black who stood under any other lamp. */
  private lightMen(crowd: LeanCrowd): void {
    const { lampA: A, lampB: B, lampMost: M, lampLow: L, lampHigh: H, lampCount: n, f } = this, { table: t, live } = crowd, least = LEAST_SEEN / f.light.exposure;
    for (let r = 0; r < crowd.rows; r++) {
      const q = r * 12; let x = t[q], y = t[q + 1] + 1, z = t[q + 2]; t[q + 9] = t[q + 10] = t[q + 11] = -1; if (!n) continue;
      // Bones of his own lie where he stands already. The third is his chest.
      if (t[q + 6] < 0 && t[q + 3] >= 0) { const b = (-1 - t[q + 6]) * 480 + 36, u = live[b + 1] * 1.2 + live[b + 3], w = live[b + 9] * 1.2 + live[b + 11]; x += u * t[q + 4] + w * t[q + 5]; y += live[b + 5] * 1.2 + live[b + 7] - 1; z += w * t[q + 4] - u * t[q + 5]; }
      let one = -1, two = -1, three = -1, a = least, b = least, c = least;
      for (let i = 0; i < n; i++) {
        const o = i * 4, k = i * 3; if (x < L[k] || x > H[k] || y < L[k + 1] || y > H[k + 1] || z < L[k + 2] || z > H[k + 2]) continue; const dx = x - A[o], dy = y - A[o + 1], dz = z - A[o + 2], d2 = dx * dx + dy * dy + dz * dz, fade = 1 - (d2 / (A[o + 3] * A[o + 3])) ** 2; if (fade <= 0) continue;
        let v = M[i] * fade * fade / Math.max(d2 + this.lampMore[i * 2], 0.12); if (v <= c) continue; const edge = B[o + 3]; if (edge > -1) { const d = Math.sqrt(d2) || 1, on = (dx * B[o] + dy * B[o + 1] + dz * B[o + 2]) / d; v *= Math.max(0.02, Math.min(1, (on - edge + 0.12) / ((1 - edge) * 0.35 + 0.12))); }
        if (v > a) { three = two; c = b; two = one; b = a; one = i; a = v; } else if (v > b) { three = two; c = b; two = i; b = v; } else if (v > c) { three = i; c = v; }
      }
      t[q + 9] = one; t[q + 10] = two; t[q + 11] = three;
    }
  }

  private upload(): void {
    const { gl, crowd } = this; if (!crowd) return; crowd.finish(); this.lightMen(crowd); this.menTable.data.set(crowd.table.subarray(0, crowd.rows * 12)); this.menTable.send(crowd.rows); if (crowd.uploads) { this.live.data.set(crowd.live.subarray(0, crowd.uploads * 480)); this.live.send(crowd.uploads); }
    if (crowd.dressRows > crowd.dressFrom) { gl.bindTexture(gl.TEXTURE_2D, this.dress); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, crowd.dressFrom, 32, crowd.dressRows - crowd.dressFrom, gl.RGBA, gl.UNSIGNED_BYTE, crowd.dress, crowd.dressFrom * 128); crowd.dressFrom = crowd.dressRows; }
    for (const { vertices, indices } of crowd.fresh.splice(0)) {
      note(`outfit of ${indices.length / 3} triangles`);
      const n = vertices.length / 24; if (this.menUsed[0] + n > this.menRoom[0] || this.menUsed[1] + indices.length > this.menRoom[1]) this.enlarge(this.menUsed[0] + n, this.menUsed[1] + indices.length);
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.menBuffers[0]); gl.bufferSubData(gl.ARRAY_BUFFER, this.menUsed[0] * 24, vertices); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.menBuffers[1]); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, this.menUsed[1] * 4, indices); this.menUsed[0] += n; this.menUsed[1] += indices.length;
    }
  }

  /** Sets up the camera. Whoever lists things for this picture needs `vp` first. */
  look(f: LeanFrame): void {
    this.f = f; this.told = false; const w = f.world; this.viewM.set(f.view as Float32Array); perspective(this.proj, f.fov, f.aspect, 0.1, 2600); multiply(this.vp, this.proj, this.viewM); planes(this.seen, this.vp);
    for (let i = 0; i < 3; i++) { this.right[i] = w[i]; this.up[i] = w[4 + i]; } const s = f.light.sunDirection; this.side = (w[0] * s[0] + w[1] * s[1] + w[2] * s[2]) * 0.5;
    this.lampCount = Math.min(8, f.lamps.length); f.lamps.slice(0, 8).forEach((l, i) => { this.lampA.set([l.at[0], l.at[1], l.at[2], l.reach], i * 4); this.lampB.set([l.to[0], l.to[1], l.to[2], l.cone], i * 4); this.lampC.set(l.color, i * 3); this.lampMost[i] = Math.max(this.lampC[i * 3], this.lampC[i * 3 + 1], this.lampC[i * 3 + 2]); this.lampMore[i * 2] = l.core; this.lampMore[i * 2 + 1] = l.solid; this.lampLow.set(l.low, i * 3); this.lampHigh.set(l.high, i * 3); });
    const { gl } = this, r = f.rooms; if (!this.probes) { this.probes = gl.createTexture()!; gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_3D, this.probes); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, 192, 128, 64); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v); }
    gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_3D, this.probes); if (r.count && r.version !== this.probed) { this.probed = r.version; gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 128); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, 192, Math.min(128, r.height), 64, gl.RGBA, gl.HALF_FLOAT, r.data); gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0); }
  }
  draw(f: LeanFrame): void {
    const { gl, knobs, vp, seen, crowd, bridge, lit, drawn, clock } = this, P = this.programs, x = f.eye[0], z = f.eye[2]; this.draws = this.triangles = 0; clock.collect(); this.read();
    gl.bindVertexArray(null); this.town.stream(x, z); if (this.beat % 4 === 0 || !this.settled) this.ground.stream(x, z, this.bridge.playing ? 1 : 4); this.plants.sort(x, z); this.upload(); gl.disable(gl.BLEND); this.shadows(f);

    const W = Math.max(8, Math.round(this.width * this.share)), H = Math.max(8, Math.round(this.height * this.share));
    const part = (name: string): void => { clock.end(); clock.begin(name); const t = this.triangles + bridge.triangles; this.parts[last] = (this.parts[last] ?? 0) + t - told; told = t; last = name; }; let last = 'shadow', told = 0;
    part('first'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.to); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); this.bind(0, gl.TEXTURE_2D, this.shadow);
    // The depth of the near houses before everything else. Rooms are small and full of walls, and furniture, cars and people mostly stand behind some:
    // without this pass every pixel of them would be painted several times over.
    // A hair further back than it is: the second program does not always come out at the very same depth, and where it came out behind this pass, the floor had square holes.
    // The colours write the true depth afterwards, before marks, blood and panes.
    if (knobs.first) { gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); gl.colorMask(false, false, false, false); const p = P.townDepth.use().mat('uLight', vp).float('uScale', 1 / 128); this.town.draw(p, seen, x, z, Math.min(knobs.detail, knobs.first), knobs.rooms, this.pass, false, true); gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.CULL_FACE); }
    part('things');
    this.bind(5, gl.TEXTURE_2D_ARRAY, this.walls); bridge.onKind = knobs.split ? (name) => part(name) : null; bridge.drawSolid(this.litThings); bridge.onKind = null;
    part('men'); if (crowd?.rows) for (const level of [0, 1] as const) { if (!crowd.groups.some((g) => Math.min(g.level, 1) === level)) continue; const p = lit(level ? P.menFar : P.men); if (level && knobs.near && f.indoor < 0.5) p.int('uVolumes', 0); this.menPass(p); if (!level) { p.int('uGrain', 6); this.bind(6, gl.TEXTURE_2D, this.grain); } this.pass.men(p, crowd, level); }
    part('town'); const houses = (p: Program): void => { lit(p).float('uScale', 1 / 128).int('uWalls', 1).float('uNight', f.light.night).int('uLit', 11).vec('uPane', f.panes[0], f.panes[1]); this.bind(11, gl.TEXTURE_2D, this.town.lit); }, walls = this.family(houses, P.townBare, P.townLamps, P.town); this.bind(1, gl.TEXTURE_2D_ARRAY, this.walls); gl.enable(gl.CULL_FACE);
    this.town.draw(walls.begin(), seen, x, z, knobs.detail, knobs.rooms, this.pass, false, false, walls); gl.disable(gl.CULL_FACE); this.ground.drawStreets(walls.begin(), seen, drawn, walls);
    part('plants'); this.plants.draw(lit, f.time, f.light.wind, drawn);
    part('ground'); gl.enable(gl.CULL_FACE); this.bind(2, gl.TEXTURE_2D, this.grain);
    const photo = this.family((p) => { lit(p).float('uSide', 64).int('uGround', 1).int('uGrain', 2).int('uOpen', 3); }, P.groundBare, P.ground, null, knobs.near === 2), land = this.family((p) => { lit(p).int('uGrain', 2); }, P.land, P.land);
    this.ground.draw((map) => { this.bind(1, gl.TEXTURE_2D_ARRAY, map); this.bind(3, gl.TEXTURE_2D_ARRAY, this.ground.sky); return photo; }, land, seen, x, z, drawn);
    this.plants.drawCards(lit, drawn);
    { const p = P.sky.use(), t = this.turn, tan = Math.tan(f.fov * Math.PI / 360), l = f.light, a = this.sky(f.skies[0]), b = this.sky(f.skies[1]), g = f.light.gains; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) t[c * 3 + r] = f.world[c * 4 + r]; gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.uniformMatrix3fv(p.loc('uTurn'), false, t); p.vec('uLens', tan * f.aspect, tan, 0, 0).vec('uAir', l.air[0], l.air[1], l.air[2], l.air[3]).vec('uMist', l.mist[0], l.mist[1], l.mist[2], l.mist[3]).vec('uFog', l.fog[0] * l.exposure, l.fog[1] * l.exposure, l.fog[2] * l.exposure).vec('uFogSun', l.fogSun[0] * l.exposure, l.fogSun[1] * l.exposure, l.fogSun[2] * l.exposure).vec('uSunDir', l.sunDirection[0], l.sunDirection[1], l.sunDirection[2]).float('uHigh', f.eye[1]).int('uSky', 1).int('uSky2', 2); const one = a ?? b; if (one) { this.bind(1, gl.TEXTURE_2D, one); this.bind(2, gl.TEXTURE_2D, b ?? one); p.vec('uGain', a ? g[0] : g[1], g[1], a && b ? f.skyMix : 0); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); drawn(1); } }

    // Whatever can be seen through, from the ground up: dark spots under feet, marks, panes, and at the end smoke and sparks.
    part('hidden'); bridge.hidden.test(vp);
    part('clear'); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (f.spotCount) { gl.bindBuffer(gl.ARRAY_BUFFER, this.spotBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.spots, 0, Math.min(f.spotCount, SPOTS) * 4); P.spots.use().mat('uViewProj', vp); gl.bindVertexArray(this.spotVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(f.spotCount, SPOTS)); drawn(f.spotCount * 2); }
    if (this.ground.hasWater) { lit(P.water, 4).int('uGrain', 2).float('uTime', f.time); this.bind(2, gl.TEXTURE_2D, this.grain); this.ground.drawWater(P.water, seen, drawn); }
    const m = f.marks, marks = Math.min(m.count, m.capacity, MARKS); if (marks) { if (this.marked !== m.version) { this.marked = m.version; gl.bindBuffer(gl.ARRAY_BUFFER, this.markBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, marks * 12); } lit(P.marks).int('uGrain', 2); this.bind(2, gl.TEXTURE_2D, this.grain); gl.bindVertexArray(this.markVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, marks); drawn(marks * 2); }
    if (knobs.rooms) { const panes = this.family(houses, P.pane, P.pane, P.pane); this.bind(1, gl.TEXTURE_2D_ARRAY, this.walls); this.town.draw(panes.begin(), seen, x, z, knobs.detail, knobs.rooms, this.pass, true, false, panes); }
    this.bind(5, gl.TEXTURE_2D_ARRAY, this.walls); bridge.drawClear(this.litThings); if (this.falling?.active) { gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.empty); this.falling.draw(gl, lit(P.fall, 3).int('uVolumes', 0), f.time, f.wind, 2 * Math.tan(f.fov * Math.PI / 360) / H, drawn); } gl.disable(gl.BLEND); gl.depthMask(true); part('last'); this.draws += bridge.draws; this.triangles += bridge.triangles;

    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); if (knobs.film) this.develop(f.grade); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); P.last.use().int('uPicture', 1).int('uCurve', 3).vec('uPixel', 1 / this.width, 1 / this.height).vec('uShare', W / this.width, H / this.height); { const g = f.grade, p = P.last, v = (n: string, a: ArrayLike<number>): void => { gl.uniform3f(p.loc(n), a[0], a[1], a[2]); }; p.vec('uFilm', g.film[0], g.film[1], g.film[2], g.film[3]).float('uCalm', g.grain).int('uPlain', knobs.film ? 0 : 1).float('uSeed', (f.time * 60) % 97); v('uGainBy', g.gain); if (knobs.film === 2) { p.vec('uPull', g.pull[0], g.pull[1], g.pull[2], g.pull[3]); v('uShadows', g.shadows); v('uHighlights', g.highlights); } } if (this.curve) this.bind(3, gl.TEXTURE_3D, this.curve); this.bind(1, gl.TEXTURE_2D, this.picture!); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); this.meter(W, H); gl.bindVertexArray(null); clock.end();
  }
}
