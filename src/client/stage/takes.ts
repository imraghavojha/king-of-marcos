// What somebody takes goes with his hand. That he takes it says the word on the sign: a thing that is cut, wiped off, thrown or pushed vanishes too, and not into his hand. A mission only says that a thing is there and then that it is not, and it was gone in the picture in which the key was pressed, before his hand
// had even set out. So whatever vanishes beside a thing somebody has just used stays where it is until his hand has it, goes with the hand, and is gone when he puts it away. One way for all
// missions; what has a handle of its own says so itself (`handled` and `taken` in score.ts).
import { uses } from '../core/uses.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Frame, Model, Note } from './score.ts';
import type { SimEvent } from '../../shared/types.ts';

/** Seconds he has it in his hand before it is put away. */ const KEEPS = 0.5;
/** Seconds after the key within which it must have vanished, or it has gone for another reason. */ const SOON = 0.25;
/** Metres from the place he uses, level and upright, and the longest that one hand takes away. */ const [BESIDE, ABOVE, LONG] = [0.6, 0.8, 1.3];
/** Metres from his palm to the thing when he should have it: further away his hand never got there. */ const MISSES = 0.45;
/** And to the others of a heap: what is further from his palm than this does not hang in the air beside it, it is gone when he has the nearest. */ const HEAP = 0.15;
/** Seconds in which it comes from there on to his back or shoulder. */ const UP = 0.35;
/** In a note of the same thing that is further away than this it has been put somewhere else. */ const ELSEWHERE = 0.5;
/** The words for it. */ const TAKEN = /^(Hold: )?(take|pick up|carry|get|give|load|untie|put on|wear|change costume|eat|drink)\b/i;
/** Nobody takes these. */ const LIGHT = new Set(['actor', 'light', 'lamp', 'tollLantern', 'flame', 'glare', 'blaze', 'dust', 'sparks', 'gush', 'surge', 'smoke', 'torchFire']);

/** What he gets where nothing that lay there vanishes, out of a box or from somebody: seen from the moment his hand is there. */
const GETS: Record<string, Model> = { heal: 'aid', ammo: 'ammo' };
/** The word knows better what it is. */ const NAMED: [RegExp, Model][] = [[/^(?!give).*\b(drink|tea|water)\b/i, 'cup'], [/\bbottle\b/i, 'flask'], [/\bsoup\b/i, 'soupBowl'], [/\b(cake|slice)\b/i, 'cakeSlice'], [/^eat\b/i, 'breadSlice']];

/** As it is drawn: metres from end to end, and its middle in the world. */ export interface Drawn { long: number; middle: Vec3 }
interface Going { note: Note; drawn: Drawn; by: number; at: Vec3; t: number; there: number; has?: Vec3; /** It was nowhere to be seen before. */ fresh?: boolean }
export class Takes {
  private before = new Map<string, Note>(); private going = new Map<string, Going>();
  /** What a use has given whom in this step, and what hangs on somebody only when his hand has been there: seconds until then. */ private gets = new Map<number, string>(); private hangs = new Map<string, { left: number; by: number; at: Vec3 }>(); private rises = new Map<string, { from: Vec3; t: number }>();
  reset() { this.before.clear(); this.going.clear(); this.gets.clear(); this.hangs.clear(); this.rises.clear(); }
  events(events: readonly SimEvent[]) { for (const e of events) if (e.type === 'supply' && GETS[e.reward]) this.gets.set(e.player, e.reward); }
  /** After the stage has said everything and before it is drawn. */
  apply(f: Frame, dt: number, drawn: (n: Note) => Drawn | undefined, still = false) {
    for (const [key, h] of this.hangs) if ((h.left -= dt) <= 0) { const palm = uses.palms.get(h.by); this.hangs.delete(key); this.rises.set(key, { from: [...(palm ?? h.at)], t: 0 }); }
    const now = new Map(f.notes.map((n) => [n.key, n]));
    if (still) { this.going.clear(); this.hangs.clear(); this.rises.clear(); }
    else for (const [by, { use, at, t, there }] of uses.taking()) {
      const says = f.m.props?.find((p) => p.id === use)?.says ?? ''; if (t > SOON || !TAKEN.test(says)) continue;
      for (const [key, n] of this.before) {
        if (this.going.has(key) || LIGHT.has(n.model) || n.carrier !== undefined) continue;
        const m = now.get(key), [x, y, z] = n.position;
        if (m && m.carrier === undefined && Math.hypot(m.position[0] - x, m.position[1] - y, m.position[2] - z) < ELSEWHERE) continue;
        const d = drawn(n); if (!d || d.long > LONG || Math.hypot(d.middle[0] - at[0], d.middle[2] - at[2]) > BESIDE || Math.abs(d.middle[1] - at[1]) > ABOVE) continue;
        this.going.set(key, { note: n, drawn: { long: d.long, middle: [...d.middle] }, by, at, t, there });
      }
      const mine = [...this.going.values()].some((g) => g.by === by), got = this.gets.get(by), gives = NAMED.find(([word]) => word.test(says))?.[1] ?? (got && GETS[got]);
      if (!mine && gives) this.going.set('gets/' + by, { note: { key: 'gets/' + by, model: gives, position: at, yaw: 0 } as Note, drawn: { long: 0.3, middle: at }, by, at, t, there, fresh: true });
      // What he has on his back from now on comes there when his hand has been at the place, or has put it away.
      for (const n of f.notes) if (n.carrier === by && !this.before.has(n.key) && !this.hangs.has(n.key)) this.hangs.set(n.key, { left: Math.max(dt, there - t + (mine || gives ? KEEPS : 0)), by, at });
    }
    this.gets.clear();
    for (const [key, g] of this.going) {
      g.t += dt; const palm = uses.palms.get(g.by), [x, y, z] = g.note.position;
      if (g.t > g.there && !g.has) {
        const off = (o: Going) => Math.max(0, Math.hypot(...palm!.map((v, i) => v - o.drawn.middle[i])) - o.drawn.long / 2);
        if (!palm || off(g) > MISSES || off(g) > HEAP && [...this.going.values()].some((o) => o !== g && o.by === g.by && off(o) < off(g))) { this.going.delete(key); continue; }
        g.has = g.fresh ? [0, -0.06, 0] : [x - palm[0], y - palm[1], z - palm[2]];
      }
      if (g.t > g.there + KEEPS) { this.going.delete(key); continue; }
      // Until he has put it away he does not have it anywhere else.
      for (let i = f.notes.length - 1; i >= 0; i--) { const n = f.notes[i]; if (n.key === key || !g.fresh && n.model === g.note.model && !this.before.has(n.key) && !this.going.has(n.key)) f.notes.splice(i, 1); }
      if (g.fresh && !g.has) continue;
      f.notes.push(g.has ? { ...g.note, ground: undefined, position: g.has.map((v, i) => v + palm![i]) as Vec3 } : g.note);
    }
    // What he puts on is not on him as long as he has it in his hand.
    uses.holding.clear(); for (const g of this.going.values()) uses.holding.add(g.by);
    for (let i = f.notes.length - 1; i >= 0; i--) if (this.hangs.has(f.notes[i].key)) f.notes.splice(i, 1);
    for (const [key, r] of this.rises) { const n = f.notes.find((o) => o.key === key); if (!n || n.model === 'actor' || (r.t += dt) >= UP) this.rises.delete(key); else n.rises = { from: r.from, k: r.t / UP }; }
    this.before.clear(); for (const n of f.notes) if (!this.going.has(n.key)) this.before.set(n.key, n);
  }
}
