import type { PlayerId, SessionConfig, VehicleState } from '../src/shared/types.ts';
import type { Checkpoint, Sim } from '../src/sim/index.ts';

export type SessionPlayer = SessionConfig['players'][number];

/** Where soldiers were when a player pulled the trigger. */
export interface RewindSource {
  /**
   * Writes x, y, z, yaw of a soldier as this player saw it into `out`. Use it only to test a player's shot or swing
   * against living soldiers; the damage lands on the soldier as it is now. False means no history: use the present.
   */
  rewind(player: PlayerId, soldierId: number, out: Float32Array | number[]): boolean;
  /** Ticks by which that goes back for this player just now, from the last snapshot. */
  depth?(player: PlayerId): number;
  /** Where the vehicle was that this player saw round him. Null: no history of it. */
  ride?(player: PlayerId, vehicle: number): Pick<VehicleState, 'position' | 'rotation'> | null;
}

/** What the server uses from a simulation. */
export interface HostedSim extends Required<Pick<Sim, 'input' | 'tick' | 'join' | 'leave'>> {
  /** Set by the server before the first tick, never in solo play. The sim's hit tests should ask it when it is there. */
  savedCheckpoint?(): Checkpoint | undefined;
  /** Throws if this checkpoint cannot be played. Then the game is of no use any more. */
  loadCheckpoint?(point: Checkpoint): void;
  /** The name of the act that is running, and a fresh game that begins with it. */
  act?(): string | undefined;
  startAt?(act: string): void;
  lag?: RewindSource | null;
  /** His line is gone: he is taken out, and what he has is kept for him, see src/sim/away.ts. */
  away?(player: PlayerId): void;
  /** It is back. False: there is no firm ground beside anybody just now, ask again. */
  comeBack?(player: PlayerId): boolean;
  /** Metres anyone can see in the current weather. */
  viewDistance?: number;
  /** Panels that are gone, by building id. Needed after a checkpoint puts some of them back. */
  broken?(): Record<number, number[]>;
}

export type SimFactory = (config: SessionConfig) => Promise<HostedSim>;
