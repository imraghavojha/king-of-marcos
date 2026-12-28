import * as THREE from 'three/webgpu';
import { Pass, distanceFromDepth, internalUv, isLit, luma, noiseAt, octDecode, octEncode, pixelNoise, target, viewPositionAt, worldDirection, worldFromView, type Gpu } from './gpu.ts';
import { farGlow, fogAt, fogDepth, fogGlow, indoors, mistDepth } from './fog.ts';
import { aboveSkyline, indirectShare, roomShare, wallLight } from './lighting.ts';
import { eachLight } from './lights.ts';
import type { Bodies } from './bodies.ts';
import type { Probes } from './probes.ts';
import { PLAIN, type Quality } from './quality.ts';
import { Layer, type Cover, type Shadows } from './shadows.ts';
import { skyMirror, type Sky } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, If, Loop, Break, int, ivec2, vec2, vec3, vec4, float, uv, texture, textureLoad, mrt, output, diffuseColor, metalness, normalWorld, roughness, mix, smoothstep, uniform, screenCoordinate, positionLocal, positionPrevious, modelWorldMatrix } = tsl;

/** Screen motion since last frame, 0..1 across the picture. */
export class Motion extends THREE.VelocityNode {
  static get type(): string { return 'SceneMotion'; }
  override update(state: Parameters<THREE.VelocityNode['update']>[0]) {
    const result = super.update(state);
    // A checkpoint may reuse a mesh last seen at the end of its fall.
    if (state.object?.userData.resetMotion) this.previousModelWorldMatrix.value.copy(state.object.matrixWorld);
    return result;
  }
  override setup(builder: Node): Node {
    const node = builder.material.positionNode;
    const before = node && !node.isMoving ? positionLocal : positionPrevious;
    const now = frame.viewProjection.mul(modelWorldMatrix.mul(vec4(positionLocal, 1))).toVarying();
    const last = frame.previousViewProjection.mul((this as Node).previousModelWorldMatrix.mul(vec4(before, 1))).toVarying();
    return now.xy.div(now.w).sub(last.xy.div(last.w)).mul(vec2(0.5, -0.5));
  }
}

const onFixedLayer = (): Node => uniform(0).onObjectUpdate(({ object }: { object: THREE.Object3D }) => (object.layers.mask & 1 << Layer.fixed ? 1 : 0));

/** Everything that happens on screen between the opaque scene and the antialiasing. */
export class Screen {
  readonly width: number; readonly height: number;
  /** The opaque scene. color: light, with the indirect share in alpha. normal: direction, roughness, 1 if fixed. */
  readonly opaque: THREE.RenderTarget; readonly opaqueColor: THREE.RenderTarget;
  readonly color: THREE.Texture; readonly normal: THREE.Texture; readonly motion: THREE.Texture; readonly base: THREE.Texture | null;
  readonly depth: THREE.DepthTexture;
  readonly outputs: Node;
  /** The lit picture with fog, then with transparent things on top. */
  readonly lit: THREE.RenderTarget; readonly over: THREE.RenderTarget; readonly behind: THREE.RenderTarget;
  /** Distance in metres at half size. */
  readonly far: THREE.RenderTarget;
  /** The same at full size, for flames. The half-size one alternates between near and far, and whatever ends at it gets saw teeth. */
  readonly sharp: THREE.RenderTarget; private readonly sharpPass: Pass;
  private readonly occlusion: THREE.RenderTarget; private occlusionOld: THREE.RenderTarget; private occlusionNew: THREE.RenderTarget;
  private readonly occlusionOldNode: Node; private readonly occlusionNode: Node;
  /** Rain and snow, colour times cover. */
  readonly air: THREE.RenderTarget;
  private readonly mirror: THREE.RenderTarget | null; private readonly shafts: THREE.RenderTarget; private readonly rays: THREE.RenderTarget;
  private readonly farPass: Pass; private readonly occlusionPass: Pass; private readonly settlePass: Pass; private readonly mirrorPass: Pass | null; private readonly shaftPass: Pass; private readonly softenPass: Pass; private readonly composePass: Pass;
  private readonly gpu: Gpu; private readonly shaftDivide: number; private readonly settles: boolean; private readonly thrifty: boolean; private mirrored = false;

  constructor(gpu: Gpu, quality: Quality, width: number, height: number, sky: Sky, shadows: Shadows, cover: Cover, probes: Probes, bodies: Bodies) {
    this.gpu = gpu; this.settles = quality.settleOcclusion; this.thrifty = quality.reflectionSteps < 10; this.width = width; this.height = height;
    const rt = this.opaque = target('output', width, height, { depth: true });
    const add = (name: string, format: THREE.PixelFormat, type: THREE.TextureDataType): THREE.Texture => {
      const t = rt.texture.clone();
      t.name = name; t.format = format; t.type = type;
      rt.textures.push(t);
      return t;
    };
    this.color = rt.texture;
    this.normal = add('normal', THREE.RGBAFormat, THREE.HalfFloatType);
    this.motion = add('velocity', THREE.RGFormat, THREE.HalfFloatType);
    this.base = quality.reflectionSteps > 0 ? add('base', THREE.RGBAFormat, THREE.UnsignedByteType) : null;
    this.depth = new THREE.DepthTexture(width, height, THREE.FloatType);
    this.depth.name = 'Scene depth';
    rt.depthTexture = this.depth;
    const lightFrom = Fn((_: Node, { material }: Node) => {
      if (!isLit(material)) return vec4(output.rgb.min(400), 0);
      return vec4(output.rgb.mul(frame.exposure).min(400), indirectShare);
    });
    const outputs: Record<string, Node> = {
      output: lightFrom(),
      // The last one says two things: a whole 1 for things that never move, and up to a half more for the share of a baked room.
      normal: Fn((_: Node, { material }: Node) => vec4(octEncode(normalWorld), roughness, isLit(material) ? onFixedLayer().add(roomShare.clamp().mul(0.49)) : onFixedLayer()))(),
      velocity: new Motion() as Node,
    };
    if (this.base) outputs.base = Fn((_: Node, { material }: Node) => isLit(material) ? vec4(diffuseColor.rgb, metalness) : vec4(0))();
    this.outputs = mrt(outputs);

    const shared = (name: string, texture0: THREE.Texture, depth: THREE.DepthTexture | null): THREE.RenderTarget => {
      const t = new THREE.RenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: !!depth, generateMipmaps: false, ...(depth ? { depthTexture: depth } : {}) });
      t.texture.dispose(); t.textures[0] = texture0; t.texture.name ||= name;
      return t;
    };
    this.opaqueColor = shared('Decals', this.color, null);
    this.lit = target('Lit', width, height);
    this.over = shared('Transparent', this.lit.texture, this.depth);
    this.behind = target('Behind', width, height);
    // Targets that share a texture have to exist before the first draw, or each one would replace it.
    for (const t of [this.over, this.opaqueColor, this.lit, this.opaque]) gpu.renderer.initRenderTarget(t);
    const w2 = width >> 1, h2 = height >> 1;
    this.far = target('Distance', w2, h2, { type: THREE.FloatType, format: THREE.RedFormat, filter: THREE.NearestFilter });
    this.sharp = target('Distance, full size', width, height, { type: THREE.FloatType, format: THREE.RedFormat, filter: THREE.NearestFilter });
    this.sharpPass = new Pass('Distance, full size', Fn(() => vec4(distanceFromDepth(textureLoad(this.depth, ivec2(screenCoordinate.xy)).r), 0, 0, 1))());
    this.occlusion = target('Occlusion', w2, h2); this.occlusionOld = target('Occlusion A', w2, h2); this.occlusionNew = target('Occlusion B', w2, h2);
    this.occlusionOldNode = texture(this.occlusionOld.texture); this.occlusionNode = texture(this.occlusionNew.texture);
    this.mirror = quality.reflectionSteps > 0 ? target('Reflections', w2, h2) : null;
    this.air = target('Falling', width, height);
    this.shaftDivide = 4;
    this.shafts = target('Shafts', Math.ceil(width / this.shaftDivide), Math.ceil(height / this.shaftDivide)); this.rays = target('Shaft rays', this.shafts.width, this.shafts.height);

    const farAt = (view: Node): Node => texture(this.far.texture, internalUv(view)).level(0).r;

    // Half-size distance. Alternating nearest and farthest keeps both sides of an edge represented.
    this.farPass = new Pass('Distance', Fn(() => {
      const at = ivec2(screenCoordinate.xy).mul(2).toConst();
      const d = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => distanceFromDepth(textureLoad(this.depth, at.add(ivec2(x, y))).r));
      const least = d[0].min(d[1]).min(d[2]).min(d[3]), most = d[0].max(d[1]).max(d[2]).max(d[3]);
      const odd = int(screenCoordinate.x).add(int(screenCoordinate.y)).mod(2).equal(0);
      return vec4(odd.select(least, most.greaterThan(least.mul(1.6)).select(least, most)), 0, 0, 1);
    })());

    // Occlusion from the horizon in a few directions, and on High the light those occluders send back.
    this.occlusionPass = new Pass('Occlusion', Fn(() => {
      const at = uv().toConst(), distance = farAt(at).toConst();
      const result = vec4(0, 0, 0, 1).toVar();
      If(distance.lessThan(260), () => {
        const corner = ivec2(screenCoordinate.xy).mul(2).toConst(), mine = corner.toVar();
        // The distance is that of one of four pixels. At an edge the surface has to be that pixel's too, or the wall is judged with the back of whoever stands before it.
        for (const [x, y] of [[1, 0], [0, 1], [1, 1]]) If(distanceFromDepth(textureLoad(this.depth, mine).r).sub(distance).abs().greaterThan(distance.mul(0.02)), () => { mine.assign(corner.add(ivec2(x, y))); });
        const p = viewPositionAt(at, distance.mul(0.9985)).toConst(), facing = octDecode(textureLoad(this.normal, mine).xy).toConst(), n = frame.view.mul(vec4(facing, 0)).xyz.toConst(), v = p.negate().normalize().toConst();
        // Two patterns that know nothing of each other. The same one a few pixels on is only shifted by a constant: then each direction always
        // looks at the same distance, and every lamp gets a spiral on the wall behind it.
        const noise = pixelNoise().toConst(), other = noiseAt(screenCoordinate.yx.add(vec2(37, 17)), 0).add(frame.index.mod(64).mul(0.7548777)).fract().toConst();
        const reach = distance.mul(0.025).add(1.5).toConst();
        const pixels = reach.mul(frame.lens.y).mul(0.5).div(distance).min(0.22).toConst();
        const seen = float(0).toVar(), light = vec3(0).toVar();
        for (let s = 0; s < quality.aoSlices; s++) {
          const angle = noise.add(s).mul(Math.PI / quality.aoSlices).toConst();
          const way = vec2(angle.cos(), angle.sin()).toConst();
          const flat = vec3(way, 0).sub(v.mul(vec3(way, 0).dot(v))).toConst();
          const axis = flat.cross(v).normalize().toConst();
          const inPlane = n.sub(axis.mul(n.dot(axis))).toConst(), length = inPlane.length().max(1e-4).toConst();
          const cosN = inPlane.dot(v).div(length).clamp().toConst();
          const tilt = flat.dot(inPlane).greaterThanEqual(0).select(1, -1).mul(cosN.acos()).toConst();
          const horizons = [1, -1].map((side) => {
            const least = tilt.add(side * Math.PI / 2).cos().toConst();
            const horizon = least.toVar();
            for (let i = 0; i < quality.aoSteps; i++) {
              const t = float(i).add(other).add(0.15).div(quality.aoSteps).toConst();
              const spot = at.add(way.mul(vec2(frame.size.y.div(frame.size.x), -1)).mul(t.mul(t).mul(pixels).add(0.0016)).mul(side)).toConst();
              const there = viewPositionAt(spot, farAt(spot)).sub(p).toConst(), gap = there.length().max(1e-4).toConst();
              const weight = gap.div(reach).oneMinus().clamp().toConst();
              // Whatever stands well in front of the surface lets light past behind it. The picture does not show that, so it counts for less, or people wear a dark cloud on the wall.
              const free = smoothstep(0.15, 0.6, there.dot(v)).mul(0.9).oneMinus();
              const rise = mix(least, there.div(gap).dot(v), smoothstep(0, 0.6, weight).mul(free)).toConst();
              const inside = spot.x.min(spot.y).greaterThan(0).and(spot.x.max(spot.y).lessThan(1));
              If(inside.and(rise.greaterThan(horizon)), () => {
                if (quality.bounce) {
                  // Small bright things such as bulbs and phones light a room as lamps do, through render.lights. Here they would only draw rings,
                  // because the few places looked at either hit them or miss them.
                  const source = texture(this.color, internalUv(spot)).level(0).rgb.min(1.2);
                  light.addAssign(source.mul(rise.sub(horizon)).mul(n.dot(there.div(gap)).max(0)).mul(1.25));
                }
                horizon.assign(rise);
              });
            }
            return horizon.clamp(-1, 1).acos().mul(side);
          });
          const arc = (h: Node): Node => cosN.add(h.mul(2).mul(tilt.sin())).sub(h.mul(2).sub(tilt).cos()).mul(0.25);
          seen.addAssign(length.mul(arc(horizons[0]).add(arc(horizons[1]))));
        }
        const open = seen.div(quality.aoSlices).clamp().pow(1.65).mul(bodies.left(worldFromView(p), facing));
        result.assign(vec4(light.div(quality.aoSlices), mix(open, 1, smoothstep(180, 260, distance))));
      });
      return result;
    })());

    // Averages occlusion over time so that two directions per pixel are enough.
    this.settlePass = new Pass('Occlusion settle', Fn(() => {
      const at = uv().toConst(), here = internalUv(at).toConst(), texel = vec2(1).div(vec2(w2, h2));
      const now = texture(this.occlusion.texture, here).level(0).toConst();
      const least = now.toVar(), most = now.toVar(), sum = now.toVar(), total = float(1).toVar(), depth = texture(this.far.texture, here).level(0).r.toConst();
      for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        // Only neighbours on the same surface. A bright back beside a shaded wall would draw a bright line round it.
        const spot = here.add(texel.mul(vec2(x, y))).toConst(), same = smoothstep(0.08, 0.03, texture(this.far.texture, spot).level(0).r.sub(depth).abs().div(depth)).toConst();
        const c = mix(now, texture(this.occlusion.texture, spot).level(0), same).toConst();
        least.assign(least.min(c)); most.assign(most.max(c)); sum.addAssign(c.mul(same)); total.addAssign(same);
      }
      const mean = sum.div(total).toConst();
      const then = at.sub(texture(this.motion, here).level(0).xy).toConst();
      const old = texture(this.occlusionOld.texture, internalUv(then)).level(0);
      this.settleOld = old;
      const known = then.x.min(then.y).greaterThan(0).and(then.x.max(then.y).lessThan(1));
      const kept = old.clamp(mix(mean, least, 0.9), mix(mean, most, 0.9));
      return known.select(mix(kept, mean, 0.12), mean);
    })());

    this.mirrorPass = this.mirror && this.base ? new Pass('Reflections', Fn(() => {
      const at = uv().toConst(), n4 = texture(this.normal, internalUv(at)).level(0).toConst(), distance = farAt(at).toConst();
      const result = vec4(0).toVar();
      // Satin paint and plaster only smear a lamp into rings, so they are left out.
      If(n4.z.lessThan(0.3).and(distance.lessThan(200)).and(n4.z.greaterThan(0)), () => {
        const p = viewPositionAt(at, distance).toConst(), n = frame.view.mul(vec4(octDecode(n4.xy), 0)).xyz.toConst(), v = p.normalize().toConst();
        const ray = v.reflect(n).toConst(), noise = pixelNoise().toConst();
        const step = distance.mul(0.035).add(0.12).toVar(), t = step.mul(noise.add(0.3)).toVar(), hit = float(0).toVar(), before = float(0).toVar();
        const project = (q: Node): Node => {
          const ndc = q.xy.mul(frame.lens.xy).div(q.z.negate()).sub(frame.lens.zw);
          return vec2(ndc.x.mul(0.5).add(0.5), float(0.5).sub(ndc.y.mul(0.5)));
        };
        const spot = vec2(0).toVar();
        Loop(quality.reflectionSteps, () => {
          const q = p.add(ray.mul(t)).toConst();
          If(q.z.greaterThan(-0.1), () => { Break(); });
          spot.assign(project(q));
          If(spot.x.min(spot.y).lessThan(0).or(spot.x.max(spot.y).greaterThan(1)), () => { Break(); });
          const gap = q.z.negate().sub(farAt(spot)).toConst();
          If(gap.greaterThan(0).and(gap.lessThan(step.mul(1.6).add(0.25))), () => { hit.assign(1); Break(); });
          before.assign(t); step.mulAssign(1.28); t.addAssign(step);
        });
        If(hit.greaterThan(0.5), () => {
          for (let i = 0; i < 4; i++) {
            const mid = before.add(t).mul(0.5).toConst(), q = p.add(ray.mul(mid)).toConst();
            const under = q.z.negate().greaterThan(farAt(project(q)));
            t.assign(under.select(mid, t)); before.assign(under.select(before, mid));
          }
          const found = p.add(ray.mul(t)).toConst(); spot.assign(project(found));
          // The steps grow to many metres. A ray that passes far behind a wall has not hit it, or roofs would mirror a dark house in place of the sky.
          const slack = distance.add(t).mul(0.02).add(0.2).toConst(), close = smoothstep(slack, slack.mul(0.5), found.z.negate().sub(farAt(spot)).abs()).toConst();
          const edge = spot.min(spot.oneMinus()).toConst(), sure = smoothstep(0, 0.08, edge.x).mul(smoothstep(0, 0.08, edge.y)).mul(float(1).sub(smoothstep(0.14, 0.3, n4.z))).mul(close);
          // The rougher the surface and the farther the thing, the wider the smear. A satin floor must not mirror a lamp.
          const smear = n4.z.mul(n4.z).mul(t).mul(0.75).mul(frame.lens.y).div(distance.add(t)).min(0.12).toConst(), turn = noise.mul(6.2831853).toConst();
          const sum = vec3(0).toVar(), weight = float(0).toVar(), taps = quality.reflectionSteps > 10 ? 5 : 3;
          for (let i = 0; i < taps; i++) {
            const a = turn.add(i * 2.39996), r = Math.sqrt(i / taps);
            const c = texture(this.color, internalUv(spot.add(vec2(a.cos(), a.sin()).mul(smear.mul(r)).mul(vec2(frame.size.y.div(frame.size.x), 1))))).level(0).rgb.min(9).toConst();
            const w = float(1).div(luma(c).mul(n4.z.mul(9)).add(1)).toConst();
            sum.addAssign(c.mul(w)); weight.addAssign(w);
          }
          result.assign(vec4(sum.div(weight.max(1e-4)), sure));
        });
      });
      return result;
    })()) : null;

    // Light caught by the fog on the way to each pixel: sun between the buildings, lamps with halos.
    const REACH = 170;
    this.shaftPass = new Pass('Shafts', Fn(() => {
      const at = uv().toConst(), dir = worldDirection(at).toConst(), along = dir.length().toConst(), unit = dir.div(along).toConst();
      const end = farAt(at).mul(along).min(REACH).toConst();
      // Sixteen neighbours each start at a different depth, and the next pass averages exactly those sixteen.
      const half = (a: Node): Node => a.x.mul(0.5).add(a.y.mul(a.y).mul(0.75)).fract(), pixel = screenCoordinate.xy.floor().toConst();
      const noise = half(pixel.mul(0.5).floor()).mul(0.25).add(half(pixel)).add(frame.index.mul(0.618034).fract().mul(0.0625)).toConst(), light = vec3(0).toVar(), left = float(1).toVar(), last = float(0).toVar(), passed = float(0).toVar();
      const looks = PLAIN.has('shafts') ? Math.round(quality.shaftSteps * 0.56) : quality.shaftSteps;
      Loop(looks, ({ i }: Node) => {
        const share = float(i).add(noise).div(looks).toConst(), t = share.mul(share).mul(end).toConst(), step = t.sub(last).toConst();
        last.assign(t);
        const p = frame.cameraPosition.add(unit.mul(t)).toConst(), inside = cover.heightAt(p.xz).greaterThan(p.y.add(0.3)).toConst(), thick = inside.select(environment.roomAir, fogAt(p.y)).toConst();
        const sun = shadows.sunAtPoint(p), open = inside.select(0.15, 1);
        const source = fogGlow(unit, sun, open).toVar(), shown = inside.select(1, environment.outdoors);
        // Close to a lamp the light changes faster than these few steps can follow, which used to show as dots. The falloff along a
        // straight piece of the ray has an exact average, so use that instead of the value at one point.
        eachLight(p, ({ direction, lux, distance: d, core }) => {
          const ahead = direction.dot(unit).mul(d).toConst(), side = d.mul(d).sub(ahead.mul(ahead)).max(0).add(0.35).sqrt().toConst();
          const mean = ahead.negate().div(side).atan().sub(ahead.negate().sub(step).div(side).atan()).div(side.mul(step.max(1e-3)));
          // Mist round a big fire glows, mist at the lens does not. Lit evenly it would lie over the whole picture like milk.
          const near = core.greaterThan(0).select(float(1.3).div(d.mul(d).div(core.max(1).mul(6)).add(1)).mul(mix(1, unit.dot(direction).max(0).pow(8).mul(0.85).add(0.15), smoothstep(6, 16, d))), 1);
          source.addAssign(lux.mul(d.mul(d).add(core)).mul(mean).mul(unit.dot(direction).mul(0.4).add(0.65)).mul(near).mul(0.09).mul(core.greaterThan(0).select(float(1), environment.halo)));
        });
        // The mist is shallower than a step is long, so what lies in between is taken exactly.
        const mist = mistDepth(unit, t).toConst(), more = mist.sub(passed).max(0).toConst(); passed.assign(mist);
        const thin = thick.mul(step).add(inside.select(float(0), more)).negate().exp().toConst();
        light.addAssign(source.mul(shown).mul(left).mul(thin.oneMinus()));
        left.mulAssign(thin);
      });
      return vec4(light.mul(frame.exposure).min(200), end);
    })());

    this.softenPass = new Pass('Shafts soften', Fn(() => {
      const pixel = ivec2(screenCoordinate.xy).toConst(), here = textureLoad(this.rays.texture, pixel).a.toConst(), sum = vec4(0).toVar();
      for (let y = -1; y < 3; y++) for (let x = -1; x < 3; x++) {
        const c = textureLoad(this.rays.texture, pixel.add(ivec2(x, y)).clamp(ivec2(0), ivec2(this.rays.width - 1, this.rays.height - 1))).toConst();
        const w = c.a.sub(here).abs().div(here.mul(0.1).add(0.4)).negate().exp().add(1e-3).toConst();
        sum.addAssign(vec4(c.rgb.mul(w), w));
      }
      return vec4(sum.rgb.div(sum.a), here);
    })());

    this.composePass = new Pass('Compose', Fn(() => {
      const at = uv().toConst(), here = internalUv(at).toConst(), pixel = ivec2(screenCoordinate.xy).toConst();
      const raw = textureLoad(this.depth, pixel).r.toConst(), dir = worldDirection(at).toConst(), along = dir.length().toConst(), unit = dir.div(along).toConst();
      const nothing = gpu.renderer.reversedDepthBuffer ? raw.lessThanEqual(0) : raw.greaterThanEqual(1);
      const distance = distanceFromDepth(raw).toConst(), color = vec3(0).toVar(), length = float(24_000).toVar();
      If(nothing, () => {
        color.assign(sky.background(unit).mul(frame.exposure).mul(environment.outdoors).min(300));
      }).Else(() => {
        length.assign(distance.mul(along));
        const scene = textureLoad(this.color, pixel).toConst(), n4 = textureLoad(this.normal, pixel).toConst();
        const world = octDecode(n4.xy).toConst();
        // Nearest matches among the four half-size neighbours, so occlusion does not leak over edges.
        const texel = vec2(1).div(vec2(w2, h2)), corner = here.div(texel).sub(0.5).floor().add(0.5).mul(texel).toConst(), part = here.div(texel).sub(0.5).fract().toConst();
        const occlusion = vec4(0).toVar(), glint = vec4(0).toVar(), total = float(1e-4).toVar();
        for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const spot = corner.add(texel.mul(vec2(x, y))).toConst();
          const near = texture(this.far.texture, spot).level(0).r.sub(distance).abs().div(distance).mul(28).negate().exp().add(1e-3).mul((x ? part.x : part.x.oneMinus()).mul(y ? part.y : part.y.oneMinus()).add(0.01)).toConst();
          occlusion.addAssign(this.occlusionNode.sample(spot).level(0).mul(near));
          if (this.mirror) glint.addAssign(texture(this.mirror.texture, spot).level(0).mul(near));
          total.addAssign(near);
        }
        occlusion.divAssign(total); glint.divAssign(total);
        const contact = float(1).toVar();
        if (quality.contactShadows) If(distance.lessThan(28).and(world.dot(environment.sunDirection).greaterThan(0)).and(environment.sunDirection.y.greaterThan(0.01)), () => {
          const p = viewPositionAt(at, distance).toConst(), toSun = frame.view.mul(vec4(environment.sunDirection, 0)).xyz.toConst(), noise = pixelNoise().toConst();
          const reach = distance.mul(0.012).add(0.16).toConst();
          // Seen at a flat angle, neighbouring pixels are far apart in depth. That gap is not a shadow.
          const grain = distance.mul(2.4).div(frame.lens.y.mul(frame.size.y)).div(unit.negate().dot(world).max(0.03)).toConst();
          Loop(8, ({ i }: Node) => {
            const q = p.add(toSun.mul(float(i).add(noise).add(0.4).mul(reach.div(8)))).toConst();
            const ndc = q.xy.mul(frame.lens.xy).div(q.z.negate()).sub(frame.lens.zw);
            const spot = vec2(ndc.x.mul(0.5).add(0.5), float(0.5).sub(ndc.y.mul(0.5))).toConst();
            const gap = q.z.negate().sub(distanceFromDepth(textureLoad(this.depth, ivec2(spot.clamp(0, 0.9999).mul(frame.size))).r)).toConst();
            If(gap.greaterThan(distance.mul(0.0012).add(0.006).add(grain)).and(gap.lessThan(grain.add(0.22))), () => { contact.assign(0.12); Break(); });
          });
        });
        contact.assign(mix(contact, 1, smoothstep(18, 28, distance)));
        // Only what the sun or the moon gives can be taken away by it. By a lamp at night the moon's share is next to nothing.
        const gives = environment.sunColor.mul(this.base ? textureLoad(this.base, pixel).rgb.max(0.03) : vec3(0.3)).mul(world.dot(environment.sunDirection).max(0)).mul(frame.exposure).mul(1.25 / Math.PI).toConst(), has = scene.rgb.mul(scene.a.oneMinus()).toConst();
        const suns = gives.x.add(gives.y).add(gives.z).div(has.x.add(has.y).add(has.z).max(1e-6)).clamp().toConst();
        // Under cloud the main light comes from half the sky, so what stands around takes it away like all other light from there.
        contact.assign(mix(1, contact.mul(mix(1, occlusion.a, environment.blur.div(0.3).mul(0.85))), suns));
        // Lamps and fires pass through people and things, all but the four with a shadow map. So what is deep in a corner, under a sole, a knee, a car or something
        // that was dropped loses most of their light as well, or everything floats as soon as the light does not come from the sky.
        const held = occlusion.a.oneMinus().mul(smoothstep(40, 20, distance)).mul(suns.oneMinus()).mul(0.8).oneMinus().toConst();
        color.assign(scene.rgb.mul(mix(contact.mul(held), occlusion.a, scene.a)));
        // Where a sole meets the ground it is dark whatever the light comes from. With fires on all sides there is no other shadow, and people would hang in the air.
        if (quality.contactShadows) If(distance.lessThan(20).and(world.y.greaterThan(0.6)), () => {
          const spotOnGround = frame.cameraPosition.add(unit.mul(length)).toConst();
          const soles = bodies.soles(spotOnGround).toConst();
          If(soles.greaterThan(0).and(bodies.left(spotOnGround, vec3(0, 1, 0)).lessThan(0.8)), () => {
            const p = viewPositionAt(at, distance).toConst(), turn = pixelNoise().mul(Math.PI / 2).toConst(), other = noiseAt(screenCoordinate.yx, 0).toConst(), held = float(0).toVar();
            const grain = distance.mul(2.4).div(frame.lens.y.mul(frame.size.y)).div(unit.negate().dot(world).max(0.05)).toConst();
            for (let k = 0; k < 4; k++) for (const [far, less] of [[0.045, 1], [0.13, 0.6]] as const) {
              const a = turn.add(k * Math.PI / 2), side = vec3(a.cos(), 0.75, a.sin()), q = p.add(frame.view.mul(vec4(side, 0)).xyz.mul(other.mul(0.6).add(0.7).mul(far))).toConst();
              const ndc = q.xy.mul(frame.lens.xy).div(q.z.negate()).sub(frame.lens.zw), spot = vec2(ndc.x.mul(0.5).add(0.5), float(0.5).sub(ndc.y.mul(0.5))).toConst();
              const gap = q.z.negate().sub(distanceFromDepth(textureLoad(this.depth, ivec2(spot.clamp(0, 0.9999).mul(frame.size))).r)).toConst();
              held.addAssign(gap.greaterThan(grain.mul(0.5).add(0.004)).and(gap.lessThan(0.32)).select(less, 0));
            }
            color.mulAssign(mix(1, held.mul(-0.42).exp().mul(0.86).add(0.14), soles.mul(smoothstep(20, 14, distance))));
          });
        });
        if (this.base) {
          const base = textureLoad(this.base, pixel).toConst();
          if (quality.bounce) color.addAssign(occlusion.rgb.mul(base.rgb).mul(base.a.oneMinus()));
          If(glint.a.greaterThan(0.004), () => {
            const mirrored = unit.reflect(world).toConst(), f0 = mix(vec3(0.04), base.rgb, base.a);
            const edge = float(1).sub(unit.negate().dot(world).clamp()).pow(5).mul(n4.z.oneMinus());
            // Take out exactly what lighting.ts put there before, or the rest turns black: sky or walls outdoors, the baked light in a room.
            const point = frame.cameraPosition.add(unit.mul(length)).add(world.mul(0.1)).toConst(), noise = pixelNoise().toConst();
            const free = cover.clearPath(point, mirrored, noise).mul(aboveSkyline(world, mirrored)), room = n4.w.fract().mul(2).clamp().toConst();
            const outside = mix(wallLight(cover.skyShare(point.add(world.mul(0.05)), noise)), skyMirror(mirrored, n4.z), free).mul(frame.exposure);
            // Light that comes from all sides, read back from what it did to the surface.
            const inside = scene.rgb.mul(scene.a).div(base.rgb.max(0.04));
            const instead = glint.rgb.sub(mix(outside, inside, room)).mul(f0.add(vec3(1).sub(f0).mul(edge))).mul(glint.a);
            color.assign(color.add(instead).max(color.mul(0.35)));
          });
        }
        // Behind the window it is still night. A step along the surface's own direction tells the outside of a wall from its inside.
        If(environment.outdoors.lessThan(0.98), () => {
          color.mulAssign(mix(environment.outdoors, 1, probes.within(frame.cameraPosition.add(unit.mul(length)).add(world.mul(0.2)))));
        });
      });
      const within = fogDepth(unit, indoors(unit, length.min(REACH), pixelNoise())).toConst();
      const clear = fogDepth(unit, length).sub(within).negate().exp().toConst(), nearClear = fogDepth(unit, length.min(REACH)).sub(within).negate().exp().toConst();
      // Quarter size, so take the neighbours that saw about as much air as this pixel.
      const span = vec2(1).div(vec2(this.shafts.width, this.shafts.height)), from = here.div(span).sub(0.75).toConst(), base4 = from.floor().toConst(), part = from.sub(base4).toConst(), air = length.min(REACH).toConst();
      const beam = vec4(0).toVar();
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const c = textureLoad(this.shafts.texture, ivec2(base4.add(vec2(x, y)).clamp(vec2(0), vec2(this.shafts.width - 1, this.shafts.height - 1)))).toConst();
        const w = (x ? part.x : part.x.oneMinus()).mul(y ? part.y : part.y.oneMinus()).add(0.02).mul(c.a.sub(air).abs().div(air.mul(0.12).add(0.3)).negate().exp().add(1e-3));
        beam.addAssign(vec4(c.rgb.mul(w), w));
      }
      beam.divAssign(beam.a);
      const beyond = farGlow(unit, float(1)).mul(frame.exposure).mul(environment.outdoors).mul(nearClear.sub(clear).max(0));
      // Bright sky already contains its own haze, so only ground fog is laid over it.
      const share = nothing.select(environment.fogSky.oneMinus().mul(0.85).add(0.15), float(1));
      color.assign(color.mul(mix(1, clear, share)).add(beyond.add(beam.rgb).mul(share)));
      return vec4(color.max(0).min(400), 1);
    })());
  }
  private settleOld: Node = null;

  // Include the far bilinear neighbour when the internal scale is below one.
  private readonly live = new THREE.Box2();
  copyBehind(): void {
    const { x, y } = frame.size.value;
    this.live.min.set(0, 0);
    this.live.max.set(Math.min(this.width, x + 1), Math.min(this.height, y + 1));
    this.gpu.renderer.copyTextureToTexture(this.lit.texture, this.behind.texture, this.gpu.webgpu ? this.live : null);
  }
  /** Before the transparent things, when something among them has to end exactly at a surface. */
  drawSharp(): void { this.sharpPass.render(this.gpu, this.sharp, frame.size.value.x, frame.size.value.y); }
  /** Runs after the opaque scene and decals. */
  draw(): void {
    const { gpu } = this, w = frame.size.value.x, h = frame.size.value.y, half = [Math.ceil(w / 2), Math.ceil(h / 2)] as const;
    this.farPass.render(gpu, this.far, ...half);
    this.occlusionPass.render(gpu, this.occlusion, ...half);
    if (this.settles) {
      [this.occlusionOld, this.occlusionNew] = [this.occlusionNew, this.occlusionOld];
      if (this.settleOld) this.settleOld.value = this.occlusionOld.texture;
      this.occlusionNode.value = this.occlusionNew.texture;
      this.settlePass.render(gpu, this.occlusionNew, ...half);
    } else this.occlusionNode.value = this.occlusion.texture;
    // On Low this is worth its time only where water or night make it show.
    if (this.mirrorPass && this.mirror && (!this.thrifty || environment.wetness.value > 0.1 || environment.solarDirection.value.y < 0.02)) { this.mirrorPass.render(gpu, this.mirror, ...half); this.mirrored = true; }
    else if (this.mirror && this.mirrored) { gpu.renderer.setRenderTarget(this.mirror); gpu.renderer.clearColor(); this.mirrored = false; }
    this.shaftPass.render(gpu, this.rays, Math.ceil(w / this.shaftDivide), Math.ceil(h / this.shaftDivide));
    this.softenPass.render(gpu, this.shafts, Math.ceil(w / this.shaftDivide), Math.ceil(h / this.shaftDivide));
    this.composePass.render(gpu, this.lit, w, h);
  }

  /** Distance in metres and world position for a pixel, for decals. */
  readonly worldAt = (view: Node): { position: Node; distance: Node } => {
    const distance = distanceFromDepth(texture(this.depth, internalUv(view)).level(0).r).toConst();
    return { distance, position: worldFromView(viewPositionAt(view, distance)) };
  };

  dispose(): void {
    for (const t of [this.opaque, this.lit, this.behind, this.far, this.sharp, this.occlusion, this.occlusionOld, this.occlusionNew, this.mirror, this.shafts, this.rays, this.air]) t?.dispose();
    for (const p of [this.farPass, this.sharpPass, this.occlusionPass, this.settlePass, this.mirrorPass, this.shaftPass, this.softenPass, this.composePass]) p?.dispose();
  }
}
