import * as THREE from 'three/webgpu';
import { pixelNoise } from './gpu.ts';
import { surfaceNoise } from './noise.ts';
import type { Cover } from './shadows.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, If, property, float, vec2, vec3, mix, smoothstep, diffuseColor, materialRoughness, materialMetalness, normalWorldGeometry, positionWorld, cameraViewMatrix, normalMap, negateOnBackSide, positionPrevious } = tsl;

export interface SurfaceOptions {
  /** How much water soaks in. 0 metal and glass, 0.4 paint, 0.8 stone and asphalt, 1 soil and cloth. */
  porosity?: number;
  /** Height of this spot in the material, 0 low to 1 high. */
  height?: Node;
  puddles?: number; snow?: number;
  /** 0 to 1: how readily water stands in the low places of the material itself, such as footprints in mud. */
  seep?: number | Node;
  /** Where water runs on purpose. x: 0 to 1, how far this replaces the usual noise. y: how low the place is, 0 dry to 1 deep. */
  basin?: Node;
  dirt?: number | Node; soot?: number | Node; blood?: number | Node;
  /** Never rained or snowed on. */
  sheltered?: boolean;
}

let cover: Cover | null = null;
export const useCover = (value: Cover): void => { cover = value; };
/**
 * 0 where a roof keeps the light of a lamp outside away from a point under it. The map of heights answers that for every lamp, also the many
 * that have no shadow map. A lamp in the same room gets through, and so does one that shines in sideways past the edge of the roof.
 */
export const underRoof = (position: Node, direction: Node, distance: Node): Node => {
  if (!cover) return float(1);
  const { heightAt } = cover;
  return Fn(() => {
    const free = float(1).toVar(), out = float(0).toVar();
    If(heightAt(position.xz).greaterThan(position.y.add(0.5)), () => {
      for (const share of [0.04, 0.12, 0.25, 0.45, 0.7, 1]) {
        const at = position.add(direction.mul(distance.mul(share))).toConst(), top = heightAt(at.xz).toConst();
        // The first place where the ray stands above whatever is there: it came through a roof, or out past its edge with only the ground below.
        If(out.lessThan(0.5).and(at.y.greaterThan(top)), () => { out.assign(1); free.assign(top.greaterThan(position.y.add(0.5)).select(0, 1)); });
      }
    });
    return free;
  })();
};
/** Height of the highest thing over a spot, in metres. */
export const roofAt = (xz: Node): Node => Fn(() => cover ? cover.heightAt(xz) : float(-1e4))();
/** 1 under open sky, 0 under any roof. */
export const skyOpen = (position: Node): Node => Fn(({}: Node, { shaderStage }: Node) => cover ? cover.open(position, shaderStage === 'fragment' ? pixelNoise() : float(0.3)) : float(1))();

/** x wet, y puddle, z snow. */
const state: Node = property('vec3', 'kmSurface');
/** x dirt, y soot, z blood. */
const grime: Node = property('vec3', 'kmGrime');

/** Rings from raindrops, as a tilt of the water surface. */
const rings = Fn(([at]: Node[]) => {
  const tilt = vec2(0).toVar();
  for (const [scale, offset] of [[2.1, 0], [3.4, 7.3]] as const) {
    const p = at.mul(scale).add(offset).toConst(), cell = p.floor().toConst();
    const h = vec3(cell.dot(vec2(127.1, 311.7)), cell.dot(vec2(269.5, 183.3)), cell.dot(vec2(419.2, 371.9))).sin().mul(43758.5453).fract().toConst();
    const age = frame.time.mul(1.25).add(h.z).fract().toConst();
    const off = p.fract().sub(h.xy.mul(0.4).add(0.3)).toConst(), far = off.length().max(1e-3).toConst();
    const wave = far.sub(age.mul(0.42)).mul(46).sin().mul(smoothstep(0.075, 0, far.sub(age.mul(0.42)).abs())).mul(age.oneMinus().pow(2));
    tilt.addAssign(off.div(far).mul(wave));
  }
  return tilt;
}, { at: 'vec2', return: 'vec2' });

const asNode = (value: number | Node | undefined): Node => typeof value === 'object' ? float(value) : float(value ?? 0);

/** Adds rain, puddles, snow, dirt, soot and blood on top of whatever the material already looks like. */
export function surface<M extends THREE.MeshStandardNodeMaterial>(material: M, options: SurfaceOptions = {}): M {
  const { porosity = 0.8, puddles = 1, snow = 1, sheltered = false } = options;
  const self = material as unknown as Record<string, Node> & { constructor: { prototype: Record<string, Node> } };
  const base = self.constructor.prototype;
  const height: Node = options.height ?? float(0.5);
  const hasGrime = options.dirt !== undefined || options.soot !== undefined || options.blood !== undefined;

  const rough = material.roughnessNode, metal = material.metalnessNode, normal = material.normalNode;

  self.setupDiffuseColor = function (this: Node, builder: Node): void {
    base.setupDiffuseColor.call(this, builder);
    Fn(() => {
      const up = negateOnBackSide(normalWorldGeometry).y.toConst(), p = positionWorld.toConst();
      const plan = mix(vec2(p.x.add(p.z), p.y), p.xz, smoothstep(0.35, 0.7, up.abs())).toConst();
      // Only grime and settled snow use this pattern. On clean surfaces
      // let the uniform snow branch own the texture read.
      const noise = surfaceNoise(plan.mul(0.13));
      const pattern = hasGrime ? noise.toConst() : noise;
      state.assign(vec3(0)); grime.assign(vec3(0));
      const color = diffuseColor.rgb.toVar();
      if (hasGrime) {
        const close = surfaceNoise(plan.mul(0.9)).toConst(), blotch = pattern.r.mul(0.55).add(close.g.mul(0.45)).toConst();
        const patchy = (amount: Node, soft: number): Node => smoothstep(amount.oneMinus().sub(soft), amount.oneMinus().add(soft), blotch.mul(0.8).add(height.oneMinus().mul(0.2))).mul(amount.greaterThan(0.001).select(1, 0));
        const dirt = patchy(asNode(options.dirt), 0.3).toConst(), soot = patchy(asNode(options.soot), 0.4).toConst(), blood = patchy(asNode(options.blood).mul(0.8), 0.06).toConst();
        color.assign(mix(color, vec3(0.115, 0.082, 0.052).mul(close.b.mul(0.5).add(0.75)), dirt.mul(0.86)));
        color.assign(mix(color, color.mul(0.1).add(0.006), soot.mul(0.92)));
        color.assign(mix(color, vec3(0.115, 0.0045, 0.0035).mul(close.r.mul(0.7).add(0.55)), blood.mul(0.94)));
        grime.assign(vec3(dirt, soot, blood));
      }
      if (!sheltered) If(environment.wetness.add(environment.snow).greaterThan(0.004), () => {
        const sky = (cover ? cover.open(p, pixelNoise()) : float(1)).toConst();
        // Somebody under the edge of a roof has half of these looks outside. On walls that is right. A floor was wet and shining half a metre into the room.
        const open = (cover ? mix(sky, smoothstep(cover.brink, 1, sky), smoothstep(0.7, 0.93, up)) : sky).toConst();
        const flat = smoothstep(0.93, 0.995, up).toConst();
        // Walls get wet from the top and in streaks, ground gets wet evenly.
        const exposed = float(1).toVar();
        If(up.lessThan(0.7), () => {
          const streak = surfaceNoise(vec2(p.x.add(p.z).mul(0.9), p.y.mul(0.07))).a;
          exposed.assign(mix(streak.mul(0.55).add(0.25).add(up.max(0).mul(0.4)), 1, smoothstep(0.2, 0.7, up)));
        });
        // The first water already turns level ground dark. More of it only makes puddles.
        const amount = environment.wetness.mul(mix(1, environment.wetness.mul(-0.5).add(1.5), flat));
        const wet = amount.mul(open.mul(0.93).add(0.07)).mul(exposed).clamp().toVar();
        const pool = float(0).toVar();
        if (puddles > 0 && cover) If(flat.greaterThan(0).and(environment.wetness.greaterThan(0.15)), () => {
          const away = p.sub(frame.cameraPosition).length().toConst(), hollow = float(0).toVar();
          If(away.lessThan(60), () => { hollow.assign(cover!.hollow(p, pixelNoise()).mul(smoothstep(60, 45, away))); });
          const wild = surfaceNoise(p.xz.mul(0.043)).r.mul(0.62).add(surfaceNoise(p.xz.mul(0.21)).r.mul(0.3)).add(height.oneMinus().mul(0.22)).add(hollow.mul(2.6)).toConst();
          const basin = options.basin?.toConst(), low = basin ? mix(wild, basin.y.add(wild.sub(0.57).mul(0.6)), basin.x).toConst() : wild;
          const level = environment.wetness.mul(-0.34).add(0.87);
          pool.assign(smoothstep(level, level.add(0.09), low).mul(flat).mul(open).mul(puddles));
          // Around a puddle the ground is soaked through. Higher places dry first, which leaves pale and dark patches.
          const dry = smoothstep(level.sub(0.3), level.sub(0.06), low).oneMinus().mul(environment.rain.min(1).oneMinus()).mul(0.6);
          wet.mulAssign(dry.mul(flat).oneMinus());
          wet.assign(wet.max(smoothstep(level.sub(0.12), level, low).mul(flat).mul(open).mul(puddles)));
          if (options.seep !== undefined) {
            // Water stands in the dips of the material. Far away they are smaller than a pixel, so there it fades into plain wetness.
            const line = environment.wetness.mul(0.2).add(0.12);
            pool.assign(pool.max(smoothstep(line.add(0.1), line.sub(0.06), height).mul(asNode(options.seep)).mul(flat).mul(open).mul(smoothstep(70, 25, away)).mul(0.85)));
          }
        });
        // On the bed of a lake there are no puddles, and nothing shines with rain.
        const dryAbove = smoothstep(environment.bed.sub(0.1), environment.bed, p.y).toConst(); wet.mulAssign(dryAbove); pool.mulAssign(dryAbove);
        color.mulAssign(mix(1, float(1).sub(0.56 * porosity), wet)); 
        color.assign(mix(color, color.mul(vec3(0.52, 0.5, 0.46)), pool.mul(0.8)));
        const white = float(0).toVar();
        if (snow !== 0) If(environment.snow.greaterThan(0.004), () => {
          const lies = smoothstep(0.42, 0.78, up.add(pattern.g.sub(0.5).mul(0.35)));
          const drift = surfaceNoise(p.xz.mul(0.047)).r.mul(0.45).add(surfaceNoise(p.xz.mul(0.31)).g.mul(0.35)).add(surfaceNoise(p.xz.mul(2.7)).b.mul(0.2));
          const cold = environment.snow.mul(1.25).sub(drift.mul(1.05)).sub(height.mul(-0.22)).sub(0.1).toConst();
          white.assign(smoothstep(0, 0.2, cold).mul(lies).mul(open).mul(snow).mul(pool.oneMinus()));
          color.assign(mix(color, vec3(0.74, 0.78, 0.84).mul(surfaceNoise(p.xz.mul(2.3)).b.mul(0.16).add(0.88)), white));
        });
        state.assign(vec3(wet.mul(white.oneMinus()), pool, white));
      });
      diffuseColor.rgb.assign(color);
    }, 'void')();
  };
  material.roughnessNode = Fn(() => {
    const own = float(rough ?? materialRoughness).toVar();
    own.assign(mix(own, 0.92, grime.x.max(grime.y).mul(0.9)));
    own.assign(mix(own, 0.3, grime.z.mul(0.85)));
    own.assign(mix(own, own.mul(0.42).add(0.05), state.x));
    own.assign(mix(own, 0.035, state.y));
    return mix(own, 0.82, state.z);
  })() as typeof material.roughnessNode;
  material.metalnessNode = float(metal ?? materialMetalness).mul(grime.x.max(grime.y).max(grime.z).max(state.z).oneMinus()) as typeof material.metalnessNode;
  material.normalNode = Fn(() => {
    const own = (normal ?? (material.normalMap ? normalMap(tsl.materialReference('normalMap', 'texture'), tsl.materialReference('normalScale', 'vec2')) : tsl.normalView)).toVar();
    if (!sheltered && (puddles > 0 || snow !== 0)) If(state.y.add(state.z).greaterThan(0.001), () => {
      const drops = rings(positionWorld.xz).mul(environment.rain).mul(0.3);
      const ripple = surfaceNoise(positionWorld.xz.mul(0.8).add(environment.wind.xz.mul(frame.time.mul(0.03)))).rg.sub(0.5).mul(0.02);
      const water = cameraViewMatrix.transformDirection(vec3(drops.x.add(ripple.x), 1, drops.y.add(ripple.y)).normalize());
      own.assign(mix(own, water, state.y).normalize());
      own.assign(mix(own, tsl.normalView, state.z.mul(0.75)).normalize());
    });
    return own;
  })() as typeof material.normalNode;

  const key = [porosity, puddles, snow, sheltered, options.height, options.dirt, options.soot, options.blood, options.seep, options.basin].map((v) => typeof v === 'object' && v ? (v as Node).getCacheKey(true) : String(v)).join();
  self.customProgramCacheKey = function (this: Node): string { return `${base.customProgramCacheKey.call(this)}|${key}`; };
  // A copy keeps the very same nodes. Wrapping it again would make new ones, and three.js would then write its shader anew for every copy.
  const share = (own: Node): Node => {
    own.setupDiffuseColor = self.setupDiffuseColor; own.customProgramCacheKey = self.customProgramCacheKey;
    own.clone = function (this: Node): Node { return share(base.clone.call(this)); };
    return own;
  };
  self.clone = function (this: Node): Node { return share(base.clone.call(this)); };
  return material;
}

/** For vertex shaders that animate: tells the antialiasing and motion blur where each point was last frame. */
export const moving = (current: Node, previous: Node): Node => {
  const node = Fn(() => { positionPrevious.assign(previous); return current; }, 'vec3')();
  node.isMoving = true;
  return node;
};
