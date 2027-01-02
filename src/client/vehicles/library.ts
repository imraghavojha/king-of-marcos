import * as THREE from 'three/webgpu';
import { MeshoptDecoder } from 'meshoptimizer';
import type { ClientContext } from '../core/context.ts';
import { releasePixels } from '../world/texture-array.ts';

export interface Part { name: string; pivot: [number, number, number]; axis: [number, number, number]; parent: string | null; kind: 'glass' | 'wheel' | null; radius?: number }
interface Block { vertices: number; indices: number; split: number }
interface Entry extends Block { class: 'hero' | 'siege' | 'parked'; fine: Block; min: number[]; max: number[]; lods: [number, number][][]; shadow: [number, number]; parts: Part[]; meta: Record<string, number[]> }
export interface Model {
  name: string; index: number; class: Entry['class'];
  parts: Part[]; part: Map<string, number>; parent: Int8Array;
  min: THREE.Vector3; max: THREE.Vector3; radius: number;
  /** Closest level this machine has: 0 on High, 1 elsewhere. */
  first: number;
  lods: [number, number][][]; shadow: [number, number];
  attributes: Record<string, THREE.BufferAttribute>; index32: THREE.BufferAttribute;
  meta: Record<string, number[]>;
  /** Lowest and highest point of each pane, for windows that wind down. */
  panes: Map<number, [bottom: number, top: number]>;
}
/** Part of the texture that holds hinges. Two texels per part: pivot and parent, axis. */
export const MOST_PARTS = 40;

export interface Library { models: Map<string, Model>; list: Model[]; materials: string[]; rig: THREE.DataTexture; detail: THREE.Texture; crack: THREE.Texture; decals: THREE.Texture; wood: THREE.Texture; bytes: number }

/** Where the hood ends in front of the windscreen, in the middle of the car. */
const HOOD_ENDS: Record<string, number> = { pickup: -1.125, truck10: -1.325, coupe: -0.93 };

async function picture(ctx: ClientContext, name: string, type: string, srgb: boolean): Promise<THREE.Texture> {
  const bitmap = await createImageBitmap(new Blob([await ctx.assets.buffer(`vehicles/${name}`)], { type }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const texture = new THREE.Texture(bitmap as unknown as HTMLImageElement);
  releasePixels(texture);
  texture.flipY = false; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.anisotropy = ctx.tier === 'low' ? 2 : 8;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; texture.name = `Vehicles ${name}`; texture.needsUpdate = true;
  return texture;
}

function decode(file: Uint8Array, block: Block): [Uint8Array, Uint32Array] {
  const v = new Uint8Array(block.vertices * 20), i = new Uint32Array(block.indices);
  MeshoptDecoder.decodeVertexBuffer(v, block.vertices, 20, file.subarray(0, block.split));
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(i.buffer), block.indices, 4, file.subarray(block.split));
  return [v, i];
}
/** three.js would convert plain integers. These already are half floats. */
const halves = (bits: Uint16Array): number[] => { const F16 = (globalThis as unknown as { Float16Array?: new (b: ArrayBufferLike) => number[] }).Float16Array; return F16 ? new F16(bits.buffer) : bits as unknown as number[]; };
const join = <T extends Uint8Array | Uint32Array>(a: T, b: T): T => { const r = new (a.constructor as new (n: number) => T)(a.length + b.length); r.set(a); r.set(b, a.length); return r; };

/** Reads every model once. One vertex buffer and one index per model, whatever the distance. */
export async function loadLibrary(ctx: ClientContext): Promise<Library> {
  const best = ctx.tier === 'high';
  const [index, detail, crack, decals, wood] = await Promise.all([
    ctx.assets.json<{ scale: number; mats: string[]; models: Record<string, Entry> }>('vehicles/models.json'),
    picture(ctx, 'detail.jpg', 'image/jpeg', false), picture(ctx, 'crack.jpg', 'image/jpeg', false), picture(ctx, 'decals.png', 'image/png', true), picture(ctx, 'wood.jpg', 'image/jpeg', false), MeshoptDecoder.ready,
  ]);
  const models = new Map<string, Model>(), names = Object.keys(index.models), rig = new Float32Array(MOST_PARTS * 2 * names.length * 4);
  let bytes = 0;
  await Promise.all(names.map(async (name, at) => {
    const entry = index.models[name], files = await Promise.all([ctx.assets.buffer(`vehicles/${name}.bin`), best ? ctx.assets.buffer(`vehicles/high/${name}.bin`) : null]);
    let [v, indices] = decode(new Uint8Array(files[0]), entry);
    if (files[1]) { const [w, more] = decode(new Uint8Array(files[1]), entry.fine); v = join(v, w); indices = join(indices, more); }
    const count = v.length / 20, view = new DataView(v.buffer);
    const position = new Int16Array(count * 4), normal = new Int8Array(count * 4), info = new Uint8Array(count * 4), uv = new Uint16Array(count * 2);
    for (let i = 0; i < count; i++) {
      const o = i * 20;
      for (let k = 0; k < 3; k++) { position[i * 4 + k] = view.getInt16(o + k * 2, true); normal[i * 4 + k] = view.getInt8(o + 8 + k); info[i * 4 + k] = v[o + 12 + k]; }
      position[i * 4 + 3] = 32767; info[i * 4 + 3] = view.getInt16(o + 6, true);
      uv[i * 2] = view.getUint16(o + 16, true); uv[i * 2 + 1] = view.getUint16(o + 18, true);
    }
    if (name === 'glassBoat') {
      // The flat bow is a fan with hard, forward normals. At the gunwale the
      // baked occlusion drops from 255 to 3 at just the two outer vertices,
      // stretching two black wedges across the entire white face.
      const bow = Math.round(-4.85 * 32767 / index.scale), paint = index.mats.indexOf('paint');
      for (let k = 0; k < position.length; k += 4) {
        if (position[k + 2] === bow && normal[k + 2] === -127 && info[k] === paint)
          info[k + 1] = Math.max(236, info[k + 1]);
      }
    }
    const hood = HOOD_ENDS[name];
    if (hood) {
      // The middle of these hoods is higher than the lower rim of the windscreen, and the pane with its black rim ran on over the paint for half a metre, across the
      // place where the strip before the glass is missing. Drawn back to the edge of the hood it is that strip. Its material stays: the number is
      // interpolated, and a triangle with two of them runs through all those in between.
      const scale = 32767 / index.scale, pane = entry.parts.findIndex((p) => p.name === 'glassWS'), frit = index.mats.indexOf('frit'), low = (entry.parts[pane].pivot[1] - 0.1) * scale, edge = Math.round(hood * scale);
      for (let i = 0; i < count; i++) {
        const k = i * 4; if (info[k + 3] !== pane || position[k + 1] > low) continue;
        if (info[k] === frit && normal[k + 1] > 118 && Math.abs(position[k]) < 0.55 * scale) info[k + 1] = Math.max(200, info[k + 1]);
        position[k + 2] = Math.max(edge, position[k + 2]);
      }
    }
    const part = new Map(entry.parts.map((p, i) => [p.name, i])), parent = Int8Array.from(entry.parts, (p) => (p.parent ? part.get(p.parent) ?? -1 : -1));
    entry.parts.forEach((p, i) => { const o = (at * MOST_PARTS + i) * 8; rig.set([...p.pivot, parent[i], ...p.axis, 0], o); });
    const panes = new Map<number, [number, number]>(); for (let i = 0; i < count; i++) { const p = info[i * 4 + 3]; if (entry.parts[p]?.kind !== 'glass') continue; const y = position[i * 4 + 1] / 32767 * index.scale, seen = panes.get(p); if (seen) { seen[0] = Math.min(seen[0], y); seen[1] = Math.max(seen[1], y); } else panes.set(p, [y, y]); }
    bytes += count * 20 + indices.byteLength;
    models.set(name, {
      name, index: at, class: entry.class, parts: entry.parts, part, parent, min: new THREE.Vector3(...entry.min), max: new THREE.Vector3(...entry.max),
      radius: Math.hypot(Math.max(-entry.min[0], entry.max[0]), entry.max[1], Math.max(-entry.min[2], entry.max[2])), first: best ? 0 : 1, lods: entry.lods, shadow: entry.shadow, meta: entry.meta, panes,
      attributes: { position: new THREE.BufferAttribute(position, 4, true), normal: new THREE.BufferAttribute(normal, 4, true), info: new THREE.BufferAttribute(info, 4, true), uv: new THREE.Float16BufferAttribute(halves(uv), 2) },
      index32: new THREE.BufferAttribute(indices, 1),
    });
  }));
  const sheet = new THREE.DataTexture(rig, MOST_PARTS * 2, names.length, THREE.RGBAFormat, THREE.FloatType);
  sheet.name = 'Vehicle hinges'; sheet.needsUpdate = true;
  return { models, list: names.map((n) => models.get(n)!), materials: index.mats, rig: sheet, detail, crack, decals, wood, bytes };
}

/** The part of a model one distance draws, for many instances. */
export function slice(model: Model, [start, count]: [number, number], slots: THREE.InstancedBufferAttribute): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  for (const [name, attribute] of Object.entries(model.attributes)) g.setAttribute(name, attribute);
  g.setAttribute('slot', slots); g.setIndex(model.index32); g.setDrawRange(start, count); g.instanceCount = 0;
  return g;
}
