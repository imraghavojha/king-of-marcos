import { beaten, cleanCampaign, merge, type Campaign } from '../../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { CHARACTERS } from '../../shared/constants.ts';
import { cleanHabits } from '../../shared/habits.ts';
import type { CharacterId } from '../../shared/types.ts';

export const DIFFICULTIES = ['easy', 'regular', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
interface Save { version: number; done: string[]; campaign: Campaign; character: CharacterId; name: string; difficulty: Difficulty; /** The mission with which the campaign goes on. A mission played again out of the list does not change it. Older saves have none. */ at?: string; /** What the army remembers of this player. See shared/habits.ts. */ habits?: number[] }
const KEY = 'kom-save', /** The one before it, for the day the newest cannot be read. */ BEFORE = 'kom-save-before', VERSION = 2;
/** Missions that got another number since version 1. */
const RENAMED: Record<string, string> = { '14-office-hours': '16-quad', '15-first-day': '16-first-day' };
export function upgrade<T extends { version?: number; done: string[] }>(saved: T): T {
  return (saved.version ?? 1) >= VERSION ? saved : { ...saved, version: VERSION, done: saved.done.map((id) => RENAMED[id] ?? id) };
}

/** Every field for itself: one that is broken costs that field, and not the campaign. Null: this is no save at all. */
export function read(text: string | null): Save | null {
  const empty: Save = { version: VERSION, done: [], campaign: {}, character: 'raghav', name: '', difficulty: 'regular' };
  let raw: Partial<Record<keyof Save, unknown>>;
  try { raw = JSON.parse(text ?? 'null'); } catch { return null; }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const done = Array.isArray(raw.done) ? [...new Set(raw.done.filter((id): id is string => typeof id === 'string'))] : [];
  const saved = upgrade({ ...empty, version: typeof raw.version === 'number' ? raw.version : 1, done });
  return {
    ...saved,
    campaign: beaten((typeof raw.campaign === 'object' && raw.campaign && cleanCampaign(raw.campaign)) || {}, saved.done),
    character: CHARACTERS.find((c) => c === raw.character) ?? empty.character,
    name: typeof raw.name === 'string' ? raw.name : '',
    difficulty: DIFFICULTIES.find((d) => d === raw.difficulty) ?? empty.difficulty,
    ...(typeof raw.at === 'string' && CAMPAIGN.includes(raw.at) && { at: raw.at }),
    ...(Array.isArray(raw.habits) && { habits: cleanHabits(raw.habits) }),
  };
}
const stored = () => { try { return read(localStorage.getItem(KEY)) ?? read(localStorage.getItem(BEFORE)); } catch { return null; } };
export const save: Save = stored() ?? read('{}')!;
/** Another window may have finished a mission since this one was opened. What is done stays done, whoever writes last. */
export function keep(change: Partial<Save>, anew = false) {
  const other = stored();
  Object.assign(save, change);
  if (other) {
    save.done = [...new Set([...other.done, ...save.done])];
    if (!anew) save.campaign = merge(other.campaign, save.campaign);
  }
  try {
    const text = JSON.stringify(save), was = localStorage.getItem(KEY);
    if (was && was !== text && read(was)) localStorage.setItem(BEFORE, was);
    localStorage.setItem(KEY, text);
  } catch { /* Private window: progress lasts for this visit. */ }
}
/**
 * Whom he plays among his friends: given by the room, or taken in the waiting room. When their game goes on another day, he asks for the same one and gets
 * his own things back. Everybody used to ask for whoever stood in his save from the first day on, and whoever came first got the things of a friend.
 */
export function playsAs(roster: readonly { id: number; character: CharacterId }[], id: number) {
  const mine = roster.find((r) => r.id === id)?.character;
  if (mine && mine !== save.character) keep({ character: mine });
}
export function finish(mission: string) {
  const next = mission === standsAt() ? after(mission) ?? mission : save.at;
  if (!save.done.includes(mission) || next !== save.at) keep({ done: save.done.includes(mission) ? save.done : [...save.done, mission], at: next });
}
/** The mission with which the campaign goes on. */
export const standsAt = (): string => (save.at && isOpen(save.at) ? save.at : CAMPAIGN.findLast(isOpen) ?? CAMPAIGN[0]);
/** From the first day again. What was decided is forgotten, also by the army. What has been finished stays open. */
export const beginAgain = () => keep({ campaign: {}, at: CAMPAIGN[0], habits: undefined }, true);
/** Everything finished, plus the next one. */
export const isOpen = (mission: string) => { const at = CAMPAIGN.indexOf(mission); return at === 0 || save.done.includes(CAMPAIGN[at - 1]) || save.done.includes(mission); };
export const after = (mission: string): string | undefined => CAMPAIGN[CAMPAIGN.indexOf(mission) + 1];
