/** Pictures of the ground travel as WebP, which is five times smaller, and are packed into BC1 blocks here, because the chip reads those with an eighth of the memory. */

/** One level: `rgba` is `size` by `size`, a multiple of four. Writes 8 bytes for every 4 by 4 pixels. */
export function bc1(rgba: Uint8Array | Uint8ClampedArray, size: number, out: Uint8Array, at: number): number {
  const to = new DataView(out.buffer, out.byteOffset), row = size * 4;
  for (let y = 0; y < size; y += 4) for (let x = 0; x < size; x += 4) {
    const o = y * row + x * 4; let r = 0, g = 0, b = 0;
    for (let j = 0; j < 4; j++) for (let i = 0, p = o + j * row; i < 4; i++, p += 4) { r += rgba[p]; g += rgba[p + 1]; b += rgba[p + 2]; } r /= 16; g /= 16; b /= 16;
    // The line through the colours: one step of a power iteration from (1, 1, 1), which is plenty for earth, grass and asphalt.
    let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let j = 0; j < 4; j++) for (let i = 0, p = o + j * row; i < 4; i++, p += 4) { const u = rgba[p] - r, v = rgba[p + 1] - g, w = rgba[p + 2] - b; rr += u * u; rg += u * v; rb += u * w; gg += v * v; gb += v * w; bb += w * w; }
    let ax = rr + rg + rb, ay = rg + gg + gb, az = rb + gb + bb; const l = Math.sqrt(ax * ax + ay * ay + az * az); if (l < 1e-3) ax = ay = az = 0.57735; else { ax /= l; ay /= l; az /= l; }
    let lo = Infinity, hi = -Infinity; for (let j = 0; j < 4; j++) for (let i = 0, p = o + j * row; i < 4; i++, p += 4) { const t = (rgba[p] - r) * ax + (rgba[p + 1] - g) * ay + (rgba[p + 2] - b) * az; if (t < lo) lo = t; if (t > hi) hi = t; }
    const pad = (hi - lo) / 16; lo += pad; hi -= pad; let a = five6five(r + ax * hi, g + ay * hi, b + az * hi), c = five6five(r + ax * lo, g + ay * lo, b + az * lo), high = hi, low = lo; if (a < c) { const s = a; a = c; c = s; high = lo; low = hi; }
    let bits = 0; if (a !== c) { const k = 3 / (low - high || 1); for (let j = 3; j >= 0; j--) for (let i = 3, p = o + j * row + 12; i >= 0; i--, p -= 4) { const t = ((rgba[p] - r) * ax + (rgba[p + 1] - g) * ay + (rgba[p + 2] - b) * az - high) * k; bits = bits << 2 | (t < 0.5 ? 0 : t < 1.5 ? 2 : t < 2.5 ? 3 : 1); } }
    to.setUint16(at, a, true); to.setUint16(at + 2, c, true); to.setInt32(at + 4, bits, true); at += 8;
  }
  return at;
}
const part = (v: number, most: number): number => (v <= 0 ? 0 : v >= 255 ? most : Math.round(v * most / 255)), five6five = (r: number, g: number, b: number): number => part(r, 31) << 11 | part(g, 63) << 5 | part(b, 31);
const half = (a: Uint8Array | Uint8ClampedArray, size: number): Uint8Array => { const n = size / 2, out = new Uint8Array(n * n * 4), row = size * 4; for (let y = 0, d = 0; y < n; y++) for (let x = 0, p = y * 2 * row; x < n; x++, p += 8, d += 4) for (let c = 0; c < 3; c++) out[d + c] = a[p + c] + a[p + 4 + c] + a[p + row + c] + a[p + row + 4 + c] + 2 >> 2; return out; };
/** Every level down to 4 by 4, one after the other. */
export function blocks(rgba: Uint8Array | Uint8ClampedArray, size: number): Uint8Array {
  let total = 0; for (let s = size; s >= 4; s /= 2) total += s * s / 2; const out = new Uint8Array(total); let at = 0, a: Uint8Array | Uint8ClampedArray = rgba; for (let s = size; s >= 4; s /= 2) { at = bc1(a, s, out, at); if (s > 4) a = half(a, s); } return out;
}
