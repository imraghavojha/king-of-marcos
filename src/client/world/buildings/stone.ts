import * as T from 'three/webgpu';
import type { Panel } from '../../../shared/city.ts';
import { TICK_RATE } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';
import { render } from '../../render/api.ts';
import type { Clear } from './debris.ts';
import type { Fracture } from './fracture.ts';
import type { Strike } from './strike.ts';
import { seeded } from './wounds.ts';

interface Flight {
  start: number;
  radius: number;
  delay: number;
  power: number;
  jitterX: number;
  jitterZ: number;
  rise: number;
  stop: number;
  dx: number;
  dz: number;
  lift: number;
  spin: number;
  axis: T.Vector3;
  tumble: number;
  ground: number;
  /** Seconds on its way before the floor can stop it: a stone that is driven off its footing begins below the floor. */
  rises: number;
  done: boolean;
}

/** One draw for the whole wall, using the building's normal material and texture coordinates.
 * Keep the rest vertices for checkpoints and rotate each disjoint vertex range as a rigid body. */
export class StoneWall {
  readonly mesh: T.Mesh;
  private readonly cut: Fracture;
  private readonly source: Panel;
  private readonly position: Float32Array;
  private readonly normal: Int8Array;
  private readonly rotation = new T.Matrix4();
  private readonly flights: Flight[];
  private hit?: Strike;
  private reveal?: () => void;
  private readonly dustStride: number;
  private base = 0;
  private planned = 0;
  /** Edges over which somebody is pulled up by the hand, see `Debris.keep`: no stone comes to rest there. */
  private keep: readonly Clear[] = [];
  /** Walls of others inside this one, still solid when it is gone. What they hold stays where it is. */
  private ruins: Panel[] = [];
  private left = Infinity;
  private right = -Infinity;
  private feet = 0;
  private acrossX = 0;
  private acrossZ = 0;
  private readonly supported = [false, false];

  constructor(id: number, cut: Fracture, p: Panel, material: T.Material) {
    this.cut = cut;
    this.source = p;
    this.dustStride = Math.max(1, Math.ceil(cut.stones.length / 18));
    const random = seeded(cut.panel * 2347), tilt = seeded(cut.panel * 4051);
    this.flights = cut.stones.map(({half}) => {
      const radius = Math.hypot(...half);
      return {
        radius, delay: random() * 0.018, power: (0.7 + random() * 0.55) / (0.72 + 0.44 * radius),
        jitterX: 0.5 - random(), jitterZ: 0.5 - random(), rise: random() * 0.55 - 0.15,
        start: 0, stop: 0, dx: 0, dz: 0, lift: 0, ground: 0, rises: 0, done: false,
        axis: new T.Vector3(), tumble: tilt() * 2 - 1,
        spin: ((random() < 0.23 ? -1 : 1) * (0.8 + 1.8 * random())) / Math.max(0.65, radius) * (p.build === 'limestone' ? 2.1 : 1),
      };
    });
    if (p.build === 'limestone') for (const f of this.flights) {
      // Independent corners catch on the deck. Do not turn every stone
      // about the same normal, even on the same side of the opening.
      f.axis.set(f.jitterX * 2.4, f.tumble, f.jitterZ * 2.4).normalize();
    }
    const g = new T.BufferGeometry(),
      slots = new Uint16Array((cut.position.length / 3) * 2);
    for (let i = 0; i < slots.length; i += 2) {
      slots[i] = id;
      slots[i + 1] = 3;
    }
    this.position = cut.position.slice();
    this.normal = cut.normal.slice();
    // Versioned writes once per motion step. DynamicDrawUsage would upload
    // even unchanged buffers on every lamp, shadow and colour pass.
    g.setAttribute('position', new T.BufferAttribute(this.position, 3));
    g.setAttribute('normal', new T.BufferAttribute(this.normal, 4, true));
    g.setAttribute('uv', new T.BufferAttribute(cut.uv, 2, true));
    g.setAttribute('tint', new T.BufferAttribute(cut.tint, 4, true));
    g.setAttribute('info', new T.BufferAttribute(cut.info, 4, true));
    g.setAttribute('slot', new T.BufferAttribute(slots, 2, true));
    g.setIndex(new T.BufferAttribute(cut.index, 1));
    g.computeBoundingSphere();
    g.boundingSphere!.radius += 12;
    g.userData.warmGeometry = true;
    this.mesh = new T.Mesh(g, material);
    this.mesh.name = 'Masonry ' + id + '/' + cut.panel;
    this.mesh.visible = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    render.prepare(this.mesh);
  }

  reset() {
    this.mesh.visible = false;
    this.reveal = this.hit = undefined;
    this.position.set(this.cut.position);
    this.normal.set(this.cut.normal);
    for (const name of ['position', 'normal']) {
      const a = this.mesh.geometry.getAttribute(name) as T.BufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, a.array.length);
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }

  start(hit: Strike, reveal: () => void, ctx: ClientContext, keep: readonly Clear[] = []) {
    this.hit = hit;
    this.keep = keep;
    this.reveal = reveal;
    const [x, y, z] = this.source.center;
    this.base = ctx.world.floorBelow?.(x, z, y + 0.1, true) ?? ctx.world.groundHeight(x, z);
    this.planned = 0;
    const [vx, , vz] = hit.direction, speed = Math.hypot(vx, vz);
    this.acrossX = speed ? -vz / speed : 0;
    this.acrossZ = speed ? vx / speed : 0;
    this.left = Infinity;
    this.right = -Infinity;
    // Use one corridor for the whole crew. Kicking stones away from only the
    // camera player can send them directly through the other seat.
    const reserve = (pos: Vec3) => {
      const dx = pos[0] - hit.at[0], dz = pos[2] - hit.at[2];
      if (Math.abs(dx * vx + dz * vz) > 8 || Math.abs(pos[1] - hit.at[1]) > 4) return;
      const side = dx * this.acrossX + dz * this.acrossZ;
      if (Math.abs(side) > 4.5) return;
      this.left = Math.min(this.left, side);
      this.right = Math.max(this.right, side);
      this.feet = pos[1];
    };
    if (speed > 0.5) {
      if (ctx.local) reserve(ctx.local.position);
      for (const player of ctx.snapshot?.players ?? []) {
        if (player.id !== ctx.local?.state.id) reserve(player.position);
      }
    }
    const { center, half, yaw } = this.source,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const world = ctx.level!.world;
    this.ruins = [];
    for (const j of world.around(center[0], center[2], half[0] + 0.5)) {
      const { panel: p, owner } = world.boxes[j], x = p.center[0] - center[0], z = p.center[2] - center[2];
      if (owner === j && p !== this.source && p.kind === 'wall' && world.hp[j] > 0 && Math.abs(p.center[1] - center[1]) < half[1] && Math.abs(x * s + z * c) < half[2] && Math.abs(x * c - z * s) < half[0]) this.ruins.push(p);
    }
    // Keep the ragged ends only where they butt against sound masonry. Never leave
    // the cut suspended over an opening, or across the path of the blow.
    for (let end = 0; end < 2; end++) {
      const side = 2 * end - 1;
      this.supported[end] = false;
      const X = center[0] + side * half[0] * c,
        Z = center[2] - side * half[0] * s;
      for (const j of world.around(X, Z, 0.6)) {
        const { panel: p, owner } = world.boxes[j];
        if (owner !== j || p === this.source || p.kind !== 'wall' || world.hp[j] <= 0 || Math.abs(center[1] - p.center[1]) > p.half[1]) continue;
        const x = X - p.center[0],
          z = Z - p.center[2],
          a = Math.cos(p.yaw),
          b = Math.sin(p.yaw);
        if (Math.abs(x * a - z * b) < p.half[0] + 0.18 && Math.abs(x * b + z * a) < p.half[2] + 0.18) {
          this.supported[end] = true;
          break;
        }
      }
    }
  }

  /** Use the approach to plan a third of each wall per draw. If the drawing
   * clock skips ahead, finish before revealing any part of the cut. */
  private plan(hit: Strike, end: number, ctx: ClientContext) {
    const { center, half, yaw } = this.source, c = Math.cos(yaw), s = Math.sin(yaw);
    const [vx, , vz] = hit.direction;
    const { acrossX, acrossZ, left, right, feet } = this;
    const arch = this.source.build === 'limestone';
    // Choose the leading jamb from the tangent of the incoming load.
    const lead = vx * c - vz * s < 0 ? -1 : 1;
    for (let i = this.planned; i < end; i++) {
      const f = this.flights[i],
        stone = this.cut.stones[i],
        [x, y, z] = stone.center;
      const u = (x - center[0]) * c - (z - center[2]) * s,
        dx = x - hit.at[0],
        dz = z - hit.at[2];
      const dy = y - hit.at[1], distance = Math.sqrt(dx * dx + dy * dy + dz * dz), radius = f.radius;
      const rim = half[0] - Math.abs(u),
        anchored = this.supported[u < 0 ? 0 : 1] && rim < stone.half[0] + 0.04 && rim < 0.76 && distance > 3.4;
      // A buried footing should not rise through the deck as the wall breaks.
      const footing = arch && left <= right && y < feet - 0.5 &&
        y <= (ctx.world.floorBelow?.(x, z, feet, true) ?? this.base);
      // A loose end would hang over the lip, where only a ruin is solid.
      f.done = this.held(x, z) || (anchored && !this.at(x, z)) || footing;
      if (f.done) continue;
      f.start = Math.max(0, distance - radius * 0.9) / 18 + f.delay;
      const force = f.power * (0.75 + 5.2 / (1 + distance * 0.6));
      f.dx = force * (vx * 0.72 + dx / (distance + 0.6) + f.jitterX);
      f.dz = force * (vz * 0.72 + dz / (distance + 0.6) + f.jitterZ);
      f.lift = force * f.rise;
      if (arch) {
        // The crown loses support first. The leading corner drives its jamb
        // into the room and the trailing edge peels off under its own weight.
        const side = (dx * acrossX + dz * acrossZ) * lead;
        const high = Math.max(0, Math.min(1, (y - center[1] + half[1]) / (2 * half[1])));
        const driven = side > 0;
        f.start *= (driven ? 0.81 : 1.04) * (1 - 0.73 * high);
        const shear = (driven ? 2.6 : -0.95) * (0.65 + high + f.tumble * 0.36);
        f.dx += shear * vx;
        f.dz += shear * vz;
        f.lift = Math.min(0.85, f.lift) - high * (driven ? 1.9 : 3.1);
      }
      // Split around the rider as the moving deck wedges into the facing. Bias
      // the initial impulse only. No popping, fading or steering in mid-flight.
      // The crown falls through the same opening. It has longer to spread
      // before it reaches the deck, so it needs less lateral speed.
      const high = y >= feet + radius + 3.8;
      if (left <= right && y > feet - radius - 0.5 && (arch || !high)) {
        const side = dx * acrossX + dz * acrossZ;
        const sign = side < (left + right) / 2 ? -1 : 1;
        const clearance = 1.15 + radius + (sign > 0 ? right - side : side - left);
        if (clearance > -0.8) {
          const drift = (f.dx * acrossX + f.dz * acrossZ) * sign;
          const scatter = arch ? 1.15 + f.tumble * 1.1 + (sign === lead ? 1.2 : 0) : 0;
          const kick = sign * Math.max(0, Math.min(13, clearance * (high ? 3 : 6.5) + scatter) - drift);
          f.dx += kick * acrossX;
          f.dz += kick * acrossZ;
        }
      }
      f.rises = 0;
      if (this.keep.length) this.drive(f, stone.half[1], x, y, z);
      if (!arch) f.axis.set(f.dz, f.jitterZ, -f.dx).normalize();
      f.stop = Infinity;
      f.ground = -Infinity;
    }
    this.planned = end;
  }

  private held(x: number, z: number) {
    return this.ruins.some((p) => Math.abs((x - p.center[0]) * Math.cos(p.yaw) - (z - p.center[2]) * Math.sin(p.yaw)) < p.half[0]);
  }
  /** The edge that has to stay free and has this place in it. */
  private at(x: number, z: number, more = 0) {
    return this.keep.find(({ edge: e, out, in: back }) => {
      const X = x - e.a[0], Z = z - e.a[2], u = X * e.tx + Z * e.tz, off = X * e.ox + Z * e.oz;
      return u > -out - more && u < e.length + out + more && off < out + more && off > -back - more && Math.abs(this.source.center[1] - e.a[1]) < 1.2;
    });
  }
  /** What drives the wall in goes on for a step behind it, and takes along whatever would come down where two people need the floor: in front of itself, never back out. */
  private drive(f: Flight, tall: number, x: number, y: number, z: number) {
    const clear = this.at(x, z);
    if (!clear) return;
    const { edge: e, in: back } = clear, floor = e.a[1];
    // Off its footing with a hop, so that there is time for the way: at seven or eight metres a second, no faster than its ram.
    f.lift = Math.max(f.lift, Math.sqrt(19.62 * (0.12 + Math.max(0, floor - y + tall))) + 0.4 * Math.abs(f.tumble));
    f.rises = f.lift / 9.81;
    const top = y + (f.lift * f.lift) / 19.62, time = f.rises + Math.sqrt(Math.max(0, top - floor - f.radius * 0.7) / 4.905), way = time / (1 + 0.45 * time);
    const off = (x - e.a[0]) * e.ox + (z - e.a[2]) * e.oz, now = f.dx * e.ox + f.dz * e.oz, most = -(back + f.radius + 0.1 + 1.4 * Math.abs(f.jitterZ) + off) / way, more = Math.max(most - 1.2 / way, Math.min(most, now)) - now;
    f.dx += more * e.ox; f.dz += more * e.oz;
    // And ahead, not along the wall, unless it is sent round a player there.
    if (this.left <= this.right) return;
    const along = f.dx * e.tx + f.dz * e.tz, less = Math.max(-1 / way, Math.min(1 / way, along)) - along;
    f.dx += less * e.tx; f.dz += less * e.tz;
  }

  /** First support is computed at the landing point. Use the actual lowest vertex,
   * not the centre of the slab or its bounding box (especially the arch). */
  update(clock: number, ctx: ClientContext, puff: (at: Vec3, drift?: Pick<Flight, 'dx' | 'dz'>) => void) {
    const hit = this.hit;
    if (!hit) return false;
    const age = (clock - hit.tick) / TICK_RATE;
    const count = this.flights.length;
    if (this.planned < count) this.plan(hit, age >= 0 ? count : Math.min(count, this.planned + Math.ceil(count / 3)), ctx);
    if (age < 0) return true;
    if (this.reveal) {
      this.mesh.visible = true;
      this.reveal();
      this.reveal = undefined;
    }
    const { position, cut } = this;
    let moving = false,
      firstChanged = Infinity, lastChanged = 0;
    for (let i = 0; i < this.flights.length; i++) {
      const f = this.flights[i];
      if (f.done) continue;
      moving = true;
      const t = age - f.start;
      if (t <= 0) continue;
      const { first, end, center } = cut.stones[i],
        [x, y, z] = center;
      if (f.ground === -Infinity) {
        if (i % this.dustStride === 0) puff(center, this.source.build === 'limestone' && this.left <= this.right ? f : undefined);
        const floor = this.base;
        const fall = Math.sqrt(Math.max(0, y - floor) / 5),
          travel = fall / (1 + 0.45 * fall);
        f.ground = ctx.world.floorBelow?.(x + travel * f.dx, z + travel * f.dz, y + 0.1, true) ?? floor;
        // Let the impulse supply enough downward speed to clear the opening.
        // After release there is only gravity and drag, even for the top course.
        if (this.source.build === 'limestone') {
          const limit = Math.max(0.6, 1.29 - f.start);
          f.lift = Math.min(f.lift, 4.905 * limit - (y - f.ground) / limit);
        }
      }
      const time = Math.min(t, f.stop),
        // Once a stone strikes the floor, let it rock in place. Sliding for
        // the last 140 ms can carry it clear of the ledge that caught it.
        travel = Math.min(time, f.stop - 0.14),
        advance = travel / (1 + 0.45 * travel);
      const X = x + advance * f.dx,
        Z = z + advance * f.dz,
        Y = y + time * (f.lift - 4.905 * time);
      const r = this.rotation.makeRotationAxis(f.axis, f.spin * time).elements;
      const bottom = transform(cut, position, this.normal, first, end, x, y, z, X, Y, Z, r);
      if (f.stop === Infinity && t >= f.rises && bottom <= f.ground) {
        // The predicted landing can be on the high side of a step.
        // Keep falling if there is still air beneath the actual footprint.
        f.ground = ctx.world.floorBelow?.(X, Z, y + 0.1, true) ?? f.ground;
        if (bottom <= f.ground) f.stop = t + 0.14;
      }
      if (f.stop !== Infinity) {
        const lift = (f.ground - bottom) * Math.min(1, t / 0.14);
        for (let j = first; j < end; j++) position[j * 3 + 1] += lift;
        if (time >= f.stop) f.done = true;
      }
      firstChanged = Math.min(firstChanged, first);
      lastChanged = end;
    }
    if (lastChanged) {
      const attrs = this.mesh.geometry.attributes;
      for (const a of [attrs.position, attrs.normal]) {
        // A frame can be culled. Keep its pending range until the GPU consumes it.
        const attr = a as T.BufferAttribute;
        const old = attr.updateRanges[0], size = attr.itemSize;
        const start = Math.min(firstChanged * size, old?.start ?? Infinity);
        const end = Math.max(lastChanged * size, old ? old.start + old.count : 0);
        attr.clearUpdateRanges();
        attr.addUpdateRange(start, end - start);
        attr.needsUpdate = true;
      }
    }
    return moving;
  }
}

// A small, allocation-free loop for the moving part of one wall.
function transform(
  cut: Fracture,
  position: Float32Array,
  normal: Int8Array,
  first: number,
  end: number,
  x: number,
  y: number,
  z: number,
  X: number,
  Y: number,
  Z: number,
  r: readonly number[],
) {
  let bottom = Infinity;
  for (let j = first; j < end; j++) {
    const v = j * 3,
      n = j * 4;
    const a = cut.position[v] - x,
      b = cut.position[v + 1] - y,
      d = cut.position[v + 2] - z;
    const A = cut.normal[n],
      B = cut.normal[n + 1],
      D = cut.normal[n + 2];
    position[v] = X + r[0] * a + r[4] * b + r[8] * d;
    position[v + 1] = Y + r[1] * a + r[5] * b + r[9] * d;
    position[v + 2] = Z + r[2] * a + r[6] * b + r[10] * d;
    bottom = Math.min(bottom, position[v + 1]);
    normal[n] = r[0] * A + r[4] * B + r[8] * D;
    normal[n + 1] = r[1] * A + r[5] * B + r[9] * D;
    normal[n + 2] = r[2] * A + r[6] * B + r[10] * D;
  }
  return bottom;
}
