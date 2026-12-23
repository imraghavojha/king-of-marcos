// Makes one zip with the built game, the packs of one tier and a small launcher. Used by build.mjs --zip.
import { createReadStream, createWriteStream } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';
import { once } from 'node:events';
import type { TierName } from '../../src/shared/types.ts';
import { shardsFor, type Manifest } from '../../src/client/core/install-manifest.ts';

const FOLDER = 'King of Marcos', LAUNCHER = fileURLToPath(new URL('./launcher/', import.meta.url));
type Item = { name: string; mode: number } & ({ path: string } | { data: Buffer });

async function list(dir: string, root = dir): Promise<string[]> {
  const items = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(items.map((i) => (i.isDirectory() ? list(join(dir, i.name), root) : [relative(root, join(dir, i.name)).split(sep).join('/')])))).flat().sort();
}

export async function makeZip({ dist, tier, log = console.log }: { dist: string; tier: TierName; log?: (line: string) => void }): Promise<string> {
  const manifest = JSON.parse(await readFile(join(dist, 'packs/manifest.json'), 'utf8')) as Manifest;
  const items: Item[] = (await list(LAUNCHER)).map((name) => ({ name: `${FOLDER}/${name}`, path: join(LAUNCHER, name), mode: /\.(command|sh|pl)$/.test(name) ? 0o755 : 0o644 }));
  for (const path of await list(dist)) {
    if (path.startsWith('packs/') || /\.(map|zip)$/.test(path) || path === 'sw.js') continue;
    items.push({ name: `${FOLDER}/game/${path}`, path: join(dist, path), mode: 0o644 });
  }
  items.push({ name: `${FOLDER}/game/packs/manifest.json`, data: Buffer.from(JSON.stringify({ ...manifest, local: tier })), mode: 0o644 });
  for (const i of shardsFor(manifest, tier)) items.push({ name: `${FOLDER}/game/packs/${manifest.shards[i].id}.pack`, path: join(dist, 'packs', `${manifest.shards[i].id}.pack`), mode: 0o644 });
  const out = join(dist, `king-of-marcos-${tier}.zip`);
  await writeZip(out, items);
  log(`${out}: ${((await stat(out)).size / 1e6).toFixed(1)} MB`);
  return out;
}

/** Stores files as they are. The packs are compressed already. */
async function writeZip(out: string, items: Item[]) {
  const file = createWriteStream(out), directory: Buffer[] = [];
  const write = async (data: Buffer) => { if (!file.write(data)) await once(file, 'drain'); at += data.length; };
  let at = 0;
  for (const item of items) {
    let crc = 0, size = 0;
    if ('data' in item) { crc = crc32(item.data); size = item.data.length; }
    else for await (const chunk of createReadStream(item.path)) { crc = crc32(chunk, crc); size += chunk.length; }
    const name = Buffer.from(item.name), start = at;
    if (start + size > 0xfffffffe || items.length > 65000) throw new Error('Too big for a plain zip. Make one for a lower tier.');
    // Fixed date, so the same game always makes the same zip: 1 Jan 2026.
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x800, 2); common.writeUInt16LE(0, 4); common.writeUInt16LE(0, 6); common.writeUInt16LE((46 << 9) | (1 << 5) | 1, 8);
    common.writeUInt32LE(crc, 10); common.writeUInt32LE(size, 14); common.writeUInt32LE(size, 18); common.writeUInt16LE(name.length, 22);
    await write(Buffer.concat([Buffer.from('PK\x03\x04'), common, name]));
    if ('data' in item) await write(item.data); else for await (const chunk of createReadStream(item.path)) await write(chunk);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE((item.mode | 0o100000) * 65536, 6); tail.writeUInt32LE(start, 10);
    // Version made by 3.0 on Unix, so the launchers keep their run permission.
    directory.push(Buffer.concat([Buffer.from('PK\x01\x02'), Buffer.from([30, 3]), common, tail, name]));
  }
  const table = Buffer.concat(directory), start = at, end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'latin1'); end.writeUInt16LE(items.length, 8); end.writeUInt16LE(items.length, 10); end.writeUInt32LE(table.length, 12); end.writeUInt32LE(start, 16);
  await write(table);
  await write(end);
  file.end();
  await once(file, 'close');
}
