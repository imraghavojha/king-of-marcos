import * as THREE from 'three/webgpu';
import { pixelNoise, type Gpu } from './gpu.ts';
import type { LocalLight } from './lights.ts';
import type { Quality } from './quality.ts';
import { Layer, casterPass } from './shadows.ts';
import { tsl, type Node } from './tsl.ts';

const { Fn, If, texture, vec2, float, int } = tsl;

interface Slot { light: LocalLight | null; readonly camera: THREE.PerspectiveCamera; readonly matrix: THREE.Matrix4; score: number; age: number; /** Where it looks, the view its kept map was drawn with, the view of the last frame. */ readonly look: THREE.Vector3; readonly kept: THREE.Matrix4; readonly last: THREE.Matrix4; stale: boolean; aged: boolean }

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
      // Judge by the ground a few steps ahead, and for spots by whether they point there at all.
      const reach = Math.min(light.radius * 0.5, 7), to = this.at.copy(eye).addScaledVector(forward, reach), square = Math.max(this.way.subVectors(to, light.position).lengthSq(), 0.6), distance = Math.sqrt(square);
      if (distance > light.radius * 1.15) continue;
      let lux = light.power / Math.max(square, light.spot ? 9 : 2);
      if (light.spot) { const facing = this.way.dot(light.direction) / distance; lux *= THREE.MathUtils.smoothstep(facing, Math.cos(Math.min(light.angle * 1.7, 3)), Math.cos(light.angle * 0.5)) * 1.6 + 0.12; }
      let score = lux * (light.shadow === true ? 3 : 1);
      if (score < seen * 0.12) continue;
      if (slots.some((s) => s.light === light)) score *= 1.5;
      ranked.push({ light, score });
    }
    ranked.sort((a, b) => b.score - a.score);
    ranked.length = Math.min(ranked.length, slots.length);
    // Lights keep their place while they stay on the list, so nothing flickers when the order changes.
    for (const slot of slots) { slot.age++; if (slot.light && !ranked.some((r) => r.light === slot.light)) { slot.light.layer = 0; slot.light = null; } }
    for (const { light } of ranked) {
      if (slots.some((s) => s.light === light)) continue;
      const free = slots.find((s) => !s.light)!;
      free.light = light; free.age = 1e6; free.aged = free.stale = true;
    }
    const { renderer } = this.gpu;
    this.turn++;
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
      // Lamps that stand still keep the still part of their map. One that is carried is drawn whole.
      const same = !slot.aged && slot.kept.equals(slot.matrix), held = !slot.aged && slot.last.equals(slot.matrix);
      slot.last.copy(slot.matrix); slot.aged = false;
      const layer = this.region;
      restore ??= this.caster!.begin(this.scene);
      const show = (target: THREE.RenderTarget, mask: number, clear: boolean, name: string): void => { camera.layers.mask = mask; renderer.autoClear = clear; this.gpu.begin(name); renderer.setRenderTarget(target, index); renderer.render(this.scene, camera); this.gpu.end(); };
      const moving = 1 << Layer.dynamic | 1 << Layer.shadowOnly;
      if (!same || slot.stale) {
        if (!held) { slot.kept.identity(); show(this.target!, moving | 1 << Layer.fixed, true, 'Lamp shadows'); return; }
        slot.kept.copy(slot.matrix); slot.stale = false;
        show(this.still!, 1 << Layer.fixed, true, 'Lamp shadows, still');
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
    const { depth, size } = this, reversed = this.gpu.renderer.reversedDepthBuffer;
    return Fn(() => {
      const lit = float(1).toVar(), w = clip.w.max(1e-3).toConst(), ndc = clip.xyz.div(w).toConst(), at = vec2(ndc.x.mul(0.5).add(0.5), float(0.5).sub(ndc.y.mul(0.5))).toConst();
      If(clip.w.greaterThan(0.02).and(at.x.min(at.y).greaterThan(0.002)).and(at.x.max(at.y).lessThan(0.998)), () => {
        // Depth is not linear here, so the slack is taken in metres before converting.
        const slack = float(0.012).add(w.mul(float(2.6 / size))).mul(float(1).add(facing.oneMinus().mul(2))).div(w).toConst();
        const here = (reversed ? ndc.z.mul(slack.add(1)) : ndc.z.mul(slack.oneMinus())).toConst();
        const turn = pixelNoise().mul(6.2831853).toConst(), sum = float(0).toVar();
        for (let i = 0; i < 4; i++) {
          const a = turn.add(i * 1.5708), r = Math.sqrt((i + 0.6) / 4) * 1.9 / size;
          sum.addAssign(texture(depth, at.add(vec2(a.cos(), a.sin()).mul(r))).depth(int(layer)).compare(here).r);
        }
        lit.assign(sum.div(4));
      });
      return lit;
    })();
  };
  dispose(): void { this.target?.dispose(); }
}
