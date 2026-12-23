import type { ClientContext } from '../core/context.ts';
import type { LocalLight } from '../render/api.ts';

export type Lamp=LocalLight;
type RenderApi=typeof import('../render/api.ts');
// Keep the range and WebGL2 fallback usable in isolation with ?only=combat.
const active=new WeakMap<ClientContext,RenderApi>();
export async function initLighting(ctx:ClientContext) {
  const only=ctx.params.get('only');
  if (only && !only.split(',').includes('render'))return;
  active.set(ctx,await import('../render/api.ts'));
}
export function lighting(ctx:ClientContext) { return active.get(ctx); }
