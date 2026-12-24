import * as THREE from 'three/webgpu';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import { breathOf, depthAt, type Pocket } from '../../shared/under.ts';
import type { ClientContext } from '../core/context.ts';
import { particleLight, render, type LocalLight } from './api.ts';
import { settings } from '../core/settings.ts';
import { fogOver } from './fog.ts';
import { Pass, distanceFromDepth, internalUv, octDecode, pixelNoise, target, worldDirection, type Gpu } from './gpu.ts';
import { Sign, UNEASY, beat, heart } from './heart.ts';
import { eachLight } from './lights.ts';
import { surfaceNoise } from './noise.ts';
import { PROBE_HEADER, PROBE_MAGIC } from './probes.ts';
import { PLAIN, type Quality } from './quality.ts';
import type { Screen } from './screen.ts';
import type { Shadows } from './shadows.ts';
import { skyIrradiance, type Sky } from './sky.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';
import { flood, floodOver, inRooms, net as netOf, roomNodes, roomSight, roomsOf, stirred, type RoomNodes, type WetRoom } from './waters.ts';
import { house } from '../../../content/missions/05-still-water/places.ts';

// The picture under water. Made only in a mission with `under`, and drawn only while the lens is in the water, breaks through the surface or
// stands in an air pocket. The pass lies between the finished solid picture and everything transparent. See "Under water" in README.md.

const { Fn, If, Loop, attribute, cameraViewMatrix, float, hash, instanceIndex, ivec2, mix, positionGeometry, positionWorld, refract, reflect, screenCoordinate, screenUV, smoothstep, texture, textureLoad, uniform, renderGroup, uv, vec2, vec3, vec4 } = tsl;
const own = (value: unknown): Node => uniform(value).setGroup(renderGroup);

export interface WaterLook {
  /** Share of light lost per metre along the view, for red, green and blue. 3 divided by it is about how far one sees. */
  murk: Vec3;
  /** The same for daylight on its way down. Always less than `murk`. */
  fade: Vec3;
  /** Colour of the distance, as a share of the light that comes down. */
  glow: Vec3;
  /** Strength of the columns of light, and of the net of light on the bed. */
  columns: number; net: number;
  /** Strength of the clouds of fine silt that hang in it in layers, and how unequal the light is between looking up and looking down: 0 the same. */
  veil: number;
}
const LAKE: WaterLook = { murk: [0.62, 0.23, 0.31], fade: [0.36, 0.1, 0.16], glow: [0.028, 0.15, 0.105], columns: 1, net: 1, veil: 0.5 };
/** By the first two figures of the mission. A lake is green and clear, a river that broke a dam is mud. */
const LOOKS: Record<string, Partial<WaterLook>> = {
  // The springs are among the clearest water there is: one sees thirty metres, and what is far turns blue-green.
  '05': { murk: [0.4, 0.125, 0.135], fade: [0.3, 0.1, 0.105], glow: [0.03, 0.15, 0.16], columns: 1.5, veil: 1 },
  '07': { murk: [0.72, 0.6, 0.78], fade: [0.34, 0.27, 0.45], glow: [0.13, 0.11, 0.055], columns: 0.5, net: 0.5 },
};

/** Metres from the lens at which the surface cuts the picture. A real lens is a finger wide, which nobody would see pass. */
const PANE = 0.14, NEAR = 0.1;
const water = {
  /** Height of the water at the lens, and of the lake. They differ in an air pocket. */
  level: own(-1e4), lake: own(-1e4),
  /** The pocket next to the lens: middle, half size and height of its water. x of half is 0 without one. */
  boxAt: own(new THREE.Vector3()), boxHalf: own(new THREE.Vector3()), boxLevel: own(-1e4),
  murk: own(new THREE.Vector3()), fade: own(new THREE.Vector3()), glow: own(new THREE.Vector3()), columns: own(1), net: own(1), veil: own(0.5),
  /** Toward the sun as it stands seen from below, always within the 48 degrees of the bright hole. */
  sun: own(new THREE.Vector3(0, 1, 0)),
  /** 1 right after going under, and right after coming up. Both die away. */
  plunge: own(0), drops: own(0),
  /** Want of breath 0 to 1, and one beat of the heart. */
  strain: own(0), beat: own(0),
};

/** Slope of the small waves at a place. */
const ripple = (p: Node): Node => surfaceNoise(p.mul(0.155).add(vec2(frame.time.mul(0.021), frame.time.mul(-0.034)))).level(0).rg.sub(0.5).mul(0.42)
  .add(surfaceNoise(p.yx.mul(0.53).add(vec2(frame.time.mul(-0.061), frame.time.mul(0.047)))).level(0).gr.sub(0.5).mul(0.26));
/** Metres of water above this point of the pane, for a line of sight that is 1 long along the axis of the lens. */
const paneDepth = (dir: Node): Node => {
  const p = frame.cameraPosition.add(dir.mul(PANE)).toConst();
  return water.level.add(surfaceNoise(p.xz.mul(1.1).add(frame.time.mul(0.09))).level(0).g.sub(0.5).mul(0.05)).sub(p.y);
};
/** 1 where the lens looks at this pixel through air, for what draws its own surface. */
export const aboveWater = (): Node => paneDepth(worldDirection(screenUV.div(frame.scale))).greaterThan(0).select(0, 1);
/** The rooms of this mission that stand in the water. Known before the first screen is built. */
let dens: RoomNodes[] = [];
const inBox = (p: Node): Node => { const d = p.sub(water.boxAt.xz).abs(); return d.x.lessThan(water.boxHalf.x).and(d.y.lessThan(water.boxHalf.z)); };
/** Daylight that arrives below `depth` metres of water, in lux. */
const daylight = (depth: Node): Node => skyIrradiance(vec3(0, 1, 0)).add(environment.sunColor.mul(environment.sunDirection.y.max(0))).mul(water.fade.mul(depth.max(0)).negate().exp());
/**
 * Two or three wide shafts that wander over the bed, 0 to 1, by where their light enters the lake. Each falls apart into finer ones.
 * One to a square of 4.6 m, some of them empty, and none through the roof of a room.
 */
const shafts = (entry: Node): Node => Fn(() => {
  const t = frame.time, at = entry.div(4.6).toConst(), cell = at.floor().toConst(), k = cell.dot(vec2(12.9898, 78.233)).sin().mul(43758.55).fract().toConst(), off = vec2(k.mul(6.28).add(t.mul(0.09)).sin(), k.mul(17).add(t.mul(0.07)).cos()).mul(0.2);
  const from = at.fract().sub(0.5).sub(off).mul(4.6).toConst(), wide = k.mul(0.55).add(0.5).toConst(), fine = from.x.mul(9).add(from.y.mul(4)).add(k.mul(40)).add(from.y.mul(5).add(t.mul(0.21)).sin().mul(1.3)).add(t.mul(0.17)).sin().mul(0.35).add(0.65);
  return smoothstep(wide, wide.mul(0.2), from.length()).mul(k.greaterThan(0.3).select(1, 0)).mul(fine).mul(dens.length ? inRooms(dens, entry).oneMinus() : float(1));
})();
/** What `length` metres of water do to a colour. The light falls off with depth, so it is bright above and dark below; the sum along a line has an exact answer. */
const soak = (color: Node, dir: Node, metres: Node): Node => {
  // What is close stands dark and sharp before what is far: in clear water the first two metres hardly count, in mud only the first hand.
  const length = metres.mul(metres).div(metres.add(float(0.2).div(water.murk.y))).toConst();
  const lost = water.murk.sub(water.fade.mul(dir.y)).toConst(), toSun = dir.dot(water.sun).max(0).toConst();
  const glow = daylight(water.lake.sub(frame.cameraPosition.y)).mul(water.glow).div(Math.PI).mul(water.murk).div(lost).mul(toSun.pow(6).mul(0.9).add(1))
    // What comes up from below is a small part of what comes down: bright above, dark towards the ground.
    .mul(mix(1, mix(0.3, 1.4, smoothstep(-0.6, 0.5, dir.y)), water.veil));
  return color.mul(water.murk.mul(length).negate().exp()).add(glow.mul(frame.exposure).mul(lost.mul(length).negate().exp().oneMinus()));
};

/** In place of the fog for something transparent, returned with its alpha. What is above the water is not drawn from below: its lamps show in the surface. */
export const waterOver = (color: Node, position: Node, cover: Node, alpha: Node): Node => Fn(() => {
  const toward = position.sub(frame.cameraPosition).toConst(), distance = toward.length().max(1e-3).toConst(), dir = toward.div(distance).toConst();
  const result = vec4(0).toVar();
  If(paneDepth(worldDirection(screenUV.div(frame.scale))).greaterThan(0), () => {
    const top = inBox(position.xz).select(water.boxLevel, water.lake);
    If(position.y.lessThan(top.sub(0.05)), () => {
      const whole = soak(color, dir, distance).toConst(), bare = color.mul(water.murk.mul(distance).negate().exp());
      result.assign(vec4(mix(bare, whole, cover), alpha));
    });
  }).Else(() => { result.assign(vec4(fogOver(color, position, cover), alpha)); });
  return result;
})();

/** Whether the lens can get below the surface in a mission. In 7 nobody dives, but the flood takes people with it. */
export const dives = (m: { id: string; under?: readonly unknown[] } | undefined): boolean => !!m && (!!m.under?.length || m.id === '07-high-water');

/** One screen size. */
export class WaterPass {
  private readonly rays: THREE.RenderTarget; private readonly rayPass: Pass; private readonly pass: Pass; private fresh = true;

  constructor(gpu: Gpu, quality: Quality, screen: Screen, sky: Sky, shadows: Shadows) {
    const w = Math.ceil(screen.width / 4), h = Math.ceil(screen.height / 4), nothingAt = (raw: Node): Node => (gpu.renderer.reversedDepthBuffer ? raw.lessThanEqual(0) : raw.greaterThanEqual(1));
    this.rays = target('Water rays', w, h);

    // Columns of light: the sun through waves that work like lenses, and lamps on the bank at night.
    this.rayPass = new Pass('Water rays', Fn(() => {
      const at = uv().toConst(), dir = worldDirection(at).toConst(), along = dir.length().toConst(), unit = dir.div(along).toConst(), light = vec3(0).toVar();
      const far = texture(screen.far.texture, internalUv(at)).level(0).r.mul(along).toConst();
      const end = unit.y.greaterThan(0.01).select(far.min(water.lake.sub(frame.cameraPosition.y).max(0).div(unit.y.max(0.01))), far).min(15).toConst();
      If(paneDepth(dir).greaterThan(-0.02), () => {
        const noise = pixelNoise().toConst(), step = end.div(quality.shaftSteps).toConst(), dark = environment.solarDirection.y.lessThan(0.12).toConst();
        const toSun = unit.dot(water.sun).max(0).toConst(), phase = toSun.pow(5).mul(1.6).add(0.4).toConst();
        const skylight = skyIrradiance(vec3(0, 1, 0)).toConst(), strong = water.columns.mul(environment.blur.div(0.3).clamp().mul(0.8).oneMinus()).mul(smoothstep(0.02, 0.3, environment.sunDirection.y)).toConst();
        Loop(quality.shaftSteps, ({ i }: Node) => {
          const t = float(i).add(noise).mul(step).toConst(), p = frame.cameraPosition.add(unit.mul(t)).toConst(), deep = water.lake.sub(p.y).max(0).toConst();
          const left = water.murk.mul(t).negate().exp().toConst(), entry = p.xz.add(water.sun.xz.div(water.sun.y.max(0.5)).mul(deep)).toConst();
          // Two slow patterns cross. Where both are bright a column stands, and it leans with the sun.
          const a = surfaceNoise(entry.mul(0.083).add(frame.time.mul(0.006))).level(1).g, b = surfaceNoise(entry.yx.mul(0.137).sub(frame.time.mul(0.009))).level(1).r;
          const beam = smoothstep(0.5, 0.72, a.add(b).mul(0.5)).toConst();
          // Without a sun the sky itself falls through the same lenses, softer and straight down.
          light.addAssign(skylight.mul(beam.mul(0.3).add(shafts(entry).mul(2.6))).mul(water.fade.mul(deep).negate().exp()).mul(water.glow).mul(left).mul(water.columns).mul(0.55));
          // Fine silt hangs in sheets that drift past each other.
          const sheet = surfaceNoise(p.xz.mul(0.031).add(vec2(p.y.mul(0.043), p.y.mul(-0.027))).add(frame.time.mul(0.0011))).level(0).toConst(), cloud = smoothstep(0.5, 0.74, sheet.r.mul(0.62).add(sheet.g.mul(0.4))).toConst();
          light.addAssign(skylight.mul(cloud).mul(water.fade.mul(deep.add(0.6)).negate().exp()).mul(water.glow).mul(left).mul(water.veil).mul(0.75));
          If(beam.mul(strong).greaterThan(0.01), () => {
            light.addAssign(environment.sunColor.mul(shadows.sunAtPoint(p)).mul(beam).mul(strong).mul(phase).mul(water.fade.mul(deep).negate().exp()).mul(water.glow).mul(left));
          });
          If(dark, () => { const warm = mix(water.glow, water.glow.y.mul(vec3(1.1, 0.7, 0.5)), 0.6).toConst(), kept = vec3(water.murk.x.min(water.murk.y.mul(1.2)), water.murk.yz).mul(t).negate().exp().toConst();
            // A lamp keeps some of its red, or fire under water would be green.
            eachLight(p, ({ lux, direction }) => { light.addAssign(lux.mul(warm).mul(kept).mul(unit.dot(direction).max(0).pow(3).add(0.35))); }); });
        });
        light.mulAssign(step.mul(0.28));
      });
      return vec4(light.mul(frame.exposure).min(60), end);
    })());

    this.pass = new Pass('Under water', Fn(() => {
      const at = uv().toConst(), dir = worldDirection(at).toConst(), along = dir.length().toConst(), unit = dir.div(along).toConst(), eye = frame.cameraPosition;
      const behind = (p: Node): Node => texture(screen.behind.texture, internalUv(p)).level(0).rgb, farAt = (p: Node): Node => texture(screen.far.texture, internalUv(p)).level(0).r;
      const pixel = ivec2(screenCoordinate.xy).toConst(), pane = paneDepth(dir).toConst();
      const raw = textureLoad(screen.depth, pixel).r.toConst(), nothing = nothingAt(raw).toConst();
      const length = nothing.select(float(24_000), distanceFromDepth(raw).mul(along)).toVar(), color = vec3(0).toVar();
      /** Where a point stands on the screen. z is 1 if it is on it. */
      const project = (p: Node): Node => {
        const clip = frame.viewProjection.mul(vec4(p, 1)).toConst(), spot = clip.xy.div(clip.w.max(1e-3)).mul(vec2(0.5, -0.5)).add(0.5).toConst();
        return vec3(spot, clip.w.greaterThan(0.05).and(spot.x.min(spot.y).greaterThan(0.002)).and(spot.x.max(spot.y).lessThan(0.998)).select(1, 0));
      };
      /** Each lamp as a surface with small waves breaks it up. */
      const lamps = (p: Node, way: Node, sharp: number): Node => {
        const sum = vec3(0).toVar();
        eachLight(p, ({ lux, direction }) => { sum.addAssign(lux.mul(way.dot(direction).max(0).pow(sharp)).mul((sharp + 1) / (2 * Math.PI))); });
        return sum.mul(frame.exposure);
      };
      const bent = (p: Node, t: Node, down: number): Node => { const s = ripple(p.xz).mul(float(1).div(t.mul(0.05).add(1))).add(stirred(p.xz).yz).toConst(); return vec3(s.x, down, s.y).normalize().toConst(); };

      If(pane.greaterThan(0), () => {
        const rise = unit.y.max(1e-4).toConst(), toLake = water.lake.sub(eye.y).div(rise).toConst(), toBox = water.boxLevel.sub(eye.y).div(rise).toConst();
        const boxed = toBox.greaterThan(0).and(inBox(eye.add(unit.mul(toBox)).xz)).toConst(), t = boxed.select(toBox, toLake.max(0)).toConst();
        If(unit.y.greaterThan(1e-4).and(t.lessThan(length)), () => {
          // The surface from below. Straight above one looks out through a round hole, and the whole sky is in it. Around it the water is a mirror.
          const p = eye.add(unit.mul(t)).toConst(), n = bent(p, t, -1), out = refract(unit, n, float(1.333)).toConst(), open = out.dot(out).greaterThan(0.5).toConst();
          const steep = out.y.clamp().oneMinus().toConst(), passes = open.select(steep.pow(5).mul(0.98).add(0.02).oneMinus(), 0).toConst();
          const seen = vec3(0).toVar();
          If(open, () => {
            seen.assign(boxed.select(daylight(water.lake.sub(p.y)).mul(0.03).mul(frame.exposure), sky.background(out).mul(frame.exposure).min(300)));
            // Inside a room one sees its walls and never the sky.
            for (const r of dens) If(r.local(p.xz).abs().sub(r.half).toVar().x.max(r.local(p.xz).abs().sub(r.half).y).lessThan(0.08), () => { seen.assign(roomSight(r, p, out).mul(frame.exposure)); });
            // Hulls, banks and people above the water, found at the place on the screen where the bent line leads.
            const reach = length.sub(t).clamp(0.6, 30).toConst(), spot = project(p.add(out.mul(reach))).toConst();
            const there = farAt(spot.xy).toConst(), high = eye.y.add(worldDirection(spot.xy).y.mul(there)).toConst();
            If(spot.z.greaterThan(0.5).and(there.lessThan(4000)).and(high.greaterThan(boxed.select(water.boxLevel, water.lake))), () => { seen.assign(behind(spot.xy)); });
            seen.addAssign(lamps(p, out, 70));
          });
          const back = reflect(unit, n).toConst(), down = vec3(back.x, back.y.min(-0.03), back.z).normalize().toConst();
          const guess = project(p.add(down.mul(4))).toConst(), there = farAt(guess.xy).toConst(), hit = eye.add(worldDirection(guess.xy).mul(there)).toConst();
          const sure = guess.z.greaterThan(0.5).and(there.lessThan(60)).and(hit.y.lessThan(p.y)).toConst();
          // The mirror shows the water beside us far more than the dark below, or the surface would be darker than whatever stands in front of it.
          const mirror = soak(sure.select(behind(guess.xy).mul(water.fade.mul(water.lake.sub(hit.y).max(0)).negate().exp()), vec3(0)), vec3(down.x, down.y.mul(-0.3), down.z).normalize(), sure.select(hit.sub(p).length(), 60));
          color.assign(mix(mirror, seen, passes)); length.assign(t);
        }).Else(() => {
          // The bed and all that stands on it: less light the deeper it lies, and the net of light that small waves throw.
          const p = eye.add(unit.mul(length)).toConst(), deep = water.lake.sub(p.y).max(0).toConst(), scene = behind(at).toConst();
          color.assign(nothing.select(vec3(0), scene.mul(water.fade.mul(deep).negate().exp())));
          // The ground of a spring is pale. What stands on it is dark against it, the more so the nearer it is.
          const lies = smoothstep(0.55, 0.85, octDecode(textureLoad(screen.normal, pixel).xy).y).toConst();
          color.mulAssign(mix(mix(0.5, 1.2, lies), 1, smoothstep(0.8, 6, length)));
          If(length.lessThan(16).and(deep.greaterThan(0.05)), () => {
            const n = octDecode(textureLoad(screen.normal, pixel).xy).toConst();
            const facing = n.dot(water.sun).max(0).toConst(), entry = p.xz.add(water.sun.xz.div(water.sun.y.max(0.5)).mul(deep)).toConst();
            // Further away and further down the lines run together.
            const net = netOf(entry, 0.62, length.mul(0.035).add(deep.mul(0.05)).add(0.16)).mul(1.1).sub(0.34).toConst();
            const base = screen.base ? textureLoad(screen.base, pixel).rgb : vec3(0.25), clouded = environment.blur.div(0.3).clamp().mul(0.85).oneMinus();
            const lit = environment.sunColor.mul(shadows.sunAtPoint(p.add(n.mul(0.06)))).mul(smoothstep(0.02, 0.1, environment.sunDirection.y)).mul(facing).add(skyIrradiance(vec3(0, 1, 0)).mul(n.y.max(0)).mul(0.3)).mul(base).mul(water.fade.mul(deep).negate().exp()).mul(frame.exposure).div(Math.PI);
            color.assign(color.add(lit.mul(net).mul(clouded).mul(water.net).mul(smoothstep(0.05, 0.5, deep)).mul(smoothstep(16, 9, length))).max(color.mul(0.45)));
            color.addAssign(skyIrradiance(vec3(0, 1, 0)).mul(n.y.max(0)).mul(base).mul(water.fade.mul(deep).negate().exp()).mul(frame.exposure).div(Math.PI).mul(shafts(entry)).mul(net.add(0.75)).mul(water.columns).mul(smoothstep(16, 9, length)));
          });
        });
        // Air torn down with him: for a moment everything is white.
        const froth = surfaceNoise(at.mul(vec2(1.7, 1.1)).add(vec2(0, frame.time.mul(-0.7)))).level(1).toConst(), foam = smoothstep(water.plunge.oneMinus(), water.plunge.oneMinus().add(0.35), froth.g.mul(0.6).add(froth.r.mul(0.5))).mul(water.plunge.min(0.85)).toConst();
        color.assign(soak(color, unit, length));
        const span = vec2(1).div(vec2(w, h)), noise = pixelNoise().mul(6.2831853).toConst(), beam = vec4(0).toVar();
        for (let i = 0; i < 4; i++) {
          const a = noise.add(i * Math.PI / 2), c = texture(this.rays.texture, internalUv(at.add(vec2(a.cos(), a.sin()).mul(span).mul(1.6).div(frame.scale)))).level(0).toConst();
          const weight = c.a.sub(length.min(15)).abs().div(length.min(15).mul(0.12).add(0.3)).negate().exp().add(1e-3).toConst();
          beam.addAssign(vec4(c.rgb.mul(weight), weight));
        }
        color.addAssign(beam.rgb.div(beam.a));
        color.assign(mix(color, daylight(water.lake.sub(eye.y)).mul(0.12).mul(frame.exposure), foam));
      }).Else(() => {
        // Out of the water, but the lens is still wet: a sheet runs off it, then single drops.
        const spot = at.toVar();
        If(water.drops.greaterThan(0.01), () => {
          const n = surfaceNoise(at.mul(vec2(1.3, 0.42)).add(vec2(0, frame.time.mul(-0.11)))).level(1).rg.sub(0.5).toConst(), m = surfaceNoise(at.mul(vec2(2.9, 1.7)).add(vec2(0.3, frame.time.mul(-0.05)))).level(0).gr.sub(0.5).toConst();
          const sheet = smoothstep(0.55, 1, water.drops), bead = smoothstep(water.drops.oneMinus().mul(0.5), 0.501, m.x.abs().mul(2)).mul(water.drops);
          spot.addAssign(n.mul(sheet).mul(0.09).add(m.mul(bead).mul(0.07)));
        });
        color.assign(behind(spot.clamp(0.001, 0.999)));
        // The pool one came up through. The lake has a surface of its own, a pocket has none.
        const t = water.boxLevel.sub(eye.y).div(unit.y.min(-1e-4)).toConst(), p = eye.add(unit.mul(t)).toConst();
        If(water.boxHalf.x.greaterThan(0).and(unit.y.lessThan(-1e-4)).and(t.greaterThan(0)).and(t.lessThan(length)).and(inBox(p.xz)), () => {
          const n = bent(p, t, 1), back = reflect(unit, n).toConst(), up = vec3(back.x, back.y.max(0.03), back.z).normalize().toConst(), edge = unit.dot(n).negate().clamp().oneMinus().pow(5).mul(0.98).add(0.02).toConst();
          const sunk = at.add(n.xz.mul(0.05).mul(length.sub(t).min(1))).clamp(0.001, 0.999).toConst(), below = soak(behind(sunk), unit, length.sub(t));
          const guess = project(p.add(up.mul(2.5))).toConst(), there = eye.add(worldDirection(guess.xy).mul(farAt(guess.xy))).y.greaterThan(p.y);
          color.assign(mix(below, guess.z.greaterThan(0.5).and(there).select(behind(guess.xy), behind(at).mul(0.4)), edge).add(lamps(p, up, 160).mul(edge)));
        });
      });
      // The edge of the water on the lens: a dark line with a bright one above it.
      const rim = pane.div(0.0035).toConst();
      color.mulAssign(rim.mul(rim).negate().exp().mul(-0.65).add(1)).mulAssign(rim.add(3.2).pow(2).negate().exp().mul(0.5).add(1));
      // Want of breath: the picture closes in from the edge, and further with every beat of the heart.
      const corner = at.sub(0.5).mul(vec2(1, 0.8)).length(), close = water.strain.mul(water.beat.mul(0.22).add(0.78)).toConst();
      const dim = smoothstep(mix(0.62, 0.05, close), mix(0.95, 0.5, close), corner).mul(close).toConst();
      color.assign(mix(color, color.dot(vec3(0.2126, 0.7152, 0.0722)).mul(vec3(1.08, 0.9, 0.9)), close.mul(0.7)).mul(dim.mul(0.97).oneMinus()));
      return vec4(color.max(0).min(400), 1);
    })());
  }

  /** `active`: the lens is in the water. Otherwise only the first time, so that the programs exist before anybody dives. */
  draw(gpu: Gpu, screen: Screen, active: boolean): void {
    if (!active && !this.fresh) return;
    this.fresh = false;
    const { x, y } = frame.size.value as THREE.Vector2;
    gpu.renderer.copyTextureToTexture(screen.lit.texture, screen.behind.texture);
    this.rayPass.render(gpu, this.rays, Math.ceil(x / 4), Math.ceil(y / 4));
    this.pass.render(gpu, screen.lit, x, y);
  }
  dispose(): void { this.rays.dispose(); this.rayPass.dispose(); this.pass.dispose(); }
}

/** What is left in a room of the soft light beside the lens. An odd number, so that it is known as ours. */
const DIM = 0.1303;
/** A light volume with next to nothing in it, over one room. Only while the lens is in there, so from outside its tin looks as before. */
function night(r: WetRoom): ArrayBuffer {
  const step = 0.35, wide = (r.half[0] + r.half[1]) * 0.74 + 0.8, nx = Math.ceil((wide * 2) / step) + 1, ny = Math.ceil((r.top + 2.1) / step) + 1, bytes = new ArrayBuffer(PROBE_HEADER + nx * ny * nx * 24), head = new DataView(bytes);
  [PROBE_MAGIC, 1, nx, ny, nx].forEach((v, i) => head.setUint32(i * 4, v, true));
  [r.x - wide, r.level - 1.9, r.z - wide, step, step, step].forEach((v, i) => head.setFloat32(20 + i * 4, v, true));
  return bytes;
}

const BUBBLES = 220, MOTES = 620, BOX = 8, DROPS = 96;
/** What does not depend on the size of the screen: the numbers above, bubbles, motes, and the torches of those who search. */
export class Underwater {
  /** Whether the pass has work, and whether all of the picture lies under water. */
  active = false; deep = false;
  private sign: Sign | null = null; private readonly rooms: WetRoom[]; private room: WetRoom | undefined;
  private readonly bubbles: THREE.InstancedMesh; private readonly motes: THREE.Mesh; private readonly born: THREE.InstancedBufferAttribute; private readonly place: THREE.InstancedBufferAttribute;
  private readonly runs: THREE.InstancedMesh; private readonly fell: THREE.InstancedBufferAttribute; private readonly hung: THREE.InstancedBufferAttribute; private nextDrop = 0; private lastDrop = -1e9;
  /** By player: up to which height above the feet the clothes are full of water, and how much of it has not run out yet. */
  private readonly full = new Map<number, { high: number; left: number; owed: number }>();
  private leak: { at: Vec3; until: number; next: number } | null = null;
  private next = 0; private last = -1e9; private wet = false; private met = false; private readonly breaths = new Map<number, number>(); private readonly torches = new Map<number, LocalLight>();
  private readonly eye = new THREE.Vector3(); private readonly calm = matchMedia('(prefers-reduced-motion: reduce)'); private readonly clear = matchMedia('(prefers-contrast: more)');

  constructor(scene: THREE.Scene, mission: string) {
    const look = { ...LAKE, ...LOOKS[mission.slice(0, 2)] };
    for (const key of ['murk', 'fade', 'glow'] as const) water[key].value.set(...look[key]);
    this.rooms = PLAIN.has('rooms') ? [] : roomsOf(mission); dens = this.rooms.map(roomNodes);
    water.columns.value = look.columns; water.net.value = look.net; water.veil.value = look.veil;

    const card = new THREE.PlaneGeometry(1, 1), side = vec3(cameraViewMatrix[0].x, cameraViewMatrix[1].x, cameraViewMatrix[2].x), up = vec3(cameraViewMatrix[0].y, cameraViewMatrix[1].y, cameraViewMatrix[2].y);
    const make = (name: string, position: Node, color: Node, opacity: Node): THREE.MeshBasicNodeMaterial => {
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), node = m as Node;
      m.name = name; m.forceSinglePass = true; node.positionNode = position; node.colorNode = color; node.opacityNode = opacity;
      return m;
    };
    // Bubbles. Each knows when and where it was born and how big it is; where it is now follows from that.
    const drops = card.clone();
    this.born = new THREE.InstancedBufferAttribute(new Float32Array(BUBBLES * 2).fill(-1e3), 2); this.place = new THREE.InstancedBufferAttribute(new Float32Array(BUBBLES * 4), 4);
    drops.setAttribute('born', this.born); drops.setAttribute('place', this.place);
    const born = attribute('born', 'vec2'), from = attribute('place', 'vec4'), age = frame.time.sub(born.x).max(0), size = from.w;
    // A small one climbs slowly, a big one fast, and none in a straight line.
    const climb = age.mul(size.mul(9).add(0.22).min(0.75)), sway = age.mul(size.mul(-40).add(9)).add(hash(instanceIndex).mul(40));
    const middle = from.xyz.add(vec3(sway.sin().mul(size).mul(1.3), climb, sway.mul(0.83).cos().mul(size).mul(1.3)));
    const alive = age.lessThan(born.y).and(middle.y.lessThan(water.lake.sub(0.06))).and(middle.sub(frame.cameraPosition).length().greaterThan(0.12)).select(1, 0);
    const wobble = age.mul(17).add(sway).sin().mul(0.16), card2 = positionGeometry.xy.mul(size.mul(2)).mul(alive).mul(vec2(wobble.add(1.08), wobble.negate().add(0.95)));
    const q = uv().sub(0.5).mul(2), r = q.length(), rim = smoothstep(0.6, 0.95, r).mul(smoothstep(1, 0.93, r)).mul(q.y.mul(0.45).add(0.55)), spark = smoothstep(0.2, 0.05, q.sub(vec2(-0.3, 0.46)).length());
    this.bubbles = new THREE.InstancedMesh(drops, make('Bubbles', middle.add(side.mul(card2.x)).add(up.mul(card2.y)), particleLight(vec3(0.75, 0.95, 0.92), { thickness: 0.2 }).mul(rim.add(spark.mul(2.2)).add(0.15)), rim.mul(0.42).add(spark.mul(0.6)).add(0.04).mul(smoothstep(1, 0.96, r)).clamp()), BUBBLES);
    // What runs out of wet clothes. Each drop hangs for a moment, falls, and is gone where it lands: on the ground or on the water.
    const wet = card.clone();
    this.fell = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 2).fill(-1e3), 2); this.hung = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 4), 4);
    wet.setAttribute('fell', this.fell); wet.setAttribute('hung', this.hung);
    const start = attribute('fell', 'vec2'), hang = attribute('hung', 'vec4'), since = frame.time.sub(start.x), falls = since.max(0), low = hang.y.sub(falls.mul(falls).mul(4.9)), thick = hash(instanceIndex).mul(0.0022).add(0.0014);
    const there = since.greaterThan(-0.12).and(low.greaterThan(hang.w)).select(1, 0), card3 = positionGeometry.xy.mul(vec2(thick, thick.add(falls.mul(0.075)))).mul(there);
    this.runs = new THREE.InstancedMesh(wet, make('Drops from clothes', vec3(hang.x, low, hang.z).add(side.mul(card3.x)).add(vec3(0, card3.y, 0)), particleLight(vec3(0.85, 0.92, 0.95), { thickness: 0.15 }), smoothstep(1, 0.3, r).mul(0.7)), DROPS);
    // Specks that hang in every lake. Without them one could not tell swimming from standing still.
    const flecks = new THREE.InstancedBufferGeometry(); flecks.index = card.index; flecks.attributes = card.attributes as never; flecks.instanceCount = MOTES;
    const seed = vec3(hash(instanceIndex), hash(instanceIndex.add(7919)), hash(instanceIndex.add(15838))), drift = vec3(frame.time.mul(0.021), frame.time.mul(-0.012), frame.time.mul(0.017));
    const spot = seed.mul(BOX).add(drift).sub(frame.cameraPosition).div(BOX).fract().sub(0.5).mul(BOX).add(frame.cameraPosition), away = spot.sub(frame.cameraPosition).length();
    const speck = positionGeometry.xy.mul(seed.x.pow(3).mul(0.012).add(0.0025)).mul(spot.y.lessThan(water.level.sub(0.06)).and(away.greaterThan(0.22)).select(1, 0));
    this.motes = new THREE.Mesh(flecks, make('Specks in the water', spot.add(side.mul(speck.x)).add(up.mul(speck.y)), particleLight(vec3(0.5, 0.52, 0.4), { thickness: 0.4 }), smoothstep(1, 0.1, r).mul(smoothstep(0.2, 1.1, away.toVarying()).mul(0.42).add(0.14)).mul(smoothstep(BOX / 2, BOX / 4, away.toVarying()))));
    for (const mesh of [this.bubbles, this.motes, this.runs]) { mesh.name = (mesh.material as THREE.Material).name; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; mesh.matrixAutoUpdate = false; scene.add(mesh); }
  }

  /** `size` in metres of radius, `spread` in metres. The oldest make room. */
  release(at: Vec3 | THREE.Vector3, count: number, size: number, spread: number, seconds = 6): void {
    const [x, y, z] = at instanceof THREE.Vector3 ? at.toArray() : at, now = frame.time.value as number;
    for (let i = 0; i < count; i++) {
      const k = this.next = (this.next + 1) % BUBBLES, away = (): number => (Math.random() - 0.5) * 2 * spread;
      this.born.setXY(k, now + Math.random() * 0.35, seconds * (0.5 + Math.random() * 0.5)); this.place.setXYZW(k, x + away(), y + away() * 0.6, z + away(), size * (0.25 + Math.random() ** 3));
    }
    this.born.needsUpdate = this.place.needsUpdate = true; this.last = now;
  }

  /** Whoever was in deeper than he is now drips: a lot at first, then less and less for about eight seconds. */
  private drip(id: number, at: Vec3, deep: number, dt: number, now: number): void {
    let f = this.full.get(id); if (!f) this.full.set(id, (f = { high: 0, left: 0, owed: 0 }));
    if (deep > 0.25) { f.high = Math.max(Math.min(deep, 1.7), f.high - dt * 0.12); f.left = 1; } else f.left = Math.max(0, f.left - dt / 8);
    const bare = f.high - Math.max(0, deep); if (bare < 0.25 || f.left <= 0) return;
    f.owed = Math.min(4, f.owed + dt * 34 * f.left * f.left * Math.min(1, bare));
    for (; f.owed >= 1; f.owed--) {
      const k = this.nextDrop = (this.nextDrop + 1) % DROPS, a = Math.random() * 6.283, r = 0.12 + Math.random() * 0.14, y = Math.max(0, deep) + bare * Math.random() ** 1.6;
      this.fell.setXY(k, now + 0.05 + Math.random() * 0.1, 0); this.hung.setXYZW(k, at[0] + Math.cos(a) * r, at[1] + y, at[2] + Math.sin(a) * r, at[1] + Math.max(0, deep)); this.fell.needsUpdate = this.hung.needsUpdate = true; this.lastDrop = now;
    }
  }

  events(events: SimEvent[]): void {
    for (const e of events) if (e.type === 'mission' && e.phase === 'under/stone' && 'at' in e && e.at) this.release([e.at[0], e.at[1] - 0.5, e.at[2]], 26, 0.022, 0.22, 3); else if (e.type === 'mission' && e.phase === 'house/sinks') this.leak = { at: house(1, -2.2, 11.2), until: (frame.time.value as number) + 10, next: 0 };
  }

  update(ctx: ClientContext, dt: number): void {
    const world = ctx.level?.world, now = frame.time.value as number, eye = this.eye.setFromMatrixPosition(ctx.camera.matrixWorld);
    if (!world) return;
    const wave = floodOver(eye.x, eye.z), depth = Math.max(depthAt(world, eye.x, eye.y, eye.z), wave - eye.y), lake = Math.max(world.waterHeight(eye.x, eye.z), wave);
    flood.inside = wave > eye.y;
    let box: Pocket | null = null, least = 9;
    for (const p of world.under?.pockets ?? []) {
      const gap = Math.max(...[eye.x, eye.y, eye.z].map((v, i) => Math.abs(v - p.at[i]) - p.half[i]));
      // A dry room has no water in it to draw.
      if (p.level > p.at[1] - p.half[1] + 0.05 && p.level < lake - 0.05 && gap < least) [box, least] = [p, gap];
    }
    water.level.value = depth > -1e3 ? depth + eye.y : -1e4; water.lake.value = Number.isFinite(lake) ? lake : -1e4;
    if (box) { water.boxAt.value.set(...box.at); water.boxHalf.value.set(...box.half); water.boxLevel.value = box.level; } else { water.boxHalf.value.set(0, 0, 0); water.boxLevel.value = -1e4; }
    const s = environment.sunDirection.value as THREE.Vector3, flat = 0.75 * Math.hypot(s.x, s.z);
    water.sun.value.set(s.x * 0.75, Math.sqrt(1 - flat * flat), s.z * 0.75);

    const wet = depth > 0, cut = render.snap || !this.met; this.met = true;
    water.plunge.value = Math.max(0, water.plunge.value - dt / 0.9); water.drops.value = wet ? 0 : Math.max(0, water.drops.value - dt / 2.2);
    if (wet !== this.wet && !cut) {
      if (wet) { water.plunge.value = 1; ctx.camera.getWorldDirection(front); this.release(front.multiplyScalar(0.9).add(eye), 70, 0.03, 0.55, 2.5); } else water.drops.value = 1;
    }
    this.wet = wet;

    // A picture that throbs is the point of it. For those who asked for less motion the edge closes in without a beat.
    beat(ctx.local?.state, ctx.level!.mission, dt);
    water.strain.value = heart.strain; water.beat.value = this.calm.matches ? 0.5 : Math.exp(-heart.since * 7) + 0.6 * Math.exp(-(((heart.since - 0.24) / 0.06) ** 2));
    // Those who asked for less motion or more contrast get the small sign without having to look for a switch.
    if (ctx.ui && (settings.breathSign || this.calm.matches || this.clear.matches || this.sign)) (this.sign ??= new Sign(ctx.ui)).update(heart.air, settings.breathSign || this.calm.matches || this.clear.matches);

    for (const p of ctx.snapshot?.players ?? []) {
      if (p.vehicle === null && Math.hypot(p.position[0] - eye.x, p.position[2] - eye.z) < 14) { const at = ctx.local?.state.id === p.id ? ctx.local!.position : p.position; this.drip(p.id, at, p.under ? 1.7 : world.waterHeight(at[0], at[2], at[1] + 1) - at[1], dt, now); }
      if (!p.under || p.health <= 0) { this.breaths.delete(p.id); continue; }
      const mine = ctx.local?.state.id === p.id, at = mine ? ctx.local!.position : p.position, left = breathOf(p, ctx.level!.mission), due = this.breaths.get(p.id) ?? now + 0.8;
      if (now >= due) { this.release([at[0] - Math.sin(p.yaw) * 0.45, at[1] + 0.75, at[2] - Math.cos(p.yaw) * 0.45], left < UNEASY ? 7 : 12, 0.016, 0.07); this.breaths.set(p.id, now + (left < UNEASY ? 1.1 : 2.7)); } else this.breaths.set(p.id, due);
    }

    // A boat that goes down gives up its air for a while.
    if (this.leak && now >= this.leak.next) { this.leak.next = now + 0.3; if (now > this.leak.until) this.leak = null; else this.release(this.leak.at, 9, 0.034, 1.1, 5); }

    // The lights of those who go along the bank and look for him.
    const { soldiers, torches = [] } = (ctx.snapshot ?? {}) as { soldiers?: { count: number; id: Uint16Array; x: Float32Array; y: Float32Array; z: Float32Array; yaw: Float32Array }; torches?: number[] };
    for (const [id, light] of this.torches) if (!torches.includes(id)) { light.remove(); this.torches.delete(id); }
    if (soldiers) for (const id of torches) {
      const i = soldiers.id.subarray(0, soldiers.count).indexOf(id); if (i < 0) continue;
      const position: Vec3 = [soldiers.x[i] - Math.sin(soldiers.yaw[i]) * 0.4, soldiers.y[i] + 2, soldiers.z[i] - Math.cos(soldiers.yaw[i]) * 0.4], light = this.torches.get(id);
      if (!light) this.torches.set(id, render.lights.add({ position, color: 0xff9a45, candela: 90, radius: 18, flicker: 0.6 })); else light.position.lerp(front.set(...position), 1 - Math.exp(-dt * 10));
    }

    // The mist lies on the lake and not in its rooms, and the grey of the sky does not get in either: they have the light that comes through the gap.
    const room = wet ? undefined : this.rooms.find((r) => { const [x, z] = [eye.x - r.x, eye.z - r.z], c = Math.cos(r.yaw), n = Math.sin(r.yaw); return Math.abs(x * c - z * n) < r.half[0] + 0.1 && Math.abs(x * n + z * c) < r.half[1] + 0.1 && eye.y < r.level + r.top + 0.1; });
    if (room) environment.mist.value.x = environment.fogDensity.value = environment.hazeDensity.value = 0;
    if (room !== this.room) {
      if (room) { render.probes.add('room', night(room)); render.fill ??= DIM; } else { render.probes.remove('room'); if (render.fill === DIM) render.fill = null; }
      this.room = room;
    }

    this.deep = depth > NEAR; this.active = depth > -NEAR || water.drops.value > 0 || water.strain.value > 0 || (!!box && least < 1);
    this.motes.visible = depth > -NEAR; this.bubbles.visible = now - this.last < 6.5; this.runs.visible = now - this.lastDrop < 1.2;
  }
  reset(): void { if (this.room) { render.probes.remove('room'); if (render.fill === DIM) render.fill = null; this.room = undefined; } flood.size = 0; flood.inside = false; this.leak = null; water.plunge.value = water.drops.value = water.strain.value = heart.strain = 0; heart.air = 1; this.met = false; this.breaths.clear(); this.full.clear(); for (const light of this.torches.values()) light.remove(); this.torches.clear(); }
}
const front = new THREE.Vector3();
