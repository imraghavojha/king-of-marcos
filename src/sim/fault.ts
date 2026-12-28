import type { Game } from './index.ts';
import { enterAct } from './acts.ts';

// One mistake in one part of the game costs that part one step, and not the evening of four people. Only where people play
// (Game.forgiving, set by the server and by the worker of solo play): a test or the lab still stops at the mistake and shows it.

interface Count { row: number; last: number }
/** Ticks an act may fail in the same place without a pause before something is done about it. */
const STUCK = 150;
/** How many different mistakes are written down. */
const TOLD = 40;

export class Faults {
  /** Its own clock. That of the game goes back with a checkpoint. */
  now = 0;
  readonly seen = new Map<string, Count>();
  private restarted = -1;

  note(name: string, error: unknown) {
    let count = this.seen.get(name);
    if (!count) {
      if (this.seen.size >= 400) this.seen.clear();
      this.seen.set(name, (count = { row: 0, last: -2 }));
      if (this.seen.size <= TOLD) console.error(`The game goes on, but "${name}" failed:`, error);
    }
    if (count.last === this.now) return;
    count.row = count.last === this.now - 1 ? count.row + 1 : 1;
    count.last = this.now;
  }

  /** What fails in an act again and again keeps everybody in it for good. First the checkpoint, and if that does not help, the next act. */
  settle(g: Game) {
    const now = this.now++;
    if (!g.mission.acts || g.s.retry) return;
    for (const [name, count] of this.seen) {
      if (!name.startsWith('act ') || count.last !== now || count.row < STUCK) continue;
      count.row = 0;
      if (this.restarted !== g.s.step) { this.restarted = g.s.step; g.s.retry = true; }
      else { this.restarted = -1; g.safe('leaving a broken act', () => enterAct(g, g.s.step + 1, true)); }
      return;
    }
  }
}
