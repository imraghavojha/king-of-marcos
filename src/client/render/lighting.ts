import { PLAIN } from './quality.ts';
import * as THREE from 'three/webgpu';
import type { LampShadows } from './lamp-shadows.ts';
import { eachLight, type Lights } from './lights.ts';
import { isLit, pixelNoise } from './gpu.ts';
import type { Probes } from './probes.ts';
import { Layer, type Cover, type Shadows } from './shadows.ts';
import { skyIrradiance, skyMirror } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { float, negateOnBackSide, cameraViewMatrix, normalView, normalWorld, normalWorldGeometry, positionWorld, positionView, positionViewDirection, property, roughness, metalness, normalViewGeometry, diffuseColor, vec3, mix, If, smoothstep } = tsl;

/** Low over the horizon a mirror that stands upright shows houses and trees, not the glow behind them. 1 where it shows the sky. */
export const aboveSkyline = (normal: Node, toward: Node): Node => {
  const standing = smoothstep(0.7, 0.3, normal.y.abs()), skyline = smoothstep(0.03, 0.2, toward.y.add(toward.x.mul(9).sin().mul(toward.z.mul(7).cos()).mul(0.03)));
  return mix(1, skyline, standing);
};

/** 1 on people, animals, vehicles and whatever else is not part of the place. */
const moves = (): Node => tsl.uniform(0).onObjectUpdate(({ object }: { object: THREE.Object3D }) => (object.layers.mask & 1 << Layer.fixed ? 0 : 1));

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
    // way they face. Anything else thin only does so right at the lens, and only if it asks with `userData.nearFade = true`: a
    // material that can throw pixels away stops the graphics chip from skipping what is hidden behind it, wherever it stands.
    const { material } = builder;
    if (material.side === THREE.DoubleSide && material.transparent !== true && (builder.context.worldNormal || material.userData?.nearFade === true) && builder.shaderStage !== 'vertex' && builder.renderer.getMRT()) {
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

    // three.js makes small curved things rougher so that they do not sparkle. On a helmet across the street that wipes out the sun in it,
    // and an army turns into one dark carpet. Metal keeps most of its own polish. The antialiasing holds the sparkle still.
    if (builder.shaderStage !== 'vertex' && builder.geometry?.hasAttribute('normal')) If(metalness.greaterThan(0.4), () => {
      const slope = normalViewGeometry.dFdx().abs().max(normalViewGeometry.dFdy().abs()).toConst(), bend = slope.x.max(slope.y).max(slope.z);
      roughness.subAssign(roughness.sub(0.33).max(0).min(bend.mul(0.7)));
    });
    // One pixel can cover several slopes. Their variance sets a floor
    // under the squared GGX width (perceptual roughness to the fourth).
    // Subtract the mesh bend already accounted for by three.js above.
    if (builder.shaderStage !== 'vertex' && (material.normalNode || material.normalMap || material.bumpMap)) {
      const relief = normalView.sub(negateOnBackSide(normalViewGeometry)).toConst();
      const dx = relief.dFdx().toConst(), dy = relief.dFdy().toConst();
      const variance = dx.dot(dx).add(dy.dot(dy)).mul(0.25).min(0.1);
      roughness.assign(roughness.max(variance.sqrt().sqrt()));
    }
    const sun = shadows.sunAt(position, flat).toVar('kmSun');
    direct(cameraViewMatrix.transformDirection(environment.sunDirection), environment.sunColor.mul(sun));
    // A dot of sun smaller than a pixel comes and goes with the antialiasing, which averages it down. This gives it back.
    if (builder.shaderStage !== 'vertex') reflected.directSpecular.mulAssign(smoothstep(12, 45, positionView.z.negate()).mul(smoothstep(0.4, 0.8, metalness)).mul(1.4).add(1));
    // Cloth, hair, leaves, dust and worn stone are fuzzy. With the sun behind them their edge catches fire. The usual formula has none of it.
    const against = positionViewDirection.negate().dot(cameraViewMatrix.transformDirection(environment.sunDirection)).toConst(), rim = normalView.dot(positionViewDirection).clamp().oneMinus().toConst();
    const faces = flat.dot(environment.sunDirection).toConst(), edge = rim.pow(3.2).mul(against.mul(0.6).add(0.4).max(0).pow(2)).mul(smoothstep(0.3, 0.7, roughness)).mul(smoothstep(-0.45, 0, faces))
      // What looks down, like the underside of a sill or a cap's brim, never sees the sun past its own body.
      .mul(smoothstep(-0.75, -0.25, flat.y))
      // A high or veiled sun makes no such edge, and thin twigs would look frosted.
      .mul(environment.drama).mul(builder.context.worldNormal ? 0.3 : 1).toConst();
    if (!PLAIN.has('rim')) If(edge.greaterThan(0.02), () => {
      // The edge is just past the line where the surface turns away from the sun, so it needs its own look: does light come past a hand's width off the surface?
      // One look is too coarse for a face, so close to the lens only the usual soft shadow counts.
      // Far away the shadow maps are too coarse for it, and window sills would shine through their wall.
      const past = sun.toVar(), away = positionView.z.negate();
      If(faces.lessThan(0.1), () => { past.assign(past.max(shadows.sunAtPoint(position.add(flat.mul(0.07)).add(environment.sunDirection.mul(0.02))).mul(smoothstep(2, 6, away)).mul(smoothstep(26, 14, away)))); });
      reflected.directDiffuse.addAssign(environment.sunColor.mul(past).mul(diffuseColor.rgb.mul(0.8).add(0.05)).mul(edge).mul(0.9));
    });
    const sight = cover.skyView(position.add(flat.mul(0.15)), pixelNoise(), smoothstep(0.7, 0.93, flat.y)).toVar('kmSky'), under = sight.y.mul(smoothstep(0.5, 0.9, flat.y)).toConst(), share = sight.w.mul(under.mul(-0.7).add(1)).toVar();
    // Lightning throws hard shadows for a moment. The map of heights is enough for them.
    If(environment.flash.w.greaterThan(1e-3), () => {
      const bolt = environment.bolt.xyz;
      direct(cameraViewMatrix.transformDirection(bolt), environment.flash.rgb.mul(environment.flash.w).mul(9).mul(cover.clearPath(position.add(flat.mul(0.12)), bolt, pixelNoise())));
    });
    const { lamps } = this.sources, returned = vec3(0).toVar(), inFragment = builder.shaderStage !== 'vertex' && lamps.slots.length > 0;
    // With a fire or a flash behind it, cloth at a flat angle mirrors nearly all of it by the usual formula, and a sleeve gets a white rim.
    // Real cloth is fuzzy there. Metal and wet ground keep their shine.
    const someone = inFragment ? moves().toConst() : float(0);
    // Only the standard direct term is guaranteed to vanish behind this
    // normal. Clearcoat and custom skin shaders can have another response.
    const model = context.lightingModel;
    const litSide = inFragment && model?.constructor === THREE.PhysicalLightingModel && !model.clearcoat
      ? (dir: Node) => normalWorld.dot(dir) : undefined;
    eachLight(position, ({ direction, lux, core, reach }) => {
      const gloss = reflected.directSpecular.toVar();
      // The small light of a flame counts double on whoever stands beside it: dark clothes would swallow it.
      direct(cameraViewMatrix.transformDirection(direction), lux.mul(core.greaterThan(0).and(reach.lessThan(7)).select(someone.add(1), 1)));
      reflected.directSpecular.assign(mix(gloss, reflected.directSpecular, core.greaterThan(0).select(metalness.max(smoothstep(0.5, 0.3, roughness)).mul(0.8).add(0.2), 1)));
    }, inFragment ? (layer, clip, direction) => lamps.at4(layer, clip, flat.dot(direction).clamp()) : undefined, (near, spread) => returned.addAssign(near.mul(0.07).add(spread.mul(share.oneMinus()).mul(0.7))), inFragment ? (direction, distance) => cover.pastHouses(position.add(flat.mul(0.8)), direction, distance) : undefined, flat, litSide);

    const baked = probes.light(position, flat).toVar('kmProbe');
    // What faces the free side gets more of the sky than what faces the wall.
    const open = share.mul(flat.x.mul(sight.x).add(flat.z.mul(sight.z)).mul(1.7).add(1).clamp(0.35, 1.5)).mul(baked.a.oneMinus()).toConst();
    // Light that bounced off ground and walls nearby. Baked volumes already contain it. Ground that lies in the shade itself only passes on the sky.
    const back = cover.returned(position.xz.add(flat.xz.mul(1.4)), pixelNoise()).toVar('kmBack'), ground = mix(environment.groundShade, environment.groundRadiance, back.x).toConst();
    const bounced = ground.mul(Math.PI).mul(vec3(0.95, 0.92, 0.88)).mul(baked.a.oneMinus()).mul(share.oneMinus()).mul(0.5).mul(under.mul(-0.75).add(1))
      // Walls that face the sun throw it back at the shade opposite, and lit ground shines upward.
      .mul(flat.y.mul(-0.45).add(flat.dot(environment.sunDirection).mul(-0.55)).add(1).max(0.2)).toVar();
    // A low sun hardly lights flat ground, but it fully lights every blade of grass, clod and man that stands up. Whoever turns his back to
    // the sun faces the lit side of all of them, and that is what shows the colour and folds of his clothes.
    const facesLit = flat.x.mul(environment.sunDirection.x).add(flat.z.mul(environment.sunDirection.z)).mul(-0.5).add(0.5).clamp();
    bounced.addAssign(environment.sunColor.mul(vec3(0.19, 0.166, 0.134)).mul(environment.sunDirection.y.max(0).oneMinus().pow(2)).mul(facesLit.mul(facesLit)).mul(back.x.mul(0.8).add(0.2))
      .mul(flat.y.mul(-0.5).add(1)).mul(share).mul(baked.a.oneMinus()).mul(0.4).mul(environment.bounce)
      // High walls look over all that and see mostly sky.
      .mul(smoothstep(2, 11, position.y.sub(frame.cameraPosition.y)).mul(-0.8).add(1)));
    // Across the street a wall stands in the sun. The shade opposite glows with the colour of its stone, most of all what looks that way.
    bounced.addAssign(environment.sunColor.mul(vec3(0.34, 0.285, 0.21)).mul(flat.xz.dot(back.yz).add(back.yz.length().mul(0.35)).max(0)).mul(baked.a.oneMinus()).mul(smoothstep(16, 5, position.y.sub(frame.cameraPosition.y))));
    // A trace of light everywhere, about what eyes get used to. A cellar at midnight is dark, not blank.
    const trace = vec3(0.075, 0.09, 0.12).mul(normalWorld.y.mul(0.35).add(0.65)).toVar();
    // What stands close to the camera never turns into a black shape. This is the soft light a film crew keeps beside the lens. It
    // follows the exposure, so it is always the same small part of the picture and nobody sees it in daylight.
    // It stands above and beside the lens, so a face has a shape in it, and it is kept off the ground, so people stand out from what they stand on.
    const lit = normalView.dot(vec3(-0.5, 0.62, 0.605)).mul(0.5).add(0.5).toConst();
    trace.addAssign(mix(vec3(0.94, 0.98, 1.06), vec3(1.2, 1, 0.8), environment.body.sub(1).clamp()).mul(lit.mul(lit).mul(1.2).max(0.08)).mul(smoothstep(0.8, 0.98, normalWorld.y).mul(-0.7).add(1)).mul(smoothstep(9, 2.2, positionView.z.negate())).mul(environment.fill).mul(moves().mul(environment.body.sub(1)).add(1))
      // The walls of a baked room have light of their own, with a direction. Even light from the lens would paint them one grey.
      .mul(mix(1, 0.2, baked.a.mul(someone.oneMinus()))).div(frame.exposure));
    // Out of the sun, too, light comes from somewhere: from above, and a little of it warm from the ground. What turns away from the sky is dark.
    const upward = smoothstep(-0.7, 0.75, normalWorld.y).toConst();
    bounced.addAssign(ground.mul(Math.PI).mul(vec3(1.3, 1, 0.68)).mul(upward.oneMinus()).mul(open).mul(0.45));
    // Before sunrise the sky reaches into yards and doorways further than the map of heights says. Deeper under a roof it runs out, a ceiling first, so
    // the way from a window into a room is a slope from light to dark.
    const reach = environment.dawn.y.sub(1).clamp().mul(0.3).mul(baked.a.oneMinus()).mul(smoothstep(0, 0.16, share).mul(0.75).add(0.25)).mul(smoothstep(-0.4, -0.9, flat.y).mul(-0.45).add(1));
    context.irradiance.addAssign(skyIrradiance(normalWorld).mul(open.max(reach)).mul(environment.dawn).mul(mix(0.55, 1.06, upward)).mul(environment.drama.mul(-0.22).add(1)).add(bounced).add(returned.mul(baked.a.oneMinus())).add(baked.rgb).add(trace));

    const view = positionViewDirection, mirror = view.negate().reflect(normalView);
    const wide = roughness.mul(roughness);
    const toward = mix(mirror, normalView, wide.mul(wide)).normalize().transformDirection(cameraWorld).toConst();
    // A mirror shows the sky only where nothing stands in the way. Otherwise it shows a wall in ordinary light, or the baked room.
    const free = share.toVar();
    if (!PLAIN.has('mirrors')) If(roughness.lessThan(0.65), () => { free.assign(mix(cover.clearPath(position.add(flat.mul(0.1)), toward, pixelNoise()), share, smoothstep(0.35, 0.65, roughness))); });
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
