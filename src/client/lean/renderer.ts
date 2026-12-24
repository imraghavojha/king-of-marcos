import { Clock, Program, Table, buffer, mat, multiply, nearest, perspective, planes, sees, vertexArray, view, type GL, type Mat } from './gl.ts';
import { SHADERS, type ShaderName } from './shaders.ts';

/** What the modules hand over for one picture. Nothing here knows about missions, and nothing outside knows about WebGL. */
export interface LeanFrame {
  eye: ArrayLike<number>; yaw: number; pitch: number; roll: number; fov: number; time: number;
  light: Light; men: Men; player: Player | null;
}
/** Everything the weather and the hour decide, in the units of the full renderer. */
export interface Light {
  sunDirection: number[]; sun: number[]; skyUp: number[]; skySide: number[]; bounce: number[]; fog: number[]; fogSun: number[];
  /** Thickness of the air a metre, how fast it thins out upwards, the height it starts from, mist on the ground a metre. */
  air: number[]; exposure: number; /** How much brighter the sky is shown than it was photographed. */ skyGain: number; night: number; wind: number; haze: number[];
}
/** Rows of the soldiers' table: x y z height, cos sin pose dress, mud. Sorted into groups that share a mesh. */
export interface Men { readonly table: Float32Array; rows: number; groups: { kind: number; level: 0 | 1; first: number; count: number }[]; dress: Uint8Array; dressRows: number; dressFrom: number }
export interface Player { position: ArrayLike<number>; yaw: number; pose: number }

type Range = [first: number, count: number];
interface Town { tile: number; vertices: number; indices: number; tiles: { i: number; j: number; y: [number, number]; levels: Range[] }[] }
interface Cars { vertices: number; indices: number; kinds: Record<string, Range[]>; stand: [string, ...number[]][] }
export interface MenInfo { vertices: number; indices: number; frames: number; stances: string[]; kinds: { unit: number; contingent: number; stance: string; held: string; levels: Range[] }[]; poses: Record<string, Pose>; anims: string[] }
export interface Pose { first: number; count: number; loop: boolean; seconds: number; stride: number; hit?: number | null }
export interface PlayerInfo { vertices: number; indices: number; bones: number; frames: number; poses: Record<string, Pose>; hands: number[][] }
interface Variant { name: string; tree: boolean; boundRadius: number; boundHeight: number; lods: { bark: Range; leaf: Range }[] }

/** How far things reach, and how fine the picture is. These are the knobs when a machine does not make it. */
export interface Knobs { width: number; height: number; detail: number; trees: number; cards: number; men: number; menNear: number; cars: number; shadows: 0 | 1 | 2 }
export const KNOBS: Knobs = { width: 960, height: 540, detail: 105, trees: 42, cards: 420, men: 220, menNear: 12, cars: 48, shadows: 2 };

const NEAR_MAP = 1024, FAR_MAP = 2048, NEAR_HALF = 26, FAR_HALF = 190, DEEP = 700;
export type Read = (path: string) => Promise<ArrayBuffer>;
const json = async <T>(read: Read, path: string): Promise<T> => JSON.parse(new TextDecoder().decode(await read(path))) as T;
async function unzip(data: ArrayBuffer): Promise<ArrayBuffer> { const h = new Uint8Array(data, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : data; }

export class LeanRenderer {
  readonly gl: GL; readonly clock: Clock; readonly knobs: Knobs; private readonly programs = {} as Record<ShaderName, Program>; private readonly canvas: HTMLCanvasElement;
  men!: MenInfo; player!: PlayerInfo; draws = 0; triangles = 0;
  private town!: Town; private townVao!: WebGLVertexArrayObject; private streets!: { vao: WebGLVertexArrayObject; tiles: { box: number[]; range: Range }[] };
  private cars!: Cars; private carVao!: WebGLVertexArrayObject; private carTable!: Table; private carKinds: { levels: Range[]; at: number[][] }[] = []; private carDraws: { range: Range; first: number; count: number }[] = [];
  private ground!: { vao: WebGLVertexArrayObject; count: number; coarse: number; tiles: { corner: number[]; layer: number; base: number; box: number[] }[] }; private land!: { vao: WebGLVertexArrayObject; count: number };
  private menVao!: WebGLVertexArrayObject; private menTable!: Table; private dress!: WebGLTexture; private poses!: WebGLTexture;
  private playerVao!: WebGLVertexArrayObject; private playerPoses!: WebGLTexture; private playerTable!: Table;
  private barkVao!: WebGLVertexArrayObject; private leafVao!: WebGLVertexArrayObject; private cardVao!: WebGLVertexArrayObject; private variants: Variant[] = []; private plants = new Float32Array(); private trees = 0; private plantTable!: Table; private plantDraws: { bark: Range; leaf: Range; first: number; count: number; near: boolean }[] = []; private cardCount = 0; private cardBuffer!: WebGLBuffer;
  private spotVao!: WebGLVertexArrayObject; private spotBuffer!: WebGLBuffer; private spots = new Float32Array(1024 * 4);
  private walls!: WebGLTexture; private groundMap!: WebGLTexture; private barkMap!: WebGLTexture; private leafMap!: WebGLTexture; private cards!: WebGLTexture; private sky!: WebGLTexture; private grain!: WebGLTexture; private readonly empty: WebGLVertexArrayObject;
  private shadow!: WebGLTexture; private still!: WebGLTexture; private shadowTo!: WebGLFramebuffer; private stillTo!: WebGLFramebuffer; private picture!: WebGLTexture; private depth!: WebGLRenderbuffer; private to!: WebGLFramebuffer;
  private readonly viewM = mat(); private readonly proj = mat(); private readonly vp = mat(); private readonly nearM = mat(); private readonly farM = mat(); private readonly nearClip = mat(); private readonly farClip = mat(); private readonly seen = new Float32Array(24); private readonly cast = new Float32Array(24);
  private nearAt = [Infinity, 0, 0]; private farAt = [Infinity, 0, 0]; private sunAt = [0, 0, 0]; private plantAt = [Infinity, 0]; private readonly turn = new Float32Array(9);

  constructor(canvas: HTMLCanvasElement, knobs: Partial<Knobs> = {}) {
    this.canvas = canvas; this.knobs = { ...KNOBS, ...knobs };
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false })!;
    if (!gl) throw new Error('This browser has no WebGL 2');
    gl.getExtension('EXT_color_buffer_half_float'); this.clock = new Clock(gl); this.empty = gl.createVertexArray()!;
    for (const [name, [v, f, d]] of Object.entries(SHADERS)) this.programs[name as ShaderName] = new Program(gl, name, v, f, d);
  }

  /** `read` gives a file of the game's own packs, `baked` one that was made for this renderer. */
  async load(read: Read, baked: Read, height: (x: number, z: number) => number, colourAt: (x: number, z: number) => number[], step: (name: string) => void = () => {}): Promise<void> {
    const { gl } = this;
    const [town, townData, cars, carData, men, menData, player, playerData, ground, groundData, plants, streets, streetData] = await Promise.all([
      json<Town>(baked, 'town.json'), baked('town.bin'), json<Cars>(baked, 'cars.json'), baked('cars.bin'), json<MenInfo>(baked, 'men.json'), baked('men.bin'), json<PlayerInfo>(baked, 'player.json'), baked('player.bin'),
      json<{ size: number; levels: number; tiles: [number, number][] }>(baked, 'ground.json'), baked('ground.bc1'), json<{ variants: Variant[]; bark: { vertices: number; indices: number }; leaf: { vertices: number; indices: number } }>(read, 'vegetation/plants.json'),
      json<{ vertices: number; tiles: { box: number[]; range: Range }[] }>(baked, 'streets.json'), baked('streets.bin'),
    ]);
    step('files');
    const mesh = (data: ArrayBuffer, vertices: number, stride: number, indices: number): [WebGLBuffer, WebGLBuffer] => [buffer(gl, gl.ARRAY_BUFFER, new Uint8Array(data, 0, vertices * stride)), buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(data, vertices * stride, indices))];
    const TOWN: Parameters<typeof vertexArray>[3] = [[0, 3, gl.SHORT, 0], [1, 2, gl.UNSIGNED_BYTE, 6, false, true], [2, 3, gl.BYTE, 8, true], [3, 1, gl.UNSIGNED_BYTE, 11, true], [4, 2, gl.UNSIGNED_SHORT, 12], [5, 4, gl.UNSIGNED_BYTE, 16, true]];
    const [tv, ti] = mesh(townData, town.vertices, 20, town.indices); this.town = town; this.townVao = vertexArray(gl, tv, 20, TOWN, ti);
    const [sv, si] = mesh(streetData, streets.vertices, 20, (streetData.byteLength - streets.vertices * 20) / 4); this.streets = { vao: vertexArray(gl, sv, 20, TOWN, si), tiles: streets.tiles };
    const [cv, ci] = mesh(carData, cars.vertices, 20, cars.indices); this.cars = cars; this.carVao = vertexArray(gl, cv, 20, TOWN, ci); this.carTable = new Table(gl, 3, Math.max(cars.stand.length, 1));
    this.carKinds = Object.entries(cars.kinds).map(([name, levels]) => ({ levels, at: cars.stand.filter((s) => s[0] === name).map((s) => s.slice(1) as number[]) }));
    const MEN: Parameters<typeof vertexArray>[3] = [[0, 3, gl.SHORT, 0, true], [1, 2, gl.UNSIGNED_BYTE, 6, false, true], [2, 3, gl.BYTE, 8, true], [3, 1, gl.UNSIGNED_BYTE, 11, true], [4, 1, gl.UNSIGNED_BYTE, 12, true], [5, 2, gl.UNSIGNED_BYTE, 13, false, true], [6, 1, gl.UNSIGNED_BYTE, 15, true], [7, 4, gl.UNSIGNED_BYTE, 16, true]];
    // The soldiers keep texture coordinates where the player has his colours. The last byte is the height for the mud, for both.
    const MEN_OWN: typeof MEN = [...MEN.slice(0, 7), [7, 1, gl.UNSIGNED_BYTE, 20, true]];
    const poses = (data: ArrayBuffer, at: number, width: number, rows: number): WebGLTexture => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, rows); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, rows, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(data, at, width * rows * 4)); nearest(gl, gl.TEXTURE_2D); return t; };
    const mudded = new Uint8Array(menData, 0, men.vertices * 24); for (let i = 0; i < men.vertices; i++) mudded[i * 24 + 19] = mudded[i * 24 + 20];
    const [mv, mi] = mesh(menData, men.vertices, 24, men.indices); this.men = men; void MEN_OWN; this.menVao = vertexArray(gl, mv, 24, MEN, mi); this.poses = poses(menData, men.vertices * 24 + men.indices * 4, 120, men.frames); this.menTable = new Table(gl, 3, 1024);
    this.dress = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.dress); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 32, 2048); nearest(gl, gl.TEXTURE_2D);
    const [pv, pi] = mesh(playerData, player.vertices, 24, player.indices); this.player = player; this.playerVao = vertexArray(gl, pv, 24, MEN, pi); this.playerPoses = poses(playerData, player.vertices * 24 + player.indices * 4, player.bones * 3, player.frames); this.playerTable = new Table(gl, 3, 1);
    step('meshes');

    // ---- pictures
    const s3tc = gl.getExtension('WEBGL_compressed_texture_s3tc'), s3tcs = gl.getExtension('WEBGL_compressed_texture_s3tc_srgb'), bptc = gl.getExtension('EXT_texture_compression_bptc'), soft = gl.getExtension('EXT_texture_filter_anisotropic'); if (!s3tc || !s3tcs || !bptc) throw new Error('This graphics chip cannot read the compressed pictures');
    const array = (size: number, levels: number, layers: number, format: number, blocks: (level: number) => Uint8Array, wrap: number, sharp: number): WebGLTexture => {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, format, size, size, layers);
      for (let l = 0; l < levels; l++) gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, 0, size >> l, size >> l, layers, format, blocks(l));
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, wrap);
      if (soft && sharp > 1) gl.texParameteri(gl.TEXTURE_2D_ARRAY, soft.TEXTURE_MAX_ANISOTROPY_EXT, sharp); return t;
    };
    { const { size, levels, tiles } = ground; let at = 0; this.groundMap = array(size, levels, tiles.length, s3tcs.COMPRESSED_SRGB_S3TC_DXT1_EXT, (l) => { const n = ((size >> l) >> 2) ** 2 * 8 * tiles.length, a = new Uint8Array(groundData, at, n); at += n; return a; }, gl.CLAMP_TO_EDGE, 2); }
    // Walls as the game has them: BC7, all levels of one layer after the other in one file.
    const wallData = new Uint8Array(await read('city/buildings/textures/low/a.bc7')), wallSizes: number[] = []; for (let s = 512; s >= 4; s >>= 1) wallSizes.push((s >> 2) ** 2 * 16);
    const small = [16, 16], perLayer = [...wallSizes, ...small].reduce((a, b) => a + b, 0), layers = Math.round(wallData.length / perLayer); let wallAt = 0;
    this.walls = array(512, wallSizes.length, layers, bptc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT, (l) => { const n = wallSizes[l] * layers, a = wallData.subarray(wallAt, wallAt + n); wallAt += n; return a; }, gl.REPEAT, 2);
    const plantMap = async (name: string): Promise<WebGLTexture> => { const b = await unzip(await read(`vegetation/${name}.bin`)), [, format, size, count, levels] = new Uint32Array(b, 0, 5), block = format === 1 ? 8 : 16, use = Math.min(levels, Math.log2(size) - 1); let at = 20; return array(size, use, count, format === 1 ? s3tcs.COMPRESSED_SRGB_S3TC_DXT1_EXT : s3tcs.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT, (l) => { const n = Math.max(1, (size >> l) >> 2) ** 2 * block * count, a = new Uint8Array(b, at, n); at += n; return a; }, gl.REPEAT, 1); };
    [this.barkMap, this.leafMap] = await Promise.all([plantMap('bark_colour_512'), plantMap('foliage_colour_512')]);
    this.sky = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.sky); const sky = await createImageBitmap(new Blob([await baked('sky.jpg')]), { imageOrientation: 'flipY' }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, sky); sky.close();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // Grain for the ground: fine noise around one half, the same average on every level.
    { const N = 256, a = new Uint8Array(N * N); let s = 7; const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647, f = new Float32Array(N * N); for (const [cells, k] of [[256, 0.5], [128, 0.45], [64, 0.35], [16, 0.25], [8, 0.2]]) { const g = Float32Array.from({ length: cells * cells }, () => rnd() - 0.5), w = N / cells; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / w, v = y / w, i = Math.floor(u), j = Math.floor(v), at = (p: number, q: number): number => g[(q % cells) * cells + p % cells], fu = u - i, fv = v - j; f[y * N + x] += k * ((at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv); } } for (let i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(255, 127.5 + f[i] * 105));
      this.grain = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, a); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    step('pictures');

    // ---- ground: the game's own height every 2 m close by, every 4 m farther out, one draw per picture
    { const N = 33, S = 64, tiles = ground.tiles, v = new Float32Array(tiles.length * N * N * 3), n8 = new Int8Array(tiles.length * N * N * 4), fine: number[] = [], rough: number[] = []; const list: LeanRenderer['ground']['tiles'] = [];
      for (const [s, out] of [[1, fine], [2, rough]] as const) for (let j = 0; j + s < N; j += s) for (let i = 0; i + s < N; i += s) { const a = j * N + i; out.push(a, a + s * N, a + s, a + s, a + s * N, a + s * N + s); }
      const h = new Float32Array((N + 2) * (N + 2));
      tiles.forEach(([ti, tj], t) => {
        const X = ti * S, Z = tj * S; let lo = Infinity, hi = -Infinity; for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) h[(j + 1) * (N + 2) + i + 1] = height(X + i * 2, Z + j * 2);
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const k = (t * N * N + j * N + i), c = (j + 1) * (N + 2) + i + 1, y = h[c], nx = (h[c - 1] - h[c + 1]) / 4, nz = (h[c - N - 2] - h[c + N + 2]) / 4, l = Math.hypot(nx, 1, nz); lo = Math.min(lo, y); hi = Math.max(hi, y);
          v[k * 3] = i * 2; v[k * 3 + 1] = y; v[k * 3 + 2] = j * 2; n8[k * 4] = nx / l * 127; n8[k * 4 + 1] = 127 / l; n8[k * 4 + 2] = nz / l * 127; n8[k * 4 + 3] = 127;
        }
        list.push({ corner: [X, 0, Z], layer: t, base: t, box: [X, lo - 1, Z, X + S, hi + 1, Z + S] });
      });
      // One index for all tiles would need base vertices, which WebGL 2 lacks. So every tile has its own stretch.
      const all = new Uint32Array(tiles.length * (fine.length + rough.length)); tiles.forEach((_, t) => { fine.forEach((a, i) => { all[t * (fine.length + rough.length) + i] = a + t * N * N; }); rough.forEach((a, i) => { all[t * (fine.length + rough.length) + fine.length + i] = a + t * N * N; }); });
      const vb = buffer(gl, gl.ARRAY_BUFFER, v), nb = buffer(gl, gl.ARRAY_BUFFER, n8), ib = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, all), vao = vertexArray(gl, vb, 12, [[0, 3, gl.FLOAT, 0]], ib);
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 4, 0); gl.bindVertexArray(null);
      this.ground = { vao, count: fine.length, coarse: rough.length, tiles: list };
      // Everything beyond, every 16 m, with a hole where the pictures lie.
      const box = [Math.min(...tiles.map((t) => t[0])) * S, Math.min(...tiles.map((t) => t[1])) * S, (Math.max(...tiles.map((t) => t[0])) + 1) * S, (Math.max(...tiles.map((t) => t[1])) + 1) * S], M = 129, D = 16, x0 = Math.round((box[0] + box[2]) / 2 / S) * S - 64 * D, z0 = Math.round((box[1] + box[3]) / 2 / S) * S - 64 * D, fv = new Float32Array(M * M * 9), fi: number[] = [];
      for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = (j * M + i) * 9, x = x0 + i * D, z = z0 + j * D, inside = x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3], y = height(x, z) - (inside && x > box[0] && x < box[2] && z > box[1] && z < box[3] ? 3 : 0), nx = (height(x - 8, z) - height(x + 8, z)) / 16, nz = (height(x, z - 8) - height(x, z + 8)) / 16, l = Math.hypot(nx, 1, nz); fv.set([x, y, z, nx / l, 1 / l, nz / l, ...colourAt(x, z)], k); if (i + 1 < M && j + 1 < M && !(x >= box[0] && x + D <= box[2] && z >= box[1] && z + D <= box[3])) { const a = j * M + i; fi.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); } }
      this.land = { vao: vertexArray(gl, buffer(gl, gl.ARRAY_BUFFER, fv), 36, [[0, 3, gl.FLOAT, 0], [1, 3, gl.FLOAT, 12], [2, 3, gl.FLOAT, 24]], buffer(gl, gl.ELEMENT_ARRAY_BUFFER, Uint32Array.from(fi))), count: fi.length };
    }
    step('ground');

    // ---- plants
    { const [body, places] = await Promise.all([read('vegetation/plants.bin').then(unzip), read('vegetation/instances.bin').then(unzip)]), [, count, trees] = new Uint32Array(places, 0, 4); this.variants = plants.variants; this.plants = new Float32Array(places, 16, count * 8); this.trees = trees;
      let at = 0; const make = ({ vertices: n, indices }: { vertices: number; indices: number }): WebGLVertexArrayObject => {
        const vao = gl.createVertexArray()!, parts: [number, number, number, boolean, number][] = [[0, 3, gl.FLOAT, false, 12], [1, 4, gl.BYTE, true, 4], [2, 2, gl.UNSIGNED_SHORT, true, 4], [3, 4, gl.UNSIGNED_BYTE, true, 4]], buffers = parts.map(([, , , , bytes]) => { const b = buffer(gl, gl.ARRAY_BUFFER, new Uint8Array(body, at, n * bytes)); at += n * bytes; return b; });
        at += n * 4; const ib = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(body, at, indices * 4)); at += indices * 4; gl.bindVertexArray(vao);
        parts.forEach(([loc, size, type, norm, bytes], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, bytes, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return vao;
      };
      this.barkVao = make(plants.bark); this.leafVao = make(plants.leaf); this.plantTable = new Table(gl, 2, 4096);
      const instanced = (rows: number, floats: number): [WebGLBuffer, WebGLVertexArrayObject] => { const b = gl.createBuffer()!, vao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, rows * floats * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < floats / 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, floats * 4, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return [b, vao]; };
      [this.cardBuffer, this.cardVao] = instanced(6000, 8); [this.spotBuffer, this.spotVao] = instanced(1024, 4);
    }
    for (const p of Object.values(this.programs)) p.finish();
    step('shaders');
    this.targets(); this.portraits(); gl.finish(); step('ready');
  }

  private targets(): void {
    const { gl, knobs } = this, frame = (attach: () => void): WebGLFramebuffer => { const f = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); attach(); return f; };
    const map = (w: number, h: number): WebGLTexture => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); return t; };
    this.shadow = map(FAR_MAP, FAR_MAP + NEAR_MAP); this.shadowTo = frame(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); });
    this.still = map(NEAR_MAP, NEAR_MAP); this.stillTo = frame(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.still, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); });
    this.picture = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.picture); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, knobs.width, knobs.height); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.depth = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, knobs.width, knobs.height);
    this.to = frame(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.picture, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth); });
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('No picture to draw into');
  }

  private bind(unit: number, target: number, texture: WebGLTexture): void { this.gl.activeTexture(this.gl.TEXTURE0 + unit); this.gl.bindTexture(target, texture); }
  private drawRange([first, count]: Range, instances = 0): void { if (!count) return; const { gl } = this; if (instances) gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4, instances); else gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4); this.draws++; this.triangles += count / 3 * Math.max(1, instances); }

  /** One picture of every tree from the side, drawn once from its middle level. */
  private readonly grid = 8; private readonly cell = 256;
  private portraits(): void {
    const { gl, grid, cell } = this, size = grid * cell, m = mat(); this.cards = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.cards); const levels = 5; gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, size, size); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const f = gl.createFramebuffer()!, d = gl.createRenderbuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.cards, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    gl.clearColor(0, 0, 0, 0); gl.viewport(0, 0, size, size); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.SCISSOR_TEST);
    this.plantTable.data.fill(0); this.plantTable.data.set([0, 0, 0, 0, 1, 1, 0, 0]); this.plantTable.send(1);
    this.variants.slice(0, grid * grid).forEach((v, i) => {
      const r = v.boundRadius, h = v.boundHeight, x = i % grid * cell, y = Math.floor(i / grid) * cell; m.fill(0); m[0] = 1 / r; m[5] = 2 / h; m[10] = -1 / (r + 1); m[13] = -1; m[15] = 1; gl.viewport(x + 1, y + 1, cell - 2, cell - 2); gl.scissor(x, y, cell, cell);
      for (const kind of ['bark', 'leaf'] as const) { const p = this.programs[`${kind}Picture`].use(); this.bind(1, gl.TEXTURE_2D_ARRAY, kind === 'bark' ? this.barkMap : this.leafMap); this.bind(2, gl.TEXTURE_2D, this.plantTable.texture); p.int('uPlants', 1).int('uTable', 2).int('uFirst', 0).float('uWind', 0).mat('uLight', m); gl.bindVertexArray(kind === 'bark' ? this.barkVao : this.leafVao); this.drawRange(v.lods[Math.min(1, v.lods.length - 1)][kind], 1); }
    });
    gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.cards); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(d);
  }

  /** Which plants and cars are drawn how. Every few metres, not every frame. */
  private sort(x: number, z: number): void {
    const { plants, variants, knobs, plantTable, gl } = this, lists = new Map<number, number[]>(), cards: number[] = [];
    for (let i = 0; i < plants.length / 8; i++) {
      const o = i * 8, dx = plants[o] - x, dz = plants[o + 2] - z, d = Math.hypot(dx, dz), v = variants[plants[o + 7]], tree = i < this.trees; if (d > (tree ? knobs.cards : 26)) continue;
      if (tree && d > knobs.trees) { const h = v.boundHeight * plants[o + 5], w = v.boundRadius * 2 * plants[o + 4], k = plants[o + 7]; if (k < this.grid * this.grid && cards.length < 48000 && h > d * 0.012) cards.push(plants[o], plants[o + 1], plants[o + 2], 0, w, h, k % this.grid, Math.floor(k / this.grid)); continue; }
      const key = plants[o + 7] * 4 + (d < 15 && tree ? 1 : 2); let l = lists.get(key); if (!l) lists.set(key, l = []); l.push(i);
    }
    this.plantDraws.length = 0; let row = 0;
    for (const [key, list] of lists) { const v = variants[key >> 2], lod = v.lods[Math.min(key & 3, v.lods.length - 1)]; if (row + list.length > plantTable.height) break; this.plantDraws.push({ bark: lod.bark, leaf: lod.leaf, first: row, count: list.length, near: v.tree }); for (const i of list) { const o = i * 8; plantTable.data.set([plants[o], plants[o + 1], plants[o + 2], plants[o + 3], plants[o + 4], plants[o + 5], plants[o + 6] % 1, 0], row++ * 8); } }
    plantTable.send(row); this.cardCount = cards.length / 8; gl.bindBuffer(gl.ARRAY_BUFFER, this.cardBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, Float32Array.from(cards));
    this.carDraws.length = 0; row = 0; for (const k of this.carKinds) for (const level of [0, 1]) { const first = row; for (const c of k.at) { const d = Math.hypot(c[0] - x, c[2] - z); if ((d < knobs.cars ? 0 : 1) !== level || d > 260) continue; this.carTable.data.set([c[0], c[1], c[2], c[3], c[4], c[5], 0, 0, c[6], c[7], c[8], 0], row++ * 12); } if (row > first) this.carDraws.push({ range: k.levels[level], first, count: row - first }); }
    this.carTable.send(row);
  }

  // ---- shadows
  private aim(clip: Mat, uv: Mat, at: number[], sun: number[], half: number): void {
    // Light space: z towards the sun, x flat.
    const [x, y, z] = sun, l = Math.hypot(x, z) || 1, X = [z / l, 0, -x / l], Y = [y * X[2] - z * X[1], z * X[0] - x * X[2], x * X[1] - y * X[0]], c = (A: number[]): number => A[0] * at[0] + A[1] * at[1] + A[2] * at[2], size = half === NEAR_HALF ? NEAR_MAP : FAR_MAP, texel = 2 * half / size;
    const cx = Math.round(c(X) / texel) * texel, cy = Math.round(c(Y) / texel) * texel, cz = c(sun);
    for (let i = 0; i < 3; i++) { clip[i * 4] = X[i] / half; clip[i * 4 + 1] = Y[i] / half; clip[i * 4 + 2] = -sun[i] / DEEP * 2; clip[i * 4 + 3] = 0; } clip[12] = -cx / half; clip[13] = -cy / half; clip[14] = cz / DEEP * 2; clip[15] = 1;
    for (let i = 0; i < 16; i++) uv[i] = i % 4 === 3 ? clip[i] : clip[i] * 0.5 + (i > 11 ? 0.5 : 0);
  }
  private castTown(clip: Mat, level: number, plants: boolean): void {
    const { gl, town, cast } = this; planes(cast, clip); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    let p = this.programs.townDepth.use(); p.mat('uLight', clip).float('uScale', 1 / 128); gl.bindVertexArray(this.townVao);
    for (const t of town.tiles) { const X = t.i * 64, Z = t.j * 64; if (!sees(cast, X - 6, t.y[0], Z - 6, X + 70, t.y[1], Z + 70)) continue; p.vec('uCorner', X, 0, Z); this.drawRange(t.levels[level]); }
    p = this.programs.carsDepth.use(); this.bind(2, gl.TEXTURE_2D, this.carTable.texture); p.mat('uLight', clip).float('uScale', 1 / 4096).int('uTable', 2); gl.bindVertexArray(this.carVao); for (const c of this.carDraws) { p.int('uFirst', c.first); this.drawRange(c.range, c.count); }
    if (plants) for (const kind of ['bark', 'leaf'] as const) { p = this.programs[`${kind}Depth`].use(); this.bind(1, gl.TEXTURE_2D_ARRAY, kind === 'bark' ? this.barkMap : this.leafMap); this.bind(2, gl.TEXTURE_2D, this.plantTable.texture); p.int('uPlants', 1).int('uTable', 2).float('uWind', 0).mat('uLight', clip); gl.bindVertexArray(kind === 'bark' ? this.barkVao : this.leafVao); for (const d of this.plantDraws) if (d.near) { p.int('uFirst', d.first); this.drawRange(d[kind], d.count); } }
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  private shadows(f: LeanFrame): void {
    const { gl, knobs } = this, sun = f.light.sunDirection, moved = Math.hypot(sun[0] - this.sunAt[0], sun[1] - this.sunAt[1], sun[2] - this.sunAt[2]) > 0.004; if (!knobs.shadows || f.light.sun[1] <= 0) return;
    const at = f.player ? Array.from(f.player.position as number[]) : Array.from(f.eye as number[]), fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw); if (moved) { this.sunAt = [...sun]; this.nearAt[0] = this.farAt[0] = Infinity; }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); let kept = false;
    if (Math.hypot(at[0] - this.farAt[0], at[2] - this.farAt[2]) > 40) { kept = true; this.farAt = [at[0] + fx * 60, at[1], at[2] + fz * 60]; this.aim(this.farClip, this.farM, this.farAt, sun, FAR_HALF); this.farAt = [...at]; this.clock.begin('far shadows'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo); gl.viewport(0, 0, FAR_MAP, FAR_MAP); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, FAR_MAP, FAR_MAP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); this.castTown(this.farClip, 1, false); this.clock.end(); }
    const ahead = [at[0] + fx * 14, at[1], at[2] + fz * 14];
    if (Math.hypot(ahead[0] - this.nearAt[0], ahead[2] - this.nearAt[2]) > 5 && (!kept || !Number.isFinite(this.nearAt[0]))) { this.nearAt = ahead; this.aim(this.nearClip, this.nearM, ahead, sun, NEAR_HALF); this.clock.begin('near shadows'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.stillTo); gl.viewport(0, 0, NEAR_MAP, NEAR_MAP); gl.clear(gl.DEPTH_BUFFER_BIT); this.castTown(this.nearClip, 0, true); this.clock.end(); }
    // The kept map, and on top of it whoever moves.
    this.clock.begin('moving shadows'); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.stillTo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.shadowTo); gl.blitFramebuffer(0, 0, NEAR_MAP, NEAR_MAP, 0, FAR_MAP, NEAR_MAP, FAR_MAP + NEAR_MAP, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    if (knobs.shadows === 2) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo); gl.viewport(0, FAR_MAP, NEAR_MAP, NEAR_MAP); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, FAR_MAP, NEAR_MAP, NEAR_MAP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
      const p = this.programs.menDepth.use(); p.mat('uLight', this.nearClip).int('uTable', 2).int('uPoses', 3); this.bind(2, gl.TEXTURE_2D, this.menTable.texture); this.bind(3, gl.TEXTURE_2D, this.poses); gl.bindVertexArray(this.menVao);
      for (const g of f.men.groups) { p.int('uFirst', g.first); this.drawRange(this.men.kinds[g.kind].levels[1], g.count); }
      if (f.player) { this.bind(2, gl.TEXTURE_2D, this.playerTable.texture); this.bind(3, gl.TEXTURE_2D, this.playerPoses); p.int('uFirst', 0); gl.bindVertexArray(this.playerVao); this.drawRange([0, this.player.indices], 1); }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.SCISSOR_TEST);
    }
    this.clock.end();
  }

  private lightUp(p: Program, f: LeanFrame): Program {
    const l = f.light, v = (n: string, a: number[]): void => { this.gl.uniform3f(p.loc(n), a[0], a[1], a[2]); };
    p.use().mat('uViewProj', this.vp).mat('uNear', this.nearM).mat('uFar', this.farM).float('uExposure', l.exposure).int('uShadow', 0).vec('uAir', l.air[0], l.air[1], l.air[2], l.air[3]);
    v('uEye', f.eye as number[]); v('uSunDir', l.sunDirection); v('uSun', l.sun); v('uSkyUp', l.skyUp); v('uSkySide', l.skySide); v('uBounce', l.bounce); v('uFog', l.fog); v('uFogSun', l.fogSun); return p;
  }

  draw(f: LeanFrame): void {
    const { gl, knobs, vp, seen, men } = this, P = this.programs; this.draws = this.triangles = 0; this.clock.collect();
    const x = f.eye[0], z = f.eye[2];
    if (Math.hypot(x - this.plantAt[0], z - this.plantAt[1]) > 4) { this.plantAt = [x, z]; this.sort(x, z); }
    view(this.viewM, f.eye, f.yaw, f.pitch, f.roll); perspective(this.proj, f.fov, knobs.width / knobs.height, 0.12, 2400); multiply(vp, this.proj, this.viewM); planes(seen, vp);
    // What moved since the last picture.
    const m = f.men; this.menTable.data.set(m.table.subarray(0, m.rows * 12)); this.menTable.send(m.rows);
    if (m.dressRows > m.dressFrom) { gl.bindTexture(gl.TEXTURE_2D, this.dress); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, m.dressFrom, 32, m.dressRows - m.dressFrom, gl.RGBA, gl.UNSIGNED_BYTE, m.dress, m.dressFrom * 128); m.dressFrom = m.dressRows; }
    if (f.player) { const t = this.playerTable; t.data.set([f.player.position[0], f.player.position[1], f.player.position[2], 1, Math.cos(f.player.yaw), Math.sin(f.player.yaw), f.player.pose, 0, 0, 0, 0, 0]); t.send(1); }
    gl.disable(gl.BLEND); this.shadows(f);

    this.clock.begin('scene'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.to); gl.viewport(0, 0, knobs.width, knobs.height); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); this.bind(0, gl.TEXTURE_2D, this.shadow);
    // Near things first: they hide most of the rest.
    const lit = (n: ShaderName): Program => this.lightUp(P[n], f);
    if (f.player) { const p = lit('men').int('uTable', 2).int('uPoses', 3).int('uDress', 4).int('uFirst', 0); gl.disable(gl.CULL_FACE); this.bind(2, gl.TEXTURE_2D, this.playerTable.texture); this.bind(3, gl.TEXTURE_2D, this.playerPoses); this.bind(4, gl.TEXTURE_2D, this.dress); gl.bindVertexArray(this.playerVao); this.drawRange([0, this.player.indices], 1); void p; }
    if (m.rows) for (const level of [0, 1] as const) { const p = lit(level ? 'menFar' : 'men').int('uTable', 2).int('uPoses', 3).int('uDress', 4); gl.disable(gl.CULL_FACE); this.bind(2, gl.TEXTURE_2D, this.menTable.texture); this.bind(3, gl.TEXTURE_2D, this.poses); this.bind(4, gl.TEXTURE_2D, this.dress); gl.bindVertexArray(this.menVao); for (const g of m.groups) if (g.level === level) { p.int('uFirst', g.first); this.drawRange(men.kinds[g.kind].levels[level], g.count); } }
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.CULL_FACE);
    { const p = lit('cars').float('uScale', 1 / 4096).int('uTable', 2).float('uNight', 0); this.bind(2, gl.TEXTURE_2D, this.carTable.texture); gl.bindVertexArray(this.carVao); for (const c of this.carDraws) { p.int('uFirst', c.first); this.drawRange(c.range, c.count); } }
    { const p = lit('town').float('uScale', 1 / 128).int('uWalls', 1).float('uNight', f.light.night); this.bind(1, gl.TEXTURE_2D_ARRAY, this.walls); gl.bindVertexArray(this.townVao); gl.disable(gl.CULL_FACE);
      const order = this.town.tiles.map((t) => [Math.hypot((t.i + 0.5) * 64 - x, (t.j + 0.5) * 64 - z), t] as const).sort((a, b) => a[0] - b[0]);
      for (const [d, t] of order) { const X = t.i * 64, Z = t.j * 64; if (!sees(seen, X - 6, t.y[0], Z - 6, X + 70, t.y[1], Z + 70)) continue; p.vec('uCorner', X, 0, Z); this.drawRange(t.levels[d < knobs.detail ? 0 : 1]); }
      p.vec('uCorner', 0, 0, 0); gl.bindVertexArray(this.streets.vao);
      for (const t of this.streets.tiles) { const b = t.box; if (Math.hypot((b[0] + b[3]) / 2 - x, (b[2] + b[5]) / 2 - z) > 170 || !sees(seen, b[0], b[1], b[2], b[3], b[4], b[5])) continue; p.vec('uCorner', b[0], 0, b[2]); this.drawRange(t.range); } }
    if (this.plantDraws.length) for (const kind of ['bark', 'leaf'] as const) { const p = lit(kind).int('uPlants', 1).int('uTable', 2).float('uTime', f.time).float('uWind', f.light.wind); this.bind(1, gl.TEXTURE_2D_ARRAY, kind === 'bark' ? this.barkMap : this.leafMap); this.bind(2, gl.TEXTURE_2D, this.plantTable.texture); gl.bindVertexArray(kind === 'bark' ? this.barkVao : this.leafVao); for (const d of this.plantDraws) { p.int('uFirst', d.first); this.drawRange(d[kind], d.count); } }
    { const p = lit('ground').float('uSide', 64).int('uGround', 1).int('uGrain', 2), g = this.ground, each = g.count + g.coarse; gl.enable(gl.CULL_FACE); this.bind(1, gl.TEXTURE_2D_ARRAY, this.groundMap); this.bind(2, gl.TEXTURE_2D, this.grain); gl.bindVertexArray(g.vao);
      for (const t of g.tiles) { const b = t.box; if (!sees(seen, b[0], b[1], b[2], b[3], b[4], b[5])) continue; const near = Math.hypot(b[0] + 32 - x, b[2] + 32 - z) < 110; p.vec('uCorner', b[0], 0, b[2]).float('uLayer', t.layer); this.drawRange(near ? [t.base * each, g.count] : [t.base * each + g.count, g.coarse]); }
      lit('land'); gl.bindVertexArray(this.land.vao); this.drawRange([0, this.land.count]); }
    if (this.cardCount) { lit('cards').int('uCards', 1).vec('uCell', 1 / this.grid, 1 / this.grid); gl.disable(gl.CULL_FACE); this.bind(1, gl.TEXTURE_2D, this.cards); gl.bindVertexArray(this.cardVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.cardCount); this.draws++; this.triangles += this.cardCount * 2; }
    { const p = P.sky.use(), t = this.turn, tan = Math.tan(f.fov * Math.PI / 360), h = f.light.haze; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t[c * 3 + r] = this.viewM[r * 4 + c]; gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.uniformMatrix3fv(p.loc('uTurn'), false, t); p.vec('uLens', tan * knobs.width / knobs.height, tan, 0, 0).vec('uHaze', h[0], h[1], h[2], h[3]).int('uSky', 1).float('uGain', f.light.skyGain); this.bind(1, gl.TEXTURE_2D, this.sky); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); this.draws++; }
    // Dark spots under everybody. They blend, so they come last.
    { let n = 0; const s = this.spots; for (let i = 0; i < m.rows && n < 700; i++) { const o = i * 12; s.set([m.table[o], m.table[o + 1], m.table[o + 2], 0.55], n++ * 4); } if (f.player) s.set([f.player.position[0], f.player.position[1], f.player.position[2], 0.55], n++ * 4); if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.spotBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s, 0, n * 4); P.spots.use().mat('uViewProj', vp); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.spotVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); this.draws++; } }
    this.clock.end();

    this.clock.begin('last'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.DEPTH_TEST); P.last.use().int('uPicture', 1).vec('uPixel', 1 / knobs.width, 1 / knobs.height); this.bind(1, gl.TEXTURE_2D, this.picture); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); this.draws++; this.clock.end();
  }
}
