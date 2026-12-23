import { phaseM, clearSky, skyMirror } from './sky.ts';
import { roofAt } from './surface.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, If, float, vec3, mix, smoothstep } = tsl;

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
  // Under cloud the main light is only part of the sky, so it has no glare of its own.
  const veiled = environment.blur.div(0.3);
  return environment.sunColor.mul(mix(phase, 0.045, veiled)).mul(sun).add(environment.fogColor.add(flash).mul(sky));
};

/** Colour far things fade into. On clear days it matches the sky behind them. */
export const farGlow = (dir: Node, sun: Node): Node => {
  const level = vec3(dir.x, dir.y.max(0.02), dir.z).normalize();
  // Under a closed deck they fade into the cloud that hangs behind them, which is much darker than the clear sky above it.
  const behind = mix(clearSky(level), skyMirror(vec3(dir.x, dir.y.max(0.14), dir.z).normalize(), float(0.4)), environment.blur.div(0.3));
  return mix(fogGlow(dir, sun), behind, environment.fogSky.mul(smoothstep(0, 0.02, environment.sunDirection.y)));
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
