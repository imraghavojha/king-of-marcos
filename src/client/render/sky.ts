import type { LightSlot } from './light-cycle.ts';
import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import { AIR, FULL_MOON_LUX, SUN_LUX, moon, siderealTime, sunDirection, transmittance } from './astronomy.ts';
import { Pass, luma, octDecode, octEncode, pixelNoise, readRows, target, type Gpu } from './gpu.ts';
import { volumeNoise } from './noise.ts';
import type { Quality } from './quality.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame, skyLight } from './uniforms.ts';
import type { Rift } from './grade.ts';
import type { Weather } from './weather.ts';

const { Fn, Loop, If, Break, uniform, renderGroup, texture, uv, vec2, vec3, vec4, float, int, mix, smoothstep, exp, max } = tsl;

const own = (value: unknown): Node => uniform(value).setGroup(renderGroup);
/** Radiance is stored divided by this so that the sky near the sun fits a half float. */
const STORE = 1 / 16;

// ---- Air -------------------------------------------------------------------------------------------------------

const haze = own(1);
const rayleigh = vec3(...AIR.rayleigh), ozone = vec3(...AIR.ozone);

const densities = (height: Node): { scatterR: Node; scatterM: Node; extinct: Node } => {
  const air = height.div(-AIR.rayleighHeight).exp(), dust = height.div(-AIR.mieHeight).exp().mul(haze);
  const layer = float(1).sub(height.sub(25).abs().div(15)).max(0);
  return {
    scatterR: rayleigh.mul(air), scatterM: dust.mul(AIR.mieScatter),
    extinct: rayleigh.mul(air).add(dust.mul(AIR.mieExtinct)).add(ozone.mul(layer)),
  };
};
/** Distance to a sphere of radius `to` from radius `r` along the direction with cosine `mu`, or -1. */
const toSphere = Fn(([r, mu, to]: Node[]) => {
  const inside = r.mul(r).mul(mu.mul(mu).sub(1)).add(to.mul(to));
  return inside.lessThan(0).select(float(-1), r.mul(mu).negate().add(inside.max(0).sqrt()));
}, { r: 'float', mu: 'float', to: 'float', return: 'float' });
const hitsGround = (r: Node, mu: Node): Node => mu.lessThan(0).and(r.mul(r).mul(mu.mul(mu).sub(1)).add(AIR.ground ** 2).greaterThan(0));

const RIM = Math.sqrt(AIR.top ** 2 - AIR.ground ** 2);
const thinTarget = target('Sky transmittance', 256, 64);
const spreadTarget = target('Sky multiple scattering', 32, 32);

/** Share of sunlight left at radius `r` for a sun at cosine `mu`. Zero behind the planet, with a soft edge. */
const sunThrough = (r: Node, mu: Node): Node => {
  const rho = r.mul(r).sub(AIR.ground ** 2).max(0).sqrt();
  const reach = toSphere(r, mu, float(AIR.top)), least = float(AIR.top).sub(r), most = rho.add(RIM);
  const at = vec2(reach.sub(least).div(most.sub(least)), rho.div(RIM));
  const horizon = float(1).sub(float(AIR.ground).div(r).pow(2)).max(0).sqrt().negate();
  return texture(thinTarget.texture, at.clamp(0.002, 0.998)).level(0).rgb.mul(smoothstep(horizon.sub(0.005), horizon.add(0.005), mu));
};
const spread = (r: Node, mu: Node): Node => texture(spreadTarget.texture, vec2(mu.mul(0.5).add(0.5), r.sub(AIR.ground).div(100)).clamp(0.016, 0.984)).level(0).rgb;

const thinPass = (): Pass => new Pass('Sky transmittance', Fn(() => {
  const at = uv();
  const rho = at.y.mul(RIM), r = rho.mul(rho).add(AIR.ground ** 2).sqrt().toConst();
  const least = float(AIR.top).sub(r), most = rho.add(RIM);
  const reach = mix(least, most, at.x).toConst();
  const mu = reach.lessThan(1e-4).select(1, float(RIM ** 2).sub(rho.mul(rho)).sub(reach.mul(reach)).div(r.mul(reach).mul(2))).clamp(-1, 1).toConst();
  const total = vec3(0).toVar();
  const step = reach.div(40).toConst();
  Loop(40, ({ i }: Node) => {
    const t = float(i).add(0.5).mul(step);
    const height = r.mul(r).add(t.mul(t)).add(r.mul(mu).mul(t).mul(2)).sqrt().sub(AIR.ground).max(0);
    total.addAssign(densities(height).extinct.mul(step));
  });
  return vec4(exp(total.negate()), 1);
})());

const spreadPass = (): Pass => new Pass('Sky multiple scattering', Fn(() => {
  const at = uv();
  const mu = at.x.mul(2).sub(1).toConst(), r = at.y.mul(100).add(AIR.ground + 0.05).toConst();
  const sun = vec3(mu.mul(mu).oneMinus().max(0).sqrt(), mu, 0).toConst();
  const start = vec3(0, r, 0).toConst();
  const light = vec3(0).toVar(), carry = vec3(0).toVar();
  Loop(48, ({ i }: Node) => {
    const y = float(i).add(0.5).div(48).mul(2).sub(1), around = float(i).mul(2.39996323);
    const flat = y.mul(y).oneMinus().sqrt();
    const dir = vec3(around.cos().mul(flat), y, around.sin().mul(flat)).toConst();
    const ground = hitsGround(r, dir.y).toConst();
    const under = r.mul(dir.y).negate().sub(r.mul(r).mul(dir.y.mul(dir.y).sub(1)).add(AIR.ground ** 2).max(0).sqrt());
    const step = ground.select(under, toSphere(r, dir.y, float(AIR.top))).div(16).toConst();
    const left = vec3(1).toVar();
    Loop({ start: int(0), end: int(16), name: 'j' }, ({ j }: Node) => {
      const p = start.add(dir.mul(float(j).add(0.5).mul(step))).toConst();
      const height = p.length().toConst();
      const { scatterR, scatterM, extinct } = densities(height.sub(AIR.ground).max(0));
      const scatter = scatterR.add(scatterM).toConst(), thin = extinct.mul(step).negate().exp().toConst();
      const share = float(1).sub(thin).div(extinct.max(1e-7)).mul(left).toConst();
      light.addAssign(scatter.mul(sunThrough(height, p.dot(sun).div(height))).mul(share).div(4 * Math.PI));
      carry.addAssign(scatter.mul(share));
      left.mulAssign(thin);
    });
    If(ground, () => { light.addAssign(left.mul(sunThrough(float(AIR.ground + 0.01), sun.y)).mul(max(sun.y, 0)).mul(0.25 / Math.PI)); });
  });
  return vec4(light.div(48).div(float(1).sub(carry.div(48)).max(0.05)), 1);
})());

const phaseR = (c: Node): Node => c.mul(c).add(1).mul(3 / (16 * Math.PI));
export const phaseM = (c: Node, g: number): Node => float((1 - g * g) / (4 * Math.PI)).div(float(1 + g * g).sub(c.mul(2 * g)).max(1e-4).pow(1.5));

// The dome is stored by compass direction and height, with most rows near the horizon.
const domeTarget = target('Sky dome', 384, 160);
domeTarget.texture.wrapS = THREE.RepeatWrapping;

const domePass = (): Pass => new Pass('Sky dome', Fn(() => {
  const at = uv();
  const around = at.x.mul(2 * Math.PI), rise = at.y.mul(at.y).mul(Math.PI / 2);
  const dir = vec3(rise.cos().mul(around.cos()), rise.sin(), rise.cos().mul(around.sin())).toConst();
  const start = vec3(0, AIR.ground + 0.2, 0);
  const far = toSphere(float(AIR.ground + 0.2), dir.y, float(AIR.top)).toConst();
  const cosSun = dir.dot(environment.solarDirection).toConst(), cosMoon = dir.dot(environment.moonDirection).toConst();
  const light = vec3(0).toVar(), left = vec3(1).toVar(), before = float(0).toVar();
  Loop(32, ({ i }: Node) => {
    const share = float(i).add(1).div(32), t = share.mul(share).mul(far).toConst();
    const step = t.sub(before).toConst(), p = start.add(dir.mul(t.add(before).mul(0.5))).toConst();
    before.assign(t);
    const height = p.length().toConst();
    const { scatterR, scatterM, extinct } = densities(height.sub(AIR.ground).max(0));
    const thin = extinct.mul(step).negate().exp().toConst();
    const body = (direction: Node, cosine: Node, lux: Node): Node => {
      const mu = p.dot(direction).div(height);
      const direct = scatterR.mul(phaseR(cosine)).add(scatterM.mul(phaseM(cosine, 0.78))).mul(sunThrough(height, mu));
      return direct.add(spread(height, mu).mul(scatterR.add(scatterM))).mul(lux);
    };
    const source = body(environment.solarDirection, cosSun, float(SUN_LUX)).add(body(environment.moonDirection, cosMoon, environment.moonPhase.y)).toConst();
    light.addAssign(source.mul(left).mul(float(1).sub(thin)).div(extinct.max(1e-7)));
    left.mulAssign(thin);
  });
  return vec4(light.mul(STORE), luma(left));
})());

/** Clear sky in nits. Directions under the horizon return the horizon. */
export const clearSky = (dir: Node): Node => {
  const around = dir.z.atan(dir.x).div(2 * Math.PI);
  const c = texture(domeTarget.texture, vec2(around, dir.y.clamp(0, 1).asin().div(Math.PI / 2).sqrt().clamp(0.004, 0.997))).level(0).rgb.div(STORE).toConst();
  // Under a closed deck the air is lit by grey cloud, not by blue sky.
  const calm = mix(c, luma(c).mul(vec3(0.97, 1, 1.05)), greyAir);
  // Three channels turn the ozone blue of twilight into violet. Away from the glow it should be plain deep blue.
  return mix(calm, luma(calm).mul(vec3(0.62, 0.98, 1.62)), twilight.mul(smoothstep(-0.02, 0.4, dir.y).mul(0.55).add(0.25))).add(nightGlow(dir));
};
/** Starlight and the glow of towns beyond the hills. More than the real thing, so that night stays playable. */
const nightLevel = own(0), greyAir = own(0), twilight = own(0);
/** How much of the sky a closed grey deck hides, by day and by night. */
export const deckShare: Node = greyAir.sub(0.3).max(0).div(0.58).min(1);
const nightGlow = (dir: Node): Node => {
  const low = dir.y.clamp(0, 1).oneMinus().pow(6);
  return vec3(0.015, 0.021, 0.034).add(vec3(0.05, 0.04, 0.034).mul(low)).mul(nightLevel);
};

// ---- Clouds ----------------------------------------------------------------------------------------------------

const cloud = {
  cover: own(0.3), density: own(1), base: own(1.1), top: own(2.3), cirrus: own(0.4),
  drift: own(new THREE.Vector2()), light: own(new THREE.Vector3()), direction: own(new THREE.Vector3()), tile: own(new THREE.Vector4()),
  /** How much of the light under a closed cover varies from place to place. */
  deck: own(1),
  /** 1 around sunrise and sunset, when the sky glows below the clouds. */
  dawn: own(0),
  /** A gap under the deck. xy: which way, z: cosine of half its width, w: how many times brighter than the deck. */
  rift: own(new THREE.Vector4(0, -1, 1, 0)), riftColor: own(new THREE.Vector3(1, 1, 1)),
  blend: own(0), round: own(0), color: own(0.42), shiftA: own(new THREE.Vector2()), shiftB: own(new THREE.Vector2()),
};
const TILES = 16;

/** Upper half sphere to a square, spending more of it on the low sky where the clouds are. */
const domeEncode = (dir: Node): Node => {
  const flat = dir.xz.div(dir.y.max(0).add(dir.x.abs()).add(dir.z.abs()));
  return vec2(flat.x.add(flat.y), flat.x.sub(flat.y)).mul(0.5).add(0.5);
};
const domeDecode = (at: Node): Node => {
  const p = at.mul(2).sub(1), flat = vec2(p.x.add(p.y), p.x.sub(p.y)).mul(0.5);
  return vec3(flat.x, float(1).sub(flat.x.abs()).sub(flat.y.abs()).max(0), flat.y).normalize();
};

/**
 * The light clouds stand in right now. A picture of the clouds takes seconds to paint, and at sunset the light falls to a thousandth in half
 * an hour. So clouds are kept as a share of this light and get today's light when they are shown. Otherwise white clouds of an hour ago
 * would hang in a black sky.
 */
const cloudLevel = (): Node => luma(clearSky(vec3(0, 1, 0)).mul(0.7).add(cloud.light.mul(0.2))).add(nightLevel.mul(0.03)).max(1e-7);

const cloudPass = (shapes: THREE.Data3DTexture, steps: number, size: number): Pass => {
  const shape = Fn(([p, fine]: Node[]) => {
    const plan = p.xz.add(cloud.drift);
    // A closed deck is never even: thick rolls hang lower and darker, thin places let light through.
    const rolls = volumeNoise(shapes, vec3(plan.mul(vec2(0.034, 0.052)), 0.63)).r.toConst();
    const h = p.y.sub(cloud.base).add(rolls.sub(0.5).mul(greyAir).mul(0.5)).div(cloud.top.sub(cloud.base)).toConst();
    const map = volumeNoise(shapes, vec3(plan.mul(0.031), 0.37)).r.mul(0.55).add(volumeNoise(shapes, vec3(plan.mul(0.088), 0.81)).r.mul(0.45)).toConst();
    // Flat bases, round tops. Full cover fills in the gaps instead of growing taller clouds.
    const amount = map.sub(float(0.9).sub(cloud.cover.mul(0.86))).mul(2.6).clamp();
    const profile = smoothstep(0, 0.09, h).mul(smoothstep(amount.mul(0.75).add(0.25), amount.mul(0.35), h));
    const body = volumeNoise(shapes, vec3(plan, p.y).xzy.mul(0.165)).toConst();
    const billow = body.r.mul(0.7).add(body.g.mul(0.3));
    const solid = billow.sub(float(1).sub(amount.mul(profile))).toVar();
    If(fine.greaterThan(0.5).and(solid.greaterThan(0)), () => {
      const detail = volumeNoise(shapes, vec3(plan, p.y.sub(cloud.drift.x.mul(0.1))).xzy.mul(0.92)).toConst();
      const ragged = detail.g.mul(0.5).add(detail.b.mul(0.3)).add(detail.a.mul(0.2));
      solid.subAssign(mix(ragged, ragged.oneMinus(), h.mul(4).clamp()).mul(0.44).mul(solid.oneMinus().clamp()));
    });
    // Real clouds have edges: they go from nothing to solid within metres.
    return smoothstep(0, 0.3, solid).mul(solid.max(0).mul(0.9).add(0.5)).mul(cloud.density).mul(h.mul(0.7).add(0.55)).mul(mix(1, smoothstep(0.3, 0.75, rolls).mul(1.35).add(0.12), greyAir));
  }, { p: 'vec3', fine: 'float', return: 'float' });

  return new Pass('Clouds', Fn(() => {
    // A four-tile glide can straddle the end of a row. Only the brush
    // wraps; the sampled direction and jitter use final map coordinates.
    const brush = cloud.tile.xy.add(uv().mul(cloud.tile.zw)).toConst();
    const pixel = vec2(brush.x.fract(), brush.y.add(brush.x.floor().div(TILES))).toConst();
    const dir = domeDecode(pixel).toConst();
    const low = dir.y.max(0.012);
    const sky = clearSky(dir).toConst();
    // Curved layer: far clouds sink toward the horizon.
    const reach = (h: Node): Node => {
      const r = float(AIR.ground);
      return r.mul(low).negate().add(r.mul(low).pow(2).add(h.mul(h)).add(r.mul(h).mul(2)).sqrt());
    };
    const near = reach(cloud.base).toConst(), far = reach(cloud.top).min(near.add(14)).toConst();
    const step = far.sub(near).div(steps).toConst();
    // A different pattern for every new picture of the sky, so that blending two of them hides the steps.
    const jitter = pixel.mul(size).floor().dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).add(cloud.round.mul(0.618034)).fract();
    const cosine = dir.dot(cloud.direction).toConst();
    const light = vec3(0).toVar(), left = float(1).toVar(), depth = float(0).toVar(), weight = float(0).toVar();
    const pale = (c: Node): Node => mix(vec3(luma(c)), c, cloud.color);
    // With the sun just under the horizon nearly all light comes from the glow above it, not from straight overhead.
    const glowAt = vec3(environment.solarDirection.x, 0, environment.solarDirection.z).normalize().mul(0.96).add(vec3(0, 0.28, 0));
    const overhead = pale(clearSky(vec3(0, 1, 0))).mul(Math.PI * 0.9).add(pale(clearSky(glowAt)).mul(twilight.mul(0.8))).toConst(), below = pale(environment.groundRadiance).mul(Math.PI).toConst();
    Loop(steps, ({ i }: Node) => {
      const t = near.add(step.mul(float(i).add(jitter))).toConst();
      // The same lowest direction as in `reach`. A flatter ray would pass under the deck and find bright clear sky at the horizon.
      const p = vec3(dir.x, low, dir.z).mul(t).toVar();
      p.y.assign(p.y.add(t.mul(t).mul(low.mul(low).oneMinus()).div(2 * AIR.ground)));
      const solid = shape(p, float(1)).toConst();
      If(solid.greaterThan(0.001), () => {
        const shade = float(0).toVar(), reachLight = float(0.05).toVar(), at = float(0).toVar();
        Loop({ start: int(0), end: int(5), name: 'j' }, () => {
          at.addAssign(reachLight);
          shade.addAssign(shape(p.add(cloud.direction.mul(at)), float(0)).mul(reachLight));
          reachLight.mulAssign(1.9);
        });
        const h = p.y.sub(cloud.base).div(cloud.top.sub(cloud.base)).clamp().toConst();
        const thick = shade.mul(26).toConst();
        // Three rounds of scattering: each one reaches deeper and forgets more of the direction.
        // The narrow first lobe is the bright rim on the side toward the sun.
        const glow = phaseM(cosine, 0.9).mul(0.3).mul(thick.mul(-2.2).exp()).add(phaseM(cosine, 0.72).mul(0.75)).add(phaseM(cosine, -0.2).mul(0.35)).mul(thick.negate().exp())
          .add(phaseM(cosine, 0.35).mul(0.62).mul(thick.mul(-0.32).exp()))
          .add(float(0.38 / (4 * Math.PI)).mul(thick.mul(-0.085).exp()));
        const powder = float(1).sub(solid.mul(-9).exp()).mul(0.55).add(0.45);
        const buried = mix(1, h.oneMinus().mul(solid).mul(-2.6).exp(), greyAir.mul(0.85).add(0.15));
        const ambient = mix(below.mul(0.5).add(overhead.mul(0.22)), overhead, h.mul(0.75).add(0.25)).mul(0.26).mul(buried);
        const source = cloud.light.mul(glow).mul(powder).mul(4.2).add(ambient);
        const thin = solid.mul(step).mul(-30).exp().toConst();
        const share = left.mul(thin.oneMinus()).toConst();
        light.addAssign(source.mul(share));
        depth.addAssign(t.mul(share)); weight.addAssign(share);
        left.mulAssign(thin);
      });
      If(left.lessThan(0.01), () => { Break(); });
    });
    // From below, a closed deck is a ceiling of bellies and gaps. The light has come through all of it, so what one sees is how thick
    // it is at each place, not how thick it is where the ray enters.
    const deck = deckShare.toConst(), even = light.toConst(), flat = dir.xz.mul(near.div(cloud.base)).mul(0.75).add(cloud.drift).toConst();
    // Levels off gently. A plain limit leaves flat patches with edges, like the lines on a map.
    const soft = (x: Node): Node => x.div(x.abs().mul(0.75).add(1));
    const belly = volumeNoise(shapes, vec3(flat.mul(vec2(0.1, 0.13)), 0.21)).r.mul(0.46).add(volumeNoise(shapes, vec3(flat.mul(vec2(0.27, 0.36)), 0.47)).r.mul(0.34)).add(volumeNoise(shapes, vec3(flat.mul(0.85), 0.73)).g.mul(0.2)).toConst();
    light.mulAssign(mix(1, soft(belly.sub(0.5).mul(-9)).exp(), deck.mul(cloud.deck)));
    // The deck is brightest around the sun, and thin places there nearly break open.
    const toward = dir.dot(cloud.direction).sub(1).toConst(), breaks = toward.mul(5).exp().mul(1.3).add(toward.mul(26).exp().mul(smoothstep(0.52, 0.34, belly)).mul(3)).toConst();
    light.mulAssign(vec3(1.05, 1, 0.93).mul(breaks).mul(deck).add(1));
    const cover = left.oneMinus().toConst();
    // Distance washes clouds into the sky behind them.
    const away = depth.div(weight.max(1e-3)).toConst();
    const fade = away.mul(haze.mul(0.012).add(0.012)).negate().exp().mul(smoothstep(0, 0.035, dir.y));
    // High thin streaks.
    const highAt = dir.xz.mul(reach(float(8.5))).add(cloud.drift.mul(1.7)).toConst();
    const streak = volumeNoise(shapes, vec3(highAt.x.mul(0.012), highAt.y.mul(0.034), 0.15)).r.mul(volumeNoise(shapes, vec3(highAt.mul(0.058), 0.55)).r).mul(volumeNoise(shapes, vec3(highAt.x.mul(0.07), highAt.y.mul(0.31), 0.35)).r.mul(0.7).add(0.55)).toConst();
    const thinCloud = smoothstep(float(0.62).sub(cloud.cirrus.mul(0.3)), 0.95, streak.mul(1.35)).mul(cloud.cirrus).mul(smoothstep(0.03, 0.3, dir.y)).toConst();
    const highLight = pale(cloud.light).mul(phaseM(cosine, 0.6).mul(0.8).add(0.075)).add(overhead.mul(0.12)).mul(thinCloud);
    // A closed deck has no pinholes: behind it the glow of dusk is a hundred times brighter and would drown it.
    const back = left.sub(deck.mul(0.12)).max(0).div(deck.mul(-0.12).add(1)).toConst();
    // Under a closed deck the air in between is lit by the deck, not by the clear sky above it, which would wash everything out.
    // Before sunrise a strip below the deck glows where the sun will come up.
    const strip = toward.mul(5).exp().mul(dir.y.max(0).mul(-13).exp()).mul(cloud.dawn).mul(deck).mul(luma(even)).toConst();
    const rgb = mix(mix(sky.mul(cover), even.mul(0.8), deck.mul(0.94)), light, fade).add(highLight.mul(back)).add(vec3(3.4, 1.55, 0.6).mul(strip)).toVar();
    // A torn strip of far, clear sky under the rain. Its upper edge is ragged and its ends run out in shreds.
    If(cloud.rift.w.greaterThan(0), () => {
      const side = dir.xz.normalize().toConst(), tear = volumeNoise(shapes, vec3(side.x.mul(0.9), dir.y.mul(2.6), side.y.mul(0.9))).r.toConst(), shred = volumeNoise(shapes, vec3(side.x.mul(2.7), dir.y.mul(11), side.y.mul(2.7))).g.toConst();
      const wide = smoothstep(cloud.rift.z, cloud.rift.z.mul(0.45).add(0.55), side.dot(cloud.rift.xy).add(shred.sub(0.5).mul(0.3))).toConst(), top = tear.mul(0.13).add(shred.mul(0.06)).add(0.015).toConst();
      const open = smoothstep(top, top.mul(0.6), dir.y.max(0)).mul(wide).mul(shred.mul(0.7).add(0.55)).toConst();
      rgb.addAssign(cloud.riftColor.mul(luma(even)).mul(cloud.rift.w).mul(open).mul(deck));
    });
    // At night the lamps of the town light the deck from below. In between, grey cloud has hardly any colour of its own.
    rgb.assign(mix(rgb, vec3(1.01, 0.99, 1).mul(luma(rgb)), deck.mul(0.6)));
    rgb.addAssign(vec3(0.042, 0.041, 0.043).mul(nightLevel).mul(deck).mul(belly.oneMinus().mul(1.6).add(0.2)).mul(dir.y.clamp().oneMinus().pow(3).mul(0.8).add(0.6)));
    return vec4(rgb.div(cloudLevel()).min(30_000), back.mul(thinCloud.mul(0.45).oneMinus()));
  })());
};

// ---- Stars and moon --------------------------------------------------------------------------------------------

const starTurn = own(new THREE.Matrix3());
const stars = Fn(([dir]: Node[]) => {
  const d = starTurn.mul(dir).toConst(), total = vec3(0).toVar();
  for (const [scale, chance, level] of [[46, 0.1, 0.9], [110, 0.22, 0.16]] as const) {
    const p = d.mul(scale).toConst(), cell = p.floor().toConst();
    const h = vec3(cell.dot(vec3(127.1, 311.7, 74.7)), cell.dot(vec3(269.5, 183.3, 246.1)), cell.dot(vec3(113.5, 271.9, 124.6))).sin().mul(43758.5453).fract().toConst();
    const off = p.fract().sub(h.mul(0.6).add(0.2)).length();
    const size = h.x.mul(97).fract();
    const twinkle = frame.time.mul(size.mul(5).add(3)).add(h.y.mul(40)).sin().mul(0.18).add(0.85);
    const bright = size.pow(9).mul(6).add(size.pow(2).mul(0.35)).mul(level).mul(h.z.lessThan(chance).select(1, 0)).mul(twinkle);
    total.addAssign(mix(vec3(1, 0.78, 0.6), vec3(0.72, 0.84, 1), h.y).mul(bright).mul(smoothstep(0.075, 0, off)));
  }
  return total;
}, { dir: 'vec3', return: 'vec3' });

/** The moon with its real phase: lit from where the sun is. */
const moonDisc = (dir: Node): Node => {
  const size = 0.0062, m = environment.moonDirection;
  const right = m.cross(vec3(0, 1, 0)).normalize(), up = right.cross(m);
  const p = vec2(dir.dot(right), dir.dot(up)).div(size).toConst();
  const inside = p.dot(p).toConst();
  const face = right.mul(p.x).add(up.mul(p.y)).sub(m.mul(inside.oneMinus().max(0).sqrt()));
  const lit = face.dot(environment.solarDirection).max(0).pow(0.6);
  const seas = p.mul(2.6).x.sin().mul(p.mul(3.1).add(1.3).y.sin()).mul(0.12).add(0.86);
  return vec3(1, 0.95, 0.86).mul(lit.mul(seas).mul(2600).add(2)).mul(smoothstep(1, 0.93, inside)).mul(m.dot(dir).greaterThan(0).select(1, 0));
};

// ---- Lighting taken from the sky -------------------------------------------------------------------------------

/** Mirror image of the sky at eight roughness levels, packed in one sheet with borders so that filtering never bleeds. */
const LEVELS = [{ x: 0, y: 0, size: 256 }, { x: 260, y: 0, size: 128 }, { x: 392, y: 0, size: 64 }, { x: 392, y: 68, size: 64 }, { x: 260, y: 132, size: 64 }, { x: 328, y: 136, size: 64 }, { x: 396, y: 136, size: 64 }, { x: 260, y: 200, size: 60 }];
const SHEET_W = 464, SHEET_H = 264;
const mirror = target('Sky mirror', SHEET_W, SHEET_H);
/** The sky without blur. Kept apart because a shader cannot read the sheet it is drawing. */
const plain = target('Sky plain', 256, 256);
plain.texture.generateMipmaps = true;
plain.texture.minFilter = THREE.LinearMipmapLinearFilter;
const levelRough = (level: number): number => (level / (LEVELS.length - 1)) ** 1.35;

/** Sky reflected in a surface of this roughness, in nits. Lightning is added on top. */
export const skyMirror = Fn(([dir, rough]: Node[]) => {
  const at = rough.clamp().pow(1 / 1.35).mul(LEVELS.length - 1).toConst();
  const lower = at.floor().toConst(), layout = tsl.array(LEVELS.map((l) => vec3(l.x + 2, l.y + 2, l.size)));
  const oct = octEncode(dir).toConst();
  const pick = (index: Node): Node => {
    const l = layout.element(int(index));
    return texture(mirror.texture, oct.mul(l.z).add(l.xy).div(vec2(SHEET_W, SHEET_H))).level(0).rgb;
  };
  const c = mix(pick(lower), pick(lower.add(1).min(LEVELS.length - 1)), at.fract()).div(STORE).toConst();
  return mix(c, vec3(luma(c)), rough.mul(0.55)).add(environment.flash.rgb.mul(environment.flash.w).mul(0.07));
}, { dir: 'vec3', rough: 'float', return: 'vec3' });

/** Light arriving at a surface from the whole sky, in lux. */
export const skyIrradiance = Fn(([n]: Node[]) => {
  const c = skyLight;
  const sum = c[0].mul(0.886227)
    .add(c[1].mul(n.y).add(c[2].mul(n.z)).add(c[3].mul(n.x)).mul(1.023328))
    .add(c[4].mul(n.x.mul(n.y)).add(c[5].mul(n.y.mul(n.z))).add(c[7].mul(n.x.mul(n.z))).mul(0.858086))
    .add(c[6].mul(n.z.mul(n.z).mul(0.743125).sub(0.247708)))
    .add(c[8].mul(n.x.mul(n.x).sub(n.y.mul(n.y))).mul(0.429043));
  // In shade the sky is the only light there is. A little more difference between its bright and dark side keeps shapes readable.
  const even = c[0].mul(0.886227);
  return mix(even, sum, 1.55).max(even.mul(0.1)).add(environment.flash.rgb.mul(environment.flash.w).mul(n.y.mul(0.1).add(0.12)));
}, { n: 'vec3', return: 'vec3' });

/** The channel of a lightning stroke below the clouds: a line that jumps from side to side at three sizes, with one branch. */
const boltAt = (dir: Node): Node => {
  const b = environment.bolt, flat = b.xz.normalize().toConst(), ahead = dir.xz.dot(flat).max(1e-3).toConst(), side = dir.xz.dot(vec2(flat.y.negate(), flat.x)).div(ahead).toConst(), up = dir.y.div(ahead).toConst();
  const jag = (h: Node, seed: Node): Node => {
    let path: Node = float(0);
    for (const [often, far] of [[6.3, 0.05], [17.7, 0.021], [51, 0.0075]] as const) {
      const at = h.mul(often).add(seed.mul(often)).toConst(), cell = at.floor(), knot = (n: Node): Node => n.mul(12.9898).add(seed).sin().mul(43758.5453).fract().sub(0.5);
      path = path.add(mix(knot(cell), knot(cell.add(1)), at.fract()).mul(far * 2));
    }
    return path;
  };
  const main = jag(up, b.w), off = side.sub(main).abs().toConst(), fork = b.w.fract().mul(0.2).add(0.12).toConst();
  const twig = side.sub(jag(fork, b.w)).sub(fork.sub(up).mul(0.55)).sub(jag(up, b.w.add(7)).sub(jag(fork, b.w.add(7)))).abs().add(up.greaterThan(fork).select(1, 0)).toConst();
  const line = (d: Node, thin: number): Node => d.div(thin).pow(2).negate().exp();
  const reach = smoothstep(0.62, 0.3, up).mul(dir.xz.dot(flat).greaterThan(0).select(1, 0));
  return environment.flash.rgb.mul(environment.flash.w).mul(line(off, 0.0016).mul(34).add(line(twig, 0.001).mul(12)).add(off.mul(-46).exp().mul(0.5))).mul(reach);
};

const PROBE = 16;
const GREY = new THREE.Vector3(0.2126, 0.7152, 0.0722), KEY_SHARE = 0.42;

export class Sky {
  private readonly thin = thinPass(); private readonly scatter = spreadPass(); private readonly dome = domePass();
  private readonly clouds: Pass; private readonly brush: THREE.RenderTarget;
  private maps: THREE.RenderTarget[]; private readonly mapA: Node; private readonly mapB: Node;
  private readonly plainPass: Pass; private readonly mirrorPasses: Pass[]; private readonly probe = target('Sky probe', PROBE, PROBE); private readonly probePass: Pass;
  private readonly strip: THREE.RenderTarget;
  private readonly region = new THREE.Box2(new THREE.Vector2(), new THREE.Vector2());
  private readonly destination = new THREE.Vector2();
  private refreshing = 0;
  /** After a time cut, until the clear sky of the new hour is there. */
  private airFirst = false;
  private scattering = false;
  private tile = 0; private started = [0, 0, 0]; private driftAt: THREE.Vector2[] = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()];
  private readonly drift = new THREE.Vector2(); private readonly tint = new THREE.Vector3();
  private step = 0; private turn = 0; private reading = false; private hazeDrawn = -1; private readonly drawn = new THREE.Vector3();
  private readonly goal = Array.from({ length: 9 }, () => new THREE.Vector3());
  /** Sky light on level ground and sun light on ground facing the sun, both in lux. */
  skyLux = 10_000; sunLux = 0; private cloudy = 0;
  /** Part of the sky's light that is still counted as sky. Under cloud the rest shines as one soft key light. */
  get softShare(): number { return 1 - KEY_SHARE * this.cloudy; }
  readonly skyColor = new THREE.Vector3(1, 1, 1);
  /** Full view of the sky for a direction, in nits, without exposure. */
  readonly background: (dir: Node) => Node;

  private readonly gpu: Gpu; private readonly quality: Quality;

  constructor(gpu: Gpu, shapes: THREE.Data3DTexture, quality: Quality) {
    this.gpu = gpu; this.quality = quality;
    this.clouds = cloudPass(shapes, quality.cloudSteps, quality.cloudSize);
    const size = quality.cloudSize;
    this.brush = target('Cloud tile', size / TILES, size / TILES);
    this.strip = target('Cloud strip', size, size / TILES);
    this.maps = [0, 1, 2].map((i) => target(`Clouds ${i}`, size, size));
    this.mapA = texture(this.maps[0].texture); this.mapB = texture(this.maps[1].texture);
    /** `soft` moves the lookup by up to a texel and a half each frame. The antialiasing turns that into a blur. */
    const cloudAt = (dir: Node, soft: Node = vec2(0)): Node => {
      // Between two finished pictures of the clouds, each slides with the wind so the motion stays smooth.
      const slide = (shift: Node): Node => domeEncode(vec3(dir.x.add(shift.x.mul(dir.y)), dir.y, dir.z.add(shift.y.mul(dir.y))).normalize()).add(soft);
      return mix(this.mapA.sample(slide(cloud.shiftA)).level(0), this.mapB.sample(slide(cloud.shiftB)).level(0), cloud.blend);
    };
    const withClouds = (dir: Node, behind: Node, soft?: Node): Node => {
      const c = cloudAt(dir, soft).toConst();
      const flash = environment.flash.rgb.mul(environment.flash.w).mul(c.a.oneMinus()).mul(dir.dot(environment.bolt.xyz).sub(1).mul(7).exp().mul(2.4).add(0.12)).mul(0.4);
      return behind.mul(c.a).add(c.rgb.mul(cloudLevel())).add(flash);
    };
    // Around a low sun the air itself is dazzling: a core as wide as a hand at arm's length, and a wide warm glow.
    const aureole = (cosine: Node): Node => {
      const off = cosine.oneMinus().max(0).toConst();
      return environment.sunColor.mul(off.mul(-900).exp().mul(3.4).add(off.mul(-90).exp().mul(1.7).add(off.mul(-16).exp().mul(0.42)))).mul(environment.drama);
    };
    this.background = (dir) => {
      const sun = environment.solarDirection.dot(dir).toConst();
      const disc = environment.solarColor.mul(smoothstep(0.999986, 0.9999905, sun)).mul(14_000);
      const space = stars(dir).mul(0.055).mul(smoothstep(0, 0.12, dir.y)).mul(nightLevel).add(moonDisc(dir));
      const a = pixelNoise().mul(6.2831853), r = pixelNoise().mul(7.13).fract().sqrt().mul(1.5 / size);
      // The disc is so bright that even a hundredth of it would show through a solid deck.
      const veil = smoothstep(0.15, 0.6, cloudAt(dir).a);
      const seen = withClouds(dir, clearSky(dir).add(disc.mul(veil)).add(aureole(sun).mul(veil.mul(0.7).add(0.3))).add(space.mul(veil)), vec2(a.cos(), a.sin()).mul(r)).toVar();
      If(environment.flash.w.greaterThan(1e-3), () => { seen.addAssign(boltAt(dir)); });
      return seen;
    };
    const ambientSky = (dir: Node): Node => {
      const up = vec3(dir.x, dir.y.abs(), dir.z).normalize();
      return mix(environment.groundRadiance, withClouds(up, clearSky(up)), smoothstep(-0.06, 0.04, dir.y));
    };
    this.plainPass = new Pass('Sky plain', vec4(ambientSky(octDecode(uv())).min(60_000).mul(STORE), 1));
    this.probePass = new Pass('Sky probe', vec4(ambientSky(octDecode(uv())).mul(STORE), 1));
    this.mirrorPasses = LEVELS.map((level, index) => new Pass('Sky mirror', Fn(() => {
      const spot = uv().mul(level.size + 4).sub(2).div(level.size).toConst();
      // Outside the square the map folds over itself.
      const fold = spot.mul(2).sub(1).toVar();
      const over = fold.x.abs().greaterThan(1).or(fold.y.abs().greaterThan(1));
      const flipX = fold.x.abs().greaterThan(1).select(vec2(fold.x.sign().mul(2).sub(fold.x), fold.y.negate()), fold).toVar();
      const flipped = flipX.y.abs().greaterThan(1).select(vec2(flipX.x.negate(), flipX.y.sign().mul(2).sub(flipX.y)), flipX);
      const n = octDecode(over.select(flipped, fold).mul(0.5).add(0.5)).toConst();
      if (index === 0) return vec4(texture(plain.texture, octEncode(n)).level(0).rgb, 1);
      const alpha = levelRough(index) ** 2, count = 40;
      const side = n.y.abs().lessThan(0.99).select(vec3(0, 1, 0), vec3(1, 0, 0)).cross(n).normalize().toConst(), other = n.cross(side).toConst();
      const total = vec3(0).toVar(), weight = float(0).toVar();
      Loop(count, ({ i }: Node) => {
        const e = float(i).add(0.5).div(count).toConst(), around = float(i).mul(2.39996323).toConst();
        const cosine = e.oneMinus().div(e.mul(alpha * alpha - 1).add(1)).sqrt().toConst(), sine = cosine.mul(cosine).oneMinus().sqrt();
        const h = side.mul(around.cos().mul(sine)).add(other.mul(around.sin().mul(sine))).add(n.mul(cosine)).toConst();
        const l = h.mul(n.dot(h).mul(2)).sub(n).toConst(), nl = n.dot(l).max(0).toConst();
        total.addAssign(texture(plain.texture, octEncode(l)).level(Math.min(index * 0.8, 4)).rgb.min(1500).mul(nl)); weight.addAssign(nl);
      });
      return vec4(total.div(weight.max(1e-3)), 1);
    })()));
    for (const pass of this.mirrorPasses) pass.quad.name = 'Sky mirror';
  }

  /** Radians the sun stands further round, seen from above, than it really would. See SUN_TURN in grade.ts. */
  swing = 0;
  /** A gap in the clouds low over the horizon, or none. See RIFTS in grade.ts. */
  set rift(gap: Rift | undefined) {
    const a = (gap?.bearing ?? 0) * Math.PI / 180;
    cloud.rift.value.set(Math.sin(a), -Math.cos(a), Math.cos((gap?.width ?? 0) * Math.PI / 360), gap?.bright ?? 0);
    if (gap) cloud.riftColor.value.set(...gap.color);
  }
  /** Sets where everything is. Cheap, runs every frame. */
  update(day: number, hour: number, weather: Weather, wind: Vec3, dt: number): void {
    const solar = sunDirection(day, hour), lunar = moon(day, hour);
    if (this.swing) { const [x, , z] = solar, c = Math.cos(this.swing), s = Math.sin(this.swing); solar[0] = x * c - z * s; solar[2] = x * s + z * c; }
    environment.solarDirection.value.set(...solar); environment.moonDirection.value.set(...lunar.direction);
    const sunColor = transmittance(solar[1], weather.haze), moonColor = transmittance(lunar.direction[1], weather.haze);
    const moonLux = FULL_MOON_LUX * lunar.lit ** 2.4 * 3.5;
    environment.moonPhase.value.set(lunar.lit, moonLux, 0);
    environment.solarColor.value.set(...sunColor).multiplyScalar(SUN_LUX);
    environment.moonColor.value.set(...moonColor).multiplyScalar(moonLux);
    const byDay = environment.solarColor.value.x > environment.moonColor.value.x || solar[1] > -0.02;
    environment.sunDirection.value.copy(byDay ? environment.solarDirection.value : environment.moonDirection.value);
    const color = environment.sunColor.value.copy(byDay ? environment.solarColor.value : environment.moonColor.value).multiplyScalar(weather.sun);
    if (byDay) {
      // Hills and roofs hide a sun that is only just up, and light that has crossed so much air arrives as gold: the reddest part is lost in
      // the haze around the disc. Taken straight from the formula every wall that faces it would look on fire.
      const level = color.dot(GREY), low = 1 - THREE.MathUtils.smoothstep(solar[1], 0.08, 0.3);
      color.lerp(this.tint.set(1.42, 0.92, 0.46).multiplyScalar(level), 0.72 * low).multiplyScalar(THREE.MathUtils.smoothstep(solar[1], 0.004, 0.045));
    }
    if (!byDay) color.multiply(this.tint.set(0.82, 0.92, 1.15));
    // Under cloud most light still comes from above and from where the sun stands. Taking part of the sky's light as one soft key
    // gives people and trees the wide shadows that hold them to the ground. In steps, so that a blend does not redraw the city.
    this.cloudy = byDay && solar[1] > -0.02 ? Math.round((1 - weather.sun) * 2) / 2 : 0;
    environment.blur.value = this.cloudy * 0.3;
    if (this.cloudy) {
      const d = environment.sunDirection.value as THREE.Vector3;
      d.lerp(this.tint.set(solar[0] * 0.45, 1, solar[2] * 0.45), this.cloudy).normalize();
      const key = this.skyLux / (1 - KEY_SHARE * this.cloudy) * KEY_SHARE * this.cloudy / Math.max(d.y, 0.3);
      // The direct part is dropped while the sun is low: from this raised direction it would shine over every roof as gold light out of nowhere.
      color.multiplyScalar((1 - this.cloudy * 0.5) * THREE.MathUtils.smoothstep(solar[1], 0.12, 0.4)).add(this.tint.set(key * 0.98, key, key * 1.04));
    }
    this.sunLux = color.x * 0.2126 + color.y * 0.7152 + color.z * 0.0722;
    nightLevel.value = THREE.MathUtils.smoothstep(-solar[1], 0.02, 0.24);
    haze.value = weather.haze;
    // Sunset colours belong on the clouds. At noon the same maths only makes them dirty.
    cloud.color.value = THREE.MathUtils.lerp(0.68, 0.42, THREE.MathUtils.smoothstep(Math.abs(solar[1] - 0.05), 0.08, 0.32));
    cloud.dawn.value = THREE.MathUtils.smoothstep(solar[1], -0.12, -0.05) * (1 - THREE.MathUtils.smoothstep(solar[1], 0.05, 0.12)) * (1 - 0.8 * Math.min(1, weather.rain * 2));
    twilight.value = THREE.MathUtils.smoothstep(solar[1], -0.3, -0.12) * (1 - THREE.MathUtils.smoothstep(solar[1], -0.02, 0.09));
    greyAir.value = Math.max(THREE.MathUtils.smoothstep(weather.cover, 0.55, 0.92) * 0.88, 0.24 * THREE.MathUtils.smoothstep(solar[1], 0.05, 0.35));
    // Clouds high up still see the sun after it has set for us.
    const high = transmittance(Math.max(solar[1] + 0.025, 0.004), weather.haze * 0.45);
    const lift = THREE.MathUtils.smoothstep(solar[1], -0.09, 0.01);
    cloud.light.value.set(...high).multiplyScalar(SUN_LUX * lift);
    // Light that has rattled around inside a thick grey layer has lost its colour.
    const plain = cloud.light.value.dot(GREY);
    cloud.light.value.lerp(new THREE.Vector3(plain * 0.985, plain, plain * 1.03), Math.min(1, Math.max(0, weather.cover - 0.5) * 1.8 + weather.rain * 0.25) * Math.max(Math.min(1, lift * 4), Math.min(1, greyAir.value / 0.88)));
    cloud.direction.value.copy(environment.solarDirection.value);
    if (lift <= 0) { cloud.light.value.copy(environment.moonColor.value); cloud.direction.value.copy(environment.moonDirection.value); }
    cloud.cover.value = weather.cover; cloud.density.value = weather.density; cloud.cirrus.value = weather.cirrus;
    cloud.base.value = weather.base / 1000; cloud.top.value = weather.top / 1000;
    const speed = (4 + 9 * weather.gust) / 1000;
    const length = Math.hypot(wind[0], wind[2]) || 1;
    this.drift.x -= wind[0] / length * speed * dt; this.drift.y -= wind[2] / length * speed * dt;
    const t = siderealTime(day, hour), lat = 29.8893 * Math.PI / 180;
    starTurn.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(-t).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - lat)));
    const up = Math.max(environment.sunDirection.value.y, 0);
    const wet = 1 - 0.45 * environment.wetness.value, snow = environment.snow.value;
    const lux = this.sunLux * up + this.skyLux;
    environment.groundRadiance.value.set(0.17 * wet, 0.155 * wet, 0.13 * wet).lerp(new THREE.Vector3(0.7, 0.72, 0.76), snow * 0.8).multiplyScalar(lux / Math.PI);
    environment.groundShade.value.copy(environment.groundRadiance.value).multiplyScalar(this.skyLux / Math.max(lux, 1e-9));
  }

  /** After a jump in time the old sky must not light the new clouds from below. */
  forget(): void { this.skyLux = this.sunLux * 0.15; this.skyColor.set(1, 1, 1).multiplyScalar(this.skyLux); }

  /** Only boot and offline previews may wait for the complete sky.
   * A cut during play replaces the two cloud maps a row at a time. */
  async draw(all = false, hurry = false, cut = false, slot?: LightSlot): Promise<void> {
    const { gpu } = this;
    if (cut || all) {
      this.tile = 0;
      this.refreshing = all ? 0 : 2;
      this.airFirst = !all;
      this.step = this.turn = 0;
    }
    const fast = hurry || this.refreshing > 0;
    // Refill both maps promptly after a cut and during a time glide.
    if (all || fast) slot = undefined;
    const idle = !all && !fast && ++this.turn % this.quality.skyEvery !== 0;
    const step = idle || all ? -1 : this.step++ % 32;
    // Plain sky, the eight mirror levels and the probe get separate
    // even slots. Cloud tiles occupy the intervening frames. Keep all
    // of these clocks advancing while the light is changing.
    const plainDue = slot ? slot.plain : step === 0;
    const mirrorDue = slot ? slot.mirror >= 0 : step > 0 && step <= LEVELS.length * 2 && step % 2 === 0;
    const probeDue = slot ? slot.probe : step === 18;
    const available = !idle && !plainDue && !mirrorDue && !probeDue;
    // Reserve opportunities for the sky tables without letting a moving
    // sun starve the clouds. On a time cut rebuild them first: each cloud
    // is painted against the clear sky behind it, and the rows painted
    // before that was new stood in the sky as a slab with straight edges.
    const atmosphere = slot ? slot.atmosphere : all || (available && (this.airFirst || step % 4 === 1 || (step >= 20 && step % 2 === 0)));
    let busy = false;
    if (atmosphere) {
      if ((all || !this.scattering) && Math.abs(haze.value - this.hazeDrawn) > 0.02) {
        this.hazeDrawn = haze.value;
        this.thin.render(gpu, thinTarget);
        this.scattering = busy = true;
      }
      if ((all || !busy) && this.scattering) {
        this.scatter.render(gpu, spreadTarget);
        this.scattering = false;
        this.drawn.set(0, 0, 0);
        busy = true;
      }
      if ((all || !busy) && this.drawn.distanceToSquared(environment.solarDirection.value) > 1e-7) {
        this.drawn.copy(environment.solarDirection.value);
        this.dome.render(gpu, domeTarget);
        this.airFirst = false;
        busy = true;
      }
      // Nothing of it was old.
      if (!busy) this.airFirst = false;
    }
    if (all && gpu.webgpu) {
      for (let i = 0; i < 2; i++) {
        this.driftAt[2].copy(this.drift); cloud.drift.value.copy(this.drift);
        cloud.tile.value.set(0, 0, 1, 1);
        this.clouds.render(gpu, this.maps[2]);
        this.finishMap();
      }
    } else if (all) {
      for (let i = 0; i < TILES * TILES * 2; i++) this.drawCloudTile();
    } else if (slot) {
      if (slot.clouds) this.drawCloudTile(2);
    } else if (available && !busy && (fast || this.quality.cloudSize !== 1536 || step % 2 === 1)) {
      this.drawCloudTile(this.refreshing ? TILES : hurry ? 4 : 1);
    }
    const { shiftA, shiftB, blend } = cloud, height = (cloud.base.value + cloud.top.value) / 2;
    const [a, b] = [this.driftAt[0], this.driftAt[1]];
    shiftA.value.set(this.drift.x - a.x, this.drift.y - a.y).divideScalar(height);
    shiftB.value.set(this.drift.x - b.x, this.drift.y - b.y).divideScalar(height);
    blend.value = this.tile / (TILES * TILES);
    if (all) {
      this.plainPass.render(gpu, plain);
      for (let i = 0; i < LEVELS.length; i++) this.drawMirror(i);
      this.probePass.render(gpu, this.probe);
      await this.readProbe();
      this.settle(1);
      return;
    }
    this.settle(0.06);
    if (idle) return;
    if (plainDue) this.plainPass.render(gpu, plain);
    else if (mirrorDue) this.drawMirror(slot ? slot.mirror : step / 2 - 1);
    if (probeDue && !this.reading && (this.gpu.webgpu || performance.now() - this.asked > 8000)) {
      // See post.ts: a reading is expensive on WebGL2, and the sky changes slowly.
      this.asked = performance.now(); this.probePass.render(gpu, this.probe); void this.readProbe(); }
  }

  private asked = -Infinity;
  private drawCloudTile(wanted = 1): void {
    const column = this.tile % TILES, row = Math.floor(this.tile / TILES), size = this.quality.cloudSize / TILES;
    const count = this.gpu.webgpu ? Math.min(wanted, TILES * TILES - this.tile) : 1;
    if (this.tile === 0) { this.driftAt[2].copy(this.drift); cloud.drift.value.copy(this.drift); }
    cloud.tile.value.set(column / TILES, row / TILES, count / TILES, 1 / TILES);
    // One draw. Only a strip crossing a row boundary needs a second copy.
    const target = count > 1 ? this.strip : this.brush;
    this.clouds.render(this.gpu, target, count * size, size);
    const first = Math.min(count, TILES - column);
    this.region.min.set(0, 0);
    this.region.max.set(first * size, size);
    this.destination.set(column * size, (this.gpu.webgpu ? row : TILES - 1 - row) * size);
    const map = this.maps[2].texture;
    this.gpu.renderer.copyTextureToTexture(target.texture, map, count > 1 ? this.region : null, this.destination);
    if (first < count) {
      this.region.min.x = first * size; this.region.max.x = count * size;
      this.gpu.renderer.copyTextureToTexture(target.texture, map, this.region, this.destination.set(0, (row + 1) * size));
    }
    this.tile += count;
    if (this.tile === TILES * TILES) this.finishMap();
  }
  private finishMap(): void {
    if (this.refreshing) this.refreshing--;
    this.tile = 0; cloud.round.value = (cloud.round.value + 1) % 64;
    this.maps = [this.maps[1], this.maps[2], this.maps[0]];
    this.driftAt = [this.driftAt[1], this.driftAt[2], this.driftAt[0]];
    this.mapA.value = this.maps[0].texture; this.mapB.value = this.maps[1].texture;
  }

  private drawMirror(index: number): void {
    const { renderer } = this.gpu, level = LEVELS[index], pass = this.mirrorPasses[index];
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    mirror.viewport.set(level.x, level.y, level.size + 4, level.size + 4);
    renderer.setRenderTarget(mirror);
    this.gpu.begin('Sky mirror'); pass.quad.render(renderer); this.gpu.end();
    renderer.autoClear = auto;
  }

  private async readProbe(): Promise<void> {
    this.reading = true;
    try {
      const { data: raw, stride } = await readRows<Uint16Array>(this.gpu, this.probe);
      for (const c of this.goal) c.set(0, 0, 0);
      let total = 0;
      const n = new THREE.Vector3(), color = new THREE.Vector3();
      for (let y = 0; y < PROBE; y++) for (let x = 0; x < PROBE; x++) {
        const px = (x + 0.5) / PROBE * 2 - 1, py = (y + 0.5) / PROBE * 2 - 1;
        n.set(px, py, 1 - Math.abs(px) - Math.abs(py));
        const fold = Math.max(-n.z, 0);
        n.x -= Math.sign(n.x) * fold; n.y -= Math.sign(n.y) * fold;
        const weight = 1 / n.length() ** 3;
        n.normalize();
        total += weight;
        const at = y * stride + x * 4;
        color.set(half(raw[at]), half(raw[at + 1]), half(raw[at + 2])).multiplyScalar(weight / STORE);
        const basis = [0.282095, 0.488603 * n.y, 0.488603 * n.z, 0.488603 * n.x, 1.092548 * n.x * n.y, 1.092548 * n.y * n.z, 0.315392 * (3 * n.z * n.z - 1), 1.092548 * n.x * n.z, 0.546274 * (n.x * n.x - n.y * n.y)];
        basis.forEach((b, i) => this.goal[i].addScaledVector(color, b));
      }
      for (const c of this.goal) c.multiplyScalar(4 * Math.PI / total);
    } finally { this.reading = false; }
  }

  private settle(share: number): void {
    // Skylight is less blue than three colour channels make it, and eyes discount part of the rest. Without this, shade turns navy.
    skyLight.forEach((node, i) => { const g = this.goal[i], even = g.dot(GREY); node.value.lerp(this.tint.set(even, even, even).lerp(g, 0.7).multiplyScalar(1 - KEY_SHARE * this.cloudy), share); });
    const c = skyLight.map((node) => node.value as THREE.Vector3);
    const up = (axis: 'x' | 'y' | 'z'): number => Math.max(0, c[0][axis] * 0.886227 + c[1][axis] * 1.023328 - c[6][axis] * 0.247708 - c[8][axis] * 0.429043);
    this.skyColor.set(up('x'), up('y'), up('z'));
    this.skyLux = up('x') * 0.2126 + up('y') * 0.7152 + up('z') * 0.0722;
  }
}

const half = THREE.DataUtils.fromHalfFloat;
