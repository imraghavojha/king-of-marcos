import * as THREE from 'three/webgpu';
import type { Instances, PlantData } from './data.ts';
import { PlantMaterial, T, leanAt, leanOf, dither, force, gustAt, noise, shared, tintOf, weathered, type Node, type Textures } from './materials.ts';
import type { Tier } from './tiers.ts';

const { Fn, If, abs, atan, attribute, cameraViewMatrix, clamp, cos, cross, float, floor, fract, int, length, max, min, mix, mod, normalize, positionGeometry, select, sin, smoothstep, sqrt, texture, uniform, uniformArray, varyingProperty, vec2, vec3, vec4 } = T;
const AROUND = 12, ABOVE = 4, TILT = 0.70, COLUMNS = 8, CHUNK = 256;

/**
 * Pictures of every tree from twelve sides, plus four from above, drawn once at start-up from the full meshes with the same textures.
 * They store colour and surface direction, not light, so they are lit like the real thing at any hour.
 */
export function bakeImpostors(renderer: THREE.WebGPURenderer, plants: PlantData, tex: Textures, frame: number): { colour: THREE.Texture; normal: THREE.Texture; bytes: number; rows: number } {
  const trees = plants.variants.filter((q) => q.tree).length, rows = Math.ceil(trees / COLUMNS), block = frame * 4, w = COLUMNS * block, h = rows * block;
  const target = () => { const r = new THREE.RenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace }); r.texture.anisotropy = 4; return r; };
  const out = [target(), target()], camera = new THREE.OrthographicCamera(), pass = uniform(0);
  // Each tree is drawn four times too large first and then averaged down, so a twig covers its true share of a pixel.
  const OVER = 4, big = new THREE.RenderTarget(block * OVER, block * OVER, { type: THREE.UnsignedByteType, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, colorSpace: THREE.NoColorSpace });
  const material = (kind: 'bark' | 'leaf') => {
    const m: Node = new THREE.NodeMaterial(); m.side = THREE.DoubleSide; m.lights = false; m.fog = false; m.toneMapped = false; const cell = attribute('cell', 'vec4'), size = attribute('size', 'vec4'), info = attribute('info', 'vec4');
    const vn = varyingProperty('vec3', 'vBakeNormal'), vu = varyingProperty('vec2', 'vBakeUv'), vi = varyingProperty('vec2', 'vBakeInfo'), vs = varyingProperty('float', 'vBakeSeed');
    m.vertexNode = Fn(() => {
      const n = attribute('shape', 'vec4').xyz, a = cell.z, e = cell.w, d = vec3(sin(a).mul(cos(e)), sin(e), cos(a).mul(cos(e))), right = vec3(cos(a), 0, sin(a).negate()), up = cross(d, right);
      const girth = attribute('girth', 'float'), p = positionGeometry.add(kind === 'bark' ? n.mul(max(size.x.mul(0.35 / (frame * OVER)).sub(girth), 0)) : vec3(0)).sub(vec3(0, size.y.mul(0.5), 0)), x = T.dot(p, right).div(size.x), y = T.dot(p, up).div(size.z);
      vn.assign(n); vu.assign(attribute('coord', 'vec2').mul(16)); vi.assign(vec2(info.x.mul(255).add(0.5).floor(), info.z));
      vs.assign(info.w); return vec4(cell.x.add(x.mul(0.96)).add(0.5).mul(0.5).sub(1), float(1).sub(cell.y.sub(y.mul(0.48)).add(0.5).mul(0.5)), float(0.5).sub(T.dot(p, d).div(80)), 1);
    })();
    const t = kind === 'leaf' ? texture(tex.foliage, vu).depth(int(vi.x.sub(15.5))) : texture(tex.bark, vu).depth(int(vi.x.add(0.5)));
    const c = sqrt(t.rgb.mul(kind === 'leaf' ? vi.y.mul(0.4).add(0.6) : 1)), n = normalize(vn).mul(0.5).add(0.5);
    // three.js ignores maskNode when a material has its own fragmentNode, so the cut-out is made here.
    const cut = kind === 'leaf' ? t.a.greaterThan(noise(T.screenCoordinate.xy.add(vec2(vs.mul(97).floor(), vs.mul(1021).floor().mod(89)))).mul(0.9).add(0.05)) : T.bool(true);
    // Thin things cover little of a pixel, so the alpha channel and the colour already multiplied by it average correctly in the mips.
    m.fragmentNode = Fn(() => { If(cut.not(), () => { T.Discard(); }); return select(pass.lessThan(0.5), vec4(c, 1), vec4(n, 1)); })(); m.blending = THREE.NoBlending; return m;
  };
  const materials = { bark: material('bark'), leaf: material('leaf') }; let index = 0;
  const average: Node = new THREE.NodeMaterial(), at = T.ivec2(T.uv().mul(vec2(block, block)).floor()).mul(OVER); let sum: Node = vec4(0); for (let j = 0; j < OVER; j++) for (let i = 0; i < OVER; i++) sum = sum.add(T.textureLoad(big.texture, at.add(T.ivec2(i, j)))); average.fragmentNode = sum.div(OVER * OVER); average.depthTest = average.depthWrite = false; average.blending = THREE.NoBlending; const quad = new THREE.QuadMesh(average);
  const before = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color() as never), alpha = renderer.getClearAlpha(), tone = renderer.toneMapping, auto = renderer.autoClear; renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.NoToneMapping; for (const t of out) { renderer.setRenderTarget(t); renderer.clear(); t.texture.generateMipmaps = false; }
  for (const variant of plants.variants) {
    if (!variant.tree) continue; const scene = new THREE.Scene(), cells = new Float32Array(16 * 4), sizes = new Float32Array(16 * 4), col = index % COLUMNS, row = (index / COLUMNS) | 0; index++;
    const r = variant.boundRadius, hh = variant.boundHeight / 2;
    for (let f = 0; f < 16; f++) { const above = f >= AROUND, a = above ? ((f - AROUND) / ABOVE) * Math.PI * 2 : (f / AROUND) * Math.PI * 2, e = above ? TILT : 0; cells.set([f % 4, f >> 2, a, e], f * 4); sizes.set([r * 2, variant.boundHeight, above ? hh * Math.cos(TILT) + r * Math.sin(TILT) : hh, 0], f * 4); }
    for (const kind of ['bark', 'leaf'] as const) {
      const [start, count] = variant.lods[0][kind]; if (!count) continue; const g = new THREE.InstancedBufferGeometry(); for (const name of ['position', 'shape', 'coord', 'info', 'girth']) g.setAttribute(name, plants[kind].attributes[name]); g.setIndex(plants[kind].index); g.setDrawRange(start, count);
      g.setAttribute('cell', new THREE.InstancedBufferAttribute(cells, 4)); g.setAttribute('size', new THREE.InstancedBufferAttribute(sizes, 4)); g.instanceCount = 16; const mesh = new THREE.Mesh(g, materials[kind]); mesh.frustumCulled = false; scene.add(mesh);
    }
    out.forEach((t, i) => { pass.value = i; renderer.autoClear = true; renderer.setRenderTarget(big); renderer.render(scene, camera); if (index === trees) t.texture.generateMipmaps = true; t.viewport.set(col * block, row * block, block, block); renderer.autoClear = false; renderer.setRenderTarget(t); quad.render(renderer); t.viewport.set(0, 0, w, h); });
  }
  big.dispose(); renderer.autoClear = auto; renderer.setRenderTarget(before); renderer.setClearColor(clear, alpha); renderer.toneMapping = tone; return { colour: out[0].texture, normal: out[1].texture, bytes: w * h * 4 * 2 * 1.333, rows };
}

/** Every tree beyond the last mesh level, one quad each. The buffers never change unless a tree is damaged. */
export class Impostors {
  readonly mesh: THREE.Mesh; visible = 0;
  private readonly form: THREE.InstancedBufferAttribute; private readonly order: Int32Array; private readonly chunks: { box: THREE.Box3; from: number; count: number }[] = []; private readonly frustum = new THREE.Frustum(); private readonly m = new THREE.Matrix4();
  private readonly lists = new Map<THREE.Camera, { starts: Int32Array; counts: Int32Array; sizes: Int32Array }>();
  mainCamera: THREE.Camera | null = null; private readonly look = uniform(new THREE.Vector4()); private readonly near = uniform(100); private readonly isShadow = uniform(0);

  constructor(plants: PlantData, instances: Instances, tier: Tier, atlas: ReturnType<typeof bakeImpostors>, webgpu: boolean) {
    const n = instances.trees, d = instances.data, key = (i: number) => Math.floor((d[i * 8 + 2] + 4096) / CHUNK) * 64 + Math.floor((d[i * 8] + 4096) / CHUNK), rows = Array.from({ length: n }, (_, i) => i).sort((a, b) => key(a) - key(b)); this.order = new Int32Array(n);
    const place = new Float32Array(n * 4), form = new Float32Array(n * 4); let last = -1;
    rows.forEach((i, k) => {
      this.order[i] = k; const o = i * 8, v = plants.variants[d[o + 7]], h = v.boundHeight * d[o + 5]; place.set(d.subarray(o, o + 4), k * 4); form.set(d.subarray(o + 4, o + 8), k * 4);
      if (key(i) !== last) { last = key(i); this.chunks.push({ box: new THREE.Box3(), from: k, count: 0 }); } const c = this.chunks[this.chunks.length - 1]; c.count++; c.box.expandByPoint(new THREE.Vector3(d[o] - 9, d[o + 1] - 1, d[o + 2] - 9)); c.box.expandByPoint(new THREE.Vector3(d[o] + 9, d[o + 1] + h, d[o + 2] + 9));
    });
    const quad = new THREE.PlaneGeometry(1, 1), g = webgpu ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry(); g.setIndex(quad.index); g.setAttribute('position', quad.attributes.position);
    g.setAttribute('place', new THREE.InstancedBufferAttribute(place, 4)); this.form = new THREE.InstancedBufferAttribute(form, 4); g.setAttribute('form', this.form); if (!webgpu) (g as THREE.InstancedBufferGeometry).instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);

    const sizes = uniformArray(plants.variants.map((v, i) => new THREE.Vector4(v.boundRadius, v.boundHeight, i, v.name === 'liveoak' || v.name === 'juniper' || v.name === 'sabal' ? 1 : 0.15)), 'vec4');
    const vu = varyingProperty('vec4', 'vFarUv'), vs = varyingProperty('vec4', 'vFarLook'), vb = varyingProperty('vec4', 'vFarMix'), m: Node = new PlantMaterial(), t0 = tier.lod[2];
    m.positionNode = Fn(() => {
      const a = attribute('place', 'vec4'), f = attribute('form', 'vec4'), size = sizes.element(int(f.w)), q = positionGeometry.xy, r = size.x.mul(f.x), h = size.y.mul(f.y), mid = a.xyz.add(vec3(0, h.mul(0.4), 0)), eyeway = shared.eye.sub(mid), dist = length(eyeway);
      const to = select(this.look.w.greaterThan(0.5), this.look.xyz, eyeway.div(max(dist, 0.01))), flat = normalize(vec2(to.x, to.z).add(1e-5)), high = clamp(to.y, 0, 0.95), above = noise(a.xz.mul(3.1)).mul(0.10).add(0.27).lessThan(high);
      const turn = atan(flat.x, flat.y).sub(a.w), steps = select(above, float(ABOVE), float(AROUND)), pos = mod(turn.div(6.2831853).add(2), 1).mul(steps), f0 = floor(pos), part = pos.sub(f0);
      const right = vec3(flat.y, 0, flat.x.negate()), lift = sqrt(float(1).sub(high.mul(high))), upAbove = vec3(flat.x.mul(high).negate(), lift, flat.y.mul(high).negate()), up = select(above, upAbove, vec3(0, 1, 0)), half = select(above, h.mul(0.5 * Math.cos(TILT)).add(r.mul(Math.sin(TILT))), h.mul(0.5));
      const keep = clamp(float(this.near).mul(1.05).sub(dist).div(float(this.near).mul(0.1)), 0, 1), gone = keep.greaterThanEqual(1).or(f.x.lessThan(0.01));
      const p = a.xyz.add(vec3(0, h.mul(0.5), 0)).add(right.mul(q.x.mul(2.0834).mul(r))).add(up.mul(q.y.mul(2.0834).mul(half))).toVar();
      const push = force().mul(gustAt(a.xyz, shared.pose).mul(0.8).add(0.25)), tall = q.y.add(0.5); p.addAssign(normalize(vec3(shared.wind.x, 0, shared.wind.z).add(vec3(1e-4, 0, 0))).mul(tall.mul(tall).mul(h.mul(h)).mul(0.0011).mul(push).mul(sin(shared.pose.mul(1.25).add(fract(f.z).mul(40))).mul(0.35).add(0.5))));
      vu.assign(vec4(q.x.add(0.5), float(0.5).sub(q.y), select(above, f0.add(AROUND), f0), select(above, mod(f0.add(1), ABOVE).add(AROUND), mod(f0.add(1), AROUND)))); vs.assign(vec4(f.w, fract(f.z), a.w, keep)); const lean = leanOf(f.z), top = leanAt(h).mul(tall); p.addAssign(vec3(lean.x.mul(top), 0, lean.y.mul(top))); vb.assign(vec4(part, size.w, q.y.add(0.5).mul(h), 0));
      return select(gone, vec3(0, -9999, 0), p);
    })();
    const pick = select(smoothstep(0.38, 0.62, vb.x).greaterThan(noise(T.screenCoordinate.xy.add(31).add(shared.jitter))), vu.w, vu.z), col = vec2(mod(vs.x, COLUMNS), floor(vs.x.div(COLUMNS))), at = col.mul(4).add(vec2(mod(pick, 4), floor(pick.div(4)))).add(vu.xy).div(vec2(COLUMNS * 4, atlas.rows * 4)), uvAt = at; // three.js turns render targets the right way up on WebGL2 itself
    // Taking the slope from the smooth coordinate keeps the right mip where neighbouring pixels pick different pictures.
    const slope = vu.xy.div(vec2(COLUMNS * 4, atlas.rows * 4)), dx = T.dFdx(slope), dy = T.dFdy(slope), c = texture(atlas.colour, uvAt).grad(dx, dy), nt = texture(atlas.normal, uvAt).grad(dx, dy), al = max(c.a, 0.02);
    const base = c.rgb.div(al), rgb = base.mul(base), nn = normalize(nt.rgb.div(max(nt.a, 0.02)).mul(2).sub(1)), ca = cos(vs.z), sa = sin(vs.z), world = vec3(nn.x.mul(ca).add(nn.z.mul(sa)), nn.y, nn.z.mul(ca).sub(nn.x.mul(sa)));
    // Gaps and thin twigs keep their partial cover as a fine dither.
    const solid = select(vb.y.greaterThan(0.5), smoothstep(0.12, 0.72, c.a), smoothstep(0.10, 0.62, c.a)), h = dither();
    m.maskNode = solid.greaterThan(noise(T.screenCoordinate.xy.add(7).add(vec2(vs.y.mul(97).floor(), vs.y.mul(1021).floor().mod(89))).add(shared.jitter.mul(1.7)))).and(h.greaterThanEqual(vs.w)); m.maskShadowNode = solid.greaterThan(select(vb.y.greaterThan(0.5), 0.4, 0.3));
    m.colorNode = vec4(weathered(rgb.mul(tintOf(vs.y)), world.y.mul(0.6).add(0.25), vb.z, 0, 0.8), 1); m.normalNode = normalize(cameraViewMatrix.mul(vec4(world, 0)).xyz); m.through = vb.y.mul(0.7); m.aoNode = float(0.86);
    void abs; void min; void mix; void fract; void cross; void this.isShadow;
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; const range = t0;
    if (webgpu) {
      const identity = new THREE.DataTexture(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 4, 1, THREE.RGBAFormat, THREE.FloatType); identity.needsUpdate = true; const zero = new THREE.DataTexture(new Uint32Array(1), 1, 1, THREE.RedIntegerFormat, THREE.UnsignedIntType); zero.needsUpdate = true;
      Object.assign(this.mesh, { isBatchedMesh: true, _updateDrawParameters() {}, perObjectFrustumCulled: false, sortObjects: false, _matricesTexture: identity, _previousMatricesTexture: identity, _indirectTexture: zero, _colorsTexture: null, _multiDrawBytesPerElement: 1, _multiDrawCount: 0, _multiDrawStarts: new Int32Array(1), _multiDrawCounts: new Int32Array(1), _mergedDrawStarts: new Int32Array(1), _mergedDrawCounts: new Int32Array(1), _mergedDrawInstanceCounts: new Int32Array(1), _mergedDrawCount: 0 });
    }
    this.mesh.onBeforeRender = (_r, _s, camera) => {
      const cam = camera as THREE.PerspectiveCamera, ortho = (camera as unknown as THREE.OrthographicCamera).isOrthographicCamera === true, e = camera.matrixWorld.elements; this.look.value.set(e[8], e[9], e[10], ortho ? 1 : 0);
      this.near.value = range * (camera === this.mainCamera ? Math.min(Math.max(0.577 / Math.tan((cam.fov * Math.PI) / 360 / (cam.zoom || 1)), 1), 3) : 1);
      if (!webgpu) return; let list = this.lists.get(camera); const size = this.chunks.length; if (!list) { list = { starts: new Int32Array(size), counts: new Int32Array(size), sizes: new Int32Array(size) }; this.lists.set(camera, list); }
      this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.m, camera.coordinateSystem, (camera as Node).reversedDepth); let seen = 0;
      // A zero-index draw advances firstInstance across a gap. Coalescing
      // adjacent runs preserves both the exact tree order and the instance ids.
      let runs = 0;
      for (const chunk of this.chunks) {
        const see = this.frustum.intersectsBox(chunk.box) && (!ortho || chunk.box.distanceToPoint(shared.eye.value) < 700);
        const indices = see ? 6 : 0;
        if (!runs || list.counts[runs-1] !== indices) {
          list.counts[runs] = indices;
          list.sizes[runs++] = 0;
        }
        list.sizes[runs-1] += chunk.count;
        if (see) seen += chunk.count;
      }
      if (runs && !list.counts[runs-1]) runs--;
      const b = this.mesh as Node; b._mergedDrawStarts = list.starts; b._mergedDrawCounts = list.counts; b._mergedDrawInstanceCounts = list.sizes; b._mergedDrawCount = runs; if (camera === this.mainCamera) this.visible = seen;
    };
  }
  setWidth(tree: number, width: number): void { const k = this.order[tree]; this.form.setX(k, width); this.form.addUpdateRange(k * 4, 4); this.form.needsUpdate = true; }
}
