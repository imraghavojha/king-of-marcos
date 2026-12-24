import * as T from 'three/webgpu';
import { nits } from '../render/api.ts';
import { pixelNoise } from '../render/gpu.ts';
import { tsl } from '../render/tsl.ts';

// A second horizon seen through four panes. Build the cloud layer once on
// the CPU. Its optical depth is independent of the fog above the boat.
let reflection: T.MeshStandardNodeMaterial, sunk: T.MeshStandardNodeMaterial;
const panes = new T.PlaneGeometry(1.3, 5.1).rotateX(-Math.PI / 2);
function noise(x: number, y: number) {
  const hash = (a: number, b: number) => {
    const i = Math.imul(a, 1597334677) ^ Math.imul(b, 3812015801);
    return (Math.imul(i ^ (i >>> 15), 2246822519) >>> 0) / 4294967296;
  };
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j;
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return (
    (1 - b) * ((1 - a) * hash(i, j) + a * hash(i + 1, j)) + b * ((1 - a) * hash(i, j + 1) + a * hash(i + 1, j + 1))
  );
}
// The seam above Old Main pinches to splinters at both ends. Its outline
// and its sky coordinates stay fixed in world space as the camera turns.
function tear() {
  const pos: number[] = [],
    coords: number[] = [],
    indices: number[] = [];
  for (let k = 0; k <= 44; k++) {
    const t = k / 44,
      h = 2.48 - 4.96 * t;
    const width = Math.sin(Math.PI * t) ** 0.66 * (0.57 + 0.057 * Math.sin(k * 3.9));
    const bend = Math.sin(k * 0.68) * 0.106 + 0.075 * Math.sin(k * 2.1);
    const i = 2 * k;
    for (const s of [-1, 1]) {
      const x = bend + s * width * (1 + 0.13 * Math.sin(k * 1.73 + s));
      pos.push(x, 0, h);
      coords.push(0.5 + x * 0.61, t);
    }
    if (k > 0) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  g.computeVertexNormals();
  return g;
}
const seam = tear();
export function spring(ridge = false) {
  if (!reflection) {
    const w = 128,
      h = 512,
      rgba = new Uint8Array(w * h * 4);
    const deep = new T.Color(0x254478),
      horizon = new T.Color(0xefa771),
      cloud = new T.Color(0xd3eaff),
      c = new T.Color();
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k += 4) {
        const u = x / w,
          v = y / h;
        let a = 0;
        for (let j = 1; j <= 32; j *= 2) a += noise(u * 2.5 * j, v * 8 * j) / j;
        const line = Math.exp(-Math.abs(v - 0.34) * 12);
        c.copy(deep)
          .lerp(horizon, line)
          .lerp(cloud, T.MathUtils.smoothstep(a, 0.92, 1.43) * 0.86);
        c.convertLinearToSRGB();
        rgba[k] = 255 * c.r;
        rgba[k + 1] = 255 * c.g;
        rgba[k + 2] = 255 * c.b;
        rgba[k + 3] = 255;
      }
    const map = new T.DataTexture(rgba, w, h);
    map.colorSpace = T.SRGBColorSpace;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.needsUpdate = true;
    reflection = new T.MeshStandardNodeMaterial({ color: 0x30343f, roughness: 0.12, side: T.DoubleSide });
    reflection.emissiveNode = nits(tsl.texture(map).rgb, 3900);
    // The one that lies in the lake is seen through water: dimmer, and lost towards its rim.
    sunk = reflection.clone(); const at = tsl.uv(), open = tsl.smoothstep(0.8, 0.15, at.x.sub(0.5).abs().mul(2)).mul(tsl.smoothstep(0, 0.3, at.y)).mul(tsl.smoothstep(1, 0.7, at.y));
    sunk.emissiveNode = nits(tsl.texture(map).rgb, open.mul(620)); sunk.maskNode = open.greaterThan(pixelNoise().mul(0.9).add(0.04)); sunk.name = 'Under the lake';
  }
  return new T.Mesh(ridge ? seam : panes, ridge ? sunk : reflection);
}
