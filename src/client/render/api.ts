import * as THREE from 'three/webgpu';
import { GRADES, NEUTRAL, type Grade } from './grade.ts';
import { fogOver } from './fog.ts';
import { distanceFromDepth, isLit } from './gpu.ts';
import { eachLight, Lights } from './lights.ts';
import { Probes } from './probes.ts';
import { Decals } from './decals.ts';
import { Layer, type Shadows } from './shadows.ts';
import { skyIrradiance } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

export { surface, moving, skyOpen, type SurfaceOptions } from './surface.ts';
export { surfaceNoise } from './noise.ts';
export { environment } from './uniforms.ts';
export { Layer } from './shadows.ts';
export type { Grade } from './grade.ts';
export type { LightOptions, LocalLight } from './lights.ts';
export type { DecalOptions } from './decals.ts';

const { Fn, float, vec3, texture, positionWorld, positionView, screenUV, mix } = tsl;

export type Stage = 'beforeOpaque' | 'afterOpaque' | 'afterTransparent' | 'afterTonemap';
export interface CustomPass {
  name: string;
  stage: Stage;
  render(pass: { renderer: THREE.WebGPURenderer; camera: THREE.PerspectiveCamera; color: THREE.RenderTarget | null; depth: THREE.DepthTexture; dt: number }): void;
}

/** The one object other modules talk to. Works before the render module has started. */
class RenderApi {
  readonly lights = new Lights(); readonly probes = new Probes(); readonly decals = new Decals();
  readonly passes: CustomPass[] = [];
  /** Seconds a change of `environment.weather` takes. */
  weatherSeconds = 20;
  grade: Grade = NEUTRAL;
  snap = true;
  /** Set by the render module. */
  staticListener: ((box?: THREE.Box3) => void) | null = null;
  sun: Shadows | null = null;
  /** Aiming: blurs what is far from `distance` metres. 0 turns it off, 1 is strong. */
  focus = { distance: 10, amount: 0 };

  addPass(pass: CustomPass): () => void { this.passes.push(pass); return () => { this.passes.splice(this.passes.indexOf(pass), 1); }; }
  /** Call when something marked static appears, moves or breaks. */
  staticChanged(box?: THREE.Box3): void { this.staticListener?.(box); }
  snapWeather(): void { this.snap = true; }
  setGrade(grade: string | Partial<Grade>): void { this.grade = typeof grade === 'string' ? GRADES[grade.slice(0, 2)] ?? NEUTRAL : { ...this.grade, ...grade }; }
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
const behindNode: Node = texture(new THREE.Texture()), farNode: Node = texture(new THREE.Texture());
export const screenTextures = { behind: behindNode, far: farNode, usesBehind: false };
/** The opaque scene, for water and glass. Takes `screenUV` plus any offset. */
export const sceneColor = (at: Node = screenUV): Node => { screenTextures.usesBehind = true; return behindNode.sample(at.clamp(vec3(0.001).xy, frame.scale.sub(0.001))).level(0).rgb.div(frame.exposure); };
/** Distance in metres to the opaque scene. Takes `screenUV` plus any offset. */
export const sceneDistance = (at: Node = screenUV): Node => farNode.sample(at.clamp(vec3(0.001).xy, frame.scale.sub(0.001))).level(0).r;
export { distanceFromDepth };

/** 0 where a sprite touches a surface, 1 once it is `metres` in front of it. */
export const softEdge = (metres = 0.5): Node => sceneDistance().add(positionView.z).div(metres).clamp();

/** Light on smoke, dust and spray, worked out per vertex. `thickness` 0 lets the sun shine through, 1 is solid. */
export const particleLight = (color: Node, options: { thickness?: number } = {}): Node => {
  const { thickness = 0.6 } = options;
  const lit = Fn(() => {
    const p = positionWorld.toConst(), total = skyIrradiance(vec3(0, 1, 0)).mul(0.32).add(skyIrradiance(vec3(0, -1, 0)).mul(0.2)).toVar();
    const toward = p.sub(frame.cameraPosition).normalize(), forward = toward.dot(environment.sunDirection).max(0);
    const sun = render.sun ? render.sun.sunAtPoint(p) : float(1);
    total.addAssign(environment.sunColor.mul(sun).mul(mix(0.34, 0.2, thickness).add(forward.pow(6).mul(1 - thickness * 0.75))));
    eachLight(p, ({ lux }) => { total.addAssign(lux.mul(0.4)); });
    return total.div(Math.PI);
  })().toVarying();
  return vec3(color).mul(lit).mul(frame.exposure);
};
export { fogOver };
