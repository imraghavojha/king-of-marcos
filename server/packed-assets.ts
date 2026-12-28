import { open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { Manifest } from '../src/client/core/install-manifest.ts';
import { columns } from '../src/shared/columns.ts';
import { heightPacking } from '../src/shared/height-pack.ts';

/** A host in the installed app has exactly the client's packs, never a source assets directory. */
export function packedAssets(folder: string) {
  let manifest: Promise<Manifest> | undefined;
  return async (path: string): Promise<ArrayBuffer | null> => {
    const { files, shards } = await (manifest ??= readFile(join(folder, 'manifest.json'), 'utf8').then(JSON.parse));
    const entry = files[path];
    if (!entry) return null;
    const file = await open(join(folder, shards[entry.s].id + '.pack'));
    const bytes = Buffer.alloc(entry.n);
    try {
      for (let at = 0; at < bytes.length;) {
        const { bytesRead } = await file.read(bytes, at, bytes.length - at, entry.o + at);
        if (!bytesRead) throw Error('Incomplete game pack for ' + path);
        at += bytesRead;
      }
    } finally { await file.close(); }
    const raw = entry.z === undefined ? bytes : gunzipSync(bytes);
    const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer;
    if (entry.stride) return columns(buffer, entry.stride, true);
    return entry.heightDelta ? heightPacking(buffer, true) : buffer;
  };
}
