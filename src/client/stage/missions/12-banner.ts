import * as T from 'three/webgpu';
import { at, CLOTH, SEVEN } from '../../../../content/missions/12-quiet-floor/well.ts';
import { bunch, burnFront, burnTime, gather, settled } from './12-fire.ts';
import { frame } from '../../render/uniforms.ts';
import { tsl } from '../../render/tsl.ts';
import { clamp, type Frame } from '../score.ts';

// Same width as the old curtain's 14-unit braid at 0.142 scale. The course owns the hand line.
const HALF = 7 * 0.142, ACROSS = 24, STRIDE = ACROSS + 1;
const pin = at(0.9, -6.7, SEVEN + 2.9);

// Include every bend, especially the short return over the lip. Subdivide by distance for travelling folds.
function stations() {
  const rows = [];
  let along = 0;
  for (let i = 1; i < CLOTH.length; i++) {
    const a = CLOTH[i - 1], b = CLOTH[i], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
    const flat = Math.hypot(x, z), length = Math.hypot(x, y, z), count = Math.ceil(length / 0.15);
    for (let j = i === 1 ? 0 : 1; j <= count; j++) {
      const t = j / count;
      rows.push({ d: along + t * length, x: a[0] + x * t, y: a[1] + y * t - 0.08, z: a[2] + z * t,
        sideX: z / flat, sideZ: -x / flat, up: flat / length, forward: -y / length });
    }
    along += length;
  }
  return rows;
}
const rows = stations(), length = rows[rows.length - 1].d;
const crimson = new T.Color(0xac2430), gold = new T.Color(0xf4b855), thread = new T.Color(0x76182a);

/** The silk unfurls from the ceiling, catches on the lip and trails down the well. The fists run along the two taut seams. */
export class LibraryBanner {
  readonly mesh: T.Mesh<T.BufferGeometry, T.MeshStandardNodeMaterial>;
  private readonly points = new T.BufferAttribute(new Float32Array(rows.length * STRIDE * 3), 3).setUsage(T.DynamicDrawUsage);

  private charred = false;
  private readonly weave: Float32Array;
  private readonly colors = new T.BufferAttribute(new Float32Array(this.points.count * 3), 3);

  constructor() {
    const geo = new T.BufferGeometry(), indices: number[] = [], colors = this.colors;
    for (const j of rows.keys()) for (let i = 0; i <= ACROSS; i++) {
      const v = j * STRIDE + i, edge = Math.min(i, ACROSS - i);
      // Twin woven borders and a line of open gold lozenges down the centre.
      const diamond = Math.abs((j % 16) - 8) + Math.abs(i - ACROSS / 2);
      const color = edge === 1 || edge === 3 || diamond === 6 ? gold : edge === 2 || diamond < 2 ? thread : crimson;
      const shade = 0.93 + 0.07 * Math.sin(v * 17.9);
      colors.setXYZ(v, color.r * shade, color.g * shade, color.b * shade);
      if (i && j) indices.push(v - STRIDE - 1, v - 1, v, v - STRIDE - 1, v, v - STRIDE);
    }
    this.weave = colors.array.slice() as Float32Array;
    geo.setAttribute('position', this.points); geo.setAttribute('color', colors); geo.setIndex(indices);
    const silk = new T.MeshStandardNodeMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.87 });
    // Thin cloth passes some light from the burning edges, even with the lit side away from the lens.
    silk.emissiveNode = tsl.attribute('color', 'vec3').mul(tsl.vec3(0.21, 0.115, 0.045)).div(frame.exposure.max(1e-5));
    this.mesh = new T.Mesh(geo, silk);
    this.mesh.name = 'Library banner'; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    this.pose(0, 0, -1); this.mesh.visible = false;
  }

  update(f: Frame) {
    const near = f.age('fire/near');
    this.mesh.visible = near >= 0 && f.age('fire/far') >= 1.8 && f.has('fire/line') &&
      !f.is('names', 'complete') && f.s.players.some(p => p.position[1] > 9);
    if (!this.mesh.visible) return;
    // Each rider loads the sheet above his hips. Both sewn edges follow the hand rails exactly.
    let load = -2;
    for (const { stunt } of f.s.players) if (stunt && stunt.on === 0 && ['belay', 'swept'].includes(stunt.kind))
      load = Math.max(load, stunt.u);
    this.pose(f.t, near, f.age('fire/clear'), load);
  }

  private pose(time: number, age: number, clear: number, load = -2) {
    if (clear >= burnTime) {
      this.mesh.geometry.setDrawRange(0, 0);
      this.mesh.visible = false;
      return;
    }
    const burnt = burnFront(clear), down = clamp(age - 0.9) ** 1.6;
    // The loose end falls first. The rest pays out as the support below it gives way.
    const open = Math.min(2.35, 0.2 + 4.905 * age * age) + (length - 2.35) * down;
    let first = 0, last = 0;
    for (let j = 0; j < rows.length; j++) {
      const r = rows[j];
      if (r.d > open) break;
      if (r.d < burnt) first = j;
      last = j;
      // The leading length hangs open while the rest is still on the roll. Release the root first.
      const fall = clamp(down * (1.2 - 0.2 * r.d / length)), free = 1 - fall;
      const x = pin[0] * free + r.x * fall, z = pin[2] * free + r.z * fall;
      const y = (pin[1] - Math.min(2.35, open) * r.d / open) * free + r.y * fall;
      const tension = 0.15 + 0.85 * clamp((r.d - load + 0.2) / 1.5);
      const pile = gather(clear, length - r.d);
      const wave = Math.sin(r.d * 2.6 - time * 5.4), lift = 0.055 + 0.14 * free;
      for (let i = 0; i <= ACROSS; i++) {
        const u = 2 * i / ACROSS - 1, across = u * HALF + (pile ? bunch(r.d, u, pile) : 0);
        const slack = free + fall * clamp((0.83 - Math.abs(u)) / 0.35);
        const fold = u * tension * slack * (lift * wave + 0.065 * Math.sin(11 * u + 0.85 * wave + time * 3.1 - r.d * 2));
        const billow = pile ? fold * r.forward * (1 - pile) - pile * 0.11 * Math.sin(u * 8 + r.d * 1.8) :
          fold * (free + fall * r.forward);
        const pleat = pile ? 0.07 * Math.sin(r.d * 9 + 2 * Math.sin(u * 5 + r.d) + u * 3) ** 6 : 0;
        const height = settled(y + fold * r.up * fall * (1 - pile), pleat, pile);
        this.points.setXYZ(j * STRIDE + i, x + r.sideX * across - r.sideZ * billow,
          height, z + r.sideZ * across + r.sideX * billow);
      }
    }
    if (clear >= 0 || this.charred) {
      this.colors.array.set(this.weave);
      this.charred = clear >= 0;
      if (this.charred) this.scorch(first, last, clear);
      this.colors.needsUpdate = true;
    }
    // Normal calculation includes the first hidden row. Collapse it onto the edge so it
    // cannot pull the exposed hem's normals toward an old position after a rewind.
    if (last + 1 < rows.length) for (let i = 0; i <= ACROSS; i++) this.points.copyAt((last + 1) * STRIDE + i, this.points, last * STRIDE + i);
    this.points.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.setDrawRange(first * ACROSS * 6, Math.max(0, last - first) * ACROSS * 6);
    this.mesh.visible = first < last;
  }

  // Clip each column to its own moving edge, including the fraction between two stitches.
  private scorch(first: number, last: number, clear: number) {
    const p = this.points;
    for (let i = 0; i <= ACROSS; i++) {
      const end = burnFront(clear, 2 * i / ACROSS - 1);
      let j = first;
      while (j < last && rows[j + 1].d < end) j++;
      if (j >= last) continue;
      const v = j * STRIDE + i, next = v + STRIDE;
      const t = clamp((end - rows[j].d) / (rows[j + 1].d - rows[j].d));
      p.setXYZ(v, p.getX(v) * (1 - t) + p.getX(next) * t,
        p.getY(v) * (1 - t) + p.getY(next) * t, p.getZ(v) * (1 - t) + p.getZ(next) * t);
      this.colors.setXYZ(v, 7, 1.5, 0.08);
      if (first > 0) p.copyAt((first - 1) * STRIDE + i, p, v);
      for (let k = first; k < j; k++) {
        p.copyAt(k * STRIDE + i, p, v);
        this.colors.copyAt(k * STRIDE + i, this.colors, v);
      }
    }
  }
}
