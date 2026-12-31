import type { Campaign } from '../../../content/missions/campaign.ts';
import type { CharacterId, PlayerId } from '../../shared/types.ts';

/** Control messages are JSON text. Everything sent every tick is binary, see src/shared/codec.ts. */
export interface Hello {
  t: 'hello';
  protocol: string;
  /** Which build this page and its city are from. A page in development has none. */
  build?: string;
  lobby?: boolean;
  /** This client reports when the new level has loaded. */
  syncStart?: boolean;
  continueGame?: boolean;
  action: 'create' | 'join' | 'resume';
  code?: string;
  /** Proves this is the same player after a drop. */
  token?: string;
  name?: string;
  character?: CharacterId;
  mission?: string;
  /** What the army remembers of this player. See shared/habits.ts. */
  habits?: number[];
  /** Only for a new room. */
  difficulty?: 'easy' | 'regular' | 'hard';
  /** Only for a new room: what whoever opens it has decided in earlier missions. */
  campaign?: Campaign;
}
export type LobbyAction = { t: 'ready'; ready: boolean } | { t: 'choose'; character: CharacterId } | { t: 'begin' } | { t: 'leave' };
export type ClientText = Hello | LobbyAction | { t: 'loaded'; epoch: number } | /** He watches the film that runs in this room, or no longer. */ { t: 'film'; on: boolean; epoch: number } | /** He has skipped the last scene of the mission and sits in the dark. */ { t: 'skipped' } | { t: 'mission'; id: string };

export interface RosterEntry { id: PlayerId; name: string; character: CharacterId; connected: boolean; /** The start waits for him. */ loading?: boolean }
export interface Welcome {
  /** Desktop friends games belong to the computer that opened them. */
  hostId?: PlayerId;
  /** A reconnect or late arrival can miss the single completion event. */
  completed?: boolean;
  /** What the mission that is over has decided, for the save of each friend, also of one who came in when it had been decided. */
  decided?: Campaign;
  t: 'welcome';
  loading?: boolean;
  code: string;
  token: string;
  playerId: PlayerId;
  epoch: number;
  tick: number;
  mission: string;
  seed: number;
  roster: RosterEntry[];
  /** Panels already gone, by building id, for someone who arrives late. */
  broken: Record<number, number[]>;
  /** What earlier missions decided. The mission is built from it, so everybody needs the same. */
  campaign?: Campaign;
}
export interface Lobby {
  t: 'lobby';
  code: string;
  playerId: PlayerId;
  token: string;
  mission: string;
  roster: RosterEntry[];
  ready: PlayerId[];
}
export type ServerText = Lobby | Welcome | { t: 'roster'; roster: RosterEntry[]; /** As in Welcome. */ decided?: Campaign } | { t: 'refused'; reason: Refusal } | /** To the host: his computer could not keep the progress. */ { t: 'unsaved' } | /** The room builds this mission and cannot say anything until it has. Comes every second or so meanwhile, from the server and not from the room. */ { t: 'building'; mission: string };

export type Refusal = 'version' | 'full' | 'not-found' | 'busy' | 'too-many-tries' | 'bad-request' | 'replaced' | 'room-closed' | 'server-error';

export const CODE_LENGTH = 5;
/** No 0/O or 1/I/L. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Close codes: 4000 means do not reconnect. */
export const CLOSE_REFUSED = 4000;
