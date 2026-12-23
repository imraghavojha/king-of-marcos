// Shared by the opening five. Timelines are baked into ordinary, one-shot
// triggers. Checkpoints own all progress, including optional jobs and forks.
import type { Action, Objective, Trigger, Spawn } from '../../../src/sim/mission.ts';

export const cue = (signal: string): Action => ({ signal });
export const after = (seconds: number, ...actions: Action[]): Trigger => ({ after: seconds, actions });
export const enable = (setProp: string, active = true): Action => ({ setProp, active });
export const men = (at: string, unit: Spawn['unit'], count = 1, fixed = true): Action => ({
  spawn: { unit, at, count, fixed },
});

// Walk with a person, cross a moving hazard or meet a delivery. The endpoint
// stays live if players get there late. A shortcut can end the scene earlier.
export function passage(
  id: string,
  area: string,
  seconds: number,
  next: string,
  start: Action[],
  triggers: Trigger[],
  options: Pick<Objective, 'checkpoint' | 'vehicle' | 'failTo' | 'update' | 'readyEarly'> = {},
): Objective {
  return {
    id,
    area,
    kind: 'script',
    seconds,
    next,
    start,
    // The runtime keeps all unplayed cues, reinforcements and branches.
    // Once the scene is over, a clear destination should be enough.
    readyEarly: true,
    ...options,
    triggers: [...triggers, { enter: area, after: seconds, actions: [{ goto: next }] }],
  };
}
