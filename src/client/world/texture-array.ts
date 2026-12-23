import * as T from 'three/webgpu';
import type { AssetStore } from '../core/context.ts';
import { nextUpload, releaseBytes } from '../core/bytes.ts';
import { expand512 } from './terrain/fallback.ts';

/** These immutable arrays are never sampled by the CPU after upload. Keep
 * the mip descriptors for the renderer and release just the backing bytes. */
export function releasePixels(texture: T.Texture) {
  texture.onUpdate = () => {
    for (const level of texture.mipmaps as {data?: Uint8Array | null}[]) { releaseBytes(level.data?.buffer); level.data = null; }
    const image = texture.image as { data?: ArrayBufferView | null };
    if (image?.data) { releaseBytes(image.data.buffer); image.data = null; }
    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) {
      texture.image = { width: image.width, height: image.height };
      image.close();
    }
    if (typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement) {
      texture.image = { width: image.width, height: image.height };
      image.width = image.height = 0;
    }
  };
}

function mips(buffer: ArrayBuffer, size: number, depth: number) {
  const levels = [];
  let offset = 0;
  for (let n = size; n >= 1; n >>= 1) {
    const length = Math.max(n, 4) ** 2 * depth;
    levels.push({ width: n, height: n, depth, data: new Uint8Array(buffer, offset, length) });
    offset += length;
  }
  if (offset !== buffer.byteLength) throw Error('Unexpected texture array size');
  return levels;
}

/** A cold Low install can start with the existing 256px mip chain. The
 * full array replaces it as soon as its shard is available during play. */
export async function loadArray(assets: AssetStore, full: string, small: string, size: 512 | 1024, layers: number, bc: boolean) {
  const preview = bc && assets.afterStart && assets.has?.(small);
  const bytes = await assets.buffer(preview ? small : full);
  if (!bc) {
    const map = new T.DataArrayTexture(expand512(bytes,layers,size),512,512,layers);
    map.generateMipmaps = true;
    releasePixels(map);
    return map;
  }
  const side = preview ? 256 : size;
  const map = new T.CompressedArrayTexture(mips(bytes, side, layers), side, side, layers, T.RGBA_BPTC_Format);
  releasePixels(map);
  if (preview) void assets.afterStart!.then(async () => {
    const levels = mips(await assets.buffer(full), size, layers);
    await nextUpload();
    // A texture cannot change dimensions in place. Dispose its GPU allocation
    // while keeping the object and therefore the existing TSL bindings.
    map.dispose();
    map.image.width = map.image.height = size;
    map.mipmaps = levels;
    map.needsUpdate = true;
  }).catch(e => console.warn('Keeping the smaller texture', full, e));
  return map;
}
