import * as THREE from 'three/webgpu';
import { GRADES, NEUTRAL, type Grade } from './grade.ts';
import { Dust } from './dust.ts';
import { fogOver } from './fog.ts';
import { distanceFromDepth, isLit } from './gpu.ts';
import { eachLight, Lights } from './lights.ts';
import type { LampShadows } from './lamp-shadows.ts';
import { Probes } from './probes.ts';
import { Decals } from './decals.ts';
import { Layer, type Shadows } from './shadows.ts';
import { phaseM, skyIrradiance } from './sky.ts';
import type { Column } from './smoke.ts';
import { skyOpen, underRoof } from './surface.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

export { surface, moving, skyOpen, type SurfaceOptions } from './surface.ts';
export { surfaceNoise } from './noise.ts';
export { environment } from './uniforms.ts';
export { grainy, pixelNoise } from './gpu.ts';
export { Layer, toLayer } from './shadows.ts';
export type { Grade } from './grade.ts';
export type { LightOptions, LocalLight } from './lights.ts';
export type { DecalOptions } from './decals.ts';
export type { Column } from './smoke.ts';

const { Fn, If, Loop, float, vec3, uniform, uniformArray, texture, positionWorld, positionView, screenUV, mix, textureLoad, ivec2, screenCoordinate, smoothstep } = tsl;

export type Stage = 'beforeOpaque' | 'afterOpaque' | 'afterTransparent' | 'afterTonemap';
export interface CustomPass {
  name: string;
  stage: Stage;
  render(pass: { renderer: THREE.WebGPURenderer; camera: THREE.PerspectiveCamera; color: THREE.RenderTarget | null; depth: THREE.DepthTexture; dt: number }): void;
}

const CIRCLES = 16, circleNodes: Node = uniformArray(Array.from({ length: CIRCLES }, () => new THREE.Vector4()), 'vec4'), circleCount: Node = uniform(0, 'int'), mainsNode: Node = uniform(1);
/** The same answer as `render.powered`, 0 or 1, for the glass of the lamps. Worked out per vertex. `at` is the head's x and z. */
export const poweredNode = (at: Node): Node => Fn(() => {
  const on = mainsNode.toVar();
  Loop({ start: 0, end: circleCount, type: 'int' }, ({ i }: Node) => { const c = circleNodes.element(i).toConst(); If(c.xy.sub(at).length().lessThanEqual(c.z), () => { on.assign(c.w); }); });
  return on;
})().toVarying();

/** The one object other modules talk to. Works before the render module has started. */
class RenderApi {
  readonly lights = new Lights(); readonly probes = new Probes(); readonly decals = new Decals();
  readonly passes: CustomPass[] = [];
  /** Seconds a change of `environment.weather` takes. */
  weatherSeconds = 20;
  grade: Grade = NEUTRAL;
  /** Soft light beside the lens, 0 to 1, for films that want a face with a dark side. null: the renderer decides. Put it back to null afterwards. */
  fill: number | null = null;
  /** Soldiers to darken the ground under instead of the snapshot's, for films and tests. */
  crowd: import('../../shared/types.ts').SoldierView | null = null;
  snap = true;
  /** Set by the render module. */
  staticListener: ((box: THREE.Box3 | undefined, casts: boolean) => void) | null = null;
  sun: Shadows | null = null; lampShadow: LampShadows | null = null;
  /** Aiming: blurs what is far from `distance` metres. 0 turns it off, 1 is strong. */
  focus = { distance: 10, amount: 0 };
  /** A scene's lens, instead of the one for aiming. `range` is how much stays sharp on either side in metres, `spread` how soft the rest is (aiming is 1). */
  lens: { distance: number; range: number; spread: number } | null = null;
  /** The camera has jumped: nothing from the last frame may show through. */
  cuts = 0;
  cut(): void { this.cuts++; }

  /** Motion blur. The settings switch drives this. Always off when the system asks for reduced motion. */
  motionBlur = true;
  /** A shot of his own, 0 to 1: what lies behind the player and the gun is torn for four or five pictures, even while he aims, more than twice as far as by the usual blur. Dies away by itself. */
  shock = 0;
  /** The renderer draws large flames itself. Where it does not, whoever makes the fire uses sprites. */
  flames = false;
  /** Somebody besides the flames needs exactDistance() in this picture. */
  sharp = false;
  /** What hangs in the air tells here how much light it lets through, so that fire stands in it and not on top of it. */
  readonly dust = new Dust();
  /** The cloud shapes of the sky (noise.ts), for dust that is marched through. Repeats every 1. There once `render` has started. */
  shapes: THREE.Data3DTexture | null = null;
  /** Far smoke from fires out of sight. Set by the mission's entry in grade.ts; call it to change them. */
  smoke: Column[] = []; smokeVersion = 0;
  setSmoke(columns: Column[]): void { this.smoke = columns; this.smokeVersion++; }
  /**
   * The mains of the street lamps, light and glass together. Without a centre: everywhere, and what was said before about single places is
   * forgotten. With one: the lamps whose head hangs within `radius` metres, and where circles overlap the last word counts. Instant. A new level
   * begins with everything on; a mission that goes back to a checkpoint says again what is off there.
   */
  mains(on: boolean, center?: [x: number, z: number], radius = 100): void {
    const { circles } = this;
    if (!center) circles.length = 0;
    // A circle that covers an older one leaves nothing of it, so a district that flickers all night still takes one place.
    else for (let i = circles.length - 1; i >= 0; i--) { const c = circles[i]; if (Math.hypot(c.x - center[0], c.y - center[1]) + c.z <= radius) circles.splice(i, 1); }
    if (center) circles.push(new THREE.Vector4(...center, radius, +on)); else this.mainsOn = on;
    if (circles.length > CIRCLES) { circles.shift(); console.warn(`More than ${CIRCLES} places with their own mains: the oldest is forgotten`); }
    circleNodes.array.forEach((v: THREE.Vector4, i: number) => { if (circles[i]) v.copy(circles[i]); });
    circleCount.value = circles.length; mainsNode.value = +this.mainsOn;
    this.mainsVersion++;
  }
  private readonly circles: THREE.Vector4[] = []; private mainsOn = true;
  /** Changes with every call, so that nobody has to ask lamp by lamp in every frame. */
  mainsVersion = 0;
  /** Whether a lamp with its head here has power. */
  powered(x: number, z: number): boolean { const c = this.circles.findLast((k) => Math.hypot(k.x - x, k.y - z) <= k.z); return c ? c.w > 0 : this.mainsOn; }
  addPass(pass: CustomPass): () => void { this.passes.push(pass); return () => { this.passes.splice(this.passes.indexOf(pass), 1); }; }
  /** Things that will appear later in a mission. Their shaders are then ready before the title card opens, or are made one per frame. */
  readonly expected: THREE.Object3D[] = [];
  /**
   * Mean brightness of the sky right now in nits, red, green, blue, with cloud, twilight and moon as they are drawn. Baked light that has a
   * share for the sky must be scaled with this. A sky guessed from the height of the sun is black long before the real one.
   */
  readonly skyNits: [number, number, number] = [3000, 3000, 3000];
  /** Set when the title card opens. From here on every frame counts. */
  playing = false;
  prepare(...things: THREE.Object3D[]): void { this.expected.push(...things); }
  /** Call when something marked static appears, moves or breaks. */
  staticChanged(box?: THREE.Box3): void { this.staticListener?.(box, true); }
  /** The same for ground, which casts no shadow: only the map of heights has to be drawn again. */
  groundChanged(box?: THREE.Box3): void { this.staticListener?.(box, false); }
  snapWeather(): void { this.snap = true; }
  setGrade(grade: string | Partial<Grade>): void { this.grade = typeof grade === 'string' ? GRADES[grade] ?? GRADES[grade.slice(0, 2)] ?? NEUTRAL : { ...this.grade, ...grade }; }
}
export const render = new RenderApi();

export const markStatic = (root: THREE.Object3D): void => { root.traverse((o) => { o.layers.set(Layer.fixed); }); render.staticChanged(); };
export const markShadowOnly = (root: THREE.Object3D): void => { root.traverse((o) => { o.layers.set(Layer.shadowOnly); o.castShadow = true; }); };

/** Emissive or unlit colour with a real brightness, in nits. */
export const nits = (color: THREE.ColorRepresentation | Node, value: number | Node): Node => {
  const c: Node = (color as Node)?.isNode ? color : vec3(...new THREE.Color(color as THREE.ColorRepresentation).toArray());
  // Unlit materials are not exposed later, so it has to happen here.
  return Fn((_: Node, { material }: Node) => vec3(c).mul(value).mul(isLit(material) ? float(1) : frame.exposure))();
};

// Permanent textures would tie materials to one resolution, so these follow the current screen.
const behindNode: Node = texture(new THREE.Texture()), farNode: Node = texture(new THREE.Texture()), sharpNode: Node = texture(new THREE.Texture());
export const screenTextures = { behind: behindNode, far: farNode, sharp: sharpNode, usesBehind: false };
/** Distance in metres to the opaque scene at exactly this pixel. Only there while `Flames` are in view. */
export const exactDistance = (): Node => textureLoad(sharpNode, ivec2(screenCoordinate.xy)).r;
/** The opaque scene, for water and glass. Takes `screenUV` plus any offset. */
export const sceneColor = (at: Node = screenUV): Node => { screenTextures.usesBehind = true; return behindNode.sample(at.clamp(vec3(0.001).xy, frame.scale.sub(0.001))).level(0).rgb.div(frame.exposure); };
/** Distance in metres to the opaque scene. Takes `screenUV` plus any offset. */
export const sceneDistance = (at: Node = screenUV): Node => farNode.sample(at.clamp(vec3(0.001).xy, frame.scale.sub(0.001))).level(0).r;
export { distanceFromDepth };

/** 0 where a sprite touches a surface, 1 once it is `metres` in front of it. */
export const softEdge = (metres = 0.5): Node => sceneDistance().add(positionView.z).div(metres).clamp();

/** A sprite is metres wide, so the light a hand's breadth from a flame must not count for all of it. */
const near = (distance: Node): Node => { const square = distance.mul(distance); return square.div(square.add(2.5)); };

/**
 * How much of a big fire's light gets through smoke and dust to a place. Close by all of it. Further off the grains pass it on nearly straight ahead,
 * so a cloud is brown only where the fire stands behind it, and grey with the light of the sky everywhere else.
 */
const fireThrough = (p: Node, direction: Node, distance: Node): Node => {
  const ahead = p.sub(frame.cameraPosition).normalize().dot(direction).max(0);
  return mix(1, ahead.pow(10).mul(0.6).add(0.06), smoothstep(5, 14, distance)).mul(distance.div(-22).exp());
};
/** Before sunrise dust and smoke are lit from above only, so they are darkest over the ground. */
const lowDown = (p: Node): Node => mix(1, smoothstep(-1.7, 3.5, p.y.sub(frame.cameraPosition.y)).mul(0.55).add(0.45), environment.dawn.y.sub(1).clamp());

/** Lamps on something without a surface. Roofs keep them out, and the few lamps with a shadow map are asked for their shadow. */
const lampsOn = (p: Node, add: (lux: Node) => void): void => eachLight(p, ({ lux, distance, direction, core }) => { add(lux.mul(near(distance)).mul(core.greaterThan(0).select(float(1.8).div(distance.mul(distance).div(core.max(1).mul(10)).add(1)), 1)).mul(core.greaterThan(0).select(fireThrough(p, direction, distance), 1)).mul(underRoof(p, direction, distance))); }, (layer, clip) => render.lampShadow ? render.lampShadow.at1(layer, clip) : float(1));

/** Light on smoke, dust and spray, worked out per vertex. `thickness` 0 lets the sun shine through, 1 is solid. */
export const particleLight = (color: Node, options: { thickness?: number; /** How much of the light from sky and sun counts. Lamps always count in full. */ sky?: number } = {}): Node => {
  const { thickness = 0.6, sky = 1 } = options;
  const lit = Fn(() => {
    const p = positionWorld.toConst(), total = skyIrradiance(vec3(0, 1, 0)).mul(0.32).add(skyIrradiance(vec3(0, -1, 0)).mul(0.2)).mul(mix(vec3(1), environment.dawn, 0.8)).mul(skyOpen(p).mul(0.88).add(0.12)).toVar();
    const toward = p.sub(frame.cameraPosition).normalize(), forward = toward.dot(environment.sunDirection).max(0);
    const sun = render.sun ? render.sun.sunAtPoint(p) : float(1);
    total.addAssign(environment.sunColor.mul(sun).mul(mix(0.34, 0.2, thickness).add(forward.pow(6).mul(1 - thickness * 0.75))));
    if (sky !== 1) total.mulAssign(sky);
    lampsOn(p, (lux) => { total.addAssign(lux.mul(0.4)); });
    return total.div(Math.PI);
  })().toVarying();
  return vec3(color).mul(lit).mul(frame.exposure);
};
/**
 * Light on dense smoke whose sheet stores how much light gets through to each spot. `toSun` is that share from the sun's side, 0 in
 * the core to 1 on the lit edge. The core stays dark and the edge toward a low sun burns, as in a real oil fire.
 */
export const smokeLight = (color: Node, toSun: Node, dustAt?: Node): Node => {
  // Corners of a turning blast can be underground, above the roof or in a neighbouring room.
  const at = dustAt ?? positionWorld;
  const parts = Fn(() => {
    const p = at.toConst(), sun = render.sun ? render.sun.sunAtPoint(p) : float(1), toward = p.sub(frame.cameraPosition).normalize(), cosine = toward.dot(environment.sunDirection);
    return environment.sunColor.mul(sun).mul(phaseM(cosine, 0.6).mul(0.75).add(phaseM(cosine, -0.2).mul(0.45)).add(0.05)).mul(2.6);
  })().toVarying(), rest = Fn(() => {
    const total = skyIrradiance(vec3(0, 1, 0)).div(Math.PI).mul(mix(vec3(1), environment.dawn, 0.8)).mul(skyOpen(at).mul(0.88).add(0.12)).toVar();
    total.mulAssign(lowDown(at));
    if (dustAt) total.assign(mix(total, vec3(total.dot(vec3(0.2126, 0.7152, 0.0722))), 0.6));
    lampsOn(at.toConst(), (lux) => { total.addAssign(lux.mul(0.5 / Math.PI)); });
    return total;
  })().toVarying();
  const through = toSun.clamp().toConst();
  // The bake describes sunlight crossing the plume. Fine dust also scatters diffuse light through its core.
  if (dustAt) return vec3(color).mul(parts.mul(through.mul(through)).add(rest.mul(through.mul(0.34).add(0.72)))).mul(frame.exposure);
  return vec3(color).mul(parts.mul(through.mul(through)).add(rest.mul(through.mul(0.62).add(0.12)))).mul(frame.exposure);
};
export { fogOver };
export { coverAt, dustLeft, dustMaterial } from './dust.ts';
