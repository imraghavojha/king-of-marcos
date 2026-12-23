import type { ClientContext } from '../core/context.ts';
export type { LocalLight as Lamp } from '../render/api.ts';
type RenderApi=typeof import('../render/api.ts');
const active=new WeakMap<ClientContext,RenderApi>();
export async function initLighting(ctx:ClientContext) {
  const only=ctx.params.get('only');
  if (only && !only.split(',').includes('render'))return;
  active.set(ctx,await import('../render/api.ts'));
}
export function lighting(ctx:ClientContext) { return active.get(ctx); }
