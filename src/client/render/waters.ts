import * as THREE from 'three/webgpu';
import type { Snapshot } from '../../shared/types.ts';
import { POCKETS, BOX, house, LAKE, STAGE } from '../../../content/missions/05-still-water/places.ts';
import { eachLight } from './lights.ts';
import { surfaceNoise } from './noise.ts';
import { skyIrradiance } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

// What all water shares: the rooms it stands in, and the rings that whoever moves in it leaves. See "Water in rooms" in README.md.

const { Fn, If, float, mix, smoothstep, vec2, vec3, vec4, uniform, uniformArray, renderGroup, texture, uv, max } = tsl;
const own = (value: unknown): Node => uniform(value).setGroup(renderGroup);

/** A room with water in it that is connected with the lake outside. In its own metres x and z run along its walls, turned by `yaw`. */
export interface WetRoom { x: number; z: number; yaw: number; /** Half the inside. */ half: [number, number]; level: number; /** Metres from the water up to the ceiling, and down to the lower edge of the walls. */ top: number; foot: number }
export const ROOMS: Record<string, WetRoom[]> = {
  '05-still-water': POCKETS.map(([x, z]) => { const p = house(x, 0, z); return { x: p[0], z: p[2], yaw: STAGE, half: [BOX, BOX], level: LAKE, top: 1.15, foot: 1.65 }; }),
};
export const roomsOf = (mission = ''): WetRoom[] => ROOMS[mission] ?? [];

/** `local` takes a place (x and z in the world) into the room, `inward` a direction, and `outward` a direction back into the world. */
export interface RoomNodes { local(p: Node): Node; inward(v: Node): Node; outward(v: Node): Node; half: Node; level: Node; top: Node }
/** What a shader has to know of a room: middle and turn, then half the inside, the level and the height above it. */
export const roomNumbers = (r: WetRoom): [THREE.Vector4, THREE.Vector4] => [new THREE.Vector4(r.x, r.z, Math.cos(r.yaw), Math.sin(r.yaw)), new THREE.Vector4(r.half[0], r.half[1], r.level, r.top)];
export function roomFrom(at: Node, size: Node): RoomNodes {
  const inward = (d: Node): Node => vec2(d.x.mul(at.z).sub(d.y.mul(at.w)), d.x.mul(at.w).add(d.y.mul(at.z)));
  const outward = (d: Node): Node => vec2(d.x.mul(at.z).add(d.y.mul(at.w)), d.y.mul(at.z).sub(d.x.mul(at.w)));
  return { local: (p) => inward(p.sub(at.xy)), inward, outward, half: size.xy, level: size.z, top: size.w };
}
export const roomNodes = (r: WetRoom): RoomNodes => { const [at, size] = roomNumbers(r); return roomFrom(own(at), own(size)); };
/** 1 where x and z lie inside one of them, a hand further out than its walls. */
export const inRooms = (rooms: readonly RoomNodes[], p: Node, more = 0.06): Node => rooms.reduce((sum: Node, r) => { const d = r.local(p).abs().sub(r.half); return sum.max(max(d.x, d.y).lessThan(more).select(1, 0)); }, float(0));

// ---- Day in a room, and what a mirror sees there
/** The gap in every lid through which day falls: its middle, and half its size, in the room's own metres. */
export const GAP = { x: 0.3, z: 0.1, half: [0.5, 0.055] } as const;
/** Day on a white sheet right under the gap, in nits. */
export const gapNits = (): Node => skyIrradiance(vec3(0, 1, 0)).div(Math.PI);
/** 1 inside the gap, for x and z in the room. Tin tears, so its edge is not straight. */
export const inGap = (l: Node, soft = 0.006): Node => {
  const torn = surfaceNoise(l.mul(0.9)).level(0).g.sub(0.5).mul(0.09), d = vec2(l.x.sub(GAP.x), l.y.sub(GAP.z).add(torn)).abs().sub(vec2(...GAP.half));
  return smoothstep(soft, -soft, d.x.max(d.y));
};
/**
 * How much of the day that falls through the gap arrives at a place, 0 to 1. `l` in the room, `y` over its water. It leans, it falls apart into six
 * or seven uneven strands, because tin tears unevenly, and they drift and grow softer the further down they are.
 */
export const inBeam = (l: Node, y: Node): Node => {
  const t = frame.time, down = float(TOP).sub(y).max(0).toConst(), x = l.x.sub(GAP.x).sub(down.mul(0.1)).toConst(), torn = surfaceNoise(vec2(x, l.x.mul(0.37)).mul(0.9)).level(0).g.sub(0.5).mul(0.07);
  const ends = down.mul(0.13).add(0.04), side = down.mul(0.065).add(0.012), across = l.y.sub(GAP.z).sub(down.mul(0.16)).add(torn).abs().sub(GAP.half[1]);
  const strand = smoothstep(-0.35, 0.95, x.mul(38).add(x.mul(8.3).add(t.mul(0.05)).add(y.mul(0.4)).sin().mul(2.1)).add(t.mul(0.06)).sin()).mul(x.mul(13.1).sub(t.mul(0.043)).add(1).sin().mul(0.3).add(0.7));
  return smoothstep(ends, ends.negate(), x.abs().sub(GAP.half[0])).mul(smoothstep(side, side.negate(), across)).mul(mix(strand, float(0.42), smoothstep(0.2, 2.4, down).mul(0.6)));
};
/** What that light is on a white sheet, in nits. More than an evenly grey sky would give: it is what one sees by in there. */
export const beamNits = (): Node => gapNits().mul(1.5);
const TOP = 1.15;
/** Six small waves: where to, how fast, and where in their swing they begin. */
const WAVES = [[1, 0.15, 1, 0], [-0.45, 1.05, 1.13, 1.7], [0.75, -1.1, 1.3, 3.1], [-1.35, -0.55, 1.42, 4.4], [0.25, 1.75, 1.75, 0.6], [1.85, 0.8, 2, 2.3]] as const;
/**
 * Lines of light as small waves throw them, 0.05 to 1.5 and 0.4 on average. Every wave is a weak lens. How much they stretch or squeeze a patch of light
 * between them says how bright it gets, and where they squeeze it to nothing stands a line. `at` in metres, a mesh is 0.4 wide. `soft` blurs it.
 */
export const net = (at: Node, fine = 1, soft: Node | number = 0.16): Node => Fn(() => {
  const t = frame.time, x0 = at.x.add(at.y.mul(5.3 * fine).add(t.mul(0.5)).sin().mul(0.05 / fine)).toConst(), y0 = at.y.add(x0.mul(4.7 * fine).sub(t.mul(0.45)).sin().mul(0.05 / fine)).toConst();
  const xx = float(1).toVar(), yy = float(1).toVar(), xy = float(0).toVar();
  for (const [a, b, speed, from] of WAVES) {
    const s = x0.mul(a * 9 * fine).add(y0.mul(b * 9 * fine)).add(t.mul(speed)).add(from).sin().mul(0.9 / (a * a + b * b)).toConst();
    xx.addAssign(s.mul(a * a)); yy.addAssign(s.mul(b * b)); xy.addAssign(s.mul(a * b));
  }
  return float(soft).mul(0.6).add(0.14).div(xx.mul(yy).sub(xy.mul(xy)).abs().add(soft)).min(1.5);
})();
/** Colour of the walls as the water sees them, by height above it. */
const walls = (y: Node): Node => mix(vec3(0.045, 0.05, 0.032), mix(vec3(0.17, 0.175, 0.14), vec3(0.24, 0.235, 0.2), smoothstep(0.5, 0.62, y)), smoothstep(0.02, 0.2, y));

/** What a line of sight meets in a room, in nits, from a place on its water and a direction upwards. Worked out, since it may lie outside the picture. */
export const roomSight = (r: RoomNodes, p: Node, way: Node): Node => Fn(() => {
  const at = r.local(p.xz).toConst(), d = r.inward(way.xz).toConst(), side = r.half.sub(at.mul(d.sign())).max(0.01).div(d.abs().max(1e-4)).toConst();
  const up = r.top.div(way.y.max(1e-3)).toConst(), far = side.x.min(side.y).min(up).toConst(), roof = up.lessThanEqual(side.x.min(side.y)).toConst();
  const spot = at.add(d.mul(far)).toConst(), across = r.outward(side.x.lessThan(side.y).select(vec2(d.x.sign().negate(), 0), vec2(0, d.y.sign().negate())));
  const n = roof.select(vec3(0, -1, 0), vec3(across.x, 0, across.y)).toConst(), q = p.add(way.mul(far)).add(n.mul(0.05)).toConst(), light = vec3(0.09, 0.11, 0.13).add(environment.fill.mul(0.3).div(frame.exposure)).toVar();
  eachLight(q, ({ direction, lux }) => { light.addAssign(lux.mul(direction.dot(n).max(0).add(0.07))); });
  const own = roof.select(vec3(0.13, 0.125, 0.105), walls(way.y.mul(far))).mul(surfaceNoise(vec2(spot.x.add(spot.y), way.y.mul(far)).mul(0.31)).level(2).g.mul(0.9).add(0.55));
  return light.mul(own).div(Math.PI).add(gapNits().mul(roof.select(inGap(spot, 0.02), 0)).mul(0.4));
})();

// ---- The head of a flood
/** Where the great wave stands that the stage draws (`bore` in stage/sprites.ts), and which way it runs. `size` 0: there is none. `inside`: the lens is in it. */
export const flood = { x: 0, y: 0, z: 0, dx: 0, dz: -1, size: 0, inside: false };
/** Height of its water over a place, or -Infinity beside it. The large form only, without the lumps. */
export function floodOver(x: number, z: number): number {
  const { size, dx, dz } = flood; if (!size) return -Infinity;
  const a = x - flood.x, b = z - flood.z, behind = -(a * dx + b * dz) / size, u = Math.abs(a * dz - b * dx) / size / 1.02, q = (behind + 0.62 - 0.34 * u * u) / 1.9;
  if (u > 1 || q < 0.33 || q > 1) return -Infinity;
  return flood.y + size * (0.37 - 0.175 * THREE.MathUtils.smoothstep((q - 0.34) / 0.66, 0, 0.5)) * (1 - 0.42 * u ** 6);
}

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
  private cell: [number, number] | null = null; private owed = 0; private calm = 99; private fresh = true; private readonly rooms: WetRoom[];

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
  watch(s: Snapshot | null, lens: THREE.Vector3, me: readonly number[] | null, meId: number, level: (x: number, z: number) => number, time: number, dt: number, extra: readonly Mover[] = []): void {
    this.movers = [...extra];
    if (!s) return;
    const eye = [lens.x, lens.z], seen = new Set<string>();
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
  drips(eye: THREE.Vector3, time: number, dt: number): Mover[] {
    const out: Mover[] = [];
    this.rooms.forEach((r, n) => { if (Math.hypot(r.x - eye.x, r.level - eye.y, r.z - eye.z) > 5) return; for (let i = 0; i < 3; i++) { const every = 1.9 + i * 1.37 + n * 0.31, k = Math.floor(time / every); if (k === Math.floor((time - dt) / every)) continue; const a = (i + 1) * 2.4 + n, x = Math.cos(a) * r.half[0] * 0.68, z = Math.sin(a) * r.half[1] * 0.62, c = Math.cos(r.yaw), s = Math.sin(r.yaw); out.push({ x: r.x + x * c + z * s, z: r.z - x * s + z * c, r: 0.055, vx: 0, vz: 0, push: 0, drop: -0.022 }); } });
    return out;
  }

  draw(renderer: THREE.WebGPURenderer, eye: THREE.Vector3, dt: number): void {
    this.calm = this.movers.some((m) => m.vx || m.vz || Math.abs(m.drop) > 0.001) ? 0 : this.calm + dt;
    // Long after the last ring there is nothing left to draw. Once it has to be, or its shader would be written when the first one steps in.
    if (this.calm > 9 && !this.fresh) { alive.value = 0; this.cell = null; return; }
    const cell: [number, number] = [Math.floor(eye.x / CELL) - SIDE / 2, Math.floor(eye.z / CELL) - SIDE / 2], fresh = !this.cell || Math.hypot(cell[0] - this.cell[0], cell[1] - this.cell[1]) > SIDE / 2;
    let moved: [number, number] = fresh ? [9, 9] : [(cell[0] - this.cell![0]) / SIDE, (cell[1] - this.cell![1]) / SIDE];
    this.cell = cell; origin.value.set(cell[0] * CELL, cell[1] * CELL); alive.value = 1;
    this.owed = Math.min(this.owed + dt * RATE, 3);
    this.movers.forEach((m, i) => { this.who.array[i].set(m.x, m.z, m.r, m.push); this.how.array[i].set(m.vx, m.vz, m.drop, 0); });
    for (let i = this.movers.length; i < MOVERS; i++) this.who.array[i].set(0, 0, 0, 0);
    let steps = Math.floor(this.owed); if (!steps && (moved[0] || moved[1] || this.fresh)) steps = 1;
    this.fresh = false;
    this.owed = Math.max(0, this.owed - steps);
    for (let i = 0; i < steps; i++) {
      this.shift.value.set(...moved); moved = [0, 0]; this.before.value = this.a.texture;
      renderer.setRenderTarget(this.b); this.quad.render(renderer);
      [this.a, this.b] = [this.b, this.a];
    }
    renderer.setRenderTarget(null); heights.value = this.a.texture;
  }
}
