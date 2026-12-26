import * as T from 'three/webgpu';
import type { Course, Pose } from '../../shared/course.ts';
import { toLocal, toWorld } from '../../shared/course.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import { TICK_RATE } from '../../shared/constants.ts';
import type { ClientContext } from '../core/context.ts';
import { combatFor } from '../combat/index.ts';
import { render } from '../render/api.ts';
import { heave as shed } from '../combat/heave.ts';
import { TILE } from '../combat/particles.ts';
import { city } from '../world/buildings/api.ts';
import { changePanels } from './heave-panels.ts';
import { drawnAt } from '../world/buildings/carry.ts';
import type { PanelSpec } from '../world/buildings/chunks.ts';
import type { MeshData } from '../world/buildings/mesh.ts';
import { dice, drawLoose, drawPiece } from './heave-look.ts';
import { Gusts } from './heave-gust.ts';
import { Presses } from './heave-press.ts';
import { clearsLens, look, looksPast, stir } from './heave-view.ts';
import { holds, on, rests, way, type Way } from './fall.ts';
import { material as things } from './things/material.ts';
import { broken, DustWave, Litter, Sign, Swing } from './heave-things.ts';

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
  g.computeBoundingSphere();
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
interface Thing { mesh: T.Mesh; spin: Vec3 }
interface Taken { meshes: { mesh: T.Mesh; ranges: Uint32Array; index: Uint32Array }[]; specs: PanelSpec[]; away: boolean; lost: number[] }
export class Heaving {
  private readonly group = new T.Group();
  private course: Course | null = null;
  /** One group per piece, moved by its pose. Its own blocks are inside, and what it took from a building. */
  private pieces: T.Group[] = [];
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
  private readonly m = new T.Matrix4();
  private readonly q = new T.Quaternion();
  /** What has gone over an edge, by piece and thing: since when, and its way down (fall.ts). */
  private falls = new Map<string, { off: number; late: number; go: (t: number) => Vec3; way: Way }>();
  private readonly euler = new T.Euler();
  private rumble = 0;

  init(ctx: ClientContext) {
    const course = (this.course = ctx.level?.world.course ?? null);
    if (!course?.def.pieces?.length) return;
    this.group.name = 'Heaving';
    ctx.scene.add(this.group);
    course.def.pieces.forEach((def, i) => {
      this.parts.push(null);
      if (!def.from || !course.taken[i]?.length) return;
      this.waiting++;
      city.part(def.from.building, course.taken[i], (part, solid, glass) => {
        const back = place(new T.Matrix4(), course.poseAt(i, 0.5)).invert(), meshes: Taken['meshes'] = [];
        const add = (data: MeshData, material: T.Material, slot?: Uint16Array) => {
          const m = mesh(data, material, slot);
          m.matrix.copy(back);
          m.name = `heave/${def.id}/part`;
          meshes.push({ mesh: m, ranges: data.ranges, index: data.index.slice() });
          this.pieces[i].add(m);
        };
        part.solid.forEach((d) => add(d, solid));
        part.glass.forEach((d, k) => { add(d, glass, part.slots[k]); meshes[meshes.length - 1].mesh.castShadow = false; });
        this.parts[i] = { meshes, specs: part.specs, away: false, lost: [] };
        // Compiled and sent to the graphics chip now, not in the moment it falls.
        for (const { mesh: m } of meshes) {
          // Several pieces share a shader, but each needs its own buffers on the chip.
          m.geometry.userData.warmGeometry = true;
          render.prepare(m.clone());
        }
        this.waiting--;
      });
    });
    clearsLens(things());
    city.moving((material) => {
      looksPast(material);
      for (const def of course.def.pieces!) {
        const m = new T.Group(), data = drawPiece(def);
        m.matrixAutoUpdate = false;
        m.name = 'heave/' + def.id;
        if (data.index.length) {
          const shape = mesh(data, material);
          if (def.late || def.from) shape.geometry.userData.warmGeometry = true;
          m.add(shape);
        }
        this.pieces.push(m);
        this.group.add(m);
        this.things.push((def.loose ?? []).map((l) => {
          const thing = mesh(drawLoose(l), material), r = dice(l.model + l.at);
          this.group.add(thing);
          return { mesh: thing, spin: [r() * 5 - 2.5, r() * 3 - 1.5, r() * 5 - 2.5] };
        }));
        const own = (model: string) => mesh(drawLoose({ model, at: [0, 0, 0] }), material);
        this.litter.push(def.blocks.flatMap((b, n) => (b.litter ? [new Litter(b, dice(def.id + n), own, this.group)] : [])));
        this.signs.push((def.signs ?? []).map((w) => new Sign(w, own, material, m, dice(def.id + w.t))));
        this.swings.push((def.swings ?? []).map((w) => new Swing(w, own(w.model), this.group)));
      }
    });
  }
  events(events: readonly SimEvent[], ctx: ClientContext) {
    for (const e of events) {
      if (e.type === 'mission' && e.phase === 'dust/wave') {
        this.wave.begin(ctx);
        for (const w of this.swings.flat()) w.push();
      }
      if (e.type === 'mission' && e.phase === 'restore') this.wave.end();
      if (e.type !== 'heave') continue;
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
    if (part) specs.push(...part.specs.map((s) => moved(s, course.pose(i), course.poseAt(i, 0.5))));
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
  /** At the start of a piece its panels leave the building, in the same picture in which the piece appears. */
  private hand(i: number, ctx: ClientContext, begun: boolean) {
    const course = this.course!, part = this.parts[i], { building } = course.def.pieces![i].from!, panels = course.taken[i];
    if (!part || part.away === begun) return;
    part.away = begun;
    city.lend(building, panels, begun);
    const world = ctx.level!.world, base = world.panelBase(building) ?? 0;
    // What had been shot away before does not come back with the piece.
    if (begun) part.lost = panels.filter((p) => world.hp[base + p] === 0);
    for (const { mesh: m, ranges, index } of part.meshes) changePanels(m.geometry.index!, ranges, index, part.lost, begun);
    if (!begun) part.lost.length = 0;
  }
  update(dt: number, ctx: ClientContext) {
    const { course } = this;
    if (!course || !this.pieces.length || !ctx.snapshot) return;
    look(ctx.camera, ctx.local && ctx.local.state.health > 0 ? ctx.local.state.position : null);
    // The newest state, which also moves this player's feet. But a piece leaves the picture with the snapshot whose event brings its rubble.
    const { state } = course, gone = (ctx.snapshot.course ?? state).gone;
    // The simulation's own clock. In solo and for this player it runs with the prediction.
    const clock = drawnAt(ctx, course);
    let shaken = 0;
    this.pieces.forEach((piece, i) => {
      const { from, late } = course.def.pieces![i], begun = (!from && !late) || (state.starts[i] > 0 && clock >= state.starts[i]);
      if (from) this.hand(i, ctx, begun);
      if (from && riders.length) for (const r of riders) {
        if (r.building !== from.building || !course.taken[i]?.includes(r.panel) || r.mesh.parent === (begun ? piece : r.home)) continue;
        r.mesh.matrixAutoUpdate = false;
        r.mesh.matrix.copy(r.rest);
        if (begun) r.mesh.matrix.premultiply(place(new T.Matrix4(), course.poseAt(i, 0.5)).invert());
        (begun ? piece : r.home)?.add(r.mesh);
      }
      // Until its meshes are here the building keeps standing for the eye.
      piece.visible = begun && !gone.includes(i);
      const things = this.things[i], age = course.age(i, clock);
      place(piece.matrix, course.poseAt(i, clock));
      if (course.moving(i, Math.floor(clock)) && piece.visible) {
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
    stir(shaken > 0.0004, dt);
    this.wave.update(dt, ctx);
    // Ground that moves is felt all the time, not only when it breaks.
    this.rumble += (Math.min(0.42, shaken * 2.2) - this.rumble) * Math.min(1, dt * 6);
    if (this.rumble > 0.02) ctx.local?.shake(this.rumble * dt * 5);
  }
}
