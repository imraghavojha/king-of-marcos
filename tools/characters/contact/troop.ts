// The army as the game draws it, without a graphics chip: the real Army decides who is drawn and how, and its own pose shader (read by wgsl.ts) works out the bones.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Army } from '../../../src/client/characters/army/index.ts';
import { prepareBeasts } from '../../../src/client/characters/army/beasts.ts';
import { COMMAND_WORDS, poseShader } from '../../../src/client/characters/army/compute.ts';
import { BONES, type ArmyData, type Clip, type Part } from '../../../src/client/characters/army/data.ts';
import { Falls } from '../../../src/client/characters/army/falls.ts';
import type { Man } from '../../../src/client/characters/army/march.ts';
import type { Outfit } from '../../../src/client/characters/army/outfit.ts';
import { ArmyBodies } from '../../../src/client/characters/physical/army.ts';
import { shader } from './wgsl.ts';

const FOLDER = fileURLToPath(new URL('../../../assets/built/characters/army/', import.meta.url)), SLOTS = 1400, words = new Float32Array(1), raw = new Uint32Array(words.buffer);
const float = (v: number) => { raw[0] = v; return words[0]; };
export function load(): ArmyData {
  const json = (n: string) => JSON.parse(readFileSync(FOLDER + n, 'utf8')), info = json('army.json'), motion = json('motion.json'), bytes = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, blob = bytes(gunzipSync(readFileSync(FOLDER + 'army.bin.gz'))), v = info.vertexWords * 4, m = info.morphWords * 4;
  const parts: Part[] = info.parts.map((p: Part, id: number) => ({ ...p, id })), data = { range: info.range, vertices: new Uint32Array(blob, 0, info.vertexWords), morphs: new Uint32Array(blob, v, info.morphWords), indices: new Uint32Array(blob, v + m, Math.ceil(info.indexCount / 2)), parts, part: new Map(parts.map((p) => [p.name, p])), headFit: info.headFit, frames: new Uint32Array(bytes(readFileSync(FOLDER + 'motion.bin'))), clips: motion.clips, clip: new Map(motion.clips.map((c: Clip) => [c.name, c])), skeletons: (motion.skeletons ?? [motion]).map((s: { parents: number[]; rest: number[][] }) => ({ parents: s.parents, rest: Float32Array.from(s.rest.flat()) })) } as unknown as ArmyData;
  prepareBeasts(data); return data;
}
/** Points of a part in the resting pose that hang on one bone. */
export function points(data: ArmyData, part: Part, bone: number): number[][] {
  const out: number[][] = [], { vertices: w, range } = data, f = (n: number) => ((n / 65535) * 2 - 1) * range;
  for (let i = 0; i < part.vertexCount; i++) { const o = (part.vertexBase + i) * 6; if ((w[o + 3] & 255) === bone) out.push([f(w[o] & 65535), f(w[o] >>> 16), f(w[o + 1] & 65535)]); }
  return out;
}

export class Troop {
  readonly army = new Army(false); readonly data = load(); /** Three rows for every bone of every slot. */ readonly bones: number[][]; readonly cloth: number[][] = Array.from({ length: SLOTS * 16 }, () => [0, 0, 0, 0]); private readonly crowd; private readonly run: (id: number) => void;
  /** Men near the lens whose bones were worked out in this picture. */ readonly drawn = new Set<number>(); reach = 30; private readonly eye = [0, 0, 0]; private readonly frame = { dt: 0, time: 0, count: 0, now: 0, wind: [0, 0, 0, 0], camera: [0, 0, 0, 0] };
  constructor(ctx: ClientContext) {
    const { data } = this, rest: number[][] = data.skeletons.flatMap((s) => Array.from({ length: BONES }, (_, b) => [s.rest[b * 3], s.rest[b * 3 + 1], s.rest[b * 3 + 2], s.parents[b]])), bones = (this.bones = Array.from({ length: SLOTS * BONES * 3 }, () => [0, 0, 0, 0])), free = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i), self = this, commands = new Uint32Array(SLOTS * COMMAND_WORDS);
    this.run = shader(poseShader)({ frame: this.frame, frames: data.frames, commands, rest, bones, cloth: this.cloth, appearance: new Uint32Array(SLOTS * 64) });
    const list = () => ({ written: 0, capacity: Infinity, count: 0, add: () => true });
    const crowd = (this.crowd = {
      data, budget: { slots: SLOTS, live: SLOTS, near: 220, triangles: 1e9, cards: 1e9, shadowTriangles: 1e9 }, outfits: new Array(SLOTS).fill(null) as (Outfit | null)[], solid: list(), cards: list(), shadow: list(), rear: list(), group: { visible: false }, bands: [] as unknown[], commandCount: 0, attachCount: 0, commands, spare: 0,
      alloc(o: Outfit) { const s = free.pop(); if (s === undefined) return -1; crowd.outfits[s] = o; return s; }, release(s: number) { if (crowd.outfits[s]) { crowd.outfits[s] = null; free.push(s); } }, redress() {}, hide() {}, attach() {},
      setBones(slot: number, m: Float32Array, _both: boolean, first = 0) { for (let i = 0; i < m.length / 4; i++) for (let k = 0; k < 4; k++) bones[slot * BONES * 3 + first * 3 + i][k] = m[i * 4 + k]; self.drawn.add(slot); },
      begin() { crowd.commandCount = 0; crowd.bands.length = 0; self.drawn.clear(); }, command() { return crowd.commandCount < SLOTS ? crowd.commandCount++ * COMMAND_WORDS : -1; },
      flush(dt: number, time: number, wind: ArrayLike<number>, eye: { x: number; y: number; z: number }) {
        const f = self.frame; f.dt = dt; f.time = time; f.count = crowd.commandCount; f.wind = [wind[0], wind[1], wind[2], 0];
        for (let i = 0; i < crowd.commandCount; i++) { const o = i * COMMAND_WORDS; if (Math.hypot(float(commands[o]) - eye.x, float(commands[o + 1]) - eye.y, float(commands[o + 2]) - eye.z) > self.reach) continue; self.run(i); self.drawn.add(commands[o + 17] & 0x1fff); }
      },
    }); void this.eye;
    const a = this.army as unknown as Record<string, unknown>, nothing = () => {}; a.crowd = crowd; a.limit = 3000; a.falls = new Falls(crowd as never); a.ranks = { add: nothing, flush: nothing }; a.breath = { add: nothing, flush: nothing }; a.support = { reset: nothing, add: nothing, finish: nothing }; a.speech = { heard: [], says: nothing, sample: () => 0, spoken: () => undefined, reset: nothing };
    if (ArmyBodies.wanted(ctx)) a.bodies = new ArmyBodies(ctx, crowd as never, a.falls as Falls, (id) => this.army.men[id]);
  }
  /** Where a joint is, or a point that lies there in the resting pose. */
  at(slot: number, bone: number, p?: ArrayLike<number>, skeleton = 0): [number, number, number] { const r = this.data.skeletons[skeleton].rest, x = p ? p[0] : r[bone * 3], y = p ? p[1] : r[bone * 3 + 1], z = p ? p[2] : r[bone * 3 + 2], o = (slot * BONES + bone) * 3, b = this.bones; return [0, 1, 2].map((k) => b[o + k][0] * x + b[o + k][1] * y + b[o + k][2] * z + b[o + k][3]) as [number, number, number]; }
  /** Where a point of the cloth of a part really is, with all its bones. */
  skin(slot: number, part: Part, i: number): [number, number, number] {
    const { vertices: w, range } = this.data, o = (part.vertexBase + i) * 6, f = (n: number) => ((n / 65535) * 2 - 1) * range, p = [f(w[o] & 65535), f(w[o] >>> 16), f(w[o + 1] & 65535)], q: [number, number, number] = [0, 0, 0]; let sum = 0;
    for (let j = 0; j < 4; j++) { const s = (w[o + 4] >>> (j * 8)) & 255; if (!s) continue; sum += s; const at = this.at(slot, (w[o + 3] >>> (j * 8)) & 255, p); for (let k = 0; k < 3; k++) q[k] += at[k] * s; } return [q[0] / sum, q[1] / sum, q[2] / sum];
  }
  /** Everybody whose bones are of this picture. */
  *men(count: number, ids: ArrayLike<number>): Iterable<Man> { for (let i = 0; i < count; i++) { const m = this.army.men[ids[i]]; if (m && m.slot >= 0 && m.seen === this.army.frame && m.drawn === this.army.frame && this.drawn.has(m.slot)) yield m; } }
}
