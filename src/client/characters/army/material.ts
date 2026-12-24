import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import { environment, moving, render, skyOpen, surface } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { BONES, type ArmyData } from './data.ts';
import { DRESS_WORDS, PartFlag } from './outfit.ts';

const {
  Fn,
  If,
  storage,
  uniform,
  uniformArray,
  property,
  varyingProperty,
  vertexIndex,
  texture,
  float,
  uint,
  vec2,
  vec3,
  vec4,
  mat3,
  mix,
  smoothstep,
  normalLocal,
  positionWorld,
  positionView,
  cameraViewMatrix,
  faceDirection,
  dot,
  cross,
  select,
} = tsl;

export interface CrowdBuffers {
  vertices: THREE.StorageBufferAttribute;
  morphs: THREE.StorageBufferAttribute;
  bones: THREE.StorageBufferAttribute;
  dress: THREE.StorageBufferAttribute;
  parts: THREE.StorageBufferAttribute;
  fit: THREE.StorageBufferAttribute;
  slots: number;
}

// Same order as MATS in tools/characters/army/kitlib.py.
const M = {
  skin: 0,
  mail: 1,
  steel: 2,
  iron: 3,
  linen: 4,
  wool: 5,
  quilt: 6,
  leather: 7,
  wood: 8,
  hair: 9,
  rope: 10,
  paint: 11,
  sign: 12,
  brass: 13,
  fur: 14,
  straw: 15,
  eye: 16,
  teeth: 17,
  glass: 18,
  bone: 19,
  hide: 20,
};
/** Two materials need no detail of their own, so their layers hold something everybody shares: thrown mud and hanging cloth. */
const CLODS = M.eye,
  DRAPE = M.teeth;
/** Texture repeats per metre, metalness, how much the scan's light and dark shows, normal strength. */
const LOOK: [number, number, number, number][] = [
  [26, 0, 0.35, 0.3],
  [19, 1, 1, 1],
  [2.2, 1, 1, 0.55],
  [2.6, 1, 1, 0.9],
  [7, 0, 0.9, 0.9],
  [6, 0, 0.8, 0.9],
  [6.25, 0, 1, 1],
  [3.2, 0, 0.7, 0.8],
  [1.6, 0, 1, 0.9],
  [9, 0, 0.8, 0.5],
  [9, 0, 1, 1],
  [1.7, 0, 1, 0.8],
  [1.4, 0.15, 0.6, 0.6],
  [3, 1, 1, 0.6],
  [5, 0, 1, 0.8],
  [9, 0, 1, 1],
  [1, 0, 0, 0],
  [1, 0, 0, 0],
  [1, 0, 0, 0],
  [5, 0, 0.6, 0.5],
  [1, 0, 0.6, 0.34],
];
// Same order as SLOTS. Entries with a negative first value are read from the soldier's dress at word -value.
const TINT: [number, number, number][] = [
  [0.52, 0.47, 0.37],
  [-32, 0, 0],
  [-35, 0, 0],
  [-36, 0, 0],
  [-37, 0, 0],
  [0.37, 0.367, 0.36],
  [0.6, 0.4, 0.3],
  [-38, 0, 0],
  [-40, 0, 0],
  [0.74, 0.5, 0.2],
  [0.021, 0.02, 0.02],
  [-39, 0, 0],
  [0.42, 0.018, 0.02],
  [0.68, 0.38, 0.012],
  [0.66, 0.66, 0.63],
  [0.33, 0.25, 0.14],
  [0.06, 0.12, 0.05],
  [0.2, 0.02, 0.018],
];

export function armyMaterial(
  data: ArmyData,
  b: CrowdBuffers,
  tier: TierName
): { solid: THREE.Material; rear: THREE.Material; hair: THREE.Material; shadow: THREE.Material; now: { value: number }; then: { value: number } } {
  const read = (a: THREE.StorageBufferAttribute, type: string): Node => storage(a, type, a.count).toReadOnly();
  const vertices = read(b.vertices, 'uint'),
    morphs = read(b.morphs, 'uint'),
    bones = read(b.bones, 'vec4'),
    dress = read(b.dress, 'uint'),
    parts = read(b.parts, 'uvec4'),
    fit = read(b.fit, 'vec4');
  const now: Node = uniform(0, 'uint'),
    then: Node = uniform(0, 'uint'),
    looks = uniformArray(
      LOOK.map((v) => new THREE.Vector4(...v)),
      'vec4'
    ),
    tints = uniformArray(
      TINT.map((v) => new THREE.Vector4(...v, 0)),
      'vec4'
    );
  const { detail, skin, hide, hair, charges } = data.textures;

  const vDelta: Node = varyingProperty('vec3', 'faceDelta');
  const vUv: Node = varyingProperty('vec2', 'aUv'),
    vBind: Node = varyingProperty('vec3', 'aBind'),
    vShade: Node = varyingProperty('vec4', 'aShade'),
    vKind: Node = varyingProperty('vec4', 'aKind'),
    vNormal: Node = varyingProperty('vec3', 'aNormal'),
    vBindNormal: Node = varyingProperty('vec3', 'aBindNormal');

  const word = (w: Node, shift: number, bits: number): Node => w.shiftRight(uint(shift)).bitAnd(uint((1 << bits) - 1));
  const colour = (w: Node): Node => vec3(float(word(w, 0, 10)), float(word(w, 10, 10)), float(word(w, 20, 10))).div(1023);
  const row = (from: Node, slot: Node, bone: Node, r: number): Node =>
    bones.element(
      from
        .add(slot.mul(uint(BONES)))
        .add(bone)
        .mul(uint(3))
        .add(uint(r))
    );

  /** Fetches, morphs and skins one vertex. Everything the fragment stage needs leaves through varyings. */
  const vertexStage = (full: boolean): Node => {
    const result = Fn(() => {
      const id = vertexIndex.toVar(),
        slot = word(id, 19, 12).toVar(),
        kit = word(id, 14, 5).toVar(),
        local = id.bitAnd(uint(0x3fff)).toVar(),
        at = slot.mul(uint(DRESS_WORDS)).toVar();
      const worn = dress.element(at.add(kit)).toVar(),
        part = parts.element(worn.bitAnd(uint(0xffff)).mul(uint(3))).toVar(),
        v = part.x.add(local).mul(uint(6)).toVar();
      const w0 = vertices.element(v).toVar(),
        w1 = vertices.element(v.add(uint(1))).toVar(),
        w3 = vertices.element(v.add(uint(3))).toVar(),
        w4 = vertices.element(v.add(uint(4))).toVar(),
        w5 = vertices.element(v.add(uint(5))).toVar();
      const p = vec3(float(word(w0, 0, 16)), float(word(w0, 16, 16)), float(word(w1, 0, 16)))
        .div(65535)
        .mul(2)
        .sub(1)
        .mul(data.range)
        .toVar();
      const e = vec2(float(word(w1, 16, 8)), float(word(w1, 24, 8)))
          .div(255)
          .mul(2)
          .sub(1)
          .toVar(),
        n = vec3(e, float(1).sub(e.x.abs()).sub(e.y.abs())).toVar();
      If(n.z.lessThan(0), () => {
        n.xy.assign(
          vec2(
            float(1)
              .sub(e.y.abs())
              .mul(select(e.x.greaterThanEqual(0), 1, -1)),
            float(1)
              .sub(e.x.abs())
              .mul(select(e.y.greaterThanEqual(0), 1, -1))
          )
        );
      });
      n.assign(n.normalize());
      const bind = p.mul(1).toVar(),
        about = dress.element(at.add(uint(43))).toVar(),
        head = word(about, 17, 6).toVar();
      if (full) {
        If(worn.bitAnd(uint(PartFlag.skull | PartFlag.jaw)).notEqual(uint(0)), () => {
          const f = head
            .mul(uint(4))
            .add(select(worn.bitAnd(uint(PartFlag.jaw)).notEqual(uint(0)), uint(2), uint(0)))
            .toVar();
          p.assign(p.mul(fit.element(f).xyz).add(fit.element(f.add(uint(1))).xyz));
          // The same cards on every chin would be a uniform. Length, width and lean are his own.
          If(worn.bitAnd(uint(PartFlag.jaw)).notEqual(uint(0)), () => {
            const own = dress.element(at.add(uint(44))).toVar(),
              long = float(word(own, 8, 8)).div(255).toVar(),
              wide = float(word(own, 2, 6)).div(63).toVar(),
              under = float(1.565).sub(p.y).max(0).toVar();
            p.y.addAssign(under.mul(long.mul(0.75).sub(0.3).negate()));
            p.x.mulAssign(under.mul(wide.sub(0.45).mul(3.2)).add(1).max(0.45));
            p.x.addAssign(under.mul(long.sub(0.5)).mul(0.16));
            p.z.addAssign(under.mul(wide.sub(0.5)).mul(-0.14));
          });
          // Sweep the fringe away from the eyes without shortening the hair at the ears.
          If(worn.bitAnd(uint(PartFlag.skull)).notEqual(uint(0)), () => {
            const fringe = smoothstep(-0.085, -0.142, p.z).mul(smoothstep(0.11, 0.058, p.x.abs()));
            p.y.addAssign(float(1.693).sub(p.y).max(0).mul(fringe));
          });
        });
        const face = dress.element(at.add(uint(45))).toVar(),
          face2 = dress.element(at.add(uint(46))).toVar();
        If(
          worn
            .bitAnd(uint(PartFlag.morph))
            .notEqual(uint(0))
            .and(face.bitOr(face2.bitAnd(uint(0xffff))).notEqual(uint(0))),
          () => {
            const m = part.y.add(local).mul(uint(6)).toVar();
            for (let i = 0; i < 6; i++) {
              const w = morphs.element(m.add(uint(i))).toVar(),
                amount = float(i < 4 ? word(face, i * 8, 8) : word(face2, (i - 4) * 8, 8)).div(255);
              p.addAssign(
                vec3(float(word(w, 0, 10)), float(word(w, 10, 10)), float(word(w, 20, 10)))
                  .sub(511.5)
                  .div(511.5)
                  .mul(0.04)
                  .mul(amount)
              );
            }
          }
        );
      }
      // Months of road: the hem of wool and linen is torn into its own ragged line. The packer marks the last 5 cm.
      const stuff = word(w5, 16, 5).toVar(),
        rim = float(word(w5, 8, 8)).div(255).toVar();
      If(
        stuff
          .equal(uint(M.linen))
          .or(stuff.equal(uint(M.wool)))
          .and(rim.greaterThan(0.02))
          .and(p.y.lessThan(0.95)),
        () => {
          const own = dress.element(at.add(uint(44))).toVar(),
            s1 = float(word(own, 0, 8)).mul(0.41),
            s2 = float(word(own, 8, 8)).mul(0.37),
            torn = float(word(dress.element(at.add(uint(42))), 24, 8)).div(255),
            turn = p.x.atan(p.z.add(0.02).negate()).toVar();
          const bite = turn.mul(5).add(s1).sin().mul(turn.mul(13).add(s2).sin()).max(0),
            teeth = turn.mul(47).add(s2).sin().mul(turn.mul(31).add(s1).sin()).mul(0.5).add(0.5);
          p.y.addAssign(rim.mul(rim).mul(bite.mul(0.09).add(teeth.mul(0.022))).mul(torn.mul(1.1).add(0.3)));
        }
      );
      If(worn.bitAnd(uint(PartFlag.under)).notEqual(uint(0)).and(p.y.greaterThan(0.46)).and(p.y.lessThan(1.2)), () => {
        // Trunk pieces draw in towards the spine, legs towards their own bone.
        const bone0 = word(vertices.element(v.add(uint(3))), 0, 8),
          leg = bone0.greaterThanEqual(uint(20)).and(worn.bitAnd(uint(PartFlag.drape)).equal(uint(0))),
          to = vec2(select(leg, select(p.x.lessThan(0), -0.095, 0.095), 0).sub(p.x), float(-0.02).sub(p.z)).toVar(),
          room = to.length().max(0.001).toVar();
        p.xz.addAssign(to.div(room).mul(room.mul(0.32).min(0.026)).mul(select(worn.bitAnd(uint(PartFlag.cloaked)).notEqual(uint(0)), smoothstep(1.2, 1.08, p.y).mul(smoothstep(-0.02, 0.03, p.z)), smoothstep(1.0, 0.93, p.y))).mul(smoothstep(0.46, 0.56, p.y)));
      });
      // One persistent low point with a rolled lip in the struck armour.
      // Bind-space coordinates keep it pinned through a stagger and a fall.
      const dent = dress.element(at.add(uint(59))).toVar();
      If(dent.notEqual(uint(0)).and(worn.bitAnd(uint(PartFlag.drape)).notEqual(uint(0))), () => {
        const centre = vec2(
          float(word(dent, 0, 10))
            .div(1023)
            .sub(0.5),
          float(word(dent, 10, 10)).div(511.5)
        );
        const hit = p.xy.sub(centre);
        const side = select(word(dent, 20, 1).equal(uint(0)), -1, 1);
        const dist = hit.length().toVar(),
          face = smoothstep(0.01, 0.075, p.z.mul(side));
        const crater = smoothstep(0.102, 0.008, dist).mul(face);
        p.z.subAssign(crater.mul(side).mul(0.026));
        n.xy.subAssign(hit.mul(crater).mul(10));
        n.assign(n.normalize());
      });
      const lost = dress.element(at.add(uint(63))).toVar();
      const b0 = word(w3, 0, 8).toVar(),
        weights = vec4(float(word(w4, 0, 8)), float(word(w4, 8, 8)), float(word(w4, 16, 8)), float(word(w4, 24, 8)))
          .div(255)
          .toVar();
      If(lost.notEqual(uint(0)), () => {
        weights.assign(vec4(1, 0, 0, 0));
      });
      const from = now.toVar(),
        r0 = row(from, slot, b0, 0).toVar(),
        r1 = row(from, slot, b0, 1).toVar(),
        r2 = row(from, slot, b0, 2).toVar(),
        x = r0.mul(weights.x).toVar(),
        y = r1.mul(weights.x).toVar(),
        z = r2.mul(weights.x).toVar();
      for (let i = 1; i < 4; i++) {
        const w = weights.element(uint(i));
        If(w.greaterThan(0), () => {
          const bone = word(w3, i * 8, 8).toVar();
          x.addAssign(row(from, slot, bone, 0).mul(w));
          y.addAssign(row(from, slot, bone, 1).mul(w));
          z.addAssign(row(from, slot, bone, 2).mul(w));
        });
      }
      const q = vec4(p, 1),
        world = vec3(dot(x, q), dot(y, q), dot(z, q)).toVar();

      const normal = vec3(dot(x.xyz, n), dot(y.xyz, n), dot(z.xyz, n)).normalize().toVar();
      if (full) {
        const delta = p.sub(bind);
        // Coats have no facial morphs. Reuse the varying for world gravity
        // expressed in the animated skin's local coordinates.
        vDelta.assign(
          select(word(w5, 16, 5).equal(uint(M.hide)), y.xyz.negate(), vec3(dot(x.xyz, delta), dot(y.xyz, delta), dot(z.xyz, delta)))
        );
      }
      normalLocal.assign(normal);
      vNormal.assign(normal);
      vBind.assign(bind);
      vBindNormal.assign(n);
      const uvWord = vertices.element(v.add(uint(2))).toVar();
      vUv.assign(tsl.unpackHalf2x16(uvWord));
      vShade.assign(vec4(float(word(w5, 0, 8)).div(255), float(word(w5, 8, 8)).div(255), float(word(w5, 16, 5)), float(word(w5, 21, 5))));
      vKind.assign(
        vec4(float(word(w5, 26, 3)), float(slot), float(id.shiftRight(uint(31))), float(worn.shiftRight(uint(16)).bitAnd(uint(4095))))
      );
      if (full) {
        const prev = (bone: Node) =>
          vec3(dot(row(then, slot, bone, 0), q), dot(row(then, slot, bone, 1), q), dot(row(then, slot, bone, 2), q));
        // Where he was a frame ago only steers the antialiasing. His strongest bone says it well enough, for a quarter of the reads.
        last.assign(world.add(prev(b0)).sub(vec3(dot(r0, q), dot(r1, q), dot(r2, q))));
      }
      // Only projected harness vertices carry a table of per-joint offsets.
      // Apply it to both palettes so the straps have the skin's velocity.
      If(w5.bitAnd(uint(0x80000000)).notEqual(uint(0)), () => {
        vUv.assign(vec2(bind.z.add(bind.x), bind.y));
        for (let i = 0; i < 4; i++) {
          If(weights.element(uint(i)).greaterThan(0), () => {
            const j = word(w3, 8 * i, 8).toVar(),
              e = vertices.element(uvWord.add(uint(i))).toVar();
            const offset = vec3(float(word(e, 0, 10)), float(word(e, 10, 10)), float(word(e, 20, 10)))
              .sub(512)
              .div(4096)
              .toVar();
            const shift = (source: Node) =>
              vec3(
                dot(row(source, slot, j, 0).xyz, offset),
                dot(row(source, slot, j, 1).xyz, offset),
                dot(row(source, slot, j, 2).xyz, offset)
              );
            world.addAssign(shift(from));
            if (full) last.addAssign(shift(then));
          });
        }
      });
      return world;
    }, 'vec3')();
    return result;
  };
  const last: Node = property('vec3', 'aLast');

  // ---------------------------------------------------------------- fragment
  const rough: Node = property('float', 'aRough'),
    metal: Node = property('float', 'aMetal'),
    occlusion: Node = property('float', 'aOcclusion'),
    bump: Node = property('vec3', 'aBump'),
    glow: Node = property('vec3', 'aGlow'),
    cover: Node = property('float', 'aCover');

  const divide = Fn(
    ([kind, x, y]: Node[]) => {
      const r = float(0).toVar();
      If(kind.lessThan(0.5), () => {
        r.assign(0);
      })
        .ElseIf(kind.lessThan(1.5), () => {
          r.assign(select(x.greaterThan(0), 1, 0));
        })
        .ElseIf(kind.lessThan(2.5), () => {
          r.assign(select(y.lessThan(-0.05), 1, 0));
        })
        .ElseIf(kind.lessThan(3.5), () => {
          r.assign(select(x.mul(y.add(0.05)).lessThan(0), 1, 0));
        })
        .ElseIf(kind.lessThan(4.5), () => {
          r.assign(select(x.add(y).abs().lessThan(0.32), 1, 0));
        })
        .ElseIf(kind.lessThan(5.5), () => {
          r.assign(select(y.add(x.abs().mul(0.95)).sub(0.15).abs().lessThan(0.22), 1, 0));
        })
        .ElseIf(kind.lessThan(6.5), () => {
          r.assign(select(y.mul(1.7).add(0.1).fract().lessThan(0.5), 1, 0));
        })
        .ElseIf(kind.lessThan(7.5), () => {
          r.assign(select(y.greaterThan(0.52), 1, 0));
        })
        .ElseIf(kind.lessThan(8.5), () => {
          r.assign(select(x.sub(y).abs().min(x.add(y).abs()).lessThan(0.2), 1, 0));
        })
        .Else(() => {
          r.assign(select(x.abs().max(y.abs()).greaterThan(0.8), 1, 0));
        });
      return r;
    },
    { kind: 'float', x: 'float', y: 'float', return: 'float' }
  );

  const fragmentStage = (cards: boolean): Node =>
    Fn(() => {
      const kind = vKind.add(0.5).floor().toVar(),
        mat = uint(vShade.z.add(0.5)).toVar(),
        // A cap is not cut from the coat: it takes the second wool.
        tintId = select(uint(kind.w).bitAnd(uint(2048)).notEqual(uint(0)).and(vShade.w.lessThan(2.5)), uint(3), uint(vShade.w.add(0.5))).toVar(),
        at = uint(kind.y).mul(uint(DRESS_WORDS)).toVar(),
        look = looks.element(mat).toVar(),
        own = (n: number | Node): Node => dress.element(at.add(typeof n === 'number' ? uint(n) : n));
      const about = own(43).toVar(),
        wearWord = own(42).toVar(),
        age = own(44).toVar(),
        dirt = float(word(wearWord, 0, 8)).div(255),
        wear = float(word(wearWord, 8, 8)).div(255),
        rust = float(word(wearWord, 16, 8)).div(255);
      const seed = vec2(float(word(age, 0, 8)), float(word(age, 8, 8)))
          .div(255)
          .toVar(),
        ao = vShade.x.toVar(),
        edge = vShade.y.toVar(),
        bind = vBind.toVar();
      const isSkin = mat.equal(uint(M.skin)),
        isEye = mat.equal(uint(M.eye));
      const coat = mat.equal(uint(M.hide));
      const uvMetric = select(coat, vUv.mul(16), select(isSkin, vUv.mul(vec2(0.375, 0.52)), vUv).mul(look.x)).toVar();
      const d = texture(detail, uvMetric)
          .depth(select(coat, uint(M.fur), mat))
          .toVar(),
        // Dirt is laid on from the front or from the side, whichever the cloth faces, so it never smears along the flanks.
        // The change from one to the other is scattered over a hand's breadth, or a polished helmet would show it as a seam.
        scatter = tsl.screenCoordinate.xy.floor().dot(vec2(0.06711056, 0.00583715)).fract().mul(52.982).fract().sub(0.5),
        side = vBindNormal.x.abs().sub(vBindNormal.z.abs()).add(scatter.mul(0.5)).greaterThan(0).toVar(),
        lay = (q: Node): Node => select(side, vec2(q.z, q.y.add(q.x.mul(0.5))), vec2(q.x, q.y.add(q.z.mul(0.5)))),
        flat = lay(bind).add(select(side, vec2(0.37, 0.11), vec2(0))).toVar(),
        flatX = lay(bind.dFdx()).toVar(),
        flatY = lay(bind.dFdy()).toVar(),
        stained = (layer: number, scale: number, shift: Node): Node =>
          texture(detail, flat.mul(scale).add(shift)).depth(uint(layer)).grad(flatX.mul(scale), flatY.mul(scale)),
        grime = stained(M.paint, 0.9, seed).toVar(),
        // Clods, splashes and dust need an edge a hand can feel.
        grit = stained(CLODS, 4.3, seed.yx.mul(3)).toVar(),
        // Lumps that use the whole range. Do not take this from the leather layer: its alpha is flat, and every edge turns into fog.
        fine = grit.a.sub(0.5).mul(0.8).add(0.5).toVar(),
        // The stain map is faint and all in the middle. Spread out, it tells dirty places from clean ones.
        blot = grime.a.sub(0.467).mul(3.4).add(0.5).clamp().toVar();
      const t = tints.element(tintId).toVar(),
        base = t.xyz.toVar();
      If(t.x.lessThan(-1), () => {
        base.assign(colour(own(uint(t.x.negate().add(0.5)))));
      });
      const metalness = look.y.toVar(),
        r = d.b.toVar();

      // Coats of arms, drawn from the bind pose so they sit still on the cloth.
      If(kind.x.greaterThan(0.5), () => {
        const chest = kind.x.lessThan(1.5),
          c = vec2(0).toVar(),
          scale = float(1).toVar();
        If(chest, () => {
          c.assign(vec2(bind.x.div(0.2).mul(select(vBindNormal.z.lessThan(0), 1, -1)), bind.y.sub(1.235).div(0.2)));
        })
          .ElseIf(kind.x.lessThan(2.5), () => {
            c.assign(vUv.div(0.27));
          })
          .ElseIf(kind.x.lessThan(3.5), () => {
            c.assign(vUv.div(0.5));
          })
          .Else(() => {
            c.assign(vUv.div(0.4));
          });
        const second = divide(float(word(about, 5, 4)), c.x, select(chest, c.y.max(-0.9), c.y));
        base.assign(mix(base, colour(own(33)), second));
        const a = c
            .mul(vec2(0.5, -0.5))
            .mul(select(chest, 1.02, 0.94))
            .add(0.5)
            .toVar(),
          inside = a.x
            .min(a.y)
            .greaterThan(0)
            .and(a.x.max(a.y).lessThan(1))
            .and(chest.not().or(vBindNormal.z.abs().greaterThan(0.25)));
        const sd = texture(charges, a.clamp(0.002, 0.998))
            .depth(word(about, 0, 5))
            .grad(a.dFdx(), a.dFdy()).r,
          soft = sd.fwidth().clamp(0.02, 0.4),
          on = smoothstep(float(0.5).sub(soft), float(0.5).add(soft), sd.sub(grime.a.sub(0.5).abs().mul(wear).mul(0.5)));
        base.assign(mix(base, colour(own(34)), select(inside, on, 0).mul(0.96)));
        // Sun and washing take the colour out of raised folds and edges.
        base.assign(
          mix(
            base,
            base
              .dot(vec3(0.3, 0.5, 0.2))
              .add(0.03)
              .mul(vec3(1.1, 1, 0.85)),
            wear.mul(0.3).add(fine.sub(0.5).mul(select(kind.x.greaterThan(1.5).and(kind.x.lessThan(2.5)), 0.6, 0.12))).clamp(0, 0.6)
          )
        );
      });
      base.mulAssign(mix(1, d.a.mul(2), look.z));

      const n2 = d.rg.mul(2).sub(1).mul(look.w).toVar(),
        light = vec3(0).toVar(),
        covered = float(1).toVar();
      If(coat, () => {
        // Only the first quadrant holds the horse. Soften the stretched
        // fur weave across the large moving muscles without blurring mane cards.
        const horse = vUv.x.lessThan(0.5).and(vUv.y.lessThan(0.5));
        const haunch = select(horse, smoothstep(0.04, 0.42, bind.z).mul(smoothstep(0.3, 0.74, bind.y)), 0).toVar();
        const footprint = haunch.mul(3.8).add(1);
        const hairMask = texture(hide, vUv).depth(0).grad(vUv.dFdx().mul(footprint), vUv.dFdy().mul(footprint)).toVar();
        base.mulAssign(mix(hairMask.rgb.pow(2.2).mul(4), vec3(0.92), haunch.mul(0.54)));
        n2.mulAssign(haunch.mul(0.76).oneMinus());
        // Dark horn, a dusty rim and the V of the frog on the underside.
        If(horse.and(bind.y.lessThan(0.16)), () => {
          const toe = bind.z.lessThan(0);
          const hoof = vec2(bind.x.abs().sub(select(toe, 0.274, 0.203)), bind.z.sub(select(toe, -0.386, 0.443))).div(
            select(toe, vec2(0.107, 0.125), vec2(0.127, 0.154))
          );
          const edge = smoothstep(0.73, 0.92, hoof.length());
          const frog = smoothstep(0.19, 0.035, hoof.x.abs().sub(hoof.y.add(0.39).mul(0.28)).abs());
          const sole = smoothstep(-0.3, -0.79, vBindNormal.y);
          const shade = vec3(0.076, 0.058, 0.042)
            .mul(grime.a.mul(0.76).add(0.63))
            .mul(mix(1, edge.mul(0.67).add(0.54).mul(frog.mul(0.52).oneMinus()), sole));
          base.assign(mix(base, shade, smoothstep(0.15, 0.062, bind.y).mul(0.91)));
          r.assign(mix(r, 0.71, sole));
        });
        If(uint(kind.w).bitAnd(uint(1)).notEqual(uint(0)), () => {
          covered.assign(hairMask.a);
        });
      });
      If(isSkin, () => {
        const dx = vUv.dFdx(),
          dy = vUv.dFdy(),
          tone = own(41).toVar(),
          layer = word(tone, 24, 4),
          s = texture(skin, vUv).depth(layer).grad(dx, dy).toVar(),
          px = vec2(1 / 1024, 1 / 1408).mul(tier === 'low' ? 2 : 1);
        const c = s.rgb
          .pow(2.2)
          .mul(vec3(float(word(tone, 0, 8)), float(word(tone, 8, 8)), float(word(tone, 16, 8))).div(96))
          .toVar();
        const hx = texture(skin, vUv.add(vec2(px.x, 0)))
            .depth(layer)
            .grad(dx, dy)
            .a.sub(s.a),
          hy = texture(skin, vUv.add(vec2(0, px.y)))
            .depth(layer)
            .grad(dx, dy)
            .a.sub(s.a);
        n2.assign(n2.mul(0.5).add(vec2(hx, hy).mul(-3.2)));
        const matt = float(0).toVar();
        const isFace = bind.y.greaterThan(1.44).and(bind.x.abs().lessThan(0.13)),
          hairTone = colour(own(38)).toVar();
        If(isFace, () => {
          const angle = bind.x.abs().atan(bind.z.add(0.05).negate()).toVar(),
            line = mix(1.722, 1.69, smoothstep(0.5, 1.15, angle))
              .sub(smoothstep(1.15, 2.6, angle).mul(0.11))
              .toVar(),
            style = word(about, 23, 2).toVar(),
            scalp = smoothstep(line.sub(0.006), line.add(0.01), bind.y).toVar();
          If(style.equal(uint(1)), () => {
            c.assign(
              mix(
                c,
                colour(own(38))
                  .mul(0)
                  .add(
                    c
                      .dot(vec3(0.33))
                      .mul(vec3(1.35, 1, 0.8))
                      .mul(1.35)
                  ),
                scalp.mul(0.75)
              )
            );
            scalp.mulAssign(0.16);
          })
            .ElseIf(style.equal(uint(2)), () => {
              scalp.mulAssign(smoothstep(0.7, 1.3, angle).mul(0.85).add(0.15));
            })
            .ElseIf(style.equal(uint(3)), () => {
              scalp.mulAssign(smoothstep(1.735, 1.72, bind.y).mul(0.9).add(0.1));
            });
          // Shorn heads are not eggs: short hairs with a direction, thin where the bone shows.
          const fuzz = stained(M.fur, 6.5, seed).toVar(),
            shorn = fuzz.a.sub(0.51).mul(4.5).toVar();
          c.assign(mix(c, hairTone.mul(0.5).mul(shorn.mul(0.8).add(1).clamp(0.3, 1.8)).add(c.mul(0.1)), scalp.mul(shorn.mul(0.25).add(0.84)).clamp(0, 0.95)));
          matt.assign(scalp);
          n2.addAssign(fuzz.rg.mul(2).sub(1).mul(scalp).mul(1.6));
          // Weather and collar: the nape is red and black.
          const nape = smoothstep(1.6, 1.53, bind.y).mul(smoothstep(0.0, 0.05, bind.z)).toVar();
          c.assign(mix(c, c.mul(vec3(0.82, 0.55, 0.47)), nape.mul(0.75)));
          c.mulAssign(smoothstep(0.52, 0.62, blot.mul(0.4).add(fine.mul(0.6))).mul(nape).mul(dirt.mul(0.6).add(0.25)).oneMinus());
          const stubble = edge.mul(float(word(about, 9, 8)).div(255));
          c.assign(mix(c, hairTone.mul(0.5).add(c.mul(0.35)), stubble.mul(fine.mul(0.5).add(0.45)).clamp(0, 0.85)));
          const scar = word(about, 26, 3).toVar();
          If(scar.greaterThan(uint(0)), () => {
            const a = vec2(0.028, 1.695).toVar(),
              z = vec2(0.045, 1.6).toVar();
            If(scar.equal(uint(2)), () => {
              a.assign(vec2(-0.05, 1.64));
              z.assign(vec2(-0.012, 1.585));
            })
              .ElseIf(scar.equal(uint(3)), () => {
                a.assign(vec2(-0.03, 1.72));
                z.assign(vec2(0.02, 1.69));
              })
              .ElseIf(scar.equal(uint(4)), () => {
                a.assign(vec2(0.055, 1.62));
                z.assign(vec2(0.03, 1.57));
              });
            const ab = z.sub(a),
              h = bind.xy.sub(a).dot(ab).div(ab.dot(ab)).clamp(),
              far = bind.xy.sub(a).sub(ab.mul(h)).length().add(fine.sub(0.5).mul(0.0022)),
              mark = smoothstep(0.0036, 0.0012, far).mul(select(bind.z.lessThan(-0.09), 1, 0));
            c.assign(mix(c, c.mul(vec3(1.1, 0.93, 0.9)), mark));
            n2.addAssign(vec2(smoothstep(0.004, 0, far).mul(0.35), 0));
          });
          ao.mulAssign(mix(1, 0.62, smoothstep(1.655, 1.71, bind.y).mul(float(word(about, 25, 1)))));
        });
        If(isFace, () => {
          // Weeks of wind, little sleep. Blood under the skin of nose, cheeks and ears, shadow and salt round the eyes.
          const x = bind.x.abs().toVar(),
            front = smoothstep(-0.06, -0.12, bind.z).toVar(),
            years = float(word(age, 16, 8)).div(255),
            weary = dirt.mul(0.45).add(years.mul(0.4)).add(seed.y.mul(0.35)).clamp(0.15, 1).toVar();
          const spot = (px: number, py: number, rx: number, ry: number) =>
            vec2(x.sub(px).div(rx), bind.y.sub(py).div(ry)).toVar().dot(vec2(x.sub(px).div(rx), bind.y.sub(py).div(ry))).negate().exp();
          const raw = spot(0, 1.6, 0.017, 0.022).add(spot(0.047, 1.598, 0.022, 0.02).mul(0.75)).add(smoothstep(0.062, 0.078, x).mul(0.5)).clamp();
          c.assign(mix(c, c.mul(vec3(1.06, 0.72, 0.66)), raw.mul(weary.mul(0.3).add(0.12))));
          const hollow = spot(0.032, 1.629, 0.02, 0.0095).add(spot(0.012, 1.643, 0.009, 0.012).mul(0.7)).add(spot(0.05, 1.572, 0.016, 0.022).mul(0.4)).clamp();
          c.mulAssign(mix(1, vec3(0.56, 0.46, 0.5), hollow.mul(front).mul(weary)));
          // Dirt sits where a sleeve does not reach: hairline, jaw, the creases beside nose and mouth.
          const rubbed = spot(0.02, 1.61, 0.05, 0.055).mul(0.42),
            smear = smoothstep(0.62, 0.86, blot.mul(0.6).add(fine.mul(0.35)).add(dirt.mul(0.28)).sub(rubbed)).toVar();
          c.assign(mix(c, c.mul(vec3(0.42, 0.35, 0.29)).add(vec3(0.006, 0.004, 0.002)), smear.mul(dirt.mul(0.6).add(0.22))));
          // Every fourth has blood on him that has dried: spatter on one side, and a line where it ran.
          If(word(age, 3, 2).equal(uint(0)), () => {
            const at = vec3(select(seed.x.greaterThan(0.5), 0.045, -0.045), 1.66, -0.1),
              away = bind.sub(at).toVar(),
              ran = smoothstep(0.0065, 0.004, away.x.add(fine.sub(0.5).mul(0.012)).abs()).mul(smoothstep(-0.12, -0.05, away.y)).mul(smoothstep(0.012, 0, away.y)).mul(front),
              spat = smoothstep(0.45, 0.6, grit.b.add(smoothstep(0.08, 0.0, away.length()).mul(0.2))).mul(smoothstep(0.11, 0.05, away.length()));
            const dried = ran.max(spat).toVar();
            c.assign(mix(c, vec3(0.05, 0.0085, 0.0055).mul(fine.add(0.6)), dried.mul(0.88)));
          });
        }).Else(() => {
          // The scan gives hands and feet a coarse patch that turns into blotches. Keep its tone, take creases from the shape.
          const plain = vec3(float(word(tone, 0, 8)), float(word(tone, 8, 8)), float(word(tone, 16, 8))).div(96).mul(vec3(0.6, 0.31, 0.2)).toVar();
          c.assign(mix(c, plain.mul(c.dot(vec3(0.4, 0.4, 0.2)).div(plain.dot(vec3(0.4, 0.4, 0.2)).max(0.02)).clamp(0.72, 1.15)), 0.72));
          n2.mulAssign(0.3);
          // Black in the creases and round the nails, worn off the knuckles.
          c.mulAssign(mix(vec3(0.34, 0.27, 0.21), vec3(0.96, 0.9, 0.84), smoothstep(0.35, 0.92, ao.add(fine.sub(0.5).mul(0.2)).sub(dirt.mul(0.2)))));
        });
        // The scans are of people who live indoors.
        base.assign(c.mul(vec3(0.84, 0.77, 0.72)));
        r.assign(mix(mix(0.58, 0.4, smoothstep(0.42, 0.56, s.a)).add(d.b.sub(0.5).mul(0.4)).add(select(isFace, 0.02, 0.2)), 0.88, matt));
        // Light bleeding through skin: red creeps past the edge of the shadow.
        const facing = vNormal.normalize().dot(environment.sunDirection),
          wrap = facing.add(0.35).div(1.35).max(0).sub(facing.max(0)).max(0);
        light.assign(
          c
            .mul(vec3(0.62, 0.17, 0.08))
            .mul(wrap)
            .mul(environment.sunColor)
            .mul(ao.mul(ao))
            .mul(0.1)
        );
      });
      If(isEye, () => {
        const e = vUv.length().toVar(),
          hue = seed.x,
          a = vUv.y.atan(vUv.x),
          fibre = a
            .mul(23)
            .sin()
            .mul(0.5)
            .add(a.mul(41).add(seed.y.mul(9)).sin().mul(0.3))
            .mul(0.22)
            .add(0.85);
        const iris = mix(
          vec3(0.075, 0.032, 0.012),
          mix(vec3(0.1, 0.17, 0.24), vec3(0.09, 0.13, 0.06), smoothstep(0.75, 0.95, hue)),
          smoothstep(0.55, 0.7, hue)
        )
          .mul(fibre)
          .mul(mix(2.8, 0.9, smoothstep(0.2, 0.52, e)));
        base.assign(
          mix(iris, vec3(0.4, 0.345, 0.31).mul(mix(1, vec3(0.9, 0.55, 0.5), smoothstep(0.66, 0.98, e))), smoothstep(0.5, 0.545, e))
        );
        base.assign(mix(vec3(0.004), base, smoothstep(0.19, 0.22, e)));
        // The ball sits in a hollow under a brow. Only the lower half ever sees the sky.
        base.mulAssign(mix(0.3, 1, smoothstep(0, 0.9, ao)).mul(0.5));
        r.assign(0.07);
        metalness.assign(0);
        ao.mulAssign(0.75);
      });
      If(mat.equal(uint(M.teeth)), () => {
        base.assign(select(tintId.equal(uint(0)), vec3(0.42, 0.36, 0.25), vec3(0.22, 0.035, 0.03)).mul(ao.mul(0.8).add(0.1)));
        r.assign(0.22);
      });
      if (cards)
        If(mat.equal(uint(M.hair)), () => {
          const h = texture(hair, vUv).toVar();
          const lock = tsl.hash(vUv.x.mul(24).floor().add(seed.x.mul(97)).add(bind.x.mul(140).floor())).toVar(),
            strand = vUv.x.mul(760).sin().mul(0.5).add(0.5).toVar();
          // Thin out towards the tips, so an edge is made of hairs and not of a cut card.
          covered.assign(h.g.mul(mix(strand.mul(0.5).add(0.62), strand.mul(0.75).add(0.45), smoothstep(1.6, 1.5, bind.y))));
          const years = float(word(age, 16, 8)).div(255);
          base.assign(
            mix(colour(own(38)), vec3(0.3, 0.28, 0.25), smoothstep(1.0, 1.2, lock.mul(0.6).add(years.mul(0.75))).mul(0.6))
              // Unwashed for weeks: strands differ by a shade, not by a colour.
              .mul(h.r.mul(1.25).add(0.32))
              .mul(lock.mul(0.3).add(0.72))
              .add(vec3(0.007, 0.0055, 0.004).mul(strand.add(lock)))
              .mul(mix(0.32, 1, ao))
          );
          base.assign(mix(base, vec3(0.05, 0.036, 0.024), dirt.mul(smoothstep(1.68, 1.46, bind.y)).mul(0.6)));
          r.assign(lock.mul(0.12).add(0.78));
          n2.assign(vec2(h.r.sub(0.5), 0).mul(0.8));
          metalness.assign(0);
        });
      else
        If(mat.equal(uint(M.hair)).and(tintId.equal(uint(7))), () => {
          // Brows and lashes sit on the head itself. They darken it instead of being cut out, which keeps the solid pass opaque.
          const h = texture(hair, vUv).grad(vUv.dFdx(), vUv.dFdy()).toVar();
          covered.assign(h.g);
          // This pass cannot see through a card, so where no hair is it takes the colour of the lid behind it.
          const tone = own(41),
            lid = vec3(float(word(tone, 0, 8)), float(word(tone, 8, 8)), float(word(tone, 16, 8))).div(96).mul(vec3(0.27, 0.13, 0.085));
          base.assign(mix(lid, colour(own(38)).mul(0.5).add(0.004), h.g.mul(select(bind.y.lessThan(1.662), 0.4, 1))));
          r.assign(0.6);
          metalness.assign(0);
          n2.assign(vec2(0));
        });

      // Steel: bright worn edges, brown rust in the hollows. Everything: mud from the ground up, then blood.
      const isMetal = metalness.greaterThan(0.5),
        shine = float(word(age, 24, 8)).div(255).mul(select(mat.equal(uint(M.steel)), 1, 0.35)).toVar(),
        dented = float(0).toVar();
      If(isMetal, () => {
        const pitted = smoothstep(0.62, 0.3, ao.add(grime.a.sub(0.5).mul(1.3)).sub(rust.mul(0.75)).add(0.1))
          .mul(smoothstep(0.02, 0.4, rust))
          .mul(tintId.equal(uint(9)).select(0.25, 1))
          // Rubbed steel rusts in its seams only, as a bloom and not as a crust.
          .mul(shine.mul(1.15).oneMinus().max(0.08))
          .toVar();
        base.assign(mix(base, vec3(0.13, 0.055, 0.022).mul(fine.add(0.5)), pitted.mul(0.8)));
        metalness.mulAssign(pitted.mul(0.85).oneMinus());
        // Oiled and carried through rain, not polished: smoke-dark patches between the bright scratches.
        const tarnish = smoothstep(0.25, 0.8, grime.a.add(dirt.mul(0.5)).sub(edge.mul(0.45)).sub(shine.mul(0.42))).toVar();
        base.mulAssign(tarnish.mul(0.55).oneMinus().mul(mix(1.45, 1.85, shine)));
        // Clean patches are nearly a mirror, tarnished ones are not: that contrast is what reads as steel.
        r.assign(mix(mix(r.mul(0.6).add(wear.mul(0.1)), r.mul(0.3).add(0.05), shine).add(tarnish.mul(0.3)), 0.85, pitted));
        n2.mulAssign(shine.mul(0.65).oneMinus());
        // Beaten into shape: the sky breaks up in it instead of lying on it as one smooth band.
        n2.addAssign(grit.rg.mul(2).sub(1).mul(0.05).add(grime.rg.mul(2).sub(1).mul(mix(0.4, 0.2, shine))));
        r.subAssign(edge.mul(0.1));
        base.mulAssign(edge.mul(0.5).add(0.8));
        // Blows it has taken: crooked hollows with a raised lip, longer than wide, along the way the blade came. A real height, so
        // they bend the sky and the sun that lie on the steel and can be read from across a street. One to a hand's breadth at most.
        if (tier !== 'low')
          If(mat.equal(uint(M.steel)).or(mat.equal(uint(M.iron))), () => {
            const flank = vBindNormal.x.abs().sub(vBindNormal.z.abs()).toVar(),
              CELL = 0.17,
              q = select(flank.greaterThan(0), bind.zy, bind.xy)
                .div(CELL)
                .add(seed.mul(17))
                .toVar(),
              home = q.floor().toVar(),
              key = home.dot(vec2(12.71, 31.17)).add(select(flank.greaterThan(0), 5.3, 0)).toVar(),
              h1 = tsl.hash(key.add(0.5)).toVar(),
              h2 = tsl.hash(key.mul(1.7).add(9.2)).toVar(),
              h3 = tsl.hash(key.mul(2.3).add(4.1)).toVar(),
              long = h2.mul(0.04).add(0.034).toVar(),
              room = float(CELL / 2).sub(long),
              off = q.sub(home).sub(0.5).mul(CELL).sub(vec2(h2, h3).mul(2).sub(1).mul(room)).toVar(),
              turn = h3.mul(6.28).toVar(),
              u = vec2(off.dot(vec2(turn.cos(), turn.sin())), off.dot(vec2(turn.sin().negate(), turn.cos())).mul(h1.mul(1.6).add(1)))
                .div(long)
                .toVar(),
              u2 = u.dot(u).min(1).toVar(),
              bowl = u2.oneMinus().mul(u2.oneMinus()).mul(select(h1.lessThan(wear.mul(0.35).add(0.55)), 1, 0)).mul(smoothstep(0.04, 0.3, flank.abs())).toVar();
            dented.assign(bowl.mul(u2.mul(1.6).sub(1)).mul(long).mul(0.32));
            r.addAssign(bowl.mul(0.08));
            base.mulAssign(bowl.mul(shine.mul(-0.2).add(0.3)).oneMinus());
          });
        base.mulAssign(mix(0.5, 1, ao));
      }).Else(() => {
        base.assign(
          mix(
            base,
            base.mul(1.45).add(0.015),
            edge
              .mul(wear)
              .mul(0.35)
              .mul(select(isSkin, 0, 1))
          )
        );
      });
      const woven = mat.greaterThanEqual(uint(M.linen)).and(mat.lessThanEqual(uint(M.leather))),
        flags = uint(kind.w).toVar(),
        trunk = flags.bitAnd(uint(256)).notEqual(uint(0)).toVar(),
        behind = vBindNormal.z.greaterThan(0).toVar(),
        // One pixel in metres at this distance. Lines never get thinner than that, they get fainter.
        px = positionView.z.abs().mul(0.0011).max(0.0004).toVar(),
        near = smoothstep(11, 7, positionView.z.abs()).toVar(),
        strapped = float(0).toVar();
      const line = (d: Node, half: number): Node => smoothstep(px.add(half), px.mul(0.3), d.abs()).mul(float(half * 2).div(px.add(half)).min(1));
      If(woven, () => {
        const hide = mat.equal(uint(M.leather)).toVar(),
          quilted = mat.equal(uint(M.quilt)).toVar(),
          plain = hide.or(quilted).not().toVar();
        // Homespun: the same weave once more, three times as coarse, is what can be seen from two metres.
        const yarn = texture(detail, vUv.mul(look.x).mul(0.31)).depth(mat).grad(vUv.dFdx().mul(look.x).mul(0.31), vUv.dFdy().mul(look.x).mul(0.31)).toVar();
        If(plain, () => {
          base.mulAssign(yarn.a.sub(0.5).mul(3.4).add(1).clamp(0.55, 1.4));
          n2.addAssign(yarn.rg.mul(2).sub(1).mul(1.1));
        });
        If(quilted, () => {
          base.mulAssign(d.a.sub(0.47).mul(2.6).add(1).clamp(0.5, 1.2));
          n2.mulAssign(1.25);
        });
        // Weight: folds hang from the belt down. Over the shoulders the cloth is pulled flat. Hide and quilting are too stiff for most of it.
        const hangAt = vUv.mul(1.9).add(seed),
          hang = texture(detail, hangAt).depth(uint(DRAPE)).grad(vUv.dFdx().mul(1.9), vUv.dFdy().mul(1.9)).toVar(),
          weight = select(plain, mix(1, 0.3, smoothstep(1.0, 1.34, bind.y)), 0.22).toVar();
        n2.addAssign(hang.rg.mul(2).sub(1).mul(weight).mul(0.9));
        base.mulAssign(mix(1, mix(0.62, 1.08, smoothstep(0.02, 0.42, hang.b)), weight));

        // How it was made. Everything here is a height in metres as well, so the light finds it.
        If(near.greaterThan(0.01), () => {
          const x = bind.x.abs().toVar(),
            wob = fine.sub(0.5).mul(0.004).toVar(),
            seam = float(100).toVar(),
            run = bind.y.toVar();
          If(trunk, () => {
            const middle = select(behind.and(seed.x.greaterThan(0.35)), bind.x.add(wob).abs(), 100),
              flank = vBindNormal.z.abs().mul(0.15).add(select(x.greaterThan(0.09), 0, 100)),
              armhole = x.sub(0.181).add(bind.y.sub(1.3).abs().mul(0.12)).abs().add(select(bind.y.greaterThan(1.14), 0, 100)),
              yoke = select(behind.and(seed.y.greaterThan(0.45)), bind.y.sub(1.385).add(x.mul(0.1)).abs(), 100);
            seam.assign(middle.min(flank).min(armhole));
            If(yoke.lessThan(seam), () => {
              seam.assign(yoke);
              run.assign(bind.x);
            });
          });
          // The turned-up hem: the packer marks the last five centimetres of an open edge.
          const turned = select(plain.and(bind.y.lessThan(0.95)).and(edge.greaterThan(0.02)), edge.sub(0.5).abs().mul(0.05), 100).toVar();
          If(turned.lessThan(seam), () => {
            seam.assign(turned);
            run.assign(bind.x.add(bind.z));
          });
          const stitch = smoothstep(0.3, 0.45, run.mul(95).fract().sub(0.5).abs()).oneMinus().mul(line(seam.sub(0.0085), 0.0016)).mul(smoothstep(0.0034, 0.0016, px)),
            groove = line(seam, 0.0028).toVar();
          base.mulAssign(groove.mul(0.72).mul(near).oneMinus());
          base.mulAssign(smoothstep(0.02, 0.004, seam).mul(0.16).mul(near).oneMinus());
          base.assign(mix(base, base.mul(0.5).add(vec3(0.16, 0.135, 0.095)), stitch.mul(0.75).mul(near)));
          dented.addAssign(smoothstep(0.012, 0.004, seam).mul(0.0022).sub(groove.mul(0.0026)).mul(near));

          // Mended: up to three patches of other cloth, sewn on by a man and not by a tailor.
          If(trunk.and(hide.not()), () => {
            for (let i = 0; i < 3; i++) {
              const h1 = tsl.hash(seed.x.mul(611).add(seed.y.mul(47)).add(i * 7.3)).toVar(),
                h2 = tsl.hash(seed.y.mul(709).add(seed.x.mul(31)).add(i * 3.1)).toVar();
              // Two on the back, one on the skirt in front.
              const c = i < 2 ? vec2(h1.sub(0.5).mul(0.22), h2.mul(0.3).add(1.04)) : vec2(h1.sub(0.5).mul(0.2), h2.mul(0.2).add(0.7));
              const q = bind.xy.sub(c).toVar(),
                lean = h1.sub(0.5).mul(1.1).toVar(),
                r2 = vec2(q.x.mul(lean.cos()).add(q.y.mul(lean.sin())), q.y.mul(lean.cos()).sub(q.x.mul(lean.sin()))).toVar(),
                size = vec2(h2.mul(0.028).add(0.03), h1.mul(0.034).add(0.034)),
                o = r2.abs().sub(size).toVar(),
                sd = o.x.max(o.y).add(wob).toVar(),
                on = select((i < 2 ? behind : behind.not()).and(h1.add(h2).mul(0.5).lessThan(wear.mul(0.55).add(0.3))), 1, 0).toVar(),
                inside = smoothstep(px, px.negate(), sd).mul(on).toVar(),
                other = mix(colour(own(36)), colour(own(35)).mul(1.35).add(0.02), smoothstep(0.35, 0.65, h2)).mul(d.a.mul(2)).mul(yarn.a.sub(0.5).mul(3).add(1)).mul(0.9),
                whip = smoothstep(0.22, 0.34, r2.x.add(r2.y).mul(62).fract().sub(0.5).abs()).oneMinus().mul(smoothstep(0.0065, 0.004, sd.abs())).mul(smoothstep(0.0042, 0.002, px));
              base.assign(mix(base, other, inside.mul(near)));
              base.mulAssign(line(sd, 0.003).mul(on).mul(0.7).mul(near).oneMinus());
              base.assign(mix(base, vec3(0.24, 0.2, 0.14), whip.mul(on).mul(0.7).mul(near)));
              dented.addAssign(inside.mul(0.0028).mul(near));
            }
          });
        });
      });
      // A broad strap across chest and back, for whoever has something hanging from it.
      If(trunk.and(word(about, 29, 1).equal(uint(1))).and(isMetal.not().or(mat.equal(uint(M.mail)))), () => {
        const way = select(word(about, 30, 1).equal(uint(1)), 1, -1),
          sd = bind.x.sub(bind.y.sub(1.235).mul(0.74).mul(way)).mul(0.8).toVar(),
          half = 0.021,
          on = smoothstep(half + 0.001, half - 0.001, sd.abs().sub(px.mul(0.5))).mul(smoothstep(0.96, 1.0, bind.y)).toVar();
        // It presses into the cloth and throws a small shadow.
        base.mulAssign(smoothstep(half + 0.016, half, sd.abs()).mul(on.oneMinus()).mul(0.55).mul(smoothstep(0.96, 1.0, bind.y)).oneMinus());
        const hide = colour(own(37)).mul(1.4).add(vec3(0.018, 0.009, 0.003)).toVar(),
          stitched = line(sd.abs().sub(half - 0.0045), 0.0012).mul(select(bind.y.mul(120).fract().lessThan(0.6), 1, 0)).mul(smoothstep(0.003, 0.0014, px)),
          worn = hide.mul(fine.mul(0.7).add(0.65)).mul(smoothstep(half, half - 0.006, sd.abs()).mul(0.45).add(0.55)).toVar();
        base.assign(mix(base, mix(worn, vec3(0.2, 0.15, 0.09), stitched.mul(0.7)), on));
        r.assign(mix(r, 0.5, on));
        metalness.mulAssign(on.oneMinus());
        n2.mulAssign(on.mul(0.8).oneMinus());
        dented.addAssign(on.mul(0.0045));
        strapped.assign(on);
      });
      If(woven, () => {
        const hide = mat.equal(uint(M.leather)).toVar();
        // Stains have a shore: the water dries from the outside in and leaves its dirt at the rim.
        const level = mix(0.98, 0.52, dirt.mul(0.8).add(seed.y.mul(0.25)).clamp()).toVar(),
          calm = smoothstep(4, 14, positionView.z.abs()).toVar(),
          soaked = blot.add(fine.sub(0.5).mul(calm.oneMinus()).mul(0.14)).toVar(),
          stain = smoothstep(level.sub(calm.mul(0.1)), level.add(0.12).add(calm.mul(0.15)), soaked).toVar(),
          shore = stain.mul(smoothstep(level.add(0.2), level.add(0.08), soaked));
        // Earth and sweat are brown: they take the blue first, or pale linen looks like flaking paint.
        base.mulAssign(mix(vec3(1), vec3(0.8, 0.69, 0.53), stain).mul(shore.mul(0.24).oneMinus()));
        const collar = smoothstep(1.4, 1.5, bind.y).mul(0.3),
          hem = smoothstep(0.75, 0.25, bind.y).mul(dirt.mul(0.35).add(0.12));
        base.mulAssign(collar.add(hem).oneMinus());
        // Folds hold the dark. The baked occlusion alone is too kind to thick wool.
        base.mulAssign(mix(0.3, 1, smoothstep(0.2, 0.92, ao)));
        base.mulAssign(select(hide, 0.72, 0.9));
        // Sun and rain take the colour from what faces the sky.
        base.assign(mix(base, base.mul(1.22).add(0.008), smoothstep(0.25, 0.8, vBindNormal.y).mul(wear)));
        const grease = smoothstep(0.62, 0.8, blot.add(smoothstep(0.16, 0.0, bind.y.sub(1.0).abs()).mul(0.28)));
        base.mulAssign(grease.mul(0.3).oneMinus());
        r.assign(mix(mix(r.max(select(hide, 0.5, 0.82)), 0.5, strapped), 0.55, grease.mul(select(hide, 0.8, 0.15))));
        // A frayed edge shows its pale threads, broken by dirt.
        const fray = smoothstep(0.7, 0.95, edge).mul(smoothstep(0.42, 0.6, fine.add(d.a.sub(0.5).mul(0.8)))).mul(wear.mul(0.6).add(0.3));
        base.assign(mix(base, vec3(0.2, 0.17, 0.125), fray.mul(0.5)));
        // Road dust: black cloth goes grey, pale cloth goes brown, in patches with an end to them, and thicker towards the ground.
        const dust = smoothstep(0.42, 0.95, fine.sub(0.5).mul(calm.oneMinus()).mul(0.2).add(blot.mul(0.75)).add(smoothstep(1.0, 0.4, bind.y).mul(0.3))).mul(dirt.mul(0.3).add(0.05));
        base.assign(mix(base, vec3(0.13, 0.094, 0.058), dust));
        // Hose bunches behind the knee and over the shoe.
        const bunch = smoothstep(0.13, 0.02, bind.y.sub(0.5).abs()).mul(0.7).max(smoothstep(0.2, 0.05, bind.y.sub(0.16).abs())).mul(smoothstep(0.5, 0.35, vBindNormal.y.abs()));
        const crease = bind.y.mul(150).add(bind.x.mul(38)).add(grime.a.mul(26)).add(bind.z.mul(22)).toVar();
        n2.y.addAssign(crease.cos().mul(bunch).mul(0.55));
        base.mulAssign(crease.sin().mul(0.5).add(0.5).mul(bunch).mul(0.4).oneMinus());
      });
      const dirtable = select(isEye.or(mat.equal(uint(M.teeth))).or(mat.equal(uint(M.hair))), 0, 1).toVar(),
        clod = grime.a.sub(0.5).mul(1.7).add(grit.a.sub(0.5).mul(0.5)).toVar();
      // Soot settles on what faces up, thrown mud dries in spots as far as the chest.
      const soot = smoothstep(0.35, 0.95, vBindNormal.y.mul(0.5).add(grime.a.mul(0.8)).add(dirt.mul(0.35)).sub(0.25))
        .mul(smoothstep(1.2, 1.5, bind.y))
        .mul(dirt)
        .mul(select(isSkin, 0.35, 0.7))
        .mul(shine.mul(select(isMetal, 0.75, 0)).oneMinus())
        .mul(dirtable)
        .toVar();
      base.assign(mix(base, base.mul(0.22).add(0.004), soot));
      metalness.mulAssign(soot.mul(0.6).oneMinus());
      r.assign(mix(r, 0.9, soot.mul(0.6)));
      // Thrown up by his own heels and the man in front: thick at the shin, a few drops at the chest, in patches.
      const thrown = grime.a.sub(0.5).mul(2.2).add(dirt.mul(0.75)).add(0.62).sub(bind.y.mul(0.72)).toVar(),
        splash = smoothstep(mix(1.02, 0.15, thrown.clamp()), 1.03, grit.b.add(0.06).sub(fine.sub(0.5).mul(0.3)))
          .mul(smoothstep(0, 0.12, thrown))
          .mul(dirtable)
          .mul(0.92)
          .toVar();
      // How high he waded is his own. Below the line it is mud, above it a wet dark band climbs the wool.
      // Plate sheds it: there it stays in the joints, and only one leg in two went in up to the shin.
      const plated = isMetal.and(shine.greaterThan(0.3)).and(mat.equal(uint(M.mail)).not()),
        dipped = tsl.hash(seed.x.mul(853).add(select(bind.x.greaterThan(0), 7, 3))).greaterThan(0.5),
        waded = select(
          plated,
          select(dipped, 0.36, 0.1).add(smoothstep(0.75, 0.25, ao).mul(0.3)),
          seed.y.mul(0.24).add(dirt.mul(0.24)).add(0.17)
        ).toVar(),
        depth = waded.sub(bind.y).add(clod.mul(0.42)).toVar(),
        wetness = smoothstep(-0.2, 0, depth).mul(dirtable).toVar(),
        crust = smoothstep(-0.006, 0.012, depth).mul(dirtable).toVar(),
        mud = crust.mul(select(isSkin, 0.86, 0.97)).max(splash.mul(select(isSkin, 0.6, 1))).toVar(),
        fresh = smoothstep(0.42, 0.05, bind.y.add(clod.mul(0.25))).mul(mud).toVar();
      base.mulAssign(wetness.mul(0.55).oneMinus());
      r.assign(mix(r, r.min(0.58), wetness));
      // Dry it is pale and rough on the lumps, dark in the cracks. Wet it is nearly black and mirrors the sky.
      const lump = grit.a,
        mudTone = mix(vec3(0.079, 0.057, 0.038), vec3(0.03, 0.02, 0.0125), fresh).mul(lump.mul(0.75).add(0.5));
      base.assign(mix(base, mudTone, mud));
      r.assign(mix(r, mix(0.94, 0.44, fresh.mul(smoothstep(0.55, 0.2, lump))), mud));
      n2.assign(mix(n2, grit.rg.mul(2).sub(1).mul(1.25).add(n2.mul(0.45)), mud));
      // It has a thickness: a dark line under every edge.
      const lip = crust.mul(crust.oneMinus()).mul(4).max(splash.mul(splash.oneMinus()).mul(1.2)).clamp();
      base.mulAssign(lip.mul(0.5).oneMinus());
      metalness.mulAssign(mud.oneMinus());
      ao.mulAssign(mix(1, lump.mul(0.5).add(0.6), mud));
      // Old blood, on about a third of them: brown, stiff, and mostly somebody else's.
      If(word(age, 0, 3).lessThan(uint(2)), () => {
        const c0 = vec3(seed.y.sub(0.5).mul(0.3), seed.x.mul(0.35).add(1.05), -0.16),
          far = bind.sub(c0).mul(vec3(1, 0.62, 0.8)).length();
        // A few drops round the stain. `grit.b` is drops already; lumps would make a camouflage coat of it.
        const drops = smoothstep(0.55, 0.75, grit.b.add(smoothstep(0.4, 0.1, far).mul(0.15)));
        const old = smoothstep(0.13, 0.1, far.add(clod.mul(0.12))).mul(0.85).max(drops.mul(smoothstep(0.42, 0.2, far))).mul(dirtable).mul(smoothstep(0.03, -0.05, bind.z)).toVar();
        base.assign(mix(base, vec3(0.033, 0.0092, 0.0058).mul(fine.mul(0.9).add(0.5)), old.mul(0.9)));
        r.assign(mix(r, 0.62, old));
        metalness.mulAssign(old.mul(0.9).oneMinus());
      });
      // When individual links are subpixel, integrate the bright wire and dark gaps
      // into a neutral steel response instead of tinting all the mail with rust.
      If(mat.equal(uint(M.mail)), () => {
        const distant = smoothstep(3, 17, positionView.length());
        const rings = smoothstep(0.12, 0.69, d.a);
        const steel = mix(vec3(0.018, 0.018, 0.019), vec3(0.27, 0.268, 0.262), rings);
        const weave = fine.sub(0.5).mul(0.2).add(grime.a.sub(0.5).mul(0.16));
        const grey = mix(steel, vec3(0.082, 0.081, 0.08).add(weave.mul(0.45)), distant).toVar();
        // Rust starts between the rings and where sweat and rain run down: under the arms, at the belt, along the hem.
        const run = smoothstep(0.42, 0.78, grime.a.add(rust.mul(0.55)).add(ao.oneMinus().mul(0.4)).add(smoothstep(1.02, 0.7, bind.y).mul(0.12)).sub(0.03)).toVar();
        const rusty = run.mul(mix(rings.mul(0.55).oneMinus(), 0.62, distant)).mul(0.85).toVar();
        grey.assign(mix(grey, vec3(0.155, 0.064, 0.026).mul(fine.mul(0.8).add(0.55)), rusty));
        base.assign(mix(base, grey.mul(ao.mul(0.85).add(0.15)), mud.max(soot).mul(0.9).oneMinus().mul(0.94).mul(strapped.oneMinus())));
        metalness.assign(mix(0.93, 0.6, distant).mul(mud.oneMinus()).mul(rusty.mul(0.8).oneMinus()).mul(strapped.oneMinus()));
        r.assign(mix(mix(mix(mix(0.6, 0.27, rings), weave.mul(0.8).add(0.56), distant), 0.86, rusty.max(mud)), 0.5, strapped));
        n2.mulAssign(mix(1.13, 0.6, distant));
      });
      const hurt = own(62).toVar();
      If(hurt.notEqual(uint(0)), () => {
        const soaked = float(0).toVar(),
          torn = float(0).toVar();
        for (let i = 0; i < 3; i++) {
          const w = own(47 + i * 4),
            r0 = tsl.uintBitsToFloat(own(50 + i * 4));
          If(hurt.shiftRight(uint(i)).bitAnd(uint(1)).equal(uint(1)), () => {
            const c = vec3(tsl.uintBitsToFloat(w), tsl.uintBitsToFloat(own(48 + i * 4)), tsl.uintBitsToFloat(own(49 + i * 4))),
              away = bind.sub(c),
              run = away
                .mul(vec3(1, select(away.y.lessThan(0), 0.45, 1.25), 1))
                .length()
                .add(grime.a.sub(0.5).mul(0.13))
                .add(fine.sub(0.5).mul(0.05));
            If(coat, () => {
              const down = vDelta.normalize().toVar(),
                drop = away.dot(down).toVar();
              const across = cross(vBindNormal, down).toVar();
              const along = away.dot(across).toVar();
              const grain = fine.sub(0.5).mul(0.035).add(grime.a.sub(0.5).mul(0.069)).toVar();
              const stain = away.length().add(grain).add(d.a.sub(0.5).mul(0.037)).toVar();
              const wick = smoothstep(r0.mul(1.26), r0.mul(0.24), stain).mul(0.84);
              const wet = smoothstep(r0.mul(0.61), r0.mul(0.24), stain);
              // Three narrow, uneven runs with a darker core and damp edges.
              const trace = along.add(grain.mul(0.19)).add(drop.mul(49).sin().mul(0.003)).toVar();
              const streak = (offset: number, end: number, width: number) =>
                smoothstep(width, width * 0.18, trace.sub(offset).abs().add(drop.max(0).mul(0.019))).mul(
                  smoothstep(end, end * 0.67, drop)
                );
              const streams = streak(0, 0.34, 0.015)
                .max(streak(0.031, 0.207, 0.012))
                .max(streak(-0.019, 0.145, 0.008))
                .mul(smoothstep(-0.012, 0.036, drop))
                .mul(smoothstep(0.17, 0.06, away.dot(vBindNormal).abs()))
                .mul(smoothstep(0.14, 0.6, across.length()))
                .mul(smoothstep(0.42, 0.3, away.length()));
              soaked.assign(soaked.max(wick.max(wet).max(streams)));
            }).Else(() => {
              soaked.assign(soaked.max(smoothstep(r0, r0.mul(0.7), run)));
            });
            torn.assign(torn.max(smoothstep(0.016, 0.008, away.length().add(fine.sub(0.5).mul(0.01)))));
          });
        }
        base.assign(
          mix(base, select(coat, vec3(0.048, 0.002, 0.001), vec3(0.066, 0.0038, 0.0026)).mul(fine.mul(0.9).add(0.55)), soaked.mul(0.93))
        );
        r.assign(mix(r, select(coat, 0.13, 0.24), soaked.mul(0.88)));
        metalness.mulAssign(soaked.mul(0.9).oneMinus());
        base.assign(mix(base, vec3(0.012, 0.001, 0.001), torn));
        const soot = float(word(hurt, 8, 8)).div(255);
        base.assign(mix(base, base.mul(0.12).add(0.004), smoothstep(0.2, 0.7, soot.add(grime.a.sub(0.5).mul(0.8))).mul(soot)));
        r.assign(mix(r, 0.95, soot.mul(0.7)));
      });

      If(uint(kind.w).bitAnd(uint(16)).notEqual(uint(0)), () => {
        const quadrant = uint(vUv.x.greaterThan(0).select(1, 0)).add(uint(vUv.y.greaterThan(0).select(2, 0)));
        If(own(61).shiftRight(quadrant).bitAnd(uint(1)).notEqual(uint(0)), () => {
          covered.assign(0);
        });
      });
      // Complementary, stable pixel masks keep both sides of a detail change opaque.
      const threshold = float(own(60)).div(255);
      const pattern = tsl.screenCoordinate.xy.floor().dot(vec2(0.06711056, 0.00583715)).fract().mul(52.982).fract();
      If(pattern.lessThan(threshold).notEqual(kind.z.greaterThan(0.5)), () => {
        covered.assign(0);
      });
      // Tangent frame from screen derivatives, so no tangents have to be stored.
      const back = faceDirection.toVar(),
        n = vNormal
          .normalize()
          .mul(
            select(
              vNormal.normalize().dot(positionWorld.sub(tsl.cameraPosition)).greaterThan(0.0).and(back.lessThan(0)),
              -1,
              select(back.lessThan(0), -1, 1)
            )
          )
          .toVar();
      const p1 = positionWorld.dFdx().toVar(),
        p2 = positionWorld.dFdy().toVar(),
        u1 = vUv.dFdx().toVar(),
        u2 = vUv.dFdy().toVar(),
        q1 = cross(p2, n).toVar(),
        q2 = cross(n, p1).toVar(),
        tx = q1.mul(u1.x).add(q2.mul(u2.x)).toVar(),
        ty = q1.mul(u1.y).add(q2.mul(u2.y)).toVar(),
        k = tx.dot(tx).max(ty.dot(ty)).max(1e-20).inverseSqrt();
      // Compare the deformed and neutral triangle planes only for a moving face.
      // This retains the smooth base normal and needs no per-expression normal atlas.
      If(isSkin.and(positionView.z.greaterThan(-8)).and(own(45).bitOr(own(46)).notEqual(uint(0))), () => {
        const turned = cross(p1, p2).toVar(),
          rest = cross(p1.sub(vDelta.dFdx()), p2.sub(vDelta.dFdy())).toVar();
        const sign = dot(turned, n).lessThan(0).select(-1, 1);
        const adjust = turned.div(turned.length().max(0.000000001)).sub(rest.div(rest.length().max(0.000000001)));
        n.assign(n.add(adjust.mul(sign).mul(0.8)).normalize());
      });
      bump.assign(tx.mul(k).mul(n2.x).add(ty.mul(k).mul(n2.y)).add(n).normalize());
      if (tier !== 'low') {
        const area = p1.dot(q1).toVar(),
          slope = q1
            .mul(dented.dFdx())
            .add(q2.mul(dented.dFdy()))
            .div(area.sign().mul(area.abs().max(1e-12)))
            .toVar();
        bump.assign(bump.sub(slope.mul(float(0.75).div(slope.length().max(0.75)))).normalize());
      }
      if (tier !== 'low')
        If(isMetal.and(r.lessThan(0.6)).and(strapped.lessThan(0.5)), () => {
          const toward = positionWorld.sub(tsl.cameraPosition).normalize().toVar(),
            clean = smoothstep(0.6, 0.25, r).mul(metalness).toVar();
          // Against a low sun the edge of a plate burns. Cloth gets its own line from the renderer.
          const line = float(1)
            .add(bump.dot(toward))
            .clamp()
            .pow(3)
            .mul(smoothstep(0.1, 0.9, toward.dot(environment.sunDirection)))
            .mul(smoothstep(-0.3, 0.35, n.dot(environment.sunDirection)))
            .mul(ao)
            .mul(clean)
            .toVar();
          If(line.greaterThan(0.02), () => {
            const sun = render.sun ? render.sun.sunAtPoint(positionWorld) : float(1);
            light.addAssign(environment.sunColor.mul(line).mul(sun).mul(base.mul(0.8).add(0.26)));
          });
          // A breastplate shows the ground, and the renderer's ground is one even colour. Here it has a bright far edge, gets dark
          // towards his own feet, and the legs of the others stand in it. The pattern hangs on the mirrored direction, so it moves.
          const seen = toward.sub(bump.mul(bump.dot(toward).mul(2))).toVar(),
            down = seen.y.negate().toVar(),
            about = seen.z.atan(seen.x).toVar(),
            legs = smoothstep(0.1, 0.75, about.mul(17).sin().mul(about.mul(29).add(seed.x.mul(9)).sin()).add(about.mul(7).sin().mul(0.35))),
            far = smoothstep(0.62, 0.02, down),
            shown = mix(0.6, 2.6, far.mul(far))
              .mul(mix(1, 0.4, legs.mul(smoothstep(0.42, 0.1, down)).mul(smoothstep(-0.16, -0.02, down))))
              .toVar(),
            below = smoothstep(-0.05, 0.03, down).mul(clean).toVar();
          base.mulAssign(mix(1, shown.min(1), below));
          light.addAssign(environment.groundRadiance.mul(vec3(1.1, 1, 0.86)).mul(shown.sub(1).max(0)).mul(below).mul(base).mul(ao).mul(skyOpen(positionWorld)));
        });
      rough.assign(r.clamp(0.06, 1));
      metal.assign(metalness.clamp());
      occlusion.assign(ao);
      glow.assign(light);
      cover.assign(covered);
      return vec4(base.clamp(0.002, 0.95), covered);
    }, 'vec4')();

  /** `lined`: cloth is one sheet, so whoever is close shows its inside as well. In the ranks behind nobody sees a lining. */
  const build = (cards: boolean, lined = tier !== 'low'): THREE.MeshStandardNodeMaterial => {
    const m = new THREE.MeshStandardNodeMaterial({ side: cards || lined ? THREE.DoubleSide : THREE.FrontSide });
    m.name = cards ? 'Army hair' : 'Army';
    const color = fragmentStage(cards);
    // Materialise the skinning node before moving() reads the previous point.
    const current = vertexStage(true).toVar();
    m.positionNode = moving(current, current.mul(0).add(last));
    m.colorNode = color;
    m.roughnessNode = rough as never;
    m.metalnessNode = metal as never;
    m.aoNode = occlusion as never;
    m.emissiveNode = glow as never;
    m.normalNode = Fn(() => cameraViewMatrix.transformDirection(bump))() as never;
    m.alphaTest = cards ? 0.4 : 0;
    // Otherwise the renderer adds a discard for whatever is close to the lens, and one discard anywhere in a shader makes the chip shade
    // every man who stands behind another: 8 ms with 900 men. Whoever fills the lens is thinned out by `between()` in index.ts and drawn
    // with the cards.
    m.userData.nearFade = false;
    return surface(m, { porosity: 0.7, puddles: 0, snow: 0.55 });
  };
  const shadow = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  shadow.name = 'Army shadow';
  shadow.positionNode = vertexStage(false);
  void render;
  void positionView;
  void mat3;
  return { solid: build(false), rear: build(false, false), hair: build(true), shadow, now, then };
}
