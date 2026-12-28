import type * as THREE from 'three/webgpu';
import { bodies } from '../characters/players/api.ts';
import { broken } from '../characters/broken.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';

/**
 * Are the bodies on the screen whole? Reads what is really drawn: the matrices, weights and triangles of the players, and the bones of
 * the soldiers near the camera, copied back from the graphics card where they are worked out. tools/characters/players/whole.mjs
 * checks the files; this checks the picture's data while the game runs.
 */
export interface Wound { who: string; what: string }
export interface Rigged {
  parents: ArrayLike<number>;
  rest: ArrayLike<number>;
  /** A removable prop can be carried by a hand instead of its normal joint. */
  carried?: { prop: number; hand: number };
}

const NAMES: Record<number, string> = { 0: 'hips', 1: 'belly', 2: 'waist', 3: 'chest', 4: 'neck', 5: 'head', 7: 'left upper arm', 8: 'left forearm', 9: 'left hand', 14: 'right upper arm', 15: 'right forearm', 16: 'right hand', 20: 'left thigh', 21: 'left shin', 22: 'left foot', 24: 'right thigh', 25: 'right shin', 26: 'right foot' };

/** Where each joint is, from skinning matrices. `at(b, row, column)` reads them, whatever their layout. */
export function joints(rig: Rigged, count: number, at: (bone: number, row: number, column: number) => number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let b = 0; b < count; b++) for (let r = 0; r < 3; r++) out[b * 3 + r] = at(b, r, 0) * rig.rest[b * 3] + at(b, r, 1) * rig.rest[b * 3 + 1] + at(b, r, 2) * rig.rest[b * 3 + 2] + at(b, r, 3);
  return out;
}
/** A bone is as long as it is. `most`: how much longer than at rest counts as torn, besides four centimetres. */
export function limbs(rig: Rigged, p: Float32Array, bones: readonly number[], most = 1.3): string[] {
  const out: string[] = [];
  for (const b of bones) {
    const a = rig.parents[b];
    if (a < 0) continue;
    const length = (q: ArrayLike<number>, parent = a) => Math.hypot(q[b * 3] - q[parent * 3], q[b * 3 + 1] - q[parent * 3 + 1], q[b * 3 + 2] - q[parent * 3 + 2]);
    // Keep the original attachment length and tolerance at both ends of
    // the handoff. An item out of reach of both still fails.
    const rest = length(rig.rest), now = rig.carried?.prop === b ? Math.min(length(p), length(p, rig.carried.hand)) : length(p);
    if (!Number.isFinite(now)) return [`bone ${b} is not a number`];
    if (now > rest * most + 0.04) out.push(`${NAMES[b] ?? `bone ${b}`} is ${(now * 100).toFixed(0)} cm from where it is joined, at rest ${(rest * 100).toFixed(0)}`);
  }
  return out;
}

export interface Skin { name: string; position: ArrayLike<number>; joint: ArrayLike<number>; weight: ArrayLike<number>; index: ArrayLike<number>; count: number }
const heaviest = (s: Skin, v: number) => { let best = 0; for (let c = 1; c < 4; c++) if (s.weight[v * 4 + c] > s.weight[v * 4 + best]) best = c; return s.joint[v * 4 + best]; };
/** Square metres of surface on each bone. */
export function surface(skins: readonly Skin[], bones: number): Float64Array {
  const area = new Float64Array(bones);
  for (const s of skins) for (let t = 0; t + 2 < s.count; t += 3) {
    const [a, b, c] = [s.index[t] * 3, s.index[t + 1] * 3, s.index[t + 2] * 3], p = s.position, u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    area[heaviest(s, s.index[t])] += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return area;
}
/** Triangles that are stretched across the body, and skin that is far from its bone. Looks at every `every`th triangle from `from`. */
export function torn(s: Skin, m: ArrayLike<number>, rig: Rigged, p: Float32Array, from: number, every: number): string[] {
  type Point = [number, number, number];
  // A film checks thousands of triangles in one draw. Reuse the three
  // corners, and measure rest lengths only when a fault is possible.
  const tri = [0, 0, 0], q: Point[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const n = s.position.length / 3, at = (v: number, out: Point) => {
    const x = s.position[v * 3], y = s.position[v * 3 + 1], z = s.position[v * 3 + 2];
    let sum = 0, X = 0, Y = 0, Z = 0;
    for (let c = 0; c < 4; c++) {
      const w = s.weight[v * 4 + c];
      if (!w) continue;
      sum += w;
      const o = s.joint[v * 4 + c] * 16;
      X += (m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]) * w;
      Y += (m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]) * w;
      Z += (m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]) * w;
    }
    out[0] = X / (sum || 1); out[1] = Y / (sum || 1); out[2] = Z / (sum || 1);
  };
  let edges = 0, longest = 0, loose = 0, furthest = 0, bone = -1;
  for (let t = from * 3; t + 2 < s.count; t += every * 3) {
    for (let k = 0; k < 3; k++) {
      tri[k] = s.index[t + k];
      if (tri[k] >= n) return [`${s.name} points past its vertices`];
      at(tri[k], q[k]);
    }
    for (let e = 0; e < 3; e++) {
      const next = (e + 1) % 3;
      const x = q[e][0] - q[next][0], y = q[e][1] - q[next][1], z = q[e][2] - q[next][2];
      // Reject only well below the limit. Keep the exact distance at
      // the boundary and for all non-finite values and diagnostics.
      if (x * x + y * y + z * z < 0.15 ** 2) continue;
      const now = Math.hypot(x, y, z);
      if (!(now < 1e6)) return [`${s.name} has a corner that is not a number`];
      if (now <= 0.16) continue;
      const a = tri[e] * 3, b = tri[next] * 3;
      const rest = Math.hypot(s.position[a] - s.position[b], s.position[a + 1] - s.position[b + 1], s.position[a + 2] - s.position[b + 2]);
      if (now > rest * 2.6) { edges++; longest = Math.max(longest, now); }
    }
    const v = tri[0], b = heaviest(s, v);
    const dx = q[0][0] - p[b * 3], dy = q[0][1] - p[b * 3 + 1], dz = q[0][2] - p[b * 3 + 2];
    if (dx * dx + dy * dy + dz * dz < 0.24 ** 2) continue;
    const is = Math.hypot(dx, dy, dz);
    if (is <= 0.25) continue;
    const was = Math.hypot(s.position[v * 3] - rig.rest[b * 3], s.position[v * 3 + 1] - rig.rest[b * 3 + 1], s.position[v * 3 + 2] - rig.rest[b * 3 + 2]);
    if (is > was + 0.25) { loose++; if (is > furthest) { furthest = is; bone = b; } }
  }
  const out: string[] = [];
  if (edges > 1) out.push(`${s.name} is torn, one edge ${(longest * 100).toFixed(0)} cm long`);
  if (loose > 1) out.push(`${s.name} is ${(furthest * 100).toFixed(0)} cm from its bone (${NAMES[bone] ?? `bone ${bone}`})`);
  return out;
}

// What the renderer keeps to itself. If it changes, this finds nothing to read, and says so.
interface PlayerBody { unpack?: { out: boolean }; character: string; group: THREE.Group; skeleton: { boneMatrices: Float32Array }; meshes: THREE.SkinnedMesh[]; shapes: THREE.BufferGeometry[][]; level: number; rig: { parent: number[]; rest: Float32Array }; filmed: boolean; shown: { state: { stance: string } } }
interface Soldier { id: number; slot: number; drawn: number; position: ArrayLike<number>; distance: number; unit: number; alive: boolean }
interface ArmyInside { frame: number; men: (Soldier | undefined)[]; crowd?: { parity: number; budget: { slots: number }; device: GPUDevice; buffers: { bones: object }; data: { skeletons: { parents: number[]; rest: Float32Array }[] } } }

/** Share of the full surface that each part keeps when it is drawn simpler, as in tools/characters/players/whole.ts. */
const KEEPS = [1, 0.7, 0.4, 0.2], SIZE = 40 * 12 * 4, MOST = 24;

export class Anatomy {
  readonly wounds: (Wound & { tick: number; at: number })[] = [];
  /** Bodies looked at so far, so that "no faults" can be told from "saw nothing". */
  players = 0;
  soldiers = 0;
  problem = '';
  private turn = 0;
  private known = new Map<string, number>();
  /** The whole surface of each body, from the first time it was seen. */
  private full = new WeakMap<object, Float64Array>();
  private busy = false;
  private read: GPUBuffer | null = null;

  /** How many of those the net caught have been told. */ private caught = 0;
  look(ctx: ClientContext, modules: readonly ClientModule[], tick: number) {
    this.turn++; for (; this.caught < broken.length; this.caught++) if (this.wounds.length < 200) this.wounds.push({ who: broken[this.caught].who, what: `caught by the net: ${broken[this.caught].what}`, tick, at: broken[this.caught].at });
    const characters = modules.find((m) => m.name === 'characters') as (ClientModule & { army?: ArmyInside }) | undefined;
    if (ctx.film?.active) return;
    try { this.people(ctx, tick); if (characters?.army) this.army(ctx, characters.army, tick); } catch (error) { this.problem ||= String(error); }
  }
  private say(tick: number, who: string, what: string) {
    const last = this.wounds.findLast((w) => w.who === who && w.what.split(' ')[0] === what.split(' ')[0]);
    // The same thing again within two seconds is the same thing.
    if (last && tick - last.tick < 60) return;
    if (this.wounds.length < 200) this.wounds.push({ who, what, tick, at: performance.now() });
  }

  private people(ctx: ClientContext, tick: number) {
    for (const p of ctx.snapshot?.players ?? []) {
      const body = bodies.get(p.id) as unknown as PlayerBody | undefined;
      if (!body) continue;
      if (!body.meshes?.length || !body.shapes || !body.rig?.rest || !body.skeleton?.boneMatrices) { this.problem ||= 'the inside of a player looks different now, see anatomy.ts'; continue; }
      this.players++;
      const rig: Rigged = { parents: body.rig.parent, rest: body.rig.rest }, bones = body.rig.parent.length, m = body.skeleton.boneMatrices, who = `player ${body.character}`;
      // Player joint 48 is the removable pack. It swings from the chest
      // to the right hand (16) and back again when a player opens it.
      if (body.unpack?.out) rig.carried = { prop: 48, hand: 16 };
      const at = joints(rig, bones, (b, r, c) => m[b * 16 + c * 4 + r]);
      for (const what of limbs(rig, at, Array.from({ length: bones }, (_, i) => i), 1.15)) this.say(tick, who, what);
      const place = p.id === ctx.transport.playerId && ctx.local ? ctx.local.position : p.position, g = body.group.position;
      if (p.vehicle === null && !body.filmed && Math.hypot(g.x - place[0], g.y - place[1], g.z - place[2]) > 1.5) this.say(tick, who, `drawn ${Math.hypot(g.x - place[0], g.y - place[1], g.z - place[2]).toFixed(1)} m from where he is`);
      const skins = body.meshes.filter((x) => x.visible && x.name !== 'player glass').map((x) => skin(x.name.replace('player ', ''), x.geometry));
      for (const s of skins) for (const what of torn(s, m, rig, at, this.turn % 7, 7)) this.say(tick, who, what);
      // Missing pieces: this level of detail against the full one. Once for each.
      const key = `${p.id} ${body.level}`;
      const count = skins.reduce((n, s) => n + s.count, 0);
      if (this.known.get(key) !== count) {
        this.known.set(key, count);
        let full = this.full.get(body);
        if (!full) this.full.set(body, (full = surface(body.shapes.map((levels, i) => skin(body.meshes[i].name, levels[0])).filter((s) => s.name !== 'player glass'), bones)));
        const now = surface(skins, bones), keep = KEEPS[body.level] ?? 0.2;
        const parts = new Map<number, [number, number]>();
        // Fingers and twist bones belong to the limb they end.
        for (let b = 0; b < bones; b++) { let to = b; while (rig.parents[to] >= 0 && Math.hypot(rig.rest[to * 3] - rig.rest[rig.parents[to] * 3], rig.rest[to * 3 + 1] - rig.rest[rig.parents[to] * 3 + 1], rig.rest[to * 3 + 2] - rig.rest[rig.parents[to] * 3 + 2]) < 0.13) to = rig.parents[to]; const sum = parts.get(to) ?? [0, 0]; sum[0] += full[b]; sum[1] += now[b]; parts.set(to, sum); }
        for (const [b, [a, c]] of parts) if (a > 0.012 && c < a * keep * 0.75) this.say(tick, who, `${NAMES[b] ?? `part ${b}`} has ${Math.round((c / a) * 100)}% of its surface at level ${body.level}`);
      }
    }
  }

  /** Copies the bones of the nearest soldiers back. The answer comes a few pictures later. */
  private army(ctx: ClientContext, army: ArmyInside, tick: number) {
    const { crowd } = army, v = ctx.snapshot?.soldiers;
    if (!crowd || !v || this.busy) return;
    const near: Soldier[] = [];
    for (let i = 0; i < v.count; i++) {
      const m = army.men[v.id[i]];
      if (!m || m.slot < 0 || m.drawn !== army.frame || !(m.distance < 28)) continue;
      near.push(m);
      if (m.alive && !v.engine?.[i] && Math.hypot(m.position[0] - v.x[i], m.position[2] - v.z[i]) > 3) this.say(tick, `soldier ${m.id}`, `drawn ${Math.hypot(m.position[0] - v.x[i], m.position[2] - v.z[i]).toFixed(1)} m from where he is`);
    }
    if (!near.length) return;
    near.sort((a, b) => a.distance - b.distance).splice(MOST);
    const { device } = crowd, source = (ctx.renderer.backend as unknown as { get(o: object): { buffer?: GPUBuffer } }).get(crowd.buffers.bones).buffer;
    if (!source || !device) { this.problem ||= 'the bones of the soldiers cannot be found'; return; }
    this.read ??= device.createBuffer({ size: SIZE * MOST, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    const read = this.read, encoder = device.createCommandEncoder(), base = crowd.parity * crowd.budget.slots;
    near.forEach((m, i) => encoder.copyBufferToBuffer(source, (base + m.slot) * SIZE, read, i * SIZE, SIZE));
    device.queue.submit([encoder.finish()]);
    this.busy = true;
    read.mapAsync(GPUMapMode.READ).then(() => {
      const data = new Float32Array(read.getMappedRange().slice(0)), { parents, rest } = crowd.data.skeletons[0];
      read.unmap(); this.busy = false;
      near.forEach((m, i) => {
        this.soldiers++;
        const at = joints({ parents, rest }, 40, (b, r, c) => data[i * SIZE / 4 + b * 12 + r * 4 + c]);
        this.last.push({ id: m.id, unit: m.unit, alive: m.alive, joints: at });
        for (const what of limbs({ parents, rest }, at, MEN, 1.25)) this.say(tick, `soldier ${m.id}${m.alive ? '' : ', dead'}`, what);
      });
      if (this.last.length > 200) this.last.splice(0, 100);
    }, () => { this.busy = false; });
  }
  /** The latest soldiers, for tuning. */
  readonly last: { id: number; unit: number; alive: boolean; joints: Float32Array }[] = [];
}
/** Spine, head, arms and legs. The rest is cloth, which swings, and things in hands. */
const MEN = [1, 2, 3, 4, 5, 7, 8, 9, 14, 15, 16, 20, 21, 22, 24, 25, 26];

const skin = (name: string, g: THREE.BufferGeometry): Skin => ({ name, position: g.attributes.position.array, joint: g.attributes.skinIndex.array, weight: g.attributes.skinWeight.array, index: g.index!.array, count: g.index!.count });
