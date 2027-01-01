import { floorBounds } from './floor-bounds.ts';
import { floorShadow } from './floor-shadow.ts';
import { PropShadows } from './prop-shadows.ts';
import { looseShadow } from './loose-shadow.ts';
import * as T from 'three/webgpu';
import type { Course, Pose } from '../../shared/course.ts';
import { toLocal, toWorld } from '../../shared/course.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import { TICK_RATE } from '../../shared/constants.ts';
import type { ClientContext } from '../core/context.ts';
import { combatFor } from '../combat/index.ts';
import { Layer, render, toLayer } from '../render/api.ts';
import { heave as shed } from '../combat/heave.ts';
import { TILE } from '../combat/particles.ts';
import { city } from '../world/buildings/api.ts';
import { changeFragments, changePanels } from './heave-panels.ts';
import { isLean } from '../lean/wanted.ts';
import { drawnAt } from '../world/buildings/carry.ts';
import type { PanelSpec } from '../world/buildings/chunks.ts';
import type { MeshData } from '../world/buildings/mesh.ts';
import { blowsOf, type Blow } from '../../shared/blow.ts';
import { dice, drawBreaks, drawLoose, drawPiece } from './heave-look.ts';
import { breaks, breaksUp, downIn, lies, order, partOf, roomUnder, split, type Struck, type Cracks } from './landing.ts';
import { Gusts } from './heave-gust.ts';
import { Presses } from './heave-press.ts';
import { clearsLens, look, looksPast, stir } from './heave-view.ts';
import { holds, on, rests, way, type Way } from './fall.ts';
import { material as things } from './things/material.ts';
import { build } from './things/index.ts';
import { broken, DustWave, Litter, lumps, Sign, Swing } from './heave-things.ts';

// Draws the big moving pieces. Everything follows from the definition and the simulation's clock.

type Heave = Extract<SimEvent, { type: 'heave' }>;
function mesh(data: MeshData, material: T.Material, slot: Uint16Array = new Uint16Array((data.position.length / 3) * 2).map((_, i) => (i % 2 ? 3 : 0))) {
  // A slot says which building, and level 3: always shown.
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(data.position, 3));
  g.setAttribute('normal', new T.BufferAttribute(data.normal, 4, true));
  g.setAttribute('uv', new T.BufferAttribute(data.uv, 2, true));
  g.setAttribute('tint', new T.BufferAttribute(data.tint, 4, true));
  g.setAttribute('info', new T.BufferAttribute(data.info, 4, true));
  g.setAttribute('slot', new T.BufferAttribute(slot, 2, true));
  g.setIndex(new T.BufferAttribute(data.index, 1));
  floorBounds(g);
  const m = new T.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}
const place = (m: T.Matrix4, { r, p }: Pose) => m.set(r[0], r[3], r[6], p[0], r[1], r[4], r[7], p[1], r[2], r[5], r[8], p[2], 0, 0, 0, 1);

/** A panel of a building where the piece has carried it. Rubble knows no roll, and nobody misses it. */
function moved(s: PanelSpec, now: Pose, rest: Pose): PanelSpec {
  const turn = (r: number[], [x, y, z]: Vec3): Vec3 => [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];
  const front = turn(now.r, toLocal({ r: rest.r, p: [0, 0, 0] }, [Math.sin(s.yaw) * Math.cos(s.pitch), -Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch)]));
  return { ...s, center: toWorld(now, toLocal(rest, s.center)), yaw: Math.atan2(front[0], front[2]), pitch: Math.asin(Math.max(-1, Math.min(1, -front[1]))) };
}
/** Water under pressure. */
function spray(at: Vec3, dir: Vec3, pose: Pose, ctx: ClientContext, dt: number) {
  const fx = combatFor(ctx)?.fx;
  if (!fx) return;
  const from = toWorld(pose, at), to = toWorld(pose, [at[0] + dir[0], at[1] + dir[1], at[2] + dir[2]]), r = () => fx.particles.random.signed();
  for (let i = 0; i < Math.min(6, 190 * dt); i++) {
    const drop = fx.particles.emit(i % 3 ? TILE.drops : TILE.spray, from, 0xc3d2d8, 0.12 + 0.1 * Math.abs(r()), 0.9, 0.75);
    drop.vel.set(to[0] - from[0] + r() * 1.1, to[1] - from[1] + r() * 1.1, to[2] - from[2] + r() * 1.1);
    drop.growth = i % 3 ? 0.15 : 0.9;
    drop.gravity = 9;
    drop.drag = 0.4;
  }
}
/** What hangs on a panel of a building without being part of it, such as a lit screen. When a piece takes the panel it goes along, and comes back with it. */
const riders: { building: number; panel: number; mesh: T.Object3D; home: T.Object3D | null; rest: T.Matrix4 }[] = [];
export function ride(building: number, panel: number, mesh: T.Object3D) {
  for (let i = riders.length - 1; i >= 0; i--) if (!riders[i].mesh.parent) riders.splice(i, 1);
  mesh.updateMatrix();
  riders.push({ building, panel, mesh, home: mesh.parent, rest: mesh.matrix.clone() });
}
/** What stands in a house is looked for from as far as one sees into it. */
const near = (at: Vec3, eye: T.Vector3) => Math.hypot(at[0] - eye.x, at[2] - eye.z) < 48;
interface Thing { mesh: T.Mesh; spin: Vec3 }
/** A piece that breaks where it strikes (landing.ts). Until then `whole` is drawn, from then on one group for each part. */
interface Broken { at: Cracks; parts: T.Group[]; whole: T.Mesh[]; struck: Struck[]; /** Which breaks have thrown out their crumbs, of the last blow. */ shed: number }
interface Taken { still?: T.Matrix4; held?: number; /** Where it was when the map of heights was last drawn with it. */ roof?: { matrix: T.Matrix4; shown: boolean; box: T.Box3; late: number }; meshes: { mesh: T.Mesh; ranges: Uint32Array; index: Uint32Array }[]; specs: PanelSpec[]; away: boolean; drawn: boolean; lent: boolean; lost: number[] }
export class Heaving {
  private readonly group = new T.Group();
  private course: Course | null = null;
  /** One group per piece, moved by its pose. Its own blocks are inside, and what it took from a building. */
  private pieces: T.Group[] = [];
  private readonly started: number[] = [];
  private parts: (Taken | null)[] = [];
  /** Parts of buildings still being cut out. */
  private waiting = 0;
  private litter: Litter[][] = [];
  private swings: Swing[][] = [];
  private signs: Sign[][] = [];
  private readonly wave = new DustWave();
  private readonly gusts = new Gusts();
  private readonly presses = new Presses();
  private things: Thing[][] = [];
  private looseShadows: (() => void)[] = [];
  private breaking: (Broken | null)[] = [];
  private readonly fragments = new PropShadows();
  private readonly parentPose = new T.Matrix4();
  private readonly fragmentPose = new T.Matrix4();
  private heardAt = new Map<string, number>();
  private readonly m = new T.Matrix4();
  private readonly roofBox = new T.Box3();
  private readonly q = new T.Quaternion();
  /** What has gone over an edge, by piece and thing: since when, and its way down (fall.ts). */
  private falls = new Map<string, { off: number; late: number; go: (t: number) => Vec3; way: Way }>();
  private readonly euler = new T.Euler();
  private rumble = 0;

  init(ctx: ClientContext) {
    const course = (this.course = ctx.level?.world.course ?? null);
    if (!course?.def.pieces?.length) return;
    this.group.name = 'Heaving';
    // Before the first snapshot the parent has no pose. Drawing an inverse rest
    // transform here gives the velocity pass a position hundreds of metres away.
    this.group.visible = false;
    ctx.scene.add(this.group);
    course.def.pieces.forEach((def, i) => {
      this.parts.push(null);
      if (!def.from || !course.taken[i]?.length) return;
      this.waiting++;
      city.part(def.from.building, course.taken[i], (part, solid, glass) => {
        const back = place(new T.Matrix4(), course.poseAt(i, 0.5)).invert(), meshes: Taken['meshes'] = [];
        const add = (whole: MeshData, material: T.Material, slot?: Uint16Array) => {
          const [m, data] = this.cut(i, whole, material, slot, back);
          m.matrix.copy(back);
          m.name = `heave/${def.id}/part`;
          meshes.push({ mesh: m, ranges: data.ranges, index: data.index.slice() });
          this.pieces[i].add(m);
          for (const o of [m, ...(this.breaking[i]?.parts ?? []).flatMap((g) => g.children.filter((c) => c.userData.of === m))]) o.layers.enable(Layer.roof);
        };
        part.solid.forEach((d) => add(d, solid));
        part.glass.forEach((d, k) => { add(d, glass, part.slots[k]); meshes[meshes.length - 1].mesh.castShadow = false; for (const g of this.breaking[i]?.parts ?? []) for (const o of g.children) if (o.userData.of === meshes[meshes.length - 1].mesh) o.castShadow = false; });
        this.parts[i] = { meshes, specs: part.specs, away: false, drawn: false, lent: false, lost: [] };
        // The parade makes its own stand-ins. Cloning here also serializes the parent mesh in userData.of.
        for (const { mesh: m } of meshes) { m.geometry.userData.warmGeometry = true; render.prepare(m); }
        for (const g of this.breaking[i]?.parts ?? []) render.prepare(g);
        this.waiting--;
      });
    });
    clearsLens(things());
    city.moving((material) => {
      // What lies about goes from before him as a whole, the pieces only where he is.
      const small = material.clone(); small.userData = material.userData;
      looksPast(small, false, true);
      looksPast(material, ctx.level?.mission.id === '05-still-water');
      for (const def of course.def.pieces!) {
        const sparse = ctx.tier === 'low' && def.id === 'room' && ctx.level?.mission.id === '05-still-water';
        const m = new T.Group(), data = drawPiece(sparse ? { ...def, dress: def.dress?.filter((d) => d.model !== 'bulbs' && d.model !== 'photographs') } : def);
        m.matrixAutoUpdate = false;
        m.name = 'heave/' + def.id;
        this.pieces.push(m);
        const at = breaksUp(def);
        this.breaking.push(at && { at, whole: [], struck: [], shed: 0, parts: Array.from({ length: at.cuts.length + 1 }, () => { const g = new T.Group(); g.matrixAutoUpdate = g.visible = false; m.add(g); return g; }) });
        if (data.index.length) {
          const shape = this.cut(this.pieces.length - 1, data, material)[0];
          if (def.late || def.from) shape.geometry.userData.warmGeometry = true;
          m.add(shape);
        }
        if (at) drawBreaks(def, at).forEach((d, k) => {
          if (!d.index.length) return;
          const edge = mesh(d, material);
          floorShadow(edge);
          edge.geometry.userData.warmGeometry = true;
          this.breaking[this.pieces.length - 1]!.parts[k].add(edge);
        });
        // Four walls and a lid make an air pocket. Attach its skin to the same course pose.
        if (def.id === 'boxes' && ctx.level?.mission.id === '05-still-water' && ctx.tier !== 'low') {
          const lids = def.blocks.filter((block) => block.half[1] < 0.1);
          for (const [i, name] of (['tinLamp', 'tinPrompt', 'tinStage'] as const).entries()) {
            const [x, , z] = lids[i].at, skin = build(name);
            skin.position.set(x, 0, z);
            m.add(skin);
            render.prepare(skin.clone());
          }
        }
        this.group.add(m);
        this.things.push((def.loose ?? []).map((l) => {
          // The bandstand prop collides with every table and chair. Low keeps their outlines.
          const model = sparse && l.model === 'party' ? 'bareTable' : sparse && l.model.startsWith('stacked/') ? 'chairPile' : l.model;
          const thing = mesh(drawLoose({ model, at: l.at }), small), r = dice(l.model + l.at);
          this.group.add(thing);
          return { mesh: thing, spin: [r() * 5 - 2.5, r() * 3 - 1.5, r() * 5 - 2.5] };
        }));
        const loose = this.things[this.things.length - 1];
        // Keep separate culling for large set pieces and sparse props.
        if (loose.length >= 8 && !isLean(ctx) && loose.every(t => t.mesh.geometry.attributes.position.count <= 512)) {
          this.looseShadows.push(looseShadow(loose.map(t => t.mesh), this.group));
        }
        const own = (model: string) => mesh(drawLoose({ model, at: [0, 0, 0] }), material);
        this.litter.push(def.blocks.flatMap((b, n) => (b.litter ? [new Litter(b, dice(def.id + n), own, this.group)] : [])));
        this.signs.push((def.signs ?? []).map((w) => new Sign(w, own, material, m, dice(def.id + w.t))));
        this.swings.push((def.swings ?? []).map((w) => new Swing(w, own(w.model), this.group)));
      }
      // Include loose props and litter that are still hidden in their rest pose.
      render.prepare(this.group);
    });
  }
  /** The mesh of a piece as it is, and the same in parts for the moment in which it breaks: they share their vertices, and only one of the two is drawn. */
  private cut(i: number, data: MeshData, material: T.Material, slot?: Uint16Array, back?: T.Matrix4): [T.Mesh, MeshData] {
    const b = this.breaking[i];
    if (!b) { const m = mesh(data, material, slot); floorShadow(m); return [m, data]; }
    const v = new T.Vector3(), cut = split(data, b.parts.length, (p) => (back ? partOf(b.at, v.set(...p).applyMatrix4(back).toArray()) : partOf(b.at, p)));
    let slots = slot;
    if (slot) { slots = new Uint16Array(slot.length + cut.from.length * 2); slots.set(slot); cut.from.forEach((o, n) => { slots![slot.length + n * 2] = slot[o * 2]; slots![slot.length + n * 2 + 1] = slot[o * 2 + 1]; }); }
    const m = mesh(cut.data, material, slots);
    floorShadow(m);
    b.whole.push(m);
    m.userData = { old: data.position.length / 3, from: cut.from };
    cut.parts.forEach((index, k) => {
      if (!index.length) return;
      const g = new T.BufferGeometry();
      for (const [name, a] of Object.entries(m.geometry.attributes)) g.setAttribute(name, a);
      // The pieces share vertices, but each has its own index. Keep the immutable cut for checkpoint repair.
      g.userData.warmGeometry = true;
      g.setIndex(new T.BufferAttribute(back ? index.slice() : index, 1));
      floorBounds(g);
      const part = new T.Mesh(g, material);
      part.castShadow = part.receiveShadow = true; part.matrixAutoUpdate = false;
      floorShadow(part);
      if (back) { part.matrix.copy(back); part.userData.original = index; }
      part.userData.of = m;
      b.parts[k].add(part);
    });
    return [m, cut.data];
  }
  /** It strikes: it breaks across, the part that struck first gives first, and out of every break come blocks, then dust, then crumbs. */
  private land(i: number, clock: number, ctx: ClientContext) {
    const b = this.breaking[i], course = this.course!;
    if (!b) return;
    // Back to a checkpoint: it is whole again.
    if (b.struck.length && (clock < b.struck[0].blow.hit || !course.state.starts[i])) { b.struck = []; b.shed = 0; }
    for (const blow of course.state.starts[i] ? breaks(blowsOf(course, i)) : []) {
      if (blow.hit > clock || b.struck.some((o) => o.blow.hit >= blow.hit)) continue;
      const end = course.poseAt(i, blow.rest + 5400), now = course.poseAt(i, blow.hit);
      // Only where it comes to lie. At a jolt on the way people are on it, and cracks that open and shut look like a fault.
      if (Math.hypot(...end.p.map((v, n) => v - now.p[n])) > 2.5 || Math.hypot(...end.r.map((v, n) => v - now.r[n])) > 0.7) continue;
      const s: Struck = { blow, own: blow.own, down: downIn(now) };
      s.room = roomUnder(b.at, s, course.def.pieces![i].blocks, end, (x, z, y) => ctx.world.floorBelow?.(x, z, y, true) ?? -Infinity);
      b.struck.push(s);
      b.shed = 0;
    }
    const last = b.struck[b.struck.length - 1], now = lies(b.at, b.struck, clock);
    for (const m of b.whole) m.visible = !now;
    b.parts.forEach((g, k) => {
      g.visible = !!now;
      if (!now) return;
      const { axis, angle, pivot, move } = now[k], v = new T.Vector3(...axis);
      g.matrix.makeRotationAxis(v.lengthSq() ? v : v.set(0, 1, 0), angle);
      v.set(...pivot).applyMatrix4(g.matrix);
      g.matrix.setPosition(pivot[0] - v.x + move[0], pivot[1] - v.y + move[1], pivot[2] - v.z + move[2]);
    });
    if (!last || clock - last.blow.hit > 60) return;
    const { blow } = last, late = order(b.at, last.own), surface = course.def.pieces![i].blocks[0]?.surface;
    b.at.cuts.forEach((u, k) => {
      const from = Math.max(late[k], late[k + 1]), stage = b.shed >> (k * 2) & 3, age = clock - blow.hit - from;
      if (age < 0 || stage > 1 || (stage === 1 && age < 16)) return;
      b.shed += 1 << (k * 2);
      const own: Vec3 = [blow.own[0], blow.own[1], blow.own[2]]; own[b.at.axis] = u;
      const at = toWorld(course.poseAt(i, clock), own), r = dice(course.def.pieces![i].id + k + blow.hit);
      // First what is heavy. Half a second later what had still been hanging there.
      if (!stage && surface !== 'metal' && surface !== 'wood') city.rubble(lumps(at, r), (blow.hit + k) >>> 0, [0, -1, 0], false);
      shed({ type: 'heave', piece: course.def.pieces![i].id, what: 'crack', position: at, energy: blow.force * (stage ? 0.35 : 0.7), seed: (blow.hit * 7 + k + stage * 31) >>> 0 } as Heave, ctx);
    });
    // Struck, and no cue of the author said so: then it still needs its dust and its shake.
    const id = course.def.pieces![i].id;
    if (clock - blow.hit < 12 && clock - blow.hit > 5 && !((this.heardAt.get(id) ?? -99) > blow.hit - 20)) {
      this.heardAt.set(id, clock);
      shed({ type: 'heave', piece: id, what: 'hit', position: blow.at, energy: blow.force, seed: blow.hit } as Heave, ctx);
      if (ctx.local) ctx.local.shake(Math.min(1, (blow.force * 1.6) / (1 + Math.hypot(...blow.at.map((v, n) => v - ctx.local!.position[n])) / 14)));
    }
  }
  events(events: readonly SimEvent[], ctx: ClientContext) {
    for (const e of events) {
      if (e.type === 'mission' && e.phase === 'dust/wave') {
        this.wave.begin(ctx);
        for (const w of this.swings.flat()) w.push();
      }
      if (e.type === 'mission' && e.phase === 'restore') this.wave.end();
      if (e.type !== 'heave') continue;
      if (e.what === 'hit' || e.what === 'break') this.heardAt.set(e.piece, this.course ? drawnAt(ctx, this.course) : 0);
      // A little dust means a short burst. The standing clouds of a full hit would fill a room.
      if (e.dust !== 0) shed(e.dust === undefined ? e : { ...e, energy: e.dust, what: e.dust < 0.25 && e.what !== 'creak' ? 'crack' : e.what }, ctx);
      const me = ctx.local;
      if (me && e.what !== 'creak') {
        const i = this.course?.piece(e.piece) ?? -1, under = i >= 0 && this.course!.under(me.state.position, this.course!.now) === i;
        // On it, one feels it in the knees wherever it was hit.
        me.shake(Math.min(1, e.energy * (under ? 1.1 : 1.6 / (1 + Math.hypot(...e.position.map((v, n) => v - me.position[n])) / 14))));
      }
      if (e.what === 'break') this.shatter(e);
    }
  }
  private shatter(e: Heave) {
    const course = this.course!, i = course.piece(e.piece), pose = course.pose(i), yaw = Math.atan2(pose.r[6], pose.r[8]), specs: PanelSpec[] = [];
    const part = this.parts[i];
    if (part) specs.push(...part.specs.map((s) => ({ ...moved(s, course.pose(i), course.poseAt(i, 0.5)), ...(course.def.pieces![i].light && s.build !== 'glass' && { build: 'trussShingle' as const, mass: 60 }) })));
    for (const b of course.def.pieces![i].blocks) {
      if (b.look === 'none') continue;
      specs.push(...broken(b, pose, yaw));
    }
    city.rubble(specs, e.seed, [0, -1, 0], e.dust !== 0);
  }
  /** False while parts of buildings are still being cut out. */
  get settled() {
    return this.waiting === 0;
  }
  /** Mask shot-out panels before the first draw. Keep the building until the
   * next update after a real draw. The lean renderer submits both sides together. */
  private hand(i: number, ctx: ClientContext, begun: boolean, gone: boolean) {
    const course = this.course!, part = this.parts[i], { building } = course.def.pieces![i].from!, panels = course.taken[i];
    if (!part) return;
    // Some blows strip the original facing off, exposing the moving blocks.
    // In that case no borrowed mesh should wait for a first draw.
    const replace = course.def.pieces![i].from!.replace;
    const lent = begun && (replace || gone || part.drawn || isLean(ctx));
    if (part.lent !== lent) {
      city.lend(building, panels, lent);
      part.lent = lent;
      for (const { mesh } of part.meshes) mesh.userData.resetMotion = false;
    }
    if (part.away === begun) return;
    part.away = begun;
    part.drawn = false;
    for (const { mesh } of part.meshes) mesh.visible = begun && !replace;
    if (begun && !lent) {
      // All opaque panels of a piece share one material. For a glass-only
      // piece wait for its glass instead. Submit even an offscreen first pose:
      // the standing wall may be in view when its moving replacement is not.
      for (const { mesh } of part.meshes) mesh.userData.resetMotion = true;
      const mesh = part.meshes[0]?.mesh;
      if (!mesh) part.drawn = true;
      else {
        let before = 0;
        mesh.frustumCulled = false;
        mesh.onBeforeRender = () => { before = ctx.renderer.info.render.drawCalls; };
        mesh.onAfterRender = (_renderer, _scene, camera) => {
          // Three calls this even when Forge skipped a pending pipeline.
          if (camera !== ctx.camera || ctx.renderer.info.render.drawCalls === before) return;
          part.drawn = true;
          mesh.frustumCulled = true;
          mesh.onBeforeRender = T.Object3D.prototype.onBeforeRender;
          mesh.onAfterRender = T.Object3D.prototype.onAfterRender;
        };
      }
    }
    const world = ctx.level!.world, base = world.panelBase(building) ?? 0;
    // What had been shot away before does not come back with the piece.
    if (begun) part.lost = panels.filter((p) => world.hp[base + p] === 0);
    const { lost } = part;
    if (!lost.length) return;
    for (const { mesh: m, ranges, index } of part.meshes) {
      changePanels(m.geometry.index!, ranges, index, lost, begun);
      // Keep the landing code's original-corner rule for triangles added by split().
      const breaking = this.breaking[i];
      if (!breaking) continue;
      const away = new Set<number>();
      for (const p of lost) for (let n = 0; n < ranges[p * 2 + 1]; n++) away.add(index[ranges[p * 2] + n]);
      if (!away.size) continue;
      const { old, from } = m.userData as { old: number; from: number[] };
      for (const g of breaking.parts) for (const o of g.children as T.Mesh[]) {
        if (o.userData.of === m) changeFragments(o.geometry.index!, o.userData.original, old, from, away, begun);
      }
    }
    if (!begun) lost.length = 0;
  }
  // The collapsed building can sit untouched for minutes. Keep the
  // large solid panels in the static shadow maps while their transform
  // holds. They still use dynamic lighting.
  private shadows(part: Taken, piece: T.Group, stopped: boolean, dt: number) {
    const still = stopped && piece.visible && part.drawn;
    if (!still || !part.still?.equals(piece.matrix)) {
      part.held = 0;
      if (still) (part.still ??= new T.Matrix4()).copy(piece.matrix);
    } else part.held = (part.held ?? 0) + dt;
    let changed = false;
    for (const { mesh } of part.meshes) {
      if (!mesh.castShadow) continue;
      const layer = mesh.visible && (part.held ?? 0) >= 0.3 ? Layer.settled : Layer.dynamic;
      if (!mesh.layers.isEnabled(layer)) { toLayer(mesh, layer); changed = true; }
    }
    if (changed) { render.sun?.changed(); render.lampShadow?.changed(); }
  }
  /**
   * How much of the sky a wall sees is read from the map of heights (Cover in render/shadows.ts). A house that had just begun to move was no longer in
   * it: from one picture to the next its own front stood in the open, half as bright again. So what was taken from a house goes along in that map,
   * ten times a second while it moves and once more when it has come to rest or is gone.
   */
  private roofs(part: Taken, piece: T.Group, breaks: boolean, dt: number) {
    const shown = piece.visible && part.lent, r = (part.roof ??= { matrix: new T.Matrix4(), shown: false, box: new T.Box3(), late: 0 });
    r.late += dt;
    if (!shown && !r.shown) return;
    const moved = breaks || piece.matrix.elements.some((v, n) => Math.abs(v - r.matrix.elements[n]) > (n < 12 ? 0.002 : 0.05));
    if (shown === r.shown && (!moved || r.late < 0.1)) return;
    const box = r.box.clone();
    r.matrix.copy(piece.matrix); r.shown = shown; r.late = 0; r.box.makeEmpty();
    if (shown) for (const { mesh: m } of part.meshes) {
      r.box.union(m.geometry.boundingSphere!.getBoundingBox(this.roofBox).applyMatrix4(m.matrix).applyMatrix4(piece.matrix));
    }
    render.groundChanged(box.union(r.box));
  }
  update(dt: number, ctx: ClientContext) {
    const { course } = this;
    if (!course || !this.pieces.length || !ctx.snapshot) return;
    this.group.visible = true;
    look(ctx.camera, ctx.local && ctx.local.state.health > 0 ? ctx.local.state.position : null, !!ctx.local && (!!ctx.local.state.floored || ctx.local.state.stance === 'dive' || ctx.local.state.stance === 'downed'));
    // The newest state, which also moves this player's feet. But a piece leaves the picture with the snapshot whose event brings its rubble.
    const { state } = course, gone = (ctx.snapshot.course ?? state).gone;
    // The simulation's own clock. In solo and for this player it runs with the prediction.
    const clock = drawnAt(ctx, course);
    let shaken = 0;
    this.pieces.forEach((piece, i) => {
      const { from, late, stands } = course.def.pieces![i], start = state.starts[i];
      // A predicted integer tick may be followed by the preceding fraction when
      // the snapshot arrives. Returning panels needs a rebuild, not a frame.
      const begun = (!from && !late) || (start > 0 && (clock >= start || (this.started[i] === start && clock > start - 1)));
      this.started[i] = begun ? start : 0;
      if (from) this.hand(i, ctx, begun, gone.includes(i));
      if (from && riders.length) for (const r of riders) {
        if (r.building !== from.building || !course.taken[i]?.includes(r.panel) || r.mesh.parent === (begun ? piece : r.home)) continue;
        r.mesh.matrixAutoUpdate = false;
        r.mesh.matrix.copy(r.rest);
        if (begun) r.mesh.matrix.premultiply(place(new T.Matrix4(), course.poseAt(i, 0.5)).invert());
        (begun ? piece : r.home)?.add(r.mesh);
      }
      // Until its meshes are here the building keeps standing for the eye.
      piece.visible = (begun || !!stands && near(course.poseAt(i, clock).p, ctx.camera.position)) && !gone.includes(i);
      if (begun ? piece.visible : this.breaking[i]?.struck.length) this.land(i, clock, ctx);
      // A late join can already be drawing landing fragments instead of the whole.
      if (from && this.breaking[i]?.parts.some(g => g.visible) && this.parts[i]) this.parts[i]!.drawn = true;
      if (stands && !begun) for (const { mesh: m } of this.parts[i]?.meshes ?? []) m.visible = false;
      const things = this.things[i], age = course.age(i, clock);
      place(piece.matrix, course.poseAt(i, clock));
      const moving = course.moving(i, Math.floor(clock));
      const borrowed = this.parts[i];
      if (borrowed && !isLean(ctx)) {
        this.shadows(borrowed, piece, begun && !moving, dt);
        const struck = this.breaking[i]?.struck.at(-1);
        this.roofs(borrowed, piece, !!struck && clock - struck.blow.hit < 90, dt);
      }
      // The unbroken panels above are hidden after impact. Their children
      // share vertices but have separate indices and settle at different times.
      const broken = this.breaking[i];
      if (broken && !isLean(ctx)) for (const group of broken.parts) {
        const shown = piece.visible && group.visible;
        if (shown) this.parentPose.multiplyMatrices(piece.matrix, group.matrix);
        for (const o of group.children) {
          if (!o.castShadow) continue;
          if (shown) this.fragmentPose.multiplyMatrices(this.parentPose, o.matrix);
          this.fragments.update(o as T.Mesh, dt, this.fragmentPose, shown);
        }
      }
      if (moving && piece.visible) {
        const was = course.poseAt(i, clock - 1), now = course.poseAt(i, clock), far = Math.hypot(...now.p.map((v, n) => v - ctx.camera.position.getComponent(n)));
        shaken = Math.max(shaken, (Math.hypot(...now.r.map((v, n) => v - was.r[n])) * 14 + Math.hypot(...now.p.map((v, n) => v - was.p[n]))) / (1 + far / 30));
      }
      const def = course.def.pieces![i], pose = course.poseAt(i, clock);
      for (const l of this.litter[i]) l.update(dt, piece.matrix, pose, age > 0, piece.visible, this.wave.wind(ctx), ctx.world, (seconds) => course.poseAt(i, clock + seconds * TICK_RATE));
      for (const w of this.signs[i]) w.update(dt, age, pose, piece.visible, ctx);
      for (const w of this.swings[i]) w.update(dt, pose, piece.visible, ctx.camera.position);
      if (piece.visible && age > 0) for (const jet of def.jets ?? []) if (age > jet.t && age < jet.t + (jet.lasts ?? 60)) spray(jet.at, jet.dir, pose, ctx, dt);
      if (def.blows && age > 0 && piece.visible) this.presses.update(i, def.blows, age, pose, ctx);
      if (def.fronts && age > 0) this.gusts.update(course, i, def.fronts, age, ctx, () => this.wave.begin(ctx, true));
      if (!things.length) return;
      const spots = course.loose(i, Math.floor(clock)), next = course.loose(i, Math.floor(clock) + 1), k = clock - Math.floor(clock);
      things.forEach((thing, n) => {
        const s = spots[n], def = course.def.pieces![i].loose![n];
        if (s.off) {
          // Over the edge: it falls on, turning, from where it left, and comes down on the ground. It keeps the speed of its floor, and never falls slower than that.
          const { off } = s, t = Math.max(0, (clock - off) / TICK_RATE), key = i + '/' + n;
          let fall = this.falls.get(key);
          if (fall?.off !== off || (fall.way.t < t - fall.late - 0.5 && Math.floor(clock) % 15 === n % 15 && !holds(fall.way, ctx.world))) {
            // Its floor has gone from under it: straight down from there.
            const again = fall?.off === off, late = again ? t : 0, pose = course.pose(i, off), { r } = pose, from = again ? fall!.way.at : toWorld(pose, s.at), was = toWorld(course.pose(i, off - 1), s.at);
            const own = again ? [0, 0, 0] : [0, 1, 2].map((v) => (from[v] - was[v]) * TICK_RATE + r[v] * s.vx + r[6 + v] * s.vz);
            const go = (u: number): Vec3 => [from[0] + own[0] * u, Math.min(from[1] + own[1] * u - 4.9 * u * u, again ? Infinity : toWorld(course.poseAt(i, off + u * TICK_RATE), s.at)[1]), from[2] + own[2] * u];
            this.falls.set(key, (fall = { off, late, go, way: way(go, ctx.world) }));
          }
          const u = t - fall.late, lies = u - fall.way.t, turned = Math.min(u, fall.way.t);
          thing.mesh.visible = fall.way.t < Infinity || u < 9;
          this.q.setFromEuler(this.euler.set(rests(thing.spin[0] * turned, lies, false), (def.yaw ?? 0) + thing.spin[1] * turned, rests(thing.spin[2] * turned, lies, false)));
          thing.mesh.matrix.compose(new T.Vector3(...on(fall.way, fall.go, u)), this.q, new T.Vector3(1, 1, 1));
          return;
        }
        thing.mesh.visible = piece.visible;
        const b = next[n], turn = age > 0 ? Math.hypot(s.vx, s.vz) * 0.12 * thing.spin[1] : 0;
        this.m.makeRotationY((def.yaw ?? 0) + turn).setPosition(s.at[0] + (b.at[0] - s.at[0]) * k, s.at[1], s.at[2] + (b.at[2] - s.at[2]) * k);
        thing.mesh.matrix.multiplyMatrices(piece.matrix, this.m);
      });
    });
    for (const update of this.looseShadows) update();
    stir(shaken > 0.0004, dt);
    this.wave.update(dt, ctx);
    // Ground that moves is felt all the time, not only when it breaks.
    this.rumble += (Math.min(0.42, shaken * 2.2) - this.rumble) * Math.min(1, dt * 6);
    if (this.rumble > 0.02) ctx.local?.shake(this.rumble * dt * 5);
  }
}
