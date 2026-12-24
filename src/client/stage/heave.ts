import * as T from 'three/webgpu';
import type { Course, Pose } from '../../shared/course.ts';
import { toLocal, toWorld } from '../../shared/course.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import { TICK_RATE } from '../../shared/constants.ts';
import type { ClientContext } from '../core/context.ts';
import { combatFor } from '../combat/index.ts';
import { render } from '../render/api.ts';
import { TILE } from '../combat/particles.ts';
import { city } from '../world/buildings/api.ts';
import type { PanelSpec } from '../world/buildings/chunks.ts';
import { hex, layerOf, type MeshData } from '../world/buildings/mesh.ts';
import { dice, drawLoose, drawPiece } from './heave-look.ts';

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

/** Dust, chips and a jolt, until the combat module does this better. */
export function impact(e: Heave, ctx: ClientContext) {
  const fx = combatFor(ctx)?.fx, r = dice(String(e.seed)), force = e.energy * (e.what === 'creak' ? 0.35 : 1);
  if (!fx) return;
  const count = Math.round((e.what === 'hit' || e.what === 'break' ? 90 : 34) * (0.3 + force));
  for (let i = 0; i < count; i++) {
    const a = r() * 6.283, reach = r() * (1 + force * 7), at: Vec3 = [e.position[0] + Math.cos(a) * reach, e.position[1] + (r() - 0.3) * (0.4 + force * 2), e.position[2] + Math.sin(a) * reach];
    const p = fx.particles.emit(TILE.smoke, at, [0xb3a996, 0x9c9384, 0xc4bba8][i % 3], 0.5 + force * 2.6 * r(), 2.5 + r() * (2 + force * 6), 0.85, 0, r() * 0.35);
    p.vel.set(Math.cos(a) * (1 + force * 6) * r(), e.what === 'creak' ? -0.6 : 0.4 + r() * 2.4 * force, Math.sin(a) * (1 + force * 6) * r());
    p.growth = 1 + force * 4.5;
    p.drag = 1.7;
    p.gravity = e.what === 'creak' ? 1.2 : 0.35;
  }
  if (e.what !== 'creak') for (let i = 0; i < 2 + force * 5; i++) fx.debris.burst([e.position[0] + (r() - 0.5) * 3, e.position[1] + 0.3, e.position[2] + (r() - 0.5) * 3], [(r() - 0.5) * 5, 2 + r() * 4, (r() - 0.5) * 5], 'concrete', (e.seed + i * 977) >>> 0, 14, 0.05 + 0.1 * force);
}

/** A panel of a building where the piece has carried it. Rubble knows no roll, and nobody misses it. */
function moved(s: PanelSpec, now: Pose, rest: Pose): PanelSpec {
  const turn = (r: number[], [x, y, z]: Vec3): Vec3 => [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];
  const front = turn(now.r, toLocal({ r: rest.r, p: [0, 0, 0] }, [Math.sin(s.yaw) * Math.cos(s.pitch), -Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch)]));
  return { ...s, center: toWorld(now, toLocal(rest, s.center)), yaw: Math.atan2(front[0], front[2]), pitch: Math.asin(Math.max(-1, Math.min(1, -front[1]))) };
}
interface Thing { mesh: T.Mesh; spin: Vec3 }
interface Taken { meshes: { mesh: T.Mesh; ranges: Uint32Array; index: Uint32Array }[]; specs: PanelSpec[]; away: boolean }
export class Heaving {
  private readonly group = new T.Group();
  private course: Course | null = null;
  /** One group per piece, moved by its pose. Its own blocks are inside, and what it took from a building. */
  private pieces: T.Group[] = [];
  private parts: (Taken | null)[] = [];
  /** Parts of buildings still being cut out. */
  private waiting = 0;
  private things: Thing[][] = [];
  private readonly m = new T.Matrix4();
  private readonly q = new T.Quaternion();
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
        this.parts[i] = { meshes, specs: part.specs, away: false };
        // Compiled and sent to the graphics chip now, not in the moment it falls.
        for (const { mesh: m } of meshes) render.prepare(m.clone());
        this.waiting--;
      });
    });
    city.moving((material) => {
      for (const def of course.def.pieces!) {
        const m = new T.Group(), data = drawPiece(def);
        m.matrixAutoUpdate = false;
        m.name = 'heave/' + def.id;
        if (data.index.length) m.add(mesh(data, material));
        this.pieces.push(m);
        this.group.add(m);
        this.things.push((def.loose ?? []).map((l) => {
          const thing = mesh(drawLoose(l), material), r = dice(l.model + l.at);
          this.group.add(thing);
          return { mesh: thing, spin: [r() * 5 - 2.5, r() * 3 - 1.5, r() * 5 - 2.5] };
        }));
      }
    });
  }
  events(events: readonly SimEvent[], ctx: ClientContext) {
    for (const e of events) {
      if (e.type !== 'heave') continue;
      impact(e, ctx);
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
    const side = { layer: layerOf('concreteBroken'), tint: hex('#9b958a') };
    const part = this.parts[i];
    if (part) specs.push(...part.specs.map((s) => moved(s, course.pose(i), course.poseAt(i, 0.5))));
    for (const b of course.def.pieces![i].blocks) {
      if (b.look === 'none') continue;
      // In parts the size of a wall panel, which is what the rubble is made for.
      const n = b.half.map((h) => Math.min(4, Math.max(1, Math.round(h / 1.6)))), half = b.half.map((h, k) => h / n[k]) as Vec3;
      for (let x = 0; x < n[0]; x++) for (let y = 0; y < n[1]; y++) for (let z = 0; z < n[2]; z++) {
        const center = toWorld(pose, [b.at[0] + (2 * x + 1 - n[0]) * half[0], b.at[1] + (2 * y + 1 - n[1]) * half[1], b.at[2] + (2 * z + 1 - n[2]) * half[2]]);
        specs.push({ build: 'concrete', kind: half[1] < half[2] ? 'floor' : 'wall', center, half, yaw, pitch: 0, mass: 900, outline: null, opening: null, outer: side, inner: side, slabs: [] });
      }
    }
    city.rubble(specs, e.seed, [0, -1, 0]);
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
    const lost = begun ? panels.filter((p) => world.hp[base + p] === 0) : [];
    for (const { mesh: m, ranges, index } of part.meshes) {
      const now = m.geometry.index!;
      (now.array as Uint32Array).set(index);
      for (const p of lost) (now.array as Uint32Array).fill(0, ranges[p * 2], ranges[p * 2] + ranges[p * 2 + 1]);
      now.needsUpdate = true;
    }
  }
  update(dt: number, ctx: ClientContext) {
    const { course } = this;
    if (!course || !this.pieces.length || !ctx.snapshot) return;
    const state = ctx.snapshot.course ?? course.state;
    // The simulation's own clock. In solo and for this player it runs with the prediction.
    const clock = (ctx.local?.state.clock ?? ctx.snapshot.players[0]?.clock ?? course.now) - 1 + ctx.alpha, kept = course.state;
    course.state = state;
    let shaken = 0;
    this.pieces.forEach((piece, i) => {
      const { from } = course.def.pieces![i], begun = !from || (state.starts[i] > 0 && clock >= state.starts[i]);
      if (from) this.hand(i, ctx, begun);
      // Until its meshes are here the building keeps standing for the eye.
      piece.visible = begun && !state.gone.includes(i);
      const things = this.things[i], age = course.age(i, clock);
      place(piece.matrix, course.poseAt(i, clock));
      if (course.moving(i, Math.floor(clock)) && piece.visible) {
        const was = course.poseAt(i, clock - 1), now = course.poseAt(i, clock), far = Math.hypot(...now.p.map((v, n) => v - ctx.camera.position.getComponent(n)));
        shaken = Math.max(shaken, (Math.hypot(...now.r.map((v, n) => v - was.r[n])) * 14 + Math.hypot(...now.p.map((v, n) => v - was.p[n]))) / (1 + far / 30));
      }
      if (!things.length) return;
      const spots = course.loose(i, Math.floor(clock)), next = course.loose(i, Math.floor(clock) + 1), k = clock - Math.floor(clock);
      things.forEach((thing, n) => {
        const s = spots[n], def = course.def.pieces![i].loose![n];
        if (s.off) {
          // Over the edge: it falls on, turning, from where it left.
          const t = Math.max(0, (clock - s.off) / TICK_RATE), pose = course.pose(i, s.off), at = toWorld(pose, s.at), { r } = pose;
          const x = at[0] + (r[0] * s.vx + r[6] * s.vz) * t, y = at[1] - 4.9 * t * t, z = at[2] + (r[2] * s.vx + r[8] * s.vz) * t;
          thing.mesh.visible = t < 6;
          this.q.setFromEuler(this.euler.set(thing.spin[0] * t, (def.yaw ?? 0) + thing.spin[1] * t, thing.spin[2] * t));
          thing.mesh.matrix.compose(new T.Vector3(x, y, z), this.q, new T.Vector3(1, 1, 1));
          return;
        }
        thing.mesh.visible = piece.visible;
        const b = next[n], turn = age > 0 ? Math.hypot(s.vx, s.vz) * 0.12 * thing.spin[1] : 0;
        this.m.makeRotationY((def.yaw ?? 0) + turn).setPosition(s.at[0] + (b.at[0] - s.at[0]) * k, s.at[1], s.at[2] + (b.at[2] - s.at[2]) * k);
        thing.mesh.matrix.multiplyMatrices(piece.matrix, this.m);
      });
    });
    course.state = kept;
    // Ground that moves is felt all the time, not only when it breaks.
    this.rumble += (Math.min(0.42, shaken * 2.2) - this.rumble) * Math.min(1, dt * 6);
    if (this.rumble > 0.02) ctx.local?.shake(this.rumble * dt * 5);
  }
}
