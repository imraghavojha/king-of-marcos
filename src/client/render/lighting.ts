import * as THREE from 'three/webgpu';
import { eachLight, type Lights } from './lights.ts';
import { isLit, pixelNoise } from './gpu.ts';
import type { Probes } from './probes.ts';
import type { Cover, Shadows } from './shadows.ts';
import { skyIrradiance, skyMirror } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { negateOnBackSide, cameraViewMatrix, normalView, normalWorld, normalWorldGeometry, positionWorld, positionViewDirection, property, roughness, vec3, mix, If, smoothstep } = tsl;

/** Share of a pixel's light that came from the sky, probes and reflections. Occlusion and bounce only touch that share. */
export const indirectShare: Node = property('float', 'kmIndirect');

export interface LightSources { shadows: Shadows; cover: Cover; probes: Probes; lights: Lights }

/** Lights every standard material in the scene. Replaces three.js's list of lights, so adding a lamp never recompiles a shader. */
class SceneLights extends THREE.LightsNode {
  static get type(): string { return 'SceneLights'; }
  readonly sources: LightSources;
  constructor(sources: LightSources) { super(); this.sources = sources; }
  override get hasLights(): boolean { return true; }
  override customCacheKey(): number { return 7; }
  override getBuiltinLights(): THREE.Light[] { return []; }
  override setLights(lights: THREE.Light[]): this {
    // Only the first list of a frame is the real one. Shadow passes and restores come through here too.
    if (this.sources.lights.adopting) {
      this.sources.lights.adopting = false;
      this.sources.lights.adopted = lights.filter((l) => (l as THREE.PointLight).isPointLight || (l as THREE.SpotLight).isSpotLight);
    }
    return super.setLights(lights);
  }
  override setupLights(builder: Node, lightNodes: Node): void {
    super.setupLights(builder, lightNodes);
    // Smoke, flames and signs do not need any of this.
    if (!isLit(builder.material)) return;
    const { shadows, cover, probes } = this.sources;
    const { context } = builder;
    const position: Node = context.worldPosition ?? positionWorld;
    const flat: Node = context.worldNormal ?? negateOnBackSide(normalWorldGeometry);
    const reflected = context.reflectedLight;
    for (const part of [reflected.directDiffuse, reflected.directSpecular, reflected.indirectDiffuse, reflected.indirectSpecular]) part.toStack();
    const direct = (direction: Node, lux: Node): void => (this as Node).setupDirectLight(builder, this, { lightDirection: direction, lightColor: lux });

    const sun = shadows.sunAt(position, flat).toVar('kmSun');
    direct(cameraViewMatrix.transformDirection(environment.sunDirection), environment.sunColor.mul(sun));
    eachLight(position, ({ direction, lux }) => direct(cameraViewMatrix.transformDirection(direction), lux));

    const share = cover.skyShare(position.add(flat.mul(0.15)), pixelNoise()).toVar('kmSky');
    const baked = probes.light(position, flat).toVar('kmProbe');
    const open = share.mul(baked.a.oneMinus()).toConst();
    // Light that bounced off sunny ground and walls nearby. Baked volumes already contain it.
    const bounced = environment.groundRadiance.mul(Math.PI).mul(vec3(0.95, 0.92, 0.88)).mul(baked.a.oneMinus()).mul(share.oneMinus()).mul(0.5);
    // A trace of light everywhere, about what eyes get used to. A cellar at midnight is dark, not blank.
    const trace = vec3(0.045, 0.055, 0.075).mul(normalWorld.y.mul(0.35).add(0.65));
    context.irradiance.addAssign(skyIrradiance(normalWorld).mul(open).add(bounced).add(baked.rgb).add(trace));

    const view = positionViewDirection, mirror = view.negate().reflect(normalView);
    const wide = roughness.mul(roughness);
    const toward = mix(mirror, normalView, wide.mul(wide)).normalize().transformDirection(cameraWorld).toConst();
    // A mirror shows the sky only where nothing stands in the way. Otherwise it shows a wall in ordinary light, or the baked room.
    const free = share.toVar();
    If(roughness.lessThan(0.65), () => { free.assign(mix(cover.clearPath(position.add(flat.mul(0.1)), toward, pixelNoise()), share, smoothstep(0.35, 0.65, roughness))); });
    const wall = environment.groundRadiance.mul(share.mul(1.1).add(0.3));
    const outside = mix(wall, skyMirror(toward, roughness), free).mul(baked.a.oneMinus());
    context.radiance.addAssign(outside.add(baked.rgb.div(Math.PI)));
  }
  override setup(builder: Node): Node {
    const model = builder.context.lightingModel;
    if (model) {
      // Runs last, once every part has been added up.
      const finish = model.finish;
      model.finish = (b: Node): void => {
        const { directDiffuse, directSpecular, indirectDiffuse, indirectSpecular } = b.context.reflectedLight;
        const some = (c: Node): Node => c.x.add(c.y).add(c.z);
        const indirect = some(indirectDiffuse).add(some(indirectSpecular)).toConst();
        indirectShare.assign(indirect.div(indirect.add(some(directDiffuse)).add(some(directSpecular)).max(1e-9)).clamp());
        finish.call(model, b);
      };
    }
    return super.setup(builder) as Node;
  }
}
const cameraWorld: Node = frame.cameraWorld;

export class SceneLighting extends THREE.Lighting {
  private readonly sources: LightSources;
  constructor(sources: LightSources) { super(); this.sources = sources; }
  override createNode(): THREE.LightsNode { return new SceneLights(this.sources); }
}
