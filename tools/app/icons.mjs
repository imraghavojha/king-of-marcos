import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

// PNG-backed icon collections. Only the game's SVG lives in the source tree.
export async function icons(dir) {
  await mkdir(dir, { recursive: true });
  const svg = await readFile(new URL('icon/icon.svg', import.meta.url));
  const png = new Map();
  for (const size of [16, 32, 48, 64, 128, 256, 512, 1024]) png.set(size, await sharp(svg).resize(size, size).png().toBuffer());
  await writeFile(join(dir, 'icon.png'), png.get(512));
  const sizes = [16, 32, 48, 64, 128, 256];
  const header = Buffer.alloc(6 + sizes.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  for (const [i, size] of sizes.entries()) {
    const at = 6 + 16 * i;
    header[at] = header[at + 1] = size % 256;
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(png.get(size).length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += png.get(size).length;
  }
  await writeFile(join(dir, 'icon.ico'), Buffer.concat([header, ...sizes.map(n => png.get(n))]));
  const chunk = (type, data) => {
    const prefix = Buffer.alloc(8);
    prefix.write(type);
    prefix.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([prefix, data]);
  };
  const types = { icp4: 16, icp5: 32, icp6: 64, ic07: 128, ic08: 256, ic09: 512, ic10: 1024,
    ic11: 32, ic12: 64, ic13: 256, ic14: 512 };
  await writeFile(join(dir, 'icon.icns'), chunk('icns', Buffer.concat(Object.entries(types).map(([type, size]) => chunk(type, png.get(size))))));
}
