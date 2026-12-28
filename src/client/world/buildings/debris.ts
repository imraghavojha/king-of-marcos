import * as THREE from 'three/webgpu';
import type { BuildId } from '../../../shared/city.ts';
import type { Block, Pose } from '../../../shared/course.ts';
import { toLocal, toWorld } from '../../../shared/course.ts';
import type { TierName, Vec3 } from '../../../shared/types.ts';
import type { WorldQuery } from '../../core/context.ts';
import { particleLight, softEdge, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import type { Bed, Face } from './carry.ts';
import { nearbySlabs } from './slab-grid.ts';
import { indexShadow } from './debris-shadow.ts';
import { bend } from './material.ts';
import { SHAPES, cutPanel, type Chunk, type PanelSpec, type Shape, type Slab } from './chunks.ts';
import { drawnLayer, hex, layerOf } from './mesh.ts';
import { indexFaces } from './index-face.ts';
import { SMALL_ROUGH, STONY, VARIANTS, shape } from './pieces.ts';
import { seeded } from './wounds.ts';

// Loose pieces of buildings. They fall, topple, pile up and stay. Looks only: the sim never sees them.

const LIMIT: Record<TierName, { pieces: number; puffs: number; detail: number; perFrame: number; sweep: number }> = {
  low: { pieces: 3400, puffs: 90, detail: 0.62, perFrame: 350, sweep: 160 }, medium: { pieces: 10000, puffs: 160, detail: 0.8, perFrame: 600, sweep: 300 }, high: { pieces: 21000, puffs: 260, detail: 1, perFrame: 900, sweep: 480 },
};
/** How the pieces are shared out between the shapes. */
const SHARE: Record<Shape, number> = { block: 0.045, rough: 0.15, slab: 0.02, board: 0.135, flake: 0.225, shard: 0.07, brick: 0.085, courses: 0.045, crumb: 0.206, frame: 0.007, room: 0.007, lamp: 0.003, chair: 0.002 };
/** One mesh for every variant of every shape. */
const MESHES = SHAPES.flatMap((name) => Array.from({ length: VARIANTS[name] }, (_, variant) => ({ name, variant })));
const FIRST = Object.fromEntries(SHAPES.map((name) => [name, MESHES.findIndex((m) => m.name === name)])) as Record<Shape, number>;
/** Cells of the height map of the rubble. */
const CELL = 0.4;
/** So many pieces are remembered for each cell. Where more lie one does not fall through. */
const MANY = 24;
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Values per piece: position 3, velocity 3, turn 4, spin 3, size 3, floor, weight class, bounces, seconds it has been toppling (0: it falls), turn it topples to 4, height it topples to, height it cannot rise above. */
const STRIDE = 26;

/** Called when something heavy comes down, for sound: at most a few in a picture, the heaviest first. The position is borrowed. */
export type Knock = (what: 'wood' | 'stone' | 'brick' | 'plaster' | 'glass' | 'metal', at: Vec3, kilograms: number, speed: number) => void;
export const knocks = new Set<Knock>();
const SOUND: Record<Shape, Parameters<Knock>[0]> = { block: 'metal', rough: 'stone', slab: 'stone', board: 'wood', flake: 'plaster', shard: 'glass', brick: 'brick', courses: 'brick', crumb: 'stone', frame: 'wood', room: 'wood', lamp: 'metal', chair: 'metal' };
const DENSITY: Record<Shape, number> = { block: 1600, rough: 2200, slab: 2300, board: 550, flake: 750, shard: 2500, brick: 1800, courses: 1800, crumb: 1500, frame: 300, room: 260, lamp: 130, chair: 60 };

/** What comes out of a wall when it breaks. */
function dustOf(build: BuildId): Vec3 {
  switch (build) {
    case 'brick': case 'studBrick': return [0.5, 0.36, 0.29];
    case 'limestone': case 'studStone': return [0.62, 0.56, 0.46];
    case 'block': case 'concrete': case 'tiltUp': case 'slab': case 'steelDeck': return [0.5, 0.485, 0.455];
    case 'woodDoor': case 'woodPost': case 'woodFloor': case 'trussShingle': case 'trussTile': case 'trussMetal': return [0.42, 0.36, 0.28];
    default: return [0.6, 0.575, 0.53];
  }
}

/**
 * Where it broke, a piece shows its inside: grey stones as large as a thumbnail in darker paste, pits where one fell out. What faces the sky has
 * caught the dust of everything that came after it, in patches. Two looks at the noise and two for the relief. The simple renderer draws plain
 * colours and does without.
 */
function broken(node: Record<string, Node>) {
  const { mix, smoothstep, varying, attribute, vec2, vec3, float, select, max, positionGeometry, normalGeometry, normalWorldGeometry, positionWorld, Fn } = tsl;
  const own = varying(attribute('own', 'vec4')), look = attribute('look', 'vec4'), at = positionGeometry.mul(attribute('size', 'vec3')), n = normalGeometry.abs();
  // Laid on along the flattest axis and moved with the piece, so that nothing swims while it falls.
  const plane = varying(select(n.x.greaterThan(max(n.y, n.z)), at.zy, select(n.y.greaterThan(n.z), at.xz, at.xy)).add(look.x.mul(17)));
  const height = (p: Node): Node => { const s = surfaceNoise(p.mul(3.1)); return smoothstep(0.58, 0.8, s.a).mul(0.55).add(surfaceNoise(p.mul(1.3)).g.mul(0.9)); };
  // Small ones are dirt all over, and no light of a room reaches them right: pale as the wall they came from they looked like dice.
  const grime = varying(smoothstep(0.05, 0.22, tsl.length(attribute('size', 'vec3')))).mul(0.5).add(0.5);
  const plain = node.colorNode, bump = node.normalNode, rough = own.w.mul(tsl.step(own.w.sub(STONY).abs(), float(0.006)));
  node.colorNode = Fn(() => {
    const s = surfaceNoise(plane.mul(3.1)).toConst(), stone = smoothstep(0.6, 0.72, s.a).toConst(), wide = surfaceNoise(plane.mul(0.7)).toConst();
    const inside = own.xyz.mul(mix(s.b.mul(0.7).add(0.45), wide.g.mul(1.1).add(0.95), stone)).mul(mix(vec3(1), vec3(1.05, 0.98, 0.9), wide.r));
    // What was a wall or a floor for thirty years is not one colour: scuffed, stained, and dirty from the fall.
    const worn = vec3(plain).mul(wide.r.mul(0.55).add(s.b.mul(0.45)).add(0.32));
    const color = mix(worn, mix(own.xyz.mul(wide.g.mul(0.7).add(0.65)), inside, rough), own.w);
    const patch = surfaceNoise(positionWorld.xz.mul(0.8)).toConst(), lies = smoothstep(0.35, 0.9, normalWorldGeometry.y).mul(smoothstep(0.3, 0.62, patch.g.mul(0.6).add(patch.b.mul(0.4)))).mul(0.62);
    return mix(color, vec3(0.165, 0.152, 0.132).mul(patch.b.mul(0.7).add(0.6)), lies).mul(grime);
  })();
  if (!bump) return;
  const step = 0.004, tilt = Fn(() => { const h = height(plane).toConst(); return vec2(h.sub(height(plane.add(vec2(step, 0)))), h.sub(height(plane.add(vec2(0, step))))).mul(float(1.5)).clamp(-0.6, 0.6); })();
  node.normalNode = mix(vec3(bump), bend(tilt, plane), rough).normalize();
}

interface Spot { ground: number; pile: number; /** From this height down it is known that nothing lies in between. */ seen: number; /** Which pieces came to rest here: kind × 65536 + number. */ by: number[]; /** The moving piece whose upper side this is, or -1. */ piece: number }
/** A loose piece on something that moves. `away`: how fast it slides, in the world. */
interface Rider { face: Face; away: Vec3; grip: number; last: Vec3; sinks: number; /** Metres it still has to come down onto the floor, because nothing is under it. Below 0: not looked at yet, and that much less one is the floor higher than thought. */ hollow: number }

/** An edge that has to stay free, so many metres out from it and past its ends, and so many in behind it. */
export interface Clear { edge: { a: Vec3; tx: number; ty: number; tz: number; ox: number; oz: number; length: number }; out: number; in: number }
/** What two people need where one draws the other up: he kneels, steps back 1.1 m, and has feet. What rolled 1.2 m in and stopped there was a row of blocks he stood in. */
export const HELPED = { out: 1.2, in: 2.4 };

export class Debris {
  private readonly meshes: THREE.InstancedMesh[];
  private readonly capacity: number[];
  private readonly next = MESHES.map(() => 0);
  private readonly used = MESHES.map(() => 0);
  private readonly state: Float32Array[];
  private readonly live: Set<number>[];
  private readonly appearance = MESHES.map(() => false);
  private readonly slabsOf: (readonly Slab[])[][];
  /** What lies under each cell: the ground, a floor or the roof of a car, and how high the rubble reaches on it. One entry for every storey. */
  private readonly cells = new Map<number, Spot[]>();
  private probes = 0;
  private readonly queue: { spec: PanelSpec; seed: number; delay: number; push: Vec3; from: Vec3 | null; detail: number; falling?: boolean; reveal?: () => void; chunks?: Chunk[]; porch?: { deck: Block; stop: Pose } }[] = [];
  private readonly limit: (typeof LIMIT)[TierName];
  private readonly puffs: THREE.InstancedMesh;
  private readonly puffData: Float32Array;
  private puffNext = 0;
  private puffLive = 0;
  private readonly world: () => WorldQuery;
  private readonly gone: (building: number, panel: number) => boolean;
  private readonly bed: Bed | null;
  /** By moving piece, what lies on it and goes with it. */
  private readonly riders = new Map<number, Map<number, Rider>>();
  /** Which piece each of them is on. */
  private readonly rides = new Map<number, number>();
  /** What has left a moving piece, and which: it does not land on that one again. */
  private readonly left = new Map<number, number>();
  /** Where each piece was in the last picture in which it moved. */
  private readonly was = new Map<number, Pose>();
  /** Pieces that were there in the picture before, and what lies half on those that move. */
  private readonly here = new Set<number>();
  private readonly beside = new Map<number, number[]>();
  /** Cells whose floor is a moving piece. */
  private readonly laid = new Map<number, Set<number>>();
  /** Over these the next look at the floor counts, not what was known before. */
  private stale = 0;
  /** First and last instance of each mesh that was carried in this picture. */
  private readonly carried = MESHES.map((): [number, number] => [Infinity, -1]);
  /** Height at which a piece lay when it was last let go because nothing was under it. */
  private readonly dropped = new Map<number, number>();
  /** Next resting piece to be asked whether its floor is still there. */
  private sweep = 0;
  /** So many more are asked quickly, because one was found without a floor. 0: nothing is going on. */
  private hurry = 0;
  /** So many small pieces may still be asked in this picture whether a stone is under them. */
  private looks = 0;
  private readonly loud: { k: Shape; at: Vec3; kg: number; speed: number }[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly q2 = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly u = new THREE.Vector3();
  private readonly w = new THREE.Vector3();
  private readonly n = new THREE.Vector3();

  constructor(scene: THREE.Object3D, material: THREE.Material, tier: TierName, world: () => WorldQuery, gone: (building: number, panel: number) => boolean, bed: Bed | null = null) {
    this.world = world; this.gone = gone; this.bed = bed; this.limit = LIMIT[tier];
    // The small lumps of stone are many and cost little: with an equal share the next piece of wall took them away again from where one stood.
    this.capacity = MESHES.map(({ name, variant }) => Math.floor(((this.limit.pieces * SHARE[name]) / VARIANTS[name]) * (name === 'rough' && variant >= SMALL_ROUGH ? 2.6 : 1)));
    this.state = this.capacity.map((n) => new Float32Array(n * STRIDE));
    this.live = MESHES.map(() => new Set());
    this.slabsOf = MESHES.map(() => []);
    // Glass is nothing but edges and reflections. It lies there and glitters.
    const glass = new THREE.MeshStandardMaterial({ name: 'loose glass', color: 0xa8c0ba, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide });
    if ((material as unknown as Record<string, Node>).colorNode) broken(material as unknown as Record<string, Node>);
    this.meshes = MESHES.map(({ name, variant }, k) => {
      const g = shape(name, variant), n = this.capacity[k], mesh = new THREE.InstancedMesh(g, name === 'shard' ? glass : material, n);
      g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
      g.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = tier !== 'low' && name !== 'shard' && name !== 'brick' && name !== 'crumb'; mesh.receiveShadow = true;
      if (mesh.castShadow) {
        const small = name === 'rough' && variant >= SMALL_ROUGH;
        const body = small || name === 'board' || name === 'courses'
          ? g : shape(name, variant, true).scale(0.995, 0.995, 0.995);
        indexShadow(mesh, body, small);
      }
      if (name !== 'rough' && name !== 'slab' && name !== 'block' && name !== 'brick' && name !== 'crumb') indexFaces(g);
      // The version is advanced once per moving shape below.
      scene.add(mesh);
      return mesh;
    });
    const n = this.limit.puffs, g = new THREE.PlaneGeometry(1, 1);
    // Position and size, then age, life, tone and turn. The colour of what broke comes by itself.
    this.puffData = new Float32Array(n * 6);
    g.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('age', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('stuff', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    this.puffs = new THREE.InstancedMesh(g, puffMaterial(), n);
    // The shader places the puffs itself, so their matrices only have to be valid.
    for (let i = 0; i < n; i++) this.puffs.setMatrixAt(i, this.m.identity());
    this.puffs.count = 0; this.puffs.frustumCulled = false; 
    // Before the dust of the whole house (16, combat/pall.ts), which hides them.
    this.puffs.renderOrder = 15;
    scene.add(this.puffs);
  }

  /** Panels whose pieces are not there yet. */
  get pending() { return this.queue.length; }
  get moving() { return this.queue.length + this.live.reduce((n, l) => n + l.size, 0); }
  get settledCount() { return this.used.reduce((a, b) => a + b, 0) - this.live.reduce((n, l) => n + l.size, 0); }

  /**
   * Breaks panels. `from` is where the blow landed; without it they simply fall, lowest first. `falling`: they were part of something that
   * was already on its way down and is gone from this picture on, so all of them have to be there at once and keep its speed.
   */
  spawn(specs: PanelSpec[], seed: number, push: Vec3, from: Vec3 | null, dusty = true, falling = false, reveal?: (index: number) => void, chunks?: Chunk[]) {
    const r = seeded(seed), low = Math.min(...specs.map((s) => s.center[1]));
    // A whole building goes to larger pieces, so its rubble fits and stays instead of pushing itself out.
    const detail = Math.min(this.limit.detail, Math.max(0.34, (this.limit.pieces * 0.42) / (specs.length * 120)));
    specs.forEach((spec, i) => this.queue.push({ spec, seed: (seed + i * 7919) >>> 0, push, from, detail, falling, chunks: specs.length === 1 ? chunks : undefined, reveal: reveal && (() => reveal(i)), delay: from || falling ? 0 : 0.05 + (spec.center[1] - low) * 0.07 + r() * 0.18 }));
    this.queue.sort((a, b) => a.delay - b.delay);
    this.askAbove(specs);
    // Dust sized to what broke, a few puffs per panel at most.
    const every = Math.max(1, Math.ceil(specs.length / (this.limit.puffs * 0.3)));
    if (dusty) specs.forEach((s, i) => { if (i % every === 0 && s.build !== 'glass' && s.build !== 'railing') this.puff(s.center, Math.min(Math.max(...s.half) * (from ? 0.8 : 1.2), 3), r, dustOf(s.build)); });
  }

  /** Replace the cover on the draw that releases the pieces, before the
   * ordinary delayed collapse. The fascia has the same facing as the arches. */
  porch(roof: Omit<PanelSpec, 'inner' | 'outer' | 'slabs'>, deck: Block, stop: Pose, seed: number, delay: number, reveal: () => void) {
    const stone = { layer: layerOf('ledgestone'), tint: hex('#e5cda9') };
    const spec: PanelSpec = { ...roof, build: 'limestone', inner: stone, outer: stone, slabs: [] };
    const detail = this.limit.detail, chunks = cutPanel(spec, seed, detail);
    const brick = { layer: layerOf('brickRed'), tint: hex('#b66648') };
    for (const c of chunks) if (c.y < 0 && Math.abs(c.z) + c.d / 2 >= spec.half[2] - 0.01) Object.assign(c, brick);
    this.queue.push({ spec, seed, delay, reveal, detail, chunks, push: [0, -1, 0], from: null, porch: { deck, stop } });
    this.queue.sort((a, b) => a.delay - b.delay);
    this.askAbove([spec]);
  }

  /**
   * Whatever lay on it goes with it, so what rests there is asked first. In its turn, a few hundred of twenty thousand in a picture, it hung in
   * the air for a second and then fell by itself.
   */
  private askAbove(specs: PanelSpec[]) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, z0 = Infinity, z1 = -Infinity;
    for (const { center: [x, y, z], half } of specs) { const r = Math.hypot(half[0], half[2]) + 0.5; x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - half[1] - 0.5); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); }
    let id = 0;
    for (let k = 0; k < MESHES.length; k++) for (let i = 0, a = this.state[k], n = this.used[k]; i < n; i++, id++) {
      const at = i * STRIDE; if (a[at] > x0 && a[at] < x1 && a[at + 2] > z0 && a[at + 2] < z1 && a[at + 1] > y0 && !this.live[k].has(i)) this.soon.push(k * 65536 + i);
    }
    this.hurry = id;
  }
  private soon: number[] = [];

  /** The same, for a wall that only loses some of its skin: `share` of the pieces nearest to a point. It stands on. */
  shed(spec: PanelSpec, seed: number, at: Vec3, out: Vec3, most: number) { this.release({ spec, seed, delay: 0, push: out, from: at, detail: 1 }, most); }

  private readonly grit = seeded(257);
  stoneDust(at: Vec3, drift?: { dx: number; dz: number }) {
    // The wedge sends the two sides of the arch apart. Its fine grit takes
    // the stone's initial speed, then slows in the air sooner than the rock.
    if (drift) {
      this.puff(at, 0.74 + 0.36 * this.grit(), this.grit, [0.88, 0.82, 0.74], 1, 1, 1.1 + this.grit() * 0.3, drift);
      return;
    }
    this.puff(at, 1.16 + 0.6 * this.grit(), this.grit, [0.88, 0.82, 0.74], 2, 1.35, 1.55 + this.grit() * 0.36);
  }
  seam(at: Vec3, yaw: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    // The short pressure wave crosses the point of contact. Longer plumes
    // start at the separating faces so the dust follows the actual opening.
    for (let i = -2; i <= 2; i++) {
      const d = i * 0.34;
      this.puff([at[0] + c * d, at[1] + 0.15, at[2] - s * d], 0.86, this.grit, [0.93, 0.88, 0.8], 2, 1.4, 0.19);
    }
  }

  private puff(at: Vec3, size: number, r: () => number, stuff: Vec3, count = 2, up = 1, life?: number, drift?: { dx: number; dz: number }) {
    for (let k = 0; k < count; k++) {
      const i = this.puffNext++ % this.limit.puffs, g = this.puffs.geometry;
      (g.attributes.place.array as Float32Array).set([at[0] + (r() - 0.5) * size, at[1] + (r() - 0.5) * size * 0.6, at[2] + (r() - 0.5) * size, size * (0.8 + r() * 0.8)], i * 4);
      // Thick for a second, then one sees through it. What stays standing is the point of the picture.
      (g.attributes.age.array as Float32Array).set([0.001, life ?? (1.9 + r() * 2.1 + size * 0.5), life === undefined ? 1 : 0, r() * 6.28], i * 4);
      (g.attributes.stuff.array as Float32Array).set(stuff, i * 3);
      this.puffData.set([
        (drift?.dx ?? 0) + (r() - 0.5) * 2.6 * up,
        (0.25 + r() * 0.6) * up,
        (drift?.dz ?? 0) + (r() - 0.5) * 2.6 * up, 0, 0, 0,
      ], i * 6);
      this.puffs.count = Math.min(this.limit.puffs, Math.max(this.puffs.count, i + 1));
    }
    this.puffLive = 8;
  }

  /** Height of the first floor, roof or deck below a point that is still there. Walls and broken panels do not count. */
  private floorUnder([x, y, z]: Vec3): number {
    for (let from = y, tries = 0; tries < 8; tries++) {
      const hit = this.world().raycast([x, from, z], [0, -1, 0], 60);
      if (!hit) return -Infinity;
      if (hit.normal[1] > 0.5 && !this.gone(hit.building, hit.panel) && hit.point[1] < y - 0.2) return hit.point[1];
      from = hit.point[1] - 0.05;
    }
    return -Infinity;
  }

  /** The moving piece that was the floor when `floorAt` was asked last, or -1. */
  private on = -1;
  /** Where something falling from a point would come to lie. `skip`: not on this moving piece. */
  private floorAt(at: Vec3, slabs: readonly Slab[], skip?: number): number {
    const world = this.world();
    this.on = -1;
    // The live collision grid already knows which floors are intact. The
    // stand-alone building viewer has only a terrain query and raycasts.
    let top = world.floorBelow?.(at[0], at[2], at[1] - 0.2) ?? Math.max(world.groundHeight(at[0], at[2]), this.floorUnder(at));
    // floorBelow already includes the moving deck. Only spot() also
    // needs the identity of that deck to attach a rider or skip a piece.
    const under = skip === undefined ? null : this.bed?.under(at[0], at[2], at[1] - 0.2);
    if (under && under.piece >= 0 && under.top > top - 0.001) {
      if (under.piece !== skip) this.on = under.piece;
      else top = world.floorBelow?.(at[0], at[2], at[1] - 0.2, true) ?? top;
    }
    for (const s of nearbySlabs(slabs, at[0], at[2])) { const dx = at[0] - s.x, dz = at[2] - s.z; if (s.top > top && s.top < at[1] && Math.abs(dx * s.cos - dz * s.sin) <= s.w && Math.abs(dx * s.sin + dz * s.cos) <= s.d) top = s.top; }
    return top;
  }

  private release(job: (typeof this.queue)[number], most = Infinity) {
    const { spec, push, from } = job, r = seeded(job.seed ^ 0x5bd1e995), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.pitch, spec.yaw, 0, 'YXZ'));
    let chunks = job.chunks ?? cutPanel(spec, job.seed, job.detail);
    const force = Math.hypot(...push), { v, q, q2 } = this, flat = spec.kind === 'floor' || spec.kind === 'roof' || spec.kind === 'stair';
    if (chunks.length > most && from) {
      // Only the skin round the blow.
      v.set(from[0] - spec.center[0], from[1] - spec.center[1], from[2] - spec.center[2]).applyQuaternion(q.copy(turn).invert());
      const { x, y, z } = v; chunks = chunks.map((c) => ({ c, d: Math.hypot(c.x - x, c.y - y, (c.z - z) * 6) })).sort((a, b) => a.d - b.d).slice(0, most).map(({ c }) => c);
    }
    // One look down for the whole panel. The pile map does the rest.
    const ground = this.floorAt(spec.center, spec.slabs);
    // A roof or an upper floor close above the wall. Nothing flies up through it.
    const crown = spec.center[1] + (flat ? 0 : spec.half[1]), sx0 = Math.sin(spec.yaw) * 0.6, sz0 = Math.cos(spec.yaw) * 0.6, over = Math.max(this.floorAt([spec.center[0] + sx0, crown + 2.4, spec.center[2] + sz0], spec.slabs), this.floorAt([spec.center[0] - sx0, crown + 2.4, spec.center[2] - sz0], spec.slabs)), lid = !flat && over > crown - 0.15 ? Math.max(crown, over - 0.2) : Infinity;
    const lx = (r() - 0.5) * 1.4, lz = (r() - 0.5) * 1.4, tx = (r() - 0.5) * 1.1, ty = (r() - 0.5) * 0.5, tz = (r() - 0.5) * 1.1;
    let again = false;
    for (const c of chunks) {
      const few = c.shape === 'rough' ? (Math.max(c.w, c.h, c.d) > 0.3 ? SMALL_ROUGH : VARIANTS.rough - SMALL_ROUGH) : VARIANTS[c.shape], k = FIRST[c.shape] + (c.shape === 'rough' && few !== SMALL_ROUGH ? SMALL_ROUGH : 0) + (few > 1 ? Math.floor(r() * few) : 0), i = this.next[k]++ % this.capacity[k], at = i * STRIDE, a = this.state[k], mesh = this.meshes[k];
      if (i < this.used[k] && !this.live[k].has(i)) again = true;
      this.used[k] = Math.max(this.used[k], i + 1);
      this.forget(k * 65536 + i);
      v.set(c.x, c.y, c.z).applyQuaternion(turn);
      a[at] = spec.center[0] + v.x; a[at + 1] = spec.center[1] + v.y; a[at + 2] = spec.center[2] + v.z;
      if (job.porch) {
        // The steel splits the cover towards the nearest open edge. Clear
        // the entire deck before reaching head height, including the corners
        // of a tumbling stone. Then gravity and the ordinary pile take over.
        const { deck, stop } = job.porch;
        const local = toLocal(stop, [a[at], a[at + 1], a[at + 2]]);
        const x = local[0] - deck.at[0], z = local[2] - deck.at[2];
        const side = deck.half[0] - Math.abs(x), front = deck.half[2] - z;
        const radius = Math.hypot(c.w, c.h, c.d) / 2, across = side < front;
        const speed = Math.max(0.6, (Math.min(side, front) + radius + 0.52) / 0.29) + r() * 1.4;
        const dx = across ? (x < 0 ? -speed : speed) : (r() - 0.5) * 2.4, dz = across ? r() * 1.8 : speed;
        a[at + 3] = stop.r[0] * dx + stop.r[6] * dz;
        a[at + 4] = -5.6 - 2.9 * r();
        a[at + 5] = stop.r[2] * dx + stop.r[8] * dz;
      } else if (from) {
        const dx = a[at] - from[0], dy = a[at + 1] - from[1], dz = a[at + 2] - from[2], d = Math.hypot(dx, dy, dz) + 0.35, blow = Math.min(force / 40, 9) / (c.heavy * d) + 0.5;
        a[at + 3] = (push[0] / (force || 1)) * blow * (0.6 + r() * 0.8) + (dx / d) * blow * 0.35; a[at + 4] = (push[1] / (force || 1)) * blow * 0.6 + r() * 1.4 / c.heavy; a[at + 5] = (push[2] / (force || 1)) * blow * (0.6 + r() * 0.8) + (dz / d) * blow * 0.35;
      } else { a[at + 3] = lx + tz * -v.y * 0.5; a[at + 4] = job.falling ? -3.5 : -0.4; a[at + 5] = lz + tx * v.y * 0.5; }
      // Shapes are thin along z and boards long along y, in walls and floors alike.
      let sx = c.w, sy = flat ? c.d : c.h, sz = flat ? c.h : c.d;
      q.copy(turn);
      if (flat) q.multiply(q2.set(Math.SQRT1_2, 0, 0, Math.SQRT1_2));
      let spin = c.spin;
      if (c.shape === 'board' && sx > sy) { spin += Math.PI / 2; [sx, sy] = [sy, sx]; }
      if (spin) q.multiply(q2.set(0, 0, Math.sin(spin / 2), Math.cos(spin / 2)));
      a[at + 6] = q.x; a[at + 7] = q.y; a[at + 8] = q.z; a[at + 9] = q.w;
      const loose = job.porch ? 8 : from ? 7 / c.heavy : 1.1;
      a[at + 10] = tx + (r() - 0.5) * loose; a[at + 11] = ty + (r() - 0.5) * loose; a[at + 12] = tz + (r() - 0.5) * loose;
      a[at + 13] = sx; a[at + 14] = sy; a[at + 15] = sz; a[at + 16] = ground; a[at + 17] = c.heavy; a[at + 18] = a[at + 19] = 0; a[at + 25] = lid;
      const look = mesh.geometry.attributes.look.array as Float32Array, size = mesh.geometry.attributes.size.array as Float32Array;
      look[i * 4] = c.tint[0]; look[i * 4 + 1] = c.tint[1]; look[i * 4 + 2] = c.tint[2]; look[i * 4 + 3] = drawnLayer(c.layer);
      size[i * 3] = sx; size[i * 3 + 1] = sy; size[i * 3 + 2] = sz;
      this.appearance[k] = true;
      this.live[k].add(i); this.slabsOf[k][i] = spec.slabs;
      this.write(k, i);
    }
    // What lay on those that were used again has to be asked soon.
    if (again) this.hurry = this.used.reduce((n, u) => n + u, 0);
    return chunks.length;
  }

  private write(k: number, i: number) {
    const a = this.state[k], at = i * STRIDE, e = this.meshes[k].instanceMatrix.array as Float32Array, o = i * 16;
    const x = a[at + 6], y = a[at + 7], z = a[at + 8], w = a[at + 9], sx = a[at + 13], sy = a[at + 14], sz = a[at + 15];
    e[o] = (1 - 2 * (y * y + z * z)) * sx; e[o + 1] = 2 * (x * y + z * w) * sx; e[o + 2] = 2 * (x * z - y * w) * sx; e[o + 3] = 0;
    e[o + 4] = 2 * (x * y - z * w) * sy; e[o + 5] = (1 - 2 * (x * x + z * z)) * sy; e[o + 6] = 2 * (y * z + x * w) * sy; e[o + 7] = 0;
    e[o + 8] = 2 * (x * z + y * w) * sz; e[o + 9] = 2 * (y * z - x * w) * sz; e[o + 10] = (1 - 2 * (x * x + y * y)) * sz; e[o + 11] = 0;
    e[o + 12] = a[at]; e[o + 13] = a[at + 1]; e[o + 14] = a[at + 2]; e[o + 15] = 1;
    if (this.meshes[k].count <= i) this.meshes[k].count = i + 1;
  }

  /** Takes every piece away, for a checkpoint. */
  clear() {
    this.queue.length = this.soon.length = 0; for (const m of [this.riders, this.rides, this.left, this.was, this.laid, this.here, this.beside]) m.clear(); this.cells.clear(); this.dropped.clear(); this.puffLive = 0; this.sweep = this.hurry = 0;
    this.meshes.forEach((m, k) => { m.count = 0; this.next[k] = this.used[k] = 0; this.live[k].clear(); });
  }

  update(dt: number) {
    let budget = this.limit.perFrame;
    for (const job of this.queue) job.delay -= dt;
    // Until they are there one looks through a hole in the air.
    if (this.queue[0]?.falling) budget *= 2;
    while (this.queue.length && this.queue[0].delay <= 0 && budget > 0) {
      const job = this.queue.shift()!;
      budget -= this.release(job);
      job.reveal?.();
    }
    // As long as the picture before, up to a tenth of a second. Cut at a thirtieth, everything fell at half its speed on a slow machine and seemed to float.
    const step = Math.min(dt, 0.1);
    this.probes = this.limit.perFrame;
    this.loud.length = 0;
    if (this.bed) this.carry(this.bed, step);
    this.undermined();
    for (let k = 0; k < MESHES.length; k++) {
      const mesh = this.meshes[k], [least, most] = this.carried[k];
      if (most >= 0) { mesh.instanceMatrix.addUpdateRange(least * 16, (most - least + 1) * 16); mesh.instanceMatrix.needsUpdate = true; this.carried[k][0] = Infinity; this.carried[k][1] = -1; }
      if (!this.live[k].size) continue;
      if (this.appearance[k]) {
        mesh.geometry.attributes.look.needsUpdate = mesh.geometry.attributes.size.needsUpdate = true;
        this.appearance[k] = false;
      }
      const a = this.state[k], light = MESHES[k].name === 'flake' || MESHES[k].name === 'shard', slow = Math.exp(-(light ? 0.5 : 0.08) * step);
      let first = this.capacity[k], last = 0;
      for (const i of this.live[k]) {
        const at = i * STRIDE;
        if (i < first) first = i;
        if (i > last) last = i;
        if (a[at + 19] > 0) { if (this.topple(a, at, step)) { this.live[k].delete(i); this.left.delete(k * 65536 + i); this.tipped(k, i); } this.write(k, i); continue; }
        a[at + 4] -= 9.81 * step;
        a[at + 3] *= slow; a[at + 5] *= slow;
        a[at] += a[at + 3] * step; a[at + 1] += a[at + 4] * step; a[at + 2] += a[at + 5] * step;
        // Turn by the spin.
        const wx = a[at + 10] * step * 0.5, wy = a[at + 11] * step * 0.5, wz = a[at + 12] * step * 0.5, x = a[at + 6], y = a[at + 7], z = a[at + 8], w = a[at + 9];
        a[at + 6] += wx * w + wy * z - wz * y; a[at + 7] += wy * w + wz * x - wx * z; a[at + 8] += wz * w + wx * y - wy * x; a[at + 9] -= wx * x + wy * y + wz * z;
        const l = 1 / Math.hypot(a[at + 6], a[at + 7], a[at + 8], a[at + 9]);
        for (let n = 6; n < 10; n++) a[at + n] *= l;
        // It touches down with its lowest corner, not with its middle.
        const tall = this.tall(a, at);
        if (a[at + 4] > 0 && a[at + 1] + tall > a[at + 25]) { a[at + 1] = Math.min(a[at + 1], Math.max(a[at + 25] - tall, a[at + 1] - a[at + 4] * step)); a[at + 4] = 0; }
        const low = a[at + 1] - tall;
        // High above everything known there is nothing to ask.
        if (a[at + 4] < 0 && low < a[at + 16] + 3) {
          // Only what was under it a moment ago can stop it. The edge of the roof above a falling wall is not its floor.
          const spot = this.spot(a[at], a[at + 2], low - a[at + 4] * step + 0.06, this.slabsOf[k][i], this.left.size ? this.left.get(k * 65536 + i) : undefined), floor = spot.ground + spot.pile;
          a[at + 16] = spot.ground;
          if (low >= floor) { this.write(k, i); continue; }
          // A ledge under the centre of a cell can miss a small chip near its edge.
          // Check the chip's own position before it starts tipping in midair.
          if (this.bed && this.probes > 0 && !spot.pile && Math.max(a[at + 13], a[at + 14], a[at + 15]) < CELL) {
            this.probes--;
            const under = this.floorAt([a[at], floor + 0.3, a[at + 2]], this.slabsOf[k][i]);
            if (under < floor - 0.2) { this.write(k, i); continue; }
          }
          const speed = -a[at + 4], kg = a[at + 13] * a[at + 14] * a[at + 15] * DENSITY[MESHES[k].name];
          a[at + 1] = Math.max(a[at + 1], floor + tall);
          if (speed > 2.5 && kg > 6 && this.loud.length < 64) this.loud.push({ k: MESHES[k].name, at: [a[at], floor, a[at + 2]], kg, speed });
          const on = this.keep.length ? this.rolls(a, at, floor) : null;
          if (on) {
            const goes = Math.max(1.9, a[at + 3] * on[0] + a[at + 5] * on[1]);
            a[at + 3] = on[0] * goes; a[at + 5] = on[1] * goes; a[at + 4] = Math.min(1.1, 0.7 + speed * 0.06);
            // It tumbles the way it goes.
            a[at + 10] = on[1] * 5; a[at + 12] = -on[0] * 5; a[at + 11] *= 0.5;
            this.write(k, i); continue;
          }
          if (speed > 2.6 && a[at + 18] < 2) {
            a[at + 18]++; a[at + 4] = speed * (0.08 + 0.1 / a[at + 17]); a[at + 3] *= 0.6; a[at + 5] *= 0.6;
            // The end that hit is held, the rest goes on: it begins to turn over.
            for (let n = 10; n < 13; n++) a[at + n] *= 0.7;
            a[at + 10] += a[at + 5] * 0.5; a[at + 12] -= a[at + 3] * 0.5;
          } else {
            this.settle(a, at, this.slabsOf[k][i], k * 65536 + i);
            if (spot.piece >= 0 && a[at + 19] > 0 && this.was.has(spot.piece)) this.board(this.bed!, spot.piece, k * 65536 + i);
          }
        }
        this.write(k, i);
      }
      // Upload the dirty interval in one operation, including slots which
      // came to rest on this frame. Gaps contain their unchanged matrices.
      mesh.instanceMatrix.addUpdateRange(first * 16, (last - first + 1) * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.report();
    this.updatePuffs(dt);
  }

  /** Dust and noise of the heaviest landings in this picture. */
  private report() {
    if (!this.loud.length) return;
    this.loud.sort((a, b) => b.kg * b.speed - a.kg * a.speed);
    for (let i = 0; i < Math.min(5, this.loud.length); i++) {
      const { k, at, kg, speed } = this.loud[i];
      for (const hear of knocks) hear(SOUND[k], at, kg, speed);
      if (i < 2 && kg > 14) this.puff([at[0], at[1] + 0.15, at[2]], Math.min(1.3, 0.35 + kg * 0.008), Math.random, k === 'board' ? [0.46, 0.4, 0.32] : k === 'brick' || k === 'courses' ? [0.5, 0.38, 0.31] : [0.56, 0.535, 0.49], 1, 0.7);
    }
  }

  /** The surface under a point. Asks the world only once for each cell and storey. */
  private spot(x: number, z: number, y: number, slabs: readonly Slab[], skip = -2): Spot {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), id = (cx * 73856093) ^ (cz * 19349663);
    let list = this.cells.get(id), best: Spot | null = null;
    if (list) for (const s of list) if (s.ground <= y && s.piece !== skip && (!best || s.ground > best.ground)) best = s;
    if (best && (y <= best.seen || this.probes <= 0)) return best;
    this.probes--;
    // In the middle of the cell, so that whoever asks first does not matter.
    const mx = (cx + 0.5) * CELL, mz = (cz + 0.5) * CELL, found = this.floorAt([mx, y + 0.2, mz], slabs, skip), piece = this.on, ground = Number.isFinite(found) ? found : this.world().groundHeight(mx, mz);
    if (best && best.piece === piece && Math.abs(best.ground - ground) < 0.1) { best.seen = y; return best; }
    const made: Spot = { ground, pile: 0, seen: y, by: [], piece };
    if (piece >= 0) { let ids = this.laid.get(piece); if (!ids) this.laid.set(piece, (ids = new Set())); ids.add(id); }
    if (!list) this.cells.set(id, (list = []));
    list.push(made);
    return made;
  }

  /**
   * Edges over which somebody is pulled up by the hand. There nothing comes to rest: two people kneel and climb on that floor, and rubble is only a
   * picture, so they stood in it to the shins. What lands there rolls on, over the edge or further in.
   */
  keep: readonly Clear[] = [];
  /** Which way it rolls on, or null where it may lie. */
  private rolls(a: Float32Array, at: number, floor: number): [x: number, z: number] | null {
    for (const { edge: e, out, in: back } of this.keep) {
      const x = a[at] - e.a[0], z = a[at + 2] - e.a[2], u = x * e.tx + z * e.tz, off = x * e.ox + z * e.oz, r = Math.hypot(a[at + 13], a[at + 14], a[at + 15]) / 2;
      // On something that lies over the edge, a bridge: off its nearer side. Rolled outwards it stopped on the planks, a step before the lip.
      const over = this.bed && off < 3.2 + r && off > -back - r && u > -out - r && u < e.length + out + r && Math.abs(floor - e.a[1] - e.ty * u) < 1.2 ? this.bed.under(a[at], a[at + 2], floor + 0.1).piece : -1;
      if (over >= 0) for (let d = 0.3; d < 5; d += 0.3) for (const way of [1, -1]) if (this.bed!.under(a[at] + e.tx * way * d, a[at + 2] + e.tz * way * d, floor + 0.3).piece !== over) return [e.tx * way, e.tz * way];
      if (u < -out - r || u > e.length + out + r || off > out + r || off < -back - r || Math.abs(floor - e.a[1] - e.ty * u) > 1.2) continue;
      const way = off < -0.6 * out ? -1 : 1;
      return [e.ox * way, e.oz * way];
    }
    return null;
  }

  /** Half the height a piece takes up as it is turned now. */
  private tall(a: Float32Array, at: number, o = 6) {
    const x = a[at + o], y = a[at + o + 1], z = a[at + o + 2], w = a[at + o + 3];
    return 0.5 * (Math.abs(2 * (x * y + z * w)) * a[at + 13] + Math.abs(1 - 2 * (x * x + z * z)) * a[at + 14] + Math.abs(2 * (y * z - x * w)) * a[at + 15]);
  }

  /** How high the ground or the rubble reaches there, for something at height y. A step of a foot is still in reach. */
  private top(x: number, z: number, y: number, slabs: readonly Slab[]) { const s = this.spot(x, z, y + 0.35, slabs); return s.ground + s.pile; }

  /** How something is carried along one line through its middle: height there and slope. It lies on the two points that hold it on either side. */
  private bear(x: number, z: number, y: number, ux: number, uz: number, reach: number, slabs: readonly Slab[], out: [height: number, slope: number]) {
    const h0 = this.top(x, z, y, slabs), lift = h0 + 0.25 + reach * 0.8;
    out[0] = h0; out[1] = 0;
    if (reach < CELL * 0.6) return;
    const n = Math.min(5, Math.ceil(reach / CELL)), part = reach / n, h = this.line;
    for (let i = -n; i <= n; i++) h[i + n] = i ? this.top(x + ux * part * i, z + uz * part * i, lift, slabs) : h0;
    let held = false;
    for (let i = -n; i < 0; i++) for (let j = 1; j <= n; j++) {
      const slope = (h[j + n] - h[i + n]) / ((j - i) * part), middle = h[i + n] - slope * i * part;
      if (middle > out[0] - 1e-4) { out[0] = middle; out[1] = slope; held = true; }
    }
    // Balanced on one point it tips to the lower side until something there stops it.
    if (!held) {
      let left = -Infinity, right = -Infinity;
      for (let i = 1; i <= n; i++) { left = Math.max(left, (h[n - i] - h0) / (i * part)); right = Math.max(right, (h[n + i] - h0) / (i * part)); }
      out[1] = left < right ? -left : right;
      if (left < right) out[1] = -left;
    }
    out[1] = Math.max(-1.3, Math.min(1.3, out[1]));
  }
  private readonly line = new Float64Array(11);
  private readonly along: [number, number] = [0, 0];
  private readonly across: [number, number] = [0, 0];

  /** Finds how a piece will lie, and lets it topple there. What it adds to the pile counts from now on. */
  private settle(a: Float32Array, at: number, slabs: readonly Slab[], id: number) {
    const { q, u, v, w, n } = this, size = [a[at + 13], a[at + 14], a[at + 15]], thin = size.indexOf(Math.min(...size)), long = size.indexOf(Math.max(...size)) === thin ? (thin + 1) % 3 : size.indexOf(Math.max(...size)), mid = 3 - thin - long;
    if (size[long] < 0.13) {
      // Crumbs stay as they fall.
      a[at + 20] = a[at + 6]; a[at + 21] = a[at + 7]; a[at + 22] = a[at + 8]; a[at + 23] = a[at + 9]; a[at + 24] = this.top(a[at], a[at + 2], a[at + 1], slabs) + this.tall(a, at) * 0.8; a[at + 19] = 1.6;
      a[at + 3] *= 0.3; a[at + 5] *= 0.3;
      return;
    }
    q.set(a[at + 6], a[at + 7], a[at + 8], a[at + 9]);
    u.set(long === 0 ? 1 : 0, long === 1 ? 1 : 0, long === 2 ? 1 : 0).applyQuaternion(q);
    const seed = Math.sin(at * 12.9898 + a[at]) * 43758.5453, dice = seed - Math.floor(seed);
    if (Math.hypot(u.x, u.z) < 0.15) u.set(Math.cos(dice * 6.28), 0, Math.sin(dice * 6.28));
    u.y = 0; u.normalize();
    const vx = -u.z, vz = u.x, L = size[long] / 2, M = size[mid] / 2, y = a[at + 1];
    // Rubble does not stand in towers: something small slides down the side of a steep heap first.
    if (L < 0.5) {
      const here = this.top(a[at], a[at + 2], y, slabs); let low = here, sx = 0, sz = 0;
      for (const [dx, dz] of NEAR) { const h = this.top(a[at] + dx * CELL, a[at + 2] + dz * CELL, here + 0.3, slabs); if (h < low - 0.1) { low = h; sx = dx; sz = dz; } }
      if ((sx || sz) && a[at + 18] < 6) { a[at + 3] = sx * 1.6; a[at + 5] = sz * 1.6; a[at + 4] = -0.4; a[at + 18]++; a[at + 1] += 0.02; a[at + 10] = sz * 5; a[at + 12] = -sx * 5; return; }
    }
    this.bear(a[at], a[at + 2], y, u.x, u.z, L * 0.96, slabs, this.along);
    this.bear(a[at], a[at + 2], y, vx, vz, M * 0.96, slabs, this.across);
    const height = Math.max(this.along[0], this.across[0]), kind = MESHES[id >> 16].name, stone = kind === 'rough' || kind === 'slab', other = (dice * 31.7) % 1, rough = stone && L < 0.45 ? 0.75 : L < 0.6 ? 0.22 : 0.05, su = this.along[1] + (dice - 0.5) * rough, sv = this.across[1] + (((dice * 7.3) % 1) - 0.5) * rough;
    // Its own axes when it lies: along, up and across.
    u.set(u.x, su, u.z).normalize(); w.set(vx, sv, vz); n.crossVectors(w, u).normalize(); if (n.y < 0) n.negate(); w.crossVectors(u, n);
    // Whichever of its two faces is nearer goes down. A lump of stone rolls on, and as often as not its broken side is up.
    v.set(thin === 0 ? 1 : 0, thin === 1 ? 1 : 0, thin === 2 ? 1 : 0).applyQuaternion(q);
    if (v.dot(n) < 0 !== (stone && other < 0.4)) { n.negate(); w.negate(); }
    const axes: THREE.Vector3[] = []; axes[long] = u; axes[thin] = n; axes[mid] = w;
    // Three axes in this order must be right-handed, or the piece would be turned inside out.
    if (this.s.crossVectors(axes[0], axes[1]).dot(axes[2]) < 0) w.negate();
    this.q2.setFromRotationMatrix(this.m.makeBasis(axes[0], axes[1], axes[2]));
    if (this.q2.dot(q) < 0) this.q2.set(-this.q2.x, -this.q2.y, -this.q2.z, -this.q2.w);
    a[at + 20] = this.q2.x; a[at + 21] = this.q2.y; a[at + 22] = this.q2.z; a[at + 23] = this.q2.w;
    a[at + 24] = height + size[thin] / 2; a[at + 19] = 0.001;
    a[at + 3] *= 0.4; a[at + 5] *= 0.4;
    this.heap(a[at], a[at + 2], u.x, u.z, L, M, height, size[0] * size[1] * size[2], slabs, id);
  }

  /** The places a piece covers, as `heap` counts them. */
  private under(a: Float32Array, at: number, slabs: readonly Slab[], each: (s: Spot) => void) {
    const x = a[at + 6], y = a[at + 7], z = a[at + 8], w = a[at + 9], y0 = a[at + 1] + 0.1;
    // Use the two longest projected axes. Strict comparisons retain
    // the original axis order on ties, including which cell is seen first.
    const a0 = a[at + 13], a1 = a[at + 14], a2 = a[at + 15];
    let ux = (1 - 2 * (y * y + z * z)) * a0, uz = 2 * (x * z - y * w) * a0;
    let vx = 2 * (x * y - z * w) * a1, vz = 2 * (y * z + x * w) * a1;
    const tx = 2 * (x * z + y * w) * a2, tz = (1 - 2 * (x * x + y * y)) * a2;
    let u = Math.hypot(ux, uz), v = Math.hypot(vx, vz);
    const third = Math.hypot(tx, tz);
    if (v > u) {
      [ux, vx] = [vx, ux]; [uz, vz] = [vz, uz]; [u, v] = [v, u];
    }
    if (third > u) {
      vx = ux; vz = uz; v = u;
      ux = tx; uz = tz; u = third;
    } else if (third > v) {
      vx = tx; vz = tz; v = third;
    }
    const nu = Math.max(1, Math.ceil(u / CELL)), nv = Math.max(1, Math.ceil(v / CELL));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const s = i / nu - 0.5, t = j / nv - 0.5;
      each(this.spot(a[at] + ux * s + vx * t, a[at + 2] + uz * s + vz * t, y0, slabs));
    }
  }

  /** Whether something still lies under a resting piece. When many fall, old ones are used again elsewhere, and what lay on them would stay in the air. */
  private held(k: number, i: number): boolean {
    const a = this.state[k], at = i * STRIDE, me = k * 65536 + i, low = a[at + 1] - this.tall(a, at), near = Math.max(a[at + 13], a[at + 14], a[at + 15]) / 2;
    if (Math.max(a[at + 13], a[at + 14], a[at + 15]) < 0.13 || low < a[at + 16] + 0.1) return true;
    let yes = false; const spots: Spot[] = [];
    this.under(a, at, this.slabsOf[k][i], (s) => {
      if (yes) return;
      if (s.by.length >= MANY || low < s.ground + 0.1) { yes = true; return; }
      spots.push(s);
      for (const id of s.by) if (id !== me && this.reaches(id, a[at], a[at + 2], near) > low - 0.1 && this.state[id >> 16][(id & 65535) * STRIDE + 1] < a[at + 1]) { yes = true; return; }
    });
    // The heap there is only as high as what is left of it.
    if (!yes) for (const s of spots) { s.by = s.by.filter((id) => id !== me && this.reaches(id, a[at], a[at + 2], near) > -Infinity); s.pile = Math.max(0, ...s.by.map((id) => this.reaches(id, a[at], a[at + 2], near) - s.ground)); }
    return yes;
  }
  /** Upper end of a piece that rests near a point. One that was used again lies somewhere else, or still falls. */
  private reaches(id: number, x: number, z: number, near: number): number {
    const k = id >> 16, i = id & 65535, a = this.state[k], at = i * STRIDE;
    return this.live[k].has(i) || Math.hypot(a[at] - x, a[at + 2] - z) > near + Math.max(a[at + 13], a[at + 14], a[at + 15]) / 2 ? -Infinity : a[at + 1] + this.tall(a, at);
  }

  /** Spreads a volume over what a piece covers. Whatever gets steeper than rubble can stand runs down, off the roof of a car as well. */
  private heap(x: number, z: number, ux: number, uz: number, L: number, M: number, height: number, volume: number, slabs: readonly Slab[], id: number) {
    const nu = Math.max(1, Math.round((2 * L) / CELL)), nv = Math.max(1, Math.round((2 * M) / CELL)), each = (volume / (nu * nv * CELL * CELL)) * 1.7, l = Math.hypot(ux, uz) || 1, ax = ux / l, az = uz / l;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const s = ((i + 0.5) / nu - 0.5) * 2 * L, t = ((j + 0.5) / nv - 0.5) * 2 * M;
      let cx = x + ax * s - az * t, cz = z + az * s + ax * t, more = each, y = height + 0.3 + L;
      const by = this.spot(cx, cz, y + 0.35, slabs).by; if (by.length < MANY && !by.includes(id)) by.push(id);
      for (let n = 0; n < 6; n++) {
        const here = this.spot(cx, cz, y + 0.35, slabs), h = here.ground + here.pile + more; let low = h, dx = 0, dz = 0;
        for (const [ex, ez] of NEAR) { const o = this.top(cx + ex * CELL, cz + ez * CELL, h, slabs); if (o < low) { low = o; dx = ex; dz = ez; } }
        const spill = Math.min(here.pile + more, h - low > 0.28 ? (h - low - 0.28) / 2 : 0);
        here.pile += more - spill;
        if (spill < 0.01) break;
        cx += dx * CELL; cz += dz * CELL; more = spill; y = h;
      }
    }
  }

  private forget(id: number) {
    this.left.delete(id);
    const piece = this.rides.get(id);
    if (piece === undefined) return;
    this.rides.delete(id); this.riders.get(piece)?.delete(id);
  }
  /** From now on it goes where the moving piece under it goes. */
  private board(bed: Bed, piece: number, id: number, known: { face: Face; top: number } | null = null) {
    const a = this.state[id >> 16], at = (id & 65535) * STRIDE, found = known ?? bed.face(piece, [a[at], Math.max(a[at + 1] + 0.05, a[at + 16] + 0.35), a[at + 2]]);
    if (!found) return false;
    const long = Math.max(a[at + 13], a[at + 14], a[at + 15]), dice = Math.sin(id * 12.9898) * 43758.5453;
    let list = this.riders.get(piece);
    if (!list) this.riders.set(piece, (list = new Map()));
    // What is small slides first, and a large slab holds on longest. Cosines of 25 to 40 degrees.
    list.set(id, { face: found.face, away: [0, 0, 0], grip: 0.906 - 0.09 * Math.min(1, long) - 0.05 * (dice - Math.floor(dice)), last: [0, 0, 0], sinks: a[at + 16] - found.top > 0.08 ? Math.min(0.4, a[at + 16] - found.top) : 0, hollow: -1 - Math.max(0, found.top - a[at + 16]) });
    this.rides.set(id, piece);
    return true;
  }
  /**
   * How far something small stands over the floor with nothing under it. A heap is counted by its height only, so a crumb may lie in the lee of a slab as if it
   * lay on it. In a heap at rest nobody sees that. Once the floor tips it stands in the air, so the first jolt shakes it down. Asked of the stones that lie there,
   * once it has stopped tipping over: the lists of the cells are cut off where many lie. So many are asked in one picture, the others in the next.
   */
  private hollow(id: number, rise: number, list: Map<number, Rider>) {
    const a = this.state[id >> 16], at = (id & 65535) * STRIDE, long = Math.max(a[at + 13], a[at + 14], a[at + 15]), low = a[at + 1] - this.tall(a, at), gap = low - a[at + 16] - rise;
    if (long < 0.13 || long > 0.45 || gap < 0.12 || gap > 0.6) return 0;
    if (this.looks-- <= 0) return -1 - rise;
    // On a stone whose middle is lower and that is really under it, measured along the stone's own sides. Beside its end it does not count.
    for (const o of list.keys()) {
      const b = this.state[o >> 16], bt = (o & 65535) * STRIDE, dx = a[at] - b[bt], dy = low - b[bt + 1], dz = a[at + 2] - b[bt + 2], reach = Math.max(b[bt + 13], b[bt + 14], b[bt + 15]) + long;
      if (dy <= 0 || dy > reach || dx * dx + dz * dz > reach * reach || o === id) continue;
      const x = b[bt + 6], y = b[bt + 7], z = b[bt + 8], w = b[bt + 9];
      const inside = (ax: number, ay: number, az: number, side: number) => Math.abs(dx * ax + dy * ay + dz * az) < side / 2 + 0.1 * ay * ay + (long / 4) * (1 - ay * ay);
      if (inside(1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), b[bt + 13]) && inside(2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), b[bt + 14]) && inside(2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), b[bt + 15])) return 0;
    }
    return gap;
  }
  /** It has lost its floor: with the speed it had, turning, and from now on it only falls. */
  private drop(bed: Bed | null, piece: number, id: number, speed: Vec3, spin: Vec3) {
    const k = id >> 16, i = id & 65535, a = this.state[k], at = i * STRIDE, loose = 1.6 / (0.4 + Math.max(a[at + 13], a[at + 14], a[at + 15])), r = (n: number) => { const s = Math.sin((id + n * 977) * 78.233) * 43758.5453; return (s - Math.floor(s) - 0.5) * loose; };
    this.forget(id);
    for (let n = 0; n < 3; n++) { a[at + 3 + n] = speed[n]; a[at + 10 + n] = spin[n] + r(n); }
    a[at + 18] = a[at + 19] = 0; a[at + 25] = Infinity;
    if (bed?.there(piece)) this.left.set(id, piece);
    this.live[k].add(i);
  }
  /**
   * Rubble goes with the floor it lies on. Once that is steep it slides, small pieces first, and over the edge it falls. Where the floor is
   * gone from one picture to the next, it falls at once and keeps the speed it had. Looked for one by one in its turn, all of it hung in the sky for two
   * seconds after a wing had gone.
   */
  private carry(bed: Bed, dt: number) {
    this.looks = 40;
    for (let piece = 0; piece < bed.count; piece++) {
      const there = bed.there(piece), list = this.riders.get(piece), before = this.was.get(piece);
      if (!there) {
        if (!before && !list?.size && !this.here.has(piece)) continue;
        // It broke where it stood, without ever having moved: only now is it known what lay on it.
        if (!before && this.here.has(piece)) this.adopt(bed, piece);
        this.here.delete(piece); this.beside.delete(piece); this.was.delete(piece); this.lift(piece);
        // Away with the piece, and nothing to tell how fast it was: the last speed of each is known.
        for (const [id, rider] of this.riders.get(piece) ?? []) this.drop(null, piece, id, rider.last, [0, 0, 0]);
        continue;
      }
      this.here.add(piece);
      // It has stopped, and what still slides on it or lies too steep slides on.
      if (!bed.moving(piece) && !(before && list && this.restless(bed, piece, list))) {
        if (before) { this.was.delete(piece); this.beside.delete(piece); this.lift(piece); if (list) for (const rider of list.values()) rider.last = [0, 0, 0]; }
        continue;
      }
      const now = bed.pose(piece);
      this.was.set(piece, now);
      if (!before) { this.adopt(bed, piece); continue; }
      if (this.stale <= 0) {
        this.lift(piece);
        // What lies half on it, or against it, has to be asked again and again while it goes away.
        if (this.soon.length < this.limit.sweep) for (const id of this.beside.get(piece) ?? []) this.soon.push(id);
      }
      if (dt <= 0) continue;
      // What has slid off it already never falls slower than the floor it lay on.
      for (const [id, from] of this.left) {
        if (from !== piece) continue;
        const a = this.state[id >> 16], at = (id & 65535) * STRIDE, place: Vec3 = [a[at], a[at + 1], a[at + 2]], down = (toWorld(now, toLocal(before, place))[1] - place[1]) / dt;
        if (down < -4 && down > -60 && a[at + 4] > down) a[at + 4] = down;
      }
      if (!list?.size) continue;
      // How it has turned since the last picture, as a rotation and as a speed.
      const p = before.r, r = now.r, m = this.m, turn = this.q2;
      const t = (i: number, j: number) => r[i] * p[j] + r[i + 3] * p[j + 3] + r[i + 6] * p[j + 6];
      turn.setFromRotationMatrix(m.set(t(0, 0), t(0, 1), t(0, 2), 0, t(1, 0), t(1, 1), t(1, 2), 0, t(2, 0), t(2, 1), t(2, 2), 0, 0, 0, 0, 1)).normalize();
      if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
      const spin: Vec3 = [(turn.x * 2) / dt, (turn.y * 2) / dt, (turn.z * 2) / dt], normals = new Map<number, Vec3>();
      // Keep the transform order of toWorld(now, toLocal(before, from)).
      // The destination is borrowed until this fragment has been written.
      const to: Vec3 = [0, 0, 0];
      for (const [id, rider] of list) {
        const k = id >> 16, i = id & 65535, a = this.state[k], at = i * STRIDE, { face, away, last: speed } = rider;
        const x = a[at] - before.p[0], y = a[at + 1] - before.p[1], z = a[at + 2] - before.p[2], height = a[at + 1];
        const u = p[0] * x + p[1] * y + p[2] * z, v = p[3] * x + p[4] * y + p[5] * z, w = p[6] * x + p[7] * y + p[8] * z;
        for (let j = 0; j < 3; j++) {
          to[j] = r[j] * u + r[j + 3] * v + r[j + 6] * w + now.p[j];
          speed[j] = (to[j] - a[at + j]) / dt;
        }
        // Set back to its beginning, not moved.
        if (speed[0] ** 2 + speed[1] ** 2 + speed[2] ** 2 > 3600) { this.drop(bed, piece, id, [0, 0, 0], [0, 0, 0]); continue; }
        const key = face.block * 8 + face.axis * 2 + (face.sign > 0 ? 1 : 0);
        let n = normals.get(key);
        if (!n) normals.set(key, (n = bed.normal(piece, face)));
        // However fast the floor goes down, what lies on it goes down with it. Left to fall by itself it hung in the sky over a wing that was long gone.
        if (n[1] < 0.5) { this.drop(bed, piece, id, [speed[0] + away[0], speed[1] + away[1], speed[2] + away[2]], spin); continue; }
        const slides = Math.sqrt(away[0] ** 2 + away[1] ** 2 + away[2] ** 2);
        if (n[1] < rider.grip || slides > 0.05) {
          const rub = slides > 0.01 ? Math.min(1, (9.81 * 0.42 * n[1] * dt) / slides) : 0;
          for (let j = 0; j < 3; j++) away[j] += 9.81 * dt * (n[1] * n[j] - (j === 1 ? 1 : 0)) - away[j] * rub;
          // Along the floor, whichever way that has turned meanwhile.
          const off = away[0] * n[0] + away[1] * n[1] + away[2] * n[2];
          for (let j = 0; j < 3; j++) { away[j] -= off * n[j]; to[j] += away[j] * dt; }
        } else away[0] = away[1] = away[2] = 0;
        // The moving floor is seldom exactly as high as the one of the house that it took the place of.
        if (rider.sinks > 0) { const down = Math.min(rider.sinks, 2.5 * dt); rider.sinks -= down; to[1] -= down; }
        if (rider.hollow < 0 && !(a[at + 19] > 0)) rider.hollow = this.hollow(id, -1 - rider.hollow, list);
        if (rider.hollow > 0) { const down = Math.min(rider.hollow, 2.5 * dt); rider.hollow -= down; to[1] -= down; a[at + 16] += down; }
        a[at] = to[0]; a[at + 1] = to[1]; a[at + 2] = to[2]; a[at + 16] += to[1] - height; a[at + 24] += to[1] - height;
        for (const o of [6, 20]) {
          const q = this.q.set(a[at + o], a[at + o + 1], a[at + o + 2], a[at + o + 3]).premultiply(turn).normalize();
          a[at + o] = q.x; a[at + o + 1] = q.y; a[at + o + 2] = q.z; a[at + o + 3] = q.w;
        }
        // Over a seam between two blocks of one floor it slides on.
        const next = !bed.over(piece, face, to, now) ? bed.face(piece, [to[0], to[1] + 0.25, to[2]]) : undefined;
        if (next && next.top > to[1] - 0.4) rider.face = next.face;
        else if (next !== undefined) this.drop(bed, piece, id, [speed[0] + away[0], speed[1] + away[1], speed[2] + away[2]], spin);
        if (this.live[k].has(i)) continue;
        this.write(k, i);
        const range = this.carried[k]; range[0] = Math.min(range[0], i); range[1] = Math.max(range[1], i);
      }
    }
    this.stale = this.stale <= 0 ? 0.1 : this.stale - dt;
  }
  /** It has come to lie on something that moves. If it tipped over an edge while doing so there is nothing under it, and it falls on. */
  private tipped(k: number, i: number) {
    const id = k * 65536 + i, piece = this.rides.get(id);
    if (piece === undefined || !this.bed) return;
    const a = this.state[k], at = i * STRIDE, y = a[at + 1], tall = this.tall(a, at), found = this.bed.face(piece, [a[at], y + 0.1, a[at + 2]]);
    if (!found || found.top < y - tall - 0.25) this.drop(this.bed, piece, id, this.riders.get(piece)!.get(id)!.last, [0, 0, 0]);
  }
  /** Whether anything on a piece still slides, or is about to. */
  private restless(bed: Bed, piece: number, list: Map<number, Rider>) {
    for (const { face, away, grip } of list.values()) if (Math.hypot(...away) > 0.05 || bed.normal(piece, face)[1] < grip) return true;
    return false;
  }
  /** Nothing is known any more about a floor that has moved. */
  private lift(piece: number) {
    const ids = this.laid.get(piece);
    if (!ids) return;
    for (const id of ids) { const left = this.cells.get(id)?.filter((s) => s.piece !== piece); if (left?.length) this.cells.set(id, left); else this.cells.delete(id); }
    ids.clear();
  }
  /** A piece begins to move: whatever lies on it goes with it, and what lies beside it is asked at once. */
  private adopt(bed: Bed, piece: number) {
    const beside: number[] = [], touches = (a: Float32Array, at: number) => {
      const long = Math.max(a[at + 13], a[at + 14], a[at + 15]), y = a[at + 1];
      return long > 0.13 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, z]) => { const f = bed.face(piece, [a[at] + (x * long) / 2, y + 0.5, a[at + 2] + (z * long) / 2], y - long - 0.5); return !!f && f.top > y - long - 0.5; });
    };
    const [x0, z0, x1, z1] = bed.bounds(piece), on = (x: number, y: number, z: number) => { const f = bed.face(piece, [x, y + 0.35, z], y - 0.35); return f && Math.abs(f.top - y) < 0.35 ? f : null; };
    for (let k = 0; k < MESHES.length; k++) for (let i = 0, a = this.state[k], n = this.used[k]; i < n; i++) {
      const at = i * STRIDE, id = k * 65536 + i;
      if (a[at] < x0 || a[at] > x1 || a[at + 2] < z0 || a[at + 2] > z1 || this.rides.has(id) || (this.live[k].has(i) && !(a[at + 19] > 0))) continue;
      const found = on(a[at], a[at + 16], a[at + 2]);
      if (!found || !this.board(bed, piece, id, found)) { this.soon.push(id); if (touches(a, at)) beside.push(id); }
    }
    this.beside.set(piece, beside);
    // Until now its floor may have been one of the building's. In the next picture that is no longer there.
    for (let cx = Math.floor(x0 / CELL); cx <= x1 / CELL; cx++) for (let cz = Math.floor(z0 / CELL); cz <= z1 / CELL; cz++) {
      const id = (cx * 73856093) ^ (cz * 19349663), list = this.cells.get(id);
      if (!list) continue;
      const left = list.filter((s) => s.piece !== piece && !on((cx + 0.5) * CELL, s.ground, (cz + 0.5) * CELL));
      if (left.length) this.cells.set(id, left); else this.cells.delete(id);
    }
    this.laid.get(piece)?.clear();
  }

  /** One step of falling over onto its face. True once it lies. */
  private topple(a: Float32Array, at: number, dt: number) {
    const { q, q2 } = this, age = (a[at + 19] += dt);
    q.set(a[at + 6], a[at + 7], a[at + 8], a[at + 9]); q2.set(a[at + 20], a[at + 21], a[at + 22], a[at + 23]);
    // Slowly at first and then faster, as anything does that tips over. What is long takes longer.
    const long = Math.max(a[at + 13], a[at + 14], a[at + 15]), rate = (3 + age * 46) / Math.sqrt(0.5 + long);
    q.slerp(q2, 1 - Math.exp(-rate * dt));
    const left = 1 - Math.abs(q.dot(q2)), done = left < 0.00004 || age > 1.6;
    if (done) q.copy(q2);
    a[at + 6] = q.x; a[at + 7] = q.y; a[at + 8] = q.z; a[at + 9] = q.w;
    a[at + 3] *= Math.exp(-7 * dt); a[at + 5] *= Math.exp(-7 * dt);
    a[at] += a[at + 3] * dt; a[at + 2] += a[at + 5] * dt;
    // Its lowest corner stays on the ground the whole way.
    a[at + 1] = a[at + 24] + Math.max(0, this.tall(a, at) - this.tall(a, at, 20));
    if (done) a.fill(0, at + 3, at + 6), a.fill(0, at + 10, at + 13), (a[at + 19] = 0);
    return done;
  }

  /**
   * Looks at a few resting pieces in every picture. If the floor under one has gone, it falls on, and then many times as many are asked
   * until a whole round finds no other. It goes through them in wide steps: pieces of one wall lie side by side in the list, and one
   * of them has to be met soon. A question costs about 3 microseconds.
   */
  private undermined() {
    const total = this.used.reduce((n, u) => n + u, 0);
    const step = total % 7919 ? 7919 : 1;
    for (let n = Math.min(this.soon.length ? this.limit.sweep * 3 : this.hurry ? this.limit.sweep : 24, total); n > 0; n--) {
      let i = 0, k = 0;
      if (this.soon.length) { const id = this.soon.pop()!; k = id >> 16; i = id & 65535; if (i >= this.used[k]) continue; } else {
        i = this.sweep = (this.sweep + step) % total;
        if (this.hurry) this.hurry--;
        while (i >= this.used[k]) i -= this.used[k++];
      }
      if (this.live[k].has(i) || this.rides.has(k * 65536 + i)) continue;
      const a = this.state[k], at = i * STRIDE;
      // A vanished crumb has no footprint. At a step the cell centre and
      // the crumb can disagree about the floor and restart every sweep.
      if (a[at + 13] === 0 && a[at + 14] === 0 && a[at + 15] === 0) continue;
      const floor = this.floorAt([a[at], a[at + 1] + 0.3, a[at + 2]], this.slabsOf[k][i]);
      const stands = floor > a[at + 16] - 0.2 || !Number.isFinite(floor);
      if (stands && this.held(k, i)) continue;
      // Let go once already and it came to lie where it had been: it has found its place. Else it would fall a finger's breadth for ever.
      if (stands) { const id = k * 65536 + i, was = this.dropped.get(id); if (was !== undefined && Math.abs(was - a[at + 1]) < 0.05) continue; this.dropped.set(id, a[at + 1]); }
      if (!stands) this.cells.delete((Math.floor(a[at] / CELL) * 73856093) ^ (Math.floor(a[at + 2] / CELL) * 19349663));
      if (!stands) a[at + 16] = floor;
      // A crumb that goes down with its floor nobody misses in the dust. Falling by itself through a dark room it is a white die.
      if (!stands && Math.max(a[at + 13], a[at + 14], a[at + 15]) < 0.13) a[at + 13] = a[at + 14] = a[at + 15] = 0;
      a[at + 18] = a[at + 19] = 0; a[at + 4] = -0.1;
      this.hurry = total;
      this.live[k].add(i);
    }
  }

  private updatePuffs(dt: number) {
    if (this.puffLive <= 0) { this.puffs.count = 0; this.puffNext = 0; return; }
    this.puffLive -= dt;
    const place = this.puffs.geometry.attributes.place as THREE.InstancedBufferAttribute, age = this.puffs.geometry.attributes.age as THREE.InstancedBufferAttribute, p = place.array as Float32Array, g = age.array as Float32Array;
    for (let i = 0; i < this.puffs.count; i++) {
      if (g[i * 4] >= 1) continue;
      g[i * 4] = Math.min(1, g[i * 4] + dt / g[i * 4 + 1]);
      const slow = Math.exp(-g[i * 4] * 3);
      for (let n = 0; n < 3; n++) p[i * 4 + n] += this.puffData[i * 6 + n] * dt * slow;
      p[i * 4 + 3] += dt * 1.5 * slow;
    }
    place.needsUpdate = age.needsUpdate = this.puffs.geometry.attributes.stuff.needsUpdate = true;
  }
}

function puffMaterial(): THREE.Material {
  const { Fn, attribute, cameraViewMatrix, cos, float, mix, positionGeometry, sin, smoothstep, uv, varying, vec2, vec3, vec4, cameraProjectionMatrix } = tsl;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), place: Node = attribute('place', 'vec4'), age: Node = attribute('age', 'vec4');
  void cameraProjectionMatrix; void vec4;
  const right = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
  m.positionNode = Fn(() => { const c = cos(age.w), s = sin(age.w), q = positionGeometry.xy, t = vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))).mul(place.w); return place.xyz.add(right.mul(t.x)).add(up.mul(t.y)); })();
  m.userData.lean = { kind: 'dust' };
  // Keep the close camera clear as it passes through the broken line.
  const clearance = varying(tsl.max(age.z, smoothstep(1.1, 3.1, place.xyz.sub(tsl.cameraPosition).length())));
  const life = varying(age.x), stuff = varying(attribute('stuff', 'vec3')), turn = varying(age.w);
  // Plaster dust in the last sun is grey, not a glowing orange patch.
  m.colorNode = Fn(() => { const c = particleLight(stuff, { thickness: 0.45 }).toConst(); return mix(c, vec3(c.dot(vec3(0.2126, 0.7152, 0.0722))), 0.65); })();
  m.opacityNode = Fn(() => {
    // Two sizes of cloud pattern that drift through each other. The thin parts go first.
    const d = uv().sub(0.5).length().mul(2), at = uv().mul(0.42).add(turn), big = surfaceNoise(at.add(life.mul(0.09))).r, small = surfaceNoise(at.mul(3.1).sub(life.mul(0.16))).g;
    const body = big.mul(0.65).add(small.mul(0.35)).add(d.oneMinus().mul(0.9)).sub(0.55), gone = life.mul(0.55);
    return smoothstep(gone, gone.add(0.5), body).mul(smoothstep(1, 0.72, d)).mul(smoothstep(0, 0.03, life)).mul(float(1).sub(life).pow(1.3)).mul(0.62).mul(clearance).mul(softEdge(0.8));
  })();
  return m;
}
