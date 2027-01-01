import {
  parkingBounds,
  carOf,
  parkedForMission,
  type ParkedChange,
  type ParkedFile,
  type ParkingArea,
} from '../shared/parked.ts';
import type { Vec3 } from '../shared/types.ts';
import type { World } from './world.ts';

export interface Hull {
  width: number;
  bottom: number;
  top: number;
  front: number;
  back: number;
}
export interface ParkedBody {
  home: ParkedChange;
  state: ParkedChange;
  c: number;
  s: number;
  hulls: Hull[];
  stamp: number;
  cell: number;
}
function hulls(name: string, flags: number): Hull[] {
  const [width, h, front, back] = parkingBounds[name] ?? parkingBounds.midsize00;
  const w = width - 0.12,
    belt = name === 'van' ? h : 0.66 * h,
    len = back - front;
  // The stable footprint of an overturned wreck includes its exposed underside.
  if (flags & 4) return [{ width: h * 0.5, bottom: 0, top: 2 * w, front, back }];
  const parts = [{ width: w, bottom: flags & 2 ? 0 : 0.18, top: belt, front, back }];
  if (belt < h)
    parts.push({
      width: w * 0.8,
      bottom: belt,
      top: h,
      front: front + 0.28 * len,
      back: name.startsWith('truck') ? front + 0.62 * len : back - 0.14 * len,
    });
  if (flags & 2)
    for (const box of parts) {
      const hi = h - box.bottom;
      box.bottom = h - box.top;
      box.top = hi;
    }
  return parts;
}
/** What a parked car stands on: the ground, or the paving of a house that lies on it. Also for the picture (client/vehicles), or the two stand apart.
 * `near`: for one that a mission left somewhere, which may be a bridge. */
export function parkedOn(w: World, x: number, z: number, near?: number) {
  if (near !== undefined) {
    const y = w.groundHeight(x, z, near + 0.65, true);
    return Math.abs(y - near) < 1.5 ? y : near;
  }
  const ground = w.ground?.heightAt(x, z) ?? 0;
  return Math.max(ground, w.groundHeight(x, z, ground + 0.5, true));
}
const key = (x: number, z: number) => Math.floor(x / 7) + 65536 * Math.floor(z / 7);
const empty: ParkedBody[] = [];
/** Cars are separate from building panels. The broad phase includes a one-cell
 * skirt so capsules and rays can look up one list at a time across seams. */
export class Parking {
  readonly bodies = new Map<number, ParkedBody>();
  private cells = new Map<number, ParkedBody[]>();
  /** Cars that are not where or how they were at first. */
  readonly changed = new Set<ParkedBody>();
  private stamp = 0;
  distance = Infinity;
  normal: Vec3 = [0, 1, 0];
  constructor(file: ParkedFile | null, mission: ParkingArea, w: World) {
    for (const id of parkedForMission(file, mission)) {
      const { model, x, z, yaw, mood: flags, y: near } = carOf(file, mission, id),
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      const height = (u: number, v: number) => parkedOn(w, x + c * u + s * v, z - s * u + c * v, near);
      const y = (height(0, -1.35) + height(0, 1.35) + height(-0.75, 0) + height(0.75, 0)) / 4;
      const home = { id, x, y, z, yaw, health: flags & 8 ? 0 : flags & 16 ? 55 : 100, burn: 0 };
      const car = { home, state: home, c, s, hulls: hulls(model, flags), stamp: 0, cell: NaN };
      this.bodies.set(id, car);
      this.index(car);
    }
  }
  near(x: number, z: number) {
    return this.cells.get(key(x, z)) ?? empty;
  }
  index(car: ParkedBody) {
    const { x, z, yaw } = car.state,
      next = key(x, z);
    car.c = Math.cos(yaw);
    car.s = Math.sin(yaw);
    if (next === car.cell) return;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const offset = i + j * 65536,
          prev = this.cells.get(car.cell + offset);
        if (prev) prev.splice(prev.indexOf(car), 1);
        let arr = this.cells.get(next + offset);
        if (!arr) this.cells.set(next + offset, (arr = []));
        arr.push(car);
        // Keep overlap resolution independent of the order of network corrections.
        if (arr.length > 1 && arr[arr.length - 2].home.id > car.home.id) arr.sort((a, b) => a.home.id - b.home.id);
      }
    car.cell = next;
  }
  edit(car: ParkedBody, changes: ParkedChange[]) {
    if (car.state === car.home) {
      car.state = { ...car.home };
      this.changed.add(car);
      changes.push(car.state);
    }
    return car.state;
  }
  sync(changes: readonly ParkedChange[], host = false) {
    const stamp = ++this.stamp;
    for (const state of changes) {
      const car = this.bodies.get(state.id);
      if (!car) continue;
      car.stamp = stamp;
      if (host) car.state = state;
      else if (car.state === car.home) car.state = { ...state };
      else Object.assign(car.state, state);
      this.changed.add(car);
      this.index(car);
    }
    for (const car of this.changed)
      if (car.stamp !== stamp) {
        this.changed.delete(car);
        car.state = car.home;
        this.index(car);
      }
  }
  top(x: number, z: number, limit: number, r = 0) {
    let top = -Infinity;
    for (const car of this.near(x, z)) {
      const b = car.state,
        dx = x - b.x,
        dz = z - b.z;
      if (dx * dx + dz * dz > 25) continue;
      const side = Math.abs(dx * car.c - dz * car.s),
        v = dx * car.s + dz * car.c;
      for (const h of car.hulls)
        if (side <= h.width + r && v >= h.front - r && v <= h.back + r && b.y + h.top <= limit)
          top = Math.max(top, b.y + h.top);
    }
    return top;
  }
  overlap(x: number, y: number, z: number, r: number, height: number, ignore = -1) {
    for (const car of this.near(x, z)) {
      const b = car.state,
        dx = x - b.x,
        dz = z - b.z;
      if (b.id === ignore || dx * dx + dz * dz > (4 + r) ** 2) continue;
      const u = Math.abs(dx * car.c - dz * car.s),
        v = dx * car.s + dz * car.c;
      for (const h of car.hulls) {
        if (y >= b.y + h.top - 0.01 || y + height <= b.y + h.bottom) continue;
        const a = Math.max(0, u - h.width),
          e = Math.max(0, h.front - v, v - h.back);
        if (a * a + e * e <= r * r) return car;
      }
    }
  }
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number, ignore = -1, source = -1) {
    let hit: ParkedBody | undefined,
      last = NaN;
    this.distance = limit;
    for (let t = 0; t <= this.distance + 5; t += 5) {
      const k = key(x + dx * t, z + dz * t);
      if (last === k) continue;
      last = k;
      const list = this.cells.get(k);
      if (!list) continue;
      for (const car of list) {
        const b = car.state;
        if (car === hit || b.id === ignore || b.id === source) continue;
        const X = x - b.x,
          Y = y - b.y,
          Z = z - b.z,
          c = car.c,
          s = car.s;
        if (
          Math.abs(X * dz - Z * dx) > 3.6 ||
          Math.min(Y, Y + this.distance * dy) > 2.2 ||
          Math.max(Y, Y + this.distance * dy) < 0
        )
          continue;
        const u = X * c - Z * s,
          v = X * s + Z * c,
          du = dx * c - dz * s,
          dv = dx * s + dz * c;
        for (const h of car.hulls) {
          let near = 0,
            far = this.distance,
            axis = 0,
            sign = 1;
          for (let i = 0; i < 3; i++) {
            const a = i === 0 ? u : i === 1 ? Y : v,
              d = i === 0 ? du : i === 1 ? dy : dv;
            const lo = i === 0 ? -h.width : i === 1 ? h.bottom : h.front,
              hi = i === 0 ? h.width : i === 1 ? h.top : h.back;
            if (Math.abs(d) < 1e-9) {
              if (a < lo || a > hi) {
                far = -1;
                break;
              }
            } else {
              const q = ((d > 0 ? lo : hi) - a) / d;
              if (q > near) {
                near = q;
                axis = i;
                sign = d < 0 ? 1 : -1;
              }
              far = Math.min(far, ((d > 0 ? hi : lo) - a) / d);
              if (near > far) break;
            }
          }
          if (near > far || near >= this.distance) continue;
          this.distance = near;
          hit = car;
          this.normal[0] = sign * (axis === 0 ? c : axis === 2 ? s : 0);
          this.normal[1] = axis === 1 ? sign : 0;
          this.normal[2] = sign * (axis === 0 ? -s : axis === 2 ? c : 0);
        }
      }
    }
    return hit;
  }
}
