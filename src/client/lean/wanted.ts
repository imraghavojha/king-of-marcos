import type { ClientContext } from '../core/context.ts';
import type { TierName } from '../../shared/types.ts';

/** Missions whose houses, ground and skies are ready-made. On these, Low is the lean renderer. `?full` in the address keeps the old Low, for comparing. */
export const READY: ReadonlySet<string> = new Set<string>();
let chosen: boolean | null = null;
/** Settled once, before anything loads. */
export const chooseLean = (params: URLSearchParams, tier: TierName, mission: string): boolean => (chosen = params.has('lean') || (tier === 'low' && READY.has(mission) && !params.has('full')));
/** Whether the lean renderer draws this session. Kept apart, so that asking costs nothing. */
export const wantsLean = (params: URLSearchParams): boolean => chosen ?? params.has('lean');
export const isLean = (ctx: ClientContext): boolean => (ctx.renderer as unknown as { isStandIn?: boolean }).isStandIn === true;
