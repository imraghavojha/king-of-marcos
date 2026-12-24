import type { Game } from './index.ts';

/**
 * Every signal of the mission, and when it was last given. It is part of the checkpoint and of every snapshot, so that
 * whoever joins late, or comes back to a checkpoint, sees the same stage as somebody who was there all along.
 * Called after every tick, and once more before the next one for what happened in between. Asking twice changes nothing.
 */
export function remember(g: Game) {
  const { told, time } = g.s;
  for (const e of g.events) {
    if (e.type !== 'mission' || e.id !== g.mission.id || e.phase === 'restore') continue;
    const old = told.find((t) => t.id === e.phase);
    if (old) old.at = time;
    else told.push({ id: e.phase, at: time });
  }
}
