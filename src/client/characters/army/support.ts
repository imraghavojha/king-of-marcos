import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SIEGE } from '../../vehicles/siege-specs.ts';
import { vehicles, type SiegeState } from '../../vehicles/api.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { surface } from '../../render/api.ts';
import type { ClientContext } from '../../core/context.ts';
import type { ArmyData } from './data.ts';
import type { Man } from './march.ts';

const kinds = ['trebuchet', 'ballista', 'ram', 'siegeTower', 'mantlet'] as const;
const matrix = new T.Matrix4(),
  local = new T.Matrix4(),
  color = new T.Color();
const positions = new T.Vector3();
// One material each for plain and painted meshes. A new one per mesh would mean a new shader per mesh.
const hides = new Map<boolean, T.MeshStandardNodeMaterial>();
function batch(ctx: ClientContext, g: T.BufferGeometry, n: number, name: string, colored = false) {
  const mat = hides.get(colored) ?? surface(new T.MeshStandardNodeMaterial({ roughness: 0.77, vertexColors: colored }), { puddles: 0 });
  hides.set(colored, mat);
  const m = new T.InstancedMesh(g, mat, n);
  m.name = name;
  m.frustumCulled = false;
  m.count = 0;
  m.visible = false;
  m.receiveShadow = m.castShadow = true;
  ctx.scene.add(m);
  return m;
}
function add(mesh: T.InstancedMesh, xform: T.Matrix4, tint: number) {
  if (mesh.count >= mesh.instanceMatrix.count) return;
  mesh.setMatrixAt(mesh.count, xform);
  mesh.setColorAt(mesh.count++, color.setHex(tint));
}
function finish(m: T.InstancedMesh) {
  m.visible = m.count > 0;
  if (m.visible) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
}

class Animal {
  body: T.InstancedMesh;
  legs: T.InstancedMesh;
  shins: T.InstancedMesh;
  tack: T.InstancedMesh;
  dog: boolean;
  constructor(ctx: ClientContext, dog: boolean) {
    this.dog = dog;
    const oval = (x: number, y: number, z: number, w: number, h: number, d: number, pitch = 0) =>
      new T.SphereGeometry(1, 10, 7).scale(w, h, d).rotateX(pitch).translate(x, y, z);
    const parts = dog
      ? [
          oval(0, 0.46, 0, 0.127, 0.159, 0.37),
          oval(0, 0.59, -0.287, 0.118, 0.19, 0.131, -0.57),
          oval(0, 0.68, -0.41, 0.126, 0.12, 0.146),
          oval(0, 0.634, -0.536, 0.088, 0.079, 0.122),
          oval(0, 0.524, 0.416, 0.027, 0.034, 0.212, 0.43),
        ]
      : [
          oval(0, 1.13, 0, 0.343, 0.386, 0.898),
          oval(0, 1.46, -0.677, 0.213, 0.514, 0.276, -0.6),
          oval(0, 1.73, -1.031, 0.142, 0.198, 0.342, -0.86),
          oval(0, 1.518, -1.191, 0.122, 0.138, 0.184, -0.55),
          oval(0, 0.953, 0.972, 0.084, 0.57, 0.087, -0.26),
          oval(0, 1.439, 0.014, 0.389, 0.118, 0.426),
        ];
    for (const s of [-1, 1]) parts.push(oval(s * 0.083, dog ? 0.77 : 1.972, dog ? -0.365 : -0.9, 0.035, dog ? 0.07 : 0.105, 0.055, 0.26));
    const tack: T.BufferGeometry[] = [];
    const detail = (piece: T.BufferGeometry, hex: number) => {
      const n = piece.attributes.position.count,
        tint = new Float32Array(n * 3);
      color.setHex(hex);
      for (let i = 0; i < n; i++) color.toArray(tint, i * 3);
      piece.setAttribute('color', new T.BufferAttribute(tint, 3));
      tack.push(piece);
    };
    const leather = 0x44291e,
      black = 0x211b1a;
    if (dog) {
      detail(oval(0, 0.659, -0.632, 0.047, 0.035, 0.028), black);
      detail(new T.CylinderGeometry(0.134, 0.146, 0.074, 14).rotateX(-0.64).translate(0, 0.598, -0.296), leather);
      for (let i = 0; i < 9; i++) {
        const a = (2 * Math.PI * i) / 9;
        detail(
          new T.ConeGeometry(0.012, 0.06, 6)
            .rotateZ(-a)
            .rotateX(-0.64)
            .translate(Math.sin(a) * 0.15, 0.598 + 0.09 * Math.cos(a), -0.296 + 0.122 * Math.cos(a)),
          0xa19376
        );
      }
    } else {
      detail(oval(0, 1.439, 0.014, 0.398, 0.132, 0.43), leather);
      detail(oval(0, 1.585, -0.575, 0.099, 0.46, 0.154, -0.64), black);
      detail(new T.CylinderGeometry(0.145, 0.142, 0.055, 16).rotateX(0.66).translate(0, 1.57, -1.161), leather);
      for (const s of [-1, 1]) {
        detail(oval(s * 0.1, 1.54, -1.293, 0.024, 0.02, 0.03), black);
        detail(oval(s * 0.152, 1.62, -1.104, 0.013, 0.24, 0.019, -0.62), leather);
        detail(oval(s * 0.146, 1.641, -0.737, 0.014, 0.016, 0.481, 0.23), leather);
        detail(oval(s * 0.33, 1.23, -0.236, 0.023, 0.31, 0.063), leather);
        detail(new T.TorusGeometry(0.063, 0.012, 5, 12).rotateY(Math.PI / 2).translate(s * 0.352, 0.987, -0.235), 0x92816c);
      }
    }
    for (const s of [-1, 1]) {
      detail(
        oval(
          s * (dog ? 0.068 : 0.129),
          dog ? 0.715 : 1.777,
          dog ? -0.513 : -1.125,
          dog ? 0.014 : 0.027,
          dog ? 0.011 : 0.019,
          dog ? 0.013 : 0.029
        ),
        black
      );
      for (const end of [-1, 1])
        parts.push(
          oval(
            s * (dog ? 0.077 : 0.169),
            dog ? 0.405 : 1.09,
            end * (dog ? 0.226 : 0.541),
            dog ? 0.071 : 0.146,
            dog ? 0.13 : 0.292,
            dog ? 0.105 : 0.231,
            end * -0.25
          )
        );
    }
    this.tack = batch(ctx, mergeGeometries(tack), 512, dog ? 'Hound collars' : 'Bridles', true);
    this.body = batch(ctx, mergeGeometries(parts), 512, dog ? 'Hounds' : 'Warhorses');
    const h = dog ? 0.47 : 1.18,
      r = dog ? 0.035 : 0.061;
    this.legs = batch(
      ctx,
      mergeGeometries([
        new T.CylinderGeometry(r * 1.86, r * 0.95, h * 0.54, 7).translate(0, -h * 0.26, 0),
        oval(0, -h * 0.51, 0, r * 1.15, r * 1.26, r * 1.12),
      ]),
      2048,
      'Legs'
    );
    const lower = new T.CylinderGeometry(r * 0.9, r * 0.71, h * 0.49, 7).translate(0, -h * 0.245, 0);
    const hoof = oval(0, -h * 0.49 + r * 0.74, -r * 0.46, r * 1.27, r * 0.83, r * 1.61);
    this.shins = batch(ctx, mergeGeometries([lower, hoof]), 2048, 'Hooves and paws');
  }
  add(m: Pick<Man, 'outfit' | 'position' | 'phase' | 'offset' | 'alive' | 'elapsed' | 'speed' | 'yaw'>) {
    const l = m.outfit.look,
      shade = l.dog?.coat ?? l.mount?.coat ?? 0x604131,
      p = m.position;
    const phase = (m.phase + m.offset) * Math.PI * 2,
      dog = this.dog;
    const k = m.alive ? 0 : Math.min(1, m.elapsed * 1.24),
      move = Math.min(1, m.speed * 0.38) * (1 - k);
    matrix.makeRotationY(m.yaw).setPosition(p[0], p[1] + k * (dog ? 0.14 : 0.34) + Math.sin(phase * 2) * move * 0.037, p[2]);
    matrix.multiply(local.makeRotationZ(k * 1.57));
    add(this.body, matrix, shade);
    add(this.tack, matrix, 0xffffff);
    for (let i = 0; i < 4; i++) {
      const side = i & 1 ? 1 : -1,
        front = i & 2 ? 1 : -1;
      const cycle = phase + front * 1.57 + side * 1.57;
      const flex = Math.max(0, Math.cos(cycle)) * move;
      const reach = move * Math.sin(cycle) * 0.48;
      local.makeRotationX(reach + flex * 0.38);
      local.setPosition(side * (dog ? 0.079 : 0.18), dog ? 0.462 : 1.18, front * (dog ? 0.226 : 0.574));
      local.premultiply(matrix);
      add(this.legs, local, shade);
      positions.set(0, -(dog ? 0.47 : 1.18) * 0.51, 0).applyMatrix4(local);
      local
        .makeRotationX(reach - flex * 0.92)
        .premultiply(matrix)
        .setPosition(positions);
      add(this.shins, local, shade);
    }
  }
}

interface VehicleModels {
  scale: number;
  mats: string[];
  models: Record<string, { vertices: number; indices: number; split: number; lods: [number, number][][] }>;
}
const colors: Record<string, number> = {
  wood: 0x825c3b,
  woodDark: 0x503320,
  iron: 0x494846,
  rope: 0xa58f62,
  canvas: 0xc4b79a,
  leather: 0x64432a,
};

/** Lazy siege fallback for the snapshot's engine slots. Vehicles owns the source models. */
async function machines(ctx: ClientContext) {
  const { MeshoptDecoder } = await import('meshoptimizer');
  await Promise.all([MeshoptDecoder.ready, ctx.assets.ensure('vehicles')]);
  const info = await ctx.assets.json<VehicleModels>('vehicles/models.json');
  return Promise.all(
    kinds.map(async (name) => {
      const part = info.models[name],
        vb = new Uint8Array(part.vertices * 20),
        ib = new Uint32Array(part.indices);
      const file = new Uint8Array(await ctx.assets.buffer('vehicles/' + name + '.bin'));
      MeshoptDecoder.decodeVertexBuffer(vb, part.vertices, 20, file.subarray(0, part.split));
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(ib.buffer), part.indices, 4, file.subarray(part.split));
      const g = new T.BufferGeometry(),
        view = new DataView(vb.buffer);
      const p = new Float32Array(part.vertices * 3),
        n = new Float32Array(p.length),
        c = new Float32Array(p.length);
      for (let i = 0; i < part.vertices; i++) {
        for (let j = 0; j < 3; j++) {
          p[i * 3 + j] = (view.getInt16(i * 20 + j * 2, true) * info.scale) / 32767;
          n[i * 3 + j] = view.getInt8(i * 20 + 8 + j) / 127;
        }
        color.setHex(colors[info.mats[vb[i * 20 + 12]]] ?? 0x755636).toArray(c, i * 3);
      }
      const [start, count] = part.lods[1][0];
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      g.setAttribute('normal', new T.BufferAttribute(n, 3));
      g.setAttribute('color', new T.BufferAttribute(c, 3));
      g.setIndex(new T.BufferAttribute(ib.subarray(start, start + count), 1));
      return batch(ctx, g, 64, name, true);
    })
  );
}

function flyingBird(pack: ArmyData | null, side: number) {
  const part = pack?.part.get('bird_flying');
  if (!pack || !part)
    return new T.SphereGeometry(1, 8, 5)
      .scale(side ? 0.21 : 0.054, side ? 0.022 : 0.06, side ? 0.082 : 0.17)
      .translate(side * 0.21, 0, 0);
  const [start, count] = part.lods[0],
    indices = new Uint16Array(pack.indices.buffer, pack.indices.byteOffset);
  const p = new Float32Array(part.vertexCount * 3),
    tri: number[] = [];
  for (let i = 0; i < part.vertexCount; i++) {
    const o = (part.vertexBase + i) * 6,
      a = pack.vertices[o],
      b = pack.vertices[o + 1];
    p[i * 3] = ((a & 65535) / 32767.5 - 1) * pack.range;
    p[i * 3 + 1] = ((a >>> 16) / 32767.5 - 1) * pack.range;
    p[i * 3 + 2] = ((b & 65535) / 32767.5 - 1) * pack.range;
  }
  for (let i = start; i < start + count; i += 3) {
    const a = indices[i],
      joint = pack.vertices[(part.vertexBase + a) * 6 + 3] & 255;
    if (side === (joint === 3 ? 0 : joint === 7 || joint === 8 ? -1 : 1)) tri.push(a, indices[i + 1], indices[i + 2]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  return g;
}
export class Support {
  pack: ArmyData | null = null;
  private dog?: Animal;
  private horse?: Animal;
  private engines?: T.InstancedMesh[];
  private loading = false;
  private birds?: T.InstancedMesh[];
  private shown: T.InstancedMesh[] = [];
  private combat: boolean;
  constructor(ctx: ClientContext) {
    this.combat = !ctx.params.has('only') || ctx.params.get('only')!.split(',').includes('combat');
  }
  reset() {
    for (const mesh of this.shown) {
      mesh.count = 0;
      mesh.visible = false;
    }
  }
  /** Makes the simple horses and hounds before play, so that the first one to ride in does not stop the game for its shaders. */
  expect(ctx: ClientContext) {
    for (const kind of ['horse', 'dog'] as const) if (!this[kind]) {
      const a = (this[kind] = new Animal(ctx, kind === 'dog'));
      for (const mesh of [a.body, a.tack, a.legs, a.shins]) { mesh.count = 0; mesh.visible = false; this.shown.push(mesh); }
    }
  }
  horseFallback(ctx: ClientContext, m: Parameters<Animal['add']>[0]) {
    if (!this.horse) this.expect(ctx);
    this.horse!.add(m);
  }
  add(ctx: ClientContext, m: Man, engine: number) {
    if (m.unit === 10) {
      if (!this.dog) this.expect(ctx);
      this.dog!.add(m);
      return;
    }
    if (m.flags & 8 || m.outfit.look.mount) {
      this.horseFallback(ctx, m);
    }
    if (engine > 0 && engine <= 5) {
      // The vehicles module draws moving engines. These still copies are for pages that run without it.
      if (!this.loading && !vehicles.ready) {
        this.loading = true;
        void machines(ctx)
          .then((list) => {
            this.engines = list;
            this.shown.push(...list);
          })
          .catch((e) => console.warn('Siege models unavailable', e));
      }
      const p = m.position;
      matrix.makeRotationY(m.yaw).setPosition(p[0], p[1], p[2]);
      if (this.engines && !vehicles.ready) add(this.engines[engine - 1], matrix, m.alive ? 0xffffff : 0x352b28);
      positions.fromArray(SIEGE[kinds[engine - 1]].crew[0]).applyMatrix4(matrix);
      m.seatX = positions.x - p[0];
      m.seatY = positions.y - p[1];
      m.seatZ = positions.z - p[2];
    }
  }
  /** Hands every engine in the snapshot to the vehicles module, seen or not, so that a wreck stays a wreck. */
  private siege(ctx: ClientContext) {
    const now = ctx.snapshot?.soldiers,
      then = ctx.previous?.soldiers;
    if (!vehicles.ready || !now?.engine) return;
    const list: SiegeState[] = [];
    for (let i = 0; i < now.count; i++) {
      const engine = now.engine[i];
      if (!engine || engine > kinds.length) continue;
      let j = then ? (then.id[i] === now.id[i] ? i : then.id.subarray(0, then.count).indexOf(now.id[i])) : -1;
      const old = j < 0 ? now : then!,
        t = ctx.alpha;
      if (j < 0) j = i;
      const turn = now.yaw[i] - old.yaw[j],
        yaw = old.yaw[j] + (turn - Math.round(turn / (2 * Math.PI)) * 2 * Math.PI) * t;
      const anim = ANIMS[now.anim[i]];
      list.push({
        id: now.id[i],
        kind: kinds[engine - 1],
        position: [old.x[j] + (now.x[i] - old.x[j]) * t, old.y[j] + (now.y[i] - old.y[j]) * t, old.z[j] + (now.z[i] - old.z[j]) * t],
        rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
        health: anim === 'death' ? 0 : 1,
        // A captured engine is worked by a player. Its shot shows as a projectile.
        windup: anim === 'operate' && !(now.flags[i] & 16) ? now.phase[i] : undefined,
        built: engine === 5 && now.flags[i] & 16 && now.phase[i] < 1 ? Math.max(old.phase[j], now.phase[i]) : undefined,
        pushing: anim === 'walk',
        rampPitch: engine !== 4 ? undefined : ctx.level?.mission.siegeRamps?.find(({ dock }) =>
          Math.hypot(now.x[i] - dock[0], now.z[i] - dock[2]) < 0.08)?.pitch,
      });
    }
    vehicles.setSiege(list);
  }
  finish(ctx: ClientContext, time: number) {
    this.siege(ctx);
    // Combat animates the hunt in the main game. Keep it visible in character-only previews too.
    const birds = ctx.snapshot?.birds;
    if (!this.combat && birds?.length) {
      if (!this.birds) {
        this.birds = [0, -1, 1].map((side) => batch(ctx, flyingBird(this.pack, side), 64, 'Falcons'));
        this.shown.push(...this.birds);
      }
      for (const b of birds) {
        const p = b.position;
        let yaw = 0;
        for (const pl of ctx.snapshot!.players) if (pl.id === b.target) yaw = Math.atan2(p[0] - pl.position[0], p[2] - pl.position[2]);
        matrix.makeRotationY(yaw).setPosition(p[0], p[1], p[2]);
        const beat = 0.51 * Math.sin(time * 18 + b.soldier);
        add(this.birds[0], matrix, 0x68472b);
        add(this.birds[1], local.makeRotationZ(-beat).premultiply(matrix), 0x513621);
        add(this.birds[2], local.makeRotationZ(beat).premultiply(matrix), 0x513621);
      }
    }
    for (const mesh of this.shown) finish(mesh);
  }
}
