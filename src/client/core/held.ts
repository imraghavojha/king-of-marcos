// One mistake in one part of the picture costs that part one picture. It is written down once, and everything else goes on.
// What cannot go on, a graphics chip that was taken away or a picture that fails every time, comes back by loading the page anew:
// online into the same place in the same room, alone at the last act (solo.ts has put that into the address).

interface Count { row: number; last: number }

/** Told like a mistake nobody caught, so that every test with a real page still fails over it. */
const tell = (text: string, error: unknown) => { console.error(text); if (typeof reportError === 'function') reportError(error); else console.error(error); };
const said = new Set<string>();
/** Runs one part of something bigger. If it fails, that is written down once and the others have their turn. False: it failed. */
export function part(name: string, run: () => void): boolean {
  try { run(); return true; } catch (error) { fault(name, error); return false; }
}
/** The same for a loop that runs too often for a function of its own: `for (…) try { … } catch (error) { fault('soldier', error); }` */
export function fault(name: string, error: unknown) {
  if (said.has(name)) return;
  said.add(name);
  tell(`The game goes on, but "${name}" failed:`, error);
}

export class Held {
  private readonly seen = new Map<string, Count>();
  private now = 0;
  private readonly log: (text: string, error: unknown) => void;
  constructor(log = tell) { this.log = log; }
  /** At the top of every picture. */
  next() { this.now++; }
  /** Says in how many pictures without a pause this part has failed by now. */
  note(part: string, error: unknown): number {
    let count = this.seen.get(part);
    if (!count) { this.seen.set(part, (count = { row: 0, last: -2 })); this.log(`The game goes on, but "${part}" failed:`, error); }
    if (count.last !== this.now) { count.row = count.last === this.now - 1 ? count.row + 1 : 1; count.last = this.now; }
    return count.row;
  }
}

/** Pictures without a pause in which a part may fail that nobody can play without: about three seconds. */
export const HOPELESS = 180;
const KEY = 'kom-recovered', WITHIN = 180_000, MOST = 3;

/** May the page be loaded anew by itself? Not for ever: a chip that is lost every time needs a word to the player instead. */
export function mayReload(store: Pick<Storage, 'getItem' | 'setItem'>, now = Date.now()): boolean {
  try {
    const raw: unknown = JSON.parse(store.getItem(KEY) ?? '[]');
    const times = (Array.isArray(raw) ? raw : []).filter((t): t is number => typeof t === 'number' && t <= now && now - t < WITHIN);
    if (times.length >= MOST) return false;
    store.setItem(KEY, JSON.stringify([...times, now]));
    return true;
  } catch { return false; }
}

/** The last camera that was somewhere. One that is nowhere shows nothing, and never comes back by itself, because it follows its own last place. */
export class LastView {
  private readonly at = [0, 0, 0, 0, 0, 0, 1];
  private had = false;
  /** False: this one was no place, and the last good one stands there again. */
  keep(camera: { position: { x: number; y: number; z: number; set(x: number, y: number, z: number): unknown }; quaternion: { x: number; y: number; z: number; w: number; set(x: number, y: number, z: number, w: number): unknown }; fov: number; updateProjectionMatrix(): void }): boolean {
    const { position: p, quaternion: q } = camera, { at } = this;
    if (Number.isFinite(p.x + p.y + p.z + q.x + q.y + q.z + q.w + camera.fov)) {
      at[0] = p.x; at[1] = p.y; at[2] = p.z; at[3] = q.x; at[4] = q.y; at[5] = q.z; at[6] = q.w;
      return this.had = true;
    }
    if (!Number.isFinite(camera.fov)) { camera.fov = 56; camera.updateProjectionMatrix(); }
    if (this.had) { p.set(at[0], at[1], at[2]); q.set(at[3], at[4], at[5], at[6]); }
    return false;
  }
}
