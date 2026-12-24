import * as T from 'three/webgpu';

/** The arena's floor as one picture, for the lean renderer: the same masks and the same colours as `ground.ts`, put together once instead of in every pixel of every frame. */
export function paintedFloor(lies: HTMLCanvasElement, trod: HTMLCanvasElement, wide: number, long: number): T.CanvasTexture {
  const w = 512, h = Math.round((w * long) / wide), canvas = document.createElement('canvas'), read = (from: HTMLCanvasElement): Uint8ClampedArray => { c.drawImage(from, 0, 0, w, h); return c.getImageData(0, 0, w, h).data; };
  canvas.width = w; canvas.height = h; const c = canvas.getContext('2d', { willReadFrequently: true })!, on = read(lies), under = read(trod), out = c.createImageData(w, h);
  const table = Float32Array.from({ length: 4096 }, (_, i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }), at = (x: number, y: number): number => table[(y & 63) * 64 + (x & 63)];
  const noise = (x: number, y: number): number => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
  const step = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, screen = (x: number): number => 255 * (x < 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, x = (i / w) * wide, z = (j / h) * long, broad = noise(x * 0.24, z * 0.24), mid = noise(x * 1.7 + 9, z * 1.7), fine = noise(x * 5 + 5, z * 5 + 3), clod = mid * 0.55 + fine * 0.45, rise = under[k] / 255 - 0.54 + (clod - 0.5) * 0.42;
    const turf = step(0.34, 0.6, on[k] / 255 + (clod - 0.5) * 0.9 + rise * 0.5), sand = 0.86 * step(0.34, 0.78, (on[k + 1] / 255) * 0.95 + (fine - 0.5) + (mid - 0.5) + (broad - 0.5) * 0.6 + rise * 0.5), straw = 0.9 * step(0.28, 0.6, on[k + 2] / 255 + (fine - 0.5) * 0.5);
    const blood = 0.86 * step(0.34, 0.66, (under[k + 2] / 255) * 0.92 + (mid - 0.5) * 1.1 + (fine - 0.5) * 0.5), water = 0.92 * step(0.34, 0.43, (under[k + 1] / 255) * 1.25 - rise * 1.25 + (broad - 0.5) * 0.55 + (mid - 0.5) * 0.6), dry = step(-0.02, 0.24, rise + (broad - 0.5) * 0.35);
    for (let q = 0; q < 3; q++) {
      let v = (MUD[q] + (CRUST[q] - MUD[q]) * dry) * (fine * 0.7 + 0.62); v += ((DEAD[q] + (GRASS[q] - DEAD[q]) * fine) * (mid * 0.8 + 0.55) - v) * turf; v += (SAND[q] * (mid * 0.5 + 0.72) - v) * sand; v += (STRAW[q] * (0.45 + 0.55 * fine) - v) * straw; v += (BLOOD[q] - v) * blood; v += (WATER[q] - v) * water; out.data[k + q] = screen(v);
    }
    out.data[k + 3] = 255;
  }
  c.putImageData(out, 0, 0); const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}
const MUD = [0.021, 0.0125, 0.0068], CRUST = [0.062, 0.036, 0.0178], DEAD = [0.026, 0.026, 0.009], GRASS = [0.066, 0.053, 0.021], SAND = [0.098, 0.066, 0.034], STRAW = [0.2, 0.142, 0.055], BLOOD = [0.03, 0.0055, 0.0035], WATER = [0.012, 0.011, 0.01];
