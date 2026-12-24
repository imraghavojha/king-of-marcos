import type { World } from '../../sim/world.ts';
import { OP, type Core } from './core.ts';

/** What the ear is standing in. It picks gun tails and the reverb. */
export type Place = 'room' | 'stair' | 'garage' | 'gym' | 'library' | 'street' | 'open' | 'stadium'
  | 'office' | 'corridor' | 'plaster' | 'chapel' | 'backstage' | 'theatre' | 'ballroom' | 'tiled' | 'arena' | 'dorm' | 'marble' | 'shop' | 'diner';
export type Tail = 'room' | 'stair' | 'garage' | 'gym' | 'library' | 'street' | 'open' | 'stadium';

interface Room {
  /** Seconds to fall 60 dB below 400 Hz, in the middle, and above 3 kHz. */
  low: number; mid: number; high: number;
  /** Metres between the walls that matter. Sets when the first echoes come and how far apart they are. */
  size: number;
  level: number;
  /** 0 to 1: echoes bouncing between two bare parallel walls. */
  flutter: number;
  /** The recorded gun tail that comes closest. */
  tail: Tail;
  /** Trim for that tail, in decibels. */
  trim: number;
}
const R = (low: number, mid: number, high: number, size: number, level: number, flutter: number, tail: Tail, trim = 0): Room => ({ low, mid, high, size, level, flutter, tail, trim });
export const ROOMS: Record<Place, Room> = {
  // Outside
  street: R(1.0, 0.95, 0.4, 24, 0.32, 0, 'street'), open: R(1.6, 1.2, 0.35, 60, 0.13, 0, 'open'), stadium: R(2.9, 2.3, 0.8, 75, 0.36, 0, 'stadium'),
  // Ordinary insides: carpet and drywall flats, concrete stairs, parking decks
  room: R(0.5, 0.38, 0.24, 4.5, 0.5, 0, 'room'), stair: R(1.5, 1.5, 0.95, 5, 0.8, 0.35, 'stair'), garage: R(2.6, 2.1, 0.9, 14, 0.75, 0.15, 'garage'), gym: R(2.4, 2.1, 1.0, 26, 0.6, 0.1, 'gym'),
  diner: R(0.6, 0.62, 0.5, 9, 0.5, 0.1, 'room', 1),
  // Alkek: low ceilings and shelves that swallow everything. Offices with ceiling tiles.
  library: R(0.75, 0.5, 0.3, 13, 0.36, 0, 'library'), office: R(0.42, 0.28, 0.17, 5, 0.38, 0, 'room', -2),
  // LBJ and Kellam: long glass and concrete halls, a carpeted ballroom
  corridor: R(1.1, 1.15, 0.65, 8, 0.6, 0.45, 'stair', -3), ballroom: R(1.5, 1.05, 0.5, 22, 0.46, 0, 'library', 2),
  // Old Main: hard plaster over brick, and the open room under the roof
  plaster: R(0.95, 1.05, 0.62, 6.5, 0.6, 0.2, 'room', 2), chapel: R(1.9, 1.65, 0.8, 15, 0.6, 0, 'gym', -3),
  // Theatre Center: drapes, seats and flats above a deep house
  backstage: R(0.7, 0.42, 0.2, 9, 0.4, 0, 'room', -1), theatre: R(1.35, 0.9, 0.42, 25, 0.42, 0, 'library', 3),
  // Strahan: tiled locker rooms, and a wooden court under a steel roof
  tiled: R(1.0, 1.4, 1.15, 6, 0.75, 0.4, 'stair', -1), arena: R(3.0, 2.5, 1.05, 38, 0.62, 0.12, 'gym', 1),
  // Dorm rooms in painted block. The courthouse rotunda. Narrow brick shops with tin ceilings.
  dorm: R(0.5, 0.62, 0.45, 4, 0.55, 0.3, 'room', 1), marble: R(2.7, 2.9, 1.5, 17, 0.72, 0, 'gym', 2), shop: R(0.62, 0.72, 0.5, 6.5, 0.5, 0.15, 'room', 1),
};
/** Hero buildings by name: the small rooms, the big one, and how high or wide counts as big. */
const HEROES: [name: RegExp, small: Place, big: Place, height: number, width: number, tone: string][] = [
  [/^old-main/, 'plaster', 'chapel', 4.4, 9, 'tone.hall'], [/^theatre-center/, 'backstage', 'theatre', 7, 13, 'tone.hall'], [/^alkek/, 'library', 'library', 99, 99, 'tone.library'],
  [/^lbj-center/, 'corridor', 'ballroom', 5, 99, 'tone.hall'], [/^lbj-garage|deck$|^stadium/, 'garage', 'garage', 99, 99, 'tone.hall'], [/^strahan/, 'tiled', 'arena', 5, 13, 'tone.hall'],
  [/^dorm-/, 'dorm', 'corridor', 4, 5.5, 'tone.room'], [/^courthouse/, 'plaster', 'marble', 5, 14, 'tone.hall'], [/^square-/, 'shop', 'shop', 99, 99, 'tone.room'], [/^jc-kellam/, 'office', 'ballroom', 5, 11, 'tone.room'],
  [/^quad-/, 'office', 'corridor', 5, 6, 'tone.room'], [/^strip-|^lake-/, 'diner', 'diner', 99, 99, 'tone.room'],
];
const AROUND = 8;

/** Tells the mixer which room everything rings in. What already sounds in the old one rings out there. */
export class Reverb {
  private readonly core: Core;
  private place: Place | null = null;
  private since = -10;
  constructor(core: Core) { this.core = core; }
  lost() { this.place = null; this.since = -10; }
  set(place: Place, now: number) {
    if (place === this.place || now - this.since < 0.9) return;
    this.since = now; this.place = place;
    const r = ROOMS[place];
    this.core.say(OP.room, r.low, r.mid, r.high, r.size, r.level, r.flutter);
  }
}

/** Looks around with a few rays a frame and works out what kind of place this is. */
export class Space {
  place: Place = 'open';
  /** 0 under the sky, 1 indoors. Changes smoothly. */
  indoors = 0;
  /** Mean distance to the walls around, in metres. */
  width = 60;
  /** Room tone that belongs here, and how it is tuned. Two halls never hum the same note. */
  tone = 'tone.room'; pitch = 1;
  private readonly walls = new Float32Array(AROUND).fill(60);
  private roof = 60;
  private heroes: (typeof HEROES[number] | null)[] = [];
  private hero: typeof HEROES[number] | null = null;
  private readonly sorted = new Float32Array(AROUND);
  private hard = 0;
  private turn = 0;
  private budget = 0;
  private climbing = 0;
  private height = NaN;
  private candidate: Place = 'open';
  private held = 0;
  private world: World | null = null;
  private outside: Place | null = null;
  private x = 0; private y = 0; private z = 0;

  /** `names` gives the hero name of a building by its number, or undefined. */
  open(world: World | null, mission: string, names: (building: number) => string | undefined = () => undefined) {
    this.world = world && world.boxes.length ? world : null;
    // Two places have a sound of their own that no ray can work out.
    this.outside = mission.startsWith('04') ? 'stadium' : null;
    this.heroes = [];
    for (const box of this.world?.boxes ?? []) if (!(box.b in this.heroes)) { const name = names(box.b); this.heroes[box.b] = (name && HEROES.find(([test]) => test.test(name))) || null; }
  }

  update(dt: number, x: number, y: number, z: number, footY: number) {
    this.x = x; this.y = y; this.z = z;
    this.budget = 7;
    const w = this.world;
    if (!w) return;
    if (Number.isNaN(this.height)) this.height = footY;
    const climb = Math.abs(footY - this.height) / Math.max(dt, 0.001);
    this.height = footY;
    this.climbing += ((climb > 0.5 && climb < 6 ? 1 : 0) - this.climbing) * Math.min(1, dt * 0.8);
    const k = (this.turn = (this.turn + 1) % (AROUND + 2));
    if (k >= AROUND) {
      const hit = w.ray(x, y, z, 0, 1, 0, 40);
      this.roof = hit < 0 ? 60 : w.distance;
      if (hit >= 0) { this.hero = this.heroes[w.boxes[hit].b] ?? null; const s = w.boxes[hit].panel.surface; this.hard += ((s === 'concrete' || s === 'metal' ? 1 : 0) - this.hard) * 0.4; }
    } else {
      const a = (k / AROUND) * Math.PI * 2 + 0.2;
      this.walls[k] = w.ray(x, y, z, Math.cos(a), 0, Math.sin(a), 60) < 0 ? 60 : w.distance;
    }
    let sum = 0, near = 0;
    for (const d of this.walls) { sum += d; if (d < 32) near++; }
    this.width = sum / AROUND;
    const roofed = this.roof < 22;
    this.indoors += ((roofed ? Math.min(1, near / 5) : 0) - this.indoors) * Math.min(1, dt * 3.5);
    let guess: Place;
    // One open door should not turn a cell into a hall, so the middle distance decides and not the mean.
    const middle = this.sorted; middle.set(this.walls); middle.sort();
    const wide = (middle[3] + middle[4]) / 2;
    if (roofed && near >= 4) {
      const h = this.hero;
      if (this.climbing > 0.25 && wide < 9 && this.roof < 9) guess = 'stair';
      else if (h) guess = this.roof > h[3] || wide > h[4] ? h[2] : h[1];
      else guess = wide > 9 || this.roof > 7 ? (this.roof < 5 && this.hard > 0.5 ? 'garage' : 'gym') : 'room';
      this.tone = h ? h[5] : wide > 9 ? 'tone.hall' : 'tone.room';
      this.pitch = 0.86 + ((guess.charCodeAt(0) * 7 + guess.length * 13) % 29) / 100;
    }
    else if (near >= 5 && this.climbing > 0.25) guess = 'stair';
    else guess = this.outside ?? (near >= 3 ? 'street' : 'open');
    if (guess === this.candidate) this.held += dt; else { this.candidate = guess; this.held = 0; }
    if (this.held > 0.3) this.place = guess;
  }

  /** 0 when the line to the ear is clear, 0.55 when sound can bend over the top, 1 behind solid walls. */
  readonly muffle = (x: number, y: number, z: number): number => {
    const w = this.world;
    if (!w || this.budget <= 0) return 0;
    const dx = x - this.x, dy = y - this.y, dz = z - this.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1.5 || d > 140) return 0;
    this.budget--;
    // Stop short of the target: sounds sit on the walls they come from.
    if (w.ray(this.x, this.y, this.z, dx / d, dy / d, dz / d, d - 0.6) < 0) return 0;
    if (this.budget-- <= 0) return 0.7;
    const up = dy + 2.4, e = Math.sqrt(dx * dx + up * up + dz * dz);
    return w.ray(this.x, this.y, this.z, dx / e, up / e, dz / e, e - 0.6) < 0 ? 0.5 : 1;
  };
}
