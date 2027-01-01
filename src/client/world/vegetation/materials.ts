import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { outside } from '../inside.ts';

// The node language's published types reject most real shader code, so shaders here are written untyped.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Node = any;
export const T = TSL as Node;
const { Fn, If, attribute, cameraViewMatrix, clamp, cos, cross, dFdx, dFdy, dot, exp, float, floor, fract, instanceIndex, int, ivec2, length, max, min, mix, normalize, positionPrevious, positionView, positionViewDirection, pow, screenCoordinate, select, sin, smoothstep, sqrt, step, texture, textureLoad, time, uniform, varyingProperty, vec2, vec3, vec4 } = T;

/** Values every plant shader reads. Set once per frame from ctx.environment. */
export const shared = {
  wind: uniform(new THREE.Vector3(1, 0, 0.3)), gust: uniform(0), wet: uniform(0), snow: uniform(0), eye: uniform(new THREE.Vector3()),
  /** Size of one pixel at 1 m, for keeping twigs at least a pixel wide. */
  pixel: uniform(0.001), clock: uniform(0), clockBefore: uniform(0), jitter: uniform(0),
  /**
   * The clock for the camera that is drawing. The sun's shadow maps keep plants from one redrawing to the next, up to half a minute, or a tenth of a second
   * in a moving car. With the real time in it their shadows jumped to another pose of the wind at every redrawing, so there it stands still.
   */
  pose: uniform(0),
  /** A reach without water, from the snapshot's flood: first z, last z, where the water has got to, 1 if there is one. River plants lie down there. */
  dry: uniform(new THREE.Vector4()),
};

shared.pose.onRenderUpdate(({ camera }: Node) => (camera?.isOrthographicCamera ? 0 : shared.clock.value));
/** The antialiasing believes a vertex shader's own word on where a point was last frame only with this mark, see Motion in render/screen.ts. */
export const sways = (position: Node): Node => { position.isMoving = true; return position; };

/** Slowly rolling gusts that travel with the wind. Returns 0..1. */
export const gustAt = Fn(([p, t]: Node) => {
  const speed = length(shared.wind.xz).add(0.001), d = shared.wind.xz.div(speed), a = dot(p.xz, d), b = dot(p.xz, vec2(d.y.negate(), d.x)), move = t.mul(min(speed.mul(1.4).add(3), 16));
  const w = sin(a.sub(move).mul(0.061)).mul(0.5).add(sin(a.mul(0.6).add(b.mul(0.45)).sub(move.mul(0.83)).mul(0.13)).mul(0.3)).add(sin(b.mul(0.9).add(a.mul(0.3)).sub(move.mul(0.6)).mul(0.047)).mul(0.35));
  return clamp(w.mul(0.45).add(0.5), 0, 1);
});
/** 0 calm, about 0.35 in a breeze, near 1 in a storm. */
export const force = Fn(() => float(1).sub(exp(length(shared.wind.xz).mul(-0.13))));

/** 1 below `from`, 0 above `to`. The shading language leaves smoothstep with swapped edges undefined, and some compilers return garbage for it. */
export const fall = (from: Node, to: Node, x: Node) => float(1).sub(smoothstep(from, to, x));
export const noise = Fn(([p]: Node) => fract(fract(dot(p, vec2(0.06711056, 0.00583715))).mul(52.9829189)));
export const dither = () => noise(screenCoordinate.xy.add(shared.jitter));
/** Fade above zero keeps that share of pixels. Below zero keeps exactly the pixels the other level leaves out. */
export const fadeKeeps = (fade: Node) => { const h = dither(); return select(fade.greaterThanEqual(0), h.lessThan(fade), h.greaterThanEqual(fade.negate())); };

export const v = {
  normal: varyingProperty('vec3', 'vPlantNormal'), uv: varyingProperty('vec2', 'vPlantUv'), layer: varyingProperty('float', 'vPlantLayer'),
  /** ao, fade, seed, coverage */
  misc: varyingProperty('vec4', 'vPlantMisc'),
  /** height above ground, burnt, leaf glow, spare */
  more: varyingProperty('vec4', 'vPlantMore'),
};

/** The seed of a plant carries two small numbers in its whole part: how far a crown leans out from its trunk, or how a patch lies on a slope. */
export const seedOf = (packed: Node) => fract(packed);
export const leanOf = (packed: Node) => { const b = floor(packed.div(64)), a = floor(packed).sub(b.mul(64)); return vec2(a, b).sub(32).div(32); };
/** Nothing up to the head of a man, then more and more: trunks stay put and crowns reach out over the street. In the simulation a trunk stands upright (shared/trunks.ts), and
 * bent from the foot it was drawn 0.27 m beside itself at the height of a head: people and cars stood in it. From six metres on the crown is where it was, to within 0.15 m. */
export const leanAt = (y: Node) => { const h = max(y.sub(1.9), 0); return h.mul(h).div(h.add(0.5)); };
/** Picture numbers, in the order of textures.py. */
const among = (layer: Node, list: number[]) => list.map((n) => layer.equal(n)).reduce((a, b) => a.or(b));
const TWIGS = [5, 6, 7, 9, 21], OPAQUE = [15, 29, 30, 31, 33], RICE = 28;

export const rotateY = (p: Node, a: Node) => { const c = cos(a), s = sin(a); return vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s))); };
const rotateAxis = (p: Node, k: Node, a: Node) => { const c = cos(a), s = sin(a); return p.mul(c).add(cross(k, p).mul(s)).add(k.mul(dot(k, p)).mul(float(1).sub(c))); };

/** Moves one plant vertex: scale, twig width, damage, wind. Same maths for every mesh level, so levels line up. */
export function plantPosition(kind: 'bark' | 'leaf', damage: THREE.DataTexture): Node {
  return Fn((_: Node, builder: Node) => {
    const place = attribute('place', 'vec4'), form = attribute('form', 'vec4'), extra = attribute('extra', 'vec2');
    const shape = attribute('shape', 'vec4'), info = attribute('info', 'vec4'), girth = attribute('girth', 'float');
    const scale = vec3(form.x, form.y, form.x), n = normalize(shape.xyz.div(scale)).toVar(), p = attribute('position', 'vec3').mul(scale).toVar();
    // Lift the crown above the walk, allowing for rain and the cross slope.
    // Stretch only the first half metre of trunk. The crown tapers to its old tip.
    If(form.w.greaterThan(0), () => {
      const y = max(p.y, 0).toConst(), rise = float(1).sub(y.mul(form.w)).max(0).mul(2.95);
      p.y.assign(kind === 'leaf' ? y.add(rise) : p.y.add(rise.mul(clamp(y.mul(2), 0, 1))));
    });
    const cover = float(1).toVar(), limb = info.y.mul(255).add(0.5).floor(), phase = info.w, flex = shape.w;
    const slot = int(extra.x), burnt = float(0).toVar();
    const root = place.xyz, distance = length(root.add(p).sub(shared.eye));
    if (kind === 'bark') {
      // A crown stretched wide does not make its limbs fat, and a low tree has no trunk like a grown one: behind the point of `extra.x`, see slim().
      const limbs = sqrt(form.x.mul(form.y)).min(form.x.mul(fract(extra.x).div(0.999))).toConst(); p.addAssign(n.mul(girth.mul(limbs.sub(form.x))));
      // A twig thinner than a pixel is drawn one pixel wide and made partly see-through instead, which stops it flickering.
      const r = girth.mul(limbs), least = distance.mul(shared.pixel).mul(0.5), wide = max(r, least); If(girth.greaterThan(0), () => { p.addAssign(n.mul(wide.sub(r))); cover.assign(clamp(r.div(least).mul(1.25), 0.3, 1)); });
    }
    const p0 = rotateY(p, place.w).toVar(), n0 = rotateY(n, place.w).toVar(), still = float(1).toVar(), lean = leanOf(form.z).toConst(), picture = info.x.mul(255).add(0.5).floor().sub(16).toConst();
    if (kind === 'leaf') { const lying = picture.greaterThanEqual(29).or(picture.equal(15)); p0.addAssign(select(lying, vec3(0, p0.x.mul(lean.x).add(p0.z.mul(lean.y)), 0), vec3(lean.x, 0, lean.y).mul(leanAt(p0.y)))); n0.assign(normalize(n0.sub(select(lying, vec3(lean.x, 0, lean.y), vec3(0))))); }
    else p0.addAssign(vec3(lean.x, 0, lean.y).mul(leanAt(p0.y)));
    If(slot.greaterThan(0), () => {
      const a = textureLoad(damage, ivec2(slot, int(0))), b = textureLoad(damage, ivec2(slot, int(1))), c = textureLoad(damage, ivec2(slot, int(2))), d = textureLoad(damage, ivec2(slot, int(3)));
      const mode = c.w, word = select(limb.lessThan(16), b.x, b.y), bit = floor(word.div(pow(float(2), limb.mod(16)))).mod(2), only = mode.equal(1);
      const hidden = select(only, bit.lessThan(0.5), bit.greaterThan(0.5)).or(kind === 'leaf' ? phase.lessThan(b.z) : float(0).greaterThan(1));
      burnt.assign(b.w);
      const upper = p.y.greaterThan(a.x).or(limb.greaterThan(0).and(length(p.xz).greaterThan(0.8)));
      const stump = mode.equal(2);
      If(only.not().and(limb.lessThan(0.5)).and(a.x.greaterThan(0)), () => { p0.y.assign(select(stump, min(p0.y, a.x), max(p0.y, a.x))); });
      const gone = hidden.or(stump.and(upper).and(limb.greaterThan(0)));
      const axis = vec3(cos(a.z), 0, sin(a.z).negate()), moves = stump.not();
      const turned = rotateAxis(p0.sub(d.xyz), axis, a.y).add(d.xyz).add(c.xyz);
      p0.assign(select(gone, d.xyz.add(c.xyz), select(moves, turned, p0))); n0.assign(select(moves, rotateAxis(n0, axis, a.y), n0)); still.assign(d.w);
    });
    const bare = kind === 'leaf' ? select(picture.equal(RICE).and(root.z.greaterThan(shared.dry.x)).and(root.z.lessThan(shared.dry.y)).and(root.z.greaterThan(shared.dry.z)), shared.dry.w, 0).toConst() : float(0);
    if (kind === 'leaf') { p0.mulAssign(float(1).sub(bare)); burnt.assign(max(burnt, bare.mul(0.42))); }
    const sway = (t: Node) => {
      const f = force(), g = gustAt(root, t), h = clamp(p0.y, 0, 40), dir = normalize(vec3(shared.wind.x, 0, shared.wind.z).add(vec3(0.0001, 0, 0))), push = f.mul(g.mul(0.8).add(0.25));
      const slow = sin(t.mul(1.25).add(fract(form.z).mul(40))).mul(0.35).add(g), trunk = dir.mul(h.mul(h).mul(0.0011).mul(push).mul(slow));
      const branch = sin(t.mul(mix(1.9, 3.1, phase)).add(limb.mul(1.7)).add(phase.mul(5))), limbMove = dir.mul(branch.mul(0.6).add(0.5)).add(vec3(0, branch.mul(0.55), 0)).mul(flex.mul(flex)).mul(push).mul(0.42);
      const flutter = kind === 'leaf' ? n0.mul(sin(t.mul(9).add(phase.mul(50)).add(p0.x.mul(2))).mul(flex).mul(push).mul(0.075)) : vec3(0);
      const stream = kind === 'leaf' ? vec3(sin(t.mul(1.7).add(p0.z.mul(1.9)).add(phase.mul(40))), sin(t.mul(1.2).add(p0.x.mul(2.3)).add(phase.mul(23))).mul(0.45), 0).mul(flex.mul(flex)).mul(0.24).mul(float(1).sub(bare)) : vec3(0); // river plants move with the current, not the wind
      return p0.add(select(kind === 'leaf' ? picture.equal(RICE) : T.bool(false), stream, trunk.add(limbMove).add(flutter).mul(still))).add(root);
    };
    if (kind === 'leaf') p0.addAssign(vec3(0, shared.wet.mul(0.10).add(shared.snow.mul(0.14)).mul(flex.mul(flex)).negate(), 0)); // rain and snow weigh the sprays down
    v.normal.assign(n0); v.uv.assign(attribute('coord', 'vec2').mul(16)); v.layer.assign(info.x.mul(255).add(0.5).floor());
    v.misc.assign(vec4(info.z, extra.y, fract(form.z), cover)); v.more.assign(vec4(p0.y, burnt, kind === 'leaf' ? 1 : 0, phase));
    if (builder.needsPreviousData()) positionPrevious.assign(sway(shared.clockBefore));
    return sway(shared.pose);
  })();
}

/** Diffuse light with light showing through leaves, plus a cheap highlight when wet. Works with any scene light. */
class PlantLighting extends (THREE as Node).PhongLightingModel {
  through: Node; gloss: Node; albedo: Node;
  constructor(through: Node, gloss: Node, albedo: Node) { super(false); this.through = through; this.gloss = gloss; this.albedo = albedo; }
  direct({ lightDirection, lightColor, reflectedLight }: Node) {
    const n = T.normalView, nl = dot(n, lightDirection), facing = clamp(dot(positionViewDirection, lightDirection.negate())), wrap = this.through.mul(0.35);
    const front = clamp(nl.add(wrap).div(wrap.add(1))), back = clamp(nl.negate().mul(0.6).add(0.4)).mul(facing.mul(facing).mul(1.3).add(0.3)).mul(this.through);
    const glow = this.albedo.mul(vec3(1.25, 1.2, 0.55));
    reflectedLight.directDiffuse.addAssign(this.albedo.mul(front).add(glow.mul(back)).mul(lightColor).mul(1 / Math.PI));
    const h = normalize(lightDirection.add(positionViewDirection)); reflectedLight.directSpecular.addAssign(lightColor.mul(pow(clamp(dot(n, h)), 28)).mul(this.gloss).mul(clamp(nl)));
  }
}

export class PlantMaterial extends (THREE as Node).MeshStandardNodeMaterial {
  through: Node = float(0); gloss: Node = float(0);
  constructor() { super(); this.side = THREE.DoubleSide; this.shadowSide = THREE.DoubleSide; this.facing(vec3(0, 1, 0)); }
  /** Which way the renderer should think a surface faces when it looks up shadow and open sky. Leaves and grass blades are lit from both sides, so they count as facing up. */
  facing(normal: Node): void { this.contextNode = T.context({ worldNormal: normal }); }
  setupLightingModel() { return new PlantLighting(this.through, this.gloss, T.diffuseColor.rgb); }
}

/** The renderer's shared calls, when that module is part of the build. Plants work without it. */
const found = Object.values((import.meta as Node).glob('../../render/api.ts')) as (() => Promise<Node>)[];
export const renderApi: Promise<Node | null> = found.length ? found[0]().catch(() => null) : Promise.resolve(null);

const land = Object.values((import.meta as Node).glob('../terrain/index.ts')) as (() => Promise<Node>)[];
export const terrainApi: Promise<Node | null> = land.length ? land[0]().catch(() => null) : Promise.resolve(null);

/** Snow, rain and burning, applied the same way to meshes and impostors. */
export const weathered = Fn(([base, up, height, burnt, shade]: Node) => {
  const wet = base.mul(mix(float(1), float(0.62), shared.wet.mul(0.9))), char = mix(wet, vec3(0.012, 0.011, 0.010), clamp(burnt));
  // A dusting: only on what faces up, and patchy, so branches and leaves still show through.
  const patch = fract(dot(floor(base.mul(400)), vec3(0.37, 0.71, 0.13))).mul(0.3), lies = smoothstep(0.55, 1.05, up.add(patch).add(shared.snow.mul(0.12))).mul(shared.snow).mul(float(1).sub(clamp(burnt))).mul(clamp(shade.mul(1.6).sub(0.5)));
  return mix(char, vec3(0.80, 0.83, 0.88), lies.mul(0.8));
});
/** Small differences between neighbouring trees: brighter, darker, warmer, greyer. */
export const tintOf = (seed: Node) => vec3(fract(seed.mul(7.13)).mul(0.24).add(0.88), fract(seed.mul(3.71)).mul(0.14).add(0.93), fract(seed.mul(11.9)).mul(0.22).add(0.88)).mul(fract(seed.mul(5.3)).mul(0.34).add(0.83));

export interface Textures { foliage: THREE.Texture; foliageNormal: THREE.Texture | null; bark: THREE.Texture; barkNormal: THREE.Texture | null }

/** And no branch reaches into a room that travels. */
const keeps = (n: Node): Node => { const free = outside(); return free ? n.and(free) : n; };
export function plantMaterial(kind: 'bark' | 'leaf', tex: Textures, damage: THREE.DataTexture): Node {
  const m: Node = new PlantMaterial(), toView = (n: Node) => normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);
  m.positionNode = sways(plantPosition(kind, damage));
  const ao = v.misc.x, fade = v.misc.y, seed = v.misc.z;
  if (kind === 'leaf') {
    const layer = int(v.layer.sub(16).add(0.5)), t = texture(tex.foliage, v.uv).depth(layer).bias(-0.8), twig = among(layer, TWIGS); // Texels per pixel. Up close leaves have hard edges; once several share a pixel they become a fine dither, so crowns get ragged outlines.
    const tight = max(length(dFdx(v.uv)), length(dFdy(v.uv))).mul((tex.foliage.image as { width: number }).width), soft = max(select(twig, 0.35, 0), smoothstep(0.7, 2.6, tight)), grain = noise(screenCoordinate.xy.add(vec2(v.more.w.mul(97).floor(), v.more.w.mul(1021).floor().mod(89))).add(5).add(shared.jitter.mul(1.3)));
    // Up close the outline is one pixel of dither, which the temporal filter turns into a clean edge. Far off, partial cover does the same for whole leaves.
    const edge = clamp(t.a.sub(0.4).div(max(T.fwidth(t.a), 0.02)).add(0.5)), far = select(twig, smoothstep(0.07, 0.62, t.a.mul(1.2)), clamp(t.a.mul(1.7).sub(0.30))), cut = mix(edge, far, soft).greaterThan(grain.mul(0.86).add(0.08));
    m.maskNode = keeps(cut.and(fadeKeeps(fade))); m.maskShadowNode = t.a.greaterThan(select(twig, 0.28, 0.4));
    m.colorNode = vec4(weathered(t.rgb.mul(tintOf(seed)), normalize(v.normal).y.mul(0.6).add(0.25), v.more.x, v.more.y, ao).mul(ao.mul(0.4).add(0.6)), 1);
    let n = toView(normalize(v.normal));
    if (tex.foliageNormal) n = normalize(n.add(vec3(texture(tex.foliageNormal, v.uv).depth(layer).xy.mul(2).sub(1).mul(0.75), 0)));
    m.normalNode = n;
    // Leaves let light through, bare twigs do not.
    const leafy = select(among(layer, [...TWIGS, ...OPAQUE]), 0.12, 1);
    m.through = float(leafy).mul(0.8).mul(float(1).sub(v.more.y)); m.gloss = float(leafy).mul(0.02).add(shared.wet.mul(0.16));
  } else {
    const layer = int(v.layer.add(0.5)), t = texture(tex.bark, v.uv).depth(layer), solid = v.misc.w.greaterThan(noise(screenCoordinate.xy.add(17).add(v.more.w.mul(97).floor()).add(shared.jitter)));
    m.maskNode = keeps(solid.and(fadeKeeps(fade))); m.maskShadowNode = T.bool(true);
    const damp = fall(0, 1.4, v.more.x).mul(0.22); // trunks are darker near the soil
    m.colorNode = vec4(weathered(t.rgb.mul(tintOf(seed).mul(0.25).add(0.75)).mul(float(1).sub(damp)), normalize(v.normal).y, v.more.x, v.more.y, ao), 1);
    let n = toView(normalize(v.normal));
    if (tex.barkNormal) {
      const tn = texture(tex.barkNormal, v.uv).depth(layer).xy.mul(2).sub(1).mul(0.9), px = dFdx(positionView), py = dFdy(positionView), ux = dFdx(v.uv), uy = dFdy(v.uv);
      const a = cross(py, n), b = cross(n, px), tangent = a.mul(ux.x).add(b.mul(uy.x)), across = a.mul(ux.y).add(b.mul(uy.y)), k = T.inverseSqrt(max(dot(tangent, tangent), dot(across, across)).add(1e-20));
      n = normalize(n.add(tangent.mul(tn.x.mul(k))).add(across.mul(tn.y.mul(k))));
    }
    m.normalNode = n; m.gloss = shared.wet.mul(0.22); m.through = float(0); m.facing(normalize(v.normal));
  }
  m.aoNode = ao.mul(0.65).add(0.35);
  return m;
}
void instanceIndex; void step; void sqrt; void time;
