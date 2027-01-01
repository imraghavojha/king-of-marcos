import { type Mesh, MeshStandardMaterial } from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { Batch } from '../world/terrain/batch.ts';
import { Fallen } from '../world/terrain/fallen.ts';

/** Metres of a block, and how far blocks are shown. */
const SIZE = 96, FAR = 300;
interface Block { x: number; z: number; posts: number[]; mesh: Mesh | null }

/**
 * Street lamps, power poles, hydrants, signs and meters, in the same shapes as in the full renderer. Each has a body in the rules, so each has to be seen here as well.
 * They go into the scene like anything else, and the bridge draws them. Their light is left out: the lamps of this renderer are counted.
 */
export class Posts {
  private readonly blocks = new Map<string, Block>(); private readonly props: Float32Array; private readonly down: Fallen; private at = [Infinity, Infinity]; private waiting = false;
  private readonly material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, name: 'Street posts' });
  constructor(props: Float32Array) {
    this.props = props; this.down = new Fallen(props, this.material, true);
    for (let p = 0; p < props.length; p += 8) { const i = Math.floor(props[p] / SIZE), j = Math.floor(props[p + 2] / SIZE), k = `${i} ${j}`; let b = this.blocks.get(k); if (!b) this.blocks.set(k, b = { x: (i + 0.5) * SIZE, z: (j + 0.5) * SIZE, posts: [], mesh: null }); b.posts.push(p); }
  }
  private drop(b: Block): void { b.mesh?.removeFromParent(); b.mesh?.geometry.dispose(); b.mesh = null; }
  private build(ctx: ClientContext, b: Block): void {
    this.drop(b); const batch = new Batch(); for (const p of b.posts) batch.props(this.props, p, this.down.has(p) ? 'rest' : undefined);
    if (batch.idx.length) { b.mesh = batch.mesh(this.material, true); b.mesh.name = 'Street posts'; ctx.scene.add(b.mesh); }
  }
  update(ctx: ClientContext, dt: number): void {
    const { props } = this, { x, z } = ctx.camera.position;
    for (const p of this.down.update(ctx, dt)) { const b = this.blocks.get(`${Math.floor(props[p] / SIZE)} ${Math.floor(props[p + 2] / SIZE)}`); if (b?.mesh) this.build(ctx, b); }
    const moved = Math.hypot(x - this.at[0], z - this.at[1]); if (moved < 9 && !this.waiting) return;
    // The first time everything is built, behind the title card. Later one block a picture, the nearest first.
    let left = moved > FAR ? Infinity : 1; this.at = [x, z]; this.waiting = false; const near: [number, Block][] = [];
    for (const b of this.blocks.values()) { const d = Math.hypot(b.x - x, b.z - z); if (d > FAR * 1.3) this.drop(b); else if (d < FAR && !b.mesh) near.push([d, b]); }
    for (const [, b] of near.sort((a, b) => a[0] - b[0])) { if (left-- <= 0) { this.waiting = true; break; } this.build(ctx, b); }
  }
}
