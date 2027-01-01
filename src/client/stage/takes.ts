// What somebody takes goes with his hand. That he takes it says the word on the sign: a thing that is cut, wiped off, thrown or pushed vanishes too, and not into his hand. A mission only says that a thing is there and then that it is not, and it was gone in the picture in which the key was pressed, before his hand
// had even set out. So whatever vanishes beside a thing somebody has just used stays where it is until his hand has it, goes with the hand, and is gone when he puts it away. One way for all
// missions; what has a handle of its own says so itself (`handled` and `taken` in score.ts).
import { uses } from '../core/uses.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Frame, Note } from './score.ts';

/** Seconds he has it in his hand before it is put away. */ const KEEPS = 0.5;
/** Seconds after the key within which it must have vanished, or it has gone for another reason. */ const SOON = 0.25;
/** Metres from the place he uses, level and upright, and the longest that one hand takes away. */ const [BESIDE, ABOVE, LONG] = [0.6, 0.8, 1.3];
/** Metres from his palm to the thing when he should have it: further away his hand never got there. */ const MISSES = 0.45;
/** And to the others of a heap: what is further from his palm than this does not hang in the air beside it, it is gone when he has the nearest. */ const HEAP = 0.15;
/** In a note of the same thing that is further away than this it has been put somewhere else. */ const ELSEWHERE = 0.5;
/** The words for it. */ const TAKEN = /^(Hold: )?(take|pick up|carry|get|give|load|untie)\b/i;
/** Nobody takes these. */ const LIGHT = new Set(['actor', 'light', 'lamp', 'tollLantern', 'flame', 'glare', 'blaze', 'dust', 'sparks', 'gush', 'surge', 'smoke', 'torchFire']);

/** As it is drawn: metres from end to end, and its middle in the world. */ export interface Drawn { long: number; middle: Vec3 }
interface Going { note: Note; drawn: Drawn; by: number; at: Vec3; t: number; there: number; has?: Vec3 }
export class Takes {
  private before = new Map<string, Note>(); private going = new Map<string, Going>();
  reset() { this.before.clear(); this.going.clear(); }
  /** After the stage has said everything and before it is drawn. */
  apply(f: Frame, dt: number, drawn: (n: Note) => Drawn | undefined, still = false) {
    const now = new Map(f.notes.map((n) => [n.key, n]));
    if (still) this.going.clear();
    else for (const [by, { use, at, t, there }] of uses.taking()) {
      if (t > SOON || !TAKEN.test(f.m.props?.find((p) => p.id === use)?.says ?? '')) continue;
      for (const [key, n] of this.before) {
        if (this.going.has(key) || LIGHT.has(n.model) || n.carrier !== undefined) continue;
        const m = now.get(key), [x, y, z] = n.position;
        if (m && m.carrier === undefined && Math.hypot(m.position[0] - x, m.position[1] - y, m.position[2] - z) < ELSEWHERE) continue;
        const d = drawn(n); if (!d || d.long > LONG || Math.hypot(d.middle[0] - at[0], d.middle[2] - at[2]) > BESIDE || Math.abs(d.middle[1] - at[1]) > ABOVE) continue;
        this.going.set(key, { note: n, drawn: { long: d.long, middle: [...d.middle] }, by, at, t, there });
      }
    }
    for (const [key, g] of this.going) {
      g.t += dt; const palm = uses.palms.get(g.by), [x, y, z] = g.note.position;
      if (g.t > g.there && !g.has) {
        const off = (o: Going) => Math.max(0, Math.hypot(...palm!.map((v, i) => v - o.drawn.middle[i])) - o.drawn.long / 2);
        if (!palm || off(g) > MISSES || off(g) > HEAP && [...this.going.values()].some((o) => o !== g && o.by === g.by && off(o) < off(g))) { this.going.delete(key); continue; }
        g.has = [x - palm[0], y - palm[1], z - palm[2]];
      }
      if (g.t > g.there + KEEPS) { this.going.delete(key); continue; }
      // Until he has put it away he does not have it anywhere else.
      for (let i = f.notes.length - 1; i >= 0; i--) { const n = f.notes[i]; if (n.key === key || n.model === g.note.model && !this.before.has(n.key)) f.notes.splice(i, 1); }
      f.notes.push(g.has ? { ...g.note, ground: undefined, position: g.has.map((v, i) => v + palm![i]) as Vec3 } : g.note);
    }
    this.before.clear(); for (const n of f.notes) if (!this.going.has(n.key)) this.before.set(n.key, n);
  }
}
