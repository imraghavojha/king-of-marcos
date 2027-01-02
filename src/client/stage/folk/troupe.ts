import { uploadPoses } from './pose-upload.ts';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { Layer } from '../../render/api.ts';
import { isLean } from '../../lean/wanted.ts';
import type { Body } from './body.ts';
import { BONES, FACE_ROW, FACES, LEVELS, loadCast, loadFolk, loadMotion, loadSheets, type Folk, type Motion, type Who } from './data.ts';
import { Props } from './props.ts';
import { BROAD, Gone, hides, TAKES } from '../../core/near.ts';
import { paint, Small } from './small.ts';
import { FACE_AT, looks, STRIDE, WIDTH, type Looks } from './material.ts';

/** Metres at which each coarser level takes over, for a 60 degree lens. */
const REACH = { low: [2.5, 7, 20], medium: [3.5, 9, 22], high: [4.5, 11, 26] } as const;
const MOST = { low: 48, medium: 80, high: 96 } as const;
/** The XPS has room for this many. An estimate of its owner, to be measured there. */
const MOST_LEAN = 24;
const EACH = 24;

/** Everybody of one person at one level of detail: one draw for the solid part, one for hair. */
class Batch {
  readonly person = new T.InstancedBufferAttribute(new Float32Array(EACH * 4), 4).setUsage(T.DynamicDrawUsage);
  readonly meshes: T.Mesh<T.InstancedBufferGeometry>[] = [];
  count = 0;
  private readonly bounds = new T.Sphere();
  private readonly actor = new T.Sphere();
  constructor(group: T.Object3D, shapes: (T.InstancedBufferGeometry | null)[], materials: T.Material[], shadow: boolean) {
    shapes.forEach((source, i) => {
      if (!source) return;
      const g = new T.InstancedBufferGeometry();
      for (const [name, a] of Object.entries(source.attributes)) g.setAttribute(name, a);
      g.setAttribute('person', this.person);
      g.setIndex(source.index);
      g.instanceCount = 0;
      // The joint table moves the vertices. The rest sphere in the shared
      // source stays at the origin and cannot cull this batch.
      g.boundingSphere = this.bounds;
      const m = new T.Mesh(g, materials[i]);
      m.name = shadow ? 'People shade' : materials[i].name;
      m.visible = false;
      m.receiveShadow = !shadow;
      m.castShadow = shadow;
      if (shadow) m.layers.set(Layer.shadowOnly);
      this.meshes.push(m);
      group.add(m);
    });
  }
  add(row: number, face: number, moving: number, seed: number, seen: Seen, origin: ArrayLike<number>) {
    if (this.count >= EACH) return;
    // Three metres about the posed hips includes outstretched limbs and
    // coats even lying down. The group already carries the floating origin.
    const a = this.actor;
    a.center.fromArray(seen.body.p).applyMatrix4(seen.world);
    a.center.x -= origin[0]; a.center.y -= origin[1]; a.center.z -= origin[2];
    a.radius = 3 * seen.world.getMaxScaleOnAxis();
    if (!this.count) this.bounds.copy(a); else this.bounds.union(a);
    this.person.setXYZW(this.count++, row, face, moving, seed);
  }
  flush() {
    if (this.count) this.person.needsUpdate = true;
    for (const m of this.meshes) {
      m.visible = this.count > 0;
      m.geometry.instanceCount = this.count;
    }
    this.count = 0;
  }
}

/** What a performer hands over for one frame. */
export interface Seen {
  body: Body;
  folk: Folk;
  world: T.Matrix4;
  /** Rows of the last frame it was drawn, and in which frame and round which origin that was. */
  rows: Float32Array;
  frame: number;
  origin: number;
  shade: boolean;
  grime: readonly [dirt: number, soot: number, blood: number];
  /** Height of the ground, or null for whoever is carried or lies on something. */
  floor: number | null;
  seed: number;
}

/** Draws all people of the stage. Bones go to the graphics chip as one table, so the same path serves WebGPU and WebGL2. */
export class Troupe {
  readonly group = new T.Group();
  readonly cast = new Map<string, Who>();
  readonly folk = new Map<string, Folk>();
  motion!: Motion;
  private materials?: Looks;
  private small?: Small;
  private props?: Props;
  private table!: T.DataTexture;
  private raw!: Float32Array;
  private batches = new Map<string, Batch>();
  private ctx: ClientContext;
  private most: number;
  private frame = 0;
  private origin = new Float32Array(3);
  private era = 0;
  private near: { seen: Seen; far: number }[] = [];
  private eye = new T.Vector3();
  private ahead = new T.Vector3();
  /** Drawn in the last frame, for tests and for the frame budget. */
  drawn = 0;
  triangles = 0;

  constructor(ctx: ClientContext) {
    this.ctx = ctx;
    this.most = MOST[ctx.tier];
    this.group.name = 'People';
    this.group.matrixAutoUpdate = false;
  }

  /** `bare`: without pictures and materials. */
  async load(bare = false) {
    const { assets, tier } = this.ctx;
    await assets.ensure('characters');
    // The XPS gets plain bodies with colours per vertex. ?people=plain shows them anywhere, at a finer level.
    const xps = !bare && isLean(this.ctx),
      asked = bare ? null : this.ctx.params.get('people'),
      lean = xps || (!bare && asked === 'plain');
    const [people, motion, sheets] = await Promise.all([loadCast(assets), loadMotion(assets), bare || lean ? null : loadSheets(assets, tier)]);
    this.motion = motion;
    let texels = 0;
    const at = people.map((who) => {
      const from = texels;
      texels += who.moving * FACES;
      return from;
    });
    const rows = Math.max(1, Math.ceil(texels / FACE_ROW)),
      faces = new Uint16Array(FACE_ROW * rows * 4),
      sheet = new T.DataTexture(faces, FACE_ROW, rows, T.RGBAFormat, T.HalfFloatType);
    this.raw = new Float32Array(STRIDE * this.most);
    this.table = new T.DataTexture(this.raw, WIDTH, this.most, T.RGBAFormat, T.FloatType);
    this.table.needsUpdate = true;
    // Four at a time: unpacking is work for the processor, and the rest of the game loads as well.
    const line = people.map((who, i) => [who, at[i]] as const);
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let next = line.shift(); next; next = line.shift()) {
          const [who, from] = next;
          try {
            this.folk.set(who.id, await loadFolk(assets, who, faces, from));
            this.cast.set(who.id, who);
          } catch (e) {
            console.warn('Stage people', who.id, e);
          }
        }
      }),
    );
    if (!this.folk.size) throw Error('No people in the pack');
    if (xps) this.most = MOST_LEAN;
    if (lean) this.small = new Small(this.group, await paint(await assets.buffer('characters/people/skins.webp'), await assets.buffer('characters/people/hair.webp')), xps ? 2 : 1);
    if (!bare) this.props = new Props(this.group);
    this.ctx.scene?.add(this.group);
    if (!sheets) return;
    sheet.needsUpdate = true;
    this.materials = looks(sheets, this.table, sheet, tier);
    // One of each kind of mesh is there from the start, so the title card covers the making of the shaders.
    const one = this.folk.values().next().value!;
    this.batch(one, 0, false);
    this.batch(one, 2, true);
  }

  private batch(f: Folk, level: number, shade: boolean) {
    const key = f.who.id + level + (shade ? 's' : '');
    let b = this.batches.get(key);
    if (!b) this.batches.set(key, (b = new Batch(this.group, shade ? [f.body[level]] : [f.body[level], f.hair[level]], [this.materials!.body, this.materials!.hair], shade)));
    return b;
  }

  /** Metres from the camera, as if through the usual lens. */
  distance(world: T.Matrix4) {
    const cam = this.ctx.camera;
    return this.eye.setFromMatrixPosition(world).distanceTo(cam.position) * Math.min(1.25, Math.tan((cam.fov * Math.PI) / 360) / 0.577);
  }

  /** 0 to 1: somebody touches the lens and goes away for that, wholly and at once, as the soldiers do. Not in a film, where the lens stands where it was put. */
  private readonly gone = new Gone<Seen>(); private passed = 0; private last = 0;
  private thins(seen: Seen) {
    if (this.ctx.film?.active) return 0; const e = seen.world.elements, c = this.ctx.camera.position, me = this.ctx.local, far = Math.hypot(Math.max(0, Math.hypot(e[12] - c.x, e[14] - c.z) - 0.24), Math.max(e[13] - c.y, c.y - e[13] - 1.75, 0));
    if (me && me.state.vehicle !== null) return this.gone.ask(seen, far - TAKES * Math.hypot(me.state.velocity[0], me.state.velocity[2]), this.passed);
    // On foot the lens does not move for people: whoever stands before him is seen through.
    return this.gone.ask(seen, this.gone.soon(seen, far, this.passed), this.passed, 1, !!me?.atHim && hides([c.x, c.y, c.z], me.position, [e[12], e[13], e[14]], 1.8, this.gone.dense ? BROAD : undefined));
  }

  /** Everybody has moved: fills the table and says how many of each are drawn. */
  flush(all: Iterable<Seen>) {
    const now = performance.now(); this.passed = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.gone.next();
    if (!this.materials && !this.small) return;
    this.frame++;
    const cam = this.ctx.camera, reach = REACH[this.ctx.tier], o = this.origin;
    // The table holds places near the camera, or big coordinates would make faces tremble.
    if (Math.abs(cam.position.x - o[0]) + Math.abs(cam.position.z - o[2]) > 60) {
      o[0] = Math.round(cam.position.x);
      o[1] = Math.round(cam.position.y);
      o[2] = Math.round(cam.position.z);
      this.group.matrix.makeTranslation(o[0], o[1], o[2]);
      this.group.matrixWorldNeedsUpdate = true;
      this.era++;
    }
    cam.getWorldDirection(this.ahead);
    const list = this.near;
    list.length = 0;
    for (const seen of all) {
      const far = this.distance(seen.world), to = this.eye.sub(cam.position);
      // Behind the camera only a shadow could be seen, and only from close by.
      if (to.dot(this.ahead) < -2.5 && far > 9) continue;
      list.push({ seen, far });
    }
    if (list.length > this.most) {
      list.sort((a, b) => a.far - b.far);
      list.length = this.most;
    }
    this.drawn = list.length;
    this.triangles = 0;
    this.props?.flush(list, o);
    if (this.small) {
      this.small.flush(list);
      return;
    }
    list.forEach(({ seen, far }, row) => {
      const at = row * STRIDE, bones = BONES * 12, { folk, body, rows } = seen, known = seen.frame === this.frame - 1 && seen.origin === this.era;
      if (known) this.raw.set(rows, at + bones);
      body.put(rows, 0, seen.world, o);
      this.raw.set(rows, at);
      if (!known) this.raw.set(rows, at + bones);
      this.raw.set(body.face, at + FACE_AT * 4);
      this.raw[at + (FACE_AT + 1) * 4 + 2] = this.thins(seen);
      this.raw.set(seen.grime, at + (FACE_AT + 2) * 4);
      this.raw[at + (FACE_AT + 2) * 4 + 3] = seen.floor === null ? -1e4 : seen.floor - o[1] + 0.004;
      seen.frame = this.frame;
      seen.origin = this.era;
      let level = 0;
      while (level < LEVELS - 1 && far > reach[level]) level++;
      this.batch(folk, level, false).add(row, folk.face, level < 2 ? folk.who.moving : 0, seen.seed, seen, o);
      this.triangles += (folk.body[level].index!.count + (folk.hair[level]?.index!.count ?? 0)) / 3;
      if (seen.shade && far < 45) this.batch(folk, Math.max(2, level), true).add(row, folk.face, 0, seen.seed, seen, o);
    });
    uploadPoses(this.ctx.renderer, this.table, this.raw, list.length);
    for (const b of this.batches.values()) b.flush();
  }
  dispose() {
    this.group.removeFromParent();
  }
}
