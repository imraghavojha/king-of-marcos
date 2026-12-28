import { fetchFile } from '../core/fetch-file.ts';
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import transcoder from './basis/basis_transcoder.js?url';
import transcoderWasm from './basis/basis_transcoder.wasm?url';
import type { ClientContext } from '../core/context.ts';
import { nextUpload } from '../core/bytes.ts';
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

/** Weapons with a detailed file in assets/built/weapons, made by tools/models/weapons. Any other still comes from models.bin. */
const DETAILED: WeaponId[] = ['knife', 'pistol', 'revolver', 'pumpShotgun', 'doubleBarrel', 'autoShotgun', 'huntingRifle', 'leverAction', 'carbine', 'battleRifle', 'fiftyCal', 'beltFed', 'grenadeLauncher', 'grenade', 'dynamite', 'propane', 'firework', 'crossbow', 'poleaxe'];
/** What players carry when a mission names no weapons. */
const USUAL: WeaponId[] = ['pistol', 'pumpShotgun', 'huntingRifle', 'knife'];
/** Metres from the camera at which each distance level takes over. */
const LEVELS = [0, 3.5, 14];
/** Thrown weapons whose body projectiles.ts instances. They need a plain mesh there, before it starts. */
const INSTANCED: readonly WeaponId[] = ['propane', 'dynamite'];
/** Sockets that ride on a moving part. */
const RIDES = [['pump', 'left'], ['break', 'left'], ['break', 'muzzle'], ['magazinePart', 'magazine'], ['slide', 'sight']];

function seat(model: T.Object3D) {
  for (const [part, socket] of RIDES) {
    const node = model.getObjectByName(socket);
    if (node) model.getObjectByName(part)?.add(node);
  }
}

interface Motion { axis: number[]; hinge?: number[]; angle?: number; travel?: number }
/**
 * How far the rig moves a part at full stroke, for parts whose real path is not a plain slide: position.z in metres, or rotation.x in radians.
 * `turn` is the share of the stroke spent turning before it slides.
 */
const DRIVES: Partial<Record<WeaponId, Record<string, { z?: number; x?: number; turn: number }>>> = {
  huntingRifle: { bolt: { z: .069, turn: .32 } },
  leverAction: { lever: { x: .92, turn: 1 } },
  doubleBarrel: { break: { x: -.51, turn: 1 } },
  grenadeLauncher: { break: { x: -.51, turn: 1 } },
};
const spin = new T.Quaternion(), way = new T.Vector3(), hinge = new T.Vector3(), one = new T.Vector3(1, 1, 1);

/** A moving part. The rig sets position and rotation as before; with a drive, that only says how far along its own path the part is. */
class Part extends T.Group {
  motion: Motion | null = null;
  drive: { z?: number; x?: number; turn: number } | null = null;
  override copy(source: this, recursive?: boolean) {
    super.copy(source, recursive);
    this.motion = source.motion;
    this.drive = source.drive;
    return this;
  }
  override updateMatrix() {
    const { motion: m, drive: d } = this;
    if (!m || !d) return super.updateMatrix();
    const k = T.MathUtils.clamp(d.z ? this.position.z / d.z : this.rotation.x / d.x!, 0, 1);
    way.fromArray(m.axis).normalize();
    spin.setFromAxisAngle(way, T.MathUtils.degToRad(m.angle ?? 0) * Math.min(k / d.turn, 1));
    way.multiplyScalar((m.travel ?? 0) * Math.max(0, k - d.turn) / Math.max(1e-6, 1 - d.turn));
    if (m.hinge) way.add(hinge.fromArray(m.hinge)).sub(hinge.applyQuaternion(spin));
    this.matrix.compose(way, spin, one);
    this.matrixWorldNeedsUpdate = true;
  }
}

/** Every weapon the mission hands out or leaves lying around. */
function wanted(mission: unknown): Set<WeaponId> {
  const found = new Set<WeaponId>();
  const walk = (value: unknown) => {
    if (typeof value === 'string') { if ((WEAPONS as readonly string[]).includes(value)) found.add(value as WeaponId); }
    else if (value && typeof value === 'object') for (const v of Object.values(value)) walk(v);
  };
  walk(mission);
  if (!(mission as { weapons?: WeaponId[] }).weapons?.length) for (const id of USUAL) found.add(id);
  return found;
}

/** Loads the detailed weapons over the simple ones: those the mission needs before play, the others afterwards. */
async function loadDetailed(ctx: ClientContext, models: Armory) {
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => url.endsWith('basis_transcoder.js') ? transcoder : url.endsWith('basis_transcoder.wasm') ? transcoderWasm : url);
  const textures = new KTX2Loader(manager).setTranscoderPath('/').setWorkerLimit(2).detectSupport(ctx.renderer);
  const loader = new GLTFLoader().setKTX2Loader(textures).setMeshoptDecoder(MeshoptDecoder);
  // Each rig clones its weapons when a player appears, which can be before a late one is here.
  const copies = new Map<WeaponId, T.Group[]>();
  for (const id of DETAILED) {
    const model = models[id], list: T.Group[] = [model];
    copies.set(id, list);
    model.clone = function (recursive?: boolean) {
      const copy = T.Group.prototype.clone.call(this, recursive) as T.Group;
      list.push(copy);
      return copy;
    };
  }

  async function load(id: WeaponId) {
    const { scene } = await loader.parseAsync(await ctx.assets.buffer(`weapons/${ctx.tier}/${id}.glb`), '');
    if (!first.has(id)) await nextUpload();
    const parts: T.Object3D[] = [];
    const uploaded = new Set<T.Texture>();
    for (const from of scene.children) {
      // The file's own sockets, and its one-piece copy for guns on the ground, are not used in the hand.
      if (!('part' in from.userData)) continue;
      const part = new Part(), levels = new T.LOD();
      part.name = from.name;
      part.motion = from.userData as Motion;
      part.drive = DRIVES[id]?.[from.name] ?? null;
      for (const child of [...from.children]) {
        const mesh = child as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>, { material } = mesh;
        mesh.receiveShadow = true;
        // Tiny moving parts still receive shadows. Their silhouettes are
        // covered by the hand and receiver at the resolution of Low cascades.
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        mesh.castShadow = !material.transparent && (ctx.tier !== 'low' || mesh.geometry.boundingSphere!.radius >= .075);
        for (const map of new Set([material.map, material.normalMap, material.roughnessMap])) if (map && !uploaded.has(map)) {
          uploaded.add(map);
          map.anisotropy = 8;
          ctx.renderer.initTexture(map);
          // The GPU has it now. Kept in memory as well, all weapons would take a few hundred megabytes on High.
          for (const level of map.mipmaps as { data: Uint8Array | null }[]) level.data = null;
        }
        // Low starts at the second level, which then serves from zero.
        levels.addLevel(mesh, levels.levels.length ? LEVELS[Number(mesh.name.slice(-1))] : 0, .1);
      }
      if (INSTANCED.includes(id)) {
        const mesh = levels.levels[0].object as T.Mesh;
        mesh.name = part.name;
        parts.push(mesh);
        continue;
      }
      part.add(levels);
      parts.push(part);
    }
    const old = new Set<T.BufferGeometry>();
    copies.get(id)!.forEach((model) => {
      const sockets: T.Object3D[] = [];
      model.traverse((o) => { if (o.name in SOCKETS[id]) sockets.push(o); });
      model.add(...sockets);
      for (const child of [...model.children]) if (!sockets.includes(child)) { child.removeFromParent(); old.add((child as T.Mesh).geometry); }
      model.add(...parts.map((part) => part.clone()));
      seat(model);
    });
    for (const geometry of old) geometry.dispose();
  }

  // Everything already on this computer is ready before play, so no weapon is ever uploaded in the middle of a fight. Only a first
  // visit that is still downloading leaves the ones nobody carries for later.
  const mission = ctx.level?.mission, first = new Set<WeaponId>(ctx.assets.afterStart
    ? [mission?.weapons?.[0] ?? 'pistol', ...INSTANCED] : [...(mission ? wanted(mission) : DETAILED), ...INSTANCED, ...DETAILED.filter((id) => ctx.assets.has?.(`weapons/${ctx.tier}/${id}.glb`) ?? true)]);
  await Promise.all(DETAILED.filter((id) => first.has(id)).map(load));
  void (async () => {
    // One at a time, so that play stays smooth. A weapon that fails to arrive keeps its simple model.
    if (ctx.assets.afterStart) await ctx.assets.afterStart;
    for (const id of DETAILED) if (!first.has(id)) await load(id).catch((error) => console.error(`Weapon ${id}`, error));
    textures.dispose();
  })();
}

export async function loadModels(ctx: ClientContext): Promise<Armory> {
  const bytes = await fetchFile(modelUrl, async res => {
    if (!res.body) throw new Error('Missing combat mesh bundle');
    return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  });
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
    seat(model);
  }
  await loadDetailed(ctx, models);
  return models;
}
