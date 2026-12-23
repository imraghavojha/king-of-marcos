/**
 * Host save data. Pass a snapshot to lastMile(), officeHours() or firstDay()
 * before creating the sim. Commit only on mission completion, after discarding
 * signals on a rolled-back timeline. No shared mutable state across sessions.
 * Omitted values give a standalone run the previously liberated stops and all
 * four captains. A captain who died or accepted terms is off the field.
 * Signals are <captain>/dead, <captain>/paroled and freed/<stop>.
 * Neither the worker nor the server needs write access to shared globals.
 */
export type Captain = 'pilgrims' | 'redBoar' | 'orsola' | 'guild';
export interface Campaign {
  freed?: Partial<Record<'kitchen' | 'stadium' | 'square' | 'court' | 'theatre' | 'river' | 'binder', boolean>>;
  captains?: Partial<Record<Captain, 'fighting' | 'dead' | 'paroled'>>;
  bus?: 'loop' | 'relief';
  car?: 'home' | 'lost';
  sky?: 'closed' | 'thread';
}

// Record the cues the earlier missions actually send. See their finish
// actions. These flags are set on the winning timeline only.
const returns: Partial<Record<string, keyof NonNullable<Campaign['freed']>>> = {
  'meal/load': 'kitchen',
  'stadium/encore': 'stadium',
  'front/coats': 'court',
  'rope/bank': 'river',
  'actors/rope': 'theatre',
  'stacks/safe': 'binder',
};
export function record(state: Campaign, signal: string): Campaign {
  const place = Object.hasOwn(returns, signal) ? returns[signal] : undefined;
  if (place) return { ...state, freed: { ...state.freed, [place]: true } };
  const [subject, result] = signal.split('/');
  if (
    (subject === 'pilgrims' || subject === 'redBoar' || subject === 'orsola' || subject === 'guild') &&
    (result === 'dead' || result === 'paroled')
  ) {
    return { ...state, captains: { ...state.captains, [subject]: result } };
  }
  if (subject === 'freed' && (result === 'kitchen' || result === 'stadium' || result === 'square')) {
    return { ...state, freed: { ...state.freed, [result]: true } };
  }
  switch (signal) {
    case 'sky/closes':
      return { ...state, sky: 'closed' };
    case 'sky/thread':
      return { ...state, sky: 'thread' };
    case 'car/home':
      return { ...state, car: 'home' };
    case 'car/lost':
      return { ...state, car: 'lost' };
    case 'bus/loop':
      return { ...state, bus: 'loop' };
    case 'bus/relief':
      return { ...state, bus: 'relief' };
    default:
      return state;
  }
}

/** Same async contract as loadMission. Resolve the saved variant before spawning the party. */
export async function missionFor(
  id: string,
  campaign: Campaign = {},
): Promise<import('../../src/sim/mission.ts').Mission> {
  switch (id) {
    case '11-last-mile':
      return (await import('./11-last-mile/index.ts')).lastMile(campaign);
    case '16-quad':
      return (await import('./16-quad/index.ts')).officeHours(campaign);
    case '16-first-day':
      return (await import('./16-first-day/index.ts')).firstDay(campaign);
    default:
      return (await import('./index.ts')).loadMission(id);
  }
}
