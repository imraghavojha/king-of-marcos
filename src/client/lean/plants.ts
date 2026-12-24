import type { AssetStore } from '../core/context.ts';
import { unzip } from './files.ts';
import { Table, buffer, mat, type GL, type Mat, type Program } from './gl.ts';

type Range = [first: number, count: number];
interface Variant { name: string; tree: boolean; boundRadius: number; boundHeight: number; lods: { bark: Range; leaf: Range }[] }
interface Info { variants: Variant[]; bark: { vertices: number; indices: number }; leaf: { vertices: number; indices: number } }
const KINDS = ['bark', 'leaf'] as const, GRID = 8, CELL = 256, CARDS = 6000;
export interface PlantPrograms { bark: Program; leaf: Program; barkDepth: Program; leafDepth: Program; barkPicture: Program; leafPicture: Program; cards: Program }

/** Trees and bushes of the whole campus, from the game's own list. Close ones are meshes, the rest are pictures of themselves that turn to the camera. */
export class Plants {
  private readonly gl: GL; private readonly programs: PlantPrograms; private vaos!: Record<'bark' | 'leaf', WebGLVertexArrayObject>; private maps!: Record<'bark' | 'leaf', WebGLTexture>; private cardVao!: WebGLVertexArrayObject; private cardBuffer!: WebGLBuffer; private cards!: WebGLTexture;
  private variants: Variant[] = []; private at = new Float32Array(); private trees = 0; private readonly table: Table; private draws: { bark: Range; leaf: Range; first: number; count: number; near: boolean }[] = []; private cardCount = 0; private sorted = [Infinity, 0];
  readonly reach: { trees: number; cards: number };
  constructor(gl: GL, programs: PlantPrograms, reach: Plants['reach']) { this.gl = gl; this.programs = programs; this.reach = reach; this.table = new Table(gl, 2, 4096); }

  async load(assets: AssetStore): Promise<void> {
    const { gl } = this, [info, body, places, bark, leaf] = await Promise.all([assets.json<Info>('vegetation/plants.json'), assets.buffer('vegetation/plants.bin').then(unzip), assets.buffer('vegetation/instances.bin').then(unzip), assets.buffer('vegetation/bark_colour_512.bin').then(unzip), assets.buffer('vegetation/foliage_colour_512.bin').then(unzip)]);
    const [, count, trees] = new Uint32Array(places, 0, 4); this.variants = info.variants; this.at = new Float32Array(places, 16, count * 8); this.trees = trees; let at = 0;
    const make = ({ vertices: n, indices }: { vertices: number; indices: number }): WebGLVertexArrayObject => {
      const vao = gl.createVertexArray()!, parts: [number, number, number, boolean, number][] = [[0, 3, gl.FLOAT, false, 12], [1, 4, gl.BYTE, true, 4], [2, 2, gl.UNSIGNED_SHORT, true, 4], [3, 4, gl.UNSIGNED_BYTE, true, 4]], buffers = parts.map(([, , , , bytes]) => { const b = buffer(gl, gl.ARRAY_BUFFER, new Uint8Array(body, at, n * bytes)); at += n * bytes; return b; });
      at += n * 4; const ib = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(body, at, indices * 4)); at += indices * 4; gl.bindVertexArray(vao);
      parts.forEach(([loc, size, type, norm, bytes], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, bytes, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return vao;
    };
    this.vaos = { bark: make(info.bark), leaf: make(info.leaf) }; this.maps = { bark: this.picture(bark), leaf: this.picture(leaf) };
    const b = this.cardBuffer = gl.createBuffer()!, vao = this.cardVao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, CARDS * 32, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  }
  private picture(b: ArrayBuffer): WebGLTexture {
    const { gl } = this, s3 = gl.getExtension('WEBGL_compressed_texture_s3tc_srgb')!, [, kind, size, count, levels] = new Uint32Array(b, 0, 5), block = kind === 1 ? 8 : 16, format = kind === 1 ? s3.COMPRESSED_SRGB_S3TC_DXT1_EXT : s3.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT, use = Math.min(levels, Math.log2(size) - 1), t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, use, format, size, size, count); let at = 20;
    for (let l = 0; l < use; l++) { const n = Math.max(1, (size >> l) >> 2) ** 2 * block * count; gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, 0, size >> l, size >> l, count, format, new Uint8Array(b, at, n)); at += n; }
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT); return t;
  }
  private on(unit: number, target: number, t: WebGLTexture): void { const { gl } = this; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); }

  /** One picture of every tree from the side, drawn once from its middle level. */
  portraits(): void {
    const { gl, programs } = this, size = GRID * CELL, m = mat(), f = gl.createFramebuffer()!, d = gl.createRenderbuffer()!; this.cards = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.cards); gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, size, size); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.cards, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.viewport(0, 0, size, size); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); this.table.data.fill(0); this.table.data.set([0, 0, 0, 0, 1, 1, 0, 0]); this.table.send(1);
    this.variants.slice(0, GRID * GRID).forEach((v, i) => {
      const r = v.boundRadius, h = v.boundHeight, x = i % GRID * CELL, y = Math.floor(i / GRID) * CELL; m.fill(0); m[0] = 1 / r; m[5] = 2 / h; m[10] = -1 / (r + 1); m[13] = -1; m[15] = 1; gl.viewport(x + 1, y + 1, CELL - 2, CELL - 2); gl.scissor(x, y, CELL, CELL);
      for (const kind of KINDS) { const p = programs[`${kind}Picture`].use(), [first, count] = v.lods[Math.min(1, v.lods.length - 1)][kind]; this.on(1, gl.TEXTURE_2D_ARRAY, this.maps[kind]); this.on(2, gl.TEXTURE_2D, this.table.texture); p.int('uPlants', 1).int('uTable', 2).int('uFirst', 0).float('uWind', 0).mat('uLight', m); gl.bindVertexArray(this.vaos[kind]); if (count) gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4, 1); }
    });
    gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.cards); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(d);
  }

  /** Which plants are drawn how. Every few metres, not every frame. */
  sort(x: number, z: number): void {
    if (Math.hypot(x - this.sorted[0], z - this.sorted[1]) < 4) return; this.sorted = [x, z]; const { at, variants, reach, table, gl } = this, lists = new Map<number, number[]>(), cards: number[] = [], least = 26;
    for (let i = 0; i < at.length / 8; i++) {
      const o = i * 8, tree = i < this.trees, dx = at[o] - x, dz = at[o + 2] - z, d2 = dx * dx + dz * dz, far = tree ? reach.cards : least; if (d2 > far * far) continue; const d = Math.sqrt(d2), k = at[o + 7], v = variants[k];
      if (tree && d > reach.trees) { const h = v.boundHeight * at[o + 5]; if (k < GRID * GRID && cards.length < CARDS * 8 && h > d * 0.012) cards.push(at[o], at[o + 1], at[o + 2], 0, v.boundRadius * 2 * at[o + 4], h, k % GRID, Math.floor(k / GRID)); continue; }
      const key = k * 4 + (d < 15 && tree ? 1 : 2); let l = lists.get(key); if (!l) lists.set(key, l = []); l.push(i);
    }
    this.draws.length = 0; let row = 0;
    for (const [key, list] of lists) { const v = variants[key >> 2], lod = v.lods[Math.min(key & 3, v.lods.length - 1)]; if (row + list.length > table.height) break; this.draws.push({ bark: lod.bark, leaf: lod.leaf, first: row, count: list.length, near: v.tree }); for (const i of list) { const o = i * 8; table.data.set([at[o], at[o + 1], at[o + 2], at[o + 3], at[o + 4], at[o + 5], at[o + 6] % 1, 0], row++ * 8); } }
    table.send(row); this.cardCount = cards.length / 8; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.cardBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, Float32Array.from(cards));
  }
  cast(clip: Mat): void {
    const { gl } = this; for (const kind of KINDS) { const p = this.programs[`${kind}Depth`].use(); this.on(1, gl.TEXTURE_2D_ARRAY, this.maps[kind]); this.on(2, gl.TEXTURE_2D, this.table.texture); p.int('uPlants', 1).int('uTable', 2).float('uWind', 0).mat('uLight', clip); gl.bindVertexArray(this.vaos[kind]); for (const d of this.draws) if (d.near && d[kind][1]) { p.int('uFirst', d.first); gl.drawElementsInstanced(gl.TRIANGLES, d[kind][1], gl.UNSIGNED_INT, d[kind][0] * 4, d.count); } }
  }
  draw(lit: (p: Program, lamps?: number) => Program, time: number, wind: number, drawn: (triangles: number) => void): void {
    const { gl } = this; gl.disable(gl.CULL_FACE); if (!this.draws.length) return;
    for (const kind of KINDS) { const p = lit(this.programs[kind], 2).int('uPlants', 1).int('uTable', 2).float('uTime', time).float('uWind', wind); this.on(1, gl.TEXTURE_2D_ARRAY, this.maps[kind]); this.on(2, gl.TEXTURE_2D, this.table.texture); gl.bindVertexArray(this.vaos[kind]); for (const d of this.draws) if (d[kind][1]) { p.int('uFirst', d.first); gl.drawElementsInstanced(gl.TRIANGLES, d[kind][1], gl.UNSIGNED_INT, d[kind][0] * 4, d.count); drawn(d[kind][1] / 3 * d.count); } }
  }
  drawCards(lit: (p: Program, lamps?: number) => Program, drawn: (triangles: number) => void): void { const { gl } = this; if (!this.cardCount) return; lit(this.programs.cards, 0).int('uCards', 1).vec('uCell', 1 / GRID, 1 / GRID); gl.disable(gl.CULL_FACE); this.on(1, gl.TEXTURE_2D, this.cards); gl.bindVertexArray(this.cardVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.cardCount); drawn(this.cardCount * 2); }
}
