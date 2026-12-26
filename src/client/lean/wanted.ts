import type { ClientContext } from '../core/context.ts';
import type { TierName } from '../../shared/types.ts';

let chosen: boolean | null = null;
/** Low is the lean renderer: its houses, ground and skies are ready-made for the whole town. Settled once, before anything loads. `?full` in the address keeps the old Low, for comparing. */
export const chooseLean = (params: URLSearchParams, tier: TierName): boolean => (chosen = params.has('lean') || (tier === 'low' && !params.has('full')));
/** Whether the lean renderer draws this session. Kept apart, so that asking costs nothing. */
export const wantsLean = (params: URLSearchParams): boolean => chosen ?? params.has('lean');
export const isLean = (ctx: ClientContext): boolean => (ctx.renderer as unknown as { isStandIn?: boolean }).isStandIn === true;
