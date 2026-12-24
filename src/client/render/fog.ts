import { luma } from './gpu.ts';
import { phaseM, clearSky, deckShare, skyMirror } from './sky.ts';
import { roofAt } from './surface.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, If, float, vec3, mix, smoothstep } = tsl;

/** Metres from the camera at which mist on the ground has half its weight. */
const CLEARING = 24;

/**
 * Mist on the ground. It has a surface at a fixed height, like a lake, so it is shallow where the land is high and deep by the river, and
 * there it is denser as well. The amount along a line has an exact answer, so a layer thinner than one step of any loop is still smooth.
 */
export const mistDepth = Fn(([dir, distance]: Node[]) => {
  const amount = float(0).toVar();
  If(environment.mist.x.greaterThan(0), () => {
    const { mist } = environment, from = frame.cameraPosition.y.sub(mist.y).div(mist.z).toConst(), rise = dir.y.mul(distance).div(mist.z).toConst();
    // Lines that run almost level take the value in the middle, because the exact form divides by nothing there.
    const flat = rise.abs().lessThan(0.02).toConst(), safe = flat.select(float(0.02), rise).toConst();
    for (const [lower, share] of [[float(0), 1], [mist.w.div(mist.z), 1.3]] as const) {
      const a = from.add(lower).toConst(), b = a.add(safe).toConst();
      const sum = (h: Node): Node => h.sub(h.greaterThan(20).select(h, h.min(20).exp().add(1).log()));
      const mean = flat.select(float(1).div(a.add(rise.mul(0.5)).clamp(-20, 20).exp().add(1)), sum(b).sub(sum(a)).div(safe));
      amount.addAssign(mean.mul(share));
    }
    // Close to the lens the air is clear, and the mist only begins to count some fifteen metres out. Standing in the middle of it one would
    // otherwise see everything, even the player's own dark back, through the same grey.
    amount.mulAssign(mist.x.mul(distance).mul(distance.div(distance.add(CLEARING))));
  });
  return amount.max(0);
}, { dir: 'vec3', distance: 'float', return: 'float' });

/** Fog thickness between the camera and a point `distance` metres away along `dir`. Thins out with height. */
export const fogDepth = (dir: Node, distance: Node): Node => {
  const rise = dir.y.mul(distance).div(environment.fogHeight).toConst();
  const start = frame.cameraPosition.y.sub(environment.fogBase).div(environment.fogHeight).max(-1).negate().exp();
  const slope = rise.abs().lessThan(1e-3).select(float(1), float(1).sub(rise.clamp(-60, 60).negate().exp()).div(rise));
  return environment.fogDensity.mul(start).mul(slope).add(environment.hazeDensity).mul(distance).add(mistDepth(dir, distance));
};

/** Fog thickness per metre at a point, without the mist on the ground. */
export const fogAt = (height: Node): Node => environment.fogDensity.mul(height.sub(environment.fogBase).div(environment.fogHeight).max(-1).negate().exp()).add(environment.hazeDensity);

/** Light that thick fog sends toward the camera, in nits, with `sun` the share of sun that gets in. */
export const fogGlow = (dir: Node, sun: Node, sky: Node = float(1)): Node => {
  // Under cloud the key light hangs overhead, but the glow still sits where the sun is.
  const veiled = environment.blur.div(0.3).toConst(), cosine = dir.dot(mix(environment.sunDirection, environment.solarDirection, veiled));
  const phase = phaseM(cosine, 0.74).mul(0.5).add(phaseM(cosine, 0.2).mul(0.35)).add(0.012);
  const flash = environment.flash.rgb.mul(environment.flash.w).mul(0.025);
  return environment.sunColor.mul(mix(phase, phase.mul(0.22).add(0.03), veiled)).mul(sun).add(environment.fogColor.add(flash).mul(sky));
};

/** Colour far things fade into. On clear days it matches the sky behind them. */
export const farGlow = (dir: Node, sun: Node): Node => {
  const level = vec3(dir.x, dir.y.max(0.02), dir.z).normalize();
  // Under a closed deck they fade into the cloud that hangs behind them, which is much darker than the clear sky above it.
  const behind = mix(clearSky(level), skyMirror(vec3(dir.x, dir.y.max(0.14), dir.z).normalize(), float(0.4)), environment.blur.div(0.3).max(deckShare));
  const glow = mix(fogGlow(dir, sun), behind, environment.fogSky.mul(smoothstep(0, 0.02, environment.sunDirection.y))).toConst();
  // Only the air around a low sun is gold. Turned away from it the haze is lit by the sky and goes blue grey.
  const away = smoothstep(0.96, 0.35, dir.dot(environment.sunDirection)).mul(environment.drama).mul(0.5);
  // Air right around it shines as the sky behind it does.
  const near = dir.dot(environment.sunDirection).oneMinus().max(0).mul(-16).exp().mul(0.42).mul(environment.drama);
  return mix(glow.add(environment.sunColor.mul(near).mul(sun)), vec3(0.86, 0.98, 1.2).mul(luma(glow)), away);
};

/** Metres along the view before it leaves the building the camera stands in. Fog stays outside. */
export const indoors = Fn(([dir, distance, noise]: Node[]) => {
  const start = float(0).toVar();
  If(environment.indoor.greaterThan(0.02), () => {
    const under = float(1).toVar();
    for (const reach of [1.4, 3.6, 8, 16, 32, 60]) {
      const t = noise.mul(0.5).add(0.75).mul(reach).min(distance).toConst(), p = frame.cameraPosition.add(dir.mul(t)).toConst();
      under.mulAssign(roofAt(p.xz).greaterThan(p.y.add(0.25)).select(1, 0));
      start.assign(mix(start, t, under));
    }
    start.mulAssign(environment.indoor.mul(0.94));
  });
  return start;
}, { dir: 'vec3', distance: 'float', noise: 'float', return: 'float' });

/** Fog over something transparent at a world position. `cover` is its alpha, or 0 for things that only add light. */
export const fogOver = (color: Node, position: Node, cover: Node): Node => {
  const toward = position.sub(frame.cameraPosition).toConst(), distance = toward.length().max(1e-3).toConst(), dir = toward.div(distance).toConst();
  const clear = fogDepth(dir, distance).sub(fogDepth(dir, indoors(dir, distance, float(0.5)))).negate().exp().toConst();
  return color.mul(clear).add(farGlow(dir, float(1)).mul(frame.exposure).mul(clear.oneMinus()).mul(cover));
};
