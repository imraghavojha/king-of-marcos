import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { sceneDistance, surfaceNoise } from '../../render/api.ts';
import { pixelNoise } from '../../render/gpu.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import { bowl, yaw } from '../../../../content/missions/04-new-year/places.ts';

const { Fn, vec2, vec3, float, smoothstep, exp, uniform, positionWorld, positionView, cameraPosition } = tsl;
/** The space behind the boards, in the stadium's own metres: x into the tunnel, y up, z across it. */
const LOW = [41.02, 0.1, 43.3] as const, HIGH = [54, 3.45, 48.7] as const;
/** The brightest the lit air can ever be on the screen. Somebody who stands in it stays somebody. */
const CEILING = 0.3;
/** And how bright the gaps are, for an eye that is used to the dark. */
const GLARE = 1.5;
const wallBehind = (solid: Node, out: Node): Node => solid.sub(out).max(0);

/**
 * The air behind the boards at the mouth of the tunnel. Not one sheet for each gap, but one volume, and for every pixel the question how
 * much light the eye looks through. A gap is a hand wide at the boards, two hands ten metres in, and fades from there, so there is no
 * edge anywhere, whoever stands in it is lit in front and dark behind, and there is always dark air between two of them. The gaps
 * themselves are white: wherever the eye passes between two boards and finds nothing near behind them.
 */
export class Mouth {
  private readonly mesh: T.Mesh; private readonly power = uniform(0) as Node; private readonly walker = uniform(new T.Vector2(0, 0)) as Node;
  constructor(ctx: ClientContext, gaps: readonly number[]) {
    const g = new T.BoxGeometry(HIGH[0] - LOW[0], HIGH[1] - LOW[1], HIGH[2] - LOW[2]), m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.BackSide, blending: T.AdditiveBlending });
    m.lights = false; m.fog = false; m.userData.lean = { skip: true }; m.colorNode = this.look(gaps, ctx.tier === 'low' ? 7 : 16);
    this.mesh = new T.Mesh(g, m); this.mesh.name = 'Lit air at the mouth'; this.mesh.renderOrder = 17; this.mesh.position.set(...bowl((LOW[0] + HIGH[0]) / 2, (LOW[2] + HIGH[2]) / 2, (LOW[1] + HIGH[1]) / 2)); this.mesh.rotation.y = yaw; ctx.scene.add(this.mesh);
  }
  private look(gaps: readonly number[], steps: number): Node {
    const zero = bowl(0, 0, 0), c = Math.cos(yaw), s = Math.sin(yaw);
    const turned = (v: Node): Node => vec3(v.x.mul(c).sub(v.z.mul(s)), v.y, v.x.mul(s).add(v.z.mul(c)));
    return Fn(() => {
      const ray: Node = positionWorld.sub(cameraPosition).toConst(), out: Node = ray.length().toConst(), way: Node = ray.div(out).toConst(), d: Node = turned(way).toConst(), o: Node = turned(cameraPosition.sub(vec3(...zero))).toConst();
      // Where the line of sight comes into the box, or where the eye is, if that is inside.
      const safe: Node = d.abs().max(1e-4).mul(d.sign().add(d.sign().abs().oneMinus())).toConst(), a: Node = vec3(...LOW).sub(o).div(safe).toConst(), b: Node = vec3(...HIGH).sub(o).div(safe).toConst(), near: Node = a.min(b).toConst();
      const start: Node = near.x.max(near.y).max(near.z).clamp(0, out).toConst();
      const solid: Node = sceneDistance().mul(out).div(positionView.z.negate().max(0.01)), stop: Node = out.min(solid).max(start).toConst(), part: Node = stop.sub(start).div(steps).toConst();
      const sum: Node = float(0).toVar(), skip: Node = pixelNoise().toConst();
      for (let i = 0; i < steps; i++) {
        const q: Node = o.add(d.mul(start.add(part.mul(skip.add(i))))).toConst(), u: Node = q.x.sub(LOW[0]).div(12.4).clamp().toConst(), w: Node = u.pow(0.8).mul(0.085).add(0.034).toConst(), rays: Node = float(0).toVar();
        for (const gap of gaps) { const off: Node = q.z.sub(float(46).sub(u.mul(0.25).add(1).mul(gap))).div(w).toConst(); rays.addAssign(exp(off.mul(off).negate())); }
        // The lamp outside stands high, so the light comes down into the tunnel and its upper edge sinks.
        const top: Node = float(3.3).sub(q.x.sub(41).mul(0.1)), high: Node = smoothstep(top, top.sub(0.9), q.y).mul(smoothstep(0, 0.5, q.y).mul(0.5).add(0.5));
        const slow: Node = surfaceNoise(vec2(q.x.mul(0.11).add(frame.time.mul(0.007)), q.y.mul(0.16).add(q.z.mul(0.09)))).r, fine: Node = surfaceNoise(vec2(q.x.mul(0.43).sub(frame.time.mul(0.012)), q.y.mul(0.5).add(q.z.mul(0.31)).add(frame.time.mul(0.009)))).g;
        // Somebody walks past outside, between the lamp and the boards.
        const wide: Node = q.x.sub(34.5).div(3.1).toConst(), past: Node = q.z.sub(this.walker.x.sub(46.2).mul(wide).add(46.2)).div(wide.mul(0.3)).toConst(), shade: Node = exp(past.mul(past).negate()).mul(this.walker.y).mul(0.92).oneMinus();
        // Nothing hangs right in front of the lens.
        const lens: Node = smoothstep(0.5, 2.6, q.distance(o));
        sum.addAssign(rays.mul(lens).mul(u.mul(-1.9).exp()).mul(u.mul(0.9).add(0.35)).mul(smoothstep(1, 0.72, u)).mul(high).mul(slow.mul(1.2).add(0.25)).mul(fine.mul(0.7).add(0.6)).mul(shade));
      }
      const seen: Node = sum.mul(part).mul(this.power).mul(0.8).toConst();
      // The line of sight leaves the space through the side where the boards are, and the picture's own depth says whether a board is there.
      const leaves: Node = o.add(d.mul(out)).toConst(), between: Node = smoothstep(0.03, 0.005, leaves.x.sub(LOW[0]).abs()).mul(smoothstep(2.6, 6, wallBehind(solid, out))).mul(smoothstep(3.1, 2.2, leaves.y).mul(0.85).add(0.15));
      return vec3(1, 0.965, 0.9).mul(seen.div(seen.div(CEILING).add(1)).add(between.mul(this.power).mul(GLARE)));
    })();
  }
  /** `power` 1 while the boards are up. `walker` is where across the mouth somebody passes outside, or null. */
  set(power: number, walker: number | null) { this.power.value = power; this.walker.value.set(walker ?? 0, walker === null ? 0 : 1); this.mesh.visible = power > 0.005; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as T.Material).dispose(); }
}
