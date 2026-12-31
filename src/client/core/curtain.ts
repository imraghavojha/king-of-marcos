import type { PlayerState, Vec3 } from '../../shared/types.ts';
import type { WorldQuery } from './context.ts';

// One dark for every seam: nobody can be helped any more, a checkpoint, the end of a mission, the way out to the menu.
// The simulation knows nothing of it. It goes back to the checkpoint when it does (index.ts, players.ts), and the picture is black by then.

/** How far it is shut, and how far the sound has gone with it, 0 to 1. The audio engine reads `quiet`. */
export const curtain = { shut: 0, quiet: 0 };

/** Seconds: shutting before the checkpoint, black behind it, and opening again. */
export const SHUTS = 0.6, BLACK = 0.2, OPENS = 0.7;
/** From the fall of the last one to the checkpoint, as the simulation counts it: friends, or somebody alone who has helped himself once already, and somebody alone who still can. */
const LOST = 2, ALONE = 3.8, LATE = 1.5;

export class Curtain {
  private down = 0;
  private self = false;
  private hold = 0;
  private opens = OPENS;
  private closing: { seconds: number; sound: boolean } | null = null;
  /** Shuts for good. At the end of a mission the sound of the place stays, on the way out it goes as well. */
  close(seconds: number, sound: boolean) { this.closing = { seconds, sound }; }
  /** A checkpoint: everything is another moment. Also where nobody has fallen. */
  restored() { this.down = 0; this.hold = BLACK; this.opens = OPENS; curtain.shut = curtain.quiet = 1; }
  /** `still`: the time of the game stands, and only what has been asked for goes on. `mute`: a dark that is not ours, with nothing to hear in it. */
  update(dt: number, players: readonly Pick<PlayerState, 'health' | 'use' | 'draggedBy' | 'done'>[] | undefined, still = false, mute = false) {
    if (this.closing) {
      const step = dt / this.closing.seconds;
      curtain.shut = Math.min(1, curtain.shut + step);
      curtain.quiet = this.closing.sound ? Math.min(1, curtain.quiet + step) : Math.max(0, curtain.quiet - step);
      return;
    }
    if (still) return;
    const lost = !!players?.length && players.every((p) => p.health <= 0);
    // Alone and getting himself up: as long as he goes on he has all the time he needs (players.ts).
    const rises = lost && players.length === 1 && players[0].use === 'help' && !!players[0].done;
    if (!lost) { this.down = 0; this.self = false; }
    else {
      // Alone, and somebody drags him off: as long as that lasts he does not bleed (players.ts), and nothing is over yet.
      if (!rises && (players.length > 1 || players[0].draggedBy === undefined)) this.down += dt;
      // What the key would do says whether he can still help himself.
      if (players.length === 1 && players[0].use === 'help') this.self = true;
    }
    // The checkpoint is late: a mission has other plans with him, or the line hangs. Then he sees what is there, and never sits before a black picture.
    const over = this.down - (this.self ? ALONE : LOST), want = lost && !rises && over < LATE ? Math.min(1, Math.max(0, over / SHUTS + 1)) : 0;
    if (this.hold > 0) this.hold -= dt;
    // Helped up in the last moment: out of the dark at once.
    else if (want >= curtain.shut) { curtain.shut = want; this.opens = 0.25; }
    else curtain.shut = Math.max(want, curtain.shut - dt / this.opens);
    curtain.quiet = mute ? Math.min(1, curtain.quiet + dt / 0.3) : curtain.shut;
  }
}

/** Metres that have to be free before him, so that he does not come back with his face to a wall. */
const FREE = 5;
/** Where somebody looks who comes back: to where he has to go, if the way there begins open and level. Otherwise the way he looked when it was saved. */
export function facing(at: Vec3, target: Vec3 | null | undefined, world: Pick<WorldQuery, 'raycast'>, saved: number | undefined): number | undefined {
  if (!target) return saved;
  const x = target[0] - at[0], z = target[2] - at[2], far = Math.hypot(x, z);
  if (far < 3 || Math.abs(target[1] - at[1]) > far * 0.5) return saved;
  if (world.raycast([at[0], at[1] + 1.4, at[2]], [x / far, 0, z / far], Math.min(FREE, far))) return saved;
  return Math.atan2(-x, -z);
}
