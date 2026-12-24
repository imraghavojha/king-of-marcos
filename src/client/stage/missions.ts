import type { Score } from './score.ts';

/** Every mission's script loads by itself, so one that is being rewritten never stops the others from starting. */
export const SCORES: Record<string, () => Promise<Score>> = {
  '01-quiet-hours': () => import('./missions/01.ts').then((m) => m.quietHours),
  '02-toll-road': () => import('./missions/02.ts').then((m) => m.tollRoad),
  '03-dine-in': () => import('./missions/03.ts').then((m) => m.dineIn),
  '04-new-year': () => import('./missions/04.ts').then((m) => m.newYear),
  '05-still-water': () => import('./missions/05.ts').then((m) => m.stillWater),
  '06-home-court': () => import('./missions/06.ts').then((m) => m.homeCourt),
  '07-high-water': () => import('./missions/07.ts').then((m) => m.highWater),
  '08-command-performance': () => import('./missions/08.ts').then((m) => m.performance),
  '09-top-down': () => import('./missions/09.ts').then((m) => m.topDown),
  '10-epiphany': () => import('./missions/10.ts').then((m) => m.epiphany),
  '11-last-mile': () => import('./missions/11.ts').then((m) => m.lastMile),
  '12-quiet-floor': () => import('./missions/12.ts').then((m) => m.quietFloor),
  '13-bus-loop': () => import('./missions/13.ts').then((m) => m.busLoop),
  '14-office-hours': () => import('./missions/14.ts').then((m) => m.officeHours),
  '15-open-gym': () => import('./missions/15.ts').then((m) => m.openGym),
  '16-first-day': () => import('./missions/16-first-day.ts').then((m) => m.firstDay),
};

export async function loadScore(id: string): Promise<Score | null> {
  try { return (await SCORES[id]?.()) ?? null; } catch (error) { console.error('The stage script of ' + id + ' does not load.', error); return null; }
}
