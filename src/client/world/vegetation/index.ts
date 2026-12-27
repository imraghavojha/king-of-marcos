import * as THREE from 'three/webgpu';
import type { SimEvent, Vec3 } from '../../../shared/types.ts';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { AGAIN, Gone, hides, parts, WITHIN } from '../../core/near.ts';
import { PlantBatch } from './batch.ts';
import { Damage } from './damage.ts';
import { hollow } from '../inside.ts';
import { loadCover, loadInstances, loadPlants, loadTextureArray } from './data.ts';
import { Grass } from './grass.ts';
import { Impostors, bakeImpostors } from './impostors.ts';
import { plantMaterial, renderApi, shared, terrainApi, type Node } from './materials.ts';
import { Particles } from './particles.ts';
import { standIn, type StandIn } from './standin.ts';
import { TIERS } from './tiers.ts';
import { walkCrowns } from './walks.ts';
import { healTrodden } from './trodden.ts';
import { nearTrunks, readTrunks, type Trunks } from './trunks.ts';

const MASS: Record<string, [number, number]> = { pickup: [2400, 1.0], sedan: [1500, 0.9], suburban: [2600, 1.05], golfCart: [450, 0.65], dirtBike: [230, 0.4], bus: [12000, 1.3], glassBoat: [6000, 1.6], horse: [560, 0.4] };

/** Signals of a mission with which something long falls into trees: from, to, and how far round it the limbs go. */
const SWEPT: Record<string, [Vec3, Vec3, number]> = { /** Mission 10: the mast, before the court house. */ 'mast/gable': [[-180.3, -13.5, 676], [-180.3, -9.5, 711], 4.6] };

export interface Vegetation extends ClientModule { damage: Damage; trunks: Trunks; grass: Grass; group: THREE.Group; readonly standin: StandIn | null; atlas: ReturnType<typeof bakeImpostors> | null; report(): Record<string, number> }

export function create(): Vegetation {
  const going = new Gone<number>(), asked = new Map<number, number>(); let batch: PlantBatch, far: Impostors, grass: Grass, particles: Particles, damage: Damage, trunks: Trunks, standin: StandIn | null = null, memory = 0, tick = -1; let plantRows: Float32Array = new Float32Array(0); const roofs = new Map<number, { row: number; panel: number; size: number }[]>(); const group = new THREE.Group(); group.name = 'vegetation';
  const steps = new Float32Array(65536 * 2);
  const self: Vegetation = {
    name: 'vegetation', group, atlas: null, get damage() { return damage; }, get trunks() { return trunks; }, get grass() { return grass; }, get standin() { return standin; },
    async init(ctx) {
      hollow.prepare(ctx.level?.mission.id);
      const tier = TIERS[ctx.tier], started = performance.now();
      const [plants, instances, cover, trunkFile, roofFile, foliage, bark, foliageNormal, barkNormal] = await Promise.all([loadPlants(ctx), loadInstances(ctx), loadCover(ctx), ctx.assets.buffer('vegetation/trunks.bin'), ctx.assets.buffer('vegetation/roofs.bin').catch(() => new ArrayBuffer(0)), loadTextureArray(ctx, `foliage_colour_${tier.foliage}`, true), loadTextureArray(ctx, `bark_colour_${tier.bark}`, true),
        tier.normals ? loadTextureArray(ctx, `foliage_normal_${tier.foliage}`, false) : null, tier.normals ? loadTextureArray(ctx, `bark_normal_${tier.bark}`, false) : null]);
      if (ctx.params.get('only') === 'vegetation') standin = await standIn(ctx, cover);
      const ground = (x: number, z: number) => ctx.world.groundHeight(x, z), webgpu = (ctx.renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true, textures = { foliage, foliageNormal, bark, barkNormal };
      const onRoof = new Int32Array(roofFile); for (let i = 0; i < onRoof.length; i += 3) { const k = onRoof[i + 1]; let l = roofs.get(k); if (!l) roofs.set(k, l = []); l.push({ row: onRoof[i], panel: onRoof[i + 2], size: instances.data[onRoof[i] * 8 + 4] }); } plantRows = instances.data;
      trunks = readTrunks(trunkFile); particles = new Particles(tier.leaves, foliage, 15, ground); damage = new Damage(plants, instances, trunks, particles, ground);
      batch = new PlantBatch(plants, instances, tier, damage, { bark: plantMaterial('bark', textures, damage.texture), leaf: plantMaterial('leaf', textures, damage.texture) }, webgpu);
      const atlas = bakeImpostors(ctx.renderer, plants, textures, tier.frame); self.atlas = atlas; far = new Impostors(plants, instances, tier, atlas, webgpu); damage.onTouched = (i) => far.setWidth(i, 0);
      grass = new Grass(cover, instances, plants, tier, foliage, 15, ground); void terrainApi.then((api) => { const at = (ctx.level?.world.ground ?? api?.ground?.()) as { surfaceAt(x: number, z: number, layer: string): string; heightAt(x: number, z: number, layer: string): number; materialAt(x: number, z: number): number } | undefined; if (at && (!ctx.params.has('only') || ctx.params.get('only')!.includes('terrain'))) grass.useSoil((x, z) => { const s = at.surfaceAt(x, z, 'ground'); return s === 'grass' ? (at.materialAt(x, z) === 5 ? 1 : 0) : s === 'foliage' ? 2 : s === 'dirt' || s === 'mud' ? 3 : 4; }, (x, z) => at.heightAt(x, z, 'ground')); }); batch.mainCamera = far.mainCamera = ctx.camera;
      batch.crowns = walkCrowns(instances.data, instances.trees, plants.variants, ctx.level?.world.ground);
      group.add(...batch.meshes, far.mesh, ...grass.meshes, particles.solid, particles.glow); ctx.scene.add(group); batch.sift(ctx.scene);
      // Whatever is first drawn in the middle of play must already be on the graphics chip.
      for (const t of new Set([damage.texture, ...[...batch.meshes, far.mesh].flatMap((m) => { const b = m as Node; return [b._matricesTexture, b._indirectTexture]; })])) if (t) ctx.renderer.initTexture(t);
      if (ctx.params.get('only')?.split(',').includes('render') !== false) {
        const api = await renderApi; api?.markStatic?.(far.mesh); for (const m of batch.meshes) api?.markStatic?.(m);
        const redraw = (x: number, y: number, z: number, r: number) => { try { api?.render?.staticChanged?.(new THREE.Box3(new THREE.Vector3(x - r, y - 3, z - r), new THREE.Vector3(x + r, y + r * 1.5, z + r))); } catch { /* the renderer may not be up yet */ } }; damage.onMoved = redraw; damage.lamp = (o: Node) => api?.render?.lights?.add(o) ?? null;
      }
      memory = plants.bytes + instances.data.byteLength + cover.cells.byteLength + atlas.bytes + [foliage, bark, foliageNormal, barkNormal].reduce((n, t) => n + ((t?.userData.bytes as number) ?? 0), 0); void started;
    },
    update(dt, ctx) {
      const env = ctx.environment, cam = ctx.camera; cam.updateMatrixWorld(); standin?.follow();
      shared.eye.value.setFromMatrixPosition(cam.matrixWorld); shared.wind.value.set(...env.wind); shared.wet.value = env.wetness; { const q = ctx.snapshot?.flood; shared.dry.value.set(q?.startZ ?? 0, q?.endZ ?? 0, q?.frontZ ?? 0, q && q.drawdown > 0 ? 1 : 0); } shared.snow.value = env.snow; shared.clockBefore.value = shared.clock.value; shared.clock.value += dt; shared.pixel.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / (cam.zoom * ctx.renderer.domElement.height);
      shared.jitter.value = ctx.draw ? (batch.frame % 32) * 5.588238 : 0; batch.frame++; aside(ctx, dt); movers(ctx); damage.update(dt, env.wetness, Math.min(Math.hypot(...env.wind) / 10, 1)); particles.update(dt, env.wind); grass.update(dt, cam, env.wind);
      // A leaf or two comes down on its own, more in a gust.
      if (Math.random() < dt * (0.25 + Math.hypot(...env.wind) * 0.06)) { const a = Math.random() * 6.28, d = 4 + Math.random() * 14, x = shared.eye.value.x + Math.cos(a) * d, z = shared.eye.value.z + Math.sin(a) * d; particlesNear(x, z); }
    },
    reset(broken) {
      damage.reset((tree, width) => far.setWidth(tree, width));
      particles.reset();
      healTrodden(); for (const [building, list] of roofs) { const gone = new Set(broken[building] ?? []); for (const q of list) plantRows[q.row * 8 + 4] = gone.has(q.panel) ? 0 : q.size; } },
    events(list, ctx) { for (const e of list) handle(e, ctx); },
    report: () => ({ near: batch.stats.instances, nearTriangles: batch.stats.triangles, far: far.visible, grassPatches: grass.patches, grassTriangles: grass.triangles, megabytes: Math.round(memory / 1e5) / 10 }),
  };

  function particlesNear(x: number, z: number): void { let found = false; for (const i of trunks.cells.get((Math.floor(x / 16) + 4096) * 16384 + Math.floor(z / 16) + 4096) ?? []) if (!found) { found = true; damage.shake(i, 2); } }

  function handle(e: SimEvent, _ctx: ClientContext): void {
    if (e.type === 'panelBreak') sweep(e.building, (p) => p === e.panel); else if (e.type === 'collapse') { const gone = new Set(e.panels); sweep(e.building, (p) => gone.has(p)); }
    if (e.type === 'impact' && (e.surface === 'wood' || e.surface === 'foliage')) damage.impact(e.position, e.normal, e.energy, e.surface === 'wood');
    else if (e.type === 'mission' && SWEPT[e.phase]) swept(SWEPT[e.phase]);
    else if (e.type === 'explosion') damage.explosion(e.position, e.radius, e.kind === 'firePot' || e.kind === 'propane');
  }

  /** Something long comes down through the crowns: whatever is in its way breaks off. */
  function swept([from, to, reach]: [Vec3, Vec3, number]): void {
    const n = Math.ceil(Math.hypot(to[0] - from[0], to[2] - from[2]) / 4);
    for (let k = 0; k <= n; k++) { const at = from.map((v, a) => v + ((to[a] - v) * k) / n) as Vec3; nearTrunks(trunks, at[0], at[2], reach + 2.4, (i) => damage.strip(i, at, reach, 1)); }
  }

  /** Leaves on a roof go when their piece of roof goes. */
  function sweep(building: number, gone: (panel: number) => boolean): void { for (const q of roofs.get(building) ?? []) if (gone(q.panel)) plantRows[q.row * 8 + 4] = 0; }

  /** A trunk right before the lens, or between it and the player, goes away, and so does a plant in whose leaves the lens stands: nothing else would be seen. From a car only the last, he drives past the others. */
  function aside(ctx: ClientContext, dt: number): void {
    const me = ctx.local; batch.gone.clear(); if (!me || ctx.film?.active) { going.clear(); return; } const { x, y, z } = shared.eye.value as THREE.Vector3; asked.clear();
    batch.leavesNear(x, y, z, (i, inside) => { if (inside || going.has(i)) asked.set(i, inside === 2 ? 0 : inside ? (WITHIN + AGAIN) / 2 : 9); });
    if (me.state.vehicle === null) batch.trunksNear(x, z, 6, (i, trunk) => { const at: Vec3 = [plantRows[i * 8], plantRows[i * 8 + 1], plantRows[i * 8 + 2]], far = Math.max(0, Math.hypot(at[0] - x, at[2] - z) - trunk), share = going.ask(i, Math.min(far, asked.get(i) ?? 9), dt, parts(me).some((part) => hides([x, y, z], part, at, 9, trunk))); asked.delete(i); if (share) batch.gone.set(i, share); });
    for (const [i, far] of asked) { const share = going.ask(i, far, dt); if (share) batch.gone.set(i, share); }
  }

  /** People, horses and vehicles bend the grass; vehicles also push trees over. */
  function movers(ctx: ClientContext): void {
    const s = ctx.snapshot; if (s) damage.show(s.felled);
    if (hollow.ploughs) damage.plough(hollow.ploughs);
    if (!s) return; const eye = shared.eye.value as THREE.Vector3, near: { x: number; z: number; radius: number; d: number }[] = [], see = (x: number, z: number, radius: number) => { const d = Math.hypot(x - eye.x, z - eye.z); if (d < 28) near.push({ x, z, radius, d }); };
    for (const p of s.players) see(p.position[0], p.position[2], 0.55);
    for (const v of s.vehicles) see(v.position[0], v.position[2], (MASS[v.kind]?.[1] ?? 1) + 0.6);
    for (let i = 0; i < s.soldiers.count; i++) see(s.soldiers.x[i], s.soldiers.z[i], 0.5);
    near.sort((a, b) => a.d - b.d); grass.setMovers(near); if (s.tick === tick) return; tick = s.tick;
    const step = (slot: number, x: number, z: number, radius: number, weight: number) => { const dx = x - steps[slot * 2], dz = z - steps[slot * 2 + 1], l = Math.hypot(dx, dz); if (l < 0.35) return; steps[slot * 2] = x; steps[slot * 2 + 1] = z; if (l < 6) grass.press(x, z, dx, dz, radius, weight); };
    for (const p of s.players) step(65000 + p.id, p.position[0], p.position[2], 0.32, 0.09); for (let i = 0; i < s.soldiers.count; i++) step(s.soldiers.id[i] % 60000, s.soldiers.x[i], s.soldiers.z[i], s.soldiers.flags[i] & 8 ? 0.5 : 0.34, s.soldiers.flags[i] & 8 ? 0.26 : 0.11);
    for (const v of s.vehicles) { const [mass, half] = MASS[v.kind] ?? [1500, 1]; step(60000 + (v.id % 5000), v.position[0], v.position[2], half, 0.55); const speed = Math.hypot(v.velocity[0], v.velocity[2]), ahead = speed > 0.1 ? half * 1.7 / speed : 0; damage.ram(v.id, [v.position[0] + v.velocity[0] * ahead, v.position[1], v.position[2] + v.velocity[2] * ahead] as Vec3, v.velocity, mass, half); }
  }
  return self;
}
