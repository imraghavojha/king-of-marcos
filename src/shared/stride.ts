import { gait, PACE } from './gait.ts';

// How fast soldiers and people of the town go, beside a player who goes as gait.ts says.
//
// THE RULE. Every speed in the simulation and in the missions was written for a player who jogs at 4.8 m/s and sprints at 7.65. `fit` turns
// such a number into what means the same beside today's player: whoever was just behind a sprinter still is, whoever kept up with somebody
// who jogs still does, and a walk stays a walk. It holds for what somebody does (`pace: 5.4`) and for what is asked of a player
// (`speed > 6`: he runs). Nobody copies a number of gait.ts.
//
// Only + - * / and Math.sqrt here: server, client and replays get the same last digit.

/** What the numbers in the code were written for. */
export const WAS = { walk: 1.6, jog: 4.8, sprint: 7.65 } as const;

/** Metres per second as they stand in the code to metres per second as they are gone. */
export function fit(v: number): number {
  if (!gait.on) return v;
  if (v < 0) return -fit(-v);
  if (v <= WAS.walk) return (v * PACE.walk) / WAS.walk;
  if (v <= WAS.jog) return PACE.walk + ((v - WAS.walk) * (PACE.jog - PACE.walk)) / (WAS.jog - WAS.walk);
  if (v <= WAS.sprint) return PACE.jog + ((v - WAS.jog) * (PACE.sprint - PACE.jog)) / (WAS.sprint - WAS.jog);
  return (v * PACE.sprint) / WAS.sprint;
}
