import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import { environment, moving, render, skyOpen, surface } from '../../render/api.ts';
import { frame } from '../../render/uniforms.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { BONES, type ArmyData } from './data.ts';
import { LID_REACH } from './flesh.ts';
import { RESTING } from './incline.ts';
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
                told = float(i < 4 ? word(face, i * 8, 8) : word(face2, (i - 4) * 8, 8)).div(255),
                // Fear sits in brows and lids. With its mouth at full strength everybody on edge stood there with his jaw hanging, like a doll.
                amount = i === 1 ? told.mul(mix(0.22, 1, smoothstep(1.6, 1.625, bind.y))) : told;
              p.addAssign(
                vec3(float(word(w, 0, 10)), float(word(w, 10, 10)), float(word(w, 20, 10)))
                  .sub(511.5)
                  .div(511.5)
                  .mul(0.04)
                  .mul(amount)
              );
            }
            // A lid slides over the ball. On its straight way down it went through it, and the eye looked out of the closed lid.
            If(word(w5, 16, 5).equal(uint(M.skin)).and(bind.z.lessThan(-0.09)), () => {
              const f = head.mul(uint(4)).toVar(),
                over = fit.element(f.add(uint(3))).w.toVar(),
                ball = vec3(fit.element(f).w.mul(select(bind.x.lessThan(0), -1, 1)), fit.element(f.add(uint(1))).w, fit.element(f.add(uint(2))).w).toVar(),
                rested = bind.sub(ball).length().toVar(),
                now_ = p.sub(ball).toVar(),
                far = now_.length().toVar();
              If(far.lessThan(over).and(rested.greaterThan(over.sub(0.0003))).and(rested.lessThan(LID_REACH)), () => {
                p.assign(ball.add(now_.mul(over.div(far.max(0.001)))));
              });
            });
          }
        );
      }
      // Months of road: the hem of wool and linen has its own worn line. The packer marks the last 5 cm.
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
          // Long shallow scallops only. Anything finer than the mesh becomes a zigzag, and a deep bite folds the last row over the one above:
          // both looked like split wood. The threads that hang out are painted in the fragment stage.
          const bite = turn.mul(3).add(s1).sin().mul(turn.mul(8).add(s2).sin()).max(0).toVar(),
            worn_ = turn.mul(17).add(s2).sin().mul(turn.mul(11).add(s1).sin()).mul(0.5).add(0.5);
          p.y.addAssign(rim.mul(rim).mul(bite.mul(bite).mul(0.012).add(worn_.mul(0.003))).mul(torn.mul(1.1).add(0.3)));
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

      // A hem or a strapped pack can hang through a thin slab even
      // with every joint above it. Loose kit has its own support plane.
      If(about.bitAnd(uint(RESTING)).notEqual(uint(0)).and(worn.bitAnd(uint(PartFlag.held | PartFlag.shield)).equal(uint(0))), () => {
        const plane = (i: number) => tsl.uintBitsToFloat(dress.element(at.add(uint(i))));
        const floor = world.x.mul(plane(29)).add(world.z.mul(plane(30))).add(plane(31));
        world.y.assign(world.y.max(floor.sub(0.01)));
      });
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

  /**
   * `close`: single hairs, threads, drops and creases, for the near men only. The ranks behind (from about 6 m in a crowd, 9 m alone) get
   * the same colours without them, and a crowd does not pay for what nobody sees there.
   */
  const fragmentStage = (cards: boolean, close: boolean): Node =>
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
      // A skirt is laid out by the angle round the body, so the further down, the more its cloth is pulled wide: twice at the hem.
      const skirted = uint(kind.w).bitAnd(uint(256)).notEqual(uint(0)),
        weft = vUv.mul(vec2(select(skirted, float(1).sub(bind.y).clamp(0, 0.9).mul(1.5).add(1), 1), 1)).toVar(),
        weftX = weft.dFdx().toVar(),
        weftY = weft.dFdy().toVar();
      const uvMetric = select(coat, vUv.mul(16), select(isSkin, vUv.mul(vec2(0.375, 0.52)), weft).mul(look.x)).toVar();
      const d = texture(detail, uvMetric)
          .depth(select(coat, uint(M.fur), mat))
          .toVar(),
        // Dirt is laid on from the front or from the side, whichever the cloth faces, so it never smears along the flanks.
        // The change from one to the other is scattered over a hand's breadth, or a polished helmet would show it as a seam.
        scatter = tsl.screenCoordinate.xy.floor().dot(vec2(0.06711056, 0.00583715)).fract().mul(52.982).fract().sub(0.5),
        side = vBindNormal.x.abs().sub(vBindNormal.z.abs()).add(scatter.mul(0.5)).greaterThan(0).toVar(),
        lay = (q: Node): Node => select(side, vec2(q.z, q.y.add(q.x.mul(0.5))), vec2(q.x, q.y.add(q.z.mul(0.5)))),
        // On cloth it follows the weave. From the front or the side it changed at the flank of every fold, and the hem was full of chevrons, like bark.
        cloth = mat.greaterThanEqual(uint(M.linen)).and(mat.lessThanEqual(uint(M.leather))).toVar(),
        // Mail drinks mud between its rings and hangs like cloth.
        soft = cloth.or(mat.equal(uint(M.mail))).toVar(),
        flat = select(soft, weft.add(vec2(float(tintId).mul(0.23), 0)), lay(bind).add(select(side, vec2(0.37, 0.11), vec2(0)))).toVar(),
        flatX = select(soft, weftX, lay(bind.dFdx())).toVar(),
        flatY = select(soft, weftY, lay(bind.dFdy())).toVar(),
        stained = (layer: number | Node, scale: number, shift: Node): Node =>
          texture(detail, flat.mul(scale).add(shift)).depth(typeof layer === 'number' ? uint(layer) : layer).grad(flatX.mul(scale), flatY.mul(scale)),
        // The stain picture has the joints of painted planks in it. Cloth takes its stains from the lumps, very large and as faint. One read
        // for both: a second one cost every point of 900 men.
        grime = stained(select(soft, uint(CLODS), uint(M.paint)), 0.9, seed).toVar(),
        // Clods, splashes and dust need an edge a hand can feel.
        grit = stained(CLODS, 4.3, seed.yx.mul(3)).toVar(),
        // Lumps that use the whole range. Do not take this from the leather layer: its alpha is flat, and every edge turns into fog.
        fine = grit.a.sub(0.5).mul(0.8).add(0.5).toVar(),
        // The stain map is faint and all in the middle. Spread out, it tells dirty places from clean ones.
        blot = select(soft, grime.a.sub(0.5).mul(0.19), grime.a.sub(0.467)).mul(3.4).add(0.5).clamp().toVar();
      grime.w.assign(select(soft, grime.a.sub(0.5).mul(0.19).add(0.467), grime.a));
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
        // The face in points of the skin picture, 0.37 mm each: every head has the same layout, so brows, lids, lips and nails are always at
        // the same place in it. `dot` is how many of them one point of the screen covers.
        const spotAt = vUv.mul(vec2(1024, 1408)).toVar(),
          off = spotAt.y.sub(699).abs().toVar(),
          foot = dx.mul(vec2(1024, 1408)).length().max(dy.mul(vec2(1024, 1408)).length()).toVar(),
          // The lower neck lies on one point of the picture. Single hairs would follow the noise there, round and round like a tattoo.
          laid = smoothstep(0.1, 0.25, foot.div(positionView.z.abs().mul(0.0011 / 0.00037))),
          crisp = smoothstep(2.6, 0.9, foot).mul(laid).toVar(),
          // Creases are read over three points and from a picture three times as coarse: at one point the relief was made of pores
          // and of the noise between them, and in a low sun a face looked like poured wax. Pores come from the detail layer, flat.
          reachOf = foot.clamp(3, 4).toVar(),
          calmer = float(3).div(foot.max(0.5)).max(1).toVar(),
          cdx = dx.mul(calmer).toVar(),
          cdy = dy.mul(calmer).toVar();
        const c = s.rgb
          .pow(2.2)
          .mul(vec3(float(word(tone, 0, 8)), float(word(tone, 8, 8)), float(word(tone, 16, 8))).div(96))
          .toVar();
        // Nobody sees a crease from three metres: three reads less for every face behind.
        const here = s.a.toVar();
        n2.mulAssign(0.35);
        if (close) If(foot.lessThan(9), () => {
          const at = (q: Node): Node => texture(skin, q).depth(layer).grad(cdx, cdy).a;
          here.assign(at(vUv));
          n2.addAssign(
            vec2(at(vUv.add(vec2(px.x.mul(reachOf), 0))).sub(here), at(vUv.add(vec2(0, px.y.mul(reachOf)))).sub(here))
              .mul(-1.6)
              .mul(smoothstep(9, 6, foot))
          );
        });
        // Pores and creases hold dirt and shadow.
        const pit = smoothstep(0.43, 0.2, s.a).toVar();
        const matt = float(0).toVar(),
          bearded = float(0).toVar();
        const isFace = bind.y.greaterThan(1.44).and(bind.x.abs().lessThan(0.13)),
          hairTone = colour(own(38)).toVar();
        If(isFace, () => {
          const angle = bind.x.abs().atan(bind.z.add(0.05).negate()).toVar(),
            line = mix(1.722, 1.69, smoothstep(0.5, 1.15, angle))
              .sub(smoothstep(1.15, 2.6, angle).mul(0.11))
              .toVar(),
            style = word(about, 23, 2).toVar(),
            // Short hairs with a direction, and at the forehead they get fewer: a line there is a line of paint.
            fuzz = stained(M.fur, 6.5, seed).toVar(),
            scalp = smoothstep(line.sub(0.01), line.add(0.022), bind.y.add(fuzz.a.sub(0.51).mul(0.11))).toVar();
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
          const shorn = fuzz.a.sub(0.51).mul(4.5).toVar();
          c.assign(mix(c, hairTone.mul(0.5).mul(shorn.mul(0.8).add(1).clamp(0.3, 1.8)).add(c.mul(0.1)), scalp.mul(shorn.mul(0.25).add(0.84)).clamp(0, 0.95)));
          matt.assign(scalp);
          n2.addAssign(fuzz.rg.mul(2).sub(1).mul(scalp).mul(0.8));
          // Weather and collar: the nape is red and black.
          const nape = smoothstep(1.6, 1.53, bind.y).mul(smoothstep(0.0, 0.05, bind.z)).toVar();
          c.assign(mix(c, c.mul(vec3(0.82, 0.55, 0.47)), nape.mul(0.75)));
          c.mulAssign(smoothstep(0.52, 0.62, blot.mul(0.4).add(fine.mul(0.6))).mul(nape).mul(dirt.mul(0.6).add(0.25)).oneMinus());
          // Stubble: single hairs from half a metre, clumps and thin places from one, a shadow on the jaw from further off.
          const grown = float(word(about, 9, 8)).div(255).toVar(),
            stubble = edge.mul(grown).toVar();
          // Under a beard lies a second one, painted: hairs that lie over each other, dark at the bottom, every third one grey with the
          // years. Towards the cheek there are fewer and fewer, until single ones stand on bare skin. The strips only break its outline.
          If(grown.greaterThan(0.9).and(edge.greaterThan(0.01)), () => {
            if (!close) {
              bearded.assign(smoothstep(0.1, 0.8, edge).mul(0.95));
              c.assign(mix(c, hairTone.mul(mix(0.42, 0.62, float(word(age, 16, 8)).div(255))).mul(vec3(1.16, 1.27, 1.36)), bearded));
              matt.assign(matt.max(bearded));
              return;
            }
            const years = float(word(age, 16, 8)).div(255),
              across = off.add(spotAt.x.mul(0.16)).add(fine.sub(0.5).mul(5)).div(2.1).toVar(),
              h1 = tsl.hash(across.floor().add(seed.x.mul(97).floor())).toVar(),
              along = spotAt.x.div(17).add(h1.mul(9)).toVar(),
              h2 = tsl.hash(across.floor().mul(37).add(along.floor())).toVar(),
              ridge = smoothstep(0.5, 0.12, across.fract().sub(0.5).abs()).mul(smoothstep(0, 0.25, along.fract())).mul(smoothstep(1, 0.6, along.fract())).toVar(),
              pale = smoothstep(0.7, 0.85, h2.add(years.sub(0.5).mul(0.45))),
              hairs = mix(hairTone.mul(0.4), mix(hairTone, vec3(0.3, 0.285, 0.26), 0.6).mul(1.15), pale).mul(ridge.mul(0.75).add(0.35)),
              thin = edge.add(fuzz.a.sub(0.51).mul(1.2)).toVar();
            bearded.assign(mix(smoothstep(0.1, 0.8, edge), smoothstep(h2.mul(0.62), h2.mul(0.62).add(0.26), thin), crisp).mul(0.95));
            // The tint of the skin at the end is not meant for hair.
            c.assign(mix(c, mix(hairTone.mul(mix(0.42, 0.62, years)), hairs, crisp).mul(vec3(1.16, 1.27, 1.36)), bearded));
            matt.assign(matt.max(bearded));
            n2.assign(mix(n2, vec2(0, across.fract().sub(0.5).mul(0.9).mul(crisp)), bearded));
          }).ElseIf(stubble.greaterThan(0.02), () => {
            if (!close) {
              c.assign(mix(c, hairTone.mul(0.4).add(c.mul(vec3(0.3, 0.33, 0.36))), stubble.mul(smoothstep(0.25, 0.75, grit.a.mul(0.55).add(fuzz.a.mul(0.45))).mul(0.6).add(0.6)).mul(0.68).clamp(0, 0.9)));
              matt.assign(matt.max(stubble.mul(0.5)));
              return;
            }
            // Turned and shifted row by row, and four cells in ten are empty, or the chin shows a fingerprint.
            const turned = vec2(spotAt.x.mul(0.83).add(spotAt.y.mul(0.56)), spotAt.y.mul(0.83).sub(spotAt.x.mul(0.56))).div(vec2(2.7, 1.9)).toVar(),
              lane = turned.y.add(fine.sub(0.5).mul(5)).toVar(),
              q = vec2(turned.x.add(tsl.hash(lane.floor().add(577)).mul(7)), lane).toVar(),
              home = q.floor().toVar(),
              h1 = tsl.hash(home.dot(vec2(12.71, 311.7))).toVar(),
              h2 = tsl.hash(home.dot(vec2(269.5, 18.33)).add(7.1)).toVar(),
              hairs = smoothstep(0.34, 0.16, q.sub(home).sub(vec2(h2.mul(0.5).add(0.25), h1.mul(0.4).add(0.3))).mul(vec2(0.62, 1)).length()).mul(h2.mul(0.7).add(0.5)).mul(select(tsl.hash(home.dot(vec2(57.3, 91.7)).add(3.9)).lessThan(0.6), 1.25, 0)),
              clump = smoothstep(0.25, 0.75, grit.a.mul(0.55).add(fuzz.a.mul(0.45))).mul(0.6).add(0.6);
            c.assign(mix(c, hairTone.mul(0.4).add(c.mul(vec3(0.3, 0.33, 0.36))), stubble.mul(clump).mul(mix(0.68, hairs.mul(1.1).add(0.38), crisp)).clamp(0, 0.9)));
            matt.assign(matt.max(stubble.mul(0.5)));
          });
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
          c.assign(mix(c, c.mul(vec3(1.06, 0.7, 0.65)), raw.mul(weary.mul(0.34).add(0.16)).mul(bearded.oneMinus())));
          const hollow = spot(0.032, 1.629, 0.02, 0.0095).add(spot(0.012, 1.643, 0.009, 0.012).mul(0.7)).add(spot(0.05, 1.572, 0.016, 0.022).mul(0.4)).clamp();
          c.mulAssign(mix(1, vec3(0.56, 0.46, 0.5), hollow.mul(front).mul(weary)));
          c.mulAssign(pit.mul(dirt.mul(0.4).add(0.3)).oneMinus());
          // The rims of the lids: a dark line of lashes above, a thin one below, and red wet flesh between, where the picture is stretched
          // over the inside of the socket.
          const lidSide = off.sub(66).div(16).toVar(),
            above = spotAt.x.sub(lidSide.mul(lidSide).mul(7).add(426.5)).toVar(),
            below = spotAt.x.sub(lidSide.mul(lidSide).mul(-3.5).add(446.8)).toVar(),
            atEye = smoothstep(1.5, 1.12, lidSide.abs()).toVar(),
            socket = smoothstep(0, 2.5, above).mul(smoothstep(0, -2.5, below)).mul(atEye).toVar(),
            soft = foot.mul(0.6).toVar();
          c.assign(mix(c, vec3(0.15, 0.045, 0.034).mul(c.dot(vec3(0.5, 0.35, 0.15)).mul(1.6).add(0.45)), socket.mul(0.9)));
          const rimOf = (d: Node, wide: number): Node => d.div(soft.add(wide)).toVar().mul(d.div(soft.add(wide))).negate().exp().mul(float(wide).div(soft.add(wide)).add(0.25).min(1));
          c.mulAssign(rimOf(above.add(1.2), 2.6).mul(0.86).max(rimOf(below, 1.6).mul(0.42)).mul(atEye).oneMinus());
          c.mulAssign(rimOf(above.add(8.5), 1.7).mul(atEye).mul(0.3).oneMinus());
          // Brows, hair by hair: upright beside the nose, combed outwards after that.
          const bow = off.sub(68).div(56).toVar(),
            middle = bow.mul(bow).mul(15).add(400).add(seed.x.sub(0.5).mul(4)).toVar(),
            thick = mix(8.5, 3.4, smoothstep(34, 118, off)).mul(seed.y.mul(0.5).add(0.78)).toVar(),
            across = spotAt.x.sub(middle).toVar(),
            brow = smoothstep(1.25, 0.45, across.abs().div(thick)).mul(smoothstep(19, 32, off)).mul(smoothstep(124, 100, off)).toVar();
          If(brow.greaterThan(0.01), () => {
            if (!close) {
              c.assign(mix(c, hairTone.mul(0.42).add(c.mul(0.07)), brow.mul(0.57)));
              matt.assign(matt.max(brow.mul(0.43)));
              return;
            }
            // Two layers of strokes that cross at a small angle. Only the shear may change along the brow, or the hairs bend into contour
            // lines. Inside its lane every hair leans its own way, begins and ends where it likes, and one in eight is missing.
            const at = across.div(thick).toVar(),
              strokes = (shear: Node, gap: number, salt: number): Node => {
                const w = off.add(across.mul(shear)).add(off.mul(0.19).add(seed.y.mul(7)).sin().mul(1.3)).add(fine.sub(0.5).mul(2.4)).div(gap).toVar(),
                  lane = w.floor().add(seed.x.mul(131).floor()).add(salt).toVar(),
                  o1 = tsl.hash(lane).toVar(),
                  o2 = tsl.hash(lane.mul(3).add(71)).toVar(),
                  o3 = tsl.hash(lane.mul(7).add(19)).toVar();
                return smoothstep(o3.mul(0.16).add(0.3), 0.08, w.fract().sub(0.5).sub(o1.sub(0.5).mul(0.3)).sub(o2.sub(0.5).mul(at).mul(0.55)).abs())
                  .mul(smoothstep(o1.mul(-0.9).sub(0.35), o1.mul(-0.9).add(0.1), at))
                  .mul(smoothstep(o2.mul(0.95).add(0.3), o2.mul(0.95).sub(0.15), at))
                  .mul(select(o3.lessThan(0.13), 0, o1.mul(0.5).add(0.5)));
              },
              lean = mix(0.25, 1.5, smoothstep(24, 90, off)).toVar(),
              hairs = strokes(lean, 2.1, 0).max(strokes(lean.mul(0.62).sub(0.12), 2.7, 501).mul(0.85)).toVar();
            const full = brow.mul(mix(0.62, hairs.mul(0.72).add(0.32), crisp)).toVar();
            c.assign(mix(c, hairTone.mul(0.42).add(c.mul(0.07)), full.mul(0.92).clamp()));
            matt.assign(matt.max(full.mul(0.7)));
          });
          // Dirt sits where a sleeve does not reach: hairline, jaw, the creases beside nose and mouth.
          const rubbed = spot(0.02, 1.61, 0.05, 0.055).mul(0.42),
            smear = smoothstep(0.66, 1.12, blot.mul(0.75).add(fine.mul(0.2)).add(dirt.mul(0.28)).sub(rubbed)).toVar();
          c.assign(mix(c, c.mul(vec3(0.5, 0.42, 0.35)).add(vec3(0.006, 0.004, 0.002)), smear.mul(dirt.mul(0.5).add(0.2))));
          // Every fourth has blood on him that has dried: spatter on one side, and a line where it ran.
          if (close) If(word(age, 3, 2).equal(uint(0)), () => {
            const at = vec3(select(seed.x.greaterThan(0.5), 0.045, -0.045), 1.66, -0.1),
              away = bind.sub(at).toVar(),
              // It gets thinner on its way down and stops at a drop.
              wide = smoothstep(-0.075, 0.01, away.y).mul(0.0011).add(0.0007).toVar(),
              ran = smoothstep(wide.add(0.0008), wide.mul(0.5), away.x.add(fine.sub(0.5).mul(0.009)).abs()).mul(smoothstep(-0.075, -0.068, away.y)).mul(smoothstep(0.004, 0, away.y)).mul(front),
              // Single drops, half a millimetre to two, one to a cell of 4 mm and fewer the further out.
              q = spotAt.div(11).toVar(),
              cell = q.floor().toVar(),
              b1 = tsl.hash(cell.dot(vec2(17.3, 211.9)).add(seed.y.mul(61).floor())).toVar(),
              b2 = tsl.hash(cell.dot(vec2(139.7, 23.1)).add(5.3)).toVar(),
              size = b2.mul(b2).mul(b2).mul(2.2).add(0.7).toVar(),
              drop = smoothstep(size.add(foot.mul(0.5)), size.sub(foot.mul(0.5)).max(0), q.sub(cell).sub(vec2(b2, b1.mul(7).fract()).mul(0.4).add(0.3)).mul(11).length()),
              spat = drop.mul(select(b1.lessThan(smoothstep(0.075, 0.01, away.length()).mul(0.42)), 1, 0));
            const dried = ran.max(spat).toVar();
            c.assign(mix(c, vec3(0.06, 0.0075, 0.005).mul(fine.mul(0.5).add(0.75)), dried.mul(0.88)));
          });
        }).Else(() => {
          // Cold hands: red over the knuckles, black in the creases and round the nails, worn off where they rub.
          const cuff = select(spotAt.x.greaterThan(768).and(spotAt.y.lessThan(478)), smoothstep(785, 870, spotAt.x), 0).toVar();
          c.assign(mix(c, c.mul(vec3(1, 0.74, 0.67)), blot.mul(0.4).add(0.12).mul(cuff)));
          c.mulAssign(mix(vec3(1), vec3(0.4, 0.32, 0.25), pit.mul(dirt.mul(0.5).add(0.4)).mul(cuff)));
          c.mulAssign(mix(vec3(0.36, 0.29, 0.23), vec3(0.94, 0.88, 0.82), smoothstep(0.3, 0.85, ao.add(fine.sub(0.5).mul(0.24)).sub(dirt.mul(0.18)))));
          if (close) If(spotAt.x.greaterThan(900).and(spotAt.y.lessThan(478)).and(foot.lessThan(6)), () => {
            const q = vec2(spotAt.x, spotAt.y.sub(227.8).abs()).toVar(),
              nail = float(9).toVar();
            for (const [u, v] of [[1006.7, 148], [1005, 76.5], [955, 30.5], [968, 186], [922.7, 195.7]]) nail.assign(nail.min(q.sub(vec2(u, v)).length()));
            const plate = smoothstep(6.2, 4.8, nail).toVar();
            c.assign(mix(c, vec3(0.3, 0.19, 0.135).mul(tone.shiftRight(uint(24)).bitAnd(uint(15)).equal(uint(5)).select(0.7, 1)), plate.mul(0.55)));
            c.mulAssign(smoothstep(2.6, 0.6, nail.sub(6.4).abs()).mul(dirt.mul(0.4).add(0.5)).oneMinus());
            matt.assign(plate.negate().mul(0.35));
          });
        });
        // The scans are of people who live indoors.
        // And they are orange: a fifth of the colour goes.
        const toned = c.mul(vec3(0.83, 0.775, 0.74)).toVar();
        base.assign(mix(vec3(toned.dot(vec3(0.3, 0.55, 0.15))), toned, 0.81));
        r.assign(mix(mix(0.62, 0.48, smoothstep(0.42, 0.56, here)).add(d.b.sub(0.5).mul(0.4)).add(select(isFace, 0.02, 0.14)).add(pit.mul(0.16)).add(fine.sub(0.5).mul(0.22)), 0.88, matt).clamp(0.24, 1));
        // Light bleeding through skin: red creeps past the edge of the shadow.
        const facing = vNormal.normalize().dot(environment.sunDirection),
          wrap = facing.add(0.35).div(1.35).max(0).sub(facing.max(0)).max(0);
        light.assign(
          c
            .mul(vec3(0.5, 0.17, 0.1))
            .mul(wrap)
            .mul(environment.sunColor)
            .mul(ao.mul(ao))
            .mul(0.1)
        );
      });
      If(isEye, () => {
        // A finger's breadth of iris in a ball as large as his: 12.6 mm. He looks a little down, so the lower lid touches it.
        const gazed = vUv.add(vec2(0, 0.04)).toVar(),
          e = gazed.length().mul(0.522 / 0.46).toVar(),
          hue = seed.x,
          a = gazed.y.atan(gazed.x),
          fibre = a
            .mul(23)
            .sin()
            .mul(0.5)
            .add(a.mul(41).add(seed.y.mul(9)).sin().mul(0.3))
            .mul(0.22)
            .add(0.85);
        const iris = mix(
          vec3(0.075, 0.032, 0.012),
          mix(vec3(0.07, 0.095, 0.12), vec3(0.06, 0.075, 0.04), smoothstep(0.75, 0.95, hue)),
          smoothstep(0.55, 0.7, hue)
        )
          .mul(fibre)
          .mul(mix(2.8, 0.9, smoothstep(0.2, 0.52, e)));
        base.assign(
          mix(
            iris.mul(mix(1, 0.35, smoothstep(0.4, 0.5, e))),
            // Bloodshot, yellowish and never white.
            vec3(0.31, 0.25, 0.21).mul(mix(1, vec3(0.85, 0.42, 0.36), smoothstep(0.62, 0.95, e).max(smoothstep(0.86, 0.99, a.mul(9).add(e.mul(5)).sin().mul(a.mul(23).add(seed.x.mul(9)).sin())).mul(0.6)))),
            smoothstep(0.485, 0.55, e)
          )
        );
        base.assign(mix(vec3(0.004), base, smoothstep(0.19, 0.22, e)));
        // The ball sits in a hollow under a brow. Only the lower half ever sees the sky.
        // The upper lid throws its shadow over a third of the ball.
        base.mulAssign(mix(0.3, 1, smoothstep(0, 0.9, ao)).mul(0.56).mul(mix(1, 0.24, smoothstep(0.02, 0.36, vUv.y))));
        r.assign(0.07);
        metalness.assign(0);
        ao.mulAssign(0.75);
      });
      If(mat.equal(uint(M.teeth)), () => {
        // Nobody has cleaned them in his life, and they lie in the dark: only a shout brings them into the light.
        const voice = own(46).toVar(),
          wide = float(word(voice, 0, 8)).max(float(word(voice, 8, 8)).mul(0.6)).max(float(word(own(45), 24, 8)).mul(0.5)).div(255);
        base.assign(select(tintId.equal(uint(0)), vec3(0.24, 0.18, 0.1), vec3(0.13, 0.022, 0.018)).mul(ao.mul(0.8).add(0.1)).mul(mix(0.14, 0.85, smoothstep(0.15, 0.8, wide))));
        r.assign(0.3);
      });
      if (cards)
        If(mat.equal(uint(M.hair)), () => {
          const h = texture(hair, vUv).toVar();
          const lock = tsl.hash(vUv.x.mul(24).floor().add(seed.x.mul(97)).add(bind.x.mul(140).floor())).toVar(),
            strand = vUv.x.mul(760).sin().mul(0.5).add(0.5).toVar();
          // Thin out towards the tips, so an edge is made of hairs and not of a cut card.
          covered.assign(h.g.mul(mix(strand.mul(0.5).add(0.62), strand.mul(0.75).add(0.45), smoothstep(1.6, 1.5, bind.y))));
          // A strip of beard is six points wide on the screen. There the picture is an average that lies just under the limit, so most
          // strips of a beard were not there at all, and the rest were black, because they shade each other in the pack.
          const jaw = uint(kind.w).bitAnd(uint(PartFlag.jaw >>> 16)).notEqual(uint(0)).toVar(),
            cell = vUv.x.mul(820).floor().add(vUv.y.mul(24).floor().mul(57)).toVar(),
            single = tsl.hash(cell.add(seed.x.mul(31).floor())).toVar(),
            close = smoothstep(0.0016, 0.0007, positionView.z.abs().mul(0.0011)).toVar();
          If(jaw, () => {
            covered.assign(h.g.mul(1.45).mul(strand.mul(0.3).add(0.75)));
            ao.assign(ao.mul(0.45).add(0.55));
          }).ElseIf(vUv.x.lessThan(0.5).or(vUv.y.lessThan(0.6)).and(bind.z.lessThan(-0.03)).and(bind.y.greaterThan(1.64)), () => {
            // The picture once more, very coarse, says how near the border of the cap is. There the hairs get fewer one by one.
            const inside = texture(hair, vUv).level(5).g.toVar();
            covered.mulAssign(smoothstep(single.mul(0.42).add(0.45), single.mul(0.42).add(0.6), inside.add(scatter.mul(0.12))));
          }).ElseIf(word(about, 23, 2).equal(uint(3)), () => {
            // A tonsure is a ring from temple to temple. In front its locks hung over a bare forehead as black flakes: there they end, one hair after the other,
            // and every lock runs out into single hairs instead of ending in a rag.
            const round = bind.x.abs().atan(bind.z.add(0.05).negate());
            covered.mulAssign(smoothstep(0.95, 1.35, round.add(single.sub(0.5).mul(0.5))).mul(smoothstep(1, 0.45, vUv.y.sub(0.63).div(0.36).sub(single.mul(0.35)))));
          });
          // Its border is scattered over the points of the screen, or a beard is a bundle of black straps.
          if (tier !== 'low') covered.assign(covered.add(scatter.mul(select(jaw, 0.6, 0.42)).mul(smoothstep(0.05, 0.3, covered)).mul(smoothstep(4, 2, positionView.z.abs()))));
          const years = float(word(age, 16, 8)).div(255);
          base.assign(
            mix(colour(own(38)).mul(select(jaw, 0.62, 1)), vec3(0.3, 0.28, 0.25), select(jaw, smoothstep(0.62, 1.05, lock.mul(0.6).add(years.mul(0.75))).mul(0.8), smoothstep(1.0, 1.2, lock.mul(0.6).add(years.mul(0.75))).mul(0.6)))
              // Unwashed for weeks: strands differ by a shade, not by a colour.
              .mul(h.r.mul(1.25).add(0.32))
              .mul(lock.mul(0.3).add(0.72))
              .mul(mix(0.95, single.mul(0.6).add(0.62), close))
              .add(vec3(0.007, 0.0055, 0.004).mul(strand.add(lock)))
              .mul(mix(0.32, 1, ao))
          );
          base.assign(mix(base, vec3(0.05, 0.036, 0.024), dirt.mul(smoothstep(1.68, 1.46, bind.y)).mul(select(jaw, 0.25, 0.6))));
          r.assign(lock.mul(0.12).add(0.78));
          n2.assign(vec2(h.r.sub(0.5), 0).mul(0.8));
          metalness.assign(0);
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
      const woven = cloth,
        flags = uint(kind.w).toVar(),
        trunk = flags.bitAnd(uint(256)).notEqual(uint(0)).toVar(),
        behind = vBindNormal.z.greaterThan(0).toVar(),
        // One pixel in metres at this distance. Lines never get thinner than that, they get fainter.
        px = positionView.z.abs().mul(0.0011).max(0.0004).toVar(),
        near = smoothstep(11, 7, positionView.z.abs()).toVar(),
        strapped = float(0).toVar();
      // Whether the open edge next to here runs across the cloth, as a hem does, or up it, as a slit does.
      const du = vUv.dFdx().toVar(),
        dv = vUv.dFdy().toVar(),
        de = vec2(edge.dFdx(), edge.dFdy()).toVar(),
        edgeRuns = de.y.mul(du.x).sub(de.x.mul(dv.x)).abs().greaterThan(de.x.mul(dv.y).sub(de.y.mul(du.y)).abs()).toVar();
      const line = (d: Node, half: number): Node => smoothstep(px.add(half), px.mul(0.3), d.abs()).mul(float(half * 2).div(px.add(half)).min(1));
      If(woven, () => {
        const hide = mat.equal(uint(M.leather)).toVar(),
          quilted = mat.equal(uint(M.quilt)).toVar(),
          plain = hide.or(quilted).not().toVar();
        // Homespun: the same weave once more, three times as coarse, is what can be seen from two metres.
        const yarn = texture(detail, weft.mul(look.x).mul(0.31)).depth(mat).grad(weftX.mul(look.x).mul(0.31), weftY.mul(look.x).mul(0.31)).toVar();
        If(plain, () => {
          base.mulAssign(yarn.a.sub(0.5).mul(1.5).add(1).clamp(0.75, 1.25));
          n2.addAssign(yarn.rg.mul(2).sub(1).mul(0.45));
        });
        // From a metre away the threads tell what it is. Wool is a slanting twill with a nap that catches the light along every outline,
        // linen is flat, with threads that swell and thin out, and shines a little where it is creased.
        If(plain, () => {
          const linen = mat.equal(uint(M.linen)).toVar(),
            shown = smoothstep(0.0025, 0.001, px).toVar();
          if (close) If(shown.greaterThan(0.01), () => {
            const twill = vUv.x.add(vUv.y.mul(0.62)).add(fine.sub(0.5).mul(0.0016)).mul((2 * Math.PI) / 0.0044).toVar(),
              slub = (along: Node, over: Node): Node => tsl.hash(over.div(0.0029).floor().add(along.div(0.038).add(tsl.hash(over.div(0.0029).floor())).floor().mul(57))).sub(0.5);
            const thread = select(linen, slub(vUv.x, vUv.y).add(slub(vUv.y, vUv.x)).mul(0.24), twill.sin().mul(0.15)).toVar();
            base.mulAssign(thread.mul(shown).add(1));
            n2.addAssign(select(linen, vec2(0), vec2(0.62, 0.4).mul(twill.cos().mul(0.34))).mul(shown));
          });
          const graze = vNormal.normalize().dot(tsl.cameraPosition.sub(positionWorld).normalize()).abs().oneMinus().toVar();
          base.assign(mix(base, base.mul(1.7).add(0.012), select(linen, 0, graze.mul(graze).mul(graze).mul(0.75))));
        });
        If(quilted, () => {
          base.mulAssign(d.a.sub(0.47).mul(2.6).add(1).clamp(0.5, 1.2));
          n2.mulAssign(1.25);
        });
        // Weight: folds hang from the belt down. Over the shoulders the cloth is pulled flat. Hide and quilting are too stiff for most of it.
        // The folds are drawn out three times as long as wide and shaded softly: narrow dark lines that wander are the grain of a plank.
        const fall = vec2(1.9, 0.62),
          hang = texture(detail, vUv.mul(fall).add(seed)).depth(uint(DRAPE)).grad(vUv.dFdx().mul(fall), vUv.dFdy().mul(fall)).toVar(),
          weight = select(plain, mix(1, 0.3, smoothstep(1.0, 1.34, bind.y)), 0.22).toVar();
        n2.addAssign(hang.rg.mul(2).sub(1).mul(vec2(1.15, 0.35)).mul(weight));
        base.mulAssign(mix(1, mix(0.8, 1.06, smoothstep(0, 0.9, hang.b)), weight));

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
          // It follows the triangles of the edge, so it is only a hint.
          const sewn = select(turned.lessThanEqual(seam), 0.35, 1).toVar(),
            stitch = smoothstep(0.3, 0.45, run.mul(95).fract().sub(0.5).abs()).oneMinus().mul(line(seam.sub(0.0085), 0.0016)).mul(smoothstep(0.0034, 0.0016, px)),
            groove = line(seam, 0.0028).mul(sewn).toVar();
          base.mulAssign(groove.mul(0.72).mul(near).oneMinus());
          base.mulAssign(smoothstep(0.02, 0.004, seam).mul(0.16).mul(near).oneMinus());
          base.assign(mix(base, base.mul(0.5).add(vec3(0.16, 0.135, 0.095)), stitch.mul(0.75).mul(sewn).mul(near)));
          dented.addAssign(smoothstep(0.012, 0.004, seam).mul(sewn).mul(0.0022).sub(groove.mul(0.0026)).mul(near));

          // The last centimetre has lost its weft: single threads of uneven length, dark between them. Painted, because nothing here may be cut out.
          if (close) If(plain.and(bind.y.lessThan(0.95)).and(edge.greaterThan(0.66)), () => {
            const over = float(1).sub(edge).mul(0.05).toVar(),
              run = select(edgeRuns, weft.x, weft.y).toVar(),
              // They lean, now one way and now the other, some are thick and some are gone.
              along = run.add(over.mul(run.mul(61).sin().mul(0.35).add(run.mul(173).sin().mul(0.3)))).add(fine.sub(0.5).mul(0.005)).div(0.0016).toVar(),
              own1 = tsl.hash(along.floor().add(911)).toVar(),
              reach = run.mul(37).add(seed.x.mul(9)).sin().mul(run.mul(91).sin()).mul(0.5).add(0.5).mul(0.0075).add(own1.mul(0.005)).add(0.001).toVar(),
              bare = smoothstep(reach, reach.sub(0.0025), over).toVar(),
              thread = smoothstep(own1.mul(0.3).add(0.2), own1.mul(0.22), along.fract().sub(0.5).abs()).mul(select(own1.lessThan(0.2), 0.15, own1.mul(0.5).add(0.5))),
              seen = mix(0.45, thread, smoothstep(0.0024, 0.0011, px));
            base.assign(mix(base, mix(base.mul(0.12), base.mul(1.15).add(vec3(0.02, 0.016, 0.011)), seen), bare.mul(near)));
          });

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
          stain = smoothstep(level.sub(calm.mul(0.1)).sub(0.05), level.add(0.22).add(calm.mul(0.1)), soaked).toVar(),
          shore = stain.mul(smoothstep(level.add(0.2), level.add(0.08), soaked));
        // Earth and sweat are brown: they take the blue first, or pale linen looks like flaking paint.
        base.mulAssign(mix(vec3(1), vec3(0.8, 0.69, 0.53), stain).mul(shore.mul(0.12).oneMinus()));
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
        r.assign(mix(mix(r.max(select(hide, 0.5, select(mat.equal(uint(M.linen)), 0.7, 0.93))), 0.5, strapped), 0.55, grease.mul(select(hide, 0.8, 0.15))));
        // A frayed edge shows its pale threads, broken by dirt.
        const fray = smoothstep(0.7, 0.95, edge).mul(smoothstep(0.42, 0.6, fine.add(d.a.sub(0.5).mul(0.8)))).mul(wear.mul(0.6).add(0.3));
        base.assign(mix(base, vec3(0.2, 0.17, 0.125), fray.mul(0.5)));
        // Road dust: black cloth goes grey, pale cloth goes brown, in patches with an end to them, and thicker towards the ground.
        const dust = smoothstep(0.42, 0.95, fine.sub(0.5).mul(calm.oneMinus()).mul(0.2).add(blot.mul(0.75)).add(smoothstep(1.0, 0.4, bind.y).mul(0.3))).mul(dirt.mul(0.3).add(0.05));
        base.assign(mix(base, vec3(0.13, 0.094, 0.058), dust));
        // Hose bunches behind the knee and over the shoe. Not the gown that hangs round it.
        const bunch = smoothstep(0.13, 0.02, bind.y.sub(0.5).abs()).mul(0.7).max(smoothstep(0.2, 0.05, bind.y.sub(0.16).abs())).mul(smoothstep(0.5, 0.35, vBindNormal.y.abs())).mul(smoothstep(0.135, 0.105, vec2(bind.x.abs().sub(0.1), bind.z).length())).mul(select(trunk, 0, 1));
        const crease = bind.y.mul(150).add(bind.x.mul(38)).add(grime.a.mul(11)).add(bind.z.mul(22)).toVar();
        n2.y.addAssign(crease.cos().mul(bunch).mul(0.42));
        base.mulAssign(crease.sin().mul(0.5).add(0.5).mul(bunch).mul(0.4).oneMinus());
      });
      // A straw hat of a year: grey from rain, a dark band where he sweats and where he takes hold of it.
      If(mat.equal(uint(M.straw)).or(mat.equal(uint(M.rope))), () => {
        const held = smoothstep(0.35, 0.85, blot.mul(0.6).add(fine.mul(0.35)).add(dirt.mul(0.35))).mul(dirt.mul(0.5).add(0.3)).toVar();
        base.assign(mix(base, vec3(base.dot(vec3(0.3, 0.55, 0.15))), 0.25));
        base.mulAssign(mix(vec3(1), vec3(0.4, 0.33, 0.25), held).mul(mix(1, 0.72, dirt)).mul(mix(0.55, 1, ao)));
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
          .mul(smoothstep(1.5, 1.38, bind.y))
          .mul(dirtable)
          .mul(select(soft, 0.6, 0.92))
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
        // Cloth drinks it: no border, it gets thinner over a foot of height and stays longest where the threads lie deep.
        crust = select(soft, smoothstep(-0.13, 0.2, depth.add(d.a.sub(0.5).mul(0.35))), smoothstep(-0.006, 0.012, depth)).mul(dirtable).toVar(),
        mud = crust.mul(select(soft, 0.88, select(isSkin, 0.86, 0.97))).max(splash.mul(select(isSkin, 0.25, 1))).toVar(),
        fresh = smoothstep(0.42, 0.05, bind.y.add(clod.mul(0.25))).mul(mud).toVar();
      base.mulAssign(wetness.mul(select(soft, 0.3, 0.55)).oneMinus());
      r.assign(mix(r, r.min(0.58), wetness));
      // Dry it is pale and rough on the lumps, dark in the cracks. Wet it is nearly black and mirrors the sky.
      const lump = grit.a,
        mudTone = mix(vec3(0.079, 0.057, 0.038), vec3(0.03, 0.02, 0.0125), fresh).mul(select(soft, lump.mul(0.3).add(0.7).mul(d.a.mul(2)), lump.mul(0.75).add(0.5)));
      base.assign(mix(base, mudTone, mud));
      r.assign(mix(r, mix(0.94, 0.44, fresh.mul(smoothstep(0.55, 0.2, lump))), mud));
      n2.assign(mix(n2, grit.rg.mul(2).sub(1).mul(select(soft, 0.3, 1.25)).add(n2.mul(select(soft, 0.8, 0.45))), mud));
      // It has a thickness: a dark line under every edge.
      const lip = crust.mul(crust.oneMinus()).mul(4).max(splash.mul(splash.oneMinus()).mul(select(isSkin, 0.15, 1.2))).clamp();
      base.mulAssign(lip.mul(select(soft, 0, 0.5)).oneMinus());
      metalness.mulAssign(mud.oneMinus());
      ao.mulAssign(mix(1, lump.mul(select(soft, 0.15, 0.5)).add(select(soft, 0.88, 0.6)), mud));
      // Old blood, on about a third of them: brown, stiff, and mostly somebody else's.
      If(word(age, 0, 3).lessThan(uint(2)), () => {
        const c0 = vec3(seed.y.sub(0.5).mul(0.3), seed.x.mul(0.35).add(1.05), -0.16),
          far = bind.sub(c0).mul(vec3(1, 0.62, 0.8)).length();
        // A few drops round the stain. `grit.b` is drops already; lumps would make a camouflage coat of it.
        const drops = smoothstep(0.55, 0.75, grit.b.add(smoothstep(0.4, 0.1, far).mul(0.15)));
        const old = smoothstep(0.13, 0.1, far.add(clod.mul(0.12))).mul(0.85).max(drops.mul(smoothstep(0.42, 0.2, far)).mul(smoothstep(1.5, 1.4, bind.y))).mul(dirtable).mul(smoothstep(0.03, -0.05, bind.z)).toVar();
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
        // One value per triangle: at full strength the tip of a nose is cut like a stone.
        n.assign(n.add(adjust.mul(sign).mul(0.25)).normalize());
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
      // Beyond the soft light beside the lens a man at night was a black shape before black ground, and one shot at nobody. The sky behind
      // him draws his edge, thin and cool. It follows the exposure, so it is always the same small part of the picture, and by day there is none.
      // Whoever is near enough to fight has most of it. At forty metres, whole ranks shone blue-white before ground that got none of that light.
      const away = positionView.z.negate().toVar(), dusk = smoothstep(0.42, 0.62, environment.fill).toVar();
      // Which way his height grows along his body: up for whoever stands. The dead lie, and must not shine brighter than the living.
      const grows = q1.mul(vBind.y.dFdx()).add(q2.mul(vBind.y.dFdy())).mul(p1.dot(q1).sign()).toVar(),
        stands = smoothstep(0.35, 0.75, grows.y.div(grows.length().max(1e-9))).toVar();
      If(dusk.greaterThan(0.01).and(away.greaterThan(5)).and(away.lessThan(70)), () => {
        const line = bump.dot(tsl.cameraPosition.sub(positionWorld).normalize()).clamp().oneMinus().toVar();
        light.addAssign(base.mul(0.75).add(0.07).mul(vec3(0.88, 0.96, 1.08)).mul(line.mul(line)).mul(smoothstep(-0.5, 0.2, bump.y).mul(smoothstep(0.45, 0.95, bump.y).mul(-0.85).add(1)))
          .mul(ao).mul(stands).mul(smoothstep(5, 13, away)).mul(smoothstep(70, 18, away)).mul(dusk).mul(3).div(frame.exposure));
      });
      glow.assign(light);
      cover.assign(covered);
      return vec4(base.clamp(0.002, 0.95), covered);
    }, 'vec4')();

  /** `lined`: cloth is one sheet, so whoever is close shows its inside as well. In the ranks behind nobody sees a lining. */
  const build = (cards: boolean, lined = tier !== 'low', close = true): THREE.MeshStandardNodeMaterial => {
    const m = new THREE.MeshStandardNodeMaterial({ side: cards || lined ? THREE.DoubleSide : THREE.FrontSide });
    m.name = cards ? 'Army hair' : 'Army';
    const color = fragmentStage(cards, close);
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
  return { solid: build(false), rear: build(false, false, false), hair: build(true), shadow, now, then };
}
