import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { UNITS } from '../../../shared/constants.ts';
import { bowl, yaw } from '../../../../content/missions/04-new-year/places.ts';
import { CAMP_ID, pieces, RING, things, type Kind } from '../../../../content/missions/04-new-year/camp.ts';
import { Part } from '../kit.ts';
import type { Frame } from '../score.ts';
import { Air, Beam } from './air.ts';
import { Lanes } from './lanes.ts';
import { Love } from './love.ts';
import { Drapes } from './drapes.ts';
import { Fires, type Blaze } from './fires.ts';
import { Ground } from './ground.ts';
import { box, looks, material } from './kit.ts';
import { aisle } from './aisle.ts';
import { Tower } from './tower.ts';
import { Under } from './under.ts';

const CAVALRY = UNITS.indexOf('cavalry');
/** The field as the army has left it. Drawn on top of the real one, which is still there underneath. */
export class Bowl {
  private view?: ReturnType<typeof aisle>;
  private ground?: Ground; private fires?: Fires; private love?: Love; private drapes?: Drapes; private lanes?: Lanes; private air?: Air; private beams: Beam[] = []; private under?: Under; private tower?: Tower; private readonly raised = [0, 0, 0];
  private readonly group = new T.Group(); private paint?: T.Material;
  private readonly sets: { mesh: T.InstancedMesh; owners: number[] }[] = [];
  private readonly up: boolean[] = things.map(() => true); private lit = -1; private readonly last = new Map<number, [number, number]>(); private sooty = 0;

  init(ctx: ClientContext) {
    this.view = aisle(ctx);
    this.ground = new Ground(ctx);
    this.group.name = 'Arena camp';
    this.paint = material();
    const owners = new Map<string, number[]>();
    things.forEach((t, i) => { const n = t.kind === 'box' ? 1 : looks[t.kind].length, key = `${t.kind}/${t.seed % n}`; owners.set(key, [...(owners.get(key) ?? []), i]); });
    for (const [key, list] of owners) {
      const [kind, variant] = key.split('/') as [Kind, string], part = new Part();
      if (kind === 'box') box(part); else looks[kind][Number(variant)](part);
      const mesh = new T.InstancedMesh(part.bake(), this.paint, list.length);
      mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'camp ' + key; mesh.frustumCulled = false;
      this.sets.push({ mesh, owners: list }); this.group.add(mesh);
    }
    ctx.scene.add(this.ground.mesh, this.group);
    this.stand();
    this.fires = new Fires(ctx);
    this.love = new Love(ctx);
    this.drapes = new Drapes(ctx);
    this.lanes = new Lanes(ctx);
    this.under = new Under(ctx);
    this.tower = new Tower(ctx);
    const bank: Vec3[] = [];
    for (let i = 0; i < 46; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 46) * 1.35; bank.push(bowl(RING.x + Math.cos(a) * RING.rx * r, RING.z + Math.sin(a) * RING.rz * r, 0.9 + (i % 5) * 0.25)); }
    this.air = new Air(ctx, bank);
    // The two masts that still burn, both behind the king.
    this.beams = [new Beam(ctx, bowl(-72, -15, 36.8), bowl(4, 14, 0)), new Beam(ctx, bowl(-72, 68, 36.8), bowl(6, 40, 0))];
  }
  /** Puts every piece where it belongs, sunk a little, or nowhere if it has been broken. */
  private stand() {
    const o = new T.Object3D();
    for (const { mesh, owners } of this.sets) {
      owners.forEach((i, k) => {
        const t = things[i], at = bowl(t.x, t.z, 0.13), wob = (n: number) => (((t.seed * n) % 97) / 97 - 0.5);
        o.position.set(...at); o.rotation.set(0, yaw + t.turn, 0, 'YXZ');
        const fixed = t.kind === 'box' || t.kind === 'tent' || t.kind === 'lean' || t.kind === 'campfire' || t.kind === 'drums' || t.kind === 'pen';
        if (!fixed) { o.rotation.x = wob(3) * 0.07; o.rotation.z = wob(7) * 0.07; }
        if (t.kind === 'pad') { const k = this.raised[things.filter((q) => q.kind === 'pad').indexOf(t)]; o.rotation.x = -1.2 + 1.35 * k; o.position.y += 0.12 + 0.3 * k; }
        o.scale.setScalar(!this.up[i] ? 0 : fixed ? 1 : 1 + wob(5) * 0.1); o.updateMatrix(); mesh.setMatrixAt(k, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  private check(ctx: ClientContext) {
    const w = ctx.level!.world, base = w.panelBase(CAMP_ID);
    if (base === undefined) return false;
    let changed = false;
    for (const { thing, panels } of pieces) {
      const ok = !panels.length || panels.some((p) => w.hp[base + p] > 0);
      if (ok !== this.up[thing]) { this.up[thing] = ok; changed = true; }
    }
    return changed;
  }
  reset() { this.view?.reset(); this.lit = -1; this.last.clear(); }
  update(f: Frame, ctx: ClientContext, dt: number) {
    if (!this.air || !this.fires) return;
    const eye = ctx.camera.position, over = f.has('ring/burns') ? f.age('ring/burns') : f.has('stadium/salvo') ? f.age('stadium/salvo') : f.is('The tower', 'Out') ? 60 : -1;
    const changed = this.check(ctx);
    if (changed) this.stand();
    const state = over >= 0 ? 1 : 0;
    if (changed || state !== this.lit) {
      this.lit = state;
      const list: Blaze[] = [];
      things.forEach((t, i) => {
        if (!this.up[i]) return;
        if (t.kind === 'brazier') list.push({ at: bowl(t.x, t.z, 1.02), size: 0.82 + (t.seed % 7) * 0.05, seed: t.seed });
        else if (t.kind === 'campfire') list.push({ at: bowl(t.x, t.z, 0.24), size: 0.95 + (t.seed % 5) * 0.08, seed: t.seed });
        // After midnight the camp itself is alight.
        else if (state && t.seed % 3 === 0 && (t.kind === 'tent' || t.kind === 'bales' || t.kind === 'lean' || t.kind === 'wagon')) list.push({ at: bowl(t.x, t.z, t.kind === 'tent' ? 1.1 : 0.4), size: t.kind === 'tent' ? 3.6 : 2.3, seed: t.seed });
      });
      // Torches have been carried up into the press box. It is the only light on in there.
      for (let i = 0; i < 12; i++) list.push({ at: bowl(-64.6 - (i % 3 === 1 ? 3.2 : 0), 1 + ((i * 37) % 60), 15.1 + (i % 3) * 5.6), size: 0.55, seed: i });
      this.fires.set(list);
    }
    this.under?.update(f, eye, this.air);
    this.tower?.update(f, ctx, dt, this.air);
    // A pad comes up when somebody puts his shoulder to it.
    let moved = false;
    for (let k = 0; k < 3; k++) { const to = f.age('pad/up' + k) >= 0 && (f.age('pad/down' + k) < 0 || f.age('pad/up' + k) < f.age('pad/down' + k)) ? 1 : 0, was = this.raised[k]; this.raised[k] += Math.max(-dt * 5, Math.min(dt * 7, to - was)); moved ||= this.raised[k] !== was; }
    if (moved) this.stand();
    this.fires.update(eye, this.under?.roofed);
    this.love?.update(f);
    this.lanes?.update(f, eye);
    // Smoke off the nearest fires, and what the hooves bring up. Both only matter where somebody can see them.
    this.sooty -= dt;
    if (this.sooty <= 0) {
      this.sooty = 0.42;
      const t = things[Math.floor(Math.abs(f.t) * 7.3) % things.length]; // Online the first picture can lie before the first tick.
      if (t.kind === 'campfire' || t.kind === 'brazier') { const p = bowl(t.x, t.z, 2); this.air.puff({ x: p[0], y: p[1], z: p[2], size: 1.1, grow: 1.5, rise: 1.25, life: 9, alpha: 0.2, tone: 0.55 }); }
    }
    const v = f.s.soldiers;
    for (let i = 0; i < v.count; i++) {
      if (v.unit[i] !== CAVALRY && !(v.flags[i] & 8)) continue;
      const id = v.id[i], was = this.last.get(id), x = v.x[i], z = v.z[i];
      if (!was) { this.last.set(id, [x, z]); continue; }
      const step = Math.hypot(x - was[0], z - was[1]);
      if (step < 1.9) continue;
      this.last.set(id, [x, z]);
      if (step < 8) this.air.puff({ x: x + Math.sin(i) * 0.3, y: v.y[i] + 0.45, z, size: 1.2, grow: 1.5, rise: 0.34, life: 6.5, alpha: 0.38, dx: (x - was[0]) * 0.25, dz: (z - was[1]) * 0.25 });
    }
    for (const c of f.s.vehicles) {
      const speed = Math.hypot(c.velocity[0], c.velocity[2]);
      if (speed > 4 && Math.floor(f.t * 6) !== Math.floor((f.t - dt) * 6)) this.air.puff({ x: c.position[0], y: c.position[1] + 0.4, z: c.position[2], size: 1.6, grow: 1.7, rise: 0.3, life: 6, alpha: 0.34 });
    }
    const middle = bowl(RING.x, RING.z);
    this.air.update(Math.min(dt, 0.1), middle, 36);
    const dark = f.has('stadium/dark'), flick = (n: number) => 0.92 + 0.08 * Math.sin(f.t * (7 + n) + n * 3) * Math.sin(f.t * 2.3 + n);
    const fall = f.has('mast/falls') ? f.age('mast/falls') : f.has('mast/down') ? 9 : -1;
    this.beams[0].set(dark ? 0 : 26 * flick(1)); this.beams[1].set(dark || fall > 0 ? 0 : 44);
  }
  dispose() { this.view?.dispose(); this.ground?.dispose(); this.fires?.dispose(); this.love?.dispose(); this.lanes?.dispose(); this.air?.dispose(); this.under?.dispose(); this.tower?.dispose(); for (const b of this.beams) b.dispose(); for (const { mesh } of this.sets) mesh.geometry.dispose(); this.group.removeFromParent(); this.paint?.dispose(); }
}
