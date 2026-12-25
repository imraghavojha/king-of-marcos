// Whoever stands right before the lens thins out, or their back is all one sees. The same for soldiers and neighbours.
/** Metres from the lens, seen from above, at which somebody is whole, and at which most of them is gone. */
export const WHOLE = 1.3, GONE = 0.85, MOST = 0.88;
/** 0 to MOST: how much of somebody goes. `far`: metres seen from above; `off`: metres the lens is over their head or under their feet. */
export const near = (far: number, off: number) => { const d = Math.hypot(far, off), t = Math.max(0, Math.min(1, (WHOLE - d) / (WHOLE - GONE))); return MOST * t * t * (3 - 2 * t); };
