// Rendered footage includes moving lights, gusts and animation. Keep paired thumbnails
// for inspection and report the mean absolute RGB delta on the originals.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { arguments_ } from '../bench/page.mjs';

const args = arguments_(), out = args.out ?? 'refs/perf/current', previous = args.previous ?? 'refs/perf/previous';
sharp.concurrency(2);
const results = [], pairs = [];
for (const name of readdirSync(out).filter(f => args.visits ? /^\d.*\.png$/.test(f) : /^\d.*-(start|crowd|effects)\.png$/.test(f)).sort()) {
  const src = [join(previous, name), join(out, name)];
  if (!existsSync(src[0])) continue;
  const [a,b] = await Promise.all(src.map(file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) throw Error('Different viewport for ' + name);
  let error = 0;
  for (let i=0; i<a.data.length; i++) error += Math.abs(a.data[i]-b.data[i]);
  results.push({ name, meanAbsoluteRGB: error / a.data.length });
  const row = pairs.length >> 1;
  for (const [i,file] of src.entries()) pairs.push({ input: await sharp(file).resize(384,240).png().toBuffer(), left: i*384, top: row*240 });
  if (pairs.length === 18) await save();
}
async function save() {
  if (!pairs.length) return;
  await sharp({create:{width:768,height:(pairs.length/2)*240,channels:3,background:'black'}}).composite(pairs).jpeg({quality:90}).toFile(join(out,'pairs-'+Math.ceil(results.length/9)+'.jpg'));
  pairs.length = 0;
}
await save();
writeFileSync(join(out,'pictures.json'), JSON.stringify(results,null,2));
console.log(results.length, 'pairs compared');
