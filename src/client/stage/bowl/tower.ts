import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { render, type LocalLight } from '../../render/api.ts';
import { toWorld, type Course, type Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { bowl } from '../../../../content/missions/04-new-year/places.ts';
import { BEAT, HOLD, MAST, TOWER } from '../../../../content/missions/04-new-year/moment.ts';
import { Part } from '../kit.ts';
import { clamp, type Frame } from '../score.ts';
import { Beam, type Air } from './air.ts';
import { Fires } from './fires.ts';
import { Flag } from './flag.ts';
import { material } from './kit.ts';
import { basket, cask, chest, LANTERN, LIFT, watchtower } from './watchtower.ts';
import { Build } from '../siege/build.ts';
import { lies, Parted, Wreck } from './wreck.ts';
import { skin } from '../siege/tower.ts';

const iron = 0x26272a, galv = 0x7b8082;
const sides = [-1, 1];

/** The lamp mast from the deck up. Origin at the break, lamps towards +x. */
function mast(p: Part) {
  for (let k = 0; k < 3; k++) p.rod(galv, [0, k * 8.4, 0], [0, k * 8.4 + 8.5, 0], 0.62 - k * 0.1);
  for (const y of [8.4, 16.8]) p.rod(iron, [0, y - 0.1, 0], [0, y + 0.1, 0], 0.76);
  for (let i = 0; i < 46; i++) { p.rod(iron, [-0.34, 0.6 + i * 0.5, -0.22], [-0.34, 0.6 + i * 0.5, 0.22], 0.03); }
  for (const s of sides) p.rod(iron, [-0.34, 0.4, s * 0.22], [-0.3, 23.6, s * 0.22], 0.045);
  for (const y of [22.1, 23, 23.9, 24.8]) p.box(iron, [0.05, y, 0], [0.18, 0.14, 8.2]);
  for (const s of [-3.9, -1.3, 1.3, 3.9]) p.rod(iron, [0.05, 21.9, s], [0.05, 25.1, s], 0.09);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { p.box(iron, [0.22, 22.25 + j * 0.86, (i - 4.5) * 0.8], [0.34, 0.66, 0.68]); }
  p.line(iron, [[-0.3, 21, 0.1], [-1.2, 14, 0.4], [-0.9, 6, 0.9], [-0.4, 0.4, 0.3]], 0.06); p.line(iron, [[-0.3, 20, -0.1], [-0.8, 11, -0.6], [-1.6, 4, -0.9], [-2.2, 0.6, -0.4]], 0.05);
  for (let i = 0; i < 7; i++) p.box(galv, [0.33 * Math.cos(i * 0.9), -0.12, 0.33 * Math.sin(i * 0.9)], [0.05, 0.5, 0.2], [0.5 * Math.sin(i), -0.9 * i, 0.4]);
}
function lenses(p: Part) {
  for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) if ((i * 7 + j * 3) % 11 !== 4) p.box(0xfff1de, [0.41, 22.25 + j * 0.86, (i - 4.5) * 0.8], [0.02, 0.54, 0.56], undefined, 0, 1);
}
const UP = new T.Vector3(0, 1, 0);
/** Which of the loose things on the deck is the fire. */
const BASKET = 3;
/** Draws the two pieces of the course where the course says they are, and what they do to the air. */
const NOWHERE = new T.Matrix4().makeScale(0, 0, 0);

export class Tower {
  private readonly tower = new T.Group(); private readonly mast = new T.Group(); private readonly glass: T.Mesh; private readonly paint: T.Material;
  private readonly stump: T.Mesh; private readonly lamp: LocalLight; private readonly spill: LocalLight; private readonly loads: T.Mesh[] = [];
  private readonly near: T.Mesh; private readonly far: T.Mesh; private readonly wreck: Wreck; private readonly flew = new T.Matrix4(); private readonly fire: Fires; private readonly flag: Flag; private readonly dusk: LocalLight;
  private readonly panes: T.Mesh; private readonly colours: Flag; private readonly pole: T.Mesh; private readonly torch: LocalLight; private readonly embers: LocalLight;
  /** The air in front of the falling bank. */
  private readonly shaft: Beam;
  /** They are up there, and it has not begun: time to show the chip what will be needed. */
  private early = false;
  private readonly m = new T.Matrix4(); private slam = false; private hit = false; private down = false;
  constructor(ctx: ClientContext) {
    this.paint = material();
    const mesh = (draw: (p: Part) => void, to: T.Object3D, paint = this.paint) => { const p = new Part(); draw(p); const o = new T.Mesh(p.bake(), paint); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o; };
    // The tower comes from the siege kit: fine for whoever stands on it, coarser for the field, where it is seen from all evening.
    const low = ctx.tier === 'low', oak = (draw: (b: Build) => void, fine: 0 | 1 | 2, b = new Build(fine)) => { draw(b); const o = new T.Mesh(b.bake(), skin()); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.tower.add(o); return o; };
    const parted = new Parted(low ? 1 : 0); this.near = oak(watchtower, low ? 1 : 0, parted); this.wreck = new Wreck(ctx, this.near.geometry, parted.parts); this.far = oak(watchtower, low ? 2 : 1);
    mesh(mast, this.mast);
    const bright = new T.MeshStandardNodeMaterial({ color: 0x15140f, emissive: 0xfff1de, emissiveIntensity: 0 });
    this.glass = mesh(lenses, this.mast, bright); this.glass.castShadow = false;
    (ctx.level?.mission.course?.pieces?.[0].loose ?? []).forEach((l, i) => this.loads.push(oak(i === BASKET ? basket : l.model === 'barrel' ? cask : chest, low ? 1 : 0)));
    this.fire = new Fires(ctx, 1, 1);
    const w = bowl(-0.3, 0.95), o0 = bowl(0, 0); this.flag = new Flag(ctx, { wind: [w[0] - o0[0], 0, w[2] - o0[2]], design: 2 });
    this.colours = new Flag(ctx, { long: 2.3, high: 1.5, wind: [(w[0] - o0[0]) * 0.3, 0, (w[2] - o0[2]) * 0.3], design: 2 });
    this.pole = new T.Mesh(new T.CylinderGeometry(0.022, 0.028, 3.25, 7), new T.MeshStandardNodeMaterial({ color: 0x4a3827, roughness: 0.85 })); this.pole.castShadow = true; this.pole.frustumCulled = false; ctx.scene.add(this.pole);
    this.embers = render.lights.add({ position: [0, -500, 0], radius: 7.5, candela: 0, color: 0xff883b, shadow: false });
    this.torch = render.lights.add({ position: [0, -500, 0], candela: 0, radius: 13, color: 0xff8a3a, shadow: false });
    // The lantern's panes: sooty, and they shine a little of themselves. Its frame, candle and flame belong to the tower.
    this.panes = new T.Mesh(new T.BoxGeometry(0.17, 0.25, 0.17), new T.MeshStandardNodeMaterial({ color: 0x6b4a22, roughness: 0.35, transparent: true, opacity: 0.34, depthWrite: false, emissive: 0xff8a34, emissiveIntensity: 1.6 }));
    this.panes.position.set(...LANTERN); this.panes.frustumCulled = false; this.near.add(this.panes);
    for (const g of [this.tower, this.mast]) { g.matrixAutoUpdate = false; ctx.scene.add(g); }
    this.tower.name = 'Watch tower'; this.mast.name = 'Lamp mast';
    // What stays standing of it.
    this.stump = mesh((p) => { p.rod(galv, [0, -13.4, 0], [0, 0.35, 0], 0.68); for (let i = 0; i < 8; i++) p.box(iron, [0.31 * Math.cos(i * 0.8), 0.4, 0.31 * Math.sin(i * 0.8)], [0.05, 0.34, 0.17], [0.5 * Math.sin(i), -0.8 * i, 0.4]); }, ctx.scene);
    this.stump.position.set(...bowl(MAST.x, MAST.z, MAST.y)); this.stump.visible = false;
    // The bank keeps burning on the way down, and drags its light over everything.
    this.lamp = render.lights.add({ position: [0, -500, 0], direction: [1, -1, 0], angle: 0.75, softness: 0.6, candela: 0, radius: 130, color: 0xfff1de, shadow: true });
    this.spill = render.lights.add({ position: [0, -500, 0], candela: 0, radius: 46, color: 0xcfe0ff, shadow: false });
    // `shadow: false`: at every spark it won or lost its place among the few lamps with a shadow map, and the whole stand was as bright as day for three pictures.
    this.dusk = render.lights.add({ position: [0, -500, 0], candela: 0, radius: 16, color: 0xff8240, shadow: false });
    this.shaft = new Beam(ctx, [0, 0, 0], [0, -40, 0], 2.2, 11);
  }
  private put(o: T.Object3D, { r, p }: Pose) { this.m.set(r[0], r[3], r[6], p[0], r[1], r[4], r[7], p[1], r[2], r[5], r[8], p[2], 0, 0, 0, 1); o.matrix.copy(this.m); o.matrixWorldNeedsUpdate = true; }
  /** The one everybody runs behind: he has torn the colours off something and holds them up, with a torch in the other hand. */
  private lead(f: Frame, course: Course, tick: number, dt: number) {
    const i = course.piece('stream'), runs = f.is('The tower') && course.state.starts[i] > 0 && tick >= course.state.starts[i] && !f.has('moment/lookback');
    this.colours.shown = this.pole.visible = runs || this.early;
    if (!runs) {
      // Until somebody runs with it this lamp is the lantern on the deck: on the boards, the rail, and on the left side of whoever stands there.
      const k = course.piece('tower'), began = course.state.starts[k] > 0, age = began ? course.age(k, tick) : 0;
      this.torch.set({ position: toWorld(course.poseAt(k, tick), [LANTERN[0], LANTERN[1] + 0.02, LANTERN[2] + 0.12]), candela: f.is('The tower') && age < BEAT.over - BEAT.slam ? 130 * (0.88 + 0.08 * Math.sin(f.t * 9.1) + 0.04 * Math.sin(f.t * 21)) : 0 }); if (this.early) { this.pole.position.set(0, -500, 0); this.colours.update(dt, f.t, [0, -500, 0], [0, -501.5, 0], 0, -600); } return; }
    const pose = course.poseAt(i, tick), foot = toWorld(pose, [8, 0, 0.25]), low = bowl(0, 0, 0.17)[1], bob = 0.06 * Math.abs(Math.sin(f.t * 9)), lean = toWorld(pose, [7.75, 0, 0.3]);
    const hand: Vec3 = [foot[0], low + 1 + bob, foot[2]], top: Vec3 = [lean[0], low + 4.2 + bob, lean[2]], under: Vec3 = [foot[0] + (lean[0] - foot[0]) * 0.5, low + 2.6 + bob, foot[2] + (lean[2] - foot[2]) * 0.5];
    this.pole.position.set((hand[0] + top[0]) / 2, (hand[1] + top[1]) / 2, (hand[2] + top[2]) / 2); this.pole.quaternion.setFromUnitVectors(UP, new T.Vector3(top[0] - hand[0], top[1] - hand[1], top[2] - hand[2]).normalize());
    this.colours.update(dt, f.t, top, under, 0, low + 0.2);
    this.torch.set({ position: toWorld({ ...pose, p: [pose.p[0], low, pose.p[2]] }, [7.6, 2.5, -0.5]), candela: 420 * (0.85 + 0.1 * Math.sin(f.t * 11) + 0.05 * Math.sin(f.t * 23)) });
  }
  /** What stood on the deck does not stop when the deck does: over the rail and up the rows. Their places are in the tower's metres. */
  private fly(o: T.Object3D, tower: Pose, i: number, d: number) {
    const at = toWorld(tower, [o.position.x, o.position.y + LIFT, o.position.z]), e = bowl(-1, i % 2 ? 0.3 : -0.4), c = bowl(0, 0), k = Math.min(d, 0.9), y = at[1] + 2.2 * k - 4.9 * k * k;
    this.m.copy(this.tower.matrix).invert(); const p = new T.Vector3(at[0] + (e[0] - c[0]) * 7 * k, y, at[2] + (e[2] - c[2]) * 7 * k).applyMatrix4(this.m);
    o.position.set(p.x, p.y - LIFT, p.z);
  }
  /** The coals, the colours, and the light of the burning field that comes over the edge as the deck turns its face to the stand. */
  private burn(f: Frame, coals: { at: Vec3; off?: number } | undefined, tower: Pose, age: number, moves: boolean, eye: T.Vector3, dt: number) {
    // The coals end up among the boards on the seats, and there they find something to burn.
    const lit = moves ? age - (BEAT.over - BEAT.slam) - 0.5 : -1;
    const q = lit > 0 ? bowl(-44.9, 38.3, lies(-44.9) + 0.25) : coals && !coals.off ? toWorld(tower, [coals.at[0], coals.at[1] + 0.62, coals.at[2]]) : null;
    // The bank washes the front of the rider in cold light. The rim on
    // his back comes from the real basket and travels with it as it slides.
    const glow = moves ? clamp(age / 0.8) * (1 - clamp((age - 5.5) / 1.1)) : 0;
    this.embers.set(q && glow ? { position: [q[0], q[1] + 0.48, q[2]], candela: glow * (425 + 36 * Math.sin(f.t * 9)) } : { candela: 0 });
    this.fire.set(q ? [{ at: q, size: (lit > 0 ? 0.4 + 0.9 * clamp(lit / 6) : 0.62) + 0.05 * Math.sin(f.t * 9), seed: 5 }] : []); this.fire.update(eye);
    const over = BEAT.over - BEAT.slam, tilt = moves ? clamp((age - (over - 1.9)) / 1.6) : 0;
    // Before that it is what comes up from the lamps of the mast through the dust: cold, low and from their left, so that whoever stands on the dark
    // boards has an outline.
    const cold = moves ? clamp(age / 0.5) * (1 - clamp(tilt * 2.5)) : 0;
    this.dusk.set(tilt * 2.5 >= 1 ? { position: toWorld(tower, [2, 17, 6]), color: 0xff8240, candela: 1500 * tilt * (0.85 + 0.1 * Math.sin(f.t * 8.3) + 0.05 * Math.sin(f.t * 19)) }
      : { position: toWorld(tower, [-4.5, 15.6, 6.5]), color: 0xc4d8ff, candela: 1700 * cold * (0.92 + 0.08 * Math.sin(f.t * 17) * Math.sin(f.t * 5)) });
    // When its pole breaks the cloth goes down with it, onto the rows.
    const falls = moves ? clamp((age - over) / 0.7) ** 2 : 0, drop = (at: Vec3): Vec3 => [at[0], at[1] + (bowl(0, 0, lies(-47.5) + 0.35)[1] - at[1]) * falls, at[2]];
    this.flag.update(dt, f.t, drop(toWorld(tower, [1.94, 18.75, 1.98])), drop(toWorld(tower, [1.92, 16.95, 1.97])), moves ? clamp((age - (over - 0.9)) / 0.7) : 0, bowl(0, 0, 0.3)[1]);
  }
  update(f: Frame, ctx: ClientContext, dt: number, air?: Air) {
    const course = ctx.level?.world.course;
    if (!course) return;
    const tick = (ctx.local as { clock?: number } | null)?.clock ?? f.s.tick, a = course.piece('tower'), b = course.piece('mast');
    const tower = course.poseAt(a, tick), straight = course.poseAt(b, tick);
    // The venue draws the mast while it stands. Ours takes over as it begins to go.
    const age = course.age(b, tick), gone = course.state.starts[b] > 0;
    // The pole tears on one side first, so it turns about itself as it goes: its lamps swing over the deck and end up
    // looking at the sky. Falling straight it would lie on its own light.
    const twist = -0.78 * Math.PI * clamp((age - 0.7) / (BEAT.slam - BEAT.mast - 0.7)) ** 1.6 * (gone ? 1 : 0), c = Math.cos(twist), n = Math.sin(twist), q = straight.r;
    const pole: Pose = { ...straight, r: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => k < 3 ? q[k] * c - q[k + 6] * n : k < 6 ? q[k] : q[k - 6] * n + q[k] * c) };
    this.put(this.tower, tower); this.put(this.mast, pole);
    this.early = !gone && f.is('The tower');
    this.mast.visible = this.stump.visible = gone || this.early;
    // Until it falls they are drawn at no size at all, so that the graphics chip has them when they are wanted. The city's own mast stands there.
    this.stump.scale.setScalar(gone ? 1 : 0); if (!gone) { this.mast.matrix.copy(NOWHERE); this.mast.matrixWorldNeedsUpdate = true; }
    course.loose(a, tick).forEach((l, i) => { const o = this.loads[i]; if (o) { o.position.set(l.at[0], l.at[1] - LIFT, l.at[2]); o.visible = !l.off; } });
    const eye = ctx.camera.position, mid = toWorld(tower, [0, 12, 0]), close = Math.hypot(eye.x - mid[0], eye.y - mid[1], eye.z - mid[2]) < 15;
    const since = course.state.starts[a] > 0 ? course.age(a, tick) - (BEAT.over - BEAT.slam) : -1;
    // The moment it strikes it is no longer one thing.
    this.wreck.update(tower, since, this.early, f.t, dt, air);
    this.near.visible = close && since < 0; this.far.visible = !close && since < 0; for (const o of this.loads) if (!close || since > 0.9) o.visible = false;
    if (since >= 0) this.loads.forEach((o, i) => this.fly(o, tower, i, since));
    this.burn(f, course.loose(a, tick)[BASKET], tower, course.age(a, tick), course.state.starts[a] > 0, eye, dt);
    this.lead(f, course, tick, dt);
    const slam = BEAT.slam - BEAT.mast, struck = BEAT.struck - BEAT.mast, held = slam + HOLD + 0.4, alive = !gone ? 0 : age < slam ? 1 : age < held ? 0.94 + 0.06 * Math.sin(f.t * 41) * Math.sin(f.t * 9) : age < struck ? (Math.sin(f.t * 47) * Math.sin(f.t * 13) > -0.35 ? 0.8 : 0.4)
      : age < struck + 5 ? (Math.sin(f.t * 61) * Math.sin(f.t * 17) > -0.2 ? 0.5 : 0.22) * clamp((struck + 5 - age) / 1.5) : 0;
    const head = toWorld(pole, [0.6, MAST.long - 1.8, 0]), way = toWorld(pole, [9, MAST.long - 1.8 - 3.4 * clamp(1 - age / 2), 0]);
    // On the way down it looks at whoever is on the tower, and only at the end at the seats it is about to hit.
    const deck = toWorld(tower, [0, 13, 0]), far = Math.hypot(deck[0] - head[0], deck[1] - head[1], deck[2] - head[2]) || 1, turn = clamp(age / slam) ** 3 * 0.8,
      at: Vec3 = [0, 1, 2].map((k) => ((deck[k] - head[k]) / far) * (1 - turn) + ((way[k] - head[k]) / 9.05) * turn) as Vec3;
    // Whole until it hits. Then half its lamps are gone, and nobody wants to be blinded by the rest at five metres.
    this.lamp.set({ position: head, candela: (age < slam ? 260000 : age < held ? 210000 : age < struck ? 110000 : 60000) * alive }); this.lamp.direction.set(...at).normalize();
    this.shaft.aim(head, [head[0] + at[0] * 38, head[1] + at[1] * 38, head[2] + at[2] * 38]); this.shaft.set(alive * (age < held ? 60 : 22)); if (this.early) { this.shaft.aim([0, -500, 0], [0, -540, 0]); this.shaft.set(0.011); }
    ((this.glass.material as T.MeshStandardNodeMaterial).emissiveIntensity) = 7800 * alive;
    const arcing = gone && age > slam && age < struck + 14 && Math.sin(f.t * 31) * Math.sin(f.t * 7.3) > 0.45;
    // Lying at the foot of the tower it shines up through the boards, until the tower comes down on it.
    // Kept low: the eye has just opened on dark boards, and the dust should stay the colour of the fires.
    // What it throws on the rows it rolls over, the flash as it lands, and the torn cables afterwards.
    const flash = gone && age > slam ? Math.exp(-(age - slam) * 5) * 60000 : 0, over = toWorld(pole, [0, age < struck ? MAST.long - 5 : 14, 0]);
    // Half the bank burns on where it lies, to the end of the act: the one cold light beside all the fire.
    const cold = gone && age > slam ? (age < struck ? 6000 * alive : 760 + 60 * Math.sin(f.t * 23) * Math.sin(f.t * 7)) : 0;
    this.spill.set({ position: [over[0], over[1] + 3.2, over[2]], candela: flash + cold + (arcing ? (age < struck ? 1500 : 90) : 0) });
    if (!air) return;
    if (!gone) this.slam = this.hit = this.down = false;
    const burst = (at: Vec3, n: number, size: number, up: number, alpha: number) => { for (let i = 0; i < n; i++) { const q = i * 2.399, r = Math.sqrt(i) * size * 0.45; air.puff({ x: at[0] + Math.cos(q) * r, y: at[1] + 0.6 + (i % 3) * 0.5, z: at[2] + Math.sin(q) * r, size, grow: 2.6, rise: up * (0.5 + (i % 4) * 0.25), dx: Math.cos(q) * 1.6, dz: Math.sin(q) * 1.6, life: 9 + (i % 5), alpha, tone: 0.85 }); } };
    if (gone && age > slam && !this.slam) { this.slam = true; for (const u of [4, 9, 14, 19, 24]) burst(toWorld(pole, [0, u, 0]), 5, 2.4, 1.3, 0.42); }
    if (gone && age > slam + 0.4 + HOLD && age < struck && Math.floor(f.t * 14) !== Math.floor((f.t - dt) * 14)) burst(toWorld(pole, [0, MAST.long, 0]), 2, 1.9, 0.9, 0.4);
    if (gone && age > struck && !this.hit) { this.hit = true; burst(bowl(TOWER.x, TOWER.z, 0.5), 12, 2.3, 1.2, 0.45); }
    if (gone && age > BEAT.over - BEAT.mast && !this.down) { this.down = true; /* its dust: bowl/wreck.ts */ }
  }
  dispose() { this.wreck.dispose(); this.stump.removeFromParent(); this.stump.geometry.dispose(); for (const g of [this.tower, this.mast]) { g.removeFromParent(); g.traverse((o) => (o as T.Mesh).geometry?.dispose()); } this.paint.dispose(); (this.glass.material as T.Material).dispose(); this.lamp.remove(); this.spill.remove(); this.dusk.remove(); this.fire.dispose(); this.flag.dispose(); this.colours.dispose(); this.torch.remove(); this.embers.remove(); this.pole.removeFromParent(); this.pole.geometry.dispose(); (this.pole.material as T.Material).dispose(); this.shaft.dispose(); }
}
