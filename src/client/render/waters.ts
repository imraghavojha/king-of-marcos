import * as THREE from 'three/webgpu';
import type { Snapshot } from '../../shared/types.ts';
import { POCKETS, BOX, house, LAKE, STAGE } from '../../../content/missions/05-still-water/places.ts';
import { tsl, type Node } from './tsl.ts';

// What all water shares: the rooms it stands in, and the rings that whoever moves in it leaves. See "Water in rooms" in README.md.

const { Fn, If, float, vec2, vec3, vec4, uniform, uniformArray, renderGroup, texture, uv, max } = tsl;
const own = (value: unknown): Node => uniform(value).setGroup(renderGroup);

/** A room with water in it that is connected with the lake outside. In its own metres x and z run along its walls, turned by `yaw`. */
export interface WetRoom { x: number; z: number; yaw: number; /** Half the inside. */ half: [number, number]; level: number; /** Metres from the water up to the ceiling, and down to the lower edge of the walls. */ top: number; foot: number }
export const ROOMS: Record<string, WetRoom[]> = {
  '05-still-water': POCKETS.map(([x, z]) => { const p = house(x, 0, z); return { x: p[0], z: p[2], yaw: STAGE, half: [BOX, BOX], level: LAKE, top: 1.15, foot: 1.65 }; }),
};
export const roomsOf = (mission = ''): WetRoom[] => ROOMS[mission] ?? [];

export interface RoomNodes { local(p: Node): Node; world(v: Node): Node; half: Node; level: Node; top: Node }
/** The numbers of a room for a shader. `p` is x and z in the world. */
export function roomNodes(r: WetRoom): RoomNodes {
  const at = own(new THREE.Vector4(r.x, r.z, Math.cos(r.yaw), Math.sin(r.yaw))), size = own(new THREE.Vector4(r.half[0], r.half[1], r.level, r.top));
  const turn = (d: Node): Node => vec2(d.x.mul(at.z).sub(d.y.mul(at.w)), d.x.mul(at.w).add(d.y.mul(at.z)));
  return { local: (p) => turn(p.sub(at.xy)), world: turn, half: size.xy, level: size.z, top: size.w };
}
/** 1 where x and z lie inside one of them, a hand further out than its walls. */
export const inRooms = (rooms: readonly RoomNodes[], p: Node, more = 0.06): Node => rooms.reduce((sum: Node, r) => { const d = r.local(p).abs().sub(r.half); return sum.max(max(d.x, d.y).lessThan(more).select(1, 0)); }, float(0));

// ---- Rings and wakes
/** Metres between two points of the surface, and how many there are each way: 12.8 m around the lens. */
const CELL = 0.05, SIDE = 256, MOVERS = 14, RATE = 60;
interface Mover { x: number; z: number; r: number; vx: number; vz: number; push: number; drop: number }
const heights: Node = texture(new THREE.Texture());
const origin = own(new THREE.Vector2()), alive = own(0);

/** Height in metres, and its slope along x and z, where somebody has stirred the water. Nothing further away than 6 m. */
export const stirred = (p: Node): Node => Fn(() => {
  const at = p.sub(origin).div(CELL * SIDE).toConst(), edge = at.sub(0.5).abs(), kept = max(edge.x, edge.y).smoothstep(0.38, 0.48).oneMinus().mul(alive);
  const s = heights.sample(at.clamp(0.004, 0.996)).level(0);
  return s.xzw.mul(kept);
})();

/**
 * The surface as a sheet that swings. Two textures take turns: r the height, g the height one step ago, b and a the slope. It moves with the
 * lens in whole cells, so nothing shifts. A wall of a room throws the rings back.
 */
export class Ripples {
  private a: THREE.RenderTarget; private b: THREE.RenderTarget;
  private readonly quad: THREE.QuadMesh; private readonly before: Node = texture(new THREE.Texture());
  private readonly shift = own(new THREE.Vector2());
  private readonly who: Node = uniformArray(Array.from({ length: MOVERS }, () => new THREE.Vector4()), 'vec4'); private readonly how: Node = uniformArray(Array.from({ length: MOVERS }, () => new THREE.Vector4()), 'vec4');
  private readonly last = new Map<string, [number, number]>(); private movers: Mover[] = [];
  private cell: [number, number] | null = null; private owed = 0; private calm = 99; private readonly rooms: WetRoom[];

  constructor(rooms: WetRoom[]) {
    this.rooms = rooms;
    const make = (): THREE.RenderTarget => { const t = new THREE.RenderTarget(SIDE, SIDE, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); t.texture.name = 'Rings'; return t; };
    this.a = make(); this.b = make(); heights.value = this.before.value = this.a.texture;
    const nodes = rooms.map(roomNodes), step = 1 / SIDE;
    const material = new THREE.NodeMaterial();
    material.name = 'Rings'; material.depthTest = material.depthWrite = false; material.fog = false;
    material.fragmentNode = Fn(() => {
      const at = uv().toConst(), p = origin.add(at.mul(CELL * SIDE)).toConst(), old = at.add(this.shift).toConst();
      const read = (dx: number, dy: number): Node => { return this.before.sample(old.add(vec2(dx * step, dy * step))).level(0); };
      const own4 = read(0, 0).toConst(), here = inRooms(nodes, p, 0).toConst();
      // Behind a wall there is nothing to swing with: the ring comes back.
      const side = (dx: number, dy: number): Node => { const h = read(dx, dy).r; return nodes.length ? inRooms(nodes, p.add(vec2(dx, dy).mul(CELL)), 0).equal(here).select(h, own4.r) : h; };
      const l = side(-1, 0).toConst(), r = side(1, 0).toConst(), d = side(0, -1).toConst(), u = side(0, 1).toConst();
      const pull = l.add(r).add(d).add(u).sub(own4.r.mul(4));
      const next = own4.r.add(own4.r.sub(own4.g).mul(0.986)).add(pull.mul(0.27)).mul(0.9985).toVar();
      for (let i = 0; i < MOVERS; i++) {
        const w = this.who.element(i), h = this.how.element(i);
        If(w.z.greaterThan(0), () => {
          const off = p.sub(w.xy).div(w.z).toConst(), near = off.dot(off).negate().exp().toConst();
          // In front of him the water piles up, behind him it is missing.
          next.addAssign(near.mul(off.dot(h.xy)).mul(w.w)); next.addAssign(near.mul(h.z));
        });
      }
      const rim = at.sub(0.5).abs(), far = max(rim.x, rim.y).smoothstep(0.44, 0.5).oneMinus(), out = old.x.min(old.y).lessThan(0).or(old.x.max(old.y).greaterThan(1));
      return out.select(vec4(0), vec4(next.clamp(-0.14, 0.14).mul(far), own4.r.mul(far), r.sub(l).div(CELL * 2), u.sub(d).div(CELL * 2)));
    })();
    this.quad = new THREE.QuadMesh(material); this.quad.name = 'Rings';
  }

  /** Who stands, swims or floats near the lens. Hands part the water in front of somebody who wades. */
  watch(s: Snapshot | null, me: readonly number[] | null, meId: number, level: (x: number, z: number) => number, time: number, dt: number, extra: readonly Mover[] = []): void {
    this.movers = [...extra];
    if (!s) return;
    const eye = this.cell ? [(this.cell[0] + SIDE / 2) * CELL, (this.cell[1] + SIDE / 2) * CELL] : [0, 0], seen = new Set<string>();
    const add = (key: string, x: number, z: number, r: number, much: number): [number, number] | null => {
      if (Math.abs(x - eye[0]) > 6 || Math.abs(z - eye[1]) > 6) return null;
      seen.add(key);
      const was = this.last.get(key), vx = was ? (x - was[0]) / Math.max(dt, 1e-3) : 0, vz = was ? (z - was[1]) / Math.max(dt, 1e-3) : 0; this.last.set(key, [x, z]);
      if (Math.hypot(vx, vz) > 9) return null;
      // Nobody stands quite still in water.
      this.movers.push({ x, z, r, vx, vz, push: much, drop: 0.00035 * Math.sin(time * 5.1 + x * 7 + z * 3) });
      return [vx, vz];
    };
    for (const p of s.players) {
      const [x, y, z] = p.id === meId && me ? me : p.position, top = level(x, z), depth = top - y;
      if (!(depth > 0.12) || depth > 2.1 || p.vehicle !== null) continue;
      const v = add('p' + p.id, x, z, 0.24, 0.0052 * Math.min(1, depth));
      if (!v || depth < 0.7 || p.under) continue;
      const fast = Math.hypot(v[0], v[1]); if (fast < 0.35) continue;
      const fx = v[0] / fast, fz = v[1] / fast;
      for (const side of [-1, 1]) { const swing = Math.sin(time * 4.6 + (side > 0 ? Math.PI : 0)), reach = 0.42 + 0.16 * swing, wide = side * (0.3 - 0.08 * swing); this.movers.push({ x: x + fx * reach - fz * wide, z: z + fz * reach + fx * wide, r: 0.1, vx: v[0], vz: v[1], push: 0.004, drop: -0.0012 * Math.max(0, swing) }); }
    }
    const a = s.soldiers;
    if (a) for (let i = 0; i < a.count && this.movers.length < MOVERS - 1; i++) { if (Math.abs(a.x[i] - eye[0]) > 6 || Math.abs(a.z[i] - eye[1]) > 6) continue; const depth = level(a.x[i], a.z[i]) - a.y[i]; if (depth > 0.12 && depth < 2) add('s' + a.id[i], a.x[i], a.z[i], 0.24, 0.0045); }
    for (const key of this.last.keys()) if (!seen.has(key)) this.last.delete(key);
    this.movers.length = Math.min(this.movers.length, MOVERS);
  }
  /** Drops from the ceiling of a room, now and then, always at the same places. */
  drips(time: number, dt: number): Mover[] {
    const out: Mover[] = [];
    this.rooms.forEach((r, n) => { for (let i = 0; i < 3; i++) { const every = 1.9 + i * 1.37 + n * 0.31, k = Math.floor(time / every); if (k === Math.floor((time - dt) / every)) continue; const a = (i + 1) * 2.4 + n, x = Math.cos(a) * r.half[0] * 0.68, z = Math.sin(a) * r.half[1] * 0.62, c = Math.cos(r.yaw), s = Math.sin(r.yaw); out.push({ x: r.x + x * c + z * s, z: r.z - x * s + z * c, r: 0.055, vx: 0, vz: 0, push: 0, drop: -0.022 }); } });
    return out;
  }

  draw(renderer: THREE.WebGPURenderer, eye: THREE.Vector3, dt: number): void {
    this.calm = this.movers.some((m) => m.vx || m.vz || Math.abs(m.drop) > 0.001) ? 0 : this.calm + dt;
    // Long after the last ring there is nothing left to draw.
    if (this.calm > 9) { alive.value = 0; this.cell = null; return; }
    const cell: [number, number] = [Math.floor(eye.x / CELL) - SIDE / 2, Math.floor(eye.z / CELL) - SIDE / 2], fresh = !this.cell || Math.hypot(cell[0] - this.cell[0], cell[1] - this.cell[1]) > SIDE / 2;
    let moved: [number, number] = fresh ? [9, 9] : [(cell[0] - this.cell![0]) / SIDE, (cell[1] - this.cell![1]) / SIDE];
    this.cell = cell; origin.value.set(cell[0] * CELL, cell[1] * CELL); alive.value = 1;
    this.owed = Math.min(this.owed + dt * RATE, 3);
    this.movers.forEach((m, i) => { this.who.array[i].set(m.x, m.z, m.r, m.push); this.how.array[i].set(m.vx, m.vz, m.drop, 0); });
    for (let i = this.movers.length; i < MOVERS; i++) this.who.array[i].set(0, 0, 0, 0);
    let steps = Math.floor(this.owed); if (!steps && (moved[0] || moved[1])) steps = 1;
    this.owed = Math.max(0, this.owed - steps);
    for (let i = 0; i < steps; i++) {
      this.shift.value.set(...moved); moved = [0, 0]; this.before.value = this.a.texture;
      renderer.setRenderTarget(this.b); this.quad.render(renderer);
      [this.a, this.b] = [this.b, this.a];
    }
    renderer.setRenderTarget(null); heights.value = this.a.texture;
  }
}
