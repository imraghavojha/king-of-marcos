import { tsl, type Node } from '../../render/tsl.ts';
import { environment } from '../../render/uniforms.ts';
import type { Scans } from './finish.ts';

// Depth for mud close to the camera. The ground mesh stays flat; the line of sight is followed down into the scanned height of the soil
// and into boot prints, until it meets something. Only on High, only in the first few metres, and only where there is mud.
const { Fn, If, Loop, Break, texture, vec2, vec3, vec4, float, int, mix, smoothstep, cameraPosition, positionWorld } = tsl;

/** Metres between the highest clod and the bottom of the deepest print. */
const DEEP = 0.1;
/** From here on it fades, and here it is gone. A step there is smaller than a pixel. */
const NEAR = 4.6, GONE = 7.6;

/**
 * Boot prints and clods, one or the other in every cell of two thirds of a metre. Height to add to the soil: a sole presses down and the mud
 * it pushed aside stands up around it, and a clod is what a boot or a hoof tore out. `grain` is the height of the soil there, which frays the edges.
 */
const prints = Fn(([at, grain]: Node[]) => {
  const p = at.div(0.64).toConst(), cell = p.floor().toConst();
  const h = vec3(cell.dot(vec2(127.1, 311.7)), cell.dot(vec2(269.5, 183.3)), cell.dot(vec2(419.2, 371.9))).sin().mul(43758.5453).fract().toConst();
  const turn = h.z.sub(0.5).mul(1.5).add(h.x.greaterThan(0.72).select(2.6, 0.5)).toConst(), c = turn.cos().toConst(), s = turn.sin().toConst();
  const off = p.fract().sub(h.xy.mul(0.36).add(0.32)).mul(0.64).toConst(), a = off.x.mul(c).add(off.y.mul(s)).toConst(), b = off.y.mul(c).sub(off.x.mul(s)).toConst();
  const fray = grain.sub(0.5).mul(0.55).toConst(), added = float(0).toVar();
  If(h.x.add(h.y).fract().greaterThan(0.38), () => {
    // The sole is wider at the ball of the foot, the heel is a block of its own behind it.
    const sole = vec2(a.sub(0.045).div(0.105), b.div(a.mul(0.12).add(0.047))).length(), heel = vec2(a.add(0.105).div(0.04), b.div(0.037)).length();
    const near = sole.min(heel.add(0.05)).add(fray).toConst(), pressed = smoothstep(1.2, 0.72, near).toConst(), side = h.z.mul(6.283).add(a.mul(9)).sin().mul(0.5).add(0.6);
    added.assign(pressed.mul(-0.55).add(smoothstep(2.1, 1.2, near).mul(pressed.oneMinus()).mul(0.3).mul(side)).add(a.mul(210).sin().mul(0.07).mul(pressed)));
  }).Else(() => {
    const far = vec2(a.div(0.13), b.div(0.085)).length().add(fray.mul(1.3)).toConst(), other = vec2(a.add(0.16).div(0.06), b.sub(0.09).div(0.05)).length().add(fray.mul(1.3)).toConst();
    added.assign(smoothstep(1.15, 0.45, far).mul(0.42).max(smoothstep(1.1, 0.5, other).mul(0.3)).sub(0.04));
  });
  return added;
}, { at: 'vec2', grain: 'float', return: 'float' });

/** Slope the prints add at a place, for the normal. */
const slopes = Fn(([at, grain, deep]: Node[]) => {
  const e = 0.007, slope = vec2(0).toVar();
  If(deep.greaterThan(0.03), () => {
    const side = (x: number, y: number): Node => prints(at.add(vec2(x, y)), grain);
    slope.assign(vec2(side(e, 0).sub(side(-e, 0)), side(0, e).sub(side(0, -e))).mul(deep.mul(DEEP / (2 * e))));
  });
  return slope;
}, { at: 'vec2', grain: 'float', deep: 'float', return: 'vec2' });

export interface Dug {
  /** How far the place one really sees lies from the flat one, in metres. */
  shift: Node;
  /** 1 on top, 0 at the bottom of a print. */
  height: Node;
  slope: Node;
  /** What is left of the sun. */
  shade: Node;
  /** 0 to 1, how much of all this there is here. */
  deep: Node;
}

/**
 * `uv` is the flat place in the units of `sampleGround`, `lay` turns metres on the ground into those units, `amount` says how much mud there is
 * and `offset` is how `sampleGround` moves the scan here.
 */
export function dig(set: Scans, layer: number, uv: Node, lay: (metres: Node) => Node, offset: Node, amount: Node, distance: Node): Dug {
  const deep: Node = amount.mul(smoothstep(NEAR, GONE, distance).oneMinus()).toVar();
  const found: Node = Fn(() => {
    const result = vec4(0, 0, 1, 1).toVar();
    If(deep.greaterThan(0.03), () => {
      const at = positionWorld.xz.toConst(), sight = positionWorld.sub(cameraPosition).normalize().toConst(), lod = distance.mul(0.3).min(2).toConst(), start = uv.mul(0.5).add(offset).toConst();
      const soil = (move: Node): Node => { const grain = texture(set.colour, start.add(lay(move).mul(0.5))).depth(int(layer)).level(lod).a.toConst(); return grain.mul(0.8).add(prints(at.add(move), grain)).clamp(0, 1); };
      // Seen very flat, a ray would run for metres. It gets no longer than about five times the depth.
      const run = sight.xz.div(sight.y.negate().max(0.2)).mul(deep.mul(DEEP)).toConst(), count = 14;
      const t = float(0).toVar(), last = float(0).toVar(), before = float(0).toVar(), here = soil(vec2(0)).toVar();
      If(here.lessThan(0.995), () => {
        before.assign(here.oneMinus());
        Loop(count, () => {
          last.assign(t); t.addAssign(1 / count);
          here.assign(soil(run.mul(t)));
          const gap = t.oneMinus().sub(here).toConst();
          If(gap.lessThanEqual(0), () => { t.assign(mix(last, t, before.div(before.sub(gap).max(1e-3)).clamp())); Break(); });
          before.assign(gap);
        });
      });
      const shift = run.mul(t).toConst(), shade = float(1).toVar();
      here.assign(soil(shift));
      // What stands between here and the sun. Under cloud there is no such shadow.
      const sun = environment.sunDirection;
      If(sun.y.greaterThan(0.02).and(environment.blur.lessThan(0.5)), () => {
        const toward = sun.xz.div(sun.y.max(0.16)).mul(DEEP).mul(deep).toConst(), most = float(0).toVar();
        for (const step of [0.06, 0.14, 0.26, 0.42]) most.assign(most.max(soil(shift.add(toward.mul(step))).sub(here.add(step))));
        shade.assign(smoothstep(0.02, 0.16, most).mul(deep).mul(-0.62).add(1));
      });
      result.assign(vec4(shift, mix(1, here, deep), shade));
    });
    return result;
  })().toVar();
  return { shift: found.xy, height: found.z, slope: slopes(positionWorld.xz.add(found.xy), found.z, deep), shade: found.w, deep };
}
