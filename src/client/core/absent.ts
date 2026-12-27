import type { PlayerId, Snapshot } from '../../shared/types.ts';
import type { RosterEntry } from './net-protocol.ts';

// A friend whose line is gone is taken out of the game (sim/away.ts). His body goes within half a second, and his name stays and says why.

export const FADES = 0.5;
/** 1 is there, 0 gone. */
export const fading = (share: number, dt: number) => Math.max(0, share - dt / FADES);
/** And back: he comes as he went. */
export const coming = (share: number, dt: number) => Math.min(1, share + dt / FADES);
/** Has this one only lost his line? Whoever has left is not on the list any more. */
export const lineLost = (id: PlayerId, snapshot: Pick<Snapshot, 'players'>, roster: readonly RosterEntry[] | undefined) =>
  !snapshot.players.some((p) => p.id === id) && !!roster?.some((r) => r.id === id && !r.connected);
export const LOST = 'lost connection';

/** Remembers who was away, so that his return is known for what it is: he jumps from nowhere, and nobody's picture has to close over it. */
export class Away {
  private readonly ids = new Set<PlayerId>();
  look(snapshot: Pick<Snapshot, 'players'>, roster: readonly RosterEntry[]) {
    for (const r of roster) if (!r.connected && lineLost(r.id, snapshot, roster)) this.ids.add(r.id);
    for (const id of this.ids) if (!roster.some((r) => r.id === id)) this.ids.delete(id);
  }
  /** Is it his return from there? True only once, for whoever is put somewhere later does jump. */
  back(id: PlayerId) { return this.ids.delete(id); }
}
