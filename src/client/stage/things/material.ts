import * as T from 'three/webgpu';
import { environment, moving, render, surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';

/** The width of a bolt of cloth, as in tent.ts. */
const BOLT = 0.72;

/**
 * One material for every thing. What it is made of comes with each vertex (make.ts), so nothing has to be looked up or
 * switched. The pattern sits on the thing and not in the world, and so it goes along when somebody carries it away.
 */
let made: T.MeshStandardNodeMaterial | undefined;
export const material = (): T.MeshStandardNodeMaterial => (made ??= surfaced(plain().m));

/** What all of them have: mottling, threads, wear. The parts are handed out, so that cloth can go on from there. */
function plain() {
  const { attribute, float, vec3, mix, smoothstep, normalView } = tsl;
  const m = new T.MeshStandardNodeMaterial(), own: Node = attribute('color', 'vec3'), under: Node = attribute('under', 'vec3'), finish: Node = attribute('finish', 'vec4'), grain: Node = attribute('grain', 'vec4'), feel: Node = attribute('feel', 'vec3');
  const broad: Node = surfaceNoise(grain.xy.mul(2.3)), close: Node = surfaceNoise(grain.xy.mul(13));
  const coarse: Node = broad.g.sub(0.5).add(broad.r.sub(0.5).mul(0.6)), fine: Node = close.b.sub(0.5).add(broad.b.sub(0.5).mul(0.6));
  // Threads three millimetres apart. Once they are smaller than a pixel they are gone, or they would crawl.
  const thread: Node = grain.xy.mul(2094), small: Node = smoothstep(0.9, 2.4, thread.x.fwidth().max(thread.y.fwidth())).oneMinus(), weave: Node = thread.x.sin().mul(thread.y.sin()).mul(grain.z).mul(small);
  const tone: Node = coarse.mul(feel.x).add(fine.mul(feel.y)).add(weave.mul(0.16)).add(1).max(0.15);
  const worn: Node = smoothstep(0.4, 0.62, feel.z.mul(0.72).add(close.g.sub(0.5).mul(0.75)).add(broad.b.sub(0.5).mul(0.25)));
  m.colorNode = mix(own, under, worn).mul(tone);
  m.roughnessNode = finish.x.add(coarse.mul(0.12)).add(fine.mul(0.22)).add(mix(float(0), mix(0.1, -0.08, finish.w), worn)).clamp(0.05, 1);
  m.metalnessNode = mix(finish.y, finish.w.mul(0.9), worn);
  m.emissiveNode = own.mul(finish.z);
  m.normalNode = normalView.add(vec3(close.r.sub(0.5).add(weave.mul(0.3)), close.g.sub(0.5).sub(weave.mul(0.3)), 0).mul(grain.w)).normalize();
  m.side = T.DoubleSide;
  return { m, own, grain, broad, close, worn };
}
const surfaced = (m: T.MeshStandardNodeMaterial): T.MeshStandardNodeMaterial => surface(m as never, { porosity: 0.5, puddles: 0 }) as unknown as T.MeshStandardNodeMaterial;

/**
 * The cloth of tents, one material for a whole camp: seams with their stitches, water that has crept up from the ground,
 * the lamp behind it and the shadow of whoever sits beside it. `air` says for each vertex how far the wind moves it, how
 * much light comes through, whose shadow it is, and 1 + how wet it is (0 is wood, rope and whatever else is no cloth).
 *
 * The wind costs a few sines for each corner and nothing on the processor: no buffer is written, no bone moves. What holds
 * the cloth does not move, and the far version has nothing that does.
 */
let sewn: T.MeshStandardNodeMaterial | undefined;
export function canvas(): T.MeshStandardNodeMaterial {
  if (sewn) return sewn;
  const { attribute, float, vec2, vec3, mix, smoothstep, step, positionGeometry, positionLocal, positionPrevious, positionView, positionWorld, normalLocal, normalGeometry, normalWorldGeometry, modelWorldMatrix, vec4, faceDirection, varying, Fn, If } = tsl;
  const { m, own, grain, broad, close, worn } = plain(), air: Node = attribute('air', 'vec4'), cloth: Node = step(0.5, air.w), at: Node = varying(positionGeometry), out: Node = varying(normalGeometry);
  // ---- The weave
  const cut: Node = grain.x.div(BOLT), width: Node = cut.add(0.5).floor(), off: Node = cut.sub(width).mul(BOLT), pixel: Node = grain.x.fwidth().max(1e-5);
  /** 1 on the band where two widths overlap, 22 mm. Thinner than a pixel it goes over into its share of one. */
  const band = (half: number): Node => smoothstep(float(half).add(pixel), float(half), off.abs()).mul(float(half * 2).div(pixel).min(1)).mul(cloth);
  const seam: Node = band(0.011), stitch: Node = smoothstep(0.0012, 0.0004, off.abs().sub(0.008).abs()).mul(step(0.35, grain.y.mul(100).fract())).mul(smoothstep(0.004, 0.0012, pixel)).mul(cloth);
  // No two bolts of linen are the same, and none is the same all along.
  const bolt: Node = width.floor().mul(12.9898).sin().mul(43758.5453).fract().sub(0.5), slub: Node = surfaceNoise(vec2(grain.x.mul(0.35), grain.y.mul(7))).g.sub(0.5);
  // Water creeps up in tongues, stands longest in the seams, and leaves a pale rim of dirt where it stopped.
  const creep: Node = air.w.sub(1).max(0).add(broad.g.sub(0.5).mul(0.55)).add(close.r.sub(0.5).mul(0.16)).add(seam.mul(0.14)), wet: Node = smoothstep(0.36, 0.52, creep).mul(cloth), rim: Node = smoothstep(0.3, 0.37, creep).mul(smoothstep(0.44, 0.37, creep)).mul(cloth);
  const change: Node = bolt.mul(0.16).add(slub.mul(0.2)).mul(cloth).add(1).mul(seam.mul(-0.1).add(1)).mul(stitch.mul(-0.4).add(1)).mul(rim.mul(0.1).add(1)).mul(mix(float(1), float(0.52), wet));
  m.colorNode = (m.colorNode as Node).mul(change);
  m.roughnessNode = (m.roughnessNode as Node).sub(wet.mul(0.3)).clamp(0.05, 1);
  // Folds that run down to where the cloth is held. They lean the surface along the width of the cloth.
  const px: Node = positionView.dFdx(), py: Node = positionView.dFdy(), gx: Node = grain.xy.dFdx(), gy: Node = grain.xy.dFdy(), turned: Node = gx.x.mul(gy.y).sub(gy.x.mul(gx.y)).sign(), across: Node = px.mul(gy.y).sub(py.mul(gx.y)).mul(turned).add(vec3(1e-7, 0, 0)).normalize();
  const drift: Node = surfaceNoise(vec2(grain.x.mul(1.1), grain.y.mul(0.22))).r.sub(0.5), fold: Node = grain.x.mul(34).add(drift.mul(16)).cos().add(grain.x.mul(71).sub(drift.mul(23)).cos().mul(0.5)).mul(grain.w.sub(0.1).max(0)).mul(smoothstep(0.09, 0.03, pixel)).mul(cloth);
  const edge: Node = off.div(0.011).clamp(-1.6, 1.6).mul(seam).mul(0.35);
  m.normalNode = (m.normalNode as Node).sub(across.mul(fold.mul(0.42).add(edge))).normalize();
  // ---- The wind. One slow breath and a flutter, different for every tent, along the way the cloth looks.
  const home: Node = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xz, own1: Node = home.dot(vec2(0.71, 1.13)).add(positionLocal.z.mul(1.1)).add(positionLocal.x.mul(0.6)), much: Node = environment.wind.length().mul(0.75).add(0.35).min(1.8);
  const moved = (time: Node): Node => normalLocal.mul(air.x.mul(much).mul(time.mul(1.25).add(own1).sin().add(time.mul(0.37).add(own1.mul(0.4)).sin().mul(0.7)).add(time.mul(3.9).add(own1.mul(2.7)).add(positionLocal.y.mul(3)).sin().mul(0.3))));
  m.positionNode = moving(positionLocal.add(moved(environment.time)), positionPrevious.add(moved(environment.timePrevious)));
  // ---- The lamp inside. It stands at LAMP (tent.ts), on the other side where the shadow is on the other side.
  m.emissiveNode = (m.emissiveNode as Node).add(Fn(() => {
    // Everything that reads the noise or measures a pixel comes first: a shader may not do that inside a branch.
    const light: Node = vec3(0).toVar(), sewing: Node = seam.toConst(), dirt: Node = worn.toConst(), passes: Node = air.y.mul(wet.mul(0.35).add(1)).mul(sewing.mul(-0.55).add(1)).mul(dirt.mul(-0.6).add(1)).mul(slub.mul(0.5).add(1)).mul(close.b.mul(0.3).add(0.85)).toConst();
    If(air.y.greaterThan(0.01), () => {
      const side: Node = air.z.lessThan(-0.5).select(-1, 1).toConst(), who: Node = air.z.abs().toConst(), lamp: Node = vec3(-0.5, 0.63, 0), p: Node = vec3(at.x.mul(side), at.y, at.z).toConst(), way: Node = p.sub(lamp).toConst();
      const square: Node = way.dot(way), cosine: Node = way.normalize().dot(vec3(out.x.mul(side), out.y, out.z).normalize()).abs(), dim: Node = float(1).toVar();
      /** How near the ray from the lamp comes to an egg at `c` with the half axes `r`. */
      const egg = (c: Node, r: readonly [number, number, number]): Node => { const from: Node = lamp.sub(c).div(vec3(...r)), d: Node = way.div(vec3(...r)), t: Node = from.dot(d).negate().div(d.dot(d)).clamp(0, 1); return smoothstep(0.86, 1.14, from.add(d.mul(t)).length()); };
      // A small flame is never still, and so no shadow is.
      const sway: Node = environment.time.mul(2.3).sin().mul(0.006).add(environment.time.mul(0.9).sin().mul(0.01));
      If(who.greaterThan(1.5), () => {
        // Somebody sits there, bends forward now and then, and drinks.
        const lean: Node = environment.time.mul(0.31).sin().mul(0.05).add(sway), sip: Node = smoothstep(0.55, 0.9, environment.time.mul(0.43).sin()), x = 0.56;
        dim.assign(egg(vec3(float(x).sub(lean), 1.2, 0.1), [0.095, 0.125, 0.105]).min(egg(vec3(float(x).sub(lean.mul(0.6)), 0.93, 0.1), [0.15, 0.17, 0.23])).min(egg(vec3(x, 0.63, 0.1), [0.17, 0.24, 0.19]))
          .min(egg(vec3(x - 0.2, 0.46, 0.1), [0.27, 0.09, 0.2])).min(egg(mix(vec3(x - 0.16, 0.74, -0.06), vec3(x - 0.13, 1.02, -0.04), sip), [0.15, 0.06, 0.06])).min(egg(mix(vec3(x - 0.33, 0.78, -0.05), vec3(x - 0.17, 1.17, 0.0), sip), [0.045, 0.06, 0.045])));
      }).ElseIf(who.greaterThan(0.5), () => {
        // A cloak on a stake with a hat on. It does not drink.
        dim.assign(egg(vec3(float(0.6).add(sway), 1.03, 0.12), [0.11, 0.09, 0.11]).min(egg(vec3(float(0.6).add(sway), 0.975, 0.12), [0.19, 0.022, 0.19])).min(egg(vec3(0.6, 0.72, 0.12), [0.21, 0.2, 0.23])).min(egg(vec3(0.6, 0.35, 0.12), [0.25, 0.42, 0.26])));
      });
      // Nothing gets past the keg it stands on.
      dim.mulAssign(smoothstep(-1.15, -0.75, way.y.div(way.xz.length().add(0.05))));
      const flame: Node = environment.time.mul(9.1).sin().mul(environment.time.mul(3.7).sin()).mul(0.07).add(1);
      // Wet cloth lets more through, a seam is four layers, and mud is mud. What comes through has the colour of the cloth twice.
      light.assign(own.mul(vec3(1, 0.66, 0.36)).mul(cosine.div(square.add(0.12))).mul(passes).mul(dim.mul(0.93).add(0.07)).mul(flame).mul(faceDirection.greaterThan(0).select(62, 20)));
    });
    // By day it is the other way round: from inside, the side the sun is on shines.
    If(faceDirection.lessThan(0).and(cloth.greaterThan(0.5)), () => {
      const n: Node = normalWorldGeometry.toConst(), facing: Node = n.dot(environment.sunDirection).max(0);
      If(facing.greaterThan(0.01), () => { const free: Node = render.sun ? render.sun.sunAtPoint(positionWorld.add(n.mul(0.25))) : float(1); light.addAssign(own.mul(environment.sunColor).mul(facing).mul(free).mul(sewing.mul(-0.5).add(1)).mul(dirt.mul(-0.6).add(1)).mul(0.07)); });
    });
    return light;
  })());
  return (sewn = surfaced(m));
}
