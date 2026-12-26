import type { PlayerId, Snapshot } from '../../shared/types.ts';
import type { RosterEntry } from './net-protocol.ts';

// A friend whose line is gone is taken out of the game (sim/away.ts). His body goes within half a second, and his name stays and says why.

export const FADES = 0.5;
/** 1 is there, 0 gone. */
export const fading = (share: number, dt: number) => Math.max(0, share - dt / FADES);
/** Has this one only lost his line? Whoever has left is not on the list any more. */
export const lineLost = (id: PlayerId, snapshot: Pick<Snapshot, 'players'>, roster: readonly RosterEntry[] | undefined) =>
  !snapshot.players.some((p) => p.id === id) && !!roster?.some((r) => r.id === id && !r.connected);
export const LOST = 'lost connection';
