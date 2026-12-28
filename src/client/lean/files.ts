import { fetchFile } from '../core/fetch-file.ts';
import type { AssetStore } from '../core/context.ts';

/** Files made for this renderer. In an installed game they come from its packs, otherwise from the folder they were built in. */
export function leanFiles(assets: AssetStore): AssetStore {
  const packed = (path: string): boolean => assets.has?.(path) ?? false;
  return { ...assets, ensure: (pack, done) => assets.ensure(pack, done), buffer: async (path) => (path.startsWith('lean/') && !packed(path) ? fetchFile(`/assets/built/${path}`, r => r.arrayBuffer()) : assets.buffer(path)), json: async <T>(path: string) => (path.startsWith('lean/') && !packed(path) ? fetchFile(`/assets/built/${path}`, r => r.json() as Promise<T>) : assets.json<T>(path)) };
}
export async function unzip(data: ArrayBuffer): Promise<ArrayBuffer> { const h = new Uint8Array(data, 0, 2); return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : data; }
