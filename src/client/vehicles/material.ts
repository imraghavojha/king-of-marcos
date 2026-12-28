import * as THREE from 'three/webgpu';
import { environment, surface } from '../render/api.ts';
import { fogDepth } from '../render/fog.ts';
import { tsl, type Node } from '../render/tsl.ts';
import { MOST_PARTS, type Library } from './library.ts';

const { Fn, If, Discard, attribute, cameraViewMatrix, cross, dFdx, dFdy, dot, float, int, ivec2, max, mix, normalGeometry, normalLocal, normalViewGeometry, positionGeometry, positionPrevious, positionView, positionViewDirection, property, screenCoordinate, select, sign, smoothstep, texture, textureLoad, uv, varying, varyingProperty, vec2, vec3, vec4 } = tsl;

/**
 * Everything one vehicle needs to be drawn occupies one row of vec4s.
 *   0 paint, fade   1 second colour, rust   2 mud, dust, blood, burnt   3 head, tail, left and right indicator
 *   4 plate, cabin light, metallic, glass tint
 * Still rows:  5-7 where it stands   8-11 dents   12-21 one number per part (see Still)
 * Live rows:   5 canopy, reverse light, snow, lamps (0 one bulb does it all, 1 high beam and brake have their own, 2 high beam on)   6 model   8-15 dents   16.. seven per part: matrix, last matrix, state and where it was hit
 */
export const LIVE = { width: 16 + MOST_PARTS * 7, parts: 16, stride: 7, dents: 8 } as const;
export const STILL = { width: 22, parts: 12, dents: 4 } as const;
/** Part numbers in a still row. Below 10: swing in radians, or for glass how cracked, 0 to 1. */
export const GONE = 100;
/** The number of its row also says how far a car has gone away before the lens: by this much more when it is all gone. */
export const GOES = 0.45;
/** A pane's number also says how far it is wound down: whole steps of 2 cm up to its upper edge, plus the cracks. */
export const WOUND = 0.02;
const SCALE = 16;

/** Linear colour, roughness, metalness. */
const LOOKS: Record<string, [number, number, number]> = {
  paint: [0xffffff, 0.24, 0], paint2: [0xffffff, 0.3, 0], chrome: [0xd8dadb, 0.13, 1], trim: [0x2b2c2d, 0.52, 0], rubber: [0x222223, 0.78, 0], tyre: [0x2c2b2a, 0.88, 0], alloy: [0xb4b6b8, 0.36, 1], steel: [0x6e6d6a, 0.55, 0.7],
  cloth: [0x5c5a55, 0.95, 0], plastic: [0x3c3a37, 0.62, 0], carpet: [0x35332f, 1, 0], headliner: [0x9b968a, 0.95, 0], under: [0x24221f, 0.92, 0], reflector: [0xe4e6e8, 0.12, 1], decal: [0xffffff, 0.5, 0], wood: [0x8a6a48, 0.8, 0], iron: [0x3b3936, 0.6, 0.65],
  rope: [0x9a8660, 0.95, 0], canvas: [0xb5a888, 0.92, 0], alu: [0xa9abad, 0.42, 0.9], bulbHead: [0xe8e8e4, 0.2, 0], bulbTail: [0xb0201c, 0.3, 0], bulbTurn: [0xc8781c, 0.3, 0], gauge: [0xffffff, 0.35, 0],
  glass: [0x1b2022, 0.06, 0], lensClear: [0xb9bec0, 0.1, 0.35], lensRed: [0x8c1512, 0.14, 0], lensAmber: [0xbd6414, 0.14, 0], frit: [0x101112, 0.2, 0], hide: [0x73563c, 0.9, 0], woodDark: [0x57432f, 0.82, 0], water: [0x1c3a3e, 0.05, 0], gold: [0xb08a3e, 0.35, 1], leather: [0x5a3a26, 0.6, 0], bulbReverse: [0xdadad6, 0.25, 0],
};

/** Live cars share one stable address across all passes. WebGPU can write a range of a buffer,
 * whereas an update to a DataTexture resends every row. Scenery and Lean keep their textures. */
export function readRows(rows: THREE.DataTexture, buffer?: THREE.StorageBufferAttribute) {
  const cells = buffer && tsl.storage(buffer, 'vec4', buffer.count).toReadOnly();
  return (x: Node | number, row: Node): Node => cells
    ? cells.element(row.mul(int(LIVE.width)).add(int(x)))
    : textureLoad(rows, ivec2(x, row));
}

/** The dark patch a car keeps under itself on any day. One soft quad per car. */
export function shadeMaterial(rows: THREE.DataTexture, live: boolean, buffer?: THREE.StorageBufferAttribute): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), slot: Node = attribute('slot', 'float').round().toInt(), under: Node = attribute('under', 'vec4');
  const read = readRows(rows, buffer), row = (i: number): Node => read((live ? LIVE.parts : 5) + i, slot);
  const at: Node = varyingProperty('vec2', 'kmUnder'), size: Node = varying(under, 'kmUnderSize');
  m.positionNode = Fn(() => {
    const reach = under.xy.add(0.45).toConst(), q = positionGeometry.xz.mul(2).toConst(), p = vec4(q.x.mul(reach.x), 0.035, q.y.mul(reach.y).add(under.z), 1).toConst();
    at.assign(q.mul(reach));
    return vec3(dot(row(0), p), dot(row(1), p), dot(row(2), p));
  })();
  // It only takes light away. Its own colour must not count, or fog would turn it into a pale patch.
  m.colorNode = vec3(0); m.blending = THREE.CustomBlending; m.blendSrc = m.blendSrcAlpha = THREE.ZeroFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendDstAlpha = THREE.OneFactor;
  // This pass darkens the already fogged ground. Fade its contrast too, or
  // dark rectangles show through the mist after the vehicles have vanished.
  m.opacityNode = Fn(() => {
    const ray = tsl.positionWorld.sub(tsl.cameraPosition).toConst();
    const distance = ray.length().max(.001).toConst();
    const visibility = fogDepth(ray.div(distance), distance).mul(-2.5).exp();
    const d = at.abs().sub(size.xy.sub(.3)).max(0).length();
    return smoothstep(.75, 0, d).pow(1.4).mul(.68).mul(size.w).mul(visibility);
  })();
  m.userData.lean = { kind: 'carShade', rows, live };
  return m;
}

/**
 * Reflections keep their full strength on clear glass: colour is added and only the background is dimmed.
 * The renderer thins the fog on it to match, as long as the material says that its colour is already multiplied.
 */
function seeThrough(m: THREE.MeshStandardNodeMaterial): THREE.MeshStandardNodeMaterial {
  m.blending = THREE.CustomBlending; m.blendSrc = m.blendSrcAlpha = THREE.OneFactor; m.blendDst = m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  m.premultipliedAlpha = true; (m as unknown as { setupPremultipliedAlpha(builder: Node, output: Node): Node }).setupPremultipliedAlpha = (_, output) => output;
  return m;
}

/** Riverbed seen through the floor of the glass-bottom boat. Drawn before the water, it keeps the lake out of the well. */
export function wellMaterial(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: true, roughness: 0.03, color: 0x02110f, opacity: 0.24 });
  return seeThrough(m);
}

export interface Look { body: THREE.MeshStandardNodeMaterial; open: THREE.MeshStandardNodeMaterial; /** The same car without textures, for a distance. */ far: THREE.MeshStandardNodeMaterial; clear: THREE.MeshStandardNodeMaterial; shadow: THREE.MeshStandardNodeMaterial }

/** Roughness, metalness, bump height in metres, how much is bare paint. */
const look: Node = property('vec4', 'kmCar'), glow: Node = property('vec3', 'kmCarGlow');
const interleavedGradientNoise = (p: Node): Node => p.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract();

export function materials(library: Library, rows: THREE.DataTexture, live: boolean, cheap: boolean, buffer?: THREE.StorageBufferAttribute): Look {
  const id = (name: string): number => library.materials.indexOf(name), table = new Float32Array(64 * 4 * 2), c = new THREE.Color();
  library.materials.forEach((name, i) => { const [hex, rough, metal] = LOOKS[name] ?? LOOKS.plastic; c.setHex(hex); table.set([c.r, c.g, c.b, rough], i * 4); table[256 + i * 4] = metal; });
  const looks = new THREE.DataTexture(table, 64, 2, THREE.RGBAFormat, THREE.FloatType); looks.needsUpdate = true; looks.name = 'Vehicle looks';

  const slot: Node = attribute('slot', 'float').round().toInt(), info: Node = attribute('info', 'vec4');
  const read = readRows(rows, buffer), cell = (x: Node | number, row: Node = slot): Node => read(x, row);
  // A shader may pass 16 values to its pixels, and lighting and motion take seven. So texture coordinates and the row ride along in spare corners.
  const rest4: Node = varyingProperty('vec4', 'kmCarRest'), normal4: Node = varyingProperty('vec4', 'kmCarNormal'), vRest: Node = rest4.xyz, vNormal: Node = normal4.xyz, vUV: Node = vec2(rest4.w, normal4.w), vState: Node = varyingProperty('vec4', 'kmCarState'), vInfo: Node = varying(vec4(info.xyz, attribute('slot', 'float')), 'kmCarInfo');
  /** The first five cells are the same all over a car, so they are read per vertex. */
  const heads: Node[] = [0, 1, 2, 3, 4].map((i) => varying(cell(i), `kmCarHead${i}`).setInterpolation('flat', 'either')), head = (i: number): Node => heads[i];
  const dents = live ? LIVE.dents : STILL.dents;

  /** Bodywork gives way around every hit, and folds into creases. */
  const crumple = (rest: Node, normal: Node): void => {
    If(cell(8).w.greaterThan(0), () => {
      const push = vec3(0).toVar(), bend = vec3(0).toVar();
      for (let i = 0; i < dents; i++) {
        const d = cell(8 + i).toConst(), q = rest.sub(d.xyz).toConst(), far = q.length().max(1e-3).toConst(), t = far.div(d.w.max(1e-3)).min(1).toConst();
        const inward = vec3(0, 0.62, d.z.clamp(-1.1, 1.1)).sub(d.xyz).normalize().toConst(), soft = t.mul(t).oneMinus().toConst();
        const crease = q.x.mul(17).add(q.y.mul(23)).add(q.z.mul(13)).sin().mul(q.z.mul(31).sub(q.y.mul(11)).sin()).mul(0.3).add(0.85).toConst();
        const depth = d.w.mul(0.3).mul(d.w.greaterThan(0.001).select(1, 0)).toConst();
        push.addAssign(inward.mul(depth.mul(soft).mul(soft).mul(crease)));
        bend.addAssign(q.div(far).mul(t.mul(soft).mul(4).div(d.w.max(1e-3)).mul(depth).mul(dot(inward, normal))).add(vec3(q.y.mul(29).sin(), q.z.mul(23).sin(), q.x.mul(27).sin()).mul(soft.mul(0.22).mul(d.w.greaterThan(0.001).select(1, 0)))));
      }
      rest.addAssign(push); normal.assign(normal.add(bend).normalize());
    });
  };

  const position = (clear: boolean, casting: boolean): Node => {
    const node = Fn((builder: Node) => {
      const part = info.w.mul(255).round().toInt().toConst(), rest = positionGeometry.mul(SCALE).toVar(), normal = normalGeometry.normalize().toVar();
      if (!casting) { rest4.assign(vec4(rest, uv().x)); normal4.assign(vec4(normal, uv().y)); }
      const turning = info.x.mul(255).round().toConst();
      If(turning.notEqual(id('tyre')).and(turning.notEqual(id('alloy'))), () => { crumple(rest, normal); });
      // The stand-in that casts shadows is coarse. Drawn in a little, it never shades the panel it stands for.
      if (casting) rest.subAssign(normal.mul(0.045));
      const at = vec4(rest, 1).toConst(), world = vec3(0).toVar(), state = vec4(0).toVar();
      let turned: Node;
      if (live) {
        const o = part.mul(LIVE.stride).add(LIVE.parts).toConst(), a = cell(o).toConst(), b = cell(o.add(1)).toConst(), c = cell(o.add(2)).toConst();
        world.assign(vec3(dot(a, at), dot(b, at), dot(c, at))); turned = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)).toVar();
        state.assign(cell(o.add(6)));
        if (!casting && builder.needsPreviousData?.()) positionPrevious.assign(vec3(dot(cell(o.add(3)), at), dot(cell(o.add(4)), at), dot(cell(o.add(5)), at)));
      } else {
        const four = (p: Node): Node => cell(p.div(4).add(STILL.parts)).element(p.mod(4));
        const own = four(part).toConst(), model = cell(4).w.div(4).floor().toInt().toConst(), p = rest.toVar(), n = normal.toVar();
        state.x.assign(own);
        const hinge = textureLoad(library.rig, ivec2(part.mul(2), model)).toConst(), leader = hinge.w.round().toInt().toConst(), which = select(leader.greaterThanEqual(0), leader, part).toConst();
        const swing = select(leader.greaterThanEqual(0), four(leader.max(0)), clear ? float(0) : own).toConst();
        If(swing.greaterThanEqual(GONE), () => { state.x.assign(GONE); }).ElseIf(swing.abs().greaterThan(1e-3), () => {
          const pivot = textureLoad(library.rig, ivec2(which.mul(2), model)).xyz.toConst(), k = textureLoad(library.rig, ivec2(which.mul(2).add(1), model)).xyz.toConst(), s = swing.sin().toConst(), co = swing.cos().toConst();
          const spin = (v: Node): Node => v.mul(co).add(cross(k, v).mul(s)).add(k.mul(dot(k, v).mul(co.oneMinus())));
          p.assign(spin(p.sub(pivot)).add(pivot)); n.assign(spin(n));
        });
        const a = cell(5).toConst(), b = cell(6).toConst(), c = cell(7).toConst(), q = vec4(p, 1).toConst();
        world.assign(vec3(dot(a, q), dot(b, q), dot(c, q))); turned = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)).toVar();
      }
      If(state.x.greaterThanEqual(GONE), () => { world.assign(vec3(0, -9999, 0)); });
      if (clear) vState.assign(state);
      normalLocal.assign(turned.normalize());
      return world;
    })();
    if (live) node.isMoving = true;
    return node;
  };

  const row: Node = vInfo.w.round().toInt(), mat: Node = vInfo.x.mul(255).round(), is = (name: string): Node => mat.equal(id(name));
  /** Marks are laid along the car, never along the world, so they stay put when it drives. */
  const flatUV = (): Node => { const n = vNormal.abs().toConst(); return select(n.y.greaterThan(max(n.x, n.z)), vRest.xz, select(n.x.greaterThan(n.z), vRest.zy, vRest.xy)); };

  /** Rain standing on a surface: how much of a bead is here, and how far up in it. Too small to see from ten metres. */
  const beads = (plane: Node, size: number): Node => Fn(() => {
    const grid = plane.mul(size).toConst(), h = grid.floor().dot(vec2(127.1, 311.7)).sin().mul(43758.5).fract().toConst(), o = grid.fract().sub(vec2(h.mul(91.7).fract(), h.mul(37.3).fract()).mul(0.5).add(0.25)).toConst(), r = h.mul(0.3).toConst();
    return vec2(smoothstep(r, r.mul(0.6), o.length()).mul(smoothstep(0.4, 0.45, h)).mul(smoothstep(9, 4, positionView.length())).mul(smoothstep(0.1, 0.5, environment.wetness)), o.y.div(r.max(0.05)));
  })();

  const lamps = (): Node => Fn(() => {
    const on = head(3).toConst(), out = vec3(0).toVar(), left = vRest.x.lessThan(0).toConst(), front = vRest.z.lessThan(0).toConst(), turn = select(left, on.z, on.w).toConst();
    const reverse = live ? cell(5, row).y : float(0);
    // Where lamps come in pairs, `edge` tells the second one: high beam in front, brake behind.
    const pairs = (live ? cell(5, row).w : float(0)).toConst(), second = pairs.greaterThan(0.5).and(vInfo.z.greaterThan(0.5)).toConst();
    const beam = select(second, on.x.mul(pairs.sub(1).max(0)), on.x).toConst(), red = select(pairs.greaterThan(0.5), select(second, on.y.sub(0.45).max(0), on.y.min(0.45)), on.y).toConst();
    If(is('bulbHead').or(is('lensClear').and(front)), () => { out.assign(vec3(1, 0.86, 0.66).mul(beam).mul(select(is('bulbHead'), 60000, 1700))); })
      .ElseIf(is('bulbTail').or(is('lensRed')), () => { out.assign(vec3(1, 0.035, 0.02).mul(red).mul(select(is('bulbTail'), 9000, 2600))); })
      .ElseIf(is('bulbTurn').or(is('lensAmber')), () => { out.assign(vec3(1, 0.36, 0.04).mul(turn.mul(4).add(select(front, on.x, 0).mul(0.25))).mul(select(is('bulbTurn'), 6000, 1700))); })
      .ElseIf(is('bulbReverse'), () => { out.assign(vec3(1, 0.93, 0.8).mul(reverse).mul(4000)); });
    return out;
  })();

  const snowed: Node = live ? cell(5, row).z : select(cell(4, row).y.lessThan(0), 0, 1);
  const color = (cuts: boolean): Node => Fn(() => {
    const base = textureLoad(looks, ivec2(mat.toInt(), int(0))).toConst(), metal = textureLoad(looks, ivec2(mat.toInt(), int(1))).x.toVar();
    const paint = head(0).toConst(), second = head(1).toConst(), grime = head(2).toConst(), misc = head(4).toConst();
    const plane = flatUV().toConst(), n = vNormal.normalize().toConst(), up = n.y.toConst(), ao = vInfo.y.toConst(), edge = vInfo.z.toConst();
    const near = (cheap ? texture(library.detail, plane.mul(1.35)).level(1) : texture(library.detail, plane.mul(1.35))).toConst(), wide = texture(library.detail, plane.mul(0.31).add(second.w.mul(7))).toConst();
    const at: Node = vUV.toConst(), plate = at.x.lessThan(0.125).and(at.y.lessThan(0.0625)).toConst(), number = misc.x.round().toConst();
    const mark = texture(library.decals, select(is('decal'), at.add(select(plate, vec2(number.mod(8).div(8), number.div(8).floor().div(16)), vec2(0))), at)).toConst();
    const grain = texture(library.wood, at.mul(1.4)).toConst();
    // Whoever drives the boat looks through its canopy. The rim stays, so it is still a roof.
    if (cuts && live) { const cut = cell(5, row).x.toConst(); Discard(cut.greaterThan(0.01).and(vRest.y.greaterThan(2.2)).and(vRest.x.abs().lessThan(1.36)).and(vRest.z.abs().lessThan(4.6)).and(cut.greaterThan(interleavedGradientNoise(screenCoordinate.xy)))); }
    const c = base.rgb.toVar(), rough = base.w.toVar(), height = float(0).toVar(), body = float(0).toVar();
    glow.assign(vec3(0));

    If(mat.lessThan(2), () => {
      const own = select(is('paint'), paint.rgb, second.rgb).toConst(), sky = smoothstep(0.35, 0.95, up).toConst();
      // Twenty Texas summers: the roof and bonnet go chalky first.
      const tired = paint.w.mul(sky.mul(0.85).add(0.15)).mul(wide.r.mul(1.1).add(0.25)).clamp().toConst();
      c.assign(mix(own, own.mul(0.72).add(dot(own, vec3(0.3, 0.5, 0.2)).mul(0.16)).add(0.05), tired));
      rough.assign(mix(misc.z.mul(0.1).add(base.w), 0.66, tired).add(near.g.sub(0.5).mul(0.05)));
      metal.assign(misc.z.mul(0.4).mul(tired.oneMinus()));
      c.mulAssign(near.g.sub(0.5).mul(misc.z.mul(0.16)).add(1));
      const scratch = near.b.mul(smoothstep(0.35, 0.8, wide.g)).mul(paint.w.add(second.w).mul(0.5).add(0.12)).toConst();
      c.assign(mix(c, c.mul(0.6).add(0.12), scratch.mul(0.5))); rough.addAssign(scratch.mul(0.25));
      body.assign(1);
    });
    // Rust starts at seams, sills and arches and creeps out.
    const metalwork = mat.lessThan(3).or(is('steel')).or(is('iron')).or(is('alu')).toConst(), low = smoothstep(0.75, 0.25, vRest.y).toConst();
    const eaten = second.w.mul(0.62).add(edge.mul(second.w).mul(0.5)).add(low.mul(second.w).mul(0.22)).add(grime.w.mul(0.46)).toConst();
    const rust = smoothstep(0, 0.07, eaten.sub(near.r.mul(0.35).add(wide.r.mul(0.65))).add(near.g.sub(0.5).mul(0.12))).mul(select(metalwork, 1, 0)).toConst();
    c.assign(mix(c, mix(vec3(0.06, 0.023, 0.012), vec3(0.165, 0.058, 0.022), near.g.mul(wide.g.mul(0.7).add(0.5)).clamp()), rust)); rough.assign(mix(rough, 0.92, rust)); metal.mulAssign(rust.oneMinus()); height.subAssign(rust.mul(near.g.mul(0.0005).add(0.0003)));

    If(is('decal'), () => { if (cuts) Discard(mark.a.lessThan(0.45)); c.assign(mark.rgb); rough.assign(0.42); If(at.y.greaterThan(0.125).and(at.y.lessThan(0.375)), () => { metal.assign(0.85); rough.assign(0.22); }); })
      .ElseIf(is('gauge'), () => { c.assign(mark.rgb); glow.assign(mark.rgb.mul(head(3).x.min(1)).mul(14)); })
      .ElseIf(is('wood').or(is('woodDark')), () => { c.assign(base.rgb.mul(grain.r.mul(1.15).add(0.3))); rough.assign(grain.r.mul(-0.2).add(0.92)); height.assign(grain.r.mul(0.0035)); })
      .ElseIf(is('cloth').or(is('carpet')).or(is('canvas')).or(is('rope')), () => { c.mulAssign(near.g.mul(0.5).add(0.72)); c.mulAssign(wide.r.mul(0.35).add(0.8)); height.assign(near.g.mul(0.0006)); })
      .ElseIf(is('tyre'), () => { c.mulAssign(near.g.mul(0.4).add(0.8)); c.assign(mix(c, vec3(0.13, 0.11, 0.085), wide.r.mul(0.3).mul(grime.y.add(grime.x)).clamp())); })
      .ElseIf(is('trim').or(is('plastic')), () => { c.assign(mix(c, vec3(0.13), paint.w.mul(smoothstep(0, 0.8, up)).mul(0.6))); height.assign(near.g.mul(0.0002)); })
      .ElseIf(is('iron'), () => { height.assign(near.g.mul(0.001)); c.mulAssign(near.r.mul(0.6).add(0.7)); });

    // Dust settles on what faces up, road film climbs from the sills, mud flies off the tyres.
    const dust = grime.y.mul(smoothstep(-0.1, 0.9, up).mul(0.5).add(low.mul(0.75)).add(0.1)).mul(wide.r.mul(0.7).add(0.5)).mul(near.r.mul(0.3).add(0.85)).clamp(0, 0.85).toConst();
    c.assign(mix(c, vec3(0.27, 0.218, 0.15), dust.mul(0.78))); rough.assign(mix(rough, 0.86, dust)); metal.mulAssign(dust.mul(0.85).oneMinus());
    // Months in the rain: dirt runs down the sides in lines.
    if (!live) {
      const runs = texture(library.detail, vec2(plane.x.mul(1.9), plane.y.mul(0.09))).r.toConst(), lines = smoothstep(0.42, 0.72, runs).mul(up.abs().oneMinus().pow(2)).mul(grime.y.mul(0.6)).mul(body).toConst();
      c.assign(mix(c, vec3(0.12, 0.1, 0.075), lines)); rough.assign(mix(rough, 0.8, lines));
    }
    const splash = grime.x.mul(1.25).sub(vRest.y.mul(0.72)).add(wide.r.mul(0.5)).add(near.r.mul(0.32)).sub(0.42).toConst(), mud = smoothstep(0, 0.16, splash).mul(grime.x.greaterThan(0.01).select(1, 0)).toConst();
    c.assign(mix(c, vec3(0.105, 0.07, 0.041).mul(near.g.mul(0.5).add(0.75)), mud.mul(0.94))); rough.assign(mix(rough, 0.9, mud)); metal.mulAssign(mud.oneMinus()); height.addAssign(mud.mul(near.g).mul(0.001));
    const front = smoothstep(-0.6, -2.0, vRest.z).mul(0.6).add(0.32).toConst(), gore = grime.z.mul(front).mul(smoothstep(1.75, 0.7, vRest.y).mul(0.6).add(0.4)).toConst();
    const blood = smoothstep(0, 0.07, gore.sub(near.r.mul(0.5).add(wide.r.mul(0.5)).mul(0.9)).sub(0.03)).toConst();
    c.assign(mix(c, vec3(0.13, 0.006, 0.004).mul(near.g.mul(0.6).add(0.6)), blood.mul(0.93))); rough.assign(mix(rough, 0.32, blood)); metal.mulAssign(blood.oneMinus());
    const burnt = grime.w.mul(near.r.mul(0.5).add(0.75)).clamp().toConst();
    c.assign(mix(c, mix(vec3(0.018, 0.016, 0.015), vec3(0.2, 0.185, 0.175), smoothstep(0.35, 0.8, wide.r).mul(0.62)), burnt.mul(rust.mul(0.45).oneMinus()))); rough.assign(mix(rough, 0.95, burnt)); metal.mulAssign(burnt.oneMinus());

    // Rain and snow are laid along the car as well. Hidden corners and the cabin stay dry.
    const outside = smoothstep(0.35, 0.75, ao).toConst(), soft = is('cloth').or(is('carpet')).or(is('headliner')).toConst();
    const wet = environment.wetness.mul(outside).mul(smoothstep(-0.6, 0.6, up).mul(0.5).add(wide.g.mul(0.3)).add(0.25)).mul(select(soft, 0, 1)).clamp().toConst();
    c.mulAssign(mix(1, mix(0.86, 0.6, smoothstep(0.35, 0.9, rough)), wet)); rough.assign(mix(rough, rough.mul(0.3).add(0.03), wet));
    if (!cheap) { const bead = beads(plane, 62).x.mul(body).mul(outside).toConst(); height.addAssign(bead.mul(0.0016)); rough.assign(mix(rough, 0.06, bead)); }
    const lying = smoothstep(0, 0.3, environment.snow.mul(1.5).mul(snowed).sub(wide.r.mul(0.6)).sub(near.r.mul(0.25))).mul(smoothstep(0.45, 0.8, up.add(wide.r.sub(0.5).mul(0.3)))).mul(outside).mul(select(soft, 0, 1)).toConst();
    c.assign(mix(c, vec3(0.74, 0.78, 0.84), lying)); rough.assign(mix(rough, 0.85, lying)); metal.mulAssign(lying.oneMinus()); height.addAssign(lying.mul(near.r).mul(0.004));

    glow.addAssign(lamps().mul(mud.max(burnt).max(lying).oneMinus()));
    glow.addAssign(c.mul(misc.y.max(0)).mul(ao).mul(select(is('headliner').or(is('cloth')).or(is('plastic')).or(is('carpet')), 9, 0)));
    look.assign(vec4(rough.clamp(0.05, 1), metal, height, body));
    return vec4(c.mul(ao.mul(0.45).add(0.55)), 1);
  })();

  const plain: Node = Fn(() => {
    const base = textureLoad(looks, ivec2(mat.toInt(), int(0))).toConst(), metal = textureLoad(looks, ivec2(mat.toInt(), int(1))).x.toVar(), paint = head(0).toConst(), second = head(1).toConst(), grime = head(2).toConst(), misc = head(4).toConst();
    const up = vNormal.y.toConst(), ao = vInfo.y.toConst(), low = smoothstep(0.75, 0.25, vRest.y).toConst(), c = base.rgb.toVar(), rough = base.w.toVar();
    // Averages of what the close-up shader draws, so that nothing changes when a car comes nearer.
    If(mat.lessThan(2), () => { const own = select(is('paint'), paint.rgb, second.rgb).toConst(), tired = paint.w.mul(smoothstep(0.35, 0.95, up).mul(0.85).add(0.15)).mul(0.8).toConst(); c.assign(mix(own, own.mul(0.72).add(dot(own, vec3(0.3, 0.5, 0.2)).mul(0.16)).add(0.05), tired)); rough.assign(mix(misc.z.mul(0.1).add(base.w), 0.66, tired)); metal.assign(misc.z.mul(0.4)); })
      .ElseIf(is('decal'), () => { c.assign(vec3(0.4)); });
    const rust = smoothstep(0.2, 0.75, second.w.add(low.mul(second.w).mul(0.4)).add(grime.w.mul(0.5))).mul(select(mat.lessThan(3), 0.8, 0)).toConst(), dust = grime.y.mul(smoothstep(-0.1, 0.9, up).mul(0.42).add(low.mul(0.62)).add(0.08)).mul(0.85).clamp(0, 0.8).toConst(), mud = smoothstep(0, 0.4, grime.x.mul(1.25).sub(vRest.y.mul(0.72))).toConst();
    c.assign(mix(c, vec3(0.115, 0.042, 0.017), rust)); c.assign(mix(c, vec3(0.05, 0.045, 0.042), grime.w.mul(0.7))); c.assign(mix(c, vec3(0.27, 0.218, 0.15), dust.mul(0.78))); c.assign(mix(c, vec3(0.08, 0.053, 0.031), mud.mul(0.9)));
    const matt = rust.max(dust).max(mud).max(grime.w).toConst(); rough.assign(mix(rough, 0.88, matt)); metal.mulAssign(matt.oneMinus());
    const outside = smoothstep(0.35, 0.75, ao).toConst(), wet = environment.wetness.mul(outside).mul(up.mul(0.25).add(0.65)).toConst(), lying = smoothstep(0, 0.3, environment.snow.mul(1.5).mul(snowed).sub(0.42)).mul(smoothstep(0.45, 0.8, up)).mul(outside).toConst();
    c.mulAssign(mix(1, 0.8, wet)); rough.assign(mix(rough, rough.mul(0.3).add(0.03), wet)); c.assign(mix(c, vec3(0.74, 0.78, 0.84), lying)); rough.assign(mix(rough, 0.85, lying)); metal.mulAssign(lying.oneMinus());
    glow.assign(lamps()); look.assign(vec4(rough.clamp(0.05, 1), metal, 0, 0));
    return vec4(c.mul(ao.mul(0.45).add(0.55)), 1);
  })();

  /** Tilts the surface by the slope of a height worked out per pixel. */
  const bumped: Node = Fn(() => {
    const n = normalViewGeometry.normalize().toConst(), h = look.z.toConst(), px = dFdx(positionView).toConst(), py = dFdy(positionView).toConst();
    const r1 = cross(py, n).toConst(), r2 = cross(n, px).toConst(), det = dot(px, r1).toConst();
    const slope = sign(det).mul(dFdx(h).mul(r1).add(dFdy(h).mul(r2))).toConst();
    return det.abs().mul(n).sub(slope).normalize();
  })();

  // On an intact body the depth test can reject hidden fragments before any
  // lighting runs. Keep the full shader for decals, boat roofs and lens fades.
  const panel = (cuts: boolean) => {
    const m = new THREE.MeshStandardNodeMaterial();
    m.name = (live ? 'Vehicles' : 'Parked cars') + (cuts ? '' : ' body');
    m.positionNode = position(false, false); m.colorNode = color(cuts); m.roughnessNode = look.x; m.metalnessNode = look.y; m.emissiveNode = glow; m.aoNode = vInfo.y;
    if (!cheap) m.normalNode = bumped;
    surface(m, { sheltered: true, puddles: 0 });
    return m;
  };
  const open = panel(true), body = panel(false);
  // Before the lens a car goes away within 0.15 s. Nearly always this is one comparison.
  const gone: Node = vInfo.w.sub(vInfo.w.round()).div(GOES), stays: Node = gone.lessThan(0.01).or(gone.lessThan(interleavedGradientNoise(screenCoordinate.xy)));
  open.maskNode = stays;

  const far = new THREE.MeshStandardNodeMaterial(); far.name = `${open.name}, far`;
  far.positionNode = position(false, false); far.colorNode = plain; far.roughnessNode = look.x; far.metalnessNode = look.y; far.emissiveNode = glow; far.aoNode = vInfo.y; far.maskNode = stays;

  const clear = seeThrough(new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false })); clear.name = live ? 'Vehicle glass' : 'Parked glass';
  clear.positionNode = position(true, false);
  clear.colorNode = Fn(() => {
    const grime = head(2).toConst(), misc = head(4).toConst(), plane = flatUV().toConst(), pane = is('glass').or(is('water')).toConst(), n = vNormal.normalize().toConst();
    const wide = texture(library.detail, plane.mul(0.6)).toConst(), near = texture(library.detail, plane.mul(2.1)).toConst();
    const hit = live ? select(vState.x.greaterThan(0), vState.yzw, vec3(0)) : vec3(0, 1.1, -0.9);
    const across = select(n.x.abs().greaterThan(0.6), vRest.zy.sub(hit.zy), vRest.xy.sub(hit.xy)).toConst();
    const web = texture(library.crack, across.div(1.25).add(0.5).clamp(0.002, 0.998)).r.toConst(), crumbs = texture(library.crack, across.mul(2.6)).toConst(), broken = vState.x.fract().toConst();
    // Winding down looks the same as cutting the pane at a falling height, and nothing can poke out of the door.
    const edgeAt = vState.x.floor().mul(WOUND).toConst(); Discard(edgeAt.greaterThan(0).and(vRest.y.greaterThan(edgeAt)));
    const facing = normalViewGeometry.dot(positionViewDirection).abs().toConst(), rim = facing.oneMinus().pow(4).toConst();
    const tint = select(pane, vec3(0.012, 0.017, 0.016), select(is('lensRed'), vec3(0.42, 0.012, 0.01), select(is('lensAmber'), vec3(0.55, 0.17, 0.01), vec3(0.03)))).toVar();
    const alpha = select(pane, misc.w.mod(4).mul(0.55).mul(smoothstep(-0.2, 0.5, vRest.z).mul(0.7).add(0.3)).add(0.2), select(is('lensClear'), 0.16, 0.8)).toVar();
    // Dust, with the swept arcs left clearer by the wipers.
    const film = grime.y.mul(0.34).add(grime.x.mul(0.25)).mul(wide.r.mul(0.8).add(0.35)).mul(near.r.mul(0.4).add(0.8)).toVar();
    // Two blades leave two clean fans on the truck's windscreen, and a rim of dirt where they turn.
    if (live) If(pane.and(cell(5, row).w.greaterThan(0.5)).and(n.z.lessThan(-0.35)).and(vRest.z.lessThan(0)), () => {
      const y = vRest.y.sub(1.12).mul(1.25).toConst(), a = vec2(vRest.x.add(0.5), y).length().toConst(), b = vec2(vRest.x.sub(0.1), y).length().toConst(), ring = (r: Node): Node => smoothstep(0.13, 0.16, r).mul(smoothstep(0.56, 0.53, r));
      film.assign(mix(film.mul(1.9).add(grime.y.mul(0.16)), film.mul(0.22), max(ring(a), ring(b))).add(grime.y.mul(0.3).mul(smoothstep(0.012, 0, a.sub(0.55).abs().min(b.sub(0.55).abs())))));
    });
    const lying = environment.snow.mul(smoothstep(0.25, 0.75, normalLocal.y.add(wide.r.mul(0.3)))).mul(snowed).clamp().toConst();
    tint.assign(mix(tint, vec3(0.2, 0.17, 0.12), film)); alpha.assign(max(alpha, film.mul(0.75)));
    const lines = max(web.mul(smoothstep(0, 0.35, broken)), crumbs.g.mul(smoothstep(0.45, 0.8, broken)).mul(0.75)).mul(select(pane, 1, 0)).toConst();
    tint.assign(mix(tint, vec3(0.5, 0.55, 0.55), lines)); alpha.assign(max(alpha, lines.mul(0.8)));
    // A cold morning: some cars are fogged from inside, with clear runs where it ran down. A hole lets it out. Rain stands on the glass in beads.
    if (!live) {
      const luck = head(1).w.mul(57.3).add(misc.x.mul(0.37)).fract().toConst(), runs = texture(library.detail, vec2(plane.x.mul(2.3), plane.y.mul(0.13))).r.toConst();
      const fogged = smoothstep(0.62, 0.95, luck.add(environment.wetness.mul(0.35))).mul(smoothstep(0.5, 0.68, runs).mul(0.7).oneMinus()).mul(wide.r.mul(0.6).add(0.55)).mul(select(pane.and(broken.lessThan(0.3)), 1, 0)).mul(grime.w.lessThan(0.3).select(1, 0)).clamp().toConst();
      tint.assign(mix(tint, vec3(0.36, 0.39, 0.41), fogged)); alpha.assign(max(alpha, fogged.mul(0.82)));
    }
    if (!cheap) { const bead = beads(plane, 74).toConst(), there = bead.x.mul(select(pane, 1, 0)).toConst(); tint.assign(mix(tint, mix(vec3(0.32, 0.36, 0.4), vec3(0.012), smoothstep(-0.5, 0.6, bead.y)), there)); alpha.assign(max(alpha, there.mul(0.6))); }
    tint.assign(mix(tint, vec3(0.72, 0.76, 0.8), lying.mul(0.95))); alpha.assign(max(alpha, lying));
    const gore = smoothstep(0, 0.06, grime.z.mul(0.8).sub(near.r.mul(0.55).add(wide.r.mul(0.45))).sub(0.08)).mul(select(vRest.z.lessThan(0), 1, 0)).toConst();
    tint.assign(mix(tint, vec3(0.12, 0.005, 0.004), gore)); alpha.assign(max(alpha, gore.mul(0.85)));
    glow.assign(lamps().mul(0.75));
    look.assign(vec4(mix(0.045, 0.6, max(film, lying)).add(lines.mul(0.25)), 0, 0, 0));
    alpha.assign(mix(alpha, 1, rim.mul(0.75)));
    return vec4(tint.mul(alpha), alpha.clamp());
  })();
  clear.maskNode = stays; clear.roughnessNode = look.x; clear.metalnessNode = float(0); clear.emissiveNode = glow;

  const shadow = new THREE.MeshStandardNodeMaterial(); shadow.name = 'Vehicle shadow'; shadow.positionNode = position(false, true); shadow.colorNode = vec4(0.05, 0.05, 0.05, 1);
  // What the lean renderer reads instead of the shaders above.
  for (const m of [open, far, clear]) m.userData.lean = { kind: m === clear ? 'carGlass' : 'car', rows, rig: library.rig, looks, live };
  shadow.userData.lean = { skip: true };
  return { body, open, far, clear, shadow };
}

/** One template per mission. Every boat shares its prepared geometry and glass. */
export function glassFloor(): THREE.Mesh {
  const pane = new THREE.PlaneGeometry(1.46, 5.2).rotateX(-Math.PI / 2).translate(0, -0.06, 0.7);
  const mesh = new THREE.Mesh(pane, wellMaterial());
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;
  mesh.name = 'Glass floor';
  return mesh;
}

export function prepareWell(mission?: string): THREE.Mesh | undefined {
  return mission === '05-still-water' || mission === '07-high-water' ? glassFloor() : undefined;
}
