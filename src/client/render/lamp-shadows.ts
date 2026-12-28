import { LampCasters } from './lamp-casters.ts';
import * as THREE from 'three/webgpu';
import { pixelNoise, type Gpu } from './gpu.ts';
import type { LocalLight } from './lights.ts';
import { PLAIN, type Quality } from './quality.ts';
import { Layer, casterPass } from './shadows.ts';
import { tsl, type Node } from './tsl.ts';

const { Fn, If, texture, textureLoad, ivec2, renderGroup, uniformArray, vec2, float, int, mix, smoothstep } = tsl;
/** Half the width of a household lamp with its shade, in metres. It makes a shadow sharp where it starts and soft further away. */
const BULB = 0.045;

interface Slot { light: LocalLight | null; readonly camera: THREE.PerspectiveCamera; readonly matrix: THREE.Matrix4; score: number; age: number; /** Where it looks, the view its kept map was drawn with, the view of the last frame. */ readonly look: THREE.Vector3; readonly kept: THREE.Matrix4; readonly last: THREE.Matrix4; stale: boolean; aged: boolean; quiet?: boolean; blocker?: THREE.Mesh }

/**
 * Shadows for the few lamps that matter right now. A light earns a place by how much it lights what the player looks at, compared
 * with everything else that lights it, so by day this does nothing. Lamps without a direction get one wide view toward the player's
 * surroundings instead of six.
 */
export class LampShadows {
  readonly slots: Slot[]; private readonly target: THREE.RenderTarget | null = null; private readonly depth: THREE.DepthTexture | null = null;
  /** What never moves, one layer per lamp. */
  private readonly still: THREE.RenderTarget | null = null; private readonly region = new THREE.Box3();
  private readonly gpu: Gpu; private readonly scene: THREE.Scene; private readonly size: number; private turn = 0;
  private readonly at = new THREE.Vector3(); private readonly way = new THREE.Vector3(); private readonly caster: ReturnType<typeof casterPass> | null = null;
  /** Per lamp, to turn stored depth back into metres: depth = x / metres - y. z: metres to texture at one metre. w: half the lamp's width. */
  private readonly lens = Array.from({ length: 8 }, () => new THREE.Vector4(1, 0, 1, 0));
  // These eight projections stay fixed for the entire scene submission.
  private readonly lenses: Node = uniformArray(this.lens, 'vec4').setGroup(renderGroup);
  private readonly casters = new LampCasters();
  private readonly ranked: { light: LocalLight; score: number }[] = [];

  constructor(gpu: Gpu, scene: THREE.Scene, quality: Quality) {
    this.gpu = gpu; this.scene = scene;
    const { count, size } = gpu.webgpu ? quality.lampShadows : { count: 0, size: 1 };
    this.size = size;
    this.slots = Array.from({ length: count }, () => ({ light: null, camera: new THREE.PerspectiveCamera(90, 1, 0.12, 50), matrix: new THREE.Matrix4(), score: 0, age: 0, look: new THREE.Vector3(), kept: new THREE.Matrix4(), last: new THREE.Matrix4(), stale: true, aged: true }));
    if (!count) return;
    const make = (name: string): THREE.RenderTarget => {
      const depth = new THREE.DepthTexture(size, size, THREE.FloatType, undefined, undefined, undefined, undefined, undefined, undefined, undefined, count);
      depth.name = name; depth.compareFunction = gpu.renderer.reversedDepthBuffer ? THREE.GreaterEqualCompare : THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
      return new THREE.RenderTarget(size, size, { count: 0, depth: count, depthTexture: depth, generateMipmaps: false });
    };
    this.target = make('Lamp shadows'); this.still = make('Lamp shadows, still'); this.depth = this.target.depthTexture!;
    this.caster = casterPass(gpu.renderer);
  }

  /** Something that never moves has changed near here. */
  changed(box?: THREE.Box3): void { for (const slot of this.slots) if (!box || !slot.light || box.distanceToPoint(slot.light.position) < slot.light.radius) slot.stale = true; }

  /** `seen` is how much light the eye is used to, in lux. A lamp far below that cannot be seen to cast anything. */
  update(lights: readonly LocalLight[], eye: THREE.Vector3, forward: THREE.Vector3, seen: number): void {
    if (!this.target || !this.caster) return;
    const { ranked, slots } = this;
    ranked.length = 0;
    for (const light of lights) {
      if (light.shadow === false) continue;
      // Judge by the ground a few steps ahead, and for spots by whether they point there at all. A big fire counts from further off:
      // whoever runs past in front of it throws a long shadow toward the camera.
      const reach = Math.min(light.radius * 0.5, light.fire ? 16 : 7), to = this.at.copy(eye).addScaledVector(forward, reach), square = Math.max(this.way.subVectors(to, light.position).lengthSq(), 0.6), distance = Math.sqrt(square);
      if (distance > light.radius * 1.15) continue;
      let lux = light.power / Math.max(square, light.spot ? 9 : 2);
      if (light.spot) { const facing = this.way.dot(light.direction) / distance; lux *= THREE.MathUtils.smoothstep(facing, Math.cos(Math.min(light.angle * 1.7, 3)), Math.cos(light.angle * 0.5)) * 1.6 + 0.12; }
      // A narrow beam seldom covers that one point. What counts for it is the pool it throws: bright, in front of the lens and near, it shows a shadow best of all.
      if (light.spot && light.angle < 0.45) {
        const along = THREE.MathUtils.clamp(-this.way.subVectors(light.position, to).dot(light.direction), 3, light.radius), off = this.way.copy(light.position).addScaledVector(light.direction, along).distanceTo(to), ahead = this.way.sub(eye).dot(forward);
        if (ahead > 0) lux = Math.max(lux, light.power / (along * along) * THREE.MathUtils.smoothstep(8 - off + along * Math.tan(light.angle), 0, 5));
      }
      let score = lux * (light.shadow === true ? 3 : 1);
      if (score < seen * 0.12) continue;
      if (slots.some((s) => s.light === light)) score *= 1.5;
      ranked.push({ light, score });
    }
    ranked.sort((a, b) => b.score - a.score);
    ranked.length = Math.min(ranked.length, slots.length);
    // Lights keep their place while they stay on the list, so nothing flickers when the order changes.
    for (const slot of slots) { slot.age++; if (slot.light && !ranked.some((r) => r.light === slot.light)) { slot.light.layer = 0; slot.light = null; slot.blocker = undefined; slot.quiet = false; } }
    for (const { light } of ranked) {
      if (slots.some((s) => s.light === light)) continue;
      const free = slots.find((s) => !s.light)!;
      free.light = light; free.age = 1e6; free.aged = free.stale = true;
    }
    const { renderer } = this.gpu;
    this.turn++;
    this.casters.begin();
    let restore: (() => void) | null = null;
    slots.forEach((slot, index) => {
      const { light, camera } = slot;
      if (!light) return;
      // Fixed far lamps change slowly. Every other frame is enough for them.
      const still = light.spot && light.radius > 60 && slot.age < 1e5;
      if (still && (this.turn + index) % 2) return;
      slot.age = 0;
      camera.position.copy(light.position); camera.near = Math.min(0.14, light.radius * 0.05); camera.far = light.radius;
      if (light.spot) { camera.fov = Math.min(THREE.MathUtils.radToDeg(light.angle) * 2 + 3, 150); this.at.copy(light.position).add(light.direction); } else {
        camera.fov = 128; this.at.copy(eye).addScaledVector(forward, Math.min(light.radius * 0.6, 5)); this.at.y -= 0.9;
        // The view is wide, so it can stay where it is until the player looks well away from it. Then the still part need not be drawn again.
        this.way.subVectors(this.at, light.position).normalize();
        if (slot.look.dot(this.way) < 0.94 || slot.aged) slot.look.copy(this.way);
        this.at.copy(light.position).add(slot.look);
      }
      camera.up.set(0, 1, 0); this.way.subVectors(this.at, light.position).normalize();
      if (Math.abs(this.way.y) > 0.98) camera.up.set(1, 0, 0);
      camera.lookAt(this.at); camera.updateMatrixWorld(); camera.coordinateSystem = renderer.coordinateSystem;
      (camera as unknown as { _reversedDepth: boolean })._reversedDepth = renderer.reversedDepthBuffer;
      camera.updateProjectionMatrix();
      slot.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      light.layer = index + 1; light.matrix = slot.matrix;
      const n = camera.near, f = camera.far, y = n / (f - n); this.lens[index].set(y * f, y, 0.5 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), light.fire ? Math.min(0.7, light.fire * 0.1) : light.wide ? Math.min(0.35, light.wide * 0.25) : light.spot && light.radius > 60 ? 0.3 : Math.min(BULB, light.radius * 0.02));
      // Lamps that stand still keep the still part of their map. One that is carried is drawn whole.
      const same = !slot.aged && slot.kept.equals(slot.matrix), held = !slot.aged && slot.last.equals(slot.matrix);
      slot.last.copy(slot.matrix); slot.aged = false;
      const quiet = held && this.casters.quiet(this.scene, slot);
      const reuse = quiet && slot.quiet && same && !slot.stale;
      slot.quiet = quiet;
      if (reuse) return;
      const layer = this.region;
      restore ??= this.caster!.begin(this.scene);
      const show = (target: THREE.RenderTarget, mask: number, clear: boolean, name: string): void => { camera.layers.mask = mask; renderer.autoClear = clear; this.gpu.begin(name); renderer.setRenderTarget(target, index); renderer.render(this.scene, camera); this.gpu.end(); };
      const moving = 1 << Layer.dynamic | 1 << Layer.shadowOnly;
      if (!same || slot.stale) {
        if (!held) { slot.kept.identity(); show(this.target!, moving | 1 << Layer.fixed | 1 << Layer.settled, true, 'Lamp shadows'); return; }
        slot.kept.copy(slot.matrix); slot.stale = false;
        show(this.still!, 1 << Layer.fixed | 1 << Layer.settled, true, 'Lamp shadows, still');
      }
      layer.min.set(0, 0, index); layer.max.set(this.size, this.size, index + 1);
      renderer.copyTextureToTexture(this.still!.depthTexture!, this.depth!, layer, layer.min);
      show(this.target!, moving, false, 'Lamp shadows');
    });
    (restore as (() => void) | null)?.();
  }

  /** Share of a lamp's light that gets past everything in front of a point. `clip` is the point in the lamp's own view. */
  readonly at4 = (layer: Node, clip: Node, facing: Node): Node => {
    if (!this.depth) return float(1);
    const { depth, size } = this, fine = size >= 1024, plain = PLAIN.has('lamps'), SEARCH = plain ? 0 : fine ? 6 : 4, TAPS = plain ? 4 : fine ? 9 : 5, reversed = this.gpu.renderer.reversedDepthBuffer;
    return Fn(() => {
      const lit = float(1).toVar(), w = clip.w.max(1e-3).toConst(), ndc = clip.xyz.div(w).toConst(), at = vec2(ndc.x.mul(0.5).add(0.5), float(0.5).sub(ndc.y.mul(0.5))).toConst();
      If(clip.w.greaterThan(0.02).and(at.x.min(at.y).greaterThan(0.002)).and(at.x.max(at.y).lessThan(0.998)), () => {
        const lens = this.lenses.element(int(layer)).toConst(), turn = pixelNoise().mul(6.2831853).toConst(), slope = facing.max(0.12).toConst(), close = smoothstep(0.6, 1.6, w).oneMinus().toConst(), lean = slope.mul(slope).oneMinus().sqrt().div(slope).min(mix(3, 8, close)).toConst();
        // A screen or a bedside lamp a hand's breadth from the wall blurs over so much of it that the wall would shade itself in rings.
        const most = mix(0.05, w.mul(0.5), close).toConst();
        const metres = (stored: Node): Node => lens.x.div((reversed ? stored : stored.oneMinus()).add(lens.y)), texel = w.div(lens.z).div(size).toConst();
        // With a single lamp, as on Low, the map has no layers and may not be asked for one.
        const read = (pixel: Node): Node => (this.slots.length > 1 ? textureLoad(depth, pixel).depth(int(layer)) : textureLoad(depth, pixel)).r;
        // Both spirals turn by the same angle per pixel. Bake their offsets
        // when the shader is built, as for the sun's soft shadows.
        const c = turn.cos().toConst(), s = turn.sin().toConst();
        const offset = (angle: number, radius: number) => {
          const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
          return vec2(c.mul(x).sub(s.mul(y)), s.mul(x).add(c.mul(y)));
        };
        const base = float(0.004).add(texel.mul(1.5)).add(texel.mul(lean)).toConst();
        // What stands between here and the lamp, and how far away is it? Close to the lamp the look round is narrow, or ceilings get spots. Metres away it is
        // wide, or a railing beside the lamp draws sharp stripes over the whole front of the house.
        const reach = lens.w.div(w).mul(lens.z).mul(mix(2.2, 5, smoothstep(1.5, 4.5, w))).clamp(1.5 / size, 0.06).toConst(), wide = reach.div(lens.z).mul(w).toConst(), limit = w.sub(base).sub(wide.mul(lean).min(most)).toConst(), near = float(plain ? w.mul(0.9) : 0).toVar(), hits = float(plain ? 1 : 0).toVar();
        for (let i = 0; i < SEARCH; i++) {
          const point = offset(i * 2.39996, Math.sqrt((i + 0.5) / SEARCH)), d = metres(read(ivec2(at.add(point.mul(reach)).clamp(0, 0.9999).mul(size)))).toConst(), hit = d.lessThan(limit).select(1, 0);
          near.addAssign(d.mul(hit)); hits.addAssign(hit);
        }
        // Never blurred wider than was searched. Past that edge one pixel finds the head beside the lamp and the next does not, and the ceiling gets a ring of dots.
        If(hits.greaterThan(0), () => {
          const blocker = near.div(hits).max(0.05).toConst(), blur = w.sub(blocker).max(0).div(blocker).mul(lens.w).div(w).mul(lens.z).clamp(1.3 / size, 0.06).min(reach).toConst(), slack = base.add(blur.div(lens.z).mul(w).mul(lean).min(most)).div(w).toConst();
          const here = (reversed ? lens.x.div(w.mul(slack.oneMinus())).sub(lens.y) : lens.x.div(w.mul(slack.oneMinus())).sub(lens.y).oneMinus()).toConst(), sum = float(0).toVar();
          for (let i = 0; i < TAPS; i++) {
            const point = offset(1.3 + i * 2.39996, Math.sqrt((i + 0.5) / TAPS));
            sum.addAssign(texture(depth, at.add(point.mul(blur))).depth(int(layer)).compare(here).r);
          }
          lit.assign(sum.div(TAPS));
        });
      });
      return lit;
    })();
  };
  /** The same with one hard look, for smoke, dust and breath. It works per vertex too. */
  readonly at1 = (layer: Node, clip: Node): Node => {
    if (!this.depth) return float(1);
    const { depth, size } = this, reversed = this.gpu.renderer.reversedDepthBuffer;
    return Fn(() => {
      const lit = float(1).toVar(), w = clip.w.max(1e-3).toConst(), at = clip.xy.div(w).mul(vec2(0.5, -0.5)).add(0.5).toConst();
      If(clip.w.greaterThan(0.02).and(at.x.min(at.y).greaterThan(0.002)).and(at.x.max(at.y).lessThan(0.998)), () => {
        const pixel = ivec2(at.mul(size)), stored = (this.slots.length > 1 ? textureLoad(depth, pixel).depth(int(layer)) : textureLoad(depth, pixel)).r.toConst(), lens = this.lenses.element(int(layer)).toConst();
        lit.assign(smoothstep(0.35, 0.05, w.sub(lens.x.div((reversed ? stored : stored.oneMinus()).add(lens.y)))));
      });
      return lit;
    })();
  };
  dispose(): void { this.target?.dispose(); }
}
