import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { sound } from '../lines.ts';
import { clamp, face, mix, type Frame } from '../score.ts';
import type { Moment } from './moments.ts';
import { BedLamp } from './lamp.ts';
import { piece } from '../kit.ts';
import { Lanterns } from './lanterns.ts';
import type { Handhold } from './touch.ts';
import { areas } from '../../../../content/missions/01-quiet-hours/places.ts';
import type { Subject } from './gaze.ts';
import { render, type LocalLight } from '../../render/api.ts';

// Quiet Hours, everything that happens once and around the player. What stays is in ../missions/01.ts.
/** The lights go twice. The first time could be a loose plug. */
const DIP: [number, number][] = [[0, 0.14], [0.5, 0.62], [0.74, 2.05], [2.2, 2.27]];
export const dark = (age: number) => DIP.some(([a, b]) => age >= a && age < b);

export const MORNING: Record<string, Moment> = {
  neighbour: {
    spots: [{ at: areas.nextDoor.center, near: 1.5, far: 40 }], seconds: 6, patience: 5, unseen: 'play',
    draw(f, spot, t) {
      if (t < 0) return;
      // She sees him, points down at the hedge without lowering the phone, and goes back to filming.
      const me = f.s.players[0]?.position, look = t < 1.6 || t > 4.8;
      f.notes = f.notes.filter((n) => n.key !== 'person:neighbour');
      f.actor('person:neighbour', 'neighbour', spot.at, t > 1.2 && t < 4.4 ? 'wave' : 'read', look && me ? face(spot.at, me) : face(spot.at, f.at('hedge')));
      f.light('neighbourPhone', f.at(spot.at, 0, 1.35), 9, 1.6, 0xbfd8ff);
    },
  },
  run: {
    spots: [{ at: [3500, -32.6, -303] }, { at: [3533.4, -32.1, -298.2] }, { at: [3541.6, -32.1, -260.5] }, { at: [3603, -32.7, -300] }], seconds: 14, patience: 1.5, unseen: 'play',
    draw(f, spot, t) {
      if (t < 0) return;
      // Doors open, and everyone runs for a car. One goes back for something.
      const roles = ['student', 'neighbour', 'owner', 'roommate', 'prisoner'];
      for (let i = 0; i < 5; i++) {
        const start = i * 0.7, u = clamp((t - start) / 5.5), a = i * 1.26 + 0.4, from = f.at(spot.at, Math.sin(a) * 2, 0, Math.cos(a) * 2), to = f.at(spot.at, Math.sin(a) * 27, 0, Math.cos(a) * 27);
        const back = i === 2 && t > 3.4, p = back ? mix(mix(from, to, 0.42), from, clamp((t - 3.4) / 2.6)) : mix(from, to, u);
        if (t > start && u < 1) f.actor('flight' + i, roles[i], p, 'run', back ? face(to, from) : face(from, to), { ground: true });
      }
    },
  },
};

/** Beside the young tree at the hedge, so that the balcony has a clear view of all of it. */
const grazing = (f: Frame): Vec3 => f.at('hedge', -2.5, 0, 2.2);
/** The parts of the morning that stand in the world from the start: men with lanterns on two roads. */
export class Morning {
  private river: Lanterns; private front: Lanterns; private lamp: BedLamp; private door: LocalLight; private phone: LocalLight; private saddle: LocalLight;
  private hung = piece('film/saddleLantern', (p) => { p.box(0x2b2723, [0, 0.12, 0], [0.13, 0.02, 0.13]); p.box(0x2b2723, [0, -0.12, 0], [0.14, 0.025, 0.14]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.box(0x2b2723, [x * 0.056, 0, z * 0.056], [0.012, 0.23, 0.012]); p.egg(0xffb45a, [0, -0.02, 0], [0.035, 0.065, 0.035], undefined, 5200); p.box(0x2b2723, [0, 0.17, 0], [0.012, 0.1, 0.012]); });
  constructor(ctx: ClientContext) {
    this.river = new Lanterns(ctx, [3668, -32, -240], [3577, -31.4, -135], 66); this.front = new Lanterns(ctx, [3520, -31.4, -446], [3400, -31, -376], 60);
    // Somebody hung his lantern on the saddle and never came back for it. It is what the balcony sees first.
    this.saddle = render.lights.add({ position: [0, -999, 0], color: 0xffa04a, candela: 0, radius: 15, shadow: true });
    ctx.scene.add(this.hung);
    // The neighbour stands in front of her lit room and looks into her phone, so from next door she is an outline with a face.
    this.door = render.lights.add({ position: [0, -999, 0], color: 0xffb873, candela: 0, radius: 5, shadow: false }); this.phone = render.lights.add({ position: [0, -999, 0], color: 0xbfd8ff, candela: 0, radius: 2.2 });
    // On the corner of the headboard, above the crate.
    this.lamp = new BedLamp(world(-11.43, 0.97, 17.2), YAW); ctx.scene.add(this.lamp.object);
  }
  update(f: Frame, ctx: ClientContext, dt: number) {
    const home = f.id === 'home', halted = f.has('moment/lights'), gone = !home && f.age('horn') > 6;
    this.river.update(f.t, dt, ctx, !halted, !gone); this.front.update(f.t, dt, ctx, !halted, !gone);
    const lady = home ? f.s.people?.find((p) => p.id === 'neighbour')?.position : undefined, look = lady && face(lady, f.at('hedge'));
    if (lady && look !== undefined) {
      const into = way(0, 0, -1); this.door.position.set(lady[0] + into[0] * 0.5, lady[1] + 2.0, lady[2] + into[2] * 0.5); this.phone.position.set(lady[0] - Math.sin(look) * 0.42, lady[1] + 1.42, lady[2] - Math.cos(look) * 0.42);
    }
    this.door.candela = lady && !dark(f.age('moment/power')) ? 150 : 0; this.phone.candela = lady ? 55 : 0;
    this.horse(f); this.lamp.on((home || f.is('run')) && !dark(f.age('moment/power')));
  }
  /** The first horse in setup carries the lantern. Looking away never retires it. */
  private horse(f: Frame) {
    const horse = f.s.vehicles.find(v => v.kind === 'horse');
    this.hung.visible = !!horse && horse.health > 0;
    if (!horse || !this.hung.visible) { this.saddle.candela = 0; return; }
    const { position: p, rotation: [x, y, z, w] } = horse;
    const speed = Math.hypot(horse.velocity[0], horse.velocity[2]);
    const yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
    const sway = Math.sin(f.t * (speed > 1 ? 9 : 1.3)) * (speed > 1 ? 0.16 : 0.03), [bx, , bz] = f.at('balcony'), near_ = Math.sign((bx - p[0]) * Math.cos(yaw) - (bz - p[2]) * Math.sin(yaw)) || 1, side = near_ * 0.56 + sway, sx = p[0] + Math.cos(yaw) * side + Math.sin(yaw) * 0.25, sz = p[2] - Math.sin(yaw) * side + Math.cos(yaw) * 0.25;
    this.saddle.position.set(sx, p[1] + 1.28 + Math.abs(sway) * 0.2, sz); this.saddle.candela = 1300 * (0.94 + 0.06 * Math.sin(f.t * 13)); this.hung.position.copy(this.saddle.position); this.hung.rotation.set(0, yaw, sway * 0.9, 'YXZ');
  }
  dispose() { this.river.dispose(); this.front.dispose(); this.lamp.dispose(); this.door.remove(); this.phone.remove(); this.saddle.remove(); this.hung.removeFromParent(); }
}
/** What a long look is rewarded for, from the balcony and from below. */
export function worth(f: Frame): Subject[] {
  if (f.id !== 'home') return [];
  const lady = f.s.people?.find((p) => p.id === 'neighbour')?.position, list: Subject[] = [
    { id: 'horse', at: f.at(grazing(f), 0, 1.3, 0), size: 5.6 }, { id: 'river', at: f.at('riverLights', 0, 1, 0), size: 46 }, { id: 'front', at: f.at('frontLights', 0, 1, 0), size: 40 },
  ];
  if (lady) list.push({ id: 'neighbour', at: f.at(lady, 0, 1.4, 0), size: 3.4 });
  if (f.has('moment/glow')) list.push({ id: 'glow', at: f.at('glow', 0, 4, 0), size: 190 });
  return list;
}
/** Single sounds that go with signals whatever the player looks at. */
export function heard(id: string, f: Frame, filmed: boolean) {
  const me = f.s.players[0]?.position ?? f.m.start;
  if (id === 'dogs' && !filmed) sound({ id: 'dogs/bark', position: f.at(me, 6, 1, 8), seconds: 2.9 });
  if (id === 'power') sound({ id: 'power/dip', position: f.at(me, 0, 2.4, 0) });
  if (id === 'horn') sound({ id: 'horn/first', position: f.at('frontEntry', 0, 2, 0) });
  if (id === 'lights') sound({ id: 'march/halt', position: f.at('riverLights', 0, 1, 0) });
}

/** The flat, for hands: building 2's frame, heights from the floor. */
const YAW = -2.343226412426047, O: Vec3 = [3522.29, -25.36, -273.05];
const world = (x: number, y: number, z: number): Vec3 => [O[0] + x * Math.cos(YAW) + z * Math.sin(YAW), O[1] + y, O[2] - x * Math.sin(YAW) + z * Math.cos(YAW)];
const way = (x: number, y: number, z: number): Vec3 => { const p = world(x, 0, z); return [p[0] - O[0], y, p[2] - O[2]]; };
export const HOLDS: Handhold[] = [
  // The balcony rail, wherever he comes to it.
  ...Array.from({ length: 9 }, (_, i): Handhold => ({ at: world(-18 + i * 0.5, 1.07, 23.15), normal: [0, 1, 0], along: way(0, 0, 1), reach: 0.75 })),
];
