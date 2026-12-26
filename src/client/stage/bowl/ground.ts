import { paintedFloor } from './ground-simple.ts';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { hides, lies as laid } from '../../core/surface.ts';
import { stands } from './stands.ts';
import { surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { bowl, local, yaw } from '../../../../content/missions/04-new-year/places.ts';
import { GATES, RING, onRing, ringed, things } from '../../../../content/missions/04-new-year/camp.ts';

// What three weeks of horses do to a football field in December. Two painted maps say where: what lies on the ground,
// and how deep it has been trodden. The shader makes earth, water, sand and straw out of them.
const { texture, vec2, vec3, float, mix, specularColor, specularColorBlended, specularF90, smoothstep, uv, cameraViewMatrix } = tsl;

const X0 = -39.6, Z0 = -33, WIDE = 79.2, LONG = 120;
let seed = 7;
const roll = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
type Pen = CanvasRenderingContext2D;

function sheet(scale: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(WIDE * scale);
  canvas.height = Math.round(LONG * scale);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.setTransform(scale, 0, 0, scale, -X0 * scale, -Z0 * scale);
  return { canvas, g };
}
function blot(g: Pen, x: number, z: number, r: number, color: string, stretch = 1, turn = 0) {
  g.save();
  g.translate(x, z);
  g.rotate(turn);
  g.scale(stretch, 1);
  const soft = g.createRadialGradient(0, 0, 0, 0, 0, r);
  soft.addColorStop(0, color);
  soft.addColorStop(0.55, color.replace(/[\d.]+\)$/, (a) => `${parseFloat(a) * 0.72})`));
  soft.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = soft;
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fill();
  g.restore();
}
type Line = [number, number][];
/** Tracks people and carts actually use: gate to gate, tent to fire, and round and round inside the barrier. */
function ways(): { line: Line; cart: boolean; weight: number }[] {
  const out: { line: Line; cart: boolean; weight: number }[] = [];
  const bend = (a: readonly [number, number], b: readonly [number, number], k: number): Line => {
    const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * k, mz = (a[1] + b[1]) / 2 - (b[0] - a[0]) * k;
    return Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * mz + t * t * b[1]] as [number, number]; });
  };
  for (const [i, a] of GATES.entries()) for (const b of GATES.slice(i + 1)) for (let n = 0; n < 2; n++) out.push({ line: bend([a.x, a.z], [b.x, b.z], (roll() - 0.5) * 0.4), cart: n === 0, weight: 0.8 });
  for (let lap = 0; lap < 9; lap++) {
    const inset = -3.2 - roll() * 5.5, wob = roll() * 6;
    out.push({ line: Array.from({ length: 73 }, (_, i) => onRing((i / 72) * Math.PI * 2, inset + Math.sin(i * 0.35 + wob) * 0.6)), cart: lap < 4, weight: 1 });
  }
  for (const [a, b] of [[[7, 61], [0, 86]], [[13, -1], [14, -24]], [[32.4, 41.6], [39.5, 46]], [[31.6, 19], [39.5, -6]], [[-14.6, 24], [-39, 27]], [[-39, 7], [-22, 20]], [[-39, 59], [-16, 50]], [[0, 86], [30, 70]], [[0, 86], [-28, 66]], [[14, -24], [-26, -6]], [[36, 10], [36, 60]], [[-27, 0], [-28, 58]]] as [[number, number], [number, number]][])
    for (let n = 0; n < 3; n++) out.push({ line: bend(a, b, (roll() - 0.5) * 0.3), cart: n < 2, weight: 1 });
  return out;
}

export class Ground {
  readonly mesh: T.Mesh;
  private readonly maps: T.CanvasTexture[] = [];
  constructor(ctx: ClientContext) {
    const low = ctx.tier === 'low', scale = low ? 6.5 : 13;
    seed = 7;
    // cover: red turf that is left, green sand, blue straw. deep: red height, green water, blue blood.
    const cover = sheet(scale), deep = sheet(scale);
    const c = cover.g, d = deep.g;
    c.fillStyle = '#000'; c.fillRect(X0, Z0, WIDE, LONG);
    d.fillStyle = 'rgb(138,0,0)'; d.fillRect(X0, Z0, WIDE, LONG);
    c.globalCompositeOperation = 'lighter';
    // Grass has only survived where nobody had a reason to walk.
    for (let i = 0; i < 520; i++) {
      const x = X0 + roll() * WIDE, z = Z0 + roll() * LONG, edge = Math.max(Math.abs(x) / 39, Math.abs(z - 27) / 60), inside = ringed(x, z) < 1.05;
      if (inside ? roll() > 0.1 : roll() > 0.22 + edge * 0.6) continue;
      blot(c, x, z, 0.5 + roll() * (inside ? 1 : 2.8), `rgba(${inside ? 90 : 170},0,0,0.8)`, 1 + roll(), roll() * 3);
    }
    // Sand is thrown down where the last man fell, and never spread.
    for (let i = 0; i < 74; i++) {
      const a = roll() * 7, r = Math.sqrt(roll()) * 0.82, x = RING.x + Math.cos(a) * RING.rx * r, z = RING.z + Math.sin(a) * RING.rz * r;
      blot(c, x, z, 0.8 + roll() * 3.4, 'rgba(0,190,0,0.62)', 1 + roll() * 1.4, roll() * 3);
      if (i % 3 === 0) for (let k = 0; k < 9; k++) blot(c, x + (roll() - 0.5) * 6, z + (roll() - 0.5) * 6, 0.15 + roll() * 0.4, 'rgba(0,160,0,0.7)');
    }
    // Straw in front of anything an animal or a tired man lies on.
    for (const t of things) {
      if (!['bales', 'tent', 'lean', 'pen', 'trough', 'wagon'].includes(t.kind)) continue;
      for (let k = 0; k < 130; k++) {
        const a = roll() * 7, r = Math.pow(roll(), 0.7) * (t.kind === 'tent' ? 3.6 : 2.6), x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r, turn = roll() * 3.1;
        c.strokeStyle = `rgba(0,0,${120 + roll() * 135},0.8)`; c.lineWidth = 0.03 + roll() * 0.05;
        c.beginPath(); c.moveTo(x, z); c.lineTo(x + Math.cos(turn) * 0.34, z + Math.sin(turn) * 0.34); c.stroke();
      }
    }
    for (const g of GATES) for (let k = 0; k < 320; k++) {
      const a = roll() * 7, r = roll() * 4.2, turn = roll() * 3.1, x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r;
      c.strokeStyle = 'rgba(0,0,200,0.7)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x, z); c.lineTo(x + Math.cos(turn) * 0.3, z + Math.sin(turn) * 0.3); c.stroke();
    }
    // Soft lie of the land first, then ruts, then hooves on top of them.
    for (let i = 0; i < 240; i++) blot(d, X0 + roll() * WIDE, Z0 + roll() * LONG, 1.4 + roll() * 4.5, roll() < 0.55 ? 'rgba(90,0,0,0.3)' : 'rgba(190,0,0,0.26)', 1 + roll(), roll() * 3);
    const hoof = (x: number, z: number, turn: number, size: number) => {
      d.save(); d.translate(x, z); d.rotate(turn);
      d.strokeStyle = 'rgba(196,0,0,0.5)'; d.lineWidth = 0.05; d.beginPath(); d.arc(0, 0, size * 1.18, 2.4, 7); d.stroke();
      d.fillStyle = 'rgba(38,0,0,0.75)'; d.beginPath(); d.ellipse(0, 0, size * 0.82, size, 0, 0, 7); d.fill();
      d.restore();
    };
    for (const { line, cart, weight } of ways()) {
      const run = (off: number, width: number, style: string) => {
        d.strokeStyle = style; d.lineWidth = width; d.beginPath();
        line.forEach(([x, z], i) => { const [px, pz] = line[Math.max(0, i - 1)], [nx, nz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(nx - px, nz - pz) || 1, X = x - ((nz - pz) / l) * off, Z = z + ((nx - px) / l) * off; if (i) d.lineTo(X, Z); else d.moveTo(X, Z); });
        d.stroke();
      };
      // Turf does not come back on a track.
      c.globalCompositeOperation = 'multiply'; c.strokeStyle = 'rgba(70,255,255,0.7)'; c.lineWidth = 2.6; c.beginPath(); line.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.stroke(); c.globalCompositeOperation = 'lighter';
      if (cart) for (const s of [-0.72, 0.72]) { run(s, 0.52, `rgba(190,0,0,${0.3 * weight})`); run(s, 0.24, `rgba(28,0,0,${0.62 * weight})`); }
      // Every rut is a ditch, and some of it is full.
      if (cart) for (const s of [-0.72, 0.72]) for (let from = Math.floor(roll() * 6); from < line.length - 4; from += 5 + Math.floor(roll() * 9)) {
        const to = Math.min(line.length - 1, from + 2 + Math.floor(roll() * 4));
        d.save(); d.globalCompositeOperation = 'lighter'; d.lineCap = 'round'; d.strokeStyle = 'rgba(0,150,0,0.75)'; d.lineWidth = 0.2; d.beginPath();
        for (let i = from; i <= to; i++) { const [x, z] = line[i], [px, pz] = line[Math.max(0, i - 1)], [nx, nz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(nx - px, nz - pz) || 1, X = x - ((nz - pz) / l) * s, Z = z + ((nx - px) / l) * s; if (i === from) d.moveTo(X, Z); else d.lineTo(X, Z); }
        d.stroke(); d.restore();
      }
      line.forEach(([x, z], i) => {
        const [nx, nz] = line[Math.min(line.length - 1, i + 1)], [px, pz] = line[Math.max(0, i - 1)], turn = Math.atan2(nx - px, -(nz - pz)), gap = Math.hypot(nx - x, nz - z);
        for (let k = 0; k < Math.ceil(gap * (low ? 1 : 2.4)); k++) hoof(x + (nx - x) * roll() + (roll() - 0.5) * 2.2, z + (nz - z) * roll() + (roll() - 0.5) * 2.2, turn + (roll() - 0.5) * 0.7, 0.085 + roll() * 0.045);
      });
    }
    // Water stands in the ruts and in the bowls between them.
    d.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 96; i++) {
      const inside = i < 40, a = roll() * 7, r = Math.sqrt(roll()) * 0.95;
      const x = inside ? RING.x + Math.cos(a) * RING.rx * r : X0 + roll() * WIDE, z = inside ? RING.z + Math.sin(a) * RING.rz * r : Z0 + roll() * LONG, turn = roll() * 3, size = 0.45 + Math.pow(roll(), 2) * 1.7;
      for (let k = 0; k < 5; k++) blot(d, x + (roll() - 0.5) * size * 1.8, z + (roll() - 0.5) * size * 1.2, size * (0.4 + roll() * 0.6), 'rgba(0,150,0,0.62)', 1 + roll() * 1.6, turn);
    }
    // Blood goes brown, is walked about, and is thickest at the gate they come out of.
    for (let i = 0; i < 46; i++) {
      const at: [number, number] = i < 8 ? [GATES[0].x - roll() * 7, GATES[0].z + (roll() - 0.5) * 5] : [RING.x + (roll() - 0.5) * 36, RING.z + (roll() - 0.5) * 46];
      for (let k = 0; k < 10; k++) blot(d, at[0] + (roll() - 0.5) * 1.6, at[1] + (roll() - 0.5) * 1.6, 0.1 + roll() * 0.55, 'rgba(0,0,150,0.7)', 1 + roll() * 1.5, roll() * 3);
      if (i % 4 === 0) { const turn = roll() * 7; for (let k = 0; k < 22; k++) blot(d, at[0] + Math.cos(turn) * k * 0.22, at[1] + Math.sin(turn) * k * 0.22, 0.14 + roll() * 0.1, 'rgba(0,0,105,0.6)', 2, turn); }
    }
    const map = (canvas: HTMLCanvasElement) => {
      const t = new T.CanvasTexture(canvas);
      t.colorSpace = T.NoColorSpace; t.flipY = false; t.anisotropy = low ? 2 : 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
      this.maps.push(t);
      return t;
    };
    const lies = map(cover.canvas), trod = map(deep.canvas);
    const relief = d.getImageData(0, 0, deep.canvas.width, deep.canvas.height);
    const height = (x: number, z: number) => {
      const i = Math.min(relief.width - 1, Math.max(0, Math.round((x - X0) * scale))), j = Math.min(relief.height - 1, Math.max(0, Math.round((z - Z0) * scale)));
      return relief.data[(j * relief.width + i) * 4] / 255;
    };
    // Broad relief in the mesh, everything smaller in the normals.
    const nx = low ? 80 : 200, nz = low ? 120 : 300, position: number[] = [], at: number[] = [], index: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / nz, x = X0 + u * WIDE, z = Z0 + v * LONG, rim = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 40);
      let h = 0;
      for (const [a, b] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) h += height(x + a, z + b) / 5;
      // Painted lines and the emblem lie up to 0.195 on the model. This covers them and leaves boots ankle deep.
      position.push(...bowl(x, z, Math.max(rim >= 1 ? 0.204 : 0.15, 0.162 + rim * 0.05 + (h - 0.54) * 0.13 * rim)));
      at.push(u, v);
      if (i < nx && j < nz) { const k = j * (nx + 1) + i; index.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
    }
    hides(stands);
    // The lens stays over it: its heights as they are drawn, between four corners.
    laid((X, Z) => {
      const [x, , z] = local([X, 0, Z]), u = ((x - X0) / WIDE) * nx, v = ((z - Z0) / LONG) * nz; if (!(u >= 0 && v >= 0 && u < nx && v < nz)) return -Infinity;
      const i = Math.floor(u), j = Math.floor(v), k = j * (nx + 1) + i, y = (n: number) => position[n * 3 + 1], a = u - i, b = v - j; return (y(k) * (1 - a) + y(k + 1) * a) * (1 - b) + (y(k + nx + 1) * (1 - a) + y(k + nx + 2) * a) * b;
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(at, 2)); g.setIndex(index); g.computeVertexNormals(); g.computeBoundingSphere();
    this.mesh = new T.Mesh(g, this.material(lies, trod, low));
    this.mesh.name = 'Arena ground'; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false;
  }
  private material(lies: T.Texture, trod: T.Texture, low: boolean) {
    let look: { map: T.Texture } | null = null; const m = new T.MeshStandardNodeMaterial(); Object.defineProperty(m.userData, 'lean', { get: () => (look ??= { map: paintedFloor(lies.image as HTMLCanvasElement, trod.image as HTMLCanvasElement, WIDE, LONG) }) });
    const st: Node = uv(), p: Node = st.mul(vec2(WIDE, LONG)).add(vec2(X0, Z0)).toConst();
    const on: Node = texture(lies, st).toConst(), under: Node = texture(trod, st).toConst();
    const broad: Node = surfaceNoise(p.mul(0.061)).toConst(), mid: Node = surfaceNoise(p.mul(0.43)).toConst(), fine: Node = surfaceNoise(p.mul(2.3)).toConst();
    // Clods stand up through whatever has been thrown on them.
    const clod: Node = mid.g.mul(0.55).add(fine.r.mul(0.28)).add(fine.b.mul(0.17)).toConst();
    const rise: Node = under.r.sub(0.54).add(clod.sub(0.5).mul(0.42)).toConst();
    const water: Node = smoothstep(0.34, 0.43, under.g.mul(1.25).sub(rise.mul(1.25)).add(broad.g.sub(0.5).mul(0.55)).add(mid.r.sub(0.5).mul(0.6))).toConst();
    const turf: Node = smoothstep(0.34, 0.6, on.r.add(clod.sub(0.5).mul(0.9)).add(rise.mul(0.5))).toConst();
    const sand: Node = smoothstep(0.34, 0.78, on.g.mul(0.95).add(fine.b.sub(0.5).mul(1)).add(mid.g.sub(0.5).mul(1)).add(broad.g.sub(0.5).mul(0.6)).add(rise.mul(0.5))).toConst();
    const straw: Node = smoothstep(0.28, 0.6, on.b.add(fine.a.sub(0.5).mul(0.5))).toConst();
    const blood: Node = smoothstep(0.34, 0.66, under.b.mul(0.92).add(mid.b.sub(0.5).mul(1.1)).add(fine.g.sub(0.5).mul(0.5))).toConst();
    // Wet in the hollows, a drier crust on the edges of the prints.
    const dry: Node = smoothstep(-0.02, 0.24, rise.add(broad.r.sub(0.5).mul(0.35))).toConst();
    const mud: Node = mix(vec3(0.021, 0.0125, 0.0068), vec3(0.062, 0.036, 0.0178), dry).mul(fine.g.mul(0.7).add(0.62));
    const dead: Node = mix(vec3(0.026, 0.026, 0.009), vec3(0.066, 0.053, 0.021), fine.r).mul(fine.b.mul(0.8).add(0.55));
    // A yard line can still be read here and there, if somebody looks for it.
    const across: Node = p.y.sub(27).div(4.572).add(0.5).fract().sub(0.5).abs().mul(4.572);
    const paint: Node = smoothstep(0.075, 0.045, across).mul(smoothstep(24.6, 24.3, p.x.abs())).mul(smoothstep(0.56, 0.8, turf.mul(0.5).add(mid.a.mul(0.4)).add(clod.mul(0.3)))).toConst();
    let color: Node = mix(mud, dead, turf);
    color = mix(color, vec3(0.2, 0.19, 0.165), paint.mul(0.5));
    color = mix(color, vec3(0.098, 0.066, 0.034).mul(fine.b.mul(0.5).add(0.72)), sand.mul(0.86));
    color = mix(color, mix(vec3(0.09, 0.06, 0.02), vec3(0.2, 0.142, 0.055), fine.g), straw.mul(0.9));
    color = mix(color, vec3(0.03, 0.0055, 0.0035).mul(fine.r.mul(0.6).add(0.7)), blood.mul(0.86));
    m.colorNode = mix(color, vec3(0.012, 0.011, 0.01), water.mul(0.92));
    const rough: Node = mix(mix(float(0.7), 1, dry), 1, turf.max(sand).max(straw)).toConst();
    m.roughnessNode = mix(mix(rough, 0.34, blood.mul(0.8)), 0.035, water).clamp(0.035, 1);
    m.metalnessNode = float(0);
    // Slopes of the painted relief, then of the clods. Water lies flat.
    const step = 1.6 / 1030, a: Node = texture(trod, st.add(vec2(step, 0))).r.sub(texture(trod, st.sub(vec2(step, 0))).r), b: Node = texture(trod, st.add(vec2(0, step * 0.66))).r.sub(texture(trod, st.sub(vec2(0, step * 0.66))).r);
    const lump: Node = low ? vec2(0) : mid.rg.sub(0.5).mul(0.62).add(fine.rg.sub(0.5).mul(0.55));
    const slope: Node = vec2(a, b).mul(1.35).add(lump).mul(water.oneMinus()).toConst();
    // Loose earth swallows light that comes in low. The usual formula makes frost of it under a floodlight.
    const shine: Node = smoothstep(0.7, 1, water).max(blood.mul(0.4)).toConst();
    (m as unknown as { setupSpecular(): void }).setupSpecular = () => {
      const f0: Node = vec3(0.04).mul(shine.mul(0.8).add(0.2));
      specularColor.assign(f0); specularColorBlended.assign(f0); specularF90.assign(shine.mul(0.94).add(0.06));
    };
    const c = Math.cos(yaw), s = Math.sin(yaw);
    m.normalNode = cameraViewMatrix.transformDirection(vec3(slope.x.mul(c).add(slope.y.mul(s)).negate(), 1, slope.y.mul(c).sub(slope.x.mul(s)).negate()).normalize());
    return surface(m as never, { porosity: 1, puddles: 0, sheltered: true }) as unknown as T.MeshStandardNodeMaterial;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as T.Material).dispose(); for (const m of this.maps) m.dispose(); }
}
