import type { ClientContext } from '../core/context.ts';

/** Whether the lean renderer draws this session. Kept apart, so that asking costs nothing. */
export const wantsLean = (params: URLSearchParams): boolean => params.has('lean');
export const isLean = (ctx: ClientContext): boolean => (ctx.renderer as unknown as { isStandIn?: boolean }).isStandIn === true;
