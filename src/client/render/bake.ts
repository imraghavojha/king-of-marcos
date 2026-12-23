import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { Vec3, WeatherId } from '../../shared/types.ts';
import { SUN_LUX, sunDirection, transmittance } from './astronomy.ts';
import { WEATHER } from './weather.ts';

// Runs in the browser, in a worker and in Node. Must not import anything that needs a GPU or a page.

export interface BakeLight { position: Vec3; color?: Vec3; candela: number; radius?: number; direction?: Vec3; angle?: number }
export interface BakeOptions {
  /** Nine numbers per triangle, world metres. Front faces wind counter-clockwise. */
  triangles: Float32Array;
  /** Linear reflectance per triangle, three numbers each, or one colour for everything. */
  albedo?: Float32Array | Vec3;
  /** Light given off per triangle in nits, three numbers each. For lit windows and lamps you can see. */
  glow?: Float32Array;
  bounds: { min: Vec3; max: Vec3 };
  /** Metres between probes. 1 to 2 indoors, 3 to 4 for streets. */
  spacing?: number | Vec3;
  sun?: { direction: Vec3; lux: Vec3 } | null;
  /** Average sky brightness in nits. */
  sky?: Vec3;
  lights?: BakeLight[];
  rays?: number; bounces?: number;
  onProgress?(share: number): void;
}

/** Sun and sky for a date, hour and weather, close to what the game shows then. */
export function conditions(day: number, hour: number, weather: WeatherId): { sun: { direction: Vec3; lux: Vec3 } | null; sky: Vec3 } {
  const direction = sunDirection(day, hour), w = WEATHER[weather], through = transmittance(direction[1], w.haze), up = Math.max(direction[1], 0);
  const lux = through.map((t) => t * SUN_LUX * w.sun) as Vec3;
  const clear = 9000 * Math.max(up, 0) ** 0.6, grey = 11_000 * up ** 0.9 / Math.max(w.density, 0.7);
  const sky = (up > 0 ? [0.62, 0.86, 1.35] : [0.004, 0.006, 0.011]).map((c, i) => up > 0 ? (c * clear * (1 - w.cover) + [0.96, 1, 1.06][i] * grey * w.cover) / Math.PI * 2 : c) as Vec3;
  return { sun: up > 0 && w.sun > 0 ? { direction, lux } : null, sky };
}

const pack = THREE.DataUtils.toHalfFloat;

/** Light arriving at a grid of points after bouncing around a room or street. See probes.ts for the layout. */
export async function bakeProbes(options: BakeOptions): Promise<ArrayBuffer> {
  const { triangles, bounds, lights = [], rays = 160, bounces = 3 } = options;
  const spacing = typeof options.spacing === 'object' ? options.spacing : [options.spacing ?? 1.5, options.spacing ?? 1.5, options.spacing ?? 1.5];
  const counts = [0, 1, 2].map((k) => Math.max(2, Math.round((bounds.max[k] - bounds.min[k]) / spacing[k]) + 1)), step = [0, 1, 2].map((k) => (bounds.max[k] - bounds.min[k]) / (counts[k] - 1));
  const [nx, ny, nz] = counts, total = nx * ny * nz;
  if (nx > 64 || nz > 64 || ny > 64) throw new Error(`${counts.join(' x ')} probes is more than 64 along one side. Use a wider spacing or split the area.`);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(triangles.slice(), 3));
  // `indirect` keeps triangle numbers as they were given.
  const bvh = new MeshBVH(geometry, { indirect: true });
  const one = Array.isArray(options.albedo) ? options.albedo : null, many = one ? null : options.albedo as Float32Array | undefined;
  const reflect = (face: number, k: number): number => Math.min(0.85, one ? one[k] : many ? many[face * 3 + k] : 0.4);
  const sun = options.sun ?? null, sky = options.sky ?? [0, 0, 0], toSun = sun ? new THREE.Vector3(...sun.direction).normalize() : null;

  let now = new Float32Array(total * 12), next = new Float32Array(total * 12);
  const buried = new Uint8Array(total);
  const ray = new THREE.Ray(), shadow = new THREE.Ray(), spot = new THREE.Vector3(), normal = new THREE.Vector3(), from = new THREE.Vector3(), toLight = new THREE.Vector3();
  const light = [0, 0, 0], field = new Float32Array(12);

  const sample = (p: THREE.Vector3): void => {
    field.fill(0);
    const f = [p.x, p.y, p.z].map((v, k) => Math.min(Math.max((v - bounds.min[k]) / step[k], 0), counts[k] - 1.001)), low = f.map(Math.floor);
    let weight = 0;
    for (let c = 0; c < 8; c++) {
      const o = [c & 1, c >> 1 & 1, c >> 2 & 1], id = ((low[2] + o[2]) * ny + low[1] + o[1]) * nx + low[0] + o[0];
      const w = o.reduce((v, bit, k) => v * (bit ? f[k] - low[k] : 1 - f[k] + low[k]), 1);
      if (buried[id]) continue;
      weight += w;
      for (let k = 0; k < 12; k++) field[k] += now[id * 12 + k] * w;
    }
    if (weight > 1e-4) for (let k = 0; k < 12; k++) field[k] /= weight;
  };
  /** Light that a surface sends out, in nits. */
  const surface = (face: number): void => {
    light[0] = light[1] = light[2] = 0;
    from.copy(spot).addScaledVector(normal, 0.01);
    if (toSun && sun) {
      const facing = normal.dot(toSun);
      if (facing > 0) { shadow.set(from, toSun); if (!bvh.raycastFirst(shadow, THREE.DoubleSide)) for (let k = 0; k < 3; k++) light[k] += sun.lux[k] * facing; }
    }
    for (const l of lights) {
      toLight.set(...l.position).sub(from);
      const d2 = toLight.lengthSq(), d = Math.sqrt(d2), reach = l.radius ?? 1e3;
      if (d > reach) continue;
      toLight.divideScalar(d);
      const facing = normal.dot(toLight);
      if (facing <= 0) continue;
      if (l.direction && -toLight.dot(normalizeInto(l.direction)) < Math.cos(l.angle ?? Math.PI)) continue;
      shadow.set(from, toLight);
      const hit = bvh.raycastFirst(shadow, THREE.DoubleSide);
      if (hit && hit.distance < d - 0.05) continue;
      const power = l.candela * facing / Math.max(d2, 0.02) * (1 - (d / reach) ** 4) ** 2;
      for (let k = 0; k < 3; k++) light[k] += power * (l.color?.[k] ?? 1);
    }
    sample(from);
    for (let k = 0; k < 3; k++) {
      const bounced = Math.max(0, field[k * 4 + 3] + field[k * 4] * normal.x + field[k * 4 + 1] * normal.y + field[k * 4 + 2] * normal.z);
      light[k] = (light[k] + bounced) * reflect(face, k) / Math.PI + (options.glow?.[face * 3 + k] ?? 0);
    }
  };

  let paused = performance.now();
  for (let bounce = 0; bounce < bounces; bounce++) {
    next.fill(0);
    for (let id = 0; id < total; id++) {
      if (buried[id]) continue;
      ray.origin.set(bounds.min[0] + id % nx * step[0], bounds.min[1] + Math.floor(id / nx) % ny * step[1], bounds.min[2] + Math.floor(id / (nx * ny)) * step[2]);
      let inside = 0;
      const turn = id * 0.754877;
      for (let i = 0; i < rays; i++) {
        const y = 1 - 2 * (i + 0.5) / rays, flat = Math.sqrt(1 - y * y), a = i * 2.39996323 + turn * 6.28;
        ray.direction.set(Math.cos(a) * flat, y, Math.sin(a) * flat);
        const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
        if (hit) {
          normal.copy(hit.face!.normal);
          if (normal.dot(ray.direction) > 0) { inside++; normal.negate(); }
          spot.copy(hit.point); surface(hit.faceIndex!);
        } else for (let k = 0; k < 3; k++) light[k] = sky[k] * (ray.direction.y > 0 ? 1 : 0.2);
        for (let k = 0; k < 3; k++) {
          const at = id * 12 + k * 4, share = light[k] / rays;
          next[at] += share * ray.direction.x * 2 * Math.PI; next[at + 1] += share * ray.direction.y * 2 * Math.PI; next[at + 2] += share * ray.direction.z * 2 * Math.PI; next[at + 3] += share * Math.PI;
        }
      }
      if (bounce === 0 && inside > rays * 0.3) buried[id] = 1;
      if (performance.now() - paused > 30) { options.onProgress?.((bounce + id / total) / bounces); await new Promise((r) => setTimeout(r)); paused = performance.now(); }
    }
    [now, next] = [next, now];
  }
  // Probes inside walls copy their neighbours, or walls would leak darkness.
  for (let round = 0; round < 4; round++) for (let id = 0; id < total; id++) {
    if (!buried[id]) continue;
    const at = [id % nx, Math.floor(id / nx) % ny, Math.floor(id / (nx * ny))], sum = new Float32Array(12);
    let n = 0;
    for (const [k, way] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
      const c = [...at]; c[k] += way;
      if (c[k] < 0 || c[k] >= counts[k]) continue;
      const other = (c[2] * ny + c[1]) * nx + c[0];
      if (buried[other] === 1) continue;
      n++; for (let j = 0; j < 12; j++) sum[j] += now[other * 12 + j];
    }
    if (n) { for (let j = 0; j < 12; j++) now[id * 12 + j] = sum[j] / n; buried[id] = 2; }
  }
  geometry.dispose();

  const bytes = new ArrayBuffer(44 + total * 24), head = new DataView(bytes), out = new Uint16Array(bytes, 44);
  head.setUint32(0, 0x42504d4b, true); head.setUint32(4, 1, true);
  counts.forEach((c, k) => { head.setUint32(8 + k * 4, c, true); head.setFloat32(20 + k * 4, bounds.min[k], true); head.setFloat32(32 + k * 4, step[k], true); });
  for (let i = 0; i < total * 12; i++) out[i] = pack(Math.min(Math.max(now[i], -65000), 65000));
  return bytes;
}
const aim = new THREE.Vector3();
const normalizeInto = (v: Vec3): THREE.Vector3 => aim.set(...v).normalize();
