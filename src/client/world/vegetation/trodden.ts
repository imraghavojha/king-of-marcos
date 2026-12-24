import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';

// Where feet, hooves and wheels have been. Grass lies down there and the ground (terrain/land.ts) turns to pressed straw, torn turf and mud.
// This file imports neither of them, so both can read it. Without vegetation nothing is ever written and the map stays empty.

// The node language's published types reject most real shader code. eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;
const { clamp, float, max, smoothstep, texture, uniform, vec4 } = TSL as Node;

/** Texels along one side of the window, metres per texel, and texels along one side of a stored tile. */
const SIDE = 256, STEP = 0.25, TILE = 64, HALF = SIDE / 2;
/** Metres from the camera, along x or z, at which the map ends. It fades out over the last four. */
export const troddenRange = 30;

const pixels = new Uint8Array(SIDE * SIDE * 4).map((_, i) => (i % 4 === 1 || i % 4 === 2 ? 128 : 0));
const map = new THREE.DataTexture(pixels, SIDE, SIDE, THREE.RGBAFormat, THREE.UnsignedByteType);
map.wrapS = map.wrapT = THREE.RepeatWrapping; map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
const eye = uniform(new THREE.Vector2(1e6, 1e6));

/**
 * World xz in metres to: x how worn, 0 to 1 (a man who passes adds about 0.1, a horse 0.3, a car 0.6), yz the direction they went, -1 to 1, w free.
 * One texture read. Grass is pressed from 0.15, torn from 0.45, and bare mud from 0.75.
 */
export const trodden = (p: Node): Node => {
  const t = texture(map, p.div(SIDE * STEP)).level(0), d = p.sub(eye).abs(), near = float(1).sub(smoothstep(troddenRange - 4, troddenRange, max(d.x, d.y)));
  return vec4(clamp(t.x.mul(near).mul(255 / 250)), t.yz.mul(2).sub(1), 0);
};

const tiles = new Map<number, Uint8Array>();
let cx = 1e9, cz = 1e9, changed = false;

function tile(tx: number, tz: number, make: boolean): Uint8Array | undefined {
  const k = (tx + 2048) * 4096 + tz + 2048; let t = tiles.get(k);
  if (!t && make) tiles.set(k, t = new Uint8Array(TILE * TILE * 3));
  return t;
}
const show = (i: number, j: number, t: Uint8Array | undefined, q: number) => {
  const o = ((j & (SIDE - 1)) * SIDE + (i & (SIDE - 1))) * 4, any = t !== undefined && t[q] > 0;
  pixels[o] = any ? t[q] : 0; pixels[o + 1] = any ? t[q + 1] : 128; pixels[o + 2] = any ? t[q + 2] : 128;
};

/** Something heavy went over (x, z) in the direction (dx, dz). `weight` 1 bares the ground at once. Ground that is worn already wears more slowly. */
export function tread(x: number, z: number, dx: number, dz: number, radius: number, weight: number): void {
  const l = Math.hypot(dx, dz) || 1, ux = (dx / l) * 127 + 128, uz = (dz / l) * 127 + 128, r = Math.ceil(radius / STEP), ix = Math.round(x / STEP), iz = Math.round(z / STEP);
  for (let j = iz - r; j <= iz + r; j++) for (let i = ix - r; i <= ix + r; i++) {
    const e = Math.hypot(i * STEP - x, j * STEP - z) / radius; if (e > 1) continue;
    const t = tile(Math.floor(i / TILE), Math.floor(j / TILE), true)!, q = ((j & (TILE - 1)) * TILE + (i & (TILE - 1))) * 3, was = t[q], turn = was ? 0.3 : 1;
    // Rounded up, so that even the last light step still counts.
    t[q] = Math.min(250, Math.ceil(was + weight * (255 - was * 0.8) * (1 - e * e)));
    t[q + 1] = (was ? t[q + 1] : 128) + (ux - (was ? t[q + 1] : 128)) * turn; t[q + 2] = (was ? t[q + 2] : 128) + (uz - (was ? t[q + 2] : 128)) * turn;
    if (i >= cx - HALF && i < cx + HALF && j >= cz - HALF && j < cz + HALF) { show(i, j, t, q); changed = true; }
  }
}

/** How worn a place is, 0 to 1, for the code outside the shaders. */
export function wornAt(x: number, z: number): number {
  const i = Math.round(x / STEP), j = Math.round(z / STEP), t = tile(Math.floor(i / TILE), Math.floor(j / TILE), false);
  return t ? t[((j & (TILE - 1)) * TILE + (i & (TILE - 1))) * 3] / 250 : 0;
}

/** Once per frame. The window follows the camera in steps of two metres and only its new edge is filled in. */
export function followTrodden(x: number, z: number): void {
  eye.value.set(x, z);
  const nx = Math.round(x / STEP), nz = Math.round(z / STEP);
  if (Math.abs(nx - cx) >= 8 || Math.abs(nz - cz) >= 8) {
    const all = Math.abs(nx - cx) >= SIDE || Math.abs(nz - cz) >= SIDE;
    for (let j = nz - HALF; j < nz + HALF; j++) for (let i = nx - HALF; i < nx + HALF; i++) {
      if (!all && i >= cx - HALF && i < cx + HALF && j >= cz - HALF && j < cz + HALF) { i = cx + HALF - 1; continue; }
      show(i, j, tile(Math.floor(i / TILE), Math.floor(j / TILE), false), ((j & (TILE - 1)) * TILE + (i & (TILE - 1))) * 3);
    }
    cx = nx; cz = nz; changed = true;
  }
  if (changed) { map.needsUpdate = true; changed = false; }
}

/** A mission starts again: the ground is whole. */
export function healTrodden(): void { tiles.clear(); cx = cz = 1e9; }
