import * as THREE from 'three/webgpu';
import type { LampShadows } from './lamp-shadows.ts';
import { eachLight, type Lights } from './lights.ts';
import { isLit, pixelNoise } from './gpu.ts';
import type { Probes } from './probes.ts';
import type { Cover, Shadows } from './shadows.ts';
import { skyIrradiance, skyMirror } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { negateOnBackSide, cameraViewMatrix, normalView, normalWorld, normalWorldGeometry, positionWorld, positionView, positionViewDirection, property, roughness, vec3, mix, If, smoothstep } = tsl;

/** Low over the horizon a mirror that stands upright shows houses and trees, not the glow behind them. 1 where it shows the sky. */
export const aboveSkyline = (normal: Node, toward: Node): Node => {
  const standing = smoothstep(0.7, 0.3, normal.y.abs()), skyline = smoothstep(0.03, 0.2, toward.y.add(toward.x.mul(9).sin().mul(toward.z.mul(7).cos()).mul(0.03)));
  return mix(1, skyline, standing);
};

/** Share of a pixel's light that came from the sky, probes and reflections. Occlusion and bounce only touch that share. */
export const indirectShare: Node = property('float', 'kmIndirect');

/** How much of a pixel's surroundings are a baked room, 0 outdoors. */
export const roomShare: Node = property('float', 'kmRoom');
/** What stands around a place that does not mirror the sky: walls and ground in ordinary light. `share` is how much sky it sees. */
export const wallLight = (share: Node): Node => environment.groundRadiance.mul(share.mul(1.1).add(0.3));

export interface LightSources { shadows: Shadows; cover: Cover; probes: Probes; lights: Lights; lamps: LampShadows }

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
    // Leaves between the camera and the player dissolve, most of all in the middle of the picture. Plants are the ones that say which
    // way they face. Flags, awnings and other thin things only do so right at the lens, because people wear double-sided cloth too.
    const { material } = builder;
    if (material.side === THREE.DoubleSide && material.transparent !== true && material.userData?.nearFade !== false && builder.shaderStage !== 'vertex' && builder.renderer.getMRT()) {
      const from = positionView.z.negate().toConst(), centre = positionView.xy.mul(frame.lens.xy).div(from.max(0.01)).length();
      const edge = environment.lens.x.add(0.4), keep = smoothstep(environment.lens.x, builder.context.worldNormal ? mix(environment.lens.y, edge, smoothstep(0.35, 1.05, centre)) : edge, from);
      keep.lessThan(pixelNoise().mul(0.98).add(0.01)).discard();
    }
    const { shadows, cover, probes } = this.sources;
    const { context } = builder;
    const position: Node = context.worldPosition ?? positionWorld;
    const flat: Node = context.worldNormal ?? negateOnBackSide(normalWorldGeometry);
    const reflected = context.reflectedLight;
    for (const part of [reflected.directDiffuse, reflected.directSpecular, reflected.indirectDiffuse, reflected.indirectSpecular]) part.toStack();
    const direct = (direction: Node, lux: Node): void => (this as Node).setupDirectLight(builder, this, { lightDirection: direction, lightColor: lux });

    const sun = shadows.sunAt(position, flat).toVar('kmSun');
    direct(cameraViewMatrix.transformDirection(environment.sunDirection), environment.sunColor.mul(sun));
    const share = cover.skyShare(position.add(flat.mul(0.15)), pixelNoise()).toVar('kmSky');
    // Lightning throws hard shadows for a moment. The map of heights is enough for them.
    If(environment.flash.w.greaterThan(1e-3), () => {
      const bolt = environment.bolt.xyz;
      direct(cameraViewMatrix.transformDirection(bolt), environment.flash.rgb.mul(environment.flash.w).mul(3.5).mul(cover.clearPath(position.add(flat.mul(0.12)), bolt, pixelNoise())));
    });
    const { lamps } = this.sources, returned = vec3(0).toVar(), inFragment = builder.shaderStage !== 'vertex' && lamps.slots.length > 0;
    eachLight(position, ({ direction, lux }) => direct(cameraViewMatrix.transformDirection(direction), lux), inFragment ? (layer, clip, direction) => lamps.at4(layer, clip, flat.dot(direction).clamp()) : undefined, (near, spread) => returned.addAssign(near.mul(0.07).add(spread.mul(share.oneMinus()).mul(0.7))));

    const baked = probes.light(position, flat).toVar('kmProbe');
    const open = share.mul(baked.a.oneMinus()).toConst();
    // Light that bounced off sunny ground and walls nearby. Baked volumes already contain it.
    const bounced = environment.groundRadiance.mul(Math.PI).mul(vec3(0.95, 0.92, 0.88)).mul(baked.a.oneMinus()).mul(share.oneMinus()).mul(0.5);
    // A trace of light everywhere, about what eyes get used to. A cellar at midnight is dark, not blank.
    const trace = vec3(0.075, 0.09, 0.12).mul(normalWorld.y.mul(0.35).add(0.65)).toVar();
    // What stands close to the camera never turns into a black shape. This is the soft light a film crew keeps beside the lens. It
    // follows the exposure, so it is always the same small part of the picture and nobody sees it in daylight.
    trace.addAssign(vec3(0.94, 0.98, 1.06).mul(normalView.z.mul(0.65).add(0.35).max(0.12)).mul(smoothstep(9, 2.2, positionView.z.negate())).mul(environment.fill).div(frame.exposure));
    context.irradiance.addAssign(skyIrradiance(normalWorld).mul(open).add(bounced).add(returned.mul(baked.a.oneMinus())).add(baked.rgb).add(trace));

    const view = positionViewDirection, mirror = view.negate().reflect(normalView);
    const wide = roughness.mul(roughness);
    const toward = mix(mirror, normalView, wide.mul(wide)).normalize().transformDirection(cameraWorld).toConst();
    // A mirror shows the sky only where nothing stands in the way. Otherwise it shows a wall in ordinary light, or the baked room.
    const free = share.toVar();
    If(roughness.lessThan(0.65), () => { free.assign(mix(cover.clearPath(position.add(flat.mul(0.1)), toward, pixelNoise()), share, smoothstep(0.35, 0.65, roughness))); });
    free.mulAssign(aboveSkyline(normalWorld, toward));
    roomShare.assign(baked.a);
    const outside = mix(wallLight(share), skyMirror(toward, roughness), free).mul(baked.a.oneMinus());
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
