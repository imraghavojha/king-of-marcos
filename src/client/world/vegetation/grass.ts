import * as THREE from 'three/webgpu';
import type { Cover, Instances, PlantData } from './data.ts';
import { PlantMaterial, T, fall, force, gustAt, noise, shared, sways, type Node } from './materials.ts';
import type { Tier } from './tiers.ts';
import { followTrodden, tread, trodden } from './trodden.ts';
import { damp, greenAt, shadedAt, troddenAt } from '../terrain/turf.ts';
import { roofAt } from '../../render/surface.ts';

const { Fn, If, attribute, cameraViewMatrix, clamp, cos, float, floor, fract, int, ivec2, length, max, min, mix, mod, normalize, positionPrevious, select, sin, smoothstep, sqrt, texture, textureLoad, uniform, uniformArray, varyingProperty, vec2, vec3, vec4 } = T;
const SPAN = 96, STEP = 0.5, N = SPAN / STEP, PATCH = 3, MOVERS = 16;
/** The cover cell that means a floor, see data.ts. */
const FLOOR = 6;
const LITTER_ROW: Record<string, number> = { liveoak: 0, redoak: 1, pecan: 2, elm: 2, cypress: 3, crepe: 2, juniper: 3, sabal: 2 };

/** Whether grass stands high enough to be seen from 20 m: rough grass, river banks and lawns nobody mows. `code` is the third value of the window. */
const tallAt = (code: number) => { const c = Math.floor(code), kind = c % 8; return kind === 2 || kind === 4 || (kind === 1 && ((c >> 3) & 3) > 1); };
const LOOKS = [[-0.125, -0.125], [0.125, -0.125], [-0.125, 0.125], [0.125, 0.125]];

/** Grass blades and fallen leaves around the camera. Blades come from repeating patches, shaped by a moving window of ground data. */
export class Grass {
  readonly meshes: THREE.Mesh[] = []; patches = 0; triangles = 0;
  /** r ground height, g share of open soil (not paved), b grass kind plus density, a fallen leaves (whole part is the sheet row). */
  private readonly window = new THREE.DataTexture(new Float32Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.FloatType);
  private cx = 1e9; private cz = 1e9;
  private readonly movers = Array.from({ length: MOVERS }, () => new THREE.Vector4(0, 0, 0, 0)); private readonly travel = uniform(new THREE.Vector2());
  private readonly rings: { mesh: THREE.Mesh; place: THREE.InstancedBufferAttribute; from: number; to: number; triangles: number; /** 1 blades, 2 fallen leaves. */ kind: number }[] = []; private readonly frustum = new THREE.Frustum(); private readonly m = new THREE.Matrix4(); private readonly box = new THREE.Box3();
  private readonly canopy = new Map<number, number[]>();
  private readonly cover: Cover; private readonly instances: Instances; private readonly plants: PlantData; private ground: (x: number, z: number) => number;
  /** Ground material at a point: 0 dormant grass, 1 green rye, 2 leaf litter, 3 bare soil, 4 rock or paving. Set by index.ts once terrain is up. */
  soil: ((x: number, z: number) => number) | null = null;
  /** Under this height the ground is the bed of a river, and nothing that grows on land grows there. Only mission 7 lets the water out and shows it. */
  bed = -Infinity;

  constructor(cover: Cover, instances: Instances, plants: PlantData, tier: Tier, litter: THREE.Texture, litterLayer: number, ground: (x: number, z: number) => number) {
    this.cover = cover; this.instances = instances; this.plants = plants; this.ground = ground; this.window.wrapS = this.window.wrapT = THREE.RepeatWrapping; this.window.minFilter = this.window.magFilter = THREE.NearestFilter;
    for (let i = 0; i < instances.trees; i++) { const k = this.cell(instances.data[i * 8], instances.data[i * 8 + 2]); const c = this.canopy.get(k); if (c) c.push(i); else this.canopy.set(k, [i]); }
    let from = 0; for (const ring of tier.grass) { this.add(this.blades(ring.blades, ring.segments), this.bladeMaterial(ring.width, from, ring.range), from, ring.range, 1); from = ring.range; }
    this.add(this.leaves(tier.litter === 7 ? 45 : tier.litter === 10 ? 80 : 130), this.leafMaterial(litter, litterLayer, tier.litter), 0, tier.litter, 2);
  }
  private cell(x: number, z: number): number { return (Math.floor(x / 16) + 512) * 1024 + Math.floor(z / 16) + 512; }

  private add(g: THREE.InstancedBufferGeometry, m: Node, from: number, to: number, kind: number): void {
    const place = new THREE.InstancedBufferAttribute(new Float32Array(1600 * 4), 4); place.setUsage(THREE.DynamicDrawUsage); g.setAttribute('place', place); g.instanceCount = 0; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.renderOrder = 1;
    this.rings.push({ mesh, place, from, to, triangles: g.index!.count / 3, kind }); this.meshes.push(mesh);
  }

  private blades(density: number, segments: number): THREE.InstancedBufferGeometry {
    const n = Math.round(density * PATCH * PATCH), per = segments * 2 + 1, a = new Float32Array(n * per * 4), s = new Float32Array(n * per * 4), index: number[] = []; let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      // Blades grow in tufts, which is what stops a lawn from looking like a brush.
      const tuft = i % 7, base = i - tuft; let x, z; if (tuft === 0) { x = rnd() * PATCH; z = rnd() * PATCH; } else { x = a[base * per * 4] + (rnd() - 0.5) * 0.055; z = a[base * per * 4 + 1] + (rnd() - 0.5) * 0.055; } const r = [rnd(), rnd(), rnd(), rnd()];
      for (let v = 0; v < per; v++) { const o = (i * per + v) * 4, tip = v === per - 1; a.set([x, z, tip ? 0 : v % 2 ? 1 : -1, tip ? 1 : ((v >> 1) / segments) * 0.95], o); s.set(r, o); }
      const b = i * per; for (let k = 0; k < segments; k++) { const q = b + k * 2; if (k < segments - 1) index.push(q, q + 1, q + 3, q, q + 3, q + 2); else index.push(q, q + 1, q + 2); }
    }
    return this.geometry(a, s, index);
  }
  private leaves(density: number): THREE.InstancedBufferGeometry {
    const n = density * PATCH * PATCH, a = new Float32Array(n * 16), s = new Float32Array(n * 16), index: number[] = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const x = rnd() * PATCH, z = rnd() * PATCH, r = [rnd(), rnd(), rnd(), rnd()]; for (let v = 0; v < 4; v++) { a.set([x, z, v & 1, v >> 1], (i * 4 + v) * 4); s.set(r, (i * 4 + v) * 4); } const b = i * 4; index.push(b, b + 1, b + 3, b, b + 3, b + 2); }
    return this.geometry(a, s, index);
  }
  private geometry(a: Float32Array, s: Float32Array, index: number[]): THREE.InstancedBufferGeometry {
    const g = new THREE.InstancedBufferGeometry(), n = a.length / 4; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('blade', new THREE.BufferAttribute(a, 4)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
  }

  /** Ground height between samples, and the cover in the sample's own cell. */
  private readonly sample = Fn(([p]: Node) => {
    const u = p.div(STEP), i = floor(u), f = u.sub(i), w = (q: Node) => ivec2(int(mod(q.x, N)), int(mod(q.y, N))), a = textureLoad(this.window, w(i)), b = textureLoad(this.window, w(i.add(vec2(1, 0)))), c = textureLoad(this.window, w(i.add(vec2(0, 1)))), d = textureLoad(this.window, w(i.add(1)));
    const y = mix(mix(a.x, b.x, f.x), mix(c.x, d.x, f.x), f.y), dens = mix(mix(a.y, b.y, f.x), mix(c.y, d.y, f.x), f.y); return vec4(y, dens, a.z, a.w);
  });

  private bladeMaterial(width: number, from: number, to: number): Node {
    const m: Node = new PlantMaterial(), look = varyingProperty('vec4', 'vBladeLook'), vn = varyingProperty('vec3', 'vBladeNormal'), shade = varyingProperty('float', 'vBladeShade'), movers = uniformArray(this.movers, 'vec4');
    m.positionNode = sways(Fn((_: Node, builder: Node) => {
      const place = attribute('place', 'vec4'), b = attribute('blade', 'vec4'), s = attribute('seed', 'vec4'), t = b.w, flip = select(place.z.greaterThan(0.5), vec2(b.y, b.x), vec2(b.x, float(PATCH).sub(b.y))), root = place.xy.add(flip), g = this.sample(root);
      const code = floor(g.z), kind = mod(code, 8), mow = mod(floor(code.div(8)), 4), green8 = mod(floor(code.div(32)), 8), tone = floor(code.div(256)).div(7), dens = fract(g.z).mul(1.02), dist = length(vec3(root.x, g.x, root.y).sub(shared.eye)), broad = T.mx_noise_float(root.mul(0.21)).mul(0.5).add(0.5), clumps = T.mx_noise_float(root.mul(2.3)).mul(0.5).add(0.5), patchy = clamp(broad.mul(0.45).add(clumps.mul(0.65)).sub(0.05), 0, 1).toVar();
      // 1 dormant lawn, 2 rough grass, 3 under trees, 4 river bank, 5 mown rye.
      const lawn = kind.lessThan(1.5), rough = kind.equal(2), wood = kind.equal(3), lush = kind.equal(4);
      const kept_ = select(mow.lessThan(0.5), float(0.016), select(mow.lessThan(1.5), mix(0.022, 0.056, patchy), select(mow.lessThan(2.5), mix(0.05, 0.13, patchy), mix(0.08, 0.30, patchy))));
      const tall = select(lawn, kept_, select(rough, select(mow.greaterThan(2.5), mix(0.07, 0.32, patchy), mix(0.045, 0.20, patchy.mul(patchy))), select(wood, 0.10, select(lush, mix(0.08, 0.26, patchy), 0.040)))), share = select(wood, 0.10, 1);
      const inner = from ? smoothstep(from * 0.62, from * 0.95, dist) : float(1), outer = float(1).sub(smoothstep(to * 0.70, to, dist)), kept = g.y.greaterThan(0.62).and(dens.mul(share).mul(clumps.mul(0.8).add(0.55)).greaterThan(s.x.mul(0.92).add(0.08)));
      // Pressed flat first, then torn out in patches, and gone where the ground itself is mud (terrain/land.ts takes the same steps).
      const press = trodden(root).toVar(), flat = clamp(press.x.mul(1.7)), torn = smoothstep(0.42, 0.80, press.x.add(clumps.sub(0.5).mul(0.22))), bend = press.yz.mul(flat).toVar();
      const height = tall.mul(s.y.mul(0.8).add(0.55)).mul(inner).mul(outer).mul(select(kept.and(s.w.mul(0.96).add(0.03).greaterThan(torn)), 1, 0)).mul(float(1).sub(shared.snow.mul(0.35))).mul(select(lawn.or(kind.equal(5)), troddenAt(root, clumps.sub(0.5)).mul(-0.75).add(1), 1)).toVar();
      T.Loop(MOVERS, ({ i }: Node) => { const q = movers.element(i), d = root.sub(q.xy), l = length(d); bend.addAssign(d.div(l.add(0.05)).mul(fall(q.z.mul(0.35), q.z, l)).mul(q.w)); });
      const a = s.z.mul(6.2832), dir = vec2(sin(a), cos(a)), lean = dir.mul(s.w.mul(1.1).add(0.25)), wide = float(0.0048 * width).mul(select(tall.greaterThan(0.12), 1.35, 1)).mul(max(1, dist.mul(shared.pixel).mul(0.7).div(0.0048 * width)));
      const place3 = (time: Node) => {
        const f = force(), gust = gustAt(vec3(root.x, 0, root.y), time), wv = normalize(shared.wind.xz.add(vec2(1e-4, 0))), sway = wv.mul(f.mul(gust.mul(1.1).add(0.12).add(sin(time.mul(5).add(s.x.mul(6)).add(root.x)).mul(0.13)))).mul(clamp(tall.mul(5), 0.3, 1.2)), off = lean.add(sway).add(bend.mul(2.2)), k = length(off), up = float(1).div(sqrt(k.mul(k).mul(t.mul(t)).add(1)));
        const side = vec2(dir.y, dir.x.negate()).mul(b.z).mul(wide).mul(float(1).sub(t.mul(0.55))).mul(select(height.greaterThan(0.001), 1, 0)), h = height.mul(t);
        return vec3(root.x.add(off.x.mul(t).mul(h).mul(up)).add(side.x), g.x.add(h.mul(up).mul(float(1).sub(flat.mul(0.72)))).sub(select(height.greaterThan(0.001), 0, 5)), root.y.add(off.y.mul(t).mul(h).mul(up)).add(side.y));
      };
      const lit = green8.div(7), worn = clumps.sub(0.5), sown = greenAt(root, worn, lit.max(shadedAt(root, g.x))).mul(0.9).add(0.04), green = select(lawn, max(broad.mul(broad).mul(0.10), smoothstep(0.2, 0.85, lit).mul(0.92)), select(rough, float(0.05).add(lit.mul(0.3)), select(wood, 0.35, select(lush, 0.45, sown)))), isGreen = s.w.lessThan(green);
      look.assign(vec4(t, select(isGreen, float(1).add(lit), 0), s.y, max(flat, 0))); shade.assign(mix(0.70, 1.16, tone).mul(select(mow.greaterThan(1.5), 0.94, 1))); vn.assign(normalize(vec3(lean.x.add(b.z.mul(dir.y).mul(0.5)), select(tall.lessThan(0.12), 3.2, 1.5), lean.y.sub(b.z.mul(dir.x).mul(0.5)))));
      if (builder.needsPreviousData()) positionPrevious.assign(place3(shared.clockBefore)); return place3(shared.pose);
    })());
    // The terrain's own dormant turf is (0.34, 0.24, 0.09). Blades bracket it and fade into it at the root, so a lawn reads as one surface.
    const tan = mix(vec3(0.27, 0.195, 0.080), vec3(0.50, 0.385, 0.190), look.z), grn = mix(vec3(0.095, 0.115, 0.036), vec3(0.185, 0.205, 0.070), look.z), rye = grn.mul(vec3(0.94, 0.98, 0.72)), c = mix(tan, mix(grn, rye, clamp(look.y.sub(1))), clamp(look.y)).mul(shade).mul(look.x.mul(0.30).add(0.80)).mul(float(1).sub(look.w.mul(0.22)));
    m.colorNode = vec4(mix(c.mul(float(1).sub(shared.wet.mul(0.38))), vec3(0.8, 0.83, 0.88), shared.snow.mul(smoothstep(0.25, 0.9, look.x)).mul(0.8)), 1); m.normalNode = normalize(cameraViewMatrix.mul(vec4(normalize(vn), 0)).xyz); m.through = float(1.15); m.gloss = shared.wet.mul(0.10).add(0.03); return m;
  }

  private leafMaterial(litter: THREE.Texture, layer: number, range: number): Node {
    const m: Node = new PlantMaterial(), vu = varyingProperty('vec4', 'vLitter'), vn = varyingProperty('vec3', 'vLitterNormal');
    m.positionNode = Fn(() => {
      const place = attribute('place', 'vec4'), b = attribute('blade', 'vec4'), s = attribute('seed', 'vec4'), loose = s.x.greaterThan(0.90), base = select(place.z.greaterThan(0.5), b.yx, b.xy), drift = select(loose, mod(base.add(this.travel.mul(s.y.mul(0.6).add(0.5))), PATCH), base), root = place.xy.add(drift), g = this.sample(root);
      const drifts = T.mx_noise_float(root.mul(0.9)).mul(0.75).add(0.62), side = s.w.mul(6.2832), wall = roofAt(root.add(vec2(sin(side), cos(side)).mul(0.55))).sub(g.x).greaterThan(1), amount = fract(g.w).add(select(wall, 0.34, 0)).mul(1.02).mul(clamp(drifts, 0.12, 1.25)), row = floor(g.w), dist = length(root.sub(shared.eye.xz)), near = fall(range * 0.7, range, dist), size = s.y.mul(0.034).add(0.042).mul(select(amount.greaterThan(s.z), 1, 0)).mul(near);
      const gust = gustAt(vec3(root.x, 0, root.y), shared.clock).mul(force()).mul(float(1).sub(shared.wet)), hop = select(loose, sin(this.travel.x.add(this.travel.y).mul(2.4).add(s.w.mul(20))).abs().mul(gust).mul(0.22), 0), a = s.w.mul(40).add(select(loose, this.travel.x.mul(3), 0)), c = cos(a), n = sin(a), q = vec2(b.z.sub(0.5), b.w.sub(0.5)), tilt = s.x.sub(0.45).mul(0.42), curl = q.x.mul(q.x).add(q.y.mul(q.y)).mul(0.5);
      const p = vec3(q.x.mul(c).sub(q.y.mul(n)), q.y.mul(tilt).add(curl).add(tilt.abs().mul(0.5)), q.x.mul(n).add(q.y.mul(c))).mul(size); vn.assign(normalize(vec3(n.mul(tilt), 1, c.mul(tilt).negate()))); vu.assign(vec4(b.z, b.w, floor(s.z.mul(97).mod(4)), min(row.add(select(s.y.greaterThan(0.86), 1, 0)), 3)));
      return p.add(vec3(root.x, g.x.add(0.006).add(hop), root.y));
    })();
    const t = texture(litter, vec2(vu.z.add(vu.x).div(4), float(1).sub(vu.w.add(vu.y).div(4)))).depth(int(layer)); m.maskNode = t.a.greaterThan(0.4); m.colorNode = vec4(mix(t.rgb.mul(float(1).sub(shared.wet.mul(0.42))), vec3(0.8, 0.83, 0.88), shared.snow.mul(0.6).mul(smoothstep(0.35, 0.65, T.fract(vu.z.mul(0.37).add(vu.w.mul(0.61)).add(vu.x.mul(0.8)))))), 1); m.normalNode = normalize(cameraViewMatrix.mul(vec4(normalize(vn), 0)).xyz); m.through = float(0.25); m.gloss = shared.wet.mul(0.2); return m;
  }

  // A cut of less than half the window still keeps most of the old grass. Mark
  // the new strips and grow the part in view first. Refill the rest on the move.
  private readonly missing = new Uint8Array(N * N);
  private left = 0;
  private cursor = 0;

  private fill(ix: number, iz: number): void {
    const at = ((iz % N + N) % N) * N + (ix % N + N) % N;
    if (this.missing[at]) this.texel(ix, iz);
  }

  private refill(): void {
    const x = this.cx - N / 2, z = this.cz - N / 2;
    let budget = N * 2;
    for (let scanned = 0; scanned < N * N && this.left && budget; scanned++) {
      const at = this.cursor;
      this.cursor = (at + 1) % (N * N);
      if (!this.missing[at]) continue;
      this.texel(x + ((at % N - x) % N + N) % N, z + ((Math.floor(at / N) - z) % N + N) % N);
      budget--;
    }
    this.window.needsUpdate = true;
  }

  private texel(ix: number, iz: number): void {
    const x = ix * STEP, z = iz * STEP, c = this.cover, o = ((((iz % N) + N) % N) * N + (((ix % N) + N) % N)) * 4, d = this.window.image.data as Float32Array, gx = x - c.x - 0.5, gz = z - c.z - 0.5, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
    if (this.missing[o / 4]) { this.missing[o / 4] = 0; this.left--; }
    const at = (a: number, b: number) => (a < 0 || b < 0 || a >= c.width || b >= c.height ? 0 : c.cells[b * c.width + a]), q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], w = [(1 - fx) * (1 - fz), fx * (1 - fz), (1 - fx) * fz, fx * fz]; let dens = 0, kind = 0, best = 0;
    for (let k = 0; k < 4; k++) { dens += ((q[k] >> 3) / 31) * w[k]; if ((q[k] & 7) && q[k] !== FLOOR && w[k] >= best) { best = w[k]; kind = q[k] & 7; } }
    const cell = c.yard[Math.min(Math.max(Math.round(gz), 0), c.height - 1) * c.width + Math.min(Math.max(Math.round(gx), 0), c.width - 1)] ?? 97, mow = cell & 3;
    // Fallen leaves gather under the crowns that dropped them, and blow a little way onto paths.
    let leaves = kind === 3 ? 0.55 : 0, row = 0, most = 0, pile = 0; const s = this.instances.data;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of this.canopy.get(this.cell(x + a * 16, z + b * 16)) ?? []) {
      const v = this.plants.variants[s[t * 8 + 7]], r = v.radius * s[t * 8 + 4] * 1.25, l = Math.hypot(s[t * 8] - x, s[t * 8 + 2] - z); if (l > r) continue; pile = Math.max(pile, 1 - Math.max(0, l - v.trunk) / 1.3); const k = (1 - (l / r) ** 2) * (v.name === 'liveoak' ? 0.55 : v.name === 'cypress' ? 1 : v.name === 'juniper' ? 0.45 : 0.8); leaves += k * 0.6; if (k > most) { most = k; row = LITTER_ROW[v.name] ?? 0; }
    }
    // They stay lying against a trunk.
    if (pile > 0) leaves += pile * 0.55;
    // A floor of a building lies here (planted.mjs). The terrain below still calls itself a lawn.
    if (at(Math.round(gx), Math.round(gz)) === FLOOR) { d[o] = this.ground(x, z); d[o + 1] = d[o + 2] = d[o + 3] = 0; return; }
    let open = kind ? 1 : 0, paved = !kind, edge = false, wet = -1;
    if (this.soil) {
      // The terrain knows every kerb and path. Four looks per sample put the edge of the grass within a few centimetres of theirs.
      open = 0; let green = 0, duff = 0, hard = 0; for (const [u, v] of LOOKS) { const g = this.soil(x + u, z + v); if (g < 3) open += 0.25; if (g === 1) green++; else if (g === 2) duff++; else if (g > 3) hard++; }
      paved = hard > 1; edge = hard > 0;
      if (green > 1) { kind = 5; dens = Math.max(dens, 0.9); wet = Math.round(damp.at(x, z) * 7); } else if (duff > 1) { if (kind !== 3) leaves += 0.4; kind = 3; dens = Math.max(dens, 0.6); } else if (open && !kind) { kind = 1; dens = 0.85; } else if (open && kind === 5) kind = 1;
      if (open && kind < 3) dens = mow ? Math.max(dens, 0.72) : Math.min(dens, 0.18);
    }
    if (this.ground(x, z) < this.bed) { open = 0; paved = true; }
    if (paved) leaves *= 0.28; else if (edge) { leaves += 0.3; if (!most) row = 1; } d[o] = this.ground(x, z); d[o + 1] = open; d[o + 2] = kind + 8 * mow + 32 * (wet >= 0 ? wet : (cell >> 2) & 7) + 256 * (cell >> 5) + Math.min(dens, 0.97); d[o + 3] = row + Math.min(leaves, 0.94);
  }

  useSoil(soil: (x: number, z: number) => number, ground: (x: number, z: number) => number): void { this.soil = soil; this.ground = ground; this.cx = this.cz = 1e9; }

  /** Rows of the window that are still empty after a jump, nearest first. */
  private rows: number[] = [];
  private sow(most: number): void { const h = N / 2; for (const j of this.rows.splice(0, most)) if (j >= this.cz - h && j < this.cz + h) for (let i = this.cx - h; i < this.cx + h; i++) this.texel(i, j); this.window.needsUpdate = true; }
  private follow(eye: THREE.Vector3): void {
    const x = Math.round(eye.x / STEP), z = Math.round(eye.z / STEP); if (x === this.cx && z === this.cz) { if (this.rows.length) this.sow(10); return; } const h = N / 2, all = Math.abs(x - this.cx) >= h || Math.abs(z - this.cz) >= h;
    if (all && this.left) { this.missing.fill(0); this.left = 0; }
    // After a jump all of it is new. The rows around the camera come at once, the others over the next pictures, and until then nothing grows there.
    if (all && Number.isFinite(this.cx) && Math.abs(this.cx) < 1e8) { (this.window.image.data as Float32Array).fill(0); this.cx = x; this.cz = z; this.rows = Array.from({ length: N }, (_, k) => z + (k & 1 ? -1 : 1) * ((k + 1) >> 1)).filter((j) => j >= z - h && j < z + h); this.sow(24); return; }
    if (this.rows.length) this.sow(10);
    const cut = !all && Math.abs(x - this.cx) + Math.abs(z - this.cz) > 5;
    for (let j = z - h; j < z + h; j++) {
      const rowNew = all || j < this.cz - h || j >= this.cz + h;
      if (!rowNew && x === this.cx) continue;
      for (let i = x - h; i < x + h; i++) if (rowNew || i < this.cx - h || i >= this.cx + h) {
        if (!cut) this.texel(i, j);
        else {
          const at = ((j % N + N) % N) * N + (i % N + N) % N;
          if (!this.missing[at]) { this.missing[at] = 1; this.left++; }
        }
      }
    }
    this.cx = x; this.cz = z; this.window.needsUpdate = true;
  }

  /** Presses the grass down for the rest of the mission. `weight` 1 flattens it in one pass, a soldier's step is 0.11. */
  press(x: number, z: number, dx: number, dz: number, radius: number, weight: number): void { tread(x, z, dx, dz, radius, weight); }
  /** The people and vehicles closest to the camera, which push blades aside as they pass. Fourth value is strength. */
  setMovers(list: { x: number; z: number; radius: number }[]): void { for (let i = 0; i < MOVERS; i++) { const q = list[i]; if (q) this.movers[i].set(q.x, q.z, q.radius, 1); else this.movers[i].set(0, 0, 0.01, 0); } }

  update(dt: number, camera: THREE.PerspectiveCamera, wind: number[]): void {
    const eye = shared.eye.value as THREE.Vector3, speed = Math.hypot(wind[0], wind[2]), f = 1 - Math.exp(-0.13 * speed); this.follow(eye); if (this.left) this.refill(); followTrodden(eye.x, eye.z);
    this.travel.value.x += wind[0] / (speed || 1) * f * dt * 1.6; this.travel.value.y += wind[2] / (speed || 1) * f * dt * 1.6;
    this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.m, camera.coordinateSystem, (camera as Node).reversedDepth); this.patches = this.triangles = 0;
    const d = this.window.image.data as Float32Array;
    for (const ring of this.rings) {
      const r = Math.ceil(ring.to / PATCH), px = Math.floor(eye.x / PATCH), pz = Math.floor(eye.z / PATCH); let n = 0;
      for (let j = pz - r; j <= pz + r; j++) for (let i = px - r; i <= px + r; i++) {
        const x = i * PATCH, z = j * PATCH, nx = Math.max(x - eye.x, 0, eye.x - x - PATCH), nz = Math.max(z - eye.z, 0, eye.z - z - PATCH), near = Math.hypot(nx, nz), far = Math.hypot(Math.max(Math.abs(x - eye.x), Math.abs(x + PATCH - eye.x)), Math.max(Math.abs(z - eye.z), Math.abs(z + PATCH - eye.z))); if (near > ring.to || far < ring.from * 0.62 || n >= 1600) continue;
        const ix = i * 6, iz = j * 6;
        if (this.left) this.fill(ix + 3, iz + 3);
        const y = d[(((Math.round(z / STEP) + 3) % N + N) % N * N + ((Math.round(x / STEP) + 3) % N + N) % N) * 4]; this.box.min.set(x - 0.4, y - 1.5, z - 0.4); this.box.max.set(x + PATCH + 0.4, y + 2, z + PATCH + 0.4); if (!this.frustum.intersectsBox(this.box)) continue;
        // Six half-metre intervals per patch. A tuft can cross either edge by
        // a few centimetres, then the shader reads both neighbours of the root.
        if (this.left) for (let b = -1; b <= 7; b++) for (let a = -1; a <= 7; a++) this.fill(ix + a, iz + b);
        let any = false; for (let b = 0; b <= 6 && !any; b += 2) for (let a = 0; a <= 6; a += 2) { const o = (((Math.round(z / STEP) + b) % N + N) % N * N + ((Math.round(x / STEP) + a) % N + N) % N) * 4; if (ring.kind === 2 ? (d[o + 3] % 1) > 0.05 : d[o + 1] > 0.3 && (ring.from < 15 || tallAt(d[o + 2]))) { any = true; break; } } if (!any) continue;
        ring.place.array.set([x, z, (i * 7 + j * 13) & 1, 0], n * 4); n++;
      }
      (ring.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n; ring.mesh.visible = n > 0; if (n) { ring.place.clearUpdateRanges(); ring.place.addUpdateRange(0, n * 4); ring.place.needsUpdate = true; } this.patches += n; this.triangles += n * ring.triangles;
    }
  }
}
void If;
