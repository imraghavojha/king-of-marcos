/**
 * Host save data. Pass a snapshot to lastMile(), or firstDay()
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
  'road/end': 'stadium',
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
  // Fewer than four of the copyists got out of the library. The one of them who would have come on the thirteenth does not.
  if (signal === 'stacks/lost') return { ...state, freed: { ...state.freed, binder: false } };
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

/** What `after` has decided goes over what stood before. */
export const merge = (before: Campaign, after: Campaign): Campaign => ({
  ...before, ...after, ...((before.freed || after.freed) && { freed: { ...before.freed, ...after.freed } }), ...((before.captains || after.captains) && { captains: { ...before.captains, ...after.captains } }),
});
/** Whoever has finished these missions has beaten their captain: he yields, or he dies. Saves from before December 27 do not say so, and he would stand on the field again. */
const BEATEN = { '10-epiphany': 'pilgrims', '15-open-gym': 'orsola' } as const;
export function beaten(state: Campaign, done: readonly string[]): Campaign {
  const missing = Object.entries(BEATEN).filter(([mission, who]) => done.includes(mission) && !state.captains?.[who]).map(([, who]) => [who, 'paroled'] as const);
  return missing.length ? merge(state, { captains: Object.fromEntries(missing) }) : state;
}

const STOPS = ['kitchen', 'stadium', 'square', 'court', 'theatre', 'river', 'binder'] as const, CAPTAINS = ['pilgrims', 'redBoar', 'orsola', 'guild'] as const;
/** Only what a campaign can hold. From a save or from the net, so it may be anything. */
export function cleanCampaign(v: unknown): Campaign {
  const from = (x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {}), raw = from(v), freed = from(raw.freed), captains = from(raw.captains), out: Campaign = {};
  const stops = STOPS.filter((s) => Object.hasOwn(freed, s) && typeof freed[s] === 'boolean'), men = CAPTAINS.filter((c) => Object.hasOwn(captains, c) && ['fighting', 'dead', 'paroled'].includes(captains[c] as string));
  if (stops.length) out.freed = Object.fromEntries(stops.map((s) => [s, freed[s]]));
  if (men.length) out.captains = Object.fromEntries(men.map((c) => [c, captains[c]]));
  if (raw.bus === 'loop' || raw.bus === 'relief') out.bus = raw.bus;
  if (raw.car === 'home' || raw.car === 'lost') out.car = raw.car;
  if (raw.sky === 'closed' || raw.sky === 'thread') out.sky = raw.sky;
  return out;
}

/** Same async contract as loadMission. Resolve the saved variant before spawning the party. */
export async function missionFor(
  id: string,
  campaign: Campaign = {},
): Promise<import('../../src/sim/mission.ts').Mission> {
  switch (id) {
    case '11-last-mile':
      return (await import('./11-last-mile/index.ts')).lastMile(campaign);
    case '16-first-day':
      return (await import('./16-first-day/index.ts')).firstDay(campaign);
    default:
      return (await import('./index.ts')).loadMission(id);
  }
}
