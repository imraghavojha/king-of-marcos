import { phaseM, clearSky } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { float, vec3, mix, smoothstep } = tsl;

/** Fog thickness between the camera and a point `distance` metres away along `dir`. Thins out with height. */
export const fogDepth = (dir: Node, distance: Node): Node => {
  const rise = dir.y.mul(distance).div(environment.fogHeight).toConst();
  const start = frame.cameraPosition.y.sub(environment.fogBase).div(environment.fogHeight).max(-1).negate().exp();
  const slope = rise.abs().lessThan(1e-3).select(float(1), float(1).sub(rise.clamp(-60, 60).negate().exp()).div(rise));
  return environment.fogDensity.mul(start).mul(slope).add(environment.hazeDensity).mul(distance);
};

/** Fog thickness per metre at a point. */
export const fogAt = (height: Node): Node => environment.fogDensity.mul(height.sub(environment.fogBase).div(environment.fogHeight).max(-1).negate().exp()).add(environment.hazeDensity);

/** Light that thick fog sends toward the camera, in nits, with `sun` the share of sun that gets in. */
export const fogGlow = (dir: Node, sun: Node, sky: Node = float(1)): Node => {
  const cosine = dir.dot(environment.sunDirection);
  const phase = phaseM(cosine, 0.74).mul(0.5).add(phaseM(cosine, 0.2).mul(0.35)).add(0.012);
  const flash = environment.flash.rgb.mul(environment.flash.w).mul(0.15);
  return environment.sunColor.mul(phase).mul(sun).add(environment.fogColor.add(flash).mul(sky));
};

/** Colour far things fade into. On clear days it matches the sky behind them. */
export const farGlow = (dir: Node, sun: Node): Node => {
  const level = vec3(dir.x, dir.y.max(0.02), dir.z).normalize();
  return mix(fogGlow(dir, sun), clearSky(level), environment.fogSky.mul(smoothstep(0, 0.02, environment.sunDirection.y)));
};

/** Fog over something transparent at a world position. `cover` is its alpha, or 0 for things that only add light. */
export const fogOver = (color: Node, position: Node, cover: Node): Node => {
  const toward = position.sub(frame.cameraPosition).toConst(), distance = toward.length().max(1e-3).toConst(), dir = toward.div(distance).toConst();
  const clear = fogDepth(dir, distance).negate().exp().toConst();
  return color.mul(clear).add(farGlow(dir, float(1)).mul(frame.exposure).mul(clear.oneMinus()).mul(cover));
};
