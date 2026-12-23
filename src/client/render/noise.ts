import * as THREE from 'three/webgpu';
import { Pass, target, type Gpu } from './gpu.ts';
import { tsl, type Node } from './tsl.ts';

const { Fn, vec3, vec4, float, uv, texture, texture3D, mix } = tsl;

const hash3 = Fn(([p]: Node[]) => {
  const q = vec3(p.dot(vec3(127.1, 311.7, 74.7)), p.dot(vec3(269.5, 183.3, 246.1)), p.dot(vec3(113.5, 271.9, 124.6)));
  return q.sin().mul(43758.5453).fract();
}, { p: 'vec3', return: 'vec3' });

/** Smooth noise that repeats every `period` cells, -1..1. */
const gradient = Fn(([p, period]: Node[]) => {
  const cell = p.floor(), f = p.fract();
  const w = f.mul(f).mul(f).mul(f.mul(f.mul(6).sub(15)).add(10));
  const corner = (x: number, y: number, z: number): Node => {
    const o = vec3(x, y, z);
    return hash3(cell.add(o).mod(period)).mul(2).sub(1).dot(f.sub(o));
  };
  const near = mix(mix(corner(0, 0, 0), corner(1, 0, 0), w.x), mix(corner(0, 1, 0), corner(1, 1, 0), w.x), w.y);
  const far = mix(mix(corner(0, 0, 1), corner(1, 0, 1), w.x), mix(corner(0, 1, 1), corner(1, 1, 1), w.x), w.y);
  return mix(near, far, w.z);
}, { p: 'vec3', period: 'float', return: 'float' });

/** Repeating cell noise: 1 at cell centres, 0 far from them. */
const cells = Fn(([p, period]: Node[]) => {
  const cell = p.floor().toConst(), f = p.fract().toConst();
  const best = float(1).toVar();
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const o = vec3(x, y, z);
    const d = hash3(cell.add(o).mod(period)).add(o).sub(f);
    best.assign(best.min(d.dot(d)));
  }
  return best.sqrt().oneMinus().clamp();
}, { p: 'vec3', period: 'float', return: 'float' });

const layered = (p: Node, period: number, octaves: number): Node => {
  let sum: Node = float(0), weight = 0.5;
  for (let i = 0; i < octaves; i++) { sum = sum.add(gradient(p.mul(2 ** i), float(period * 2 ** i)).mul(weight)); weight *= 0.5; }
  return sum;
};

/** Tiling surface pattern. r: broad blotches, g: mid blotches, b: fine grain, a: cracks and drips. Filled at start-up. */
const flat = target('Surface noise', 512, 512, { type: THREE.UnsignedByteType });
flat.texture.generateMipmaps = true;
flat.texture.minFilter = THREE.LinearMipmapLinearFilter;
flat.texture.wrapS = flat.texture.wrapT = THREE.RepeatWrapping;
flat.texture.anisotropy = 4;
export const surfaceNoise = (at: Node): Node => texture(flat.texture, at);

const VOLUME = 64, ACROSS = 8;

/** Fills the surface pattern and returns the cloud shapes. r: billowy base, g b a: finer and finer cells. */
export async function createNoises(gpu: Gpu): Promise<THREE.Data3DTexture> {
  const sheet = target('Noise volume', VOLUME * ACROSS, VOLUME * ACROSS, { type: THREE.UnsignedByteType });
  const volumePass = new Pass('Noise volume', Fn(() => {
    const at = uv().mul(ACROSS).toConst();
    const slice = at.x.floor().add(at.y.floor().mul(ACROSS));
    const p = vec3(at.fract(), slice.div(VOLUME)).toConst();
    const billow = layered(p.mul(4), 4, 4).mul(0.9).add(0.5).clamp();
    const c4 = cells(p.mul(4), float(4)), c8 = cells(p.mul(8), float(8)), c14 = cells(p.mul(14), float(14)), c26 = cells(p.mul(26), float(26));
    const coarse = c4.mul(0.625).add(c8.mul(0.25)).add(c14.mul(0.125)).toConst();
    // Perlin noise pushed up by cells reads as cauliflower instead of smoke.
    const base = billow.sub(coarse.sub(1)).div(float(1).sub(coarse.sub(1))).clamp();
    return vec4(base, c8.mul(0.625).add(c14.mul(0.375)), c14, c26);
  })());
  volumePass.render(gpu, sheet, undefined, undefined, false);
  const pixels = await gpu.renderer.readRenderTargetPixelsAsync(sheet, 0, 0, VOLUME * ACROSS, VOLUME * ACROSS) as Uint8Array;
  const data = new Uint8Array(VOLUME ** 3 * 4);
  const stride = pixels.length / (VOLUME * ACROSS);
  for (let z = 0; z < VOLUME; z++) for (let y = 0; y < VOLUME; y++) {
    const from = ((Math.floor(z / ACROSS) * VOLUME + y) * stride) + (z % ACROSS) * VOLUME * 4;
    data.set(pixels.subarray(from, from + VOLUME * 4), (z * VOLUME + y) * VOLUME * 4);
  }
  const volume = new THREE.Data3DTexture(data, VOLUME, VOLUME, VOLUME);
  volume.format = THREE.RGBAFormat;
  volume.minFilter = volume.magFilter = THREE.LinearFilter;
  volume.wrapS = volume.wrapT = volume.wrapR = THREE.RepeatWrapping;
  volume.unpackAlignment = 1;
  volume.needsUpdate = true;
  sheet.dispose(); volumePass.dispose();

  const flatPass = new Pass('Surface noise', Fn(() => {
    const p = uv().toConst();
    const broad = layered(vec3(p.mul(4), 0.5), 4, 5).mul(0.95).add(0.5);
    const mid = layered(vec3(p.mul(14), 3.5), 14, 4).mul(0.95).add(0.5);
    const grain = layered(vec3(p.mul(64), 7.5), 64, 3).mul(0.9).add(0.5);
    const crack = cells(vec3(p.mul(9).add(broad.sub(0.5).mul(0.8)), 1.5), float(9));
    return vec4(broad, mid, grain, crack).clamp();
  })());
  flatPass.render(gpu, flat, undefined, undefined, false);
  flatPass.dispose();
  return volume;
}

export const volumeNoise = (value: THREE.Data3DTexture, at: Node, level = 0): Node => texture3D(value, at, level);
