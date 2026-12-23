import type {Car} from './state.ts';
import {onDeck} from './water.ts';
import {Columns} from './floors.ts';
import type { CompiledBuilding, Panel } from '../shared/city.ts';
import { panelCovers } from '../shared/city-load.ts';
import { isFlat } from '../shared/city.ts';
import type { HeightField } from '../shared/height.ts';
import type { MovementWorld } from '../shared/movement.ts';
import type { SimEvent, Vec3 } from '../shared/types.ts';
import type { Mission } from './mission.ts';

export interface Effects {
  events: SimEvent[];
  random(): number;
  crush(p: Panel): void;
}
interface Box {
  b: number;
  id: number;
  panel: Panel;
  base: number;
  c: number;
  s: number;
  cp: number;
  sp: number;
  above: number[];
}
const cell = (x: number, z: number) => Math.floor(x / 8) + 65536 * Math.floor(z / 8);
const empty: number[] = [];

/** Static broad phase. Death only changes the HP mask, so restores need no spatial rebuild. */
export class World implements MovementWorld {
  boxes: Box[] = [];
  columns?:Columns;
  hp: Float32Array;
  revision = 0;
  ground?: HeightField;
  ladders: Mission['ladders'];
  ladderState:number[]=[];
  private buckets = new Map<number, number[]>();
  readonly offsets = new Map<number, number>();
  private queue: number[] = [];
  private navCache?: Float64Array;
  private navRevision = -1;
  /** Shared by all four fields. Reuse samples across moves, including at cell edges. */
  navBlocked(x: number, y: number, z: number, edge: boolean) {
    const cache = (this.navCache ??= new Float64Array(65536));
    if (this.navRevision !== this.revision) {
      cache.fill(0);
      this.navRevision = this.revision;
    }
    const ix = x * 2,
      iz = z * 2,
      i = (ix & 255) | ((iz & 255) << 8);
    const key = ix + iz * 65536 + (y + 65536) * 4294967296;
    if (cache[i] === key) return false;
    if (cache[i] === -key) return true;
    const ground = this.groundHeight(x, z, y + 0.5);
    const closed = this.blocked(x, ground, z, edge ? 0.26 : 0.33, 1.74);
    cache[i] = closed ? -key : key;
    return closed;
  }
  private candidates: number[] = [];
  private seen = new Uint32Array(0);
  private stamp = 0;
  distance = 0;
  normal: Vec3 = [0, 0, 0];
  constructor(buildings: readonly CompiledBuilding[] = [], ground?: HeightField, ladders?: Mission['ladders']) {
    this.ground = ground;
    this.ladders = ladders;
    for (const b of buildings) {
      const base = this.boxes.length;
      this.offsets.set(b.id, base);
      b.panels.forEach((p, id) => {
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw),
          cp = Math.cos(p.pitch),
          sp = Math.sin(p.pitch);
        const i = this.boxes.push({ b: b.id, id, panel: p, base, c, s, cp, sp, above: [] }) - 1;
        const [x, , z] = p.center,
          [w, h, d] = p.half;
        const depth = Math.abs(cp) * d + Math.abs(sp) * h;
        const dx = Math.abs(c) * w + Math.abs(s) * depth + 2,
          dz = Math.abs(s) * w + Math.abs(c) * depth + 2;
        for (let u = Math.floor((x - dx) / 8); u <= Math.floor((x + dx) / 8); u++)
          for (let v = Math.floor((z - dz) / 8); v <= Math.floor((z + dz) / 8); v++) {
            const key = u + v * 65536;
            let list = this.buckets.get(key);
            if (!list) this.buckets.set(key, (list = []));
            list.push(i);
          }
      });
      b.panels.forEach((p, id) => {
        for (const j of p.supports) this.boxes[base + j]?.above.push(base + id);
      });
    }
    if(this.boxes.some(b=>b.panel.kind==='stair'||b.panel.kind==='floor'))this.columns=new Columns();
    this.hp = Float32Array.from(this.boxes, (b) => b.panel.health);
  }
  boats?:Car[];
  deckAt(x:number,y:number,z:number){
    if(this.boats)for(const v of this.boats){
      if(v.kind==='glassBoat'&&v.health&&y>=v.position[1]-.12&&y<=v.position[1]+.54&&onDeck(v,x,z))return v.id;
    }
    return -1;
  }
  deckHeight(id:number){return (this.boats?.[id]?.position[1]??-Infinity)+.45}
  wavePush(x:number,y:number,z:number){return this.ground?.wavePush(x,y,z)??0}
  waterHeight(x: number, z: number) {
    return this.ground?.waterLevel(x, z) ?? -Infinity;
  }
  ladder(x: number, y: number, z: number) {
    if (this.ladders)
      for (let i=0;i<this.ladders.length;i++){
        if(this.ladderState[i])continue;const l=this.ladders[i];
        const f = l.foot;
        if (y >= f[1] - 0.2 && y < f[1] + l.height && (x - f[0]) ** 2 + (z - f[2]) ** 2 < 0.36) return true;
      }
    return false;
  }
  nearby(x: number, z: number) {
    return this.buckets.get(cell(x, z)) ?? empty;
  }
  /** Borrowed list of candidate panels, deduplicated even across bucket seams. */
  around(x: number, z: number, r: number) {
    if (this.seen.length !== this.boxes.length) this.seen = new Uint32Array(this.boxes.length);
    if (++this.stamp > 0xffffffff) {
      this.stamp = 1;
      this.seen.fill(0);
    }
    const result = this.candidates;
    result.length = 0;
    for (let u = Math.floor((x - r) / 8); u <= Math.floor((x + r) / 8); u++)
      for (let v = Math.floor((z - r) / 8); v <= Math.floor((z + r) / 8); v++) {
        const list = this.buckets.get(u + 65536 * v);
        if (list)
          for (const i of list)
            if (this.seen[i] !== this.stamp) {
              this.seen[i] = this.stamp;
              result.push(i);
            }
      }
    return result;
  }
  /** First terrain crossing. Panels use a separate, exact slab test. */
  terrainRay(o: Vec3, d: Vec3, end: number) {
    const g = this.ground;
    if (!g) return d[1] < 0 && o[1] >= 0 ? -o[1] / d[1] : Infinity;
    for (let t = 0; t <= end + 1; t++) {
      const far = Math.min(t, end);
      if (o[1] + d[1] * far <= g.terrainHeight(o[0] + d[0] * far, o[2] + d[2] * far)) {
        if(this.columns&&this.groundHeight(o[0]+d[0]*far,o[2]+d[2]*far,o[1]+d[1]*far)<o[1]+d[1]*far-.03)continue;
        let lo = Math.max(0, far - 1),
          hi = far;
        for (let j = 0; j < 6; j++) {
          const mid = (lo + hi) * 0.5;
          if (o[1] + d[1] * mid < g.terrainHeight(o[0] + d[0] * mid, o[2] + d[2] * mid)) hi = mid;
          else lo = mid;
        }
        return hi;
      }
    }
    return Infinity;
  }
  groundHeight(x: number, z: number, maxY = Infinity) {
    const terrain=this.ground?.heightAt(x,z,maxY-.4)??0;
    let best=-Infinity,interior=-Infinity;
    const list = this.nearby(x, z);
    for (let j = 0; j < list.length; j++) {
      const i = list[j];
      if (this.hp[i] <= 0) continue;
      const { panel: p, c, s, cp, sp } = this.boxes[i];
      const dx = x - p.center[0],
        dz = z - p.center[2],
        v = dx * s + dz * c;
      if (Math.abs(dx * c - dz * s) > p.half[0] + 0.01 || cp < 0.1) continue;
      const dy = (p.half[1] - v * sp) / cp;
      if (Math.abs(v * cp - dy * sp) > p.half[2] + 0.02) continue;
      if (isFlat(p.kind) && !panelCovers(p, dx * c - dz * s, v * cp - dy * sp)) continue;
      const top = p.center[1] + dy;
      if (top <= maxY && top > best) best = top;
      if(top<=maxY && (p.kind==='floor'||p.kind==='stair'))interior=Math.max(interior,top);
    }
    return interior>-Infinity ? best : Math.max(terrain,best);
  }
  blocked(x: number, y: number, z: number, r: number, h: number) {
    const list = this.nearby(x, z);
    for (let j = 0; j < list.length; j++) {
      const i = list[j];
      if (this.hp[i] <= 0) continue;
      const { panel: p, c, s, cp, sp } = this.boxes[i];
      const dx = x - p.center[0],
        dz = z - p.center[2],
        v = dx * s + dz * c;
      // Walkable surfaces support the feet at the centre. Inflating an
      // adjacent return flight to the capsule radius pins actors at landings.
      if (isFlat(p.kind)&&cp>.1){
        const top=(p.half[1]-v*sp)/cp;
        if(!panelCovers(p,dx*c-dz*s,v*cp-top*sp))continue;
        if(p.center[1]+top>y+.39&&p.center[1]+top-2*p.half[1]/cp<y+h-.025)return true;
        continue;
      }
      if (Math.abs(dx * c - dz * s) >= p.half[0] + r) continue;
      const dy = y + h * 0.5 - p.center[1];
      if (
        Math.abs(dy * cp + v * sp) >= p.half[1] + h * 0.5 * Math.abs(cp) - 0.025 ||
        Math.abs(v * cp - dy * sp) >= p.half[2] + r + h * 0.5 * Math.abs(sp)
      )
        continue;
      const side = dx * c - dz * s;
      if (
        p.opening &&
        side - r >= p.opening[0] &&
        side + r <= p.opening[2] &&
        y - p.center[1] >= p.opening[1] - 0.04 &&
        y + h - p.center[1] <= p.opening[3]
      )
        continue;
      if (p.outline && !panelCovers(p, side, isFlat(p.kind) ? v * cp - dy * sp : dy)) continue;
      if (cp > 0.1 && p.center[1] + (p.half[1] - v * sp) / cp <= y + 0.39) continue;
      return true;
    }
    const g = this.ground;
    if (g)
      for (const o of g.nearby(x, z)) {
        const top = g.solidHeight(o, x, z);
        if (top > y + 0.39 && top - g.solids[o + 12] < y + h && g.solids[o + 13] !== 7) return true;
      }
    return false;
  }

  /** Slab test in panel-local coordinates. The ray direction must be normalized. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number, ignore = -1) {
    this.distance = limit;
    let hit = -1;
    if (!this.boxes.length) return hit;
    // Bucket padding is 2 m, hence a sample every 4 m cannot skip a thin panel.
    let last = NaN;
    for (let t = 0; t <= this.distance + 2; t += 4) {
      const key = cell(x + t * dx, z + t * dz);
      if (key === last) continue;
      last = key;
      const list = this.buckets.get(key);
      if (!list) continue;
      for (let j = 0; j < list.length; j++) {
        const i = list[j];
        if (i === ignore || i === hit || this.hp[i] <= 0) continue;
        const { panel: p, c, s, cp, sp } = this.boxes[i];
        const a = x - p.center[0],
          b = y - p.center[1],
          f = z - p.center[2],
          v = a * s + f * c,
          w = dx * s + dz * c;
        let near = 0,
          far = this.distance,
          axis = 0,
          sign = 1;
        for (let k = 0; k < 3; k++) {
          const u = k === 0 ? a * c - f * s : k === 1 ? b * cp + v * sp : v * cp - b * sp;
          const d = k === 0 ? dx * c - dz * s : k === 1 ? dy * cp + w * sp : w * cp - dy * sp;
          if (Math.abs(d) < 1e-8) {
            if (Math.abs(u) > p.half[k]) {
              far = -1;
              break;
            }
            continue;
          }
          const q = -u / d,
            e = p.half[k] / Math.abs(d);
          if (q - e > near) {
            near = q - e;
            axis = k;
            sign = d < 0 ? 1 : -1;
          }
          far = Math.min(far, q + e);
          if (far < near) break;
        }
        if (far < near || near >= this.distance) continue;
        if (p.outline || p.opening) {
          const side = (a + dx * near) * c - (f + dz * near) * s;
          const h = b + dy * near,
            depth = v + w * near;
          if (!panelCovers(p, side, isFlat(p.kind) ? depth * cp - h * sp : h * cp + depth * sp)) continue;
        }
        hit = i;
        this.distance = near;
        this.normal[0] = sign * (axis === 0 ? c : axis === 1 ? s * sp : s * cp);
        this.normal[1] = sign * (axis === 0 ? 0 : axis === 1 ? cp : -sp);
        this.normal[2] = sign * (axis === 0 ? -s : axis === 1 ? c * sp : c * cp);
      }
    }
    return hit;
  }
  covered(x: number, y: number, z: number, X: number, Y: number, Z: number, ignore = -1) {
    const dx = X - x,
      dy = Y - y,
      dz = Z - z,
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return d > 0.01 && this.ray(x, y, z, dx / d, dy / d, dz / d, d, ignore) >= 0;
  }
  collapse(fx: Effects, b: number, ids?: number[]) {
    const base = this.offsets.get(b);
    if (base === undefined) return;
    for (let i = base; i < this.boxes.length && this.boxes[i].b === b; i++)
      if (!ids || ids.includes(i - base)) this.damage(fx, i, Infinity, [0, -10, 0], this.boxes[i].panel.center);
  }
  damage(fx: Effects, i: number, amount: number, impulse: Vec3, point: Vec3) {
    if (this.hp[i] <= 0 || (this.hp[i] -= amount) > 0) return false;
    this.hp[i] = 0;
    this.revision++;
    const box = this.boxes[i];
    fx.events.push({ type: 'panelBreak', building: box.b, panel: box.id, point, impulse, seed: fx.random() });
    const queue = this.queue;
    queue.length = 0;
    queue.push(i);
    const panels: number[] = [];
    for (let j = 0; j < queue.length; j++) {
      for (const above of this.boxes[queue[j]].above) {
        if (this.hp[above] <= 0) continue;
        const upper = this.boxes[above],
          links = upper.panel.supports;
        let live = 0;
        for (const link of links) if (this.hp[upper.base + link] > 0) live++;
        if (live > 0 && live >= upper.panel.need * links.length - 1e-3) continue;
        this.hp[above] = 0;
        queue.push(above);
        panels.push(upper.id);
        fx.crush(upper.panel);
      }
    }
    if(this.columns)for(const changed of queue)this.columns.invalidate(this,changed);
    if (panels.length) fx.events.push({ type: 'collapse', building: box.b, panels, seed: fx.random() });
    return true;
  }
}
