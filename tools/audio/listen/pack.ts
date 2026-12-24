import { devAssets } from '../../../src/client/core/assets.ts';
import type { AssetStore } from '../../../src/client/core/context.ts';

/** The game's assets, with the sounds from another folder. `base` is an address that ends in a slash. */
export function assetsWith(base: string): AssetStore {
  const dev = devAssets(), at = async (p: string) => { const r = await fetch(p.startsWith('audio/') ? base + p.slice(6) : `/assets/built/${p}`); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r; };
  return base ? { ...dev, ensure: async () => {}, buffer: async (p) => (await at(p)).arrayBuffer(), json: async (p) => (await at(p)).json() } : dev;
}
