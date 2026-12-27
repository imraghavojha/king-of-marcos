import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { render, surfaceNoise, type LocalLight } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import { bowl, east, west, yaw } from '../../../../content/missions/04-new-year/places.ts';
import type { Frame } from '../score.ts';
import { Beam } from './air.ts';

const { uv, vec2, vec3, float, smoothstep, attribute, positionWorld, cameraViewMatrix } = tsl;
/** Prisoners and soldiers run through here after midnight. Everything below is for the eye only, and the lane from x 56.5 to 58.6 stays empty. */
const LAMP = [54.7, 43.2, 3.7] as const, AIM = [59.6, 22, 0.2] as const, TORCH = [55.75, 21.2] as const;
/** Water that has come down through the stand. It lies where the light can find it. */
const WET: [x: number, z: number, long: number, wide: number, turn: number][] = [[58.6, 38.6, 3.6, 1.5, 0.3], [57.4, 34.2, 2.6, 1.7, 1.1], [59.3, 30.6, 3.2, 1.2, -0.2], [57.2, 27.4, 2.2, 1.4, 0.7], [58.9, 23.6, 3, 1.5, 0.1], [57.6, 19.6, 2.4, 1.3, -0.6], [56.1, 41.2, 2.2, 1.6, 0.4], [58.4, 43.6, 2.6, 1.6, 0.9]];

/** The people and things on the way from the cells to the tunnel. Called from the end of `under`. */
export function concourse(f: Frame) {
  const calm = !f.has('evening/breaks') && !f.has('stadium/salvo') && !f.is('Out');
  // A guard post: a cart with what they took from the prisoners, a torch, and men who have been told to wait.
  f.put('way/cart', 'cart', bowl(54.95, 26.8, 0.2), { yaw: yaw + 0.35 });
  for (const [i, [x, z, a]] of ([[54.5, 24.3, 0.2], [55.5, 24.7, 1.2], [54.7, 23.5, 0.9]] as const).entries()) f.put('way/crate' + i, 'crate', bowl(x, z, 0.2), { yaw: yaw + a });
  f.put('way/crate3', 'crate', bowl(54.6, 24.2, 0.68), { yaw: yaw + 0.5 });
  f.put('way/bucket', 'bucket', bowl(55.9, 23.1, 0.2), {});
  for (const [i, [x, z, a]] of ([[55, 28.9, 0.3], [54.4, 30.4, 1.4], [55.5, 31.4, 0.8], [54.9, 25.4, 0.2], [54.9, 22, 2], [59.6, 27.4, 0.6]] as const).entries()) f.put('way/straw' + i, 'straw', bowl(x, z, 0.2), { yaw: a });
  f.put('way/torch', 'torchPole', bowl(TORCH[0], TORCH[1], 1.35), { yaw: 0, size: 1.5 });
  // Nobody is left in there once they are on the road, and it would only call people back in.
  if (f.is('The road', 'complete')) return;
  f.put('way/flame', 'torchFire', bowl(TORCH[0], TORCH[1], 2.28), { size: 1 });
  f.light('way/glow', bowl(TORCH[0] + 0.1, TORCH[1], 2.45), 210 * (0.86 + 0.09 * Math.sin(f.t * 11.3) + 0.05 * Math.sin(f.t * 23.7)), 9, 0xff8f3c);
  if (!calm) return;
  f.actor('way/guard0', 'soldier', bowl(55.1, 20.2, 0.2), 'wait', yaw + Math.PI * 0.92);
  f.actor('way/guard1', 'soldier', bowl(54.75, 22.4, 0.2), 'wait', yaw + 0.25);
  f.actor('way/sleeper', 'sleeper', bowl(54.9, 29, 0.24), 'sit', east);
  f.actor('way/held0', 'held5', bowl(54.6, 35.4, 0.2), 'sit', east + 0.3);
  f.actor('way/held1', 'held2', bowl(54.5, 36.7, 0.2), 'hide', east - 0.2);
  void west;
}

/** What has to exist before the mission starts: the one lamp, the air in front of it, and the wet floor. */
export class Concourse {
  private readonly lamp: LocalLight; private readonly beam: Beam; private readonly water: T.Mesh;
  constructor(ctx: ClientContext) {
    const from = bowl(...([LAMP[0], LAMP[1], LAMP[2]] as const)), to = bowl(AIM[0], AIM[1], AIM[2]);
    this.lamp = render.lights.add({ position: from, direction: [to[0] - from[0], to[1] - from[1], to[2] - from[2]], angle: 0.34, softness: 0.55, color: 0xdbe6f5, candela: 0, radius: 32, shadow: true });
    this.beam = new Beam(ctx, from, to, 0.35, 4.4);
    const position: number[] = [], st: number[] = [], seed: number[] = [], index: number[] = [], world = ctx.level!.world;
    WET.forEach(([x, z, long, wide, turn], i) => {
      const y = world.groundHeight(...([bowl(x, z)[0], bowl(x, z)[2], bowl(x, z, 1.4)[1]] as const)), c = Math.cos(turn), s = Math.sin(turn), n = position.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const dx = (v * wide) / 2, dz = (u * long) / 2, p = bowl(x + dx * c + dz * s, z - dx * s + dz * c); position.push(p[0], y + 0.012, p[2]); st.push((u + 1) / 2, (v + 1) / 2); seed.push(i * 3.7 + 1); }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(st, 2)); g.setAttribute('seed', new T.Float32BufferAttribute(seed, 1)); g.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(index);
    const m = new T.MeshStandardNodeMaterial({ transparent: true, depthWrite: false }); m.userData.lean = { skip: true }; const q: Node = uv(), k: Node = attribute('seed', 'float'), p: Node = positionWorld.xz;
    const shore: Node = surfaceNoise(p.mul(0.33).add(k)), grit: Node = surfaceNoise(p.mul(1.7)), body: Node = q.sub(0.5).length().mul(2).add(shore.r.sub(0.5).mul(1.1)).add(grit.g.sub(0.5).mul(0.24));
    // Every stamp overhead runs through it.
    const beat: Node = frame.time.mul(1.7).fract(), wave: Node = surfaceNoise(p.mul(0.9).add(vec2(frame.time.mul(0.02), 0))).rg.sub(0.5).add(q.sub(0.5).normalize().mul(q.sub(0.5).length().mul(60).sub(beat.mul(26)).sin()).mul(beat.mul(-5).exp()).mul(0.35));
    m.colorNode = vec3(0.011, 0.01, 0.009); m.roughnessNode = float(0.05); m.metalnessNode = float(0); m.opacityNode = smoothstep(0.86, 0.66, body).mul(0.93); m.normalNode = cameraViewMatrix.transformDirection(vec3(wave.x.mul(0.045), 1, wave.y.mul(0.045)).normalize());
    this.water = new T.Mesh(g, m); this.water.name = 'Wet concourse'; this.water.receiveShadow = true; this.water.renderOrder = 2; this.water.frustumCulled = false; ctx.scene.add(this.water);
  }
  update(f: Frame, near: boolean) {
    // It hums and dips a little, like everything on this wiring. With the breaker it goes out.
    const on = near && !f.has('stadium/dark'), dip = Math.sin(f.t * 1.3) > 0.985 ? 0.35 : 1; this.lamp.candela = on ? 2900 * dip : 0; this.beam.set(on ? 52 * dip : 0); this.water.visible = near;
  }
  dispose() { this.lamp.remove(); this.beam.dispose(); this.water.removeFromParent(); this.water.geometry.dispose(); (this.water.material as T.Material).dispose(); }
}
