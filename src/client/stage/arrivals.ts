import { ANIMS } from '../../shared/constants.ts';
import type { Vec3 } from '../../shared/types.ts';
import { handling } from '../../shared/vehicle.ts';
import type { World } from '../../sim/world.ts';
import type { Frame, Note } from './score.ts';

// The people of a stage script exist from one step to the next: a runner is there when his signal comes, and gone at the end
// of his way. Nobody may see that. Whoever begins where the lens looks waits until it does not, and whoever ends there runs on
// or stays where he is until nobody sees him any more. docs/CONTACT.md, "appears" and "vanishes".

/** Could this picture show a man who stands there? */
export type Sees = (at: Vec3) => boolean;
interface Known {
  note: Note;
  /** Second of the game at which he was last in the script. */
  t: number;
  /** Metres a second. */
  go: [number, number];
  /** Not drawn since then, because somebody would see him appear. */
  held?: number;
  /** Out of the script since then, and still in the picture. */
  over?: number;
}
const DEATH = ANIMS.indexOf('death');
/** Metres: another one so close is the same man under another name, or he has just got into that car. */
const SAME = 1.6, SEAT = 2.8;
/** Metres further than this he is a few pixels. */
const FAR = 95;
/** Seconds: one who stands and has something to say cannot wait for ever, and one who stays behind has to go some time. */
const PATIENCE = 6, STAYS = 40;
/** Metres to each side of him, and seconds of his way, that have to be out of the picture too: nobody steps out from behind a lamp post that hid him for a moment. */
const ROOM = 0.6, SOON = 0.4;
/** Whoever sits there and says nothing is not missed: he waits until nobody looks. */
const SITS = new Set<string>(['cower', 'write', 'sit', 'asleep']);
/** Metres he keeps from the side of a car, seconds before it is there at which he begins to move, and metres a second at which he steps aside. */
const CLEAR = 0.34, BEFORE = 1.3, STEPS = 2.6;
/** Metres a second at which somebody goes back from a wall the script has put him into, and out again when there is room. */
const BACK = 5, OUT = 2.4;
/** Whoever does one of these is on his feet, and can step aside. */
const FEET = new Set<string>(['wait', 'walk', 'run', 'stand', 'wave', 'cold', 'mouth', 'head', 'film', 'call', 'talk', 'point', 'beckon', 'help', 'cough', 'breathless', 'listen', 'shawl', 'child', 'bag', 'hug', 'hugged', 'comfort', 'pace', 'flee', 'limp', 'urge', 'frozen', 'glance', 'hide', 'yield', 'shake']);
const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1];
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export class Arrivals {
  private readonly known = new Map<string, Known>();
  /** How far the picture had each of the simulation's people beside their place, and whether a wall was the reason. */
  private readonly aside = new Map<string, { t: number; x: number; z: number; slow: boolean }>();
  /** How far each of them has stepped aside for a car. */
  private readonly steps = new Map<string, [number, number]>();
  private last = -1;
  private onFoot = false;
  reset() {
    this.known.clear();
    this.steps.clear();
    this.last = -1;
  }
  /** A script does not know where the cars are. Whoever stands or walks where one is, or where one comes along, steps out beside it, and goes back when it has gone. */
  private clear(f: Frame, w: World, dt: number, fresh: boolean) {
    if (fresh) this.steps.clear();
    for (const n of f.notes) {
      if (n.model !== 'actor' || n.carrier !== undefined || !FEET.has(n.pose ?? 'wait')) { if (this.steps.size) this.steps.delete(n.key); continue; }
      const [x, y, z] = n.position, was = this.steps.get(n.key);
      let to: [number, number] = [0, 0], most = 0;
      for (const v of f.s.vehicles) {
        if ((n.dismount !== undefined && v.id === n.dismount) || v.kind === 'horse' || v.held !== undefined || /oat/.test(v.kind) || /bus$/i.test(v.kind) || Math.abs(v.position[1] - y) > 0.8) continue;
        const dx = x - v.position[0], dz = z - v.position[2];
        if (dx * dx + dz * dz > 400) continue;
        const { length, width } = handling[v.kind], yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]), s = Math.sin(yaw), c = Math.cos(yaw);
        // Metres in front of its middle and to its right, and how fast it comes nearer along itself.
        const on = -dx * s - dz * c, side = dx * c - dz * s, fast = -v.velocity[0] * s - v.velocity[2] * c, before = on * Math.sign(fast || 1) - length;
        if (Math.abs(side) >= width + CLEAR || (before > 0 ? before > 0.2 + Math.abs(fast) * BEFORE : Math.abs(on) > length + 0.2)) continue;
        // On the side on which he is, or where he has gone already, unless there is a wall.
        const own = was && Math.hypot(...was) > 0.05 ? Math.sign(was[0] * c - was[1] * s) || 1 : Math.sign(side) || 1;
        for (const q of [own, -own]) {
          const far = q * (width + CLEAR) - side, at: [number, number] = [far * c, -far * s];
          if (w.blocked(x + at[0], y + 0.15, z + at[1], 0.2, 1.2) || w.lot?.overlap(x + at[0], y + 0.6, z + at[1], 0.25, 0.4) || Math.abs(w.groundHeight(x + at[0], z + at[1], y + 0.5) - y) > 0.6) continue;
          if (Math.abs(far) > most) { most = Math.abs(far); to = at; }
          break;
        }
      }
      if (!was && !most) continue;
      const now: [number, number] = was ?? (fresh ? to : [0, 0]), gx = to[0] - now[0], gz = to[1] - now[1], left = Math.hypot(gx, gz), step = Math.min(left, Math.max(0, dt) * (most ? STEPS : 1.2));
      if (left > 1e-6) { now[0] += (gx / left) * step; now[1] += (gz / left) * step; }
      if (!most && Math.hypot(...now) < 0.01) { this.steps.delete(n.key); continue; }
      this.steps.set(n.key, now);
      // On a slope the ground beside him is another height. Whoever stands on something keeps his own.
      const under = w.groundHeight(x, z, y + 0.5), there = w.groundHeight(x + now[0], z + now[1], y + 0.5);
      n.position = [x + now[0], Math.abs(under - y) < 0.2 && Math.abs(there - y) < 0.6 ? there + y - under : y, z + now[1]];
      // What he has with him comes along.
      for (const o of f.notes) if (o.carrier === undefined && o.key.startsWith(n.key + '/')) o.position = [o.position[0] + now[0], o.position[1], o.position[2] + now[1]];
      if (left > 0.12 && n.pose !== 'run' && n.pose !== 'flee') { n.pose = 'walk'; n.yaw = Math.atan2(-gx, -gz); }
    }
  }
  /** `eyes`: the lens of this screen, or in the lab those of everybody. `cut`: the picture is another one now (a film, black, a checkpoint). Then everybody may be somewhere else. */
  apply(f: Frame, sees: Sees, eyes: readonly Vec3[], w: World, cut = false) {
    const { t } = f, dt = t - this.last;
    const fresh = cut || this.last < 0 || dt < 0 || dt > 1;
    if (fresh) { this.known.clear(); this.aside.clear(); }
    // Last Mile hands Mrs. Ybarra from the common script to the car, saddle
    // or wagon. Do not hold back her seat on boarding or leave it full on exit.
    const lastMile = f.m?.id === '11-last-mile';
    const walking = lastMile && f.notes.some(n => n.model === 'actor' && n.key === 'person:ybarra');
    const seat = lastMile && f.notes.find(n => n.model === 'actor' && n.key === 'ybarra' && n.role === 'shawl' && n.pose === 'sit');
    const boarding = !fresh && this.onFoot && !walking && seat;
    if (walking && !seat) this.known.delete('ybarra');
    this.onFoot = walking;
    // A script moves people aside for the lens, and does not know the walls. Then he goes only as far as there is room, and
    // walks there: beside the corner of a flight the wall let go of him and took him back within three steps, two metres each time.
    for (const n of f.notes) {
      if (n.model !== 'actor' || !n.key.startsWith('person:') || n.carrier !== undefined) continue;
      const is = f.s.people?.find((p) => p.id === n.key.slice(7))?.position;
      if (!is || flat(is, n.position) > 3) { this.aside.delete(n.key); continue; }
      const last = this.aside.get(n.key), was = last && t - last.t < 0.5 ? last : undefined, wants: Vec3 = [...n.position], far = flat(is, wants);
      // The empty car becomes solid as soon as the driver leaves. Only
      // that car may be crossed while stepping down over its side.
      const mount = n.dismount === undefined ? undefined : w.boats?.find(v => v.id === n.dismount);
      const free = (at: readonly number[]) => !w.blocked(at[0], at[1] + 0.15, at[2], 0.2, 0.9, false, false, mount);
      // Only up to the first wall: the place behind it may be free as well.
      let share = 1;
      if (far >= 0.05 && free(is)) for (let k = 1, all = Math.ceil(far / 0.25); k <= all; k++) if (!free([is[0] + ((wants[0] - is[0]) * k) / all, is[1] + ((wants[1] - is[1]) * k) / all, is[2] + ((wants[2] - is[2]) * k) / all])) { share = (k - 1) / all; break; }
      const walled = share < 1;
      if (walled) n.position = [is[0] + (wants[0] - is[0]) * share, is[1] + (wants[1] - is[1]) * share, is[2] + (wants[2] - is[2]) * share];
      let slow = false;
      if (was && (walled || was.slow)) {
        const x = n.position[0] - is[0], z = n.position[2] - is[2], dx = x - was.x, dz = z - was.z, d = Math.hypot(dx, dz), had = Math.hypot(was.x, was.z), most = (Math.hypot(x, z) < had ? BACK : OUT) * dt;
        if (d > most) {
          const y = n.position[1], back = Math.max(0, 1 - (BACK * dt) / Math.max(had, 0.01));
          n.position = [is[0] + was.x + (dx * most) / d, y, is[2] + was.z + (dz * most) / d];
          // Beside a corner the wall can lie between the two places: then he goes round by his own.
          if (free(is) && !free(n.position)) n.position = [is[0] + was.x * back, y, is[2] + was.z * back];
          slow = true;
        }
      }
      this.aside.set(n.key, { t, x: n.position[0] - is[0], z: n.position[2] - is[2], slow: slow || walled });
    }
    this.clear(f, w, dt, fresh);
    const now = new Set<string>(), out = new Set<string>();
    this.last = t;
    const away = (at: Vec3) => Math.min(...eyes.map((e) => flat(at, e)));
    const people = f.notes.filter((n) => n.model === 'actor' && n.role && n.carrier === undefined);
    /** Where the picture puts his feet. */
    const stands = (n: Note): Vec3 => {
      const [x, y, z] = n.position, h = n.ground ? w.groundHeight(x, z, y + 0.65) : y;
      return [x, Math.abs(h - y) < 2.5 ? h : y, z];
    };
    /** Out of the picture for good, and not only behind something thin. */
    const hidden = (n: Note, [u, v]: [number, number]) => {
      const [x, y, z] = stands(n), dx = x - eyes[0][0], dz = z - eyes[0][2], d = Math.hypot(dx, dz) || 1, sx = (-dz / d) * ROOM, sz = (dx / d) * ROOM;
      return ![[0, 0], [sx, sz], [-sx, -sz], [u * SOON, v * SOON]].some(([a, b]) => sees([x + a, y, z + b]));
    };
    /** Is somebody else there, so that he has only changed his name? */
    const other = (at: Vec3, key: string) => {
      const s = f.s.soldiers;
      for (let i = 0; i < s.count; i++) if (s.anim[i] !== DEATH && Math.hypot(s.x[i] - at[0], s.z[i] - at[2]) < SAME && Math.abs(s.y[i] - at[1]) < 2) return true;
      return people.some((n) => n.key !== key && flat(n.position, at) < SAME) || f.s.vehicles.some((v) => flat(v.position, at) < SEAT);
    };
    // In the library the group already sits here before the reading.
    // Only the exact seat handed over by the simulation may bypass the wait.
    const seated = (key: string) => f.m?.id === '12-quiet-floor' && (key === 'fire/blind'
      ? f.has('fire/saved/blind') : key.startsWith('fire/seat') && f.has('fire/saved/' + key.slice('fire/seat'.length)));
    for (const n of people) {
      // The handhold and collision checks above need the simulation id.
      // Remember its final pose as the stage actor's own last frame.
      if (n.actorKey) {
        n.key = n.actorKey;
        this.known.set(n.key, { note: { ...n }, t, go: [0, 0] });
        now.add(n.key);
        continue;
      }
      now.add(n.key);
      const was = this.known.get(n.key);
      // The simulation keeps its own people, and everybody can touch them. entrance.ts brings those in.
      if (n.key.startsWith('person:')) continue;
      if (!was || was.over !== undefined) {
        const k: Known = { note: { ...n }, t, go: [0, 0] };
        if (was) this.known.delete(n.key);
        else if (n !== boarding && !fresh && !seated(n.key) && away(n.position) < FAR && (sees(n.position) || sees(stands(n))) && ![...this.known.values()].some((o) => o.held === undefined && flat(o.note.position, n.position) < SAME) && !other(n.position, n.key)) k.held = t;
        this.known.set(n.key, k);
        if (k.held !== undefined) out.add(n.key);
        continue;
      }
      if (t > was.t) {
        const x = (n.position[0] - was.note.position[0]) / (t - was.t), z = (n.position[2] - was.note.position[2]) / (t - was.t);
        // A step of the script is a thirtieth of a second, a picture is not.
        if (Math.hypot(x, z) < 12) was.go = [was.go[0] + (x - was.go[0]) * 0.3, was.go[1] + (z - was.go[1]) * 0.3];
      }
      Object.assign(was, { note: { ...n }, t });
      if (was.held === undefined) continue;
      // The friends behind the crest and the townspeople can wait for
      // cover. Being still for six seconds does not hide them from the crew.
      const wait = f.m?.id === '16-first-day' && (n.key.startsWith('friend/') || n.key.startsWith('life/'));
      if (away(n.position) > FAR || hidden(n, was.go) || (!wait && Math.hypot(...was.go) < 0.5 && !SITS.has(n.pose ?? '') && t - was.held > PATIENCE)) was.held = undefined;
      else out.add(n.key);
    }
    if (out.size) f.notes = f.notes.filter((n) => !out.has(n.key) && !(n.model !== 'light' && [...out].some((key) => n.key.startsWith(key + '/'))));
    for (const [key, k] of this.known) {
      if (now.has(key)) continue;
      const { note } = k;
      if (k.over === undefined) {
        // He was never there for this picture, somebody has taken his place, or he has got in.
        if (k.held !== undefined || other(note.position, key)) { this.known.delete(key); continue; }
        k.over = t;
      }
      if (t - k.over > STAYS || away(note.position) > FAR || !sees(note.position)) { this.known.delete(key); continue; }
      const v = Math.hypot(...k.go), step = Math.min(dt, 0.1);
      if (v > 0.8) {
        const way = Math.atan2(k.go[0], k.go[1]);
        // Along a wall, a drop or a bank. Where nothing goes on he stops and keeps his head down.
        const free = TURNS.find((turn) => {
          const u = Math.sin(way + turn), c = Math.cos(way + turn), x = note.position[0] + u * v * step, z = note.position[2] + c * v * step, y = w.groundHeight(x, z, note.position[1] + 0.65);
          if (Math.abs(y - note.position[1]) > 0.5 || w.blocked(x + u * 0.5, y, z + c * 0.5, 0.3, 1.7)) return false;
          k.go = [u * v, c * v]; note.position = [x, y, z]; note.yaw = Math.atan2(-u, -c);
          return true;
        });
        if (free === undefined) { k.go = [0, 0]; note.pose = 'cower'; }
      }
      f.notes.push({ ...note });
    }
    // One key for the renderer and contact finder, including the usual jump
    // checks. If two bodies really are present retain both for inspection.
    if (lastMile && !walking) {
      const body = seat || f.notes.find(n => n.model === 'actor' && n.key === 'ybarra' && n.role === 'shawl');
      if (body) body.key = 'person:ybarra';
    }
  }
}
