import * as T from 'three/webgpu';
import { environment, moving, render, surface } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { BONES, FACE_ROW, FACES, type Sheets } from './data.ts';

const { Fn, If, attribute, dot, faceDirection, float, hash, int, ivec2, max, mix, normalGeometry, normalLocal, normalMap, normalView, normalWorld, positionGeometry, positionWorld, select, smoothstep, texture, textureLoad, uniformArray, uv, varying, vec2, vec3, vec4, vertexIndex } = tsl;

/** Texels of one person in the table: bones now, bones a frame ago, six expressions, then dirt, soot, blood and the height of the ground. */
export const WIDTH = BONES * 6 + 3,
  STRIDE = WIDTH * 4,
  FACE_AT = BONES * 6;

// Same order as LAYERS in tools/characters/players/cloth.py, then the ones tools/characters/people/wear.py adds.
const NAMES = ['denim', 'canvas', 'jersey', 'nylon', 'flannel', 'leather', 'rubber', 'webbing', 'metal', 'plastic', 'rib', 'stitch', 'fleece', 'skin', 'eye', 'hair', 'glass', 'print', 'indigo', 'pyjama', 'terry', 'tartan', 'floral', 'wool', 'hivis', 'knit'];
/** Repeats per metre, roughness, metalness, strength of the weave. */
const LOOK: number[][] = [
  [3.3, 0.86, 0, 1.1], [3.8, 0.88, 0, 1.1], [3.7, 0.93, 0, 1], [3.7, 0.6, 0, 0.5], [3.7, 0.94, 0, 1], [2.5, 0.5, 0, 1], [14, 0.78, 0, 0.6], [20, 0.75, 0, 1], [6, 0.32, 1, 0.3], [8, 0.45, 0, 0.3],
  [1.7, 0.92, 0, 1.3], [60, 0.7, 0, 1], [3.7, 0.96, 0, 1.2], [30, 0.46, 0, 0.35], [1, 0.05, 0, 0], [1, 0.5, 0, 0], [1, 0.03, 0, 0], [1, 0.8, 0, 0], [3.7, 0.85, 0, 1.1],
  [4.2, 0.9, 0, 0.8], [5.5, 0.98, 0, 1.6], [3.2, 0.95, 0, 1.1], [4.2, 0.88, 0, 0.8], [3.4, 0.95, 0, 0.9], [4, 0.7, 0, 0.6], [2.4, 0.95, 0, 1.6],
];
/** Which picture of the cloth sheet a layer reads. */
const PICTURE = NAMES.map((n, i) => ({ pyjama: 4, terry: 12, tartan: 12, floral: 4, wool: 12, hivis: 3, knit: 10 })[n] ?? i);
const layerOf = (name: string) => NAMES.indexOf(name);
const linear = (c: Node): Node => c.pow(2.2);

export interface Looks {
  body: T.MeshStandardNodeMaterial;
  hair: T.MeshStandardNodeMaterial;
}
/** One material for everything solid and one for hair, for all people at once. Bones, faces and dirt come from tables. */
export function looks(sheets: Sheets, table: T.DataTexture, faces: T.DataTexture, tier: string): Looks {
  const high = tier === 'high' || tier === 'medium';
  // x: line in the table, y: first texel in the sheet of expressions, z: vertices in the face, w: a random number.
  const me: Node = attribute('person', 'vec4');
  const place = (old: boolean): Node =>
    Fn(() => {
      const row = int(me.x),
        bones: Node = attribute('skinIndex', 'vec4'),
        weight: Node = attribute('skinWeight', 'vec4'),
        p = positionGeometry.toVar(),
        n = normalGeometry;
      // Expressions move only the first vertices of a person, and only near the camera are they looked up.
      If(float(vertexIndex).lessThan(me.z), () => {
        const a = textureLoad(table, ivec2(int(FACE_AT), row)).toConst(),
          b = textureLoad(table, ivec2(int(FACE_AT + 1), row)).toConst();
        for (let k = 0; k < FACES; k++) {
          const at = int(me.y).add(int(me.z).mul(k)).add(int(vertexIndex)).toConst(),
            amount = k < 4 ? a[(['x', 'y', 'z', 'w'] as const)[k]] : b[(['x', 'y'] as const)[k - 4]];
          p.addAssign(textureLoad(faces, ivec2(at.mod(FACE_ROW), at.div(FACE_ROW))).xyz.mul(amount));
        }
      });
      // The normal has to be one expression: three.js works it out in a pass of its own, where a sum kept in a variable starts at nothing again.
      const turned: Node[] = [];
      const at = vec3(0).toVar(),
        q = vec4(p, 1).toConst();
      for (const c of ['x', 'y', 'z', 'w'] as const) {
        const base = int(bones[c]).mul(3).add(old ? BONES * 3 : 0).toConst(),
          r0 = textureLoad(table, ivec2(base, row)).toConst(),
          r1 = textureLoad(table, ivec2(base.add(1), row)).toConst(),
          r2 = textureLoad(table, ivec2(base.add(2), row)).toConst();
        at.addAssign(vec3(dot(r0, q), dot(r1, q), dot(r2, q)).mul(weight[c]));
        if (!old) turned.push(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)).mul(weight[c]));
      }
      if (!old) normalLocal.assign(turned.reduce((a, b) => a.add(b)).normalize());
      // A gown spreads on the ground when somebody kneels in it. It does not sink in.
      at.y.assign(max(at.y, textureLoad(table, ivec2(int(FACE_AT + 2), row)).w));
      return at;
    }, 'vec3')();
  const placed = moving(place(false), place(true));
  const table3: Node = varying(Fn(() => textureLoad(table, ivec2(int(FACE_AT + 2), int(me.x))))());
  const tint: Node = attribute('tint', 'vec4'),
    extra: Node = attribute('extra', 'vec4'),
    layerAt: Node = extra.x.mul(255).add(0.5).floor();
  const look: Node = varying(uniformArray(LOOK.map((v) => new T.Vector4(...(v as [number, number, number, number]))), 'vec4').element(layerAt.toInt()));
  // Layer, its picture, which skin, and how high on the body. There are few slots between the stages, so they share one.
  const kind: Node = varying(vec4(layerAt, uniformArray(PICTURE, 'float').element(layerAt.toInt()), extra.w.mul(255), positionGeometry.y));
  const is = (name: string): Node => kind.x.sub(layerOf(name)).abs().lessThan(0.5);
  const eye: Node = is('eye');

  const body = new T.MeshStandardNodeMaterial({ side: T.DoubleSide });
  body.positionNode = placed;
  const weave: Node = texture(sheets.detail, uv().mul(look.x)).depth(kind.y.add(0.5).floor().toInt()),
    folds: Node = texture(sheets.folds, uv().mul(1.9)),
    broad: Node = texture(sheets.folds, vec2(uv().x.mul(0.8).sub(uv().y.mul(0.6)), uv().x.mul(0.6).add(uv().y.mul(0.8))).mul(0.83).add(0.37)),
    face: Node = texture(sheets.skins, uv()).depth(kind.z.add(0.5).floor().toInt()),
    // Skins come in pairs, young, middle-aged and old, then the dark ones.
    // The last sheet is the child's.
    age: Node = select(kind.z.lessThan(5.5), kind.z.mul(0.5).floor(), select(kind.z.lessThan(7.5).or(kind.z.greaterThan(9.5)), float(0), float(2))),
    pores: Node = texture(sheets.relief, uv()).depth(age.add(0.5).floor().toInt());
  const stripe = (x: Node, middle: number, half: number): Node => smoothstep(half + 0.03, half, x.sub(middle).abs());
  const cloth = Fn(() => {
    const w = weave.b.toConst(),
      base = linear(tint.rgb).toVar(),
      m = uv().toConst();
    If(is('flannel'), () => {
      const p = m.mul(11).fract().toConst(),
        dark = stripe(p.x, 0.25, 0.25).add(stripe(p.y, 0.25, 0.25)).mul(0.5);
      base.assign(mix(mix(base, vec3(0.012, 0.011, 0.012), dark), vec3(0.42, 0.36, 0.26), max(stripe(p.x, 0.75, 0.015), stripe(p.y, 0.75, 0.015)).mul(0.5)));
    });
    If(is('pyjama'), () => {
      const p = m.x.mul(26).fract().toConst();
      base.assign(mix(base, vec3(0.55, 0.55, 0.52), stripe(p, 0.5, 0.17).mul(0.75)));
      base.assign(mix(base, base.mul(0.4), stripe(p, 0.14, 0.03).mul(0.7)));
    });
    If(is('tartan'), () => {
      const p = m.mul(5.5).fract().toConst();
      base.assign(mix(base, vec3(0.015, 0.03, 0.022), stripe(p.x, 0.3, 0.2).add(stripe(p.y, 0.3, 0.2)).mul(0.46)));
      base.assign(mix(base, vec3(0.34, 0.26, 0.10), max(stripe(p.x, 0.78, 0.012), stripe(p.y, 0.78, 0.012)).mul(0.6)));
    });
    If(is('floral'), () => {
      // Small printed flowers, scattered, never two alike.
      const p = m.mul(24).toConst(),
        cell = p.floor().toConst(),
        r = hash(cell.x.mul(17).add(cell.y.mul(59))).toConst(),
        d = p.fract().sub(vec2(r.mul(0.4).add(0.3), hash(cell.x.mul(31).add(cell.y.mul(7))).mul(0.4).add(0.3))).toConst(),
        petal = d.length().sub(d.y.atan(d.x).mul(5).cos().mul(0.05)).toConst();
      base.assign(mix(base, select(r.greaterThan(0.5), vec3(0.24, 0.05, 0.075), vec3(0.06, 0.10, 0.20)), smoothstep(0.21, 0.17, petal).mul(0.8)));
      base.assign(mix(base, vec3(0.45, 0.33, 0.10), smoothstep(0.07, 0.05, petal).mul(0.8)));
    });
    const c = base.mul(w.mul(1.5).add(0.25)).mul(mix(1, broad.a.mul(0.5).add(0.75), 0.35)).toConst();
    return mix(c, c.mul(1.7).add(0.012), extra.y.mul(0.5).add(smoothstep(0.52, 0.8, folds.b).mul(extra.z).mul(0.3)).mul(0.35).clamp());
  });
  const skin = Fn(() => {
    const c = face.rgb.pow(2.2).mul(linear(tint.rgb)).toVar(),
      beard = extra.y.toConst();
    // Stubble is roots close up and a grey shade from further off.
    c.assign(mix(c, c.mul(vec3(0.42, 0.43, 0.46)), beard.mul(0.55)));
    c.assign(mix(c, vec3(0.018, 0.014, 0.013), beard.mul(pores.a.oneMinus()).mul(0.6)));
    c.assign(c.mul(mix(vec3(1, 0.84, 0.76), vec3(1), smoothstep(0.3, 0.95, tint.a))));
    return c;
  });
  const ball = Fn(() => {
    const at = uv().toConst(),
      r = at.length().toConst(),
      a = at.y.atan(at.x).toConst(),
      fibres = hash(a.mul(28).floor()).mul(0.4).add(a.mul(41).sin().mul(0.15)).add(0.75);
    const iris = linear(tint.rgb).mul(fibres).mul(smoothstep(0.12, 0.42, r).mul(0.7).add(0.6)).mul(smoothstep(0.5, 0.42, r).mul(0.75).add(0.25)),
      white = mix(vec3(0.5, 0.44, 0.4), vec3(0.42, 0.24, 0.19), smoothstep(0.62, 1, r));
    // Teeth and tongue share the layer. Their wear says so, and they bring their own colour.
    const wet = mix(vec3(0.004), mix(iris, white, smoothstep(0.455, 0.505, r)), smoothstep(0.155, 0.18, r)).mul(smoothstep(0.95, 0.2, at.y).mul(0.4).add(0.6));
    return select(extra.y.greaterThan(0.3), linear(tint.rgb), wet);
  });
  const glass: Node = is('glass'),
    // At the coarse levels hair is a part of the body and cut out hard: there it is a few pixels wide.
    tress: Node = is('hair'),
    lock: Node = texture(sheets.hair, uv());
  body.colorNode = Fn(() => {
    const out = vec3(0.02).toVar();
    If(is('skin'), () => {
      out.assign(skin());
    })
      .ElseIf(eye, () => {
        out.assign(ball());
      })
      .ElseIf(tress, () => {
        out.assign(linear(tint.rgb).mul(lock.r.mul(1.7).add(0.2)));
      })
      .Else(() => {
        out.assign(cloth());
      });
    return out;
  })();
  // Lenses are a fine screen of holes: a few people wear glasses, and nothing here is sorted.
  const grain: Node = tsl.screenCoordinate.xy.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract(), whole: Node = tress.not().or(lock.a.greaterThan(0.45)).and(glass.not().or(grain.lessThan(0.14)));
  // Whoever stands at the lens goes through the same screen. Their shadow stays.
  const stays: Node = varying(Fn(() => textureLoad(table, ivec2(int(FACE_AT + 1), int(me.x))).z.oneMinus())());
  body.maskNode = whole.and(stays.greaterThan(0.99).or(grain.lessThan(stays)));
  body.maskShadowNode = whole;
  // Light that enters skin comes out a little further on, red furthest.
  body.emissiveNode = Fn(() => {
    const glow = vec3(0).toVar();
    if (high)
      If(is('skin'), () => {
        const l = environment.sunDirection,
          d = normalWorld.dot(l).toConst(),
          reach = vec3(0.34, 0.16, 0.1),
          spread = max(d.add(reach).div(reach.add(1)), 0).pow(1.4).sub(max(d, 0)),
          sun = render.sun ? render.sun.sunAtPoint(positionWorld.add(l.mul(0.05))) : float(1),
          c = skin().toConst();
        glow.assign(c.mul(max(spread, 0)).mul(environment.sunColor).mul(sun).div(Math.PI).mul(0.45).add(c.mul(environment.groundRadiance).mul(normalWorld.y.mul(-0.5).add(0.5)).mul(0.22)));
      });
    return glow;
  })();
  const rough = select(is('skin'), pores.b.add(extra.z.mul(-0.35)), select(eye, 0.05, look.y.add(weave.b.sub(0.5).mul(-0.12))));
  body.roughnessNode = rough;
  body.metalnessNode = look.z;
  body.aoNode = select(is('skin'), tint.a.mul(0.75).add(0.25), select(eye, 0.9, tint.a));
  body.normalNode = Fn(() => {
    const n = vec2(0).toVar();
    If(is('skin'), () => {
      n.assign(pores.rg.sub(0.5).mul(2).mul(1.1));
    }).ElseIf(eye.or(tress).not(), () => {
      const s = broad.rg.sub(0.5).mul(2).toConst(),
        loose = extra.z;
      n.assign(weave.rg.sub(0.5).mul(2).mul(look.w).mul(high ? 0.8 : 0.6).add(folds.rg.sub(0.5).mul(2).mul(loose).mul(0.3)).add(vec2(s.x.mul(0.8).add(s.y.mul(0.6)), s.y.mul(0.8).sub(s.x.mul(0.6))).mul(loose).mul(0.24)));
    });
    // Teeth and tongue have no texture coordinates to work a relief out from. What comes out for them is not a number.
    return select(eye, normalView, normalMap(vec3(n.mul(0.5).add(0.5), 1), vec2(faceDirection, faceDirection)));
  })();
  surface(body, {
    porosity: 0.8,
    puddles: 0,
    snow: 0.35,
    // Dirt climbs from the shoes, soot falls from above.
    dirt: table3.x.mul(smoothstep(0.9, 0.1, kind.w).mul(1.6).add(0.5)).mul(select(eye, 0, 1)),
    soot: table3.y.mul(smoothstep(0.7, 1.6, kind.w).mul(0.6).add(0.4)).mul(select(eye, 0, 1)),
    blood: table3.z.mul(select(eye, 0, 1)),
    height: folds.b,
  });

  // Dithered by coverage: the antialiasing turns the dither into soft strand ends.
  const hair = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, alphaHash: true }),
    strand: Node = texture(sheets.hair, uv());
  hair.positionNode = placed;
  hair.colorNode = linear(tint.rgb).mul(strand.r.mul(1.7).add(0.2)).add(strand.r.pow(3).mul(0.012));
  hair.opacityNode = strand.a.mul(1.25).clamp();
  hair.maskNode = stays.greaterThan(0.99).or(grain.lessThan(stays));
  hair.maskShadowNode = tsl.bool(true);
  hair.roughnessNode = float(0.56).add(strand.r.oneMinus().mul(0.28));
  hair.metalnessNode = float(0);
  hair.aoNode = tint.a.mul(0.55).add(0.45);
  surface(hair, { porosity: 0.5, puddles: 0, snow: 0.3 });
  body.name = 'People';
  hair.name = 'People hair';
  return { body, hair };
}
