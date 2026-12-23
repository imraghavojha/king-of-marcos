import type { Campaign } from '../../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { CHARACTERS } from '../../shared/constants.ts';
import type { CharacterId } from '../../shared/types.ts';

interface Save { done: string[]; campaign: Campaign; character: CharacterId; name: string }
const KEY = 'kom-save';

function load(): Save {
  const empty: Save = { done: [], campaign: {}, character: 'raghav', name: '' };
  try {
    const saved = { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Save;
    return CHARACTERS.includes(saved.character) ? saved : { ...saved, character: 'raghav' };
  } catch { return empty; }
}
export const save = load();
export function keep(change: Partial<Save>) {
  Object.assign(save, change);
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* Private window: progress lasts for this visit. */ }
}
export const finish = (mission: string) => { if (!save.done.includes(mission)) keep({ done: [...save.done, mission] }); };
/** Everything finished, plus the next one. */
export const isOpen = (mission: string) => { const at = CAMPAIGN.indexOf(mission); return at === 0 || save.done.includes(CAMPAIGN[at - 1]) || save.done.includes(mission); };
export const after = (mission: string): string | undefined => CAMPAIGN[CAMPAIGN.indexOf(mission) + 1];
