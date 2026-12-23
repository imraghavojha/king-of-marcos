// Rooms lit by lamps close to pale walls give probes that point hard at those walls, and the walls themselves then read as
// facing away from the light: near black, speckled by every bump in the plaster. Less direction and the same amount of light.
// node soften.mjs <file ...> treats volumes baked before this step existed. Do it once.
import { readFileSync, writeFileSync } from 'node:fs';
import { DataUtils } from 'three';
export const KEEP = 0.4;
export function soften(bytes) {
  const v = new Uint16Array(bytes, 44);
  for (let i = 0; i < v.length; i++) if (i % 4 !== 3) v[i] = DataUtils.toHalfFloat(DataUtils.fromHalfFloat(v[i]) * KEEP);
  return bytes;
}
if (process.argv[1]?.endsWith('soften.mjs')) for (const f of process.argv.slice(2)) { const b = readFileSync(f), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); writeFileSync(f, new Uint8Array(soften(a))); console.log('softened', f); }
