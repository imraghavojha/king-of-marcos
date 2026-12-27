import { hides } from '../../core/surface.ts';
import { drawnAt } from '../../world/buildings/carry.ts';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { aboard, edge, ladderFoot, LADDERS, ROLL, WOUND } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { render, type LocalLight } from '../../render/api.ts';
import type { SimEvent } from '../../../shared/types.ts';
import type { Frame } from '../score.ts';
import { combatFor } from '../../combat/index.ts';
import { TILE } from '../../combat/particles.ts';
import { Air, Beam } from '../bowl/air.ts';
import { Fires } from '../bowl/fires.ts';
import { Build } from './build.ts';
import { CROWN, DECK, lookOf } from './roof.ts';
import { Volley } from './volley.ts';
import { Host, type Scene } from './host.ts';
import { drum, eye as ring, scaffold, SCAFFOLD } from './recipe.ts';
import { Inferno } from './inferno.ts';
import { LANDS, point, SiegeTower, skin, type Motion } from './tower.ts';

const put = (m: T.Matrix4, { r, p }: Pose) => m.set(r[0], r[3], r[6], p[0], r[1], r[4], r[7], p[1], r[2], r[5], r[8], p[2], 0, 0, 0, 1);
/** Turn of something that faces out over the parapet. */
const OUT = 2.352;
/** Where the scaffolds stand against the wall, in metres along it. Right of the bridge, where the roof has a gap and one sees all of them. */
const STAGES = [{ a: 21.6, late: 0 }, { a: 28.4, late: 2.2 }];
/** The second tower: along the wall, and how far from it at first and in the end. */
const SECOND = { a: 38, from: 33, to: 25.5 };

/** The siege of the garage in Bus Loop: the tower of the course as it really looks, those around it, and what is on the roof. */
export class Siege {
  private tower?: SiegeTower; private readonly others: { tower: SiegeTower; motion: Motion }[] = []; private host?: Host; private air?: Air; private fires?: Fires; private beam?: Beam; private volley?: Volley; private smoke = 0;
  private readonly deck = new T.Group(); private ropes?: T.Mesh; private inside: LocalLight[] = []; private search?: LocalLight; private work: LocalLight[] = [];
  private inferno?: Inferno; private readonly stages: T.Mesh[] = []; private readonly second = new T.Matrix4(); private rolledIn = 0; private far = 0;
  private readonly ladders: T.Mesh[] = []; private drum?: T.Mesh; private hung?: T.Mesh; private ring?: T.Mesh; private high = 13.1; private readonly q = new T.Quaternion(); private readonly dir = new T.Vector3(); private readonly at3 = new T.Vector3(); private readonly size = new T.Vector3(); private wound = 0;
  private readonly now = new T.Matrix4(); private surge = 0; private was = -1; private wet = 0;

  init(ctx: ClientContext) {
    const level = ctx.level;
    if (level?.mission.id !== '13-bus-loop' || !level.world.course) return;
    const { world } = level, floor = (x: number, z: number) => world.groundHeight(x, z, 21.5), land = (x: number, z: number) => world.ground?.heightAt(x, z) ?? 12;
    this.tower = new SiegeTower(ctx.scene, { tier: ctx.tier });
    // Two more: one far off in the rain, the other on its way to the same wall, near enough to count the men on it.
    for (const [a, o, turn, seed] of [[-40, 65, 0.3, 3], [SECOND.a, SECOND.from, -0.1, 4]] as const) {
      const p = edge(a, o), m = new T.Matrix4().makeRotationY(OUT + turn).multiply(new T.Matrix4().makeRotationZ(seed === 3 ? 0.03 : -0.02)).setPosition(p[0], land(p[0], p[2]) - 0.2, p[2]);
      this.others.push({ tower: new SiegeTower(ctx.scene, { seed, breaks: false, tier: ctx.tier }), motion: { now: m, at: (_, out) => out.copy(m), fall: -1, rolled: 0, floor } });
    }
    // From the parapet, where somebody leans over it.
    const eyes = [2, 12, 21, 30].map((a) => edge(a, 0.3, 26.9)), seen = (at: Vec3) => eyes.some((e) => { const d = [at[0] - e[0], at[1] - e[1], at[2] - e[2]], l = Math.hypot(...d); return !ctx.world.raycast(e, [d[0] / l, d[1] / l, d[2] / l], l - 0.6); });
    // And from behind the shoulder of somebody who stands at the wall, where the camera is.
    const lens = edge(9, -4.2, 28), full = (at: Vec3) => { const d = [at[0] - lens[0], at[1] - lens[1], at[2] - lens[2]], l = Math.hypot(...d); return !ctx.world.raycast(lens, [d[0] / l, d[1] / l, d[2] / l], l - 0.6); };
    this.inferno = new Inferno(ctx.scene); this.host = new Host(ctx, floor, seen, full); this.volley = new Volley(ctx.scene, ctx.tier === 'low' ? 24 : 96); void this.host.init(ctx).catch((e) => console.warn('Siege host', e));
    this.air = new Air(ctx, []); // Ten lamps for all the torches are enough, and cost half of what twenty-two do.
    this.fires = new Fires({ ...ctx, tier: 'low' }, 96);
    this.dress(ctx);
    // What it is pulled by, as long as there is room in front of it.
    const b = new Build(0); for (const x of [-1.6, 1.6]) { b.rope(0x6f5d40, [x, 0.95, -3.4], [x, 1.02, -14], 0.09, 0.22); b.rope(0x6f5d40, [x, 1.02, -14], [x, 1.02, -26], 0.09, 0.05); }
    this.ropes = new T.Mesh(b.bake(), skin()); this.ropes.matrixAutoUpdate = false; this.ropes.frustumCulled = false; this.ropes.name = 'siege/ropes'; ctx.scene.add(this.ropes);
    const own = (g: T.BufferGeometry, name: string) => { const o = new T.Mesh(g, skin()); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = o.visible = false; o.frustumCulled = false; o.name = 'siege/' + name; ctx.scene.add(o); return o; };
    LADDERS.forEach((_, i) => this.ladders.push(own(lookOf('ladder', i, 0), 'ladder' + i)));
    const w = new Build(ctx.tier === 'low' ? 1 : 0); scaffold(w); const g = w.bake(); for (let i = 0; i < STAGES.length; i++) this.stages.push(own(g, 'scaffold' + i));
    const d = new Build(0); drum(d); this.drum = own(d.bake(), 'drum'); const c = new Build(0); c.chain([0, 0, 0], [0.001, -1, 0], 0.05, 0); this.hung = own(c.bake(), 'chain'); const e = new Build(0); ring(e); this.ring = own(e.bake(), 'eye');
    for (let i = 0; i < 2; i++) this.inside.push(render.lights.add({ position: [0, -500, 0], color: 0xff7c2c, candela: 0, radius: 9, flicker: 0.3 }));
    // One cold light against all the warm ones, set up beside the generator and turned on the tower.
    const lamp = edge(-1.8, -8.4, 27.78); this.search = render.lights.add({ position: lamp, direction: [0, 0, 1], angle: 0.2, softness: 0.5, candela: 0, radius: 90, color: 0xdfe9ff, shadow: true });
    this.beam = new Beam(ctx, lamp, edge(15, 14, 28), 0.3, 4.4);
    for (const [a, o] of [[-2.2, -8.8], [44, -7]] as const) this.work.push(render.lights.add({ position: edge(a, o, 27.1), direction: this.towards(edge(a, o, 27.1), a < 0 ? edge(9, -6, 24.9) : edge(33, -7, 24.9)), angle: 1.05, softness: 0.8, candela: 0, radius: 26, color: 0xffe3b4, shadow: false }));
  }
  private dress(ctx: ClientContext) {
    const made = new Map<string, T.BufferGeometry>(), fine = ctx.tier === 'low' ? 1 : 0;
    for (const p of [...DECK, ...CROWN]) {
      const key = p.kind + (p.seed ?? 1); let g = made.get(key); if (!g) made.set(key, (g = lookOf(p.kind, p.seed ?? 1, fine)));
      const o = new T.Mesh(g, skin()), at = edge(p.a, p.o, p.kind === 'crown' ? 26.05 : 24.915); o.position.set(...at); o.rotation.y = OUT + p.turn; o.castShadow = p.kind !== 'arrows'; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; o.name = 'deck/' + p.kind; this.deck.add(o);
    }
    this.deck.name = 'Garage roof'; ctx.scene.add(this.deck);
    const r = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, up: Vec3 = [0, 1, 0];
    for (let i = 0; i < 26; i++) { const kind = (['bloodPool', 'blood', 'mud', 'scorch', 'blood', 'mud'] as const)[i % 6]; render.decals.add({ kind, position: edge(-18 + r(i) * 64, -1.5 - r(i + 40) * 11, 24.93), normal: up, size: (kind === 'mud' ? 2.4 : 1.1) * (0.7 + r(i + 80)), amount: 0.55 + 0.4 * r(i + 9), seed: i, turn: r(i + 20) * 6 }); }
    for (const [a, o] of [[-8.5, -4.6], [30.4, -5.4], [25, -32.6]]) render.decals.add({ kind: 'scorch', position: edge(a, o, 24.93), normal: up, size: 5.2, amount: 0.95, seed: a, turn: a });
  }
  // The small diagonal braces beside the fighting floor in recipe.ts
  // have no collision body. The camera crosses them beside the ladder.
  private uncover?: () => void;
  private braces(on: boolean) {
    if (!on) { this.uncover?.(); this.uncover = undefined; return; }
    if (this.uncover) return;
    this.uncover = hides((x, z) => {
      const m = this.now.elements, dx = x - m[12], dz = z - m[14];
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return null;
      const across = Math.abs(dx*m[0] + dz*m[2]);
      if (Math.abs(across - 2.05) > 0.19) return null;
      const along = dx*m[8] + dz*m[10];
      if (along < -2.43 || along > 2.43 || (along > -1.07 && along < 0.97)) return null;
      const y = m[13] + (along < 0 ? 12.2 + (along + 2.3)*2.6/1.1 : 13.2 + (along - 1.1)*1.6/1.2);
      return [y - 0.34, y + 0.34];
    });
  }
  private paused = 0; private fell = -1;
  reset() { this.paused = 0; this.fell = -1; this.high = 13.1; this.inferno?.reset(); this.rolledIn = this.far = 0; this.tower?.reset(); this.host?.reset(); this.surge = 0; this.was = -1; }
  update(f: Frame, ctx: ClientContext, dt: number) {
    const course = ctx.level?.world.course; if (!this.tower || !course || !ctx.snapshot) return;
    // Where it is follows the clock that moves this player's feet. Whether it is still there follows the picture, like the events do.
    const { state } = course, gone = (ctx.snapshot.course ?? state).gone, eye = ctx.camera.position, clock = drawnAt(ctx, course);
    const roller = course.piece('roller'), keep = course.piece('keep'), arrived = gone.includes(roller), then = state.thens[keep], fall = then ? (clock - then) / 30 : -1, down = fall >= LANDS || (then > 0 && gone.includes(keep));
    // Which of the two pieces is there. After its fall the course knows it no longer, but its parts still lie on the road.
    const i = !arrived ? roller : keep, here = !gone.includes(i) || down, age = arrived ? 0 : course.age(roller, clock);
    put(this.now, course.poseAt(i, down ? then + LANDS * 30 : clock));
    // Its wheels turn with the way it has made, not with the clock.
    const step = Math.hypot(this.now.elements[12] - this.last.x, this.now.elements[14] - this.last.z); if (step < 2) this.rolled -= step; this.last.set(this.now.elements[12], 0, this.now.elements[14]);
    const { world } = ctx.level!, floor = (x: number, z: number) => world.groundHeight(x, z, 21.5);
    // It stops for a moment while somebody is still on it: the mission holds its clock.
    this.paused = fall < 4 ? 0 : fall < 5.4 && this.fell >= 4 ? Math.max(0, this.paused + dt - (fall - this.fell)) : this.paused; this.fell = fall;
    const motion: Motion = { now: this.now, at: (s, out) => put(out, course.poseAt(keep, then + s * 30)), fall: down ? Math.max(fall, LANDS + 0.01) : fall, hung: this.paused, rolled: this.rolled, floor };
    this.braces(here && arrived && fall < 0 && Math.hypot(eye.x - this.now.elements[12], eye.z - this.now.elements[14]) < 12);
    this.tower.update(here ? motion : null, eye);
    const near = Math.hypot(eye.x + 604, eye.z + 54) < 190; for (const o of this.others) o.tower.update(near ? o.motion : null, eye);
    // The host gathers when the tower is on its way, and is gone a minute after it has fallen.
    const rolls = !arrived && age > 0, docked = f.has('tower/bridge') && f.age('tower/bridge') > 1.9 && fall < 0, on = here && (rolls || arrived) && motion.fall < 60 && near;
    this.surge += ((docked ? 1 : f.has('tower/comes') ? 0.45 : 0) - this.surge) * Math.min(1, dt * 0.7);
    this.approach(f, floor, fall);
    const scene: Scene | null = on ? { motion, rolling: rolls && age < ROLL - 7.5, docked, surge: this.surge, loud: f.recent('tower/street', 9), fire: this.inferno!.level, stage: (k, at, out) => this.stage(k, at, out, floor), second: this.second, t: f.t, eye, players: [] } : null;
    this.host?.update(scene, dt, ctx);
    this.ropes!.visible = !!scene?.rolling; if (scene?.rolling) { this.ropes!.matrix.copy(this.now); this.ropes!.matrixWorldNeedsUpdate = true; }
    for (const [k, o] of this.stages.entries()) { o.visible = on && f.has('tower/creak'); if (!o.visible) continue; o.userData.burn = fall > LANDS ? 0.5 : 0; this.stage(k, motion.fall, o.matrix, floor); o.matrixWorldNeedsUpdate = true; }
    const lee = f.s.people?.find((p) => p.id === 'lee')?.position;
    if (here) { this.inferno!.update(f, ctx, dt, this.tower, this.now, motion.fall, lee ?? edge(9.5, -4, 24.9)); this.plough(f, ctx, dt, motion.fall); }
    this.gear(f, here && !down && arrived, dt);
    this.lights(f, motion, here && !down, on, dt, floor);
  }
  /** The scaffolds and the second tower come up while everybody looks over the wall. Somebody who joins late finds them there. */
  private approach(f: Frame, floor: (x: number, z: number) => number, fall: number) {
    const go = f.has('tower/street') ? f.age('tower/street') : f.has('tower/bridge') || fall >= 0 ? 99 : -1, ease = (k: number) => k * k * (3 - 2 * k); this.rolledIn = go < 0 ? 0 : go;
    this.far = ease(Math.min(1, Math.max(0, go / 26))); const o = SECOND.from + (SECOND.to - SECOND.from) * this.far, p = edge(SECOND.a, o);
    this.second.makeRotationY(OUT - 0.1).multiply(this.turn.makeRotationZ(-0.02 + 0.006 * Math.sin(f.t * 1.7) * (this.far > 0 && this.far < 1 ? 1 : 0))).setPosition(p[0], floor(p[0], p[2]) - 0.15, p[2]); const other = this.others[1]; other.motion.now.copy(this.second); other.motion.rolled = o;
  }
  /** Where a scaffold is. When the tower comes down beside it, it goes over with it. */
  private stage(k: number, fall: number, out: T.Matrix4, floor: (x: number, z: number) => number) {
    const { a, late } = STAGES[k], u = Math.min(1, Math.max(0, (this.rolledIn - 1.5 - late) / 10)), o = 24 + (3.55 - 24) * u * u * (3 - 2 * u), p = edge(a, o), ground = floor(p[0], p[2]), over = Math.min(1, Math.max(0, (fall - 8.7 - k * 0.25) / 1.05)), lean = 1.46 * over * over, foot = 1.85;
    // Its floor is always one metre below the crown of the wall, whatever the street does.
    const y = 25.12 - SCAFFOLD + (ground - 13.32) * 0.2; out.makeRotationY(OUT); if (lean) out.multiply(this.turn.makeTranslation(foot, 0, 0)).multiply(this.turn.makeRotationZ(-lean)).multiply(this.turn.makeTranslation(-foot, 0, 0));
    out.elements[12] += p[0]; out.elements[13] += y + (ground + 0.9 - y) * over; out.elements[14] += p[2]; return out;
  }
  /** A bus through what is left of it: everything flies to the sides, and what still glows shows it. */
  private plough(f: Frame, ctx: ClientContext, dt: number, fall: number) {
    if (fall < LANDS + 1.2) return;
    const cars = f.s.vehicles.filter((v) => Math.hypot(v.velocity[0], v.velocity[2]) > 0.8 && Math.hypot(v.position[0] + 610, v.position[2] + 63) < 34).map((v) => { const [x, y, z, w] = v.rotation; return { at: v.position, yaw: Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x)), half: (v.kind === 'bus' ? [1.3, 6] : [1, 2.3]) as [number, number] }; });
    const fx = combatFor(ctx)?.fx; let left = 3;
    this.tower!.drive(cars, dt, (at, big) => {
      if (!big && left-- <= 0) return;
      if (fx) this.inferno!.sparks(fx, at, big ? 30 : 5, big ? 8 : 4.5); for (let i = 0; i < (big ? 5 : 1); i++) this.air!.puff({ x: at[0] + (i - 2) * 0.5, y: at[1] + 0.4, z: at[2], size: big ? 1.6 : 0.8, grow: 1.7, rise: 1.1, dx: (i - 2) * 0.7, dz: (i % 2 ? 1 : -1) * 0.9, life: 5, alpha: 0.6, tone: 0.9 });
    });
  }
  events(events: readonly SimEvent[], ctx: ClientContext) {
    if (!this.host?.count) return;
    for (const e of events) {
      if (e.type === 'mission' && e.phase === 'bus/wreck') { const fx = combatFor(ctx)?.fx; if (fx) this.inferno!.sparks(fx, edge(25, 12, 13.6), 70, 9); }
      if (e.type !== 'shot') continue;
      const at = this.host.shoot(e.origin, e.direction, (far) => !ctx.world.raycast(e.origin, e.direction, far)), fx = at && combatFor(ctx)?.fx; if (!at || !fx) continue;
      for (let i = 0; i < 3; i++) { const p = fx.particles.emit(TILE.blood, at, 0x5a0f0b, 0.5 + 0.25 * i, 0.42, 0.75); p.vel.set(e.direction[0] * (1 + i), 0.6, e.direction[2] * (1 + i)); p.growth = 1.2; }
    }
  }
  /** Two ladders on the wall, and the winch that lifts the iron eye out of reach. */
  private gear(f: Frame, stands: boolean, dt: number) {
    const m = this.tmp, k = this.turn, up = f.age('ladders/up'), early = f.has('tower/bridge') && !f.has('ladders/up') ? f.age('tower/bridge') - 3.4 : -1, over = f.has('big/falls') ? f.age('big/falls') : -1;
    this.ladders.forEach((o, i) => {
      const pushed = f.has(LADDERS[i].id + '/topple') ? f.age(LADDERS[i].id + '/topple') : over, foot = ladderFoot(i);
      o.visible = (up >= 0 || early > 0) && !(pushed > 40) && (LADDERS[i].id === 'ladderNear' || f.has('ladders/both')); if (!o.visible) return;
      // It swings up in front of the wall, knocks against it, stands, and one day goes over backwards.
      const rise = up >= 0 ? 1 : Math.min(1, early / 1.1), s = rise * rise * (3 - 2 * rise), knock = up >= 0 && up < 0.6 ? Math.sin(up * 26) * 0.02 * (1 - up / 0.6) : 0, fall = pushed > 0 ? Math.min(1.72, 0.04 * (Math.exp(pushed * 2.6) - 1)) : 0;
      const lean = -0.194 + (1 - s) * 1.6 + knock + fall; m.makeRotationY(OUT).multiply(k.makeRotationX(lean)).multiply(k.makeScale(1, 1.05, 1)).setPosition(...foot); o.matrix.copy(m); o.matrixWorldNeedsUpdate = true;
    });
    const drumAt: Vec3 = [-1.62, 12.8, 0.35]; this.drum!.visible = this.hung!.visible = this.ring!.visible = stands; if (!stands) return;
    const winds = f.has('winch/turns') && !(f.has('winch/free') && f.age('winch/free') < f.age('winch/turns')); this.wound += winds ? dt * 3.4 : f.recent('winch/free', 1.1) ? -dt * 19 : 0;
    this.drum!.matrix.copy(this.now).multiply(k.makeTranslation(...drumAt)).multiply(k.makeRotationX(this.wound)); this.drum!.matrixWorldNeedsUpdate = true;
    // The eye: wound up under the floor above, let go, and at last with the cable in it. It is always where the tower is.
    const loose = f.has('winch/free') ? f.age('winch/free') : -1, taut = f.has('hook/taut'), low = 13.1, tall = Math.min(WOUND, 14.72);
    if (loose >= 0 || taut) this.high = loose >= 0 && loose < 0.45 ? tall - (tall - low) * (loose / 0.45) ** 2 : low + (loose >= 0.45 && loose < 1 ? 0.16 * Math.abs(Math.sin((loose - 0.45) * 11)) * (1 - loose) : 0);
    else if (winds) this.high = Math.min(tall, this.high + dt * 1.5); else this.high = low;
    const shake = winds ? 0.03 : 0, t = f.t, from = point(this.now, [0, 14.92, 2.1]), to = point(this.now, [shake * Math.sin(t * 9), this.high + 0.36, 2.1 + shake * Math.sin(t * 7)]);
    // Free it hangs straight down, whatever the tower does. The cable pulls it in line with the posts.
    const long = Math.max(0.03, from[1] - to[1]); this.at3.set(...from); this.dir.set(taut ? to[0] - from[0] : 0, taut ? to[1] - from[1] : -long, taut ? to[2] - from[2] : 0); const l = this.dir.length(); this.q.setFromUnitVectors(this.size.set(0, -1, 0), this.dir.divideScalar(l));
    this.hung!.matrix.compose(this.at3, this.q, this.size.set(1, l, 1)); this.at3.addScaledVector(this.dir, l); this.ring!.matrix.compose(this.at3, this.q, this.size.set(1, 1, 1)); if (winds) this.ring!.matrix.multiply(k.makeRotationY(Math.sin(t * 7) * 0.5));
    this.hung!.matrixWorldNeedsUpdate = this.ring!.matrixWorldNeedsUpdate = true;
  }
  private readonly turn = new T.Matrix4();
  private readonly last = new T.Vector3(); private rolled = 0;
  private lights(f: Frame, motion: Motion, stands: boolean, on: boolean, dt: number, floor: (x: number, z: number) => number) {
    const { now, fall } = motion, t = f.t, air = this.air!;
    const blaze = (this.host?.torches ?? []).slice(0, 96).map((at, i) => ({ at, size: 0.5, seed: i })); this.fires!.set(blaze);
    this.fires!.update(this.eyeOf(f, now));
    this.inside.forEach((l, k) => l.set({ position: point(now, k ? [-0.4, 9.7, -0.6] : [0.4, 5.6, 0.4]), candela: stands && on ? (k ? 1500 : 1900) * (0.88 + 0.12 * Math.sin(t * 9 + k * 2)) : 0 }));
    // The work lamps run on petrol and cough. The searchlight looks for the tower's head, and finds the dust when it is gone.
    const dead = f.has('tower/falls') && f.age('tower/falls') > 2.6, cough = Math.sin(t * 23) * Math.sin(t * 3.1) > 0.86 ? 0.35 : 1, up = f.is('tower') || f.recent('tower/falls', 60);
    for (const [k, l] of this.work.entries()) l.set({ candela: up ? (k ? 16000 : 38000) * cough : 0 });
    const lamp = edge(-1.8, -8.4, 27.78), sway = Math.sin(t * 0.31) * 0.5 + Math.sin(t * 0.83) * 0.2, aim = dead ? edge(22 + sway * 6, 13, 16) : point(now, [sway * 1.6, 13.6 + sway * 1.4, -1]), way: Vec3 = [aim[0] - lamp[0], aim[1] - lamp[1], aim[2] - lamp[2]], far = Math.hypot(...way) || 1;
    // It stands in a drum of its own on top of the lamps, and the light begins in front of the glass, or its own housing shades it.
    this.search!.set({ position: [lamp[0] + (way[0] / far) * 0.6, lamp[1] + (way[1] / far) * 0.6, lamp[2] + (way[2] / far) * 0.6], candela: up && on && far < 80 ? (dead ? 45000 : 190000) * cough : 0 }); this.search!.direction.set(way[0] / far, way[1] / far, way[2] / far);
    const long = Math.min(34, far + 5); this.beam!.aim(lamp, [lamp[0] + (way[0] / far) * long, lamp[1] + (way[1] / far) * long, lamp[2] + (way[2] / far) * long]); this.beam!.set(up && on && far < 80 ? 95 * cough : 0);
    // Water and dirt where it comes down: first a sheet thrown out to the sides, then a bank that stands in the rain and sinks.
    const hit = (mark: number) => this.was < mark && fall >= mark && fall < mark + 1; if (fall < 0) this.was = -1;
    const cloud = (at: Vec3, n: number, size: number, out: number, high: number, tone: number, alpha: number, life: number) => { for (let i = 0; i < n; i++) { const a = i * 2.399, r = Math.sqrt(i / n), k = 0.6 + ((i * 37) % 40) / 50; air.puff({ x: at[0] + Math.cos(a) * r * 2.4, y: at[1] + 0.5, z: at[2] + Math.sin(a) * r * 2.4, size: size * k, grow: size * 1.1, rise: high * k, dx: Math.cos(a) * out * k, dz: Math.sin(a) * out * k, life: life * k, alpha, tone }); } };
    if (hit(3.4)) cloud(aboard(0, 11.4, -10.2), 14, 1.4, 1.6, 0.7, 1.5, 0.7, 6);
    if (hit(6.2)) cloud(aboard(1.4, 11.2, -10.6), 26, 1.9, 2.4, 0.9, 1.5, 0.8, 8);
    if (hit(LANDS - 0.05)) for (const [k, y] of [2, 6, 10, 14, 18].entries()) { const p = point(motion.at(LANDS, this.tmp), [1.5, y, 0]), at: Vec3 = [p[0], floor(p[0], p[2]), p[2]]; cloud(at, 18, 2.7, 4.8, 2.6, 1.55, 0.85, 12); if (k % 2 === 0) cloud(at, 9, 1.1, 7.5, 5.4, 2.4, 0.6, 1.7); }
    if (fall >= 0) this.was = fall;
    // Oily smoke from what burns in the field. It stands behind the tower, higher than the wall, for everybody on the roof.
    this.smoke -= dt; if ((on || f.recent('tower/falls', 60)) && this.smoke < 0) { this.smoke = 0.24; const k = Math.floor(t * 3.1) % 3, [a, o, y] = ([[-5, 21, 15], [33, 30, 14.6], [8, 47, 14.8]] as const)[k], at = edge(a + Math.sin(t * 5) * 0.7, o, y); air.puff({ x: at[0], y: at[1], z: at[2], size: 2.4, grow: 2.1, rise: 3.3, dx: 0.9, dz: 0.4, life: 12, alpha: 0.9, tone: 0.07 }); }
    this.volley!.update(f.has('tower/bridge') && !f.has('tower/falls') ? f.age('tower/bridge') - 1.2 : f.has('tower/falls') && f.has('tower/bridge') && f.age('tower/falls') < 90 ? f.age('tower/bridge') - f.age('tower/falls') - 1.2 : -1);
    // Hooves are not here, but four hundred feet in standing water are.
    this.wet -= dt; if (on && motion.rolled && this.wet < 0 && fall < 0 && this.host!.count) { this.wet = 0.5; const p = point(now, [(Math.sin(t * 7) * 3), 0.3, 4]); air.puff({ x: p[0], y: p[1] + 0.4, z: p[2], size: 1.1, grow: 1, rise: 0.25, life: 3.4, alpha: 0.13, tone: 0.8 }); }
    air.update(Math.min(dt, 0.1), [-604, 14, -54], 60);
  }
  private towards(a: Vec3, b: Vec3): Vec3 { const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l]; }
  private readonly tmp = new T.Matrix4(); private readonly eye = new T.Vector3();
  /** The torches near the tower matter most, wherever the camera is. */
  private eyeOf(f: Frame, now: T.Matrix4) { const p = f.s.players.find((q) => q.health > 0)?.position ?? [now.elements[12], 0, now.elements[14]]; return this.eye.set((p[0] + now.elements[12]) / 2, 14, (p[2] + now.elements[14]) / 2); }
  dispose() { this.braces(false); this.inferno?.dispose(); for (const o of this.stages) o.removeFromParent(); this.tower?.dispose(); for (const o of this.others) o.tower.dispose(); this.deck.removeFromParent(); this.air?.dispose(); this.fires?.dispose(); this.beam?.dispose(); this.volley?.dispose(); for (const l of [...this.inside, ...this.work, ...(this.search ? [this.search] : [])]) l.remove(); this.ropes?.removeFromParent(); for (const o of [...this.ladders, this.drum, this.hung, this.ring]) o?.removeFromParent(); }
}
