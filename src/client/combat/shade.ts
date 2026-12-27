import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';

/** Grit is lit as if it hung under the sky. Under a roof that makes white dice of it, so there it is as dark as the room. */
export function indoors(ctx: ClientContext, at: Vec3) { return ctx.world.raycast([at[0], at[1] + 0.1, at[2]], [0, 1, 0], 12) ? 0.34 : 1; }
/** A colour, darker. */
export const dimmed = (c: number, k: number) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
