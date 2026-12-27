import * as T from 'three/webgpu';
import { combatFor } from '../combat/index.ts';
import { TILE } from '../combat/particles.ts';
import type { PanelSpec } from '../world/buildings/chunks.ts';
import { hex, layerOf } from '../world/buildings/mesh.ts';
import type { Block, Piece, Pose } from '../../shared/course.ts';
import { TICK_RATE } from '../../shared/constants.ts';
import { toLocal, toWorld } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { falls } from './squares.ts';
import { holds, on, rests, way, type Way, type Ways } from './fall.ts';
import { LITTER } from './heave-look.ts';

// The small things that tell the eye how far a floor has tipped. Only for show: every machine works them out for itself.

type Own = (model: string) => T.Mesh;
const UP = new T.Vector3(1, 1, 1);
const turn = (r: number[], [x, y, z]: Vec3): Vec3 => [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];

/** Paper 0, tile 1, stone 2, folder 3, and how many outlines there are of each. */
const KIND = LITTER.map((l) => ['paper', 'tile', 'chunk', 'folder'].indexOf(l.split('/')[0])), ALIKE = KIND.map((k) => KIND.filter((o) => o === k).length);
interface Scrap { x: number; z: number; vx: number; vz: number; yaw: number; grip: number; /** Seconds since it went over the edge. */ gone: number; from: Vec3; push: Vec3; spin: number; /** Where on its piece it left. */ own?: Vec3; /** The way down (fall.ts). */ way?: Way }
/** Paper, tiles and rubble on one floor. */
export class Litter {
  private readonly meshes: T.InstancedMesh[];
  private readonly scraps: Scrap[][];
  private looks = 0;
  private readonly block: Block;
  private readonly m = new T.Matrix4();
  private readonly q = new T.Quaternion();
  private readonly e = new T.Euler();
  private readonly v = new T.Vector3();
  private moved = true;
  private time = 0;
  constructor(block: Block, r: () => number, own: Own, group: T.Group) {
    this.block = block;
    const [w, , d] = block.half, n = Math.min(260, Math.round(w * d * 2.2));
    this.scraps = LITTER.map((_, k) => Array.from({ length: Math.ceil((n * [0.42, 0.16, 0.34, 0.08][KIND[k]]) / ALIKE[k]) }, () => ({ x: (r() * 2 - 1) * (w - 0.5), z: (r() * 2 - 1) * (d - 0.5), vx: 0, vz: 0, yaw: r() * 6.3, grip: [0.3, 0.2, 0.26, 0.22][KIND[k]] * (0.6 + r() * 0.9), gone: 0, from: [0, 0, 0], push: [0, 0, 0], spin: r() * 8 - 4 })));
    this.meshes = LITTER.map((model, k) => {
      const one = own(model), some = this.scraps[k].length, mesh = new T.InstancedMesh(one.geometry, one.material as T.Material, Math.max(1, some));
      mesh.count = some;
      mesh.frustumCulled = false;
      mesh.castShadow = model !== 'paper';
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    });
  }
  /** `wind`: in the world, metres per second squared, for what is light enough. `later`: where the piece is so many seconds from now. */
  update(dt: number, piece: T.Matrix4, pose: Pose, started: boolean, visible: boolean, wind: Vec3 | null, world: Ways, later: (seconds: number) => Pose = () => pose) {
    for (const mesh of this.meshes) mesh.visible = visible;
    if (!visible || (!started && !this.moved && !wind)) return;
    const blow = wind && toLocal({ r: pose.r, p: [0, 0, 0] }, wind);
    this.time += dt;
    this.looks++;
    this.moved = false;
    const { at, half: [w, h, d], torn = [] } = this.block, gx = -pose.r[1] * 9.8, gz = -pose.r[7] * 9.8;
    this.scraps.forEach((list, k) => {
      list.forEach((s, i) => {
        if (s.gone) {
          // Paper sails, stone falls, and never slower than the floor it lay on. All of it ends on the ground, and stays there.
          s.gone += dt;
          const flat = KIND[k] === 0, since = s.gone, from = s.from, push = s.push;
          const go = (t: number): Vec3 => [from[0] + push[0] * t + (flat ? (Math.sin(t * 5 + s.yaw) - Math.sin(s.yaw)) * 0.6 : 0), flat ? from[1] - (1.6 * t * t) / (1 + 0.5 * t) : Math.min(from[1] + push[1] * t - 4.9 * t * t, s.own ? toWorld(later(t - since), s.own)[1] : Infinity), from[2] + push[2] * t];
          s.way ??= way(go, world, flat ? 0.3 : 0.15, 0.02);
          // One of them each picture: is its floor still there?
          if (i === this.looks % list.length && since > s.way.t + 0.5 && !holds(s.way, world, 0.02)) { s.from = [...s.way.at]; s.push = [0, 0, 0]; s.own = undefined; s.gone = 0.001; s.way = undefined; }
          else {
            const at = on(s.way, go, since), t = Math.min(since, s.way.t);
            this.q.setFromEuler(this.e.set(rests(s.spin * t, since - s.way.t, true), s.yaw, rests(s.spin * 0.7 * t, since - s.way.t, true)));
            this.m.compose(this.v.set(...at), this.q, UP);
            if (s.way.t === Infinity && since > 9) this.m.makeScale(0, 0, 0);
          }
        } else {
          if (blow && KIND[k] !== 2) {
            // It comes in gusts that run across the floor, and a tile hardly notices.
            const gust = Math.max(0, Math.sin(this.time * 2.1 + s.x * 0.5 + s.yaw) * 0.6 + 0.4) * (k ? 0.12 : 1);
            s.vx += blow[0] * gust * dt;
            s.vz += blow[2] * gust * dt;
          }
          const speed = Math.hypot(s.vx, s.vz), pull = Math.hypot(gx, gz);
          if ((started || blow) && (speed > 0.05 || pull > 9.8 * s.grip)) {
            const rub = speed > 0.05 ? Math.max(0, 1 - (9.8 * s.grip * 0.75 * dt) / speed) : 1;
            s.vx = s.vx * rub + gx * dt;
            s.vz = s.vz * rub + gz * dt;
            s.x += s.vx * dt;
            s.z += s.vz * dt;
            s.yaw += s.spin * 0.1 * speed * dt;
            for (const [axis, limit] of [['x', w], ['z', d]] as const) {
              const at = s[axis];
              if (Math.abs(at) < limit) continue;
              if (torn.includes(`${axis}${at > 0 ? 1 : 0}` as 'x0')) {
                s.gone = 0.001;
                s.own = [this.block.at[0] + s.x, this.block.at[1] + h, this.block.at[2] + s.z];
                s.from = toWorld(pose, s.own);
                // It keeps the speed of its floor.
                const before = toWorld(later(-1 / TICK_RATE), s.own);
                s.push = turn(pose.r, [s.vx, 0, s.vz]).map((v, n) => v + (s.from[n] - before[n]) * TICK_RATE) as Vec3;
              } else {
                s[axis] = Math.sign(at) * (limit - 0.05);
                s.vx = s.vz = 0;
              }
            }
          }
          // A sheet that is really moving is off the ground.
          const lift = blow && !k ? Math.min(0.5, Math.hypot(s.vx, s.vz) * 0.09) * (0.5 + 0.5 * Math.sin(this.time * 7 + s.yaw * 3)) : 0;
          if (lift > 0.02) this.m.makeRotationFromEuler(this.e.set(lift * 2 * Math.sin(this.time * 6 + s.spin), s.yaw, lift * 2));
          else this.m.makeRotationY(s.yaw);
          this.m.setPosition(at[0] + s.x, at[1] + h + lift, at[2] + s.z).premultiply(piece);
        }
        this.meshes[k].setMatrixAt(i, this.m);
      });
      this.meshes[k].instanceMatrix.needsUpdate = true;
    });
  }
}

/** A lamp on its cables, or a door on its hinge. A weight in the world, so that every jerk of the floor shows. */
export class Swing {
  private readonly def: NonNullable<Piece['swings']>[number];
  private readonly mesh: T.Mesh;
  private bob: Vec3 | null = null;
  private was: Vec3 = [0, 0, 0];
  private angle = 0.25;
  private speed = 0;
  private last = 0;
  private readonly x = new T.Vector3();
  private readonly y = new T.Vector3();
  private readonly z = new T.Vector3();
  /** A blow from outside, at the next chance. */
  private struck = false;
  push() {
    this.struck = true;
  }
  constructor(def: NonNullable<Piece['swings']>[number], mesh: T.Mesh, group: T.Group) {
    this.def = def;
    this.mesh = mesh;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  update(dt: number, pose: Pose, visible: boolean, eye: T.Vector3) {
    const { at, yaw = 0, model } = this.def, top = toWorld(pose, at), { r } = pose;
    // The camera may rise through a lamp. Then the lamp steps out of the way, or it fills the picture for a moment.
    this.mesh.visible = visible && ((model !== 'lamp' && model !== 'lantern') || Math.hypot(eye.x - top[0], eye.z - top[2]) > 1.3 || Math.abs(eye.y - top[1] + 0.6) > 1);
    if (!visible || !dt) return;
    if (model === 'door') {
      // How the piece turns throws the door about as well.
      const tilt = Math.atan2(-r[7], r[4]), jerk = (tilt - this.last) / dt, open = yaw + this.angle;
      this.last = tilt;
      const g = turnBack(r, [0, -9.8, 0]);
      this.speed += ((-Math.sin(open) * g[0] - Math.cos(open) * g[2]) * 1.6 + jerk * 6) * dt;
      this.speed *= Math.exp(-dt * 0.5);
      this.angle += this.speed * dt;
      if (this.angle < 0.02 || this.angle > 1.9) {
        this.angle = Math.max(0.02, Math.min(1.9, this.angle));
        this.speed *= -0.35;
      }
      this.mesh.matrix.makeRotationY(yaw + this.angle).setPosition(...at).premultiply(new T.Matrix4().set(r[0], r[3], r[6], pose.p[0], r[1], r[4], r[7], pose.p[1], r[2], r[5], r[8], pose.p[2], 0, 0, 0, 1));
      return;
    }
    // Water is a pendulum with a short string: it stays level, and slops.
    const long = model === 'water' ? 0.22 : 0.9;
    if (this.struck && this.bob) {
      this.struck = false;
      this.was = [this.was[0] - 0.012, this.was[1], this.was[2] + 0.028];
    }
    if (!this.bob || Math.hypot(...this.bob.map((v, i) => v - top[i])) > 3) {
      this.bob = [top[0] + 0.02, top[1] - long, top[2]];
      this.was = [...this.bob];
    }
    // Fixed small steps, so that it swings alike at any frame rate.
    const steps = Math.max(1, Math.round(dt * 120)), h = dt / steps;
    for (let n = 0; n < steps; n++) {
      const next = this.bob.map((v, i) => v + (v - this.was[i]) * (1 - h * 0.6) + (i === 1 ? -9.8 * h * h : 0)) as Vec3;
      this.was = this.bob;
      const d = next.map((v, i) => v - top[i]), l = Math.hypot(...d) || 1;
      this.bob = next.map((_, i) => top[i] + (d[i] / l) * long) as Vec3;
    }
    this.y.set(top[0] - this.bob[0], top[1] - this.bob[1], top[2] - this.bob[2]).normalize();
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.x.set(...turn(r, [c, 0, -s])).addScaledVector(this.y, -this.x.dot(this.y)).normalize();
    this.z.crossVectors(this.x, this.y);
    this.mesh.matrix.makeBasis(this.x, this.y, this.z).setPosition(...top);
  }
}
const turnBack = (r: number[], v: Vec3) => toLocal({ r, p: [0, 0, 0] }, v);

/** One of the small signs that come first. */
export class Sign {
  private readonly def: NonNullable<Piece['signs']>[number];
  private readonly mesh: T.Mesh | null = null;
  private readonly r: () => number;
  private readonly m = new T.Matrix4();
  private readonly e = new T.Euler();
  private lay = false;
  constructor(def: NonNullable<Piece['signs']>[number], own: Own, material: T.Material, piece: T.Group, r: () => number) {
    this.def = def;
    this.r = r;
    if ('crack' in def) piece.add((this.mesh = crack(def.crack, own('chunk'), material, r)));
    if ('model' in def) piece.add((this.mesh = own(def.model)));
  }
  update(dt: number, age: number, pose: Pose, visible: boolean, ctx: ClientContext) {
    const { def, mesh } = this, t = age - def.t;
    if ('crack' in def) {
      const k = Math.max(0, Math.min(1, t / (def.takes ?? 3))), total = mesh!.geometry.index!.count;
      // It runs in jerks.
      const run = Math.min(1, Math.floor(k * 9) / 9 + Math.min(1, ((k * 9) % 1) * 3) / 9);
      mesh!.visible = k > 0;
      mesh!.geometry.setDrawRange(0, Math.floor((total * run) / 6) * 6);
    } else if ('model' in def) {
      const slide = Math.max(0, Math.min(1, t / 2.2)), fall = Math.max(0, t - 2.2), y = Math.max(def.floor, def.to[1] - 4.9 * fall * fall), down = y <= def.floor && fall > 0, k = slide * slide;
      if (def.model.startsWith('square')) {
        const { a, turn, high, lies } = falls(def.to[1], def.floor, t, def.at[0] > 1 ? 1 : -1), z = def.at[2] + (def.to[2] - def.at[2]) * k + Math.min(fall, 0.4) * 0.4, x = def.at[0] + (def.to[0] - def.at[0]) * k;
        this.e.set(a, turn, 0);
        mesh!.matrix.makeRotationFromEuler(this.e).setPosition(x, slide < 1 ? def.at[1] : high, z);
        const fx = visible && lies && !this.lay && t < 5 && combatFor(ctx)?.fx;
        if (fx) for (let i = 0; i < 7; i++) {
          const puff = fx.particles.emit(TILE.smoke, toWorld(pose, [x + (this.r() - 0.5) * 0.6, def.floor + 0.05, z + (this.r() - 0.5) * 0.6]), 0xe6dcc6, 0.16 + this.r() * 0.16, 1.1 + this.r() * 0.7, 0.4);
          puff.vel.set((this.r() - 0.5) * 1.6, 0.25 + this.r() * 0.3, (this.r() - 0.5) * 1.6);
          puff.drag = 2.4;
          puff.growth = 0.7;
          puff.wind = 0;
        }
        this.lay = lies;
        return;
      }
      this.e.set(fall > 0 ? Math.min(1.5, fall * 5) : Math.sin(t * 30) * 0.02 * (t > 0 && slide < 1 ? 1 : 0), 0, down ? 0.4 : 0);
      mesh!.matrix.makeRotationFromEuler(this.e).setPosition(def.at[0] + (def.to[0] - def.at[0]) * k, slide < 1 ? def.at[1] : y, def.at[2] + (def.to[2] - def.at[2]) * k + Math.min(fall, 0.4) * 0.4 * Math.sign(def.to[2] - def.at[2] || 1));
    } else if (visible && t > 0 && t < (def.lasts ?? 4)) {
      const fx = combatFor(ctx)?.fx, [a, b] = def.dust;
      if (!fx) return;
      for (let i = 0; i < Math.max(1, Math.round(170 * dt)); i++) {
        const k = this.r(), at = toWorld(pose, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
        const grain = fx.particles.emit(TILE.smoke, at, 0xe6dcc6, 0.1 + this.r() * 0.13, 1.2 + this.r() * 0.6, 0.95);
        grain.vel.y = -0.7;
        grain.gravity = 2.4;
        grain.drag = 0.7;
        grain.growth = 0.45;
        grain.wind = 0;
      }
    }
  }
}
/** A dark gap with a pale, broken rim, along a jagged line. Drawn from its first point to its last. */
function crack(points: Vec3[], like: T.Mesh, material: T.Material, r: () => number) {
  const line: Vec3[] = [];
  for (let k = 0; k + 1 < points.length; k++) {
    const a = points[k], b = points[k + 1], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.28));
    for (let i = 0; i < n; i++) line.push([a[0] + ((b[0] - a[0]) * i) / n + (r() - 0.5) * 0.3, a[1], a[2] + ((b[2] - a[2]) * i) / n + (r() - 0.5) * 0.16]);
  }
  const n = line.length, source = like.geometry, g = new T.BufferGeometry(), V = n * 4;
  const position = new Float32Array(V * 3), normal = new Int8Array(V * 4), uv = new Uint16Array(V * 2), tint = new Uint8Array(V * 4), info = new Uint8Array(V * 4), slot = new Uint16Array(V * 2), index: number[] = [];
  const pale = [148, 140, 126], dark = [8, 7, 6], layer = layerOf('concreteBroken'), plain = layerOf('paint');
  line.forEach(([x, y, z], i) => {
    const w = 0.05 + r() * 0.09, wide = w + 0.07 + r() * 0.13;
    [[-wide, 0.012, pale], [wide, 0.012, pale], [-w, 0.02, dark], [w, 0.02, dark]].forEach(([o, up, c], k) => {
      const v = i * 4 + k;
      position.set([x + (o as number), y + (up as number), z], v * 3);
      normal[v * 4 + 1] = 127;
      uv.set([(64 + x) * 256, (64 + z) * 256], v * 2);
      tint.set([...(c as number[]), k < 2 ? layer : plain], v * 4);
      info.set([255, 60, 0, 0], v * 4);
      slot[v * 2 + 1] = 3;
    });
    if (i + 1 < n) for (const k of [0, 2]) { const a = i * 4 + k; index.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
  });
  for (const [name, data, size, whole] of [['position', position, 3, false], ['normal', normal, 4, true], ['uv', uv, 2, true], ['tint', tint, 4, true], ['info', info, 4, true], ['slot', slot, 2, true]] as const) if (source.getAttribute(name)) g.setAttribute(name, new T.BufferAttribute(data, size, whole));
  g.setIndex(index);
  g.computeBoundingSphere();
  const both = material.clone();
  both.side = T.DoubleSide;
  const mesh = new T.Mesh(g, both);
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

/** What a block breaks into: storeys, walls and boards of a size that a person could name. Never one great lump. */
export function broken(b: Block, pose: Pose, yaw: number): PanelSpec[] {
  const out: PanelSpec[] = [], [w, h, d] = b.half, slab = { layer: layerOf('concreteBroken'), tint: hex('#a39c8e') }, board = { layer: layerOf('drywall'), tint: hex('#b9b3a4') }, carpet = { layer: layerOf('carpet'), tint: hex('#5b4a3c') };
  const add = (x: number, y: number, z: number, half: Vec3, flat: boolean, build: PanelSpec['build'], outer = slab, turn = 0) => {
    const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0);
    out.push({ build, kind: flat ? 'floor' : 'wall', center: toWorld(pose, [b.at[0] + x * c + z * s, b.at[1] + y, b.at[2] + z * c - x * s]), half, yaw: yaw + (b.yaw ?? 0) + turn, pitch: 0, mass: flat ? 700 : 300, outline: null, opening: null, outer, inner: slab, slabs: [] });
  };
  const steps = (r: number, size: number, most: number) => { const n = Math.min(most, Math.max(1, Math.round((2 * r) / size))); return Array.from({ length: n }, (_, i) => [-r + ((2 * i + 1) * r) / n, r / n] as const); };
  if (b.look === 'facade') {
    for (const [y] of steps(h, 3.6, 12)) {
      for (const [x, a] of steps(w, 4, 4)) for (const [z, e] of steps(d, 4, 5)) add(x, y - 1.6, z, [Math.min(a, 1.4), 0.14, Math.min(e, 1.4)], true, 'slab', carpet);
      for (const [x] of steps(w, 5, 3)) for (const z of [-d, d]) add(x, y, z, [1.3, 0.8, 0.12], false, 'tiltUp');
    }
  } else if (h < 0.6 && w > 0.6 && d > 0.6) for (const [x, a] of steps(w, 2.4, 7)) for (const [z, e] of steps(d, 2.4, 9)) add(x, 0, z, [a, Math.min(h, 0.16), e], true, 'slab', b.look === 'floor' ? carpet : slab);
  else {
    const thin = Math.min(w, d), along = Math.max(w, d), dry = b.look === 'wall' || b.look === 'window';
    for (const [u, a] of steps(along, 1.7, 14)) for (const [y, e] of steps(h, 1.8, 4)) if (w >= d) add(u, y, 0, [a, e, Math.min(thin, 0.2)], false, dry ? 'drywall' : 'concrete', dry ? board : slab); else add(0, y, u, [a, e, Math.min(thin, 0.2)], false, dry ? 'drywall' : 'concrete', dry ? board : slab, Math.PI / 2);
  }
  return out;
}

/** Blocks that come out of a break: two or three that a man could not lift, and they fall before all the dust and the crumbs. */
export function lumps(at: Vec3, r: () => number): PanelSpec[] {
  const slab = { layer: layerOf('concreteBroken'), tint: hex('#a39c8e') };
  return Array.from({ length: 2 + Math.floor(r() * 2) }, (): PanelSpec => {
    const half: Vec3 = [0.3 + r() * 0.45, 0.1 + r() * 0.08, 0.25 + r() * 0.35];
    return { build: 'slab', kind: 'floor', center: [at[0] + (r() - 0.5) * 1.6, at[1] + 0.3 + r() * 0.8, at[2] + (r() - 0.5) * 1.6], half, yaw: r() * 6.28, pitch: 0, mass: 250, outline: null, opening: null, outer: slab, inner: slab, slabs: [] };
  });
}

/** Inside the cloud: grey for two seconds, darker over the ground, and brown only where the light of a fire comes through, but never blind. Whoever is close stays a shape, somebody holds up a lit phone, and there is daylight where the wall is gone. Then it thins from above. */
export class DustWave {
  private veil: HTMLDivElement | null = null;
  private lamp!: HTMLDivElement;
  private day!: HTMLDivElement;
  private age = -1;
  private brief = false;
  private readonly at = new T.Vector3();
  /** It blows from where the players look, hard at first, and then the air stays restless. */
  wind(ctx: ClientContext): Vec3 | null {
    const t = this.age;
    if (t < 0 || t > (this.brief ? 4 : 24)) return null;
    this.at.set(0, 0, 1).applyQuaternion(ctx.camera.quaternion).setY(0).normalize();
    const force = t < 2.2 ? 15 : 4.6 * Math.max(0.35, 1 - (t - 2.2) / 20);
    return [this.at.x * force + force * 0.35, 0, this.at.z * force];
  }
  /** `brief`: one that passes, of src/shared/gust.ts. It takes the sight for a second and a half and is gone after four. Pale like the clouds that bring it, and thinner: they are there as well. */
  begin(ctx: ClientContext, brief = false) {
    // A small one does not cut a big one short.
    if (brief && this.veil) return;
    this.end();
    this.brief = brief;
    const veil = (this.veil = document.createElement('div'));
    veil.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;overflow:hidden';
    // Two sheets of soft noise drift over each other. One flat colour would look like a fault.
    const low = ctx.environment.hour < 8 || ctx.environment.hour > 16, tint = brief ? (low ? [118, 111, 101] : [150, 143, 131]) : low ? [93, 95, 100] : [138, 130, 118];
    for (let k = 0; k < 2; k++) {
      const n = 96, canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, image = pen.createImageData(n, n);
      canvas.width = canvas.height = n;
      const wave = (x: number, y: number, f: number, p: number) => Math.sin(((x * f) / n) * 6.283 + p + 1.7 * Math.sin(((y * f) / n) * 6.283 + p * 2)) * 0.5 + 0.5;
      for (let i = 0; i < n * n; i++) {
        const x = i % n, y = Math.floor(i / n), v = wave(x, y, 1, k * 3) * 0.45 + wave(y, x, 2, 1 + k) * 0.3 + wave(x + y, y, 3, 4 + k * 2) * 0.25, shade = 0.55 + v * 0.6;
        image.data.set([tint[0] * shade, tint[1] * shade, tint[2] * shade, k ? 30 + v * 170 : 205 + v * 40], i * 4);
      }
      pen.putImageData(image, 0, 0);
      const sheet = document.createElement('div');
      sheet.style.cssText = `position:absolute;inset:-60%;background:url(${canvas.toDataURL()});background-size:${k ? 90 : 130}vmax;filter:blur(6px)`;
      veil.append(sheet);
    }
    const glow = (colour: string, size: string) => {
      const div = document.createElement('div');
      div.style.cssText = `position:absolute;width:${size};height:${size};margin:calc(${size} / -2);border-radius:50%;background:radial-gradient(${colour});mix-blend-mode:screen;opacity:0`;
      veil.append(div);
      return div;
    };
    // Light comes from above. Down where people stand it is darkest.
    const floor = document.createElement('div');
    floor.style.cssText = 'position:absolute;inset:0;background:linear-gradient(rgba(14,16,20,0) 30%,rgba(14,16,20,.5))';
    if (!brief) veil.append(floor);
    this.day = glow('rgba(255,205,140,.55),rgba(255,190,120,.22) 40%,transparent 70%', '95vh');
    // The light of a phone held up: a small glare, and a short soft cone down to where he walks.
    this.lamp = glow('rgba(236,244,255,.8) 0 1.2%,rgba(210,228,255,.26) 5%,rgba(200,225,255,.08) 16%,transparent 45%', '34vh');
    const cone = document.createElement('div'), soft = 'conic-gradient(from 152deg,transparent,#000 24deg 40deg,transparent 64deg)';
    cone.style.cssText = `position:absolute;inset:-20%;background:radial-gradient(rgba(214,230,255,.62),rgba(200,222,255,.3) 24%,rgba(200,222,255,.08) 46%,transparent 62%);mask-image:${soft};-webkit-mask-image:${soft};filter:blur(5px)`;
    this.lamp.append(cone);
    ctx.ui.prepend(veil);
    this.age = 0;
  }
  private put(div: HTMLDivElement, [x, y, z]: Vec3, ctx: ClientContext, light: number) {
    this.at.set(x, y, z).project(ctx.camera);
    const seen = this.at.z < 1;
    div.style.opacity = String(seen ? light : 0);
    div.style.left = `${Math.max(-0.1, Math.min(1.1, this.at.x * 0.5 + 0.5)) * 100}%`;
    div.style.top = `${Math.max(-0.1, Math.min(1.1, 0.5 - this.at.y * 0.5)) * 100}%`;
  }
  update(dt: number, ctx: ClientContext) {
    if (this.age < 0) return;
    this.age += dt;
    if (this.age > 24) this.age = -1;
    if (!this.veil) return;
    const t = this.age, [comes, stays, thins] = this.brief ? [0.25, 1.5, 2.5] : [0.45, 2.3, 3.6], thick = t < comes ? t / comes : t < stays ? 1 : Math.max(0, 1 - (t - stays) / thins);
    this.veil.style.opacity = String((this.brief ? 0.72 : 0.87) * thick * (t < stays ? 1 : thick));
    [...this.veil.children].slice(0, 2).forEach((sheet, k) => { (sheet as HTMLElement).style.transform = `translate(${(k ? -1 : 1) * t * 26}px,${-t * (18 + 14 * k)}px) scale(${1 + t * 0.05})`; });
    // A friend, or somebody of the story, holds up his phone after a moment, and moves it. Not in one that passes: there it is a cone of light without a lamp.
    const me = ctx.local?.position, near = [...(ctx.snapshot?.people ?? []).map((h) => h.position), ...(ctx.snapshot?.players ?? []).filter((p) => p.id !== ctx.transport.playerId).map((p) => p.position)].filter((p) => me && Math.hypot(p[0] - me[0], p[1] - me[1], p[2] - me[2]) < 9)[0];
    if (near && !this.brief) this.put(this.lamp, [near[0] + 0.32 + Math.sin(t * 2.3) * 0.12, near[1] + 1.42 + Math.sin(t * 3.1) * 0.07, near[2]], ctx, Math.max(0, Math.min(1, (t - 0.8) * 2.5)) * (0.9 + Math.sin(t * 17) * 0.06));
    const gaze = ctx.snapshot?.course?.gaze;
    if (gaze && !gaze.on) this.put(this.day, gaze.at, ctx, 0.75);
    if (t > stays + thins + 0.1) this.drop();
  }
  private drop() {
    this.veil?.remove();
    this.veil = null;
  }
  end() {
    this.drop();
    this.age = -1;
  }
}
