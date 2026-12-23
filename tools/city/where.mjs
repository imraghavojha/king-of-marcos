// Latitude and longitude to game position, with ground height.
// node --experimental-strip-types tools/city/where.mjs 29.8914,-97.9238 [more...]
import { readFile } from 'node:fs/promises';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';

const file = await readFile(new URL(`../../assets/built/${GROUND_PATH}`, import.meta.url));
const ground = loadHeight(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const lat0 = 29.8893, lon0 = -97.9389, rad = Math.PI / 180, a = 6378137, e2 = 0.00669438002290;
const w = Math.sqrt(1 - e2 * Math.sin(lat0 * rad) ** 2), east = (a / w) * Math.cos(lat0 * rad) * rad, north = ((a * (1 - e2)) / w ** 3) * rad;
for (const arg of process.argv.slice(2)) {
  const [lat, lon] = arg.split(',').map(Number), x = (lon - lon0) * east, z = -(lat - lat0) * north;
  console.log(arg, '->', [x, ground.heightAt(x, z, 'ground'), z].map((v) => +v.toFixed(2)), ground.surfaceAt(x, z, 'ground'));
}
