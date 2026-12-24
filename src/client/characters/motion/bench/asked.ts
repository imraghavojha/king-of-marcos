// Stands in for the address line of a browser, so that a bench can try a switch: MOTION=feet,weight node … bench/today.ts. Imported before anything else.
const parts = process.env.MOTION ?? ''; if (parts) (globalThis as { location?: unknown }).location ??= { search: `?motion=${parts}` };
export const asked = parts || 'all off';
// The animator rolls dice for breath and glances. Two runs are only comparable when they roll the same ones.
let dice = 20251; export const deal = () => { dice = 20251; }; Math.random = () => { dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0; return dice / 4294967296; };
