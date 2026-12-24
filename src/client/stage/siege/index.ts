import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { aboard, edge, ROLL } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { render, type LocalLight } from '../../render/api.ts';
import type { Frame } from '../score.ts';
import { Air, Beam } from '../bowl/air.ts';
import { Fires } from '../bowl/fires.ts';
import { Build } from './build.ts';
import { DECK, lookOf } from './roof.ts';
import { Host, type Scene } from './host.ts';
import { LANDS, point, SiegeTower, skin, type Motion } from './tower.ts';

const put = (m: T.Matrix4, { r, p }: Pose) => m.set(r[0], r[3], r[6], p[0], r[1], r[4], r[7], p[1], r[2], r[5], r[8], p[2], 0, 0, 0, 1);
/** Turn of something that faces out over the parapet. */
const OUT = 2.352;

/** The siege of the garage in Bus Loop: the tower of the course as it really looks, those around it, and what is on the roof. */
export class Siege {
  private tower?: SiegeTower; private readonly others: { tower: SiegeTower; motion: Motion }[] = []; private host?: Host; private air?: Air; private fires?: Fires; private beam?: Beam;
  private readonly deck = new T.Group(); private ropes?: T.Mesh; private inside: LocalLight[] = []; private search?: LocalLight; private work: LocalLight[] = [];
  private readonly now = new T.Matrix4(); private surge = 0; private was = -1; private wet = 0;

  init(ctx: ClientContext) {
    const level = ctx.level;
    if (level?.mission.id !== '13-bus-loop' || !level.world.course) return;
    const { world } = level, floor = (x: number, z: number) => world.groundHeight(x, z, 21.5), land = (x: number, z: number) => world.ground?.heightAt(x, z) ?? 12;
    this.tower = new SiegeTower(ctx.scene, { tier: ctx.tier });
    // Two more in the rain behind it. Nobody will ever reach them.
    for (const [a, o, turn, seed] of [[37, 78, 0.16, 3], [-2, 128, -0.1, 4]] as const) {
      const p = edge(a, o), m = new T.Matrix4().makeRotationY(OUT + turn).multiply(new T.Matrix4().makeRotationZ(seed === 3 ? 0.03 : -0.02)).setPosition(p[0], land(p[0], p[2]) - 0.2, p[2]);
      this.others.push({ tower: new SiegeTower(ctx.scene, { seed, breaks: false, tier: ctx.tier }), motion: { now: m, at: (_, out) => out.copy(m), fall: -1, rolled: 0, floor } });
    }
    this.host = new Host(ctx, floor); void this.host.init(ctx).catch((e) => console.warn('Siege host', e));
    this.air = new Air(ctx, []); this.fires = new Fires(ctx, 40);
    this.dress(ctx);
    // What it is pulled by, as long as there is room in front of it.
    const b = new Build(0); for (const x of [-1.6, 1.6]) { b.rope(0x6f5d40, [x, 0.95, -3.4], [x, 1.02, -14], 0.09, 0.22); b.rope(0x6f5d40, [x, 1.02, -14], [x, 1.02, -26], 0.09, 0.05); }
    this.ropes = new T.Mesh(b.bake(), skin()); this.ropes.matrixAutoUpdate = false; this.ropes.frustumCulled = false; this.ropes.name = 'siege/ropes'; ctx.scene.add(this.ropes);
    for (let i = 0; i < 2; i++) this.inside.push(render.lights.add({ position: [0, -500, 0], color: 0xff7c2c, candela: 0, radius: 9, flicker: 0.3 }));
    // One cold light against all the warm ones, set up beside the generator and turned on the tower.
    const lamp = edge(-1.8, -8.6, 27.2); this.search = render.lights.add({ position: lamp, direction: [0, 0, 1], angle: 0.2, softness: 0.5, candela: 0, radius: 90, color: 0xdfe9ff, shadow: true });
    this.beam = new Beam(ctx, lamp, edge(15, 14, 28), 0.3, 4.4);
    for (const [a, o] of [[-2.2, -8.8], [44, -7]] as const) this.work.push(render.lights.add({ position: edge(a, o, 27), direction: [0.3, -0.8, 0.2], angle: 1.25, softness: 0.8, candela: 0, radius: 17, color: 0xffe3b4, shadow: false }));
  }
  private dress(ctx: ClientContext) {
    const made = new Map<string, T.BufferGeometry>(), fine = ctx.tier === 'low' ? 1 : 0;
    for (const p of DECK) {
      const key = p.kind + (p.seed ?? 1); let g = made.get(key); if (!g) made.set(key, (g = lookOf(p.kind, p.seed ?? 1, fine)));
      const o = new T.Mesh(g, skin()), at = edge(p.a, p.o, 24.915); o.position.set(...at); o.rotation.y = OUT + p.turn; o.castShadow = p.kind !== 'arrows'; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; o.name = 'deck/' + p.kind; this.deck.add(o);
    }
    this.deck.name = 'Garage roof'; ctx.scene.add(this.deck);
    const r = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, up: Vec3 = [0, 1, 0];
    for (let i = 0; i < 26; i++) { const kind = (['bloodPool', 'blood', 'mud', 'scorch', 'blood', 'mud'] as const)[i % 6]; render.decals.add({ kind, position: edge(-18 + r(i) * 64, -1.5 - r(i + 40) * 11, 24.93), normal: up, size: (kind === 'mud' ? 2.4 : 1.1) * (0.7 + r(i + 80)), amount: 0.55 + 0.4 * r(i + 9), seed: i, turn: r(i + 20) * 6 }); }
    for (const [a, o] of [[-8.5, -4.6], [30.4, -5.4], [25, -32.6]]) render.decals.add({ kind: 'scorch', position: edge(a, o, 24.93), normal: up, size: 5.2, amount: 0.95, seed: a, turn: a });
  }
  reset() { this.tower?.reset(); this.host?.reset(); this.surge = 0; this.was = -1; }
  update(f: Frame, ctx: ClientContext, dt: number) {
    const course = ctx.level?.world.course; if (!this.tower || !course || !ctx.snapshot) return;
    const state = ctx.snapshot.course ?? course.state, kept = course.state, eye = ctx.camera.position, clock = (ctx.local?.state.clock ?? ctx.snapshot.players[0]?.clock ?? course.now) - 1 + ctx.alpha;
    course.state = state;
    const roller = course.piece('roller'), keep = course.piece('keep'), arrived = state.gone.includes(roller), then = state.thens[keep], fall = then ? (clock - then) / 30 : -1, down = fall >= LANDS || (then > 0 && state.gone.includes(keep));
    // Which of the two pieces is there. After its fall the course knows it no longer, but its parts still lie on the road.
    const i = !arrived ? roller : keep, here = !state.gone.includes(i) || down, age = arrived ? 0 : course.age(roller, clock);
    put(this.now, course.poseAt(i, down ? then + LANDS * 30 : clock));
    // Its wheels turn with the way it has made, not with the clock.
    const step = Math.hypot(this.now.elements[12] - this.last.x, this.now.elements[14] - this.last.z); if (step < 2) this.rolled -= step; this.last.set(this.now.elements[12], 0, this.now.elements[14]);
    const { world } = ctx.level!, floor = (x: number, z: number) => world.groundHeight(x, z, 21.5);
    const motion: Motion = { now: this.now, at: (s, out) => put(out, course.poseAt(keep, then + s * 30)), fall: down ? Math.max(fall, LANDS + 0.01) : fall, rolled: this.rolled, floor };
    this.tower.update(here ? motion : null, eye);
    const near = Math.hypot(eye.x + 604, eye.z + 54) < 190; for (const o of this.others) o.tower.update(near ? o.motion : null, eye);
    // The host gathers when the tower is on its way, and is gone a minute after it has fallen.
    const rolls = !arrived && age > 0, docked = f.has('tower/bridge') && f.age('tower/bridge') > 1.9 && fall < 0, on = here && (rolls || arrived) && motion.fall < 60 && near;
    this.surge += ((docked ? 1 : f.has('tower/comes') ? 0.45 : 0) - this.surge) * Math.min(1, dt * 0.7);
    const scene: Scene | null = on ? { motion, rolling: rolls && age < ROLL - 7.5, docked, surge: this.surge, t: f.t, eye, players: [] } : null;
    this.host?.update(scene, dt, ctx);
    this.ropes!.visible = !!scene?.rolling; if (scene?.rolling) { this.ropes!.matrix.copy(this.now); this.ropes!.matrixWorldNeedsUpdate = true; }
    course.state = kept;
    this.lights(f, motion, here && !down, on, dt, floor);
  }
  private readonly last = new T.Vector3(); private rolled = 0;
  private lights(f: Frame, motion: Motion, stands: boolean, on: boolean, dt: number, floor: (x: number, z: number) => number) {
    const { now, fall } = motion, t = f.t, air = this.air!;
    const blaze = (this.host?.torches ?? []).slice(0, 30).map((at, i) => ({ at, size: 0.36, seed: i })); this.fires!.set(blaze);
    this.fires!.update(this.eyeOf(f, now));
    this.inside.forEach((l, k) => l.set({ position: point(now, k ? [-0.4, 9.7, -0.6] : [0.4, 5.6, 0.4]), candela: stands && on ? (k ? 330 : 420) * (0.88 + 0.12 * Math.sin(t * 9 + k * 2)) : 0 }));
    // The work lamps run on petrol and cough. The searchlight looks for the tower's head, and finds the dust when it is gone.
    const dead = f.has('tower/falls') && f.age('tower/falls') > 2.6, cough = Math.sin(t * 23) * Math.sin(t * 3.1) > 0.86 ? 0.35 : 1, up = f.is('tower') || f.recent('tower/falls', 60);
    for (const [k, l] of this.work.entries()) l.set({ candela: up ? (k ? 700 : 1500) * cough : 0 });
    const lamp = edge(-1.8, -8.6, 27.2), sway = Math.sin(t * 0.31) * 0.5 + Math.sin(t * 0.83) * 0.2, aim = dead ? edge(22 + sway * 6, 13, 16) : point(now, [sway * 1.6, 13.6 + sway * 1.4, -1]), way: Vec3 = [aim[0] - lamp[0], aim[1] - lamp[1], aim[2] - lamp[2]], far = Math.hypot(...way) || 1;
    this.search!.set({ candela: up && on && far < 80 ? 21000 * cough : 0 }); this.search!.direction.set(way[0] / far, way[1] / far, way[2] / far);
    const long = Math.min(34, far + 5); this.beam!.aim(lamp, [lamp[0] + (way[0] / far) * long, lamp[1] + (way[1] / far) * long, lamp[2] + (way[2] / far) * long]); this.beam!.set(up && on && far < 80 ? 9 * cough : 0);
    // Water and dirt where it comes down: first a sheet thrown out to the sides, then a bank that stands in the rain and sinks.
    const hit = (mark: number) => this.was < mark && fall >= mark && fall < mark + 1; if (fall < 0) this.was = -1;
    const cloud = (at: Vec3, n: number, size: number, out: number, high: number, tone: number, alpha: number, life: number) => { for (let i = 0; i < n; i++) { const a = i * 2.399, r = Math.sqrt(i / n), k = 0.6 + ((i * 37) % 40) / 50; air.puff({ x: at[0] + Math.cos(a) * r * 2.4, y: at[1] + 0.5, z: at[2] + Math.sin(a) * r * 2.4, size: size * k, grow: size * 1.1, rise: high * k, dx: Math.cos(a) * out * k, dz: Math.sin(a) * out * k, life: life * k, alpha, tone }); } };
    if (hit(3.4)) cloud(aboard(0, 11.4, -10.2), 14, 1.3, 1.6, 0.7, 0.75, 0.34, 6);
    if (hit(6.2)) cloud(aboard(1.4, 11.2, -10.6), 26, 1.7, 2.4, 0.9, 0.7, 0.4, 8);
    if (hit(LANDS - 0.05)) for (const [k, y] of [2, 6, 10, 14, 18].entries()) { const p = point(motion.at(LANDS, this.tmp), [1.5, y, 0]), at: Vec3 = [p[0], floor(p[0], p[2]), p[2]]; cloud(at, 16, 1.9, 4.6, 1.5, 0.62, 0.42, 11); if (k % 2 === 0) cloud(at, 9, 0.8, 7.5, 4.2, 1.5, 0.26, 1.5); }
    if (fall >= 0) this.was = fall;
    // Hooves are not here, but four hundred feet in standing water are.
    this.wet -= dt; if (on && motion.rolled && this.wet < 0 && fall < 0 && this.host!.count) { this.wet = 0.5; const p = point(now, [(Math.sin(t * 7) * 3), 0.3, 4]); air.puff({ x: p[0], y: p[1] + 0.4, z: p[2], size: 1.1, grow: 1, rise: 0.25, life: 3.4, alpha: 0.13, tone: 0.8 }); }
    air.update(Math.min(dt, 0.1), [-604, 14, -54], 60);
  }
  private readonly tmp = new T.Matrix4(); private readonly eye = new T.Vector3();
  /** The torches near the tower matter most, wherever the camera is. */
  private eyeOf(f: Frame, now: T.Matrix4) { const p = f.s.players.find((q) => q.health > 0)?.position ?? [now.elements[12], 0, now.elements[14]]; return this.eye.set((p[0] + now.elements[12]) / 2, 14, (p[2] + now.elements[14]) / 2); }
  dispose() { this.tower?.dispose(); for (const o of this.others) o.tower.dispose(); this.deck.removeFromParent(); this.air?.dispose(); this.fires?.dispose(); this.beam?.dispose(); for (const l of [...this.inside, ...this.work, ...(this.search ? [this.search] : [])]) l.remove(); this.ropes?.removeFromParent(); }
}
