import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { Bodies, type Build } from '../../../physics/bodies.ts';
import { Kind, Space } from '../../../physics/space.ts';
import { STEP } from '../../../shared/over.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { withinVehicle } from '../../../shared/vehicle.ts';
import { World } from '../../../sim/world.ts';
import type { Frame, Note } from '../score.ts';

// Everybody whom only the stage knows is moved by the same engine as everybody else. Where a mission or a scene puts somebody is where it wants him. Here
// he goes there on his own feet, past walls, furniture, cars, soldiers, players and the others, and where he gets to is where everything after this draws him.

const LINK = 1 / 30,
  /** Metres from the lens within which somebody is a body, and from which he is none any more. */ NEAR = 48, FAR = 56,
  /** Metres round somebody on stage in which a soldier or a player counts. */ BESIDE = 4;
const PERSON: Build = { r: 0.27, h: 1.66, mass: 75 }, SEATED: Build = { r: 0.24, h: 1.2, mass: 75 }, MAN: Build = { r: 0.28, h: 1.72, mass: 85 }, RIDER: Build = { r: 0.35, h: 2.45, mass: 560 };

/** They sit, lie, swim or climb: the chair, the bed or the water is where the author put them. Whoever comes by goes round those who sit. */
const SITS = new Set(['sit', 'sitShake', 'sitHold', 'sitDuck', 'sitMouth', 'sitHead', 'write', 'wrap', 'eat', 'kerb', 'despair', 'huddle', 'floor', 'floorHug', 'asleep', 'borne']),
  LIES = new Set(['lie', 'start', 'swim', 'afloat', 'vault', 'hauled', 'trip', 'felled', 'rises']),
  /** One of them has hold of the other. They stand nearer to each other than anybody else may, but in no wall. */
  HELD = new Set(['lead', 'led', 'clutch', 'hug', 'hugged', 'haul', 'comfort', 'support', 'tend', 'help', 'case']);
const DOWN = new Set([ANIMS.indexOf('death'), ANIMS.indexOf('knockdown'), ANIMS.indexOf('getUp')]);

interface Stood { id: number; seen: number; /** Where the engine had him one beat ago, and now. */ from: Vec3; to: Vec3; body: boolean; aside: [number, number] }

export class Room {
  private bodies: Bodies | null = null;
  private world: World | null = null;
  private readonly bare = new World([]);
  private readonly people = new Map<string, Stood>();
  private next = 1;
  private beat = 0;
  private frame = 0;
  /** For measurements: how many of them are bodies now. */
  get size() { return this.bodies?.all.size ?? 0; }

  reset() {
    this.bodies?.space.free();
    this.bodies = this.world = null;
    this.people.clear();
    this.beat = 0;
  }

  /** Sets `position` of everybody among the notes to where he really is. `runs`: the players and how fast they are. */
  place(f: Frame, ctx: ClientContext, dt: number, runs: readonly { at: Vec3; vx: number; vz: number }[]) {
    const world = ctx.level?.world ?? this.bare, eye = ctx.camera.position;
    if (world !== this.world) { this.reset(); this.world = world; this.bodies = new Bodies(new Space(world)); }
    this.frame++;
    const here: [Note, Stood, 'free' | 'sits' | 'held' | 'sim'][] = [];
    for (const n of f.notes) {
      if (n.model !== 'actor' || !Number.isFinite(n.position[0])) continue;
      const how = wayOf(n, f), known = this.people.get(n.key), reach = known?.body ? FAR : NEAR;
      if (!how || (n.position[0] - eye.x) ** 2 + (n.position[1] - eye.y) ** 2 + (n.position[2] - eye.z) ** 2 > reach * reach) { if (known) known.body = false; continue; }
      const s = known ?? { id: this.next++, seen: 0, from: [...n.position], to: [...n.position], body: false, aside: [0, 0] as [number, number] };
      if (!known) this.people.set(n.key, s);
      s.seen = this.frame;
      here.push([n, s, how]);
    }
    for (const [key, s] of this.people) if (this.frame - s.seen > 30) this.people.delete(key);
    this.beat = Math.min(this.beat + dt, 3 * LINK);
    // Whoever has just come on stage is not seen where he does not fit, not even for one picture.
    const fresh = here.some(([, s, how]) => !s.body && how !== 'sim');
    if (fresh && this.beat < LINK) this.beat = LINK;
    while (this.beat >= LINK) { this.beat -= LINK; this.step(f, here, runs); }
    const k = this.beat / LINK;
    for (const [n, s, how] of here) {
      if (how === 'sits' || how === 'sim') continue;
      const [x, y, z] = n.position;
      n.position = [s.from[0] + (s.to[0] - s.from[0]) * k, y, s.from[2] + (s.to[2] - s.from[2]) * k];
      // Pushed onto a kerb or down from it he stands on what is there.
      if (Math.hypot(n.position[0] - x, n.position[2] - z) < 0.03 || y - world.groundHeight(x, z, y + STEP) > 0.3) continue;
      const floor = world.groundHeight(n.position[0], n.position[2], y + STEP);
      if (y - floor < 0.75) n.position[1] = floor;
    }
  }

  private step(f: Frame, here: readonly [Note, Stood, 'free' | 'sits' | 'held' | 'sim'][], runs: readonly { at: Vec3; vx: number; vz: number }[]) {
    const bodies = this.bodies!, among: [number, number, number, Stood][] = [];
    for (const [n, s, how] of here) {
      const [x, , z] = n.position;
      let y = n.position[1];
      if (n.ground) { const floor = this.world!.groundHeight(x, z, y + 0.65); if (Math.abs(floor - y) < 2.5) y = floor; }
      if (how === 'free') sidestep(s, s.body ? s.to : n.position, runs); else s.aside[0] = s.aside[1] = 0;
      const b = bodies.want(s.id, Kind.person, x + s.aside[0], y, z + s.aside[1], 0, { build: how === 'sits' ? SEATED : PERSON, led: how === 'sits' || how === 'sim', loose: how === 'held', drops: true, there: true, fresh: !s.body });
      // To everybody but each other the two are as solid as anybody.
      if (how === 'held' && s.body) bodies.want(5e5 + s.id, Kind.person, b.x, y, b.z, 0, { build: SEATED, led: true });
      if (how === 'free' || how === 'held') among.push([b.x, y, b.z, s]);
    }
    if (among.length) {
      const near = (x: number, y: number, z: number) => among.some(([a, b, c]) => Math.abs(a - x) < BESIDE && Math.abs(c - z) < BESIDE && Math.abs(b - y) < 2.5);
      const { soldiers: a, players } = f.s;
      for (let i = 0; i < a.count; i++) {
        if (DOWN.has(a.anim[i]) || a.engine?.[i] || !near(a.x[i], a.y[i], a.z[i])) continue;
        const rides = !!(a.flags[i] & 8);
        bodies.want(1e6 + a.id[i], rides ? Kind.horse : Kind.person, a.x[i], a.y[i], a.z[i], rides ? a.yaw[i] : 0, { build: rides ? RIDER : MAN, led: true });
      }
      players.forEach((p, i) => {
        const at = runs[i]?.at ?? p.position;
        if ((p.vehicle ?? null) === null && p.stance !== 'dead' && near(at[0], at[1], at[2])) bodies.want(2e6 + p.id, Kind.player, at[0], at[1], at[2], 0, { build: MAN, led: true });
      });
    }
    bodies.solve();
    for (const [, s, how] of here) {
      const b = bodies.all.get(s.id);
      if (!b) continue;
      s.from = !s.body || b.placed ? [b.x, b.y, b.z] : s.to;
      s.to = [b.x, b.y, b.z];
      s.body = true;
    }
  }
}

/** What the engine has to do with him, or null if somebody or something else holds him where he is. */
export function wayOf(n: Note, f: Frame): 'free' | 'sits' | 'held' | 'sim' | null {
  const pose = n.pose ?? 'wait';
  // He rides along, whatever the height of his place: with the nose of the bus down its driver was taken for somebody outside and pushed up through the roof.
  if (n.tips) return 'sits';
  if (LIES.has(pose) || n.role === 'sleeper' || n.carrier !== undefined || n.dismount !== undefined || n.pulled || n.fall || Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) > 0.35) return null;
  if (n.leftHand || n.rightHand) return 'sits';
  if (SITS.has(pose)) return 'sits';
  // Whoever stands in a vehicle has been taken along by it: its hull is round him and does not push him out. The driver of the bus hung in the air beside his door.
  if (f.s.vehicles?.some((v) => n.position[1] > v.position[1] + 0.3 && n.position[1] < v.position[1] + 2 && withinVehicle(v, n.position[0], n.position[2], -0.05))) return 'sits';
  // The host's own engine has already said where these are.
  if (n.key.startsWith('person:') && f.s.people?.some((p) => p.id === n.key.slice(7))) return 'sim';
  return HELD.has(pose) ? 'held' : 'free';
}

/** Somebody comes running: one step to the side, and back when they are past. */
function sidestep(s: Stood, at: Readonly<Vec3>, runs: readonly { at: Vec3; vx: number; vz: number }[]) {
  let x = 0, z = 0;
  for (const p of runs) {
    const v = Math.hypot(p.vx, p.vz);
    if (!(v >= 2.2)) continue;
    const dx = at[0] - p.at[0], dz = at[2] - p.at[2], ahead = (dx * p.vx + dz * p.vz) / v;
    if (ahead < -0.6 || ahead > v * 0.9 || Math.abs(at[1] - p.at[1]) > 1.5) continue;
    const side = (dx * p.vz - dz * p.vx) / v;
    if (Math.abs(side) > 1) continue;
    const go = (1.05 - Math.abs(side)) * (side < 0 ? -1 : 1);
    x += (p.vz / v) * go;
    z += (-p.vx / v) * go;
  }
  const k = 1 - Math.exp(-(x || z ? 7 : 1.4) * LINK);
  s.aside[0] += (Math.max(-1, Math.min(1, x)) - s.aside[0]) * k;
  s.aside[1] += (Math.max(-1, Math.min(1, z)) - s.aside[1]) * k;
}
