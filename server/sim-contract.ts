import type { PlayerId, SessionConfig } from '../src/shared/types.ts';
import type { Sim } from '../src/sim/index.ts';

export type SessionPlayer = SessionConfig['players'][number];

/** Where soldiers were when a player pulled the trigger. */
export interface RewindSource {
  /**
   * Writes x, y, z, yaw of a soldier as this player saw it into `out`. Use it only to test a player's shot or swing
   * against living soldiers; the damage lands on the soldier as it is now. False means no history: use the present.
   */
  rewind(player: PlayerId, soldierId: number, out: Float32Array | number[]): boolean;
}

/** What the server uses from a simulation. */
export interface HostedSim extends Required<Pick<Sim, 'input' | 'tick' | 'join' | 'leave'>> {
  /** Set by the server before the first tick, never in solo play. The sim's hit tests should ask it when it is there. */
  lag?: RewindSource | null;
  /** Metres anyone can see in the current weather. */
  viewDistance?: number;
  /** Panels that are gone, by building id. Needed after a checkpoint puts some of them back. */
  broken?(): Record<number, number[]>;
}

export type SimFactory = (config: SessionConfig) => Promise<HostedSim>;
