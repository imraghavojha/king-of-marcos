import * as T from 'three/webgpu';
import { WEAPONS } from '../../shared/constants.ts';
import type { WeaponId } from '../../shared/types.ts';
import { SOCKETS } from './sockets.ts';
import modelUrl from './models.bin?url';

// Grain runs along the stock. The other half of the sheet supplies fine stippling to metal.
function finish() {
  const pixels = new Uint8Array(512 * 512 * 4);
  const pbr = new Uint8Array(pixels.length);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const k = (y * 512 + x) * 4;
    const s = Math.PI * x / 256;
    const noise = (Math.sin(x * 142.31 + y * 27.15) * 4327.12) % 1;
    const ring = y + 3 * Math.sin(s + y / 27) + 1.3 * Math.cos(3 * s + y / 30) + .35 * noise;
    const value = y < 256 ? 176 + 37 * Math.sin(ring) + 24 * Math.sin(2.5 * ring) + 15 * noise : 211 + 28 * noise;
    pixels[k] = pixels[k + 1] = pixels[k + 2] = value;
    pixels[k + 3] = pbr[k + 3] = 255;
    pbr[k + 1] = (y < 256 ? 125 : y < 384 ? 104 : 205) + 22 * noise;
    pbr[k + 2] = y >= 256 && y < 384 ? 152 : 0;
  }
  function texture(data: Uint8Array) {
    const map = new T.DataTexture(data, 512, 512);
    map.wrapS = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    return map;
  }
  const mask = texture(pbr);
  return new T.MeshStandardMaterial({ map: texture(pixels), metalnessMap: mask, roughnessMap: mask, metalness: 1, vertexColors: true });
}

export type Armory = Record<WeaponId, T.Group>;

export async function loadModels(): Promise<Armory> {
  const res = await fetch(modelUrl);
  if (!res.ok || !res.body) throw new Error('Missing combat mesh bundle');
  const bytes = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const view = new DataView(bytes);
  const decoder = new TextDecoder();
  const name = (offset: number, size: number) => decoder.decode(new Uint8Array(bytes, offset, size)).split('\0')[0];
  const material = finish();
  const models = {} as Armory;
  for (const id of WEAPONS) {
    const root = models[id] = new T.Group();
    root.name = id;
    for (const [key, pos] of Object.entries(SOCKETS[id])) {
      if (!pos) continue;
      const socket = new T.Object3D();
      socket.name = key;
      socket.position.fromArray(pos);
      root.add(socket);
    }
  }
  const color = new T.Color();
  for (let p = 0; p < bytes.byteLength;) {
    const weapon = name(p, 24) as WeaponId;
    const part = name(p + 24, 16);
    const count = view.getUint32(p + 40, true), size = view.getUint32(p + 44, true);
    p += 48;
    const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
    const normal = new T.BufferAttribute(new Float32Array(count * 3), 3);
    const rgb = new T.BufferAttribute(new Float32Array(count * 3), 3);
    const uv = new T.BufferAttribute(new Float32Array(count * 2), 2);
    const index = new Uint16Array(size);
    for (let i = 0; i < count; i++, p += 13) {
      const x = view.getInt16(p, true) / 20000, y = view.getInt16(p + 2, true) / 20000, z = view.getInt16(p + 4, true) / 20000;
      pos.setXYZ(i, x, y, z);
      normal.setXYZ(i, view.getInt8(p + 6) / 127, view.getInt8(p + 7) / 127, view.getInt8(p + 8) / 127);
      color.setRGB(view.getUint8(p + 9) / 255, view.getUint8(p + 10) / 255, view.getUint8(p + 11) / 255, T.SRGBColorSpace);
      rgb.setXYZ(i, color.r, color.g, color.b);
      const m = view.getUint8(p + 12);
      const v = m === 4 ? .25 + (y + .48 * x) * 1.15 : (m < 4 || m === 6 || m === 7 ? .625 : .875) + .14 * (y + x);
      uv.setXY(i, 2.15 * z + x, v);
    }
    for (let i = 0; i < size; i++, p += 2) index[i] = view.getUint16(p, true);
    const geo = new T.BufferGeometry();
    geo.setIndex(new T.BufferAttribute(index, 1));
    geo.setAttribute('position', pos);
    geo.setAttribute('normal', normal);
    geo.setAttribute('color', rgb);
    geo.setAttribute('uv', uv);
    const mesh = new T.Mesh(geo, material);
    mesh.name = part;
    mesh.castShadow = mesh.receiveShadow = true;
    models[weapon].add(mesh);
  }
  for (const id of WEAPONS) {
    const model = models[id];
    if (!model.getObjectByName('body')) throw new Error('Rebuild weapon mesh for ' + id);
    for (const [part, socket] of [['pump', 'left'], ['break', 'left'], ['break', 'muzzle'], ['magazinePart', 'magazine'], ['slide', 'sight']]) {
      const node = model.getObjectByName(socket);
      if (node) model.getObjectByName(part)?.add(node);
    }
  }
  return models;
}
