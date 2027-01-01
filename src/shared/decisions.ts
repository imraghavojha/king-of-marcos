import { record, type Campaign } from '../../content/missions/campaign.ts';

type Choice = { signal: string; tick: number };

// Gameplay starts at tick one. Tick zero belongs to decisions carried over
// from a previous build. Apply those last, even after a second migration.
// record still resolves competing signals within each timeline in order.
function ordered(choices: readonly Choice[]) {
  return [...choices.filter(c => c.tick !== 0), ...choices.filter(c => c.tick === 0)];
}

export function carried(choices: readonly Choice[]) {
  return ordered(choices).map(({ signal }) => ({ signal, tick: 0 }));
}

export function decided(choices: readonly Choice[]): Campaign {
  return ordered(choices).reduce((state, c) => record(state, c.signal), {} as Campaign);
}
