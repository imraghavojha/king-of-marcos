// node pack.mjs <folder>   the numbers of build.py -> assets/built/things/things.glb: every thing in three steps, one material, two pictures.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, reorder, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const work = process.argv[2], root = new URL('../../..', import.meta.url).pathname, SIZE = 2048;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const raw = await readFile(`${work}/shapes.f32`), all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), list = JSON.parse(await readFile(`${work}/shapes.json`, 'utf8'));
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('things');
doc.createExtension(EXTTextureWebP).setRequired(true);
const picture = async (name, quality) => doc.createTexture(name).setMimeType('image/webp').setImage(new Uint8Array(await sharp(await readFile(`${work}/${name}.rgb`), { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ quality, effort: 6, smartSubsample: true }).toBuffer()));
// The second picture is no usual one: slope of the relief in red and green, roughness in blue. src/client/stage/real.ts knows.
const material = doc.createMaterial('things').setBaseColorTexture(await picture('colour', 88)).setNormalTexture(await picture('data', 88)).setRoughnessFactor(0.75).setMetallicFactor(0);
const count = {};
for (const { name, level, corners: n, at } of list) {
  const take = (from, size) => all.slice(at + from * n, at + (from + size) * n), shade = take(8, 1), metal = take(9, 1);
  const tone = new Float32Array(n * 3), finish = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // Dark corners are a little warmer: it is dirt that lies in them.
    tone.set([shade[i], shade[i] ** 1.05, shade[i] ** 1.12], i * 3);
    finish.set([0.75, metal[i], 0], i * 3);
  }
  const prim = doc.createPrimitive().setMaterial(material), put = (key, type, array) => prim.setAttribute(key, doc.createAccessor().setType(type).setArray(array).setBuffer(buffer));
  // Steps of an eighth of a millimetre and of an eighth of a pixel: nobody sees them, and the file is a third smaller.
  const even = (a, k) => a.map((v) => Math.round(v * k) / k);
  put('POSITION', 'VEC3', even(take(0, 3), 8192)); put('NORMAL', 'VEC3', take(3, 3)); put('TEXCOORD_0', 'VEC2', even(take(6, 2), 16384)); put('COLOR_0', 'VEC3', tone); put('_FINISH', 'VEC3', finish);
  (count[name] ??= []).push(n / 3);
  scene.addChild(doc.createNode(`${name}_${level}`).setMesh(doc.createMesh(`${name}_${level}`).addPrimitive(prim)));
}
const over = Object.entries(count).filter(([, c]) => c[0] > 3000 || c[1] >= c[0] || c[2] >= c[1]);
if (over.length) throw new Error(`Too many triangles, or a step that is not coarser: ${JSON.stringify(over)}`);
await doc.transform(weld(), quantize({ pattern: /^(NORMAL|COLOR_0|_FINISH)$/, quantizeNormal: 10, quantizeColor: 8, quantizeGeneric: 8 }), reorder({ encoder: MeshoptEncoder }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await mkdir(`${root}/assets/built/things`, { recursive: true });
const file = `${root}/assets/built/things/things.glb`, bytes = await io.writeBinary(doc);
await writeFile(file, bytes);
const { size } = await stat(file), pictures = doc.getRoot().listTextures().map((t) => `${t.getName()} ${(t.getImage().length / 1e3).toFixed(0)} kB`);
if (size > 2e6) throw new Error(`${size} bytes: more than the 2 MB that were promised`);
console.log(`PACKED assets/built/things/things.glb ${size} bytes (${pictures.join(', ')}) sha256 ${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}`);
console.log(Object.entries(count).map(([n, c]) => `${n} ${c.join('/')}`).join(', '));
