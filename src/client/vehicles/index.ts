import type { SimEvent, Vec3, VehicleState } from '../../shared/types.ts';
import { isLean } from '../lean/wanted.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import { environment, render } from '../render/api.ts';
import { vehicles } from './api.ts';
import { Car, type Surroundings } from './car.ts';
import * as THREE from 'three/webgpu';
import { glassFloor, prepareWell } from './material.ts';
import { loadLibrary, type Library, type Model } from './library.ts';
import { Demo } from './demo.ts';
import { hurt } from './hurt.ts';
import { Impacts } from './impacts.ts';
import { Marks } from './marks.ts';
import type { ParkedFile } from '../../shared/parked.ts';
import { LEFT, loadParked, Parked, type Spot } from './parked.ts';
import { Pool } from './pool.ts';
import { boxed, Gone, HALF, INSIDE, struck, veils } from '../core/near.ts';
import { Puffs, type Blaze } from './puffs.ts';
import { SiegeTrain } from './siege.ts';
import { Belongings } from './belongings.ts';
import { parkedOn } from '../../sim/parking.ts';
import { Trail } from './trail.ts';

export interface VehiclesModule extends ClientModule { readonly cars: Map<number, Car>; /** A parked car by its row in parked.json. */ spot(id: number): Spot | undefined; report(): Record<string, number> }

export function create(): VehiclesModule {
  let belongings: Belongings, library: Library | null = null, pool: Pool, still: Pool, parked: Parked, impacts: Impacts, marks: Marks, stillMarks: Marks, puffs: Puffs, trail: Trail, file: ParkedFile | null = null, demo: Demo | null = null, train: SiegeTrain;
  const ground = (x: number, z: number): number => land(x, z); let land: (x: number, z: number) => number = () => 0, fill = (): void => {};
  const cars = vehicles.cars, around: Surroundings = { height: () => 0, night: 0, rain: 0, time: 0, cold: false };

  let fires: Blaze = () => false; const blaze: Blaze = (at, size, seed) => fires(at, size, seed);

  /** Chooses what to draw. Runs again just before drawing when something moved the camera in between. */
  const seen = new THREE.Matrix4(); let lens = 0;
  function cull(camera: THREE.PerspectiveCamera, always: boolean): void {
    if (!library) return; camera.updateMatrixWorld();
    if (!always && lens === camera.fov && seen.equals(camera.matrixWorld)) return;
    belongings.update(parked, camera.position);
    seen.copy(camera.matrixWorld); lens = camera.fov; pool.cull(camera); still.cull(camera);
  }

  /** The boat's viewing well, open to the riverbed. */
  const wells = new Map<Car, THREE.Mesh>();
  let floor: THREE.Mesh | undefined;
  function well(car: Car): void {
    let mesh = wells.get(car);
    if (!mesh) { mesh = (floor ??= glassFloor()).clone(); pool.group.add(mesh); wells.set(car, mesh); }
    mesh.matrix.copy(car.body); mesh.visible = !car.wrecked;
  }
  function drop(car: Car): void { marks.move(car.row, null); trail.drop(car); car.dispose(); const mesh = wells.get(car); if (mesh) { pool.group.remove(mesh); wells.delete(car); } }

  function follow(ctx: ClientContext, dt: number): void {
    const now = demo?.states ?? ctx.snapshot!.vehicles, before = demo?.last ?? ctx.previous?.vehicles ?? now, alpha = demo?.alpha ?? ctx.alpha, seen = new Set<number>(), order = new Map<string, number>();
    for (const state of now) {
      if (state.kind === 'horse') continue;
      const nth = order.get(state.kind) ?? 0; order.set(state.kind, nth + 1); seen.add(state.id);
      let car = cars.get(state.id);
      if (car && car.kind !== state.kind) { drop(car); cars.delete(state.id); car = undefined; }
      if (!car) { const model = library!.models.get(state.kind); if (!model) continue; car = new Car(pool, model, state.kind, state.id, nth); if (car.row < 0) continue; cars.set(state.id, car); }
      const last: VehicleState = before.find((b) => b.id === state.id && b.kind === state.kind) ?? state;
      // Every vehicle in a course has a clock, including the getaway truck on plain asphalt.
      const course = ctx.level?.world.course;
      const onPiece = state.clock !== undefined && !!course && course.under(state.position, state.clock) >= 0;
      if (!demo && car.rest(dt, state, around.rain, onPiece)) {
        if (car.health < 0.7) trail.update(car, dt, around, ctx.environment.wetness, ctx.camera.position);
        continue;
      }
      car.update(dt, last, state, alpha, around); hurt(car);
      if (demo && ctx.params.get('cars') === 'hurt' && car.kind === 'bus') { car.puncture(0); car.puncture(2); }
      if (car.kind === 'glassBoat') { well(car); const aboard = (ctx.local?.state.vehicle === state.id || ctx.local?.state.deck === state.id) && ctx.camera.position.y > car.position.y + 2.2; car.cutaway += ((aboard ? 1 : 0) - car.cutaway) * (1 - Math.exp(-dt * 7)); if (car.cutaway > 0.985 && aboard) car.cutaway = 1; }
      for (const p of ctx.snapshot!.players) if (p.vehicle === state.id && p.aiming) car.lower(p.id);
      trail.update(car, dt, around, ctx.environment.wetness, ctx.camera.position);
      const quick = Math.abs(car.speed) * dt; car.mud = Math.min(0.85, car.mud + quick * (ctx.environment.wetness > 0.3 ? 0.0005 : 0.00004)); car.dust = Math.min(0.9, car.dust + quick * 0.00006); if (around.rain) car.dust = Math.max(0.12, car.dust - dt * 0.004);
    }
    for (const [id, car] of cars) if (!seen.has(id)) { drop(car); cars.delete(id); }
  }

  /** An empty car right before the lens, or between it and the player, stays at least half solid. One with people in it stays, or they would sit in the air. So does the one that threw him: what knocked him down is the thing to see in that second. */
  const STILL: Vec3 = [0, 0, 0], going = new Gone<string>(), low: Vec3 = [0, 0, 0], high: Vec3 = [0, 0, 0], eye: Vec3 = [0, 0, 0]; let falling = 0;
  function aside(ctx: ClientContext, dt: number): void {
    for (const p of [pool, still]) p.gone.clear(); marks.away.value = stillMarks.away.value = -1;
    const me = ctx.local; if (!me || ctx.film?.active || me.state.vehicle !== null) { going.clear(); return; }
    ctx.camera.position.toArray(eye); falling = me.down?.falls ? falling + dt : 0; const tall = me.state.stance === 'crouch' ? 0.65 : 1;
    const ask = (key: string, in_: Pool, row: number, model: Model, body: THREE.Matrix4, goes: Readonly<Vec3> = STILL) => {
      const e = body.elements, reach = model.radius + 5; if (Math.abs(e[12] - eye[0]) > reach || Math.abs(e[14] - eye[2]) > reach) { going.forget(key); return; }
      // During a fall the camera moves around the car. Do not dissolve it across his hands.
      if (me.down?.falls || me.state.floored) { going.forget(key); return; }
      const { far, hides } = boxed(e, model.min.toArray(low), model.max.toArray(high), eye, me.seen, tall, me.blow), hips: Vec3 | null = me.down?.falls ? [me.position[0] + me.down.hips[0], me.position[1] + me.down.hips[1], me.position[2] + me.down.hips[2]] : null, near = hips ? boxed(e, low, high, hips, null).far : 9;
      // What is about to hit him stays whole until the two are apart, the lens goes aside for it. After that, and what he lies beside: never gone, half clear where the lens stands in it, or where it still hides his hips.
      const it = !!me.hit?.car && key === `${me.hit.id}`, stays = struck(me.down?.falls, near, it), solid = it && !!me.hit?.whole, over = stays && !solid && (hips ? veils(e, low, high, eye, hips, [goes[0] - me.state.velocity[0], goes[2] - me.state.velocity[2]], falling) : hides), share = stays ? going.ask(key, far < INSIDE && !solid ? 0 : 9, dt, over, 0, HALF) : going.ask(key, far, dt, hides, 0, HALF); if (share) in_.gone.set(row, share);
    };
    for (const v of ctx.snapshot!.vehicles) { const car = cars.get(v.id); const it = !!me.hit?.car && me.hit.id === v.id; if (car && (it || (Math.abs(car.speed) < 3 && !v.occupants.some((o) => o !== null && o >= 0))) && v.kind !== 'glassBoat' && me.state.deck !== v.id) ask(`${v.id}`, pool, car.row, car.model, car.body, v.velocity); }
    parked.beside(eye[0], eye[2], (s) => ask(`parked ${s.id}`, s.slide ? pool : still, s.slide?.row ?? s.row, s.model, s.body));
  }

  return {
    name: 'vehicles', cars, spot: (id) => parked?.byId.get(id),
    report: () => ({ live: pool?.shown ?? 0, liveTriangles: pool?.triangles ?? 0, parked: still?.shown ?? 0, parkedTriangles: still?.triangles ?? 0, town: parked?.spots.length ?? 0, megabytes: Math.round((library?.bytes ?? 0) / 1e5) / 10 }),
    async init(ctx) {
      try { await ctx.assets.ensure('vehicles'); library = await loadLibrary(ctx); } catch (error) { console.error('Vehicles are missing. Run tools/models/vehicles/build.sh.', error); return; }
      floor = prepareWell(ctx.level?.mission.id);
      if (floor) render.prepare(floor);
      const low = ctx.tier === 'low'; const reach = isLean(ctx) ? 'lean' : ctx.tier; pool = new Pool(library, 64, true, reach); file = ctx.params.get('parked') === '0' ? null : await loadParked(ctx);
      still = new Pool(library, (file?.cars.length ?? 0) + LEFT, false, reach);
      belongings = new Belongings(still.group, low);
      marks = new Marks(pool, true, low); stillMarks = new Marks(still, false, low); puffs = new Puffs(low); trail = new Trail(puffs, blaze, low);
      const only = ctx.params.get('only')?.split(','); if (!only || only.includes('combat')) void import('../combat/index.ts').then(({ combatFor }) => { fires = (at, size, seed) => { const fx = combatFor(ctx)?.fx; fx?.ignite([at.x, at.y, at.z], size, 0.25, seed); return !!fx; }; });
      pool.group.add(puffs.mesh); ctx.scene.add(pool.group, still.group);
      pool.group.add(trail.skids.mesh);
      const world = ctx.level?.world;
      vehicles.stands = (id) => { const now = ctx.snapshot?.vehicles.find((v) => v.id === id)?.position[1], old = ctx.previous?.vehicles.find((v) => v.id === id)?.position[1] ?? now; return now === undefined ? undefined : old! + (now - old!) * ctx.alpha; };
      around.height = world ? (x, z, from) => Math.max(world.groundHeight(x, z, from, true), world.course?.top(x, z, from) ?? -Infinity) : (x, z) => ctx.world.groundHeight(x, z);
      trail.soft = (x, z) => { const s = world?.ground?.surfaceAt(x, z); return s === 'grass' || s === 'dirt' || s === 'mud' || s === 'foliage' || s === 'snow'; };
      land = (x, z) => world?.ground?.heightAt(x, z) ?? ctx.world.groundHeight(x, z);
      fill = () => { parked = new Parked(still, pool, stillMarks, marks, puffs, blaze, world ? (x, z) => parkedOn(world, x, z) : ground); if (file) parked.fill(library!, file, ctx.level?.mission ?? null); impacts = new Impacts(cars, parked, marks); };
      const mode = ctx.params.get('cars');
      if (mode) { demo = new Demo(mode, ctx.params.get('at'), ground); const real = around.height; around.height = (x, z, from) => real(x, z, from) + demo!.bump(x, z); }
      render.addPass({ name: 'Vehicles, choosing', stage: 'beforeOpaque', render: ({ camera }) => cull(camera, false) });
      train = new SiegeTrain(library, pool); fill(); vehicles.onHit = (report) => impacts.report(report); vehicles.ready = true;
    },
    update(dt, ctx) {
      if (!library || !ctx.snapshot) return;
      trail.skids.update(dt);
      const { weather } = ctx.environment, sun = (environment.solarDirection.value as THREE.Vector3).y;
      around.time += dt; around.cold = true; around.rain = environment.rain.value as number; around.night = sun < 0.07 || around.rain > 0.2 || weather === 'fog' ? 1 : 0;
      demo?.update(dt); follow(ctx, dt); train.update(dt, demo ? demo.machines : vehicles.machines, around.time, ground, puffs);
      parked.leave(vehicles.left, ctx); parked.follow(dt, ctx.snapshot.parked, ctx.previous?.parked, ctx.alpha, ctx.camera.position); impacts.update(dt, ground); puffs.update(dt, ctx.environment.wind); aside(ctx, dt);
      pool.upload();
      cull(ctx.camera, true);
    },
    events(events: SimEvent[], ctx) { if (!library) return; for (const e of events) if (e.type === 'projectile' && (e.kind === 'boulder' || e.kind === 'bolt')) train.shot(e.origin, e.kind); else if (e.type === 'soldierHit') train.hit(e.soldier, 0.05); impacts.events(events, (origin, way) => ctx.world.raycast(origin, way, 120)?.distance ?? 120); },
    reset() { if (!library) return; for (const car of cars.values()) drop(car); cars.clear(); parked.clear(); train.clear(); pool.clear(); still.clear(); marks.clear(); stillMarks.clear(); puffs.clear(); trail.skids.clear(); fill(); },
  };
}
