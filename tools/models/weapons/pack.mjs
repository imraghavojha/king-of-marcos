// node pack.mjs <weapon...>   raw shape + finished maps -> assets/built/weapons/{high,medium,low}/<weapon>.glb
// Each part node holds one child per distance level: <part>_0 (hero) .. <part>_2; `carried` is the whole gun in one small mesh.
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { Logger, NodeIO, PropertyType } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization, KHRTextureBasisu } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const here = new URL('.', import.meta.url).pathname, root = new URL('../../..', import.meta.url).pathname;
const work = '/tmp/kom-weapons';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions([EXTMeshoptCompression, KHRMeshQuantization, KHRTextureBasisu]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const TIERS = { high: { size: 2048, first: 0 }, medium: { size: 1024, first: 0 }, low: { size: 1024, first: 1 } };
const up = ([x, y, z]) => [x, z, -y]; // Blender to game axes

function simplify(p, ratio, error, border) {
  const pos = p.getAttribute('POSITION').getArray(), nor = p.getAttribute('NORMAL').getArray(), uv = p.getAttribute('TEXCOORD_0').getArray();
  const index = new Uint32Array(p.getIndices().getArray()), n = pos.length / 3;
  const attr = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) attr.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2] * 3, uv[i * 2 + 1] * 3], i * 5);
  const target = Math.max(36, Math.floor(index.length * ratio / 3) * 3);
  const flags = border ? ['ErrorAbsolute'] : ['ErrorAbsolute', 'Prune', 'Permissive'];
  const [out] = MeshoptSimplifier.simplifyWithAttributes(index, new Float32Array(pos), 3, attr, 5, [.0012, .0012, .0012, .01, .01], null, target, error, flags);
  return out;
}

function part(doc, name, src, index, material) {
  // Only the vertices this level uses.
  const map = new Map(), order = [];
  const idx = index.map((i) => { if (!map.has(i)) { map.set(i, order.length); order.push(i); } return map.get(i); });
  const buffer = doc.getRoot().listBuffers()[0];
  const prim = doc.createPrimitive().setMaterial(material).setIndices(doc.createAccessor().setType('SCALAR').setArray(order.length > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)).setBuffer(buffer));
  for (const key of ['POSITION', 'NORMAL', 'TEXCOORD_0']) {
    const a = src.getAttribute(key), w = a.getElementSize(), from = a.getArray(), to = new Float32Array(order.length * w);
    order.forEach((i, j) => { for (let k = 0; k < w; k++) to[j * w + k] = from[i * w + k]; });
    prim.setAttribute(key, doc.createAccessor().setType(a.getType()).setArray(to).setBuffer(buffer));
  }
  return doc.createMesh(name).addPrimitive(prim);
}

function joined(doc, prims) {
  const total = prims.reduce((n, p) => n + p.getAttribute('POSITION').getCount(), 0), buffer = doc.getRoot().listBuffers()[0];
  const out = doc.createPrimitive(), idx = [];
  let base = 0;
  const arrays = { POSITION: new Float32Array(total * 3), NORMAL: new Float32Array(total * 3), TEXCOORD_0: new Float32Array(total * 2) };
  for (const p of prims) {
    for (const [k, a] of Object.entries(arrays)) a.set(p.getAttribute(k).getArray(), base * (k === 'TEXCOORD_0' ? 2 : 3));
    for (const i of p.getIndices().getArray()) idx.push(i + base);
    base += p.getAttribute('POSITION').getCount();
  }
  for (const [k, a] of Object.entries(arrays)) out.setAttribute(k, doc.createAccessor().setType(k === 'TEXCOORD_0' ? 'VEC2' : 'VEC3').setArray(a).setBuffer(buffer));
  return out.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buffer));
}

const fast = process.argv.includes("--fast");
for (const name of process.argv.slice(2).filter((a) => a[0] !== "-")) {
  const dir = `${work}/${name}`, meta = JSON.parse(await readFile(`${dir}/meta.json`, 'utf8'));
  const ktx = spawnSync('/Applications/Blender.app/Contents/Resources/5.3/python/bin/python3.13', [`${here}ktx.py`, dir, fast ? "20" : "60", '2048', '1024'], { encoding: 'utf8' });
  if (ktx.status) throw new Error(ktx.stderr + ktx.stdout);
  const report = [];
  for (const [tier, { size, first }] of Object.entries(TIERS)) {
    const doc = await io.read(`${dir}/shape.glb`), scene = doc.getRoot().listScenes()[0];
    await doc.transform(weld());
    doc.createExtension(KHRTextureBasisu).setRequired(true);
    const tex = async (k) => doc.createTexture(k).setMimeType('image/ktx2').setImage(new Uint8Array(await readFile(`${dir}/${k}_${size}.ktx2`)));
    const orm = await tex('orm');
    const material = doc.createMaterial(name).setBaseColorTexture(await tex('color')).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm).setNormalTexture(await tex('normal')).setMetallicFactor(1).setRoughnessFactor(1);
    const glass = doc.createMaterial('glass').setBaseColorFactor([.02, .03, .05, .35]).setAlphaMode('BLEND').setRoughnessFactor(.03).setMetallicFactor(0);
    const levels = [0, 0, 0], all = [], k = meta.unit ?? 1;
    for (const node of scene.listChildren()) {
      const mesh = node.getMesh(), prim = mesh.listPrimitives()[0], id = node.getName(), clear = id === 'glass';
      const full = [...prim.getIndices().getArray()];
      const lods = clear ? [full, full, full] : [full, simplify(prim, .42, .0006 * k), simplify(prim, .13, .0022 * k)];
      if (!clear) all.push(prim);
      node.setMesh(null);
      const move = meta.moves?.[id];
      const extras = { part: id };
      if (move) { if (move.axis) extras.axis = up(move.axis); if (move.pivot) extras.hinge = up(move.pivot); for (const f of ['travel', 'angle', 'turns']) if (f in move) extras[f] = move[f]; }
      node.setExtras(extras);
      lods.forEach((index, i) => {
        if (i < first) return;
        levels[i] += index.length / 3;
        node.addChild(doc.createNode(`${id}_${i}`).setMesh(part(doc, `${id}_${i}`, prim, [...index], clear ? glass : material)));
      });
    }
    // Lying on the ground or in somebody else's hands: one draw.
    const whole = joined(doc, all), far = simplify(whole, Math.min(1, 1600 / (whole.getIndices().getCount() / 3)), .006 * k);
    scene.addChild(doc.createNode('carried').setExtras({ level: 3 }).setMesh(part(doc, 'carried', whole, [...far], material)));
    for (const [key, at] of Object.entries(meta.sockets)) if (at) scene.addChild(doc.createNode(key).setTranslation(up(at)).setExtras({ socket: true }));
    await doc.transform(prune({ keepLeaves: true, keepExtras: true }), dedup({ propertyTypes: [PropertyType.ACCESSOR] }), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(NORMAL|TEXCOORD_0)$/, quantizeNormal: 10, quantizeTexcoord: 14 }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
    await mkdir(`${root}/assets/built/weapons/${tier}`, { recursive: true });
    const file = `${root}/assets/built/weapons/${tier}/${name}.glb`;
    await writeFile(file, await io.writeBinary(doc));
    report.push(`${tier} ${((await stat(file)).size / 1e6).toFixed(2)} MB`);
    if (tier === 'high') report.unshift(`triangles ${levels.join('/')} carried ${far.length / 3}`);
  }
  console.log('PACKED', name, report.join(', '));
}
