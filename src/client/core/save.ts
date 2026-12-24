import type { Campaign } from '../../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { CHARACTERS } from '../../shared/constants.ts';
import type { CharacterId } from '../../shared/types.ts';

export const DIFFICULTIES = ['easy', 'regular', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
interface Save { version: number; done: string[]; campaign: Campaign; character: CharacterId; name: string; difficulty: Difficulty; /** What the army remembers of this player. See shared/habits.ts. */ habits?: number[] }
const KEY = 'kom-save', VERSION = 2;
/** Missions that got another number since version 1. */
const RENAMED: Record<string, string> = { '14-office-hours': '16-quad', '15-first-day': '16-first-day' };
export function upgrade<T extends { version?: number; done: string[] }>(saved: T): T {
  return (saved.version ?? 1) >= VERSION ? saved : { ...saved, version: VERSION, done: saved.done.map((id) => RENAMED[id] ?? id) };
}

function load(): Save {
  const empty: Save = { version: VERSION, done: [], campaign: {}, character: 'raghav', name: '', difficulty: 'regular' };
  try {
    const saved = upgrade({ ...empty, version: 1, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Save);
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
