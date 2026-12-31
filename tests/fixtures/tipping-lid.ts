import { readFileSync } from 'node:fs';
import type { CourseDef } from '../../src/shared/course.ts';

/** The scoreboard of mission 6 as it was until 30 December, when they still rode on it: a lid that tips, and a rim to hang from. The mission has no such thing any more, the game has. */
export const { T, ...course } = JSON.parse(readFileSync(new URL('./tipping-lid.json', import.meta.url), 'utf8')) as CourseDef & { T: Record<'tears' | 'drops' | 'swings' | 'up' | 'hits' | 'lies', number> };
