import type { PlayerId } from './types.ts';

/** What each player does again and again. The order is part of every save. */
export const HABITS = ['roof', 'blast', 'far', 'still', 'run', 'officer', 'wheels', 'indoors'] as const;
export type HabitId = (typeof HABITS)[number];

/** Eight whole numbers from 0 to 100, or nothing. From a save or from the net, so it may be anything. */
export function cleanHabits(v: unknown): number[] | undefined {
  if (!Array.isArray(v) || v.length !== HABITS.length || !v.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100)) return;
  return [...v];
}
/** What a mission tells at its end: habits/<player>/0.40.0.0.12.0.0.0. Undefined for any other signal, or another player's. */
export function habitsTold(phase: string, player: PlayerId): number[] | undefined {
  const [what, who, list] = phase.split('/');
  return what === 'habits' && who === String(player) && list ? cleanHabits(list.split('.').map(Number)) : undefined;
}
