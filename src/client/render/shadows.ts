import type { LightSlot } from './light-cycle.ts';
import { CascadeCore } from './cascade-core.ts';
import * as THREE from 'three/webgpu';
import { Pass, pixelNoise, target, type Gpu } from './gpu.ts';
import { PLAIN, type Quality } from './quality.ts';
import { tsl, type Node } from './tsl.ts';
import { environment } from './uniforms.ts';

const { Fn, If, Loop, uniform, renderGroup, screenCoordinate, texture, textureLoad, vec2, vec3, vec4, float, int, ivec2, mix, smoothstep } = tsl;

/** `roof` comes on top of one of the others: a part of a house that moves, and is a roof and a wall to what lies under and beside it all the same. */
export const Layer = { dynamic: 0, fixed: 1, shadowOnly: 2, settled: 3, roof: 4 } as const;
/** To another layer, and what is a roof stays one. */
export const toLayer = (o: THREE.Object3D, layer: number): void => { const roof = o.layers.isEnabled(Layer.roof); o.layers.set(layer); if (roof) o.layers.enable(Layer.roof); };

/** Shadow and height maps both look along one axis at the scene and keep a copy of what never moves. */
const REACH = 900;
const MARGIN = 0.8;
/** Cells along one side of the map of returned light, places on the ground each of them looks at, and directions in which it looks for walls. */
const RETURNED = 256, LOOKS = 20, WAYS = 12;

/** Draws only what casts shadows, with one plain material. Returns a function that puts the renderer back. */
export function casterPass(renderer: THREE.WebGPURenderer): { begin(scene: THREE.Scene): () => void } {
  const holder = new THREE.DirectionalLight(), base = new THREE.ShadowBaseNode(holder), material = base.getShadowMaterial() as THREE.NodeMaterial;
  material.polygonOffset = true; material.polygonOffsetFactor = 1.6; material.polygonOffsetUnits = 1;
  return {
    begin(scene) {
      const before = scene.overrideMaterial, auto = renderer.autoClear, fn = renderer.getRenderObjectFunction();
      scene.overrideMaterial = material;
      renderer.setRenderObjectFunction(base.getShadowRenderObjectFunction(renderer, holder.shadow) as unknown as Parameters<typeof renderer.setRenderObjectFunction>[0]);
      return () => { renderer.setRenderObjectFunction(fn); scene.overrideMaterial = before; renderer.autoClear = auto; };
    },
  };
}

class Slice {
  readonly core = new CascadeCore();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, REACH * 2);
  /** Light space centre, half width, texel size. */
  readonly region: Node = uniform(new THREE.Vector4(0, 0, 1, 1)).setGroup(renderGroup);
  /** Where along the light the map is centred. The city is far wider than the map is deep. */
  readonly deep: Node = uniform(0).setGroup(renderGroup);
  stale = true;
  readonly half: number; readonly every: number;
  constructor(half: number, every: number, size: number) {
    this.half = half; this.every = every;
    this.camera.left = this.camera.bottom = -half; this.camera.right = this.camera.top = half;
    this.camera.matrixAutoUpdate = false; this.camera.matrixWorldAutoUpdate = false;
    this.region.value.set(0, 0, half, (2 * half) / size);
  }
}


/** three.js cannot copy one layer of a depth map on WebGL2. The browser can. */
export class LayerCopy {
  private from: WebGLFramebuffer | null = null; private to: WebGLFramebuffer | null = null;
  private readonly renderer: THREE.WebGPURenderer; private readonly size: number;
  constructor(renderer: THREE.WebGPURenderer, size: number) { this.renderer = renderer; this.size = size; }
  /** The map exists only once something has been drawn into it. */
  ready(target: THREE.RenderTarget): boolean { return !!(this.renderer.backend as unknown as { get(o: object): { textureGPU?: unknown } }).get(target.depthTexture!).textureGPU; }
  run(source: THREE.RenderTarget, target: THREE.RenderTarget, layer: number): void {
    const { gl, state, get } = this.renderer.backend as unknown as { gl: WebGL2RenderingContext; state: { bindFramebuffer(target: number, buffer: WebGLFramebuffer | null): void; disable(what: number): void }; get(o: object): { textureGPU?: WebGLTexture } };
    const a = get.call(this.renderer.backend, source.depthTexture!).textureGPU, b = get.call(this.renderer.backend, target.depthTexture!).textureGPU;
    if (!a || !b) return;
    this.from ??= gl.createFramebuffer(); this.to ??= gl.createFramebuffer();
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, this.from); gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.DEPTH_ATTACHMENT, a, 0, layer);
    state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.to); gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.DEPTH_ATTACHMENT, b, 0, layer);
    // A scissor left over from the last pass would cut the copy.
    state.disable(gl.SCISSOR_TEST);
    gl.blitFramebuffer(0, 0, this.size, this.size, 0, 0, this.size, this.size, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    state.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}

export class Shadows {
  private readonly slices: Slice[];
  private readonly map: THREE.RenderTarget; private readonly still: THREE.RenderTarget; private readonly copy: LayerCopy | null;
  private readonly depth: THREE.DepthTexture;
  private readonly toLight: Node = uniform(new THREE.Matrix4()).setGroup(renderGroup);
  private readonly strength: Node = uniform(1).setGroup(renderGroup);
  private readonly turn = new THREE.Matrix4(); private readonly back = new THREE.Matrix4();
  private readonly direction = new THREE.Vector3();
  private readonly caster: ReturnType<typeof casterPass>;
  private count = 0;
  /** Draws even without a sun, so that a sunrise finds its shaders ready. */
  always = false;
  private readonly gpu: Gpu; private readonly scene: THREE.Scene; private readonly quality: Quality;
  private readonly spot = new THREE.Vector3(); private readonly box = new THREE.Box3();

  constructor(gpu: Gpu, scene: THREE.Scene, quality: Quality) {
    this.gpu = gpu; this.scene = scene; this.quality = quality;
    this.slices = quality.cascades.map((c) => new Slice(c.half, c.every, quality.shadowSize));
    const reversed = gpu.renderer.reversedDepthBuffer;
    const make = (name: string): THREE.RenderTarget => {
      const size = quality.shadowSize, layers = this.slices.length;
      const depth = new THREE.DepthTexture(size, size, THREE.FloatType, undefined, undefined, undefined, undefined, undefined, undefined, undefined, layers);
      depth.name = name;
      // WebGL2 cannot read a comparison texture as plain numbers, so there every lookup compares by hand.
      if (gpu.webgpu) depth.compareFunction = reversed ? THREE.GreaterEqualCompare : THREE.LessEqualCompare;
      depth.minFilter = depth.magFilter = gpu.webgpu ? THREE.LinearFilter : THREE.NearestFilter;
      const rt = new THREE.RenderTarget(size, size, { count: 0, depth: layers, depthTexture: depth, generateMipmaps: false });
      return rt;
    };
    this.map = make('Shadows');
    this.still = make('Shadows, still');
    this.copy = gpu.webgpu ? null : new LayerCopy(gpu.renderer, quality.shadowSize);
    this.depth = this.map.depthTexture!;
    this.caster = casterPass(gpu.renderer);
  }

  /** Marks the cached shadows that see this box as out of date. */
  changed(box?: THREE.Box3): void {
    if (!box) { for (const slice of this.slices) slice.stale = true; return; }
    this.box.copy(box).applyMatrix4(this.turn);
    for (const slice of this.slices) {
      const { x, y } = slice.region.value;
      if (this.box.max.x > x - slice.half && this.box.min.x < x + slice.half && this.box.max.y > y - slice.half && this.box.min.y < y + slice.half) slice.stale = true;
    }
  }

  update(eye: THREE.Vector3, forward: THREE.Vector3, slot?: LightSlot): void {
    const { renderer } = this.gpu, light = environment.sunDirection.value as THREE.Vector3;
    // Half a tenth of a degree is not worth redrawing the city for.
    if (this.direction.distanceToSquared(light) > 3e-6) {
      this.direction.copy(light);
      const up = Math.abs(light.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      this.back.lookAt(light, new THREE.Vector3(), up);
      this.turn.copy(this.back).invert();
      this.toLight.value.copy(this.turn);
      for (const slice of this.slices) { slice.stale = true; slice.region.value.x = Infinity; }
    }
    this.strength.value = light.y > 0.005 && environment.sunColor.value.length() > 0 ? 1 : 0;
    if (!this.strength.value && !this.always) return;
    this.count++;
    let redrawn = 0;
    const restore = this.caster.begin(this.scene);
    this.slices.forEach((slice, index) => {
      const region = slice.region.value as THREE.Vector4;
      // Looking ahead of the player wastes less of the near map on what is behind the camera.
      this.spot.copy(eye).addScaledVector(forward, slice.half * 0.45).applyMatrix4(this.turn);
      const slack = slice.half * (1 - MARGIN) * 0.5;
      const lost = !(Math.abs(this.spot.x - region.x) < slack && Math.abs(this.spot.y - region.y) < slack && Math.abs(this.spot.z - slice.deep.value) < 200);
      if (lost) {
        region.x = Math.round(this.spot.x / region.w) * region.w; region.y = Math.round(this.spot.y / region.w) * region.w;
        slice.stale = true;
        slice.deep.value = Math.round(this.spot.z / 50) * 50;
        slice.camera.position.set(region.x, region.y, slice.deep.value + REACH).applyMatrix4(this.back);
        slice.camera.matrix.copy(this.back).setPosition(slice.camera.position);
        slice.camera.matrixWorld.copy(slice.camera.matrix);
        slice.camera.matrixWorldInverse.copy(slice.camera.matrixWorld).invert();
      }
      const inner = index ? this.slices[index - 1].region.value as THREE.Vector4 : null;
      const scheduled = slot && index >= 2 ? slot.cascade === index : (this.count + index) % slice.every === 0;
      const due = lost || scheduled || (inner && slice.core.uncovered(inner));
      // One big redraw per frame, unless the old map would be wrong.
      if (slice.stale && (lost || redrawn === 0)) {
        slice.stale = false; redrawn++;
        slice.camera.layers.mask = 1 << Layer.fixed | 1 << Layer.settled;
        this.draw(this.still, index, slice, true, 'Shadows, still');
      } else if (!due) return;
      if (this.copy) {
        if (!this.copy.ready(this.map)) { slice.camera.layers.mask = 0; this.draw(this.map, index, slice, true, 'Shadows, moving'); }
        this.copy.run(this.still, this.map, index);
      }
      else {
        const layer = this.box;
        layer.min.set(0, 0, index); layer.max.set(this.quality.shadowSize, this.quality.shadowSize, index + 1);
        renderer.copyTextureToTexture(this.still.depthTexture!, this.depth, layer, layer.min);
      }
      slice.camera.layers.mask = 1 << Layer.dynamic | 1 << Layer.shadowOnly;
      if (inner) {
        slice.core.set(inner, region.w, slice.every, this.turn);
        slice.camera.userData.sunCore = slice.core;
      }
      this.draw(this.map, index, slice, false, 'Shadows, moving');
      slice.camera.userData.sunCore = null;
    });
    restore();
  }

  private draw(rt: THREE.RenderTarget, index: number, slice: Slice, clear: boolean, name: string): void {
    const { renderer } = this.gpu;
    renderer.autoClear = clear;
    this.gpu.begin(name);
    renderer.setRenderTarget(rt, index);
    renderer.render(this.scene, slice.camera);
    this.gpu.end();
  }

  /** Light space position in x and y, depth to compare against in z. */
  private readonly project = (position: Node): Node => this.toLight.mul(tsl.vec4(position, 1)).xyz;

  private depthAt(z: Node, slice: Slice): Node {
    // The camera sits REACH in front of the centre and looks down -z.
    const linear = float(REACH).sub(z.sub(slice.deep)).div(REACH * 2);
    return this.gpu.renderer.reversedDepthBuffer ? linear.oneMinus() : linear;
  }

  private plainCompare(at: Node, index: number, depth: Node): Node {
    const stored = textureLoad(this.depth, ivec2(at.clamp(0, 0.9999).mul(this.quality.shadowSize))).depth(int(index)).r;
    return (this.gpu.renderer.reversedDepthBuffer ? depth.greaterThanEqual(stored) : depth.lessThanEqual(stored)).select(1, 0);
  }

  /** Sun that reaches a point, 0..1. `normal` is the flat surface normal. */
  readonly sunAt = (position: Node, normal: Node | null, taps = this.quality.shadowTaps, noise: Node = pixelNoise()): Node => Fn(() => {
    const lit = float(1).toVar(), found = float(0).toVar();
    const base = this.project(position).toConst();
    const slope = normal ? normal.dot(environment.sunDirection).clamp().toConst() : float(1);
    const tilt = normal ? tsl.mat3(this.toLight).mul(normal).toConst() : vec3(0);
    const turn = noise.mul(6.2831853).toConst(), spinA = turn.cos().toConst(), spinB = turn.sin().toConst();
    const reversed = this.gpu.renderer.reversedDepthBuffer, size = this.quality.shadowSize;
    If(this.strength.greaterThan(0.5).and(slope.greaterThan(0)), () => {
      this.slices.forEach((slice, index) => {
        const { region } = slice;
        const local = base.xy.sub(region.xy).div(region.z).toConst();
        const edge = local.abs().x.max(local.abs().y).toConst();
        // A noisy border blends one map into the next.
        If(found.lessThan(0.5).and(edge.lessThan(noise.mul(0.07).add(0.9))), () => {
          found.assign(1);
          const lift = region.w.mul(slope.oneMinus().mul(2.2).add(0.8));
          const p = base.add(tilt.mul(lift)).toConst();
          const at = vec2(p.xy.sub(region.xy).div(region.z)).mul(vec2(0.5, -0.5)).add(0.5).toConst();
          const bias = region.w.mul(0.6).add(0.004);
          const depth = this.depthAt(p.z.add(bias), slice).toConst();
          // Blur in metres: contact stays crisp, long shadows go soft because the sun is a disc.
          const wide = environment.blur.add(0.022).toVar();
          if (this.quality.softShadows && taps >= 8) {
            const gap = float(0).toVar(), hits = float(0).toVar();
            const looks = PLAIN.has('edges') ? 4 : 8;
            for (let i = 0; i < looks; i++) {
              const r = Math.sqrt((i + 0.5) / looks) * 0.38, a = i * 2.39996;
              const o = vec2(spinA.mul(Math.cos(a) * r).sub(spinB.mul(Math.sin(a) * r)), spinB.mul(Math.cos(a) * r).add(spinA.mul(Math.sin(a) * r))).div(region.z.mul(2));
              const pixel = ivec2(at.add(o).clamp(0, 0.9999).mul(size));
              const stored = textureLoad(this.depth, pixel).depth(int(index)).r;
              const distance = (reversed ? stored.sub(depth) : depth.sub(stored)).mul(REACH * 2);
              const blocks = distance.greaterThan(0).select(1, 0);
              gap.addAssign(distance.mul(blocks)); hits.addAssign(blocks);
            }
            wide.assign(gap.div(hits.max(1)).mul(0.011).clamp(0.012, 0.4).add(environment.blur));
          }
          const radius = wide.max(region.w.mul(1.1)).div(region.z.mul(2)).toConst();
          const sum = float(0).toVar();
          const look = (i: number, count: number, more: number): void => {
            const r = Math.sqrt((i + 0.5) / count), a = i * 2.39996 + more;
            const o = vec2(spinA.mul(Math.cos(a) * r).sub(spinB.mul(Math.sin(a) * r)), spinB.mul(Math.cos(a) * r).add(spinA.mul(Math.sin(a) * r))).mul(radius);
            sum.addAssign(this.gpu.webgpu ? texture(this.depth, at.add(o)).depth(int(index)).compare(depth).r : this.plainCompare(at.add(o), index, depth));
          };
          for (let i = 0; i < taps; i++) look(i, taps, 0);
          lit.assign(sum.div(taps));
          // A wide soft edge needs more looks, or it falls apart into dots. Only the edge itself pays for them, and only close by.
          if (this.quality.softShadows && taps >= 8 && index < 2 && !PLAIN.has('edges')) If(lit.greaterThan(0.01).and(lit.lessThan(0.99)), () => { for (let i = 0; i < 14; i++) look(i, 14, 1.1); lit.assign(sum.div(taps + 14)); });
          if (index === this.slices.length - 1) lit.assign(mix(lit, 1, smoothstep(0.75, 0.9, edge)));
        });
      });
    });
    return lit.mul(slope.greaterThan(0).select(1, 0));
  })();

  /** One hard lookup, for fog and particles. */
  readonly sunAtPoint = (position: Node): Node => Fn(() => {
    const lit = float(1).toVar(), found = float(0).toVar(), p = this.project(position).toConst();
    If(this.strength.greaterThan(0.5), () => {
      this.slices.forEach((slice, index) => {
        const at = p.xy.sub(slice.region.xy).div(slice.region.z).toConst();
        If(found.lessThan(0.5).and(at.abs().x.max(at.abs().y).lessThan(0.97)), () => {
          found.assign(1);
          // A plain read also works in vertex shaders, where comparison lookups do not.
          lit.assign(this.plainCompare(at.mul(vec2(0.5, -0.5)).add(0.5), index, this.depthAt(p.z.add(0.05), slice)));
        });
      });
    });
    return lit;
  })();
}

/** Milliseconds between two drawings of the map of heights. A hair less than a fifth of a second, or six pictures at 30 a second would sometimes be seven. */
const EVERY = 199;

/** Looks straight down on everything that never moves and on the parts of houses that do (`Layer.roof`): what is under a roof, how deep a street is, where water pools. */
export class Cover {
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 800);
  private readonly rt: THREE.RenderTarget; private readonly material = new THREE.NodeMaterial();
  private stale = true; private drawnAt = -Infinity; private readonly half = 96; private readonly gpu: Gpu; private readonly scene: THREE.Scene; private readonly size: number; private readonly taps: [number, number];
  /** World centre x and z, half width, and the height of the camera. */
  private readonly region: Node = uniform(new THREE.Vector4(1e6, 1e6, 96, 400)).setGroup(renderGroup);
  private readonly box = new THREE.Box3();
  /** The heights again, and under them a small map of the light that sunny ground and walls send back. One texture, because a material may only read sixteen. */
  private readonly sheet: THREE.RenderTarget | null = null; private readonly draw: Pass | null = null; private readonly lastSun = new THREE.Vector3();

  constructor(gpu: Gpu, scene: THREE.Scene, quality: Quality) {
    this.gpu = gpu; this.scene = scene; this.size = quality.coverSize; this.taps = quality.coverTaps;
    const depth = new THREE.DepthTexture(this.size, this.size, THREE.FloatType);
    depth.name = 'Cover'; depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.rt = new THREE.RenderTarget(this.size, this.size, { count: 0, depthTexture: depth, generateMipmaps: false });
    const c = this.camera;
    c.left = c.bottom = -this.half; c.right = c.top = this.half; c.layers.mask = 1 << Layer.fixed | 1 << Layer.roof;
    c.up.set(0, 0, -1);
    this.material.colorNode = tsl.vec4(0, 0, 0, 1);
    this.material.name = 'Cover';
    if (!gpu.webgpu || this.size < 1024 || PLAIN.has('returned')) return;
    this.sheet = target('Cover sheet', this.size, this.size + RETURNED, { type: THREE.FloatType, format: THREE.RedFormat, filter: THREE.NearestFilter });
    this.draw = new Pass('Returned light', this.sheetNode());
  }

  /** Heights in the upper square, returned light below it: three numbers of 8 bits packed into one that a float holds exactly. */
  private readonly sheetNode = (): Node => Fn(() => {
    const at = ivec2(screenCoordinate.xy).toConst(), out = float(0).toVar(), N = RETURNED;
    If(at.y.lessThan(this.size), () => { out.assign(this.measured(vec2(at).add(0.5).div(this.size))); }).ElseIf(at.x.lessThan(N), () => {
      const cell = vec2(at.sub(ivec2(0, this.size))).add(0.5).div(N).toConst(), here = this.region.xy.add(cell.mul(2).sub(1).mul(this.region.z)).toConst();
      const height = (xz: Node): Node => this.measured(xz.sub(this.region.xy).div(this.region.z.mul(2)).add(0.5));
      const sun = environment.sunDirection, along = sun.xz.length().max(1e-3).toConst(), way = sun.xz.div(along).toConst(), climb = sun.y.div(along).toConst();
      // Does the sun reach a point? The heights alone answer that well enough for light that is about to be smeared over metres.
      const reached = (xz: Node, y: Node): Node => {
        const free = float(1).toVar();
        for (const far of [1.3, 2.8, 5, 9, 16, 28, 50]) free.assign(free.min(smoothstep(0.8, 0.1, height(xz.add(way.mul(far))).sub(y).sub(climb.mul(far)))));
        return free;
      };
      // The street next to a house, not its roof: the lowest place close by.
      const floor = height(here).toVar();
      for (const [x, y] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) floor.assign(floor.min(height(here.add(vec2(x, y))).max(-500)));
      const ground = float(0).toVar(), weight = float(1e-3).toVar(), wall = vec2(0).toVar();
      Loop(LOOKS, ({ i }: { i: Node }) => {
        const t = float(i).add(0.5).div(LOOKS).toConst(), r = t.sqrt().mul(11).toConst(), a = float(i).mul(2.39996).toConst();
        const there = here.add(vec2(a.cos(), a.sin()).mul(r)).toConst(), h = height(there).toConst();
        If(h.sub(floor).lessThan(1.2), () => { const w = float(1).div(r.mul(r).mul(0.05).add(1)).toConst(); ground.addAssign(reached(there, h.add(0.25)).mul(w)); weight.addAssign(w); });
      });
      // The first tall thing in each direction, across a whole street. We see the side that looks at us, and the sun is on it if it stands behind us.
      Loop(WAYS, ({ i }: { i: Node }) => {
        const a = float(i).add(0.5).mul(2 * Math.PI / WAYS).toConst(), side = vec2(a.cos(), a.sin()).toConst(), facing = side.dot(way).mul(-1).max(0).mul(along).toConst(), far = float(0).toVar(), tall = float(0).toVar();
        If(facing.greaterThan(0.05), () => {
          for (const r of [2.5, 5, 8, 12, 17, 22, 28]) If(far.equal(0), () => { const rise = height(here.add(side.mul(r))).sub(floor).toConst(); If(rise.greaterThan(1.8), () => { far.assign(r); tall.assign(rise); }); });
          If(far.greaterThan(0), () => {
            // How much of the view it fills upward, and whether the sun reaches it at the height of a first floor.
            const up = tall.div(far).toConst(), fills = up.div(up.mul(up).add(1).sqrt()).toConst();
            wall.addAssign(side.mul(facing).mul(fills).mul(reached(here.add(side.mul(far.mul(0.8))), floor.add(tall.mul(0.5).min(3.5)))));
          });
        });
      });
      const g = ground.div(weight).clamp().toConst(), d = wall.mul(2 / WAYS).clamp(-1, 1).mul(0.5).add(0.5).toConst();
      const byte = (x: Node): Node => x.mul(255).add(0.5).floor();
      out.assign(byte(g).add(byte(d.x).mul(256)).add(byte(d.y).mul(65536)));
    });
    return vec4(out, 0, 0, 1);
  })();

  /**
   * Light that comes back from around a place. x: how much of the ground nearby lies in the sun, 0..1. y and z: which way sunny walls stand, longer the more
   * there is of them. Outside the map all ground counts as sunny.
   */
  readonly returned = (xz: Node, noise: Node): Node => {
    if (!this.sheet) return vec3(1, 0, 0);
    const cell = this.region.z.mul(2 / RETURNED), at = xz.add(vec2(noise, noise.mul(7.13).fract()).sub(0.5).mul(cell)).sub(this.region.xy).div(this.region.z.mul(2)).add(0.5).toConst();
    const packed = textureLoad(this.sheet.texture, ivec2(at.clamp(0, 0.9999).mul(RETURNED)).add(ivec2(0, this.size))).r.toConst();
    const read = vec3(packed.mod(256), packed.div(256).floor().mod(256).sub(127.5).mul(2), packed.div(65536).floor().sub(127.5).mul(2)).div(255);
    const edge = at.sub(0.5).abs().toConst();
    return mix(read, vec3(1, 0, 0), smoothstep(0.42, 0.49, edge.x.max(edge.y)));
  };

  /** Something in the map has changed. `now`: everything has, as after a shader that came late, and the next picture needs it. */
  changed(box?: THREE.Box3, now = false): void {
    const r = this.region.value;
    if (now) this.drawnAt = -Infinity;
    if (!box || (box.max.x > r.x - this.half && box.min.x < r.x + this.half && box.max.z > r.y - this.half && box.min.z < r.y + this.half)) this.stale = true;
  }

  /**
   * To draw it costs the main thread about 2 ms and the graphics chip 1 to 2, however little has changed, and while a house falls something changes in
   * every picture: pieces that move, panels that break, streets. So there is one clock for all who ask: five times a second at most. What changed in
   * between waits for the next turn, so the last change is always drawn.
   */
  update(eye: THREE.Vector3): void {
    const r = this.region.value, step = 24, now = performance.now();
    if (Math.abs(eye.x - r.x) > step || Math.abs(eye.z - r.y) > step || Math.abs(eye.y + 400 - r.w) > 200) {
      const texel = 2 * this.half / this.size * 8;
      r.x = Math.round(eye.x / texel) * texel; r.y = Math.round(eye.z / texel) * texel; r.w = Math.round(eye.y / 50) * 50 + 400;
      this.stale = true; this.drawnAt = -Infinity;
    }
    // The sun creeps on. A third of a degree moves the edge of a long shadow by less than a cell.
    const sun = environment.sunDirection.value, turned = !!this.draw && this.lastSun.distanceToSquared(sun) > 3.6e-5;
    if (!this.stale || now - this.drawnAt < EVERY) { if (turned) { this.lastSun.copy(sun); this.draw!.render(this.gpu, this.sheet); } return; }
    this.stale = false; this.drawnAt = now;
    const { renderer } = this.gpu, c = this.camera;
    c.position.set(r.x, r.w, r.y); c.lookAt(r.x, 0, r.y); c.updateMatrixWorld();
    const before = this.scene.overrideMaterial;
    this.scene.overrideMaterial = this.material;
    this.gpu.begin('Cover');
    renderer.setRenderTarget(this.rt);
    // Glass is no roof, and its fog would read the map that is being drawn.
    const clear = renderer.transparent; renderer.transparent = false;
    renderer.render(this.scene, c);
    renderer.transparent = clear;
    this.gpu.end();
    this.scene.overrideMaterial = before;
    if (this.draw) { this.lastSun.copy(sun); this.draw.render(this.gpu, this.sheet); }
  }

  /** Height in the map as it was drawn. `at` 0..1. */
  private measured(at: Node): Node {
    const depth = textureLoad(this.rt.depthTexture!, ivec2(at.clamp(0, 0.9999).mul(this.size))).r;
    return this.region.w.sub((this.gpu.renderer.reversedDepthBuffer ? depth.oneMinus() : depth).mul(800));
  }

  /** Height of the highest fixed thing at a place. Very low outside the map. */
  readonly heightAt = (xz: Node): Node => {
    const at = xz.sub(this.region.xy).div(this.region.z.mul(2)).add(0.5).toVar();
    const height = this.sheet ? textureLoad(this.sheet.texture, ivec2(at.clamp(0, 0.9999).mul(this.size))).r : this.measured(at);
    const inside = at.x.min(at.y).greaterThan(0).and(at.x.max(at.y).lessThan(1));
    return inside.select(height, -1e4);
  };

  /** The most of `open` that a point right under the edge of a roof can have: half of the looks go outward. */
  get brink(): number { const n = Math.min(4, this.taps[0]); return Math.ceil(n / 2) / n; }

  /** 1 under open sky, 0 under anything. `noise` 0..1 hides the grid of the map, the antialiasing smooths it out. */
  readonly open = Fn(([position, noise]: Node[]) => {
    const sum = float(0).toVar(), turn = noise.mul(1.5708).toConst(), a = turn.cos().toConst(), b = turn.sin().toConst(), reach = noise.mul(7.13).fract().mul(0.24).add(0.07).toConst();
    const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].slice(0, this.taps[0]);
    for (const [x, y] of around) {
      const off = vec2(a.mul(x).sub(b.mul(y)), a.mul(y).add(b.mul(x))).mul(reach);
      sum.addAssign(float(1).sub(smoothstep(0.2, 0.55, this.heightAt(position.xz.add(off)).sub(position.y))));
    }
    return sum.div(around.length);
  }, { position: 'vec3', noise: 'float', return: 'float' });

  /** 1 if a reflection leaving a point reaches the sky, 0 if a building is in the way. */
  readonly clearPath = Fn(([position, direction, noise]: Node[]) => {
    const flat = direction.xz.toConst(), blocked = float(0).toVar();
    for (const reach of [1.6, 5, 14, 34]) {
      const t = noise.mul(0.7).add(0.65).mul(reach).toConst();
      blocked.assign(blocked.max(smoothstep(0.2, 0.9, this.heightAt(position.xz.add(flat.mul(t))).sub(position.y).sub(direction.y.mul(t)))));
    }
    return blocked.oneMinus().mul(smoothstep(-0.12, 0.02, direction.y));
  }, { position: 'vec3', direction: 'vec3', noise: 'float', return: 'float' });

  /** 1 where a light can be seen from here past the houses, 0 with a storey or more of one in between. A roof on posts does not count: light comes in below it. */
  readonly pastHouses = Fn(([position, direction, distance]: Node[]) => {
    const blocked = float(0).toVar();
    for (const [reach, most] of [[2.2, 0.35], [6, 0.7]] as const) {
      const t = distance.mul(most).min(reach).toConst();
      blocked.assign(blocked.max(smoothstep(3.2, 5, this.heightAt(position.xz.add(direction.xz.mul(t))).sub(position.y).sub(direction.y.mul(t)))));
    }
    return blocked.mul(-0.94).add(1);
  }, { position: 'vec3', direction: 'vec3', distance: 'float', return: 'float' });

  /** Share of the sky that light can come from, looking past the buildings around a point. */
  readonly skyShare = (position: Node, noise: Node): Node => this.skyView(position, noise, float(0)).w;
  /** The same in w. x and z: which way the open part of the sky lies, 0 where all sides are alike. y: 1 right under something low, such as a car. Only of use for floors. `floor`: 1 for what faces up. */
  readonly skyView = Fn(([position, noise, floor]: Node[]) => {
    const total = float(0).toVar(), way = vec2(0).toVar(), turn = noise.mul(1.0472).toConst();
    const count = PLAIN.has('sky') ? 2 : this.taps[1];
    for (let i = 0; i < count; i++) {
      const a = turn.mul(6 / count).add(i * 2 * Math.PI / count), reach = float([0.9, 6.5, 2.6, 11][i]).mul(noise.mul(0.4).add(0.8)).toConst();
      const side = vec2(a.cos(), a.sin()).toConst(), rise = this.heightAt(position.xz.add(side.mul(reach))).sub(position.y).max(0).div(reach);
      const free = rise.mul(rise).add(1).sqrt().reciprocal().toConst();
      total.addAssign(free); way.addAssign(side.mul(free));
    }
    // Half of the looks from a floor right under the edge of a roof go outside, and every room had a pale strip along its outer walls. See `brink`.
    const some = this.open(position, noise).toConst(), covered = mix(some, smoothstep(this.brink, 1, some), floor).toConst();
    // Light finds its way under a porch. Under a car it hardly does.
    const roof = this.heightAt(position.xz).sub(position.y).toConst(), low = roof.greaterThan(0.3).and(roof.lessThan(2)).select(covered.oneMinus(), 0).toConst();
    return vec4(way.x.div(count), low, way.y.div(count), total.div(count).mul(covered.mul(0.72).add(0.28)));
  }, { position: 'vec3', noise: 'float', floor: 'float', return: 'vec4' });

  /** How far a place sits below its surroundings, in metres. Rain gathers there. */
  readonly hollow = Fn(([position, noise]: Node[]) => {
    // The map has cells, and read straight they would show as square puddles. The noise shifts each look by up to a cell.
    const sum = float(0).toVar(), shift = vec2(noise, noise.mul(7.13).fract()).sub(0.5).mul(this.region.z.mul(2 / this.size)).toConst();
    for (const [x, y] of [[-1.4, -0.6], [0.6, -1.4], [1.4, 0.6], [-0.6, 1.4]]) {
      const rise = this.heightAt(position.xz.add(vec2(x, y)).add(shift)).sub(position.y).toConst();
      // A bush or a bench is not a bank that water runs down.
      sum.addAssign(rise.clamp(-0.12, 0.12).mul(smoothstep(0.55, 0.3, rise.abs())));
    }
    return sum.mul(0.25);
  }, { position: 'vec3', noise: 'float', return: 'float' });
}

