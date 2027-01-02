import * as THREE from 'three/webgpu';
import { Pass, distanceFromDepth, internalUv, luma, pixelNoise, readRows, target, worldDirection, type Gpu } from './gpu.ts';
import { NEUTRAL, type Grade } from './grade.ts';
import type { Probes } from './probes.ts';
import type { Quality } from './quality.ts';
import type { Screen } from './screen.ts';
import type { Cover } from './shadows.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, If, ivec2, vec2, vec3, vec4, float, uv, mat3, texture, textureLoad, mix, smoothstep, uniform, renderGroup, screenCoordinate } = tsl;
const own = (value: unknown): Node => uniform(value).setGroup(renderGroup);

/** Squeezes bright values so that single sparks do not flicker, and back. */
const squeeze = (c: Node): Node => c.div(luma(c).add(1));
const unsqueeze = (c: Node): Node => c.div(luma(c).oneMinus().max(0.002));

// At the corner of a source pixel the four closest taps are sqrt(1/2)
// texels away. Keep them in the positive lobe even at high display DPR.
// Beyond sqrt(2) all four weights can be negative and the filter falls
// back to a blurry 3x3 average as the jitter moves across that corner.
export const RECONSTRUCTION_LIMIT = 4 / 3;

/** From the upscaler to the canvas. */
export class Post {
  private old: THREE.RenderTarget; private fresh: THREE.RenderTarget;
  private readonly oldNode: Node; private readonly resolve: Pass; private readonly keep = own(0);
  private readonly tiles: THREE.RenderTarget; private readonly tilePass: Pass;
  private readonly blurred: THREE.RenderTarget; private readonly blurPass: Pass | null; private readonly blurIn: Node;
  private readonly focused: THREE.RenderTarget; private readonly focusPass: Pass; private readonly focusIn: Node;
  /** What is out of focus, smaller and smaller, without the sharp things in front of it. */
  private readonly soft: THREE.RenderTarget[] = []; private readonly softPasses: Pass[] = [];
  private readonly downs: THREE.RenderTarget[] = []; private readonly ups: THREE.RenderTarget[] = [];
  private readonly downPasses: Pass[] = []; private readonly upPasses: Pass[] = []; private readonly bloomIn: Node;
  private readonly meterTarget = target('Meter', 1, 1); private readonly meterPass: Pass; private reading = false; private count = 0; private turn = 0; private era = 0; private asked = -Infinity;
  /** What the camera saw a few frames ago: average brightness in nits, and whether the sky is right above it. */
  measured: { nits: number; open: number; inside: number; id: number } | null = null;
  private readonly carry = own(1); private lastExposure = 0;
  private readonly finalPass: Pass; private readonly finalIn: Node;
  /** 1 while there is rain or snow to lay over the picture. */
  readonly falling = own(0);
  private readonly shutter = own(0.2);
  /** Motion blur: 0 none, 1 the usual. `near` is the distance in metres up to which nothing blurs, so the player and the gun stay sharp. */
  readonly blur = { amount: 1, near: own(3) };
  /** `near` blurs what is in front of the target too, `spread` widens the blur. Both are for scenes. */
  readonly focus = { distance: own(10), amount: own(0), range: own(4), near: own(0), spread: own(1) };
  private readonly look = { gain: own(new THREE.Vector3(1, 1, 1)), contrast: own(1), saturation: own(1), shadows: own(new THREE.Vector3()), highlights: own(new THREE.Vector3()), bloom: own(1), clarity: own(0.08), vignette: own(0), grain: own(0), sharp: own(0.35),
    /** How far bright skies come down and deep shade comes up. Film does neither. */
    calm: own(new THREE.Vector2(0.24, 0.2)),
    /** How much colour the dark parts lose, and how far yellow turns to orange and white. */
    drain: own(new THREE.Vector2()), cool: own(0),
    /** Contrast in the deepest shade, without what a low sun adds. */
    foot: own(1) };
  /** Share of a pixel that is new where something `grainy` rolls past the lens, on top of the usual. With thirteen old pictures in it the dust of a house was drawn out into rays. */
  readonly swift = own(0);
  private readonly gpu: Gpu; private ready = false; private readonly quality: Quality;

  constructor(gpu: Gpu, quality: Quality, screen: Screen, cover: Cover, probes: Probes, width: number, height: number) {
    this.gpu = gpu; this.quality = quality;
    this.old = target('History A', width, height); this.fresh = target('History B', width, height);
    this.oldNode = texture(this.old.texture);
    const outSize = vec2(width, height);

    this.resolve = new Pass('Antialias', Fn(() => {
      const at = uv().toConst(), spot = at.mul(frame.size).toConst(), last = frame.size.sub(1).toConst();
      const middle = spot.sub(0.5).sub(frame.jitter).round().toConst();
      const load = (t: THREE.Texture, p: Node): Node => textureLoad(t, ivec2(p.clamp(vec2(0), last)));
      // Motion of the nearest thing around the pixel, so that edges move with their object.
      const reversed = gpu.renderer.reversedDepthBuffer;
      const murk = float(0).toVar(), best = float(reversed ? -1 : 2).toVar(), where = middle.toVar();
      const sum = vec3(0).toVar(), tent = vec3(0).toVar(), weight = float(0).toVar(), m1 = vec3(0).toVar(), m2 = vec3(0).toVar(), least = vec3(1e4).toVar(), most = vec3(0).toVar();
      const ratio = outSize.div(frame.size).min(RECONSTRUCTION_LIMIT).toConst();
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        const p = middle.add(vec2(x, y)).toConst(), d = x && y && !quality.settleOcclusion ? null : load(screen.depth, p).r.toConst();
        if (d) If(reversed ? d.greaterThan(best) : d.lessThan(best), () => { best.assign(d); where.assign(p); });
        const seen = load(screen.lit.texture, p).toConst(), c = squeeze(seen.rgb.max(0)).toConst();
        murk.addAssign(seen.a.oneMinus().mul((2 - Math.abs(x)) * (2 - Math.abs(y)) / 16));
        const off = spot.sub(p.add(0.5).add(frame.jitter)).mul(ratio).toConst(), dd = off.dot(off).toConst();
        const w = dd.mul(0.25).oneMinus().max(0).pow(3).mul(dd.oneMinus()).toConst();
        sum.addAssign(c.mul(w)); tent.addAssign(c.mul((2 - Math.abs(x)) * (2 - Math.abs(y)) / 16)); weight.addAssign(w); m1.addAssign(c); m2.addAssign(c.mul(c));
        least.assign(least.min(c)); most.assign(most.max(c));
      }
      const background = reversed ? best.lessThanEqual(0) : best.greaterThanEqual(1);
      const turn = frame.previousViewProjection.mul(vec4(frame.cameraPosition.add(worldDirection(at).mul(30_000)), 1)).toConst();
      const skyBefore = turn.xy.div(turn.w).mul(vec2(0.5, -0.5)).add(0.5);
      const then = background.select(skyBefore, at.sub(load(screen.motion, where).xy)).toConst();
      const shift = at.sub(then).mul(outSize).length().toConst();
      const mean = m1.div(9).toConst(), spreadOf = m2.div(9).sub(mean.mul(mean)).max(0).sqrt().toConst();
      // Fire and smoke are full of the grain of their steps. Over three by three pixels it cancels out.
      // All of them say how much there is: a pixel that the flame just missed knows nothing of it.
      const grain = smoothstep(0.02, 0.25, murk).toConst();
      // The plain average of nine leaves less of that grain than the weighted one: the noise is made so that nine neighbours are spread evenly.
      tent.assign(mix(tent, mean, grain));
      const now = mix(weight.greaterThan(0.02).select(sum.div(weight.max(0.02)), mean).clamp(least, most), tent, grain).toConst();

      // Sharp history lookup in five taps.
      const p = then.mul(outSize).toConst(), c = p.sub(0.5).floor().add(0.5).toConst(), f = p.sub(c).toConst(), f2 = f.mul(f).toConst(), f3 = f2.mul(f).toConst();
      const w0 = f2.sub(f3.add(f).mul(0.5)).toConst(), w1 = f3.mul(1.5).sub(f2.mul(2.5)).add(1).toConst(), w3 = f3.sub(f2).mul(0.5).toConst(), w2 = float(1).sub(w0).sub(w1).sub(w3).toConst();
      const w12 = w1.add(w2).toConst(), t0 = c.sub(1).div(outSize), t3 = c.add(2).div(outSize), t12 = c.add(w2.div(w12)).div(outSize).toConst();
      const h = (u: Node, k: Node): Node => vec4(this.history(u).max(0).mul(k), k);
      const five = h(vec2(t12.x, t0.y), w12.x.mul(w0.y)).add(h(vec2(t0.x, t12.y), w0.x.mul(w12.y))).add(h(t12, w12.x.mul(w12.y))).add(h(vec2(t3.x, t12.y), w3.x.mul(w12.y))).add(h(vec2(t12.x, t3.y), w12.x.mul(w3.y))).toConst();
      // The past was stored at the exposure of its own frame.
      const history = squeeze(unsqueeze(five.rgb.div(five.a).clamp(0, 0.997)).mul(this.carry)).toConst();

      const room = mix(1.35, 0.75, smoothstep(0, 12, shift));
      const low = mean.sub(spreadOf.mul(room)).toConst(), high = mean.add(spreadOf.mul(room)).toConst();
      const centre = low.add(high).mul(0.5).toConst(), half = high.sub(low).mul(0.5).add(1e-4).toConst();
      const away = history.sub(centre).toConst(), over = away.abs().div(half).toConst(), far = over.x.max(over.y).max(over.z).max(1).toConst();
      const clipped = centre.add(away.div(far));
      const inside = then.x.min(then.y).greaterThan(0).and(then.x.max(then.y).lessThan(1)).and(this.keep.greaterThan(0.5));
      const fresh = weight.clamp(0.12, 1).mul(0.075).add(smoothstep(1, 40, shift).mul(0.1)).add(smoothstep(1.5, 6, far).mul(0.06));
      // Where the past does not fit, one sample per pixel is all there is, and the edge of a cap in front of a moving street turns into steps.
      // There the neighbours are averaged, but only on edges.
      const edge = spreadOf.x.max(spreadOf.y).max(spreadOf.z), lost = inside.select(smoothstep(1.5, 8, shift).max(smoothstep(1.3, 3.5, far)), 1).mul(smoothstep(0.02, 0.09, edge)).mul(0.85).toConst(), calm = mix(now, tent, lost).toVar();
      // Where the dust only stands there, less of the new grain gets in, or it looks woven. What rolls past is new at once, or it is drawn out into rays.
      const other = clipped.sub(tent).abs().toConst(), turned = smoothstep(0.03, 0.12, other.x.max(other.y).max(other.z));
      const share = fresh.add(lost.mul(0.12)).add(grain.mul(this.swift).mul(mix(0.3, 2.4, turned))).min(1).toVar();
      // In dust the nine pixels differ so much that an old plank passes for a part of it, and it left a fan of pale copies. So the alpha of the past
      // holds how near a thing was that moved by itself (1 / metres, 0 for all that only the camera moves). Where that was clearly nearer than what is
      // there now, the thing has moved on, and the past is no use: for this one picture the average of 25 pixels stands in for it. What stands still
      // must not count. The picture is shifted by part of a pixel each time, its edges come and go, and the skyline was drawn on the dust.
      const mover = float(0).toVar();
      If(grain.greaterThan(0.01).and(background.not()), () => {
        const far = distanceFromDepth(best).max(0.1).toConst(), near = float(1).div(far).toConst(), here = where.add(0.5).add(frame.jitter).div(frame.size).toConst();
        const last = frame.previousViewProjection.mul(vec4(frame.cameraPosition.add(worldDirection(here).mul(far)), 1)).toConst();
        const still = here.sub(last.xy.div(last.w).mul(vec2(0.5, -0.5)).add(0.5));
        mover.assign(near.mul(smoothstep(0.75, 2, load(screen.motion, where).xy.sub(still).mul(outSize).length())));
      });
      If(grain.greaterThan(0.01).and(inside), () => {
        const now = background.select(float(1e-5), float(1).div(distanceFromDepth(best).max(0.1)));
        const gone = smoothstep(1.12, 1.35, this.oldNode.sample(then).level(0).a.div(now)).mul(grain).toConst();
        If(gone.greaterThan(0.01), () => {
          const wide = vec3(0).toVar();
          for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) wide.addAssign(squeeze(load(screen.lit.texture, middle.add(vec2(x, y))).rgb.max(0)));
          calm.assign(mix(calm, wide.div(25), gone)); share.assign(mix(share, 0.94, gone));
        });
      });
      return vec4(inside.select(mix(clipped, calm, share), calm), mover);
    })());

    // Largest motion in each 16 pixel block.
    this.tiles = target('Motion tiles', Math.ceil(screen.width / 16), Math.ceil(screen.height / 16), { format: THREE.RGFormat, filter: THREE.NearestFilter });
    // Turning the head moves everything on the screen at once, and eyes follow it. Only part of that motion may smear.
    const smear = (at: Node, motion: Node): Node => {
      const turn = frame.previousViewProjection.mul(vec4(frame.cameraPosition.add(worldDirection(at).mul(30_000)), 1)).toConst();
      return motion.sub(at.sub(turn.xy.div(turn.w).mul(vec2(0.5, -0.5)).add(0.5)).mul(0.65));
    };
    this.tilePass = new Pass('Motion tiles', Fn(() => {
      const best = vec2(0).toVar(), from = ivec2(screenCoordinate.xy).mul(16).toConst();
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const p = from.add(ivec2(x * 4 + 2, y * 4 + 2)).toConst(), v = smear(vec2(p).add(0.5).div(frame.size), textureLoad(screen.motion, p).xy).toConst();
        If(v.dot(v).greaterThan(best.dot(best)), () => { best.assign(v); });
      }
      return vec4(best, 0, 1);
    })());
    this.blurred = target('Motion blur', width, height);
    this.blurIn = texture(this.fresh.texture);
    this.blurPass = quality.motionBlurTaps ? new Pass('Motion blur', Fn(() => {
      const at = uv().toConst(), noise = pixelNoise().sub(0.5).toConst();
      const here = this.blurIn.sample(at).level(0).rgb.toConst(), result = here.toVar();
      const block = internalUv(at).mul(vec2(screen.width, screen.height)).div(16).add(noise.mul(0.6)).toConst();
      const best = vec2(0).toVar();
      for (const [x, y] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const v = textureLoad(this.tiles.texture, ivec2(block.add(vec2(x, y)).clamp(vec2(0), vec2(this.tiles.width - 1, this.tiles.height - 1)))).xy.toConst();
        If(v.dot(v).greaterThan(best.dot(best)), () => { best.assign(v); });
      }
      const streak = best.mul(this.shutter).toVar(), pixels = streak.mul(outSize).length().toConst();
      If(pixels.greaterThan(1.2), () => {
        streak.mulAssign(float(width * 0.012).div(pixels).min(1));
        const mine = texture(screen.far.texture, internalUv(at)).level(0).r.toConst(), own2 = smear(at, texture(screen.motion, internalUv(at)).level(0).xy).mul(this.shutter).mul(outSize).length().toConst();
        const { near } = this.blur, free = (d: Node): Node => smoothstep(near, near.mul(1.35), d), still = free(mine).toConst();
        // On the player every tap has zero weight. Keep the base sample.
        If(still.greaterThan(0), () => {
          const total = float(1).toVar();
          for (let i = 0; i < quality.motionBlurTaps; i++) {
            const t = float(i).add(0.5).add(noise).div(quality.motionBlurTaps).sub(0.5);
            const spot = at.add(streak.mul(t)).clamp(0.001, 0.999).toConst(), inner = internalUv(spot).toConst();
            const depth = texture(screen.far.texture, inner).level(0).r.toConst(), speed = texture(screen.motion, inner).level(0).xy.mul(this.shutter).mul(outSize).length();
            // A sample counts if it is a moving thing in front of us, or if we are the moving thing.
            const front = smoothstep(1.06, 0.98, depth.div(mine)), w = front.mul(smoothstep(0.5, 4, speed)).add(front.oneMinus().mul(smoothstep(0.5, 4, own2))).mul(free(depth)).mul(still).toConst();
            result.addAssign(this.blurIn.sample(spot).level(0).rgb.mul(w)); total.addAssign(w);
          }
          result.divAssign(total);
        });
      });
      return vec4(result, 1);
    })()) : null;

    this.focused = target('Focus', width, height);
    this.focusIn = texture(this.fresh.texture);
    const blurOf = (d: Node): Node => {
      const off = d.sub(this.focus.distance);
      return off.abs().sub(this.focus.range).max(0).div(d).clamp(0, 1).mul(off.lessThan(0).select(this.focus.near, 0.75)).mul(this.focus.amount).clamp();
    }, farAt = (spot: Node): Node => texture(screen.far.texture, internalUv(spot)).level(0).r;
    // The places of a wide disc lie many pixels apart. If each gave one sharp pixel, an edge back there would turn into a row of copies. So each
    // gives the mean of its surroundings, from pictures that only hold what is out of focus. The share of that is in the alpha: a sharp cheek must
    // not colour the wall behind it.
    for (let i = 0; i < 4; i++) {
      const w = Math.max(2, width >> i + 1), h = Math.max(2, height >> i + 1), from = i ? this.soft[i - 1] : null, texel = vec2(1).div(from ? vec2(from.width, from.height) : outSize);
      this.soft.push(target(`Focus soft ${i}`, w, h));
      this.softPasses.push(new Pass('Focus soft', Fn(() => {
        const at = uv().toConst(), sum = vec4(0).toVar();
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const spot = at.add(texel.mul(vec2(x, y)).mul(from ? 0.9 : 0.7)).toConst();
          if (from) sum.addAssign(texture(from.texture, spot).level(0));
          else { const w = smoothstep(0.02, 0.08, blurOf(farAt(spot))).toConst(); sum.addAssign(vec4(this.focusIn.sample(spot).level(0).rgb.mul(w), w)); }
        }
        return sum.div(4);
      })()));
    }
    // Only what lies behind the target blurs. The gun, the hands and the player stay sharp.
    this.focusPass = new Pass('Focus', Fn(() => {
      const at = uv().toConst(), mine = farAt(at).toConst(), bare = blurOf(mine).toConst(), sharp = this.focusIn.sample(at).level(0).rgb.toConst(), result = sharp.toVar();
      const most: Node = this.focus.spread.mul(height * 0.0065);
      const taken = (spot: Node, level: Node): Node => {
        const c = vec4(0).toVar();
        this.soft.forEach((t, i) => { const k = (i ? level.sub(i) : level.sub(i).max(0)).abs().oneMinus().max(0).toConst(); If(k.greaterThan(0.001), () => { c.addAssign(texture(t.texture, spot).level(0).mul(k)); }); });
        return c.toConst();
      };
      // How far apart the places are decides how much each one stands for.
      const levelOf = (radius: Node, places: number): Node => radius.mul(1.77 / Math.sqrt(places) / 2.2).max(1e-3).log2().clamp(0, 3).toConst();
      // How wide the disc is follows the surroundings that are out of focus too. By its own distance alone, a gap of one pixel between two slats of a
      // blind, with the street behind it, would get a much wider disc than the slats and stand there as a sharp line.
      const own3 = Fn(() => {
        const sum = bare.toVar(), total = float(1).toVar();
        If(bare.mul(most).greaterThan(0.4), () => {
          for (let i = 0; i < 10; i++) {
            const r = Math.sqrt((i + 0.5) / 10) * 0.8, a = i * 2.39996 + 0.5, b = blurOf(farAt(at.add(vec2(Math.cos(a), Math.sin(a)).mul(bare.mul(most).mul(r)).div(outSize)))).toConst();
            const near = smoothstep(bare.mul(0.2), bare.mul(0.5), b).toConst(); sum.addAssign(b.mul(near)); total.addAssign(near);
          }
        });
        return sum.div(total);
      })().toConst(), radius = own3.mul(most).toConst();
      If(radius.greaterThan(0.4), () => {
        const level = levelOf(radius, 22), here = taken(at, level), first = smoothstep(0.02, 0.2, here.a).toConst(), sum = here.rgb.div(here.a.max(1e-3)).mul(first).toVar(), total = first.toVar();
        // Always the same places: nothing smooths the picture after this step, and a disc that is turned at random would stay on it as dots.
        for (let i = 0; i < 22; i++) {
          const r = Math.sqrt((i + 0.5) / 22), a = i * 2.39996, spot = at.add(vec2(Math.cos(a), Math.sin(a)).mul(radius.mul(r)).div(outSize)).toConst(), wide = own3.mul(r).toConst();
          // Everything counts only by its own blur, so that a sharp leaf in front does not smear over the soft background.
          const w = smoothstep(wide.mul(0.3), wide.mul(0.7).add(0.01), blurOf(farAt(spot))).toConst();
          If(w.greaterThan(0.001), () => { const c = taken(spot, level), k = w.mul(smoothstep(0.02, 0.2, c.a)).toConst(); sum.addAssign(c.rgb.div(c.a.max(1e-3)).mul(k)); total.addAssign(k); });
        }
        result.assign(mix(sharp, sum.div(total.max(1e-3)), smoothstep(0.4, 1.6, radius).mul(smoothstep(0, 0.3, total))));
      });
      // Something out of focus in front of the target lies over what is sharp behind it.
      If(this.focus.near.greaterThan(0.01), () => {
        const level = levelOf(most.mul(this.focus.near), 10), sum = vec3(0).toVar(), total = float(0).toVar();
        for (let i = 0; i < 10; i++) {
          const r = Math.sqrt((i + 0.5) / 10), a = i * 2.39996 + 1, spot = at.add(vec2(Math.cos(a), Math.sin(a)).mul(most.mul(r)).div(outSize)).toConst(), d = farAt(spot).toConst();
          const w = d.lessThan(mine.mul(0.9)).and(d.lessThan(this.focus.distance)).select(smoothstep(r - 0.2, r + 0.1, blurOf(d)), 0).toConst();
          If(w.greaterThan(0.001), () => { const c = taken(spot, level); sum.addAssign(c.rgb.div(c.a.max(1e-3)).mul(w)); total.addAssign(w); });
        }
        result.assign(mix(result, sum.div(total.max(1e-3)), total.div(10).mul(1.6).clamp()));
      });
      return vec4(result, 1);
    })());

    // Glare: shrink the picture step by step, then add the steps back together.
    this.bloomIn = texture(this.fresh.texture);
    for (let i = 0; i < quality.bloomLevels; i++) {
      const w = Math.max(2, width >> i + quality.bloomStart), h = Math.max(2, height >> i + quality.bloomStart);
      this.downs.push(target(`Bloom down ${i}`, w, h)); if (i < quality.bloomLevels - 1) this.ups.push(target(`Bloom up ${i}`, w, h));
    }
    this.downs.forEach((rt, i) => {
      const source: Node = i === 0 ? this.bloomIn : texture(this.downs[i - 1].texture);
      const texel = vec2(1).div(i === 0 ? outSize : vec2(this.downs[i - 1].width, this.downs[i - 1].height)).mul(i === 0 ? quality.bloomStart : 1);
      this.downPasses.push(new Pass('Bloom', Fn(() => {
        const at = uv().toConst();
        const s = (x: number, y: number): Node => { const c = source.sample(at.add(texel.mul(vec2(x, y)))).level(0).rgb; return i === 0 ? unsqueeze(c).min(60).toConst() : c.toConst(); };
        const inner = s(-1, -1).add(s(1, -1)).add(s(-1, 1)).add(s(1, 1)).mul(0.125);
        const outer = s(-2, -2).add(s(2, -2)).add(s(-2, 2)).add(s(2, 2)).mul(0.03125);
        const sides = s(0, -2).add(s(-2, 0)).add(s(2, 0)).add(s(0, 2)).mul(0.0625);
        const sum = inner.add(outer).add(sides).add(s(0, 0).mul(0.125)).toConst();
        return vec4(i === 0 ? sum.div(luma(sum).mul(0.02).add(1)) : sum, 1);
      })()));
      void rt;
    });
    for (let i = this.ups.length - 1; i >= 0; i--) {
      const from = i === this.ups.length - 1 ? this.downs[i + 1] : this.ups[i + 1], texel = vec2(1 / from.width, 1 / from.height), below = texture(from.texture), same = texture(this.downs[i].texture);
      this.upPasses.push(new Pass('Bloom', Fn(() => {
        const at = uv().toConst(), s = (x: number, y: number): Node => below.sample(at.add(texel.mul(vec2(x, y)))).level(0).rgb;
        const tent = s(0, 0).mul(4).add(s(-1, 0).add(s(1, 0)).add(s(0, -1)).add(s(0, 1)).mul(2)).add(s(-1, -1).add(s(1, -1)).add(s(-1, 1)).add(s(1, 1))).div(16);
        return vec4(mix(same.sample(at).level(0).rgb, tent, 0.62), 1);
      })()));
    }

    // How bright the picture is: the middle counts most, the sky and small bright things such as windows count less.
    const small = texture(this.downs[Math.min(3, this.downs.length - 1)].texture);
    this.meterPass = new Pass('Meter', Fn(() => {
      const spots = Array.from({ length: 60 }, (_, i) => { const x = i % 10, y = Math.floor(i / 10); return { x: (x + 0.5) / 10, y: (y + 0.5) / 6, w: Math.exp(-(((x - 4.5) / 4.2) ** 2 + ((y - 2.9) / 2.6) ** 2)) + 0.12 }; });
      const values = spots.map(({ x, y, w }) => {
        const p = vec2(x, y), far = texture(screen.far.texture, internalUv(p)).level(0).r;
        // Nobody's eyes adjust to the night behind the window while a lamp is on in the room.
        const within = probes.within(frame.cameraPosition.add(worldDirection(p).mul(far)));
        return { level: luma(small.sample(p).level(0).rgb).max(1e-7).log2().toConst(), weight: far.greaterThan(4000).select(0.3, 1).mul(mix(environment.outdoors, 1, within)).mul(w).toConst() };
      });
      const average = (list: { level: Node; weight: Node }[]): Node => {
        const sum = float(0).toVar(), total = float(1e-4).toVar();
        for (const { level, weight } of list) { sum.addAssign(level.mul(weight)); total.addAssign(weight); }
        return sum.div(total).toConst();
      };
      // Is this a room? A roof over the camera is not enough, that may be a tree or a balcony. Most of what it sees must be under one too.
      const some = spots.filter((_, i) => (i + Math.floor(i / 10)) % 2 === 0), roofed = some.reduce((sum: Node, { x, y, w }) => {
        const far = texture(screen.far.texture, internalUv(vec2(x, y))).level(0).r.toConst(), p = frame.cameraPosition.add(worldDirection(vec2(x, y)).mul(far)).toConst();
        return sum.add(far.lessThan(200).and(cover.heightAt(p.xz).greaterThan(p.y.add(0.25))).select(w, 0));
      }, float(0)).div(some.reduce((sum, p) => sum + p.w, 0)).toConst();
      const rough = average(values);
      const fine = average(values.map(({ level, weight }) => ({ level, weight: weight.mul(level.greaterThan(rough.add(2.2)).select(0.2, 1)) })));
      // Someone under a spotlight in a dark hall must keep their colours, even though most of the picture is black.
      // At night outdoors firelight and floodlights are the picture, wherever they stand in it. Lifting the black around them would turn
      // them white and the air grey.
      const open = cover.open(frame.cameraPosition.add(vec3(0, 0.3, 0)), float(0.3)).toConst(), night = smoothstep(-2.5, -0.5, fine).oneMinus().mul(open).toConst();
      const hot = values.map(({ level, weight }, i) => ({ level, weight: weight.mul(level.greaterThan(fine.add(mix(3.2, 1.8, night))).select(1, 0)).mul(spots[i].w > 0.55 ? 1 : mix(0.15, 0.6, night)) })), peak = average(hot);
      const much = hot.reduce((sum: Node, h) => sum.add(h.weight), float(0)).div(spots.reduce((sum, p) => sum + p.w, 0));
      const spared = peak.sub(fine).sub(mix(3.6, 1.8, night)).max(0).mul(0.6).min(2.6).mul(smoothstep(0.015, 0.09, much));
      return vec4(fine.add(spared), frame.exposure.log2(), open, roofed);
    })());

    this.finalIn = texture(this.fresh.texture);
    const glow = texture(this.ups[0].texture);
    // Brightness of the wider surroundings, for the way an eye adjusts to each part of a scene by itself.
    const around = texture(this.ups[Math.min(2, this.ups.length - 1)].texture);
    this.finalPass = new Pass('Tone', Fn(() => {
      const at = uv().toConst(), texel = vec2(1).div(outSize);
      const s = (x: number, y: number): Node => this.finalIn.sample(at.add(texel.mul(vec2(x, y)))).level(0).rgb.max(0);
      const middle = s(0, 0).toConst(), a = s(0, -1).toConst(), b = s(-1, 0).toConst(), c = s(1, 0).toConst(), d = s(0, 1).toConst();
      const low = middle.min(a).min(b).min(c).min(d), high = middle.max(a).max(b).max(c).max(d);
      // Dust and flames have nothing to sharpen but what is left of their grain.
      const misty = smoothstep(0.02, 0.25, texture(screen.lit.texture, internalUv(at)).level(0).a.oneMinus()).mul(0.85).oneMinus();
      const sharp = middle.add(middle.mul(4).sub(a).sub(b).sub(c).sub(d).mul(this.look.sharp).mul(misty)).clamp(low.mul(0.9), high.mul(1.06).add(0.002)).min(0.997);
      const light = unsqueeze(sharp).toVar();
      If(this.falling.greaterThan(0.5), () => { const drops = texture(screen.air.texture, internalUv(at)).level(0).toConst(); light.assign(light.mul(drops.a.oneMinus()).add(drops.rgb)); });
      light.assign(mix(light, glow.sample(at).level(0).rgb, float(0.055).mul(this.look.bloom).min(0.4)));
      const corner = at.sub(0.5).mul(vec2(1, 0.8)).length();
      light.mulAssign(smoothstep(0.35, 0.85, corner).mul(this.look.vignette).oneMinus());
      // Before sunrise and at night the whole picture is pushed to blue. Firelight pushed with it turns pink where it is weak, so whatever is
      // clearly warm keeps its own colour.
      const warmth = smoothstep(1.8, 3.5, light.r.div(light.b.max(1e-5))).mul(this.look.cool).toConst();
      light.assign(light.mul(mix(this.look.gain, vec3(luma(this.look.gain)).mul(vec3(1.04, 1, 0.8)), warmth)));
      // Film shows strong orange light as salmon. A flame is yellow before it is white.
      light.assign(light.mul(mix(vec3(1), vec3(1, 1.055, 0.905), warmth)));
      const near = luma(around.sample(at).level(0).rgb.mul(this.look.gain)).max(0.0015).toConst(), detail = luma(light).max(1e-4).div(near).clamp(0.2, 5);
      // Bright skies and windows come down a little so they keep their drawing, and small differences are pushed apart.
      // Deep shade comes up a little, as it does for an eye that rests on it.
      light.mulAssign(near.div(0.5).max(1).pow(this.look.calm.x.negate()).mul(near.div(0.06).min(1).pow(this.look.calm.y.negate())).mul(detail.pow(this.look.clarity)));
      const shown = filmic(light, this.look.contrast, this.look.foot, this.look.saturation).toVar();
      const bright = luma(shown).toConst();
      // On film, deep shade has hardly any colour of its own and leans to blue, so shade and sun differ in colour, not only in brightness.
      shown.assign(mix(shown, vec3(0.93, 1, 1.13).mul(bright), smoothstep(0.4, 0.03, bright).mul(this.look.drain.x)));
      // Yellow light of a low sun turns toward orange, and toward white where it is brightest. Blue keeps its colour.
      const warm = shown.r.sub(shown.b).max(0).mul(this.look.drain.y).toConst();
      shown.addAssign(vec3(warm.mul(0.06), warm.mul(0.01), warm.mul(smoothstep(0.4, 0.85, bright).mul(0.36))));
      shown.addAssign(this.look.shadows.mul(bright.oneMinus().pow(3))).addAssign(this.look.highlights.mul(bright.mul(bright)));
      const grain = pixelNoise().sub(0.5).toConst();
      shown.addAssign(grain.mul(this.look.grain).mul(0.028).mul(bright.mul(bright.oneMinus()).mul(2.4).add(0.12)));
      const encoded = shown.clamp();
      return vec4(encoded.add(grain.div(255)), 1);
    })());
    this.setGrade(NEUTRAL, 1, 1);
  }
  private history(at: Node): Node { return this.oldNode.sample(at).level(0).rgb; }

  setGrade(grade: Grade, saturation: number, contrast: number, balance?: THREE.Vector3, drama = 0, black = 0, cool = 0): void {
    this.look.cool.value = cool;
    const look = this.look, gain = 2 ** grade.stops;
    look.gain.value.set(1 + grade.warmth * 0.16, 1 + grade.tint * 0.08, 1 - grade.warmth * 0.18).multiplyScalar(gain);
    if (balance) look.gain.value.multiply(balance);
    look.drain.value.set(0.3 * drama, drama);
    look.calm.value.set(0.24 - 0.16 * drama, 0.2 - 0.07 * drama);
    look.contrast.value = grade.contrast * contrast; look.foot.value = look.contrast.value / (1 + 0.24 * drama); look.saturation.value = grade.saturation * saturation;
    look.shadows.value.set(...grade.shadows).addScalar(-Math.max(black, 0));
    // Film shows the dark of a morning as deep blue grey. Less than nothing lifts it, and lifts blue the most.
    if (black < 0) look.shadows.value.add(new THREE.Vector3(0.8, 1, 1.4).multiplyScalar(-black)); look.highlights.value.set(...grade.highlights);
    look.bloom.value = grade.bloom; look.clarity.value = grade.clarity; look.vignette.value = grade.vignette; look.grain.value = grade.grain;
  }
  /** A new camera position: no history. The eye keeps what it was used to until the first reading of the new picture, and takes that at once. */
  cut(): void { this.ready = false; this.count = 0; this.era++; }
  /** Forget the past after a cut. */
  reset(): void { this.ready = false; this.measured = null; this.count = 0; this.era++; }

  private async read(): Promise<void> {
    this.reading = true;
    const era = this.era;
    try {
      const { data } = await readRows<Uint16Array>(this.gpu, this.meterTarget), [level, exposure, open, inside] = [0, 1, 2, 3].map((i) => THREE.DataUtils.fromHalfFloat(data[i]));
      // A reading from before a cut says nothing about what comes after it.
      // Four zeros mean that the meter's own program is still being built. Taken for one nit they would turn the picture white.
      if (era === this.era && Number.isFinite(level) && Number.isFinite(exposure) && (level || exposure || open || inside)) this.measured = { nits: 2 ** (level - exposure), open, inside, id: ++this.count };
    } finally { this.reading = false; }
  }

  draw(screen: Screen, dt: number): void {
    const { gpu } = this, { renderer } = gpu;
    this.keep.value = this.ready ? 1 : 0;
    const exposure = frame.exposure.value as number;
    this.carry.value = this.ready && this.lastExposure ? exposure / this.lastExposure : 1;
    this.lastExposure = exposure;
    // Half the frame time at 60 fps, whatever the real frame rate is.
    this.shutter.value = Math.min(0.24 * (1 / 60) / Math.max(dt, 1 / 240), 0.5) * this.blur.amount;
    [this.old, this.fresh] = [this.fresh, this.old];
    this.oldNode.value = this.old.texture;
    this.resolve.render(gpu, this.fresh);
    let last = this.fresh;
    if (this.blurPass && this.blur.amount > 0.02) {
      this.tilePass.render(gpu, this.tiles, Math.ceil(frame.size.value.x / 16), Math.ceil(frame.size.value.y / 16));
      this.blurIn.value = last.texture;
      this.blurPass.render(gpu, this.blurred); last = this.blurred;
    }
    if (this.focus.amount.value > 0.01) {
      this.focusIn.value = last.texture;
      gpu.begin('Focus soft'); this.softPasses.forEach((pass, i) => pass.render(gpu, this.soft[i], undefined, undefined, false)); gpu.end();
      this.focusPass.render(gpu, this.focused); last = this.focused;
    }
    this.bloomIn.value = this.fresh.texture;
    gpu.begin('Bloom');
    this.downPasses.forEach((pass, i) => pass.render(gpu, this.downs[i], undefined, undefined, false));
    this.upPasses.forEach((pass, i) => pass.render(gpu, this.ups[this.ups.length - 1 - i], undefined, undefined, false));
    gpu.end();
    // On WebGL2 fetching a reading stops this thread until the graphics process has worked off its queue, 30 to 100 ms on a small laptop.
    // After the first few the eye has settled, and one now and then is enough.
    const now = performance.now(), rest = gpu.webgpu || this.count < 6 ? 0 : 1500;
    if (!this.reading && now - this.asked >= rest && (!this.measured || this.count < 4 || this.turn++ % 4 === 0)) {
      this.asked = now; this.meterPass.render(gpu, this.meterTarget); void this.read(); }
    this.finalIn.value = last.texture;
    const { toneMapping, outputColorSpace } = renderer;
    renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.finalPass.render(gpu, null);
    renderer.toneMapping = toneMapping; renderer.outputColorSpace = outputColorSpace;
    this.ready = true;
    void screen;
  }

  dispose(): void {
    for (const t of [this.old, this.fresh, this.tiles, this.blurred, this.focused, ...this.soft, ...this.downs, ...this.ups, this.meterTarget]) t.dispose();
    for (const p of [this.resolve, this.tilePass, this.blurPass, this.focusPass, ...this.softPasses, this.meterPass, this.finalPass, ...this.downPasses, ...this.upPasses]) p?.dispose();
  }
}

/** AgX: bright colours fade to white the way film does instead of clipping to a primary. Returns display values. */
const filmic = (light: Node, contrast: Node, foot: Node, saturation: Node): Node => {
  // Columns. Nine plain numbers would be read as rows.
  const toWide = mat3(vec3(0.842479062253094, 0.0423282422610123, 0.0423756549057051), vec3(0.0784335999999992, 0.878468636469772, 0.0784336), vec3(0.0792237451477643, 0.0791661274605434, 0.879142973793104));
  const toScreen = mat3(vec3(1.19687900512017, -0.0528968517574562, -0.0529716355144438), vec3(-0.0980208811401368, 1.15190312990417, -0.0980434501171241), vec3(-0.0990297440797205, -0.0989611768448433, 1.15107367264116));
  const x = toWide.mul(light.max(1e-9)).max(1e-10).log2().add(12.47393).div(16.5).clamp().toConst();
  const x2 = x.mul(x).toConst(), x4 = x2.mul(x2).toConst();
  const curve = x4.mul(x2).mul(15.5).sub(x4.mul(x).mul(40.14)).add(x4.mul(31.96)).sub(x2.mul(x).mul(6.868)).add(x2.mul(0.4298)).add(x.mul(0.1191)).sub(0.00232).max(0).toConst();
  // More contrast is for the middle. Film has a soft foot: without it a low sun turns every dark coat in the shade into a black hole.
  const punch = curve.pow(mix(foot, contrast, smoothstep(0.04, 0.34, curve)).mul(1.12)).toConst();
  const colored = mix(vec3(luma(punch)), punch, saturation.mul(1.12));
  return toScreen.mul(colored).clamp();
};
