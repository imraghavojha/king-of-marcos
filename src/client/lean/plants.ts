import { fell } from '../world/vegetation/felled.ts';
import type { AssetStore } from '../core/context.ts';
import { clearSteps } from '../world/vegetation/alkek.ts';
import { slim } from '../world/vegetation/trunks.ts';
import { trimCrowns } from '../world/vegetation/trimmed.ts';
import { unzip } from './files.ts';
import { Table, buffer, mat, type GL, type Mat, type Program } from './gl.ts';
import { walkCrowns } from '../world/vegetation/walks.ts';

type Range = [first: number, count: number];
interface Variant { name: string; tree: boolean; height: number; trunk: number; boundRadius: number; boundHeight: number; lods: { bark: Range; leaf: Range }[] }
interface Info { variants: Variant[]; bark: { vertices: number; indices: number }; leaf: { vertices: number; indices: number } }
const KINDS = ['bark', 'leaf'] as const, GRID = 8, CELL = 256, CARDS = 6000, PLOT = 48;
/** All plants in one square of the map. Far away its trees are pictures that never change, so they are kept ready. */
interface Plot { x: number; z: number; all: number[]; cards: Float32Array; tallest: number }
export interface PlantPrograms { bark: Program; leaf: Program; barkDepth: Program; leafDepth: Program; barkPicture: Program; leafPicture: Program; cards: Program }

/** Trees and bushes of the whole campus, from the game's own list. Close ones are meshes, the rest are pictures of themselves that turn to the camera. */
export class Plants {
  private readonly gl: GL; private readonly programs: PlantPrograms; private vaos!: Record<'bark' | 'leaf', WebGLVertexArrayObject>; private maps!: Record<'bark' | 'leaf', WebGLTexture>; private cardVao!: WebGLVertexArrayObject; private cardBuffer!: WebGLBuffer; private cards!: WebGLTexture;
  private variants: Variant[] = []; private at = new Float32Array(); private trees = 0; private readonly table: Table; private draws: { bark: Range; leaf: Range; first: number; count: number; near: boolean }[] = []; private cardCount = 0; private sorted = [Infinity, 0];
  readonly reach: { trees: number; cards: number };
  constructor(gl: GL, programs: PlantPrograms, reach: Plants['reach']) { this.gl = gl; this.programs = programs; this.reach = reach; this.table = new Table(gl, 2, 4096); }

  async load(assets: AssetStore, felled?: Parameters<typeof fell>[1]): Promise<void> {
    const { gl } = this, [info, body, places, bark, leaf] = await Promise.all([assets.json<Info>('vegetation/plants.json'), assets.buffer('vegetation/plants.bin').then(unzip), assets.buffer('vegetation/instances.bin').then(unzip), assets.buffer('vegetation/bark_colour_512.bin').then(unzip), assets.buffer('vegetation/foliage_colour_512.bin').then(unzip)]);
    const [, count, trees] = new Uint32Array(places, 0, 4); this.variants = info.variants; this.at = new Float32Array(places, 16, count * 8); trimCrowns(this.at, trees); fell(this.at, felled);
    clearSteps(this.at, 8); this.trees = trees; this.plant(); let at = 0;
    const make = ({ vertices: n, indices }: { vertices: number; indices: number }): WebGLVertexArrayObject => {
      const vao = gl.createVertexArray()!, parts: [number, number, number, boolean, number][] = [[0, 3, gl.FLOAT, false, 12], [1, 4, gl.BYTE, true, 4], [2, 2, gl.UNSIGNED_SHORT, true, 4], [3, 4, gl.UNSIGNED_BYTE, true, 4], [4, 1, gl.FLOAT, false, 4]], buffers = parts.map(([, , , , bytes]) => { const b = buffer(gl, gl.ARRAY_BUFFER, new Uint8Array(body, at, n * bytes)); at += n * bytes; return b; });
      const ib = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(body, at, indices * 4)); at += indices * 4; gl.bindVertexArray(vao);
      parts.forEach(([loc, size, type, norm, bytes], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, bytes, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return vao;
    };
    this.vaos = { bark: make(info.bark), leaf: make(info.leaf) }; this.maps = { bark: this.picture(bark), leaf: this.picture(leaf) };
    const b = this.cardBuffer = gl.createBuffer()!, vao = this.cardVao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, CARDS * 32, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  }
  private crowns = new Float32Array(0);
  prepareWalks(ground: Parameters<typeof walkCrowns>[3]): void {
    this.crowns = walkCrowns(this.at, this.trees, this.variants, ground);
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

  private readonly plots: Plot[] = []; private readonly cardData = new Float32Array(CARDS * 8);
  private card(i: number, out: Float32Array | number[], to: number): void { const { at, variants } = this, o = i * 8, k = at[o + 7], v = variants[k]; out[to] = at[o]; out[to + 1] = at[o + 1]; out[to + 2] = at[o + 2]; out[to + 3] = 0; out[to + 4] = v.boundRadius * 2 * at[o + 4]; out[to + 5] = v.boundHeight * at[o + 5]; out[to + 6] = k % GRID; out[to + 7] = Math.floor(k / GRID); }
  private plant(): void {
    const { at, variants } = this, by = new Map<string, Plot>();
    for (let i = 0; i < at.length / 8; i++) { const x = Math.floor(at[i * 8] / PLOT), z = Math.floor(at[i * 8 + 2] / PLOT), key = `${x},${z}`; let p = by.get(key); if (!p) { by.set(key, p = { x: x * PLOT, z: z * PLOT, all: [], cards: new Float32Array(), tallest: 0 }); this.plots.push(p); } p.all.push(i); }
    for (const p of this.plots) { const l: number[] = []; for (const i of p.all) if (i < this.trees && at[i * 8 + 7] < GRID * GRID) { this.card(i, l, l.length); p.tallest = Math.max(p.tallest, variants[at[i * 8 + 7]].boundHeight * at[i * 8 + 5]); } p.cards = Float32Array.from(l); }
  }
  /** Which plants are drawn how. Every few metres, not every frame. */
  sort(x: number, z: number): void {
    if ((x - this.sorted[0]) ** 2 + (z - this.sorted[1]) ** 2 < 16) return; this.sorted = [x, z]; const { at, variants, reach, table, gl, cardData } = this, lists = new Map<number, number[]>(), least = 26, near: [number, Plot][] = []; let cards = 0;
    for (const p of this.plots) { const a = p.x > x ? p.x - x : x > p.x + PLOT ? x - p.x - PLOT : 0, b = p.z > z ? p.z - z : z > p.z + PLOT ? z - p.z - PLOT : 0, d2 = a * a + b * b; if (d2 < reach.cards * reach.cards) near.push([d2, p]); } near.sort((a, b) => a[0] - b[0]);
    for (const [d2, p] of near) {
      if (d2 > reach.trees * reach.trees) { if (cards + p.cards.length <= cardData.length && p.tallest > Math.sqrt(d2) * 0.012) { cardData.set(p.cards, cards); cards += p.cards.length; } continue; }
      for (const i of p.all) {
        const o = i * 8, tree = i < this.trees, dx = at[o] - x, dz = at[o + 2] - z, d = Math.sqrt(dx * dx + dz * dz), k = at[o + 7]; if (tree && d > reach.trees) { if (k < GRID * GRID && cards < cardData.length) { this.card(i, cardData, cards); cards += 8; } continue; } if (!tree && d > least) continue;
        const key = k * 4 + (d < 15 && tree ? 1 : 2); let l = lists.get(key); if (!l) lists.set(key, l = []); l.push(i);
      }
    }
    this.draws.length = 0; let row = 0;
    for (const [key, list] of lists) { const v = variants[key >> 2], lod = v.lods[Math.min(key & 3, v.lods.length - 1)], T = table.data; if (row + list.length > table.height) break; this.draws.push({ bark: lod.bark, leaf: lod.leaf, first: row, count: list.length, near: v.tree }); for (const i of list) { const o = i * 8, q = row++ * 8; for (let k = 0; k < 6; k++) T[q + k] = at[o + k]; T[q + 6] = (i < this.trees ? Math.round(slim(v, at[o + 4], at[o + 5]) * 255) : 255) + (at[o + 6] % 1); T[q + 7] = this.crowns[i] ?? 0; } }
    table.send(row); this.cardCount = cards / 8; if (cards) { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, this.cardBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cardData, 0, cards); }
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
