import * as T from 'three/webgpu';
import type { Block, Piece, Pose } from '../../shared/course.ts';
import { toLocal, toWorld } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { LITTER } from './heave-look.ts';

// The small things that tell the eye how far a floor has tipped. Only for show: every machine works them out for itself.

type Own = (model: string) => T.Mesh;
const UP = new T.Vector3(1, 1, 1);
const turn = (r: number[], [x, y, z]: Vec3): Vec3 => [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];

interface Scrap { x: number; z: number; vx: number; vz: number; yaw: number; grip: number; /** Seconds since it went over the edge. */ gone: number; from: Vec3; push: Vec3; spin: number }
/** Paper, tiles and rubble on one floor. */
export class Litter {
  private readonly meshes: T.InstancedMesh[];
  private readonly scraps: Scrap[][];
  private readonly block: Block;
  private readonly m = new T.Matrix4();
  private readonly q = new T.Quaternion();
  private readonly e = new T.Euler();
  private readonly v = new T.Vector3();
  private moved = true;
  constructor(block: Block, r: () => number, own: Own, group: T.Group) {
    this.block = block;
    const [w, , d] = block.half, n = Math.min(260, Math.round(w * d * 2.2));
    this.scraps = LITTER.map((_, k) => Array.from({ length: Math.ceil(n * [0.42, 0.16, 0.34, 0.08][k]) }, () => ({ x: (r() * 2 - 1) * (w - 0.5), z: (r() * 2 - 1) * (d - 0.5), vx: 0, vz: 0, yaw: r() * 6.3, grip: [0.3, 0.2, 0.26, 0.22][k] * (0.6 + r() * 0.9), gone: 0, from: [0, 0, 0], push: [0, 0, 0], spin: r() * 8 - 4 })));
    this.meshes = LITTER.map((model, k) => {
      const one = own(model), mesh = new T.InstancedMesh(one.geometry, one.material as T.Material, this.scraps[k].length);
      mesh.frustumCulled = false;
      mesh.castShadow = model !== 'paper';
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    });
  }
  update(dt: number, piece: T.Matrix4, pose: Pose, started: boolean, visible: boolean) {
    for (const mesh of this.meshes) mesh.visible = visible;
    if (!visible || (!started && !this.moved)) return;
    this.moved = false;
    const { at, half: [w, h, d], torn = [] } = this.block, gx = -pose.r[1] * 9.8, gz = -pose.r[7] * 9.8;
    this.scraps.forEach((list, k) => {
      list.forEach((s, i) => {
        if (s.gone) {
          // Paper sails, stone falls.
          s.gone += dt;
          const t = s.gone, flat = k === 0, fall = flat ? 1.6 * t * t / (1 + 0.5 * t) : 4.9 * t * t, sway = flat ? Math.sin(t * 5 + s.yaw) * 0.6 : 0;
          this.q.setFromEuler(this.e.set(s.spin * t, s.yaw, s.spin * 0.7 * t));
          this.m.compose(this.v.set(s.from[0] + s.push[0] * t + sway, s.from[1] - fall, s.from[2] + s.push[2] * t), this.q, UP);
          if (t > 7) this.m.makeScale(0, 0, 0);
        } else {
          const speed = Math.hypot(s.vx, s.vz), pull = Math.hypot(gx, gz);
          if (started && (speed > 0.05 || pull > 9.8 * s.grip)) {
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
                s.from = toWorld(pose, [this.block.at[0] + s.x, this.block.at[1] + h, this.block.at[2] + s.z]);
                s.push = turn(pose.r, [s.vx, 0, s.vz]);
              } else {
                s[axis] = Math.sign(at) * (limit - 0.05);
                s.vx = s.vz = 0;
              }
            }
          }
          this.m.makeRotationY(s.yaw).setPosition(at[0] + s.x, at[1] + h, at[2] + s.z).premultiply(piece);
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
  constructor(def: NonNullable<Piece['swings']>[number], mesh: T.Mesh, group: T.Group) {
    this.def = def;
    this.mesh = mesh;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  update(dt: number, pose: Pose, visible: boolean) {
    this.mesh.visible = visible;
    if (!visible || !dt) return;
    const { at, yaw = 0, model } = this.def, top = toWorld(pose, at), { r } = pose;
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
    const long = 0.9;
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

/** Inside the cloud: brown, and nothing else, for two seconds. Then it thins from above. */
export class DustWave {
  private veil: HTMLDivElement | null = null;
  private age = -1;
  begin(ctx: ClientContext) {
    this.end();
    const veil = (this.veil = document.createElement('div'));
    veil.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;overflow:hidden';
    // Two sheets of soft noise drift over each other. One flat colour would look like a fault.
    const low = ctx.environment.hour < 8 || ctx.environment.hour > 16, tint = low ? [124, 92, 58] : [138, 122, 100];
    for (let k = 0; k < 2; k++) {
      const n = 96, canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, image = pen.createImageData(n, n);
      canvas.width = canvas.height = n;
      const wave = (x: number, y: number, f: number, p: number) => Math.sin(((x * f) / n) * 6.283 + p + 1.7 * Math.sin(((y * f) / n) * 6.283 + p * 2)) * 0.5 + 0.5;
      for (let i = 0; i < n * n; i++) {
        const x = i % n, y = Math.floor(i / n), v = wave(x, y, 1, k * 3) * 0.45 + wave(y, x, 2, 1 + k) * 0.3 + wave(x + y, y, 3, 4 + k * 2) * 0.25, shade = 0.62 + v * 0.5;
        image.data.set([tint[0] * shade, tint[1] * shade, tint[2] * shade, k ? 60 + v * 195 : 255], i * 4);
      }
      pen.putImageData(image, 0, 0);
      const sheet = document.createElement('div');
      sheet.style.cssText = `position:absolute;inset:-60%;background:url(${canvas.toDataURL()});background-size:${k ? 90 : 130}vmax;filter:blur(6px)`;
      veil.append(sheet);
    }
    ctx.ui.prepend(veil);
    this.age = 0;
  }
  update(dt: number) {
    if (!this.veil) return;
    this.age += dt;
    const t = this.age, thick = t < 0.45 ? t / 0.45 : t < 2.5 ? 1 : Math.max(0, 1 - (t - 2.5) / 4.5);
    this.veil.style.opacity = String(0.97 * thick * (t < 2.5 ? 1 : thick));
    [...this.veil.children].forEach((sheet, k) => { (sheet as HTMLElement).style.transform = `translate(${(k ? -1 : 1) * t * 26}px,${-t * (18 + 14 * k)}px) scale(${1 + t * 0.05})`; });
    if (t > 7) this.end();
  }
  end() {
    this.veil?.remove();
    this.veil = null;
  }
}
