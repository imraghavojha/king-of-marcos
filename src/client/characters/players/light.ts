import * as THREE from 'three/webgpu';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';

// How skin, hair and cloth answer a lamp. Every light of the scene, sun or bulb, goes through `direct`, so a face by a bedside lamp
// and a face in the sun are the same material.
const { float, vec3, vec2, mix, max, smoothstep, normalView, normalViewGeometry, positionView, positionViewDirection, diffuseColor, roughness, uv, dFdx, dFdy, negateOnBackSide, cameraViewMatrix } = tsl;
interface Reflected { directDiffuse: Node; directSpecular: Node; indirectDiffuse: Node; indirectSpecular: Node }
interface Lamp { lightDirection: Node; lightColor: Node; reflectedLight: Reflected }
const Physical = THREE.PhysicalLightingModel as unknown as new () => { direct(lamp: unknown, builder: Node): void; indirect(builder: Node): void };
const nothing = { addAssign(): void {} };

/** A fire behind him, see embers.ts. `way`: towards it in the world, and in w how far he is only a shape before it. `glow`: what arrives from there. */
export interface Backlight { way: Node; glow: Node }
/** The soft light beside the lens and the light of the ground give way, and the outline glows: fibres, hairs and thin edges let through what comes from behind. The lamp's own shadow map cannot say that, there his whole back lies in his own shade. */
const silhouette = ({ way, glow }: Backlight, builder: Node): void => {
  const { irradiance, radiance, reflectedLight } = builder.context, keep = way.w.mul(-0.78).add(1).toConst(); irradiance.mulAssign(keep); radiance.mulAssign(keep);
  const n = normalView, rim = n.dot(positionViewDirection).clamp().oneMinus().pow(3.2), faces = smoothstep(-0.55, 0.35, n.dot(cameraViewMatrix.transformDirection(way.xyz)));
  reflectedLight.directDiffuse.addAssign(glow.mul(way.w).mul(rim).mul(faces).mul(diffuseColor.rgb.mul(0.5).add(0.16)).div(Math.PI));
};

/** A narrow highlight on top of the usual one: the film of oil or water over the skin. */
const gloss = (l: Node, n: Node, rough: Node): Node => {
  const v = positionViewDirection, h = l.add(v).normalize(), nh = n.dot(h).clamp(), nl = n.dot(l).clamp(), nv = n.dot(v).clamp().add(1e-3), a2 = rough.pow(4), d = nh.mul(nh).mul(a2.sub(1)).add(1);
  const fresnel = float(0.028).add(v.dot(h).clamp().oneMinus().pow(5).mul(0.972));
  return a2.div(d.mul(d).mul(Math.PI)).mul(fresnel).mul(nl).mul(0.5).div(max(mix(nl.mul(nv).mul(2), nl.add(nv), rough.mul(rough)), 1e-3));
};

/** How large the image of a lamp in an eye is drawn, in the eye's own units (the iris is 0.96 wide), and how much of it is left. Never under three pixels, or it only turns the iris grey; where the whole iris is six pixels wide it goes. */
const glint = (): { x: Node; y: Node } => { const pixel = max(dFdx(uv()).length(), dFdy(uv()).length()); return { x: max(pixel.mul(1.6), 0.06), y: smoothstep(0.24, 0.13, pixel) }; };

export class SkinLight extends Physical {
  private readonly parts: { eye: Node; oral: Node; thin: Node; oil: Node; wet: Node; sight: { x: Node; y: Node } };
  /** eye: 1 on the eyeball. thin: how much light comes through from behind. oil: strength of the second highlight. oral: 1 on teeth and tongue. wet: 1 where a lid meets the ball. sight: the two directions in which the eye's own coordinates grow, across the iris and up. */
  private readonly behind: Backlight;
  constructor(parts: { eye: Node; oral: Node; thin: Node; oil: Node; wet: Node; sight: { x: Node; y: Node } }, behind: Backlight) { super(); this.parts = parts; this.behind = behind; }
  override direct(lamp: Lamp, builder: Node): void {
    const { lightDirection: l, reflectedLight: out } = lamp, { eye, oral, thin, oil, wet, sight } = this.parts, flat = negateOnBackSide(normalViewGeometry);
    // Teeth stand a few millimetres behind the lips, closer than a shadow map can tell. In full sun they were a white line across the face.
    const lux: Node = lamp.lightColor.mul(mix(1, 0.35, oral)).toConst();
    // The eye's own image of each lamp is drawn below. The usual highlight beside it was a second light in the same eye.
    super.direct({ ...lamp, lightColor: lux.mul(eye.oneMinus()), reflectedLight: { ...out, directDiffuse: nothing } }, builder);
    // Light wanders below the surface before it comes out, red furthest. So red hardly sees the pores and creeps past the edge of the shade.
    const fine = normalView.dot(l), broad = flat.dot(l), d = vec3(mix(fine, broad, 0.55), mix(fine, broad, 0.32), mix(fine, broad, 0.22)), wrap = mix(vec3(0.17, 0.115, 0.09), vec3(0.18, 0.15, 0.14), eye);
    const soft = d.add(wrap).div(wrap.add(1)).max(0), body = soft.mul(soft.mul(0.35).add(0.65)).mul(1.06), through = broad.negate().mul(0.6).add(0.4).clamp().pow(2).mul(thin).mul(vec3(0.42, 0.11, 0.06));
    out.directDiffuse.addAssign(lux.mul(diffuseColor.rgb).mul(body.add(through)).div(Math.PI));
    out.directSpecular.addAssign(lux.mul(gloss(l, normalView, roughness.mul(0.58).max(0.09))).mul(oil));
    // The film of tears between lid and ball is a thin round bead: somewhere across it, it always faces halfway between lamp and lens, whichever way the lid
    // faces. The mesh is far too coarse for that, so its normal is bent there. The line goes out where the lamp cannot reach the face.
    const bead = flat.add(l.add(positionViewDirection).normalize().mul(wet.mul(2.2))).normalize(); out.directSpecular.addAssign(lux.mul(gloss(l, bead, float(0.27))).mul(wet.mul(wet)).mul(smoothstep(-0.25, 0.25, broad)).mul(0.72));
    // An eye without a light in it is dead. The cornea is a smaller ball than the eye: across it the surface turns 49 degrees to each side, so nearly every lamp
    // has its small image somewhere on it. `half` is where on the iris that is, whichever way the head is turned. An image past the edge moves in to it.
    const h = l.add(positionViewDirection).normalize(), half = vec2(h.dot(sight.x), h.dot(sight.y)).div(1.57).toConst(), off = half.length().max(1e-4).toConst(), image = half.mul(float(0.33).div(off).min(1));
    // One light in an eye, not three: a lamp whose image would only be a grey spot beside a brighter one leaves none, and neither does one behind the head.
    const strong = smoothstep(0.12, 0.9, lux.dot(vec3(0.3, 0.6, 0.1)).mul(frame.exposure).mul(0.08)).mul(smoothstep(-0.6, -0.2, broad)), dot_ = glint(); out.directSpecular.addAssign(lux.mul(strong).mul(smoothstep(dot_.x.mul(1.35), dot_.x.mul(0.65), uv().sub(image).length())).mul(dot_.y).mul(smoothstep(-0.1, 0.35, h.dot(flat))).mul(smoothstep(0.85, 0.5, off)).mul(eye).mul(0.55));
    // The finest hairs of a cheek catch the light at the very edge.
    const rim = flat.dot(positionViewDirection).clamp().oneMinus().pow(4); out.directDiffuse.addAssign(lux.mul(rim).mul(broad.add(0.35).clamp()).mul(vec3(0.052, 0.046, 0.042)).mul(eye.oneMinus()).div(Math.PI));
  }
  override indirect(builder: Node): void {
    silhouette(this.behind, builder); super.indirect(builder);
    // An eye without a light in it is dead. If no lamp gives one, the brightest part of the room does: a soft pane high on the iris, on the side that is turned to the lens.
    const { reflectedLight, irradiance } = builder.context, { eye, oral, sight } = this.parts, seen = vec2(positionViewDirection.dot(sight.x), positionViewDirection.dot(sight.y)).mul(0.45).toConst(), dot_ = glint(), pane = dot_.y.mul(smoothstep(dot_.x.mul(1.6), dot_.x.mul(0.9), uv().sub(seen.mul(float(0.24).div(seen.length().max(1e-4)).min(1)).add(vec2(-0.03, 0.12))).mul(vec2(1.2, 1)).length()));
    // It counts as direct light: the lids darken the eye on the screen and would put it out, and the lamp's own glint dies in their shadow.
    reflectedLight.directSpecular.addAssign(irradiance.mul(0.18).add(float(0.03).div(frame.exposure)).mul(pane).mul(1.1).mul(eye));
    // Light also reaches teeth through the lips and cheeks. Without it an open mouth is a black hole. It counts as direct light, because the
    // darkening of corners on the screen would take it away again.
    reflectedLight.directDiffuse.addAssign(irradiance.mul(0.22).add(float(0.022).div(frame.exposure)).mul(diffuseColor.rgb).mul(oral));
  }
}

export class HairLight extends Physical {
  private readonly shine: Node; private readonly shift: Node; private readonly behind: Backlight;
  /** shine: how open the hair lies here. shift: moves the shine along the strand, another way for every lock, so that it breaks up over them. */
  constructor(shine: Node, shift: Node, behind: Backlight) { super(); this.shine = shine; this.shift = shift; this.behind = behind; }
  override indirect(builder: Node): void { silhouette(this.behind, builder); super.indirect(builder); }
  override direct(lamp: Lamp, builder: Node): void {
    void builder; const { lightDirection: l, lightColor: lux, reflectedLight: out } = lamp, v = positionViewDirection;
    // Along the strand: the way v grows on the card.
    const x = dFdx(positionView), y = dFdy(positionView), a = dFdx(uv()), b = dFdy(uv()), t = y.mul(a.x).sub(x.mul(b.x)).mul(a.x.mul(b.y).sub(a.y.mul(b.x)).sign()).normalize().toConst(), n = normalView;
    const h = l.add(v).normalize(), lobe = (shift: number, power: number): Node => { const c = t.add(n.mul(this.shift.add(shift))).normalize().dot(h); return c.mul(c).oneMinus().max(0).sqrt().pow(power); };
    const lit = n.dot(l), wrap = lit.add(0.45).div(1.45).clamp(), edge = smoothstep(-0.25, 0.35, lit), rim = n.dot(v).clamp().oneMinus(), behind = v.dot(l).negate().clamp().pow(6).mul(0.9).mul(rim.mul(rim)); // Only the outer strands let light through: behind the others is a head.
    out.directDiffuse.addAssign(lux.mul(diffuseColor.rgb).mul(wrap.mul(0.6).add(behind)).div(Math.PI));
    out.directSpecular.addAssign(lux.mul(edge).mul(lobe(-0.10, 18).mul(0.0045).add(vec3(diffuseColor.rgb).mul(1.3).add(0.002).mul(lobe(0.14, 7)).mul(0.05))).mul(this.shine));
  }
}

export class ClothLight extends Physical {
  private readonly fuzz: Node; private readonly behind: Backlight;
  /** fuzz: 0 smooth, 1 a brushed jersey whose loose fibres glow at the edge. */
  constructor(fuzz: Node, behind: Backlight) { super(); this.fuzz = fuzz; this.behind = behind; }
  override indirect(builder: Node): void { silhouette(this.behind, builder); super.indirect(builder); }
  override direct(lamp: Lamp, builder: Node): void {
    const { lightDirection: l, lightColor: lux, reflectedLight: out } = lamp, n = normalView; super.direct(lamp, builder); const lit = n.dot(l), rim = n.dot(positionViewDirection).clamp().oneMinus();
    out.directDiffuse.addAssign(lux.mul(this.fuzz).mul(diffuseColor.rgb.mul(0.8).add(0.012)).mul(rim.pow(3).mul(lit.add(0.4).clamp()).mul(0.9).add(lit.add(0.25).div(1.25).clamp().sub(lit.clamp()).mul(0.6))).div(Math.PI));
  }
}

/** A standard material with one of the lights above. `surface()` still works on it. */
export class LitMaterial extends THREE.MeshStandardNodeMaterial {
  static override get type(): string { return 'LitMaterial'; }
  private readonly model: () => unknown;
  constructor(parameters: ConstructorParameters<typeof THREE.MeshStandardNodeMaterial>[0], model: () => unknown) { super(parameters); this.model = model; }
  override setupLightingModel(): THREE.PhysicalLightingModel { return this.model() as THREE.PhysicalLightingModel; }
}
