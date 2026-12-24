import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { render, type LocalLight } from '../../render/api.ts';
import { toWorld, type Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { bowl } from '../../../../content/missions/04-new-year/places.ts';
import { BEAT, MAST, TOWER } from '../../../../content/missions/04-new-year/moment.ts';
import { Part } from '../kit.ts';
import { clamp, type Frame } from '../score.ts';
import { Beam, type Air } from './air.ts';
import { material } from './kit.ts';

const wood = 0x4a3524, dark = 0x2e2219, raw = 0x6b5036, rope = 0x6d5a3c, wine = 0x3f1116, iron = 0x26272a, galv = 0x7b8082, hide = 0x4b3526;
const sides = [-1, 1], wob = (i: number, k = 1) => Math.sin(i * 12.9898 * k + 4.1) * 0.5 + Math.sin(i * 4.1 * k) * 0.5;

/** Fourteen metres of green oak and rope. Origin at the middle of its foot, the ladder on +x, the stand towards -x. */
function timber(p: Part) {
  for (const s of sides) for (const t of sides) {
    for (let k = 0; k < 3; k++) p.rod(k % 2 ? wood : dark, [s * (2.05 - 0.03 * k), k * 4.7 - 0.2, t * (2.05 - 0.03 * k)], [s * (2.02 - 0.03 * k), k * 4.7 + 4.75, t * (2.02 - 0.03 * k)], 0.3 - 0.02 * k);
    for (const y of [0.4, 4.6, 5, 9.3, 9.7, 13.5]) p.rod(rope, [s * 2.02, y, t * 2.02], [s * 2.02, y + 0.24, t * 2.02], 0.37);
  }
  for (let k = 0; k < 3; k++) {
    const y = k * 4.65 + 0.4, top = y + 4.2;
    for (const t of sides) {
      p.rod(k % 2 ? raw : wood, [-2, y, t * 2.12], [2, top, t * 2.12], 0.14); p.rod(wood, [2, y, t * 2.2], [-2, top, t * 2.2], 0.14);
      p.rod(dark, [-2.3, top + 0.2, t * 2.08], [2.3, top + 0.2, t * 2.08], 0.2);
      if (t < 0 || k > 0) { p.rod(raw, [-2.12, y, t * 2], [-2.12, top, -t * 2], 0.13); }
      p.rod(dark, [t * 2.08, top + 0.1, -2.3], [t * 2.08, top + 0.1, 2.3], 0.18);
    }
    // Floors nobody finished.
    if (k < 2) for (let i = 0; i < 9; i++) if ((i * 3 + k) % 7 !== 2) p.box(i % 2 ? wood : raw, [i * 0.46 - 1.84 - (i > 6 ? 0 : 0), top + 0.36, 0.05 * wob(i)], [0.42, 0.06, i > 6 ? 2 : 4.1], [0.01 * wob(i), 0.015 * wob(i, 3), 0]);
  }
  for (let i = 0; i < 11; i++) p.box(i % 3 ? wood : dark, [0, 13.88, i * 0.42 - 2.1], [4.7 + 0.25 * wob(i), 0.13, 0.4], [0, 0.01 * wob(i), 0]);
  // Parapet of whatever was lying about: planks, hides, a road sign with its face to the wall.
  // Towards the stand there is only a rail, so that the marshals could see. It is what everybody lands on.
  for (const y of [14.36, 14.8, 15.14]) p.rod(y > 15 ? raw : wood, [-2.24, y, -2.35], [-2.24, y + 0.03, 2.35], y > 15 ? 0.13 : 0.085);
  for (const z of [-2.2, -1.1, 0, 1.1, 2.2]) p.rod(dark, [-2.24, 13.9, z], [-2.24, 15.2, z], 0.11);
  for (const [ax, at] of [['z', -2.24], ['z', 2.24]] as const) for (let i = 0; i < 10; i++) {
    const u = i * 0.47 - 2.12, high = 1.18 + 0.16 * wob(i + at), box: [Vec3, Vec3] = [[u, 13.94 + high / 2, at], [0.43, high, 0.07]];
    void ax;
    p.box([wood, dark, raw, hide][(i * 5 + (at > 0 ? 2 : 0)) % 4], ...box, [0.02 * wob(i), 0, 0.02 * wob(i, 5)]);
  }
  // The ladder, longer than it needs to be.
  for (const s of sides) p.rod(raw, [2.52, 0, s * 0.27], [2.5, 15.1, s * 0.27], 0.085);
  for (let i = 0; i < 36; i++) p.rod(i % 7 === 3 ? 0x8a6d49 : wood, [2.51, 0.35 + i * 0.4, -0.3], [2.51, 0.35 + i * 0.4 + 0.02 * wob(i), 0.3], 0.05);
  // Cloth, a pole, a bell nobody rings.
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) p.box(i % 4 === 1 ? 0x5e1a1d : wine, [-2.42 - 0.05 * Math.sin(i * 1.7), 13.3 - j * 0.62 - 0.1 * Math.abs(wob(i)), i * 0.42 - 1.7], [0.02, 0.66, 0.44], [0, 0.4 * Math.sin(i * 1.9 + j * 0.4), 0]);
  p.rod(dark, [1.9, 13.9, 1.9], [1.9, 18.2, 1.9], 0.1); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) p.box(j === 2 ? 0x8a7146 : wine, [1.9 - 0.18 - i * 0.24, 17.9 - j * 0.32 - 0.02 * i, 1.9 + 0.06 * Math.sin(i * 1.2 + j)], [0.25, 0.33, 0.015], [0, 0.35 * Math.sin(i * 1.2 + j), 0]);
}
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
const barrel = (p: Part) => { p.egg(wood, [0, 0.45, 0], [0.66, 1, 0.66]); for (const y of [0.18, 0.45, 0.72]) p.ring(iron, [0, y, 0], 0.64, 0.64, [1.571, 0, 0]); };
const crate = (p: Part) => { p.box(raw, [0, 0.33, 0], [0.76, 0.62, 0.74]); for (const s of sides) for (const y of [0.1, 0.56]) p.box(dark, [0, y, s * 0.38], [0.8, 0.1, 0.03]); };

/** Draws the two pieces of the course where the course says they are, and what they do to the air. */
export class Tower {
  private readonly tower = new T.Group(); private readonly mast = new T.Group(); private readonly glass: T.Mesh; private readonly paint: T.Material;
  private readonly stump: T.Mesh; private readonly lamp: LocalLight; private readonly spill: LocalLight; private readonly loads: T.Mesh[] = [];
  /** The air in front of the falling bank. */
  private readonly shaft: Beam;
  private readonly m = new T.Matrix4(); private slam = false; private hit = false; private down = false;
  constructor(ctx: ClientContext) {
    this.paint = material();
    const mesh = (draw: (p: Part) => void, to: T.Object3D, paint = this.paint) => { const p = new Part(); draw(p); const o = new T.Mesh(p.bake(), paint); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o; };
    mesh(timber, this.tower); mesh(mast, this.mast);
    const bright = new T.MeshStandardNodeMaterial({ color: 0x15140f, emissive: 0xfff1de, emissiveIntensity: 0 });
    this.glass = mesh(lenses, this.mast, bright); this.glass.castShadow = false;
    for (const l of ctx.level?.mission.course?.pieces?.[0].loose ?? []) this.loads.push(mesh(l.model === 'barrel' ? barrel : crate, this.tower));
    for (const g of [this.tower, this.mast]) { g.matrixAutoUpdate = false; ctx.scene.add(g); }
    this.tower.name = 'Watch tower'; this.mast.name = 'Lamp mast';
    // What stays standing of it.
    this.stump = mesh((p) => { p.rod(galv, [0, -13.4, 0], [0, 0.35, 0], 0.68); for (let i = 0; i < 8; i++) p.box(iron, [0.31 * Math.cos(i * 0.8), 0.4, 0.31 * Math.sin(i * 0.8)], [0.05, 0.34, 0.17], [0.5 * Math.sin(i), -0.8 * i, 0.4]); }, ctx.scene);
    this.stump.position.set(...bowl(MAST.x, MAST.z, MAST.y)); this.stump.visible = false;
    // The bank keeps burning on the way down, and drags its light over everything.
    this.lamp = render.lights.add({ position: [0, -500, 0], direction: [1, -1, 0], angle: 0.75, softness: 0.6, candela: 0, radius: 130, color: 0xfff1de, shadow: true });
    this.spill = render.lights.add({ position: [0, -500, 0], candela: 0, radius: 46, color: 0xcfe0ff });
    this.shaft = new Beam(ctx, [0, 0, 0], [0, -40, 0], 2.2, 11);
  }
  private put(o: T.Object3D, { r, p }: Pose) { this.m.set(r[0], r[3], r[6], p[0], r[1], r[4], r[7], p[1], r[2], r[5], r[8], p[2], 0, 0, 0, 1); o.matrix.copy(this.m); o.matrixWorldNeedsUpdate = true; }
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
    this.mast.visible = this.stump.visible = gone;
    course.loose(a, tick).forEach((l, i) => { const o = this.loads[i]; if (o) { o.position.set(...l.at); o.visible = !l.off; } });
    const slam = BEAT.slam - BEAT.mast, struck = BEAT.struck - BEAT.mast, alive = !gone ? 0 : age < slam ? 1 : age < struck ? (Math.sin(f.t * 47) * Math.sin(f.t * 13) > -0.35 ? 0.8 : 0.4)
      : age < struck + 5 ? (Math.sin(f.t * 61) * Math.sin(f.t * 17) > -0.2 ? 0.5 : 0.22) * clamp((struck + 5 - age) / 1.5) : 0;
    const head = toWorld(pole, [0.6, MAST.long - 1.8, 0]), way = toWorld(pole, [9, MAST.long - 1.8 - 3.4 * clamp(1 - age / 2), 0]);
    // On the way down it looks at whoever is on the tower, and only at the end at the seats it is about to hit.
    const deck = toWorld(tower, [0, 13, 0]), far = Math.hypot(deck[0] - head[0], deck[1] - head[1], deck[2] - head[2]) || 1, turn = clamp(age / slam) ** 3 * 0.8,
      at: Vec3 = [0, 1, 2].map((k) => ((deck[k] - head[k]) / far) * (1 - turn) + ((way[k] - head[k]) / 9.05) * turn) as Vec3;
    // Whole until it hits. Then half its lamps are gone, and nobody wants to be blinded by the rest at five metres.
    this.lamp.set({ position: head, candela: (age < slam ? 260000 : age < struck ? 110000 : 60000) * alive }); this.lamp.direction.set(...at).normalize();
    this.shaft.aim(head, [head[0] + at[0] * 38, head[1] + at[1] * 38, head[2] + at[2] * 38]); this.shaft.set(alive * (age < slam ? 60 : 22));
    ((this.glass.material as T.MeshStandardNodeMaterial).emissiveIntensity) = 7800 * alive;
    const arcing = gone && age > slam && age < struck + 14 && Math.sin(f.t * 31) * Math.sin(f.t * 7.3) > 0.45;
    // Lying at the foot of the tower it shines up through the boards, until the tower comes down on it.
    // Kept low: the eye has just opened on dark boards, and the dust should stay the colour of the fires.
    // What it throws on the rows it rolls over, the flash as it lands, and the torn cables afterwards.
    const flash = gone && age > slam ? Math.exp(-(age - slam) * 5) * 60000 : 0, over = toWorld(pole, [0, age < struck ? MAST.long - 5 : 14, 0]);
    this.spill.set({ position: [over[0], over[1] + 3.2, over[2]], candela: flash + (age > slam && age < struck ? 6000 : age < struck + 5 ? 900 : 0) * alive + (arcing ? (age < struck ? 3000 : 350) : 0) });
    if (!air) return;
    if (!gone) this.slam = this.hit = this.down = false;
    const burst = (at: Vec3, n: number, size: number, up: number, alpha: number) => { for (let i = 0; i < n; i++) { const q = i * 2.399, r = Math.sqrt(i) * size * 0.45; air.puff({ x: at[0] + Math.cos(q) * r, y: at[1] + 0.6 + (i % 3) * 0.5, z: at[2] + Math.sin(q) * r, size, grow: 2.6, rise: up * (0.5 + (i % 4) * 0.25), dx: Math.cos(q) * 1.6, dz: Math.sin(q) * 1.6, life: 9 + (i % 5), alpha, tone: 0.85 }); } };
    if (gone && age > slam && !this.slam) { this.slam = true; for (const u of [4, 9, 14, 19, 24]) burst(toWorld(pole, [0, u, 0]), 5, 2.4, 1.3, 0.42); }
    if (gone && age > slam + 0.4 && age < struck && Math.floor(f.t * 14) !== Math.floor((f.t - dt) * 14)) burst(toWorld(pole, [0, MAST.long, 0]), 2, 1.9, 0.9, 0.4);
    if (gone && age > struck && !this.hit) { this.hit = true; burst(bowl(TOWER.x, TOWER.z, 0.5), 12, 2.3, 1.2, 0.45); }
    if (gone && age > BEAT.over - BEAT.mast && !this.down) { this.down = true; burst(bowl(-44, TOWER.z, 2.4), 20, 2.8, 1.5, 0.5); }
  }
  dispose() { this.stump.removeFromParent(); this.stump.geometry.dispose(); for (const g of [this.tower, this.mast]) { g.removeFromParent(); g.traverse((o) => (o as T.Mesh).geometry?.dispose()); } this.paint.dispose(); (this.glass.material as T.Material).dispose(); this.lamp.remove(); this.spill.remove(); this.shaft.dispose(); }
}
