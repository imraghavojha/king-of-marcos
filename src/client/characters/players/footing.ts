// Drawn once, where the supporting shoe meets the surface. Never signal a bullet impact to the game.
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';

let combat: typeof import('../../combat/index.ts').combatFor | undefined;
let tiles: typeof import('../../combat/particles.ts').TILE | undefined;
export function prepareFooting(ctx: ClientContext) {
  if (ctx.params.has('only') && !ctx.params.get('only')!.split(',').includes('combat')) return;
  void import('../../combat/index.ts').then(m => { combat = m.combatFor; });
  void import('../../combat/particles.ts').then(m => { tiles = m.TILE; });
}

/** A shoe entering the lake. Keep the ring on the surface as the roof goes down. */
export function wade(ctx: ClientContext, at: Vec3, speed: number) {
  const fx = combat?.(ctx)?.fx?.particles;
  if (!fx || !tiles) return;
  const ring = fx.emit(tiles.ripple, at, 0xc9e3dc, 0.21, 0.62, 0.74);
  ring.flat = true;
  ring.growth = 0.86;
  disturb(ctx, at, Math.min(6, speed), true);
}

export function disturb(ctx: ClientContext, at: Vec3, speed: number, water = false) {
  const fx = combat?.(ctx)?.fx?.particles;
  if (!fx || !tiles) return;
  const hit = water ? null : ctx.world.raycast([at[0],at[1]+0.15,at[2]], [0,-1,0], 0.42);
  if (!water && !hit) return;
  const p = hit?.point ?? at, wet = water || hit?.surface === 'water' || hit?.surface === 'mud' || ctx.environment.wetness > 0.6;
  const loose = hit?.surface === 'grass' || hit?.surface === 'foliage' || hit?.surface === 'dirt';
  const strength = Math.min(1, speed / 13), count = ctx.tier === 'low' ? 3 : wet || loose ? 9 : 4;
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i, leaf = loose && i % 2 === 0;
    const grain = fx.emit(leaf ? tiles.flake : wet ? tiles.spray : tiles.smoke, p,
      leaf ? 0x786634 : wet ? 0xc6d0d5 : 0xac9c84, leaf ? 0.065 : 0.14, leaf ? 0.52 : 0.34, leaf ? 1 : wet ? 0.38 : 0.18);
    grain.pos.y += 0.045;
    const v = 0.55 + strength * (1 + 0.12 * (i % 3));
    grain.vel.set(Math.cos(a)*v, (leaf || wet ? 1.2 : 0.33)*v, Math.sin(a)*v);
    grain.gravity = leaf || wet ? 9 : 0; grain.drag = leaf ? 1.2 : 3;
    grain.growth = leaf ? 0 : 0.66; grain.spin = leaf ? 8 * Math.sin(a) : 0;
  }
}
