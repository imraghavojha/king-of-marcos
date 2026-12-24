import { watchExits } from '../16-first-day/ranks.ts';
import type { Action, Mission, MissionContext, Objective } from '../../../src/sim/mission.ts';
import { host, mark } from '../06-home-court/host.ts';
import { salvage } from './rescue.ts';
import { areas, start } from './places.ts';
import { lines } from './lines.ts';
import { footsteps, listen } from './acoustics.ts';

const monk = (at: keyof typeof areas, passive = true): Action => ({
  spawn: { unit: 'lantern', at, passive, fixed: true },
});
function listenForSteps(c: MissionContext) {
  if (footsteps(c) > 10) c.act({ goto: 'Cut the bell rope' });
}
function quiet(id: string, area: keyof typeof areas, start: Action[] = []): Objective {
  return { id, kind: 'stealth', area, noiseLimit: 65, failTo: 'Cut the bell rope', start, update: listenForSteps };
}

export default {
  id: '12-quiet-floor',
  day: 11,
  start,
  yaw: 1.55,
  areas,
  contingent: 'lantern',
  weapons: ['crossbow', 'knife', 'autoShotgun', 'pistol'],
  setup: [
    { setProp: 'cart', active: false },
    { weather: 'clear', hour: 22.4 },
    monk('gate'),
    monk('coffee'),
    { spawn: { unit: 'lantern', at: 'lab', group: 'copyists', pose: 'work', passive: true, fixed: true } },
    { reward: 'ammo', at: 'railNorth' },
  ],
  props: [
    { id: 'cart', at: 'railNorth', via: 'use', repeat: true, actions: [] },
    { id: 'wax', at: 'lab', via: 'use', actions: [{ signal: 'cart/waxed' }] },
    { id: 'wick/desk', at: 'candles', via: 'use', radius: 3, actions: [{ signal: 'alkek/dark-north' }] },
    { id: 'wick/lab', at: 'lab', via: 'use', radius: 3, actions: [{ signal: 'alkek/dark-south' }] },
    { id: 'silence', at: 'rope', via: 'shot', radius: 0.85, actions: [{ signal: 'alkek/clapper' }] },
  ],
  objectives: (
    [
      {
        ...quiet('Enter the library', 'seal'),
        triggers: [{ enter: 'gallery', actions: [{ goto: 'Climb past the lifts' }] }],
        update(c) {
          // Give the warning on the steps while there is still time to slow.
          if (c.players.some((p) => p.health && p.position[0] < areas.gallery.center[0] + 18) && mark(c, 'alkek/steps'))
            c.act(lines.carpet);
          const [x, y, z] = areas.desk.center;
          // Some terrain packs still seal the excavated north wing. Use the
          // other real L2 entrance while that happens, never skip a floor.
          if (c.inside('seal') && host(c).world.groundHeight(x, z, y + 0.4) > y + 1)
            c.act({ goto: 'Enter the theatre stair' });
          listenForSteps(c);
        },
        next: 'Pass the desk',
      },
      { ...quiet('Enter the theatre stair', 'theatreStair', [monk('west')]), next: 'Cross the third floor' },
      quiet('Pass the desk', 'desk'),
      quiet('Climb past the lifts', 'stair'),
      quiet('Cross the third floor', 'commons', [
        monk('models'),
        monk('language'),
        { signal: 'alkek/pages' },
        { spawn: { unit: 'crossbowman', at: 'screens', passive: true } },
      ]),
      { ...quiet('Take the southeast stair', 'southStair'), checkpoint: true },
      quiet('Cross the study', 'tutoring', [monk('data'), monk('southDoor')]),
      {
        ...quiet('Slip past the bell', 'northStair'),
        next: 'Get the monks out',
        finish: [{ signal: 'alkek/hands-still' }],
      },
      // A noisy party can shoot the clapper from the stair, pull the rope out
      // by hand, or let the call finish and fight through the returning column.
      {
        id: 'Cut the bell rope',
        kind: 'interact',
        area: 'bell',
        timeout: 46,
        failTo: 'Get past the column',
        next: 'Save the last binder',
        update(c) {
          host(c).s.counters.alarm = 1;
        },
        start: [
          { alert: true },
          { group: 'copyists', pose: 'join' },
          { signal: 'alkek/bell' },
          monk('data', false),
          { spawn: { unit: 'levy', at: 'west', count: 4, contingent: 'pilgrims' } },
          { reward: 'autoShotgun', at: 'stair' },
          { spawn: { unit: 'crossbowman', at: 'gallery', fixed: true } },
          { spawn: { unit: 'climber', at: 'wing', count: 2 } },
          { spawn: { unit: 'spearman', at: 'mats', count: 2 } },
        ],
        triggers: [
          { used: 'silence', actions: [{ goto: 'Save the last binder' }] },
          {
            after: 14,
            actions: [{ signal: 'alkek/bell' }, { spawn: { unit: 'hookman', at: 'southDoor', fixed: true } }],
          },
          { after: 31, actions: [{ signal: 'alkek/bell' }, { spawn: { unit: 'penitent', at: 'stair', count: 2 } }] },
        ],
        finish: [{ signal: 'alkek/clapper' }],
      },
      {
        id: 'Get past the column',
        kind: 'reach',
        area: 'northStair',
        start: [
          { spawn: { unit: 'censer', at: 'data', fixed: true } },
          { spawn: { unit: 'manAtArms', at: 'tutoring', count: 3 } },
          { reward: 'ammo', at: 'bell' },
        ],
      },
      {
        id: 'Save the last binder',
        kind: 'interact',
        area: 'language',
        checkpoint: true,
        start: [
          { person: 'rescued', kind: 'wounded', at: 'language', hideAt: 'lab' },
          { signal: 'stacks/pinned' },
          { reward: 'heal', at: 'language' },
        ],
        finish: [{ person: 'rescued', mode: 'carry' }, { signal: 'stacks/under-arm' }],
      },
      {
        id: 'Take him across',
        kind: 'reach',
        area: 'screens',
        start: [
          { spawn: { unit: 'hookman', at: 'southStair', fixed: true } },
          { spawn: { unit: 'crossbowman', at: 'screens', fixed: true } },
          { signal: 'stacks/shutters' },
        ],
      },
      {
        id: 'Reach the treatment table',
        kind: 'reach',
        area: 'data',
        finish: [{ person: 'rescued', mode: 'hide' }, { reward: 'ammo', at: 'data' }, { signal: 'stacks/safe' }],
      },
      ...salvage,
      {
        id: 'Follow the scratching',
        kind: 'boss',
        checkpoint: true,
        update: listen,
        start: [lines.pen, monk('end'), monk('north'), { reward: 'heal', at: 'archive' }],
        phases: [
          { id: 'alkek/pen', finish: [{ signal: 'alkek/chair' }] },
          { id: 'alkek/chain', enter: [monk('east')] },
          {
            id: 'alkek/cough',
            enter: [{ spawn: { at: 'carrel', unit: 'boss', boss: 'archivist', pose: 'work', passive: true } }],
            blocked: [{ signal: 'alkek/cough' }],
          },
        ],
        triggers: [
          {
            noise: 30,
            actions: [
              { alert: true },
              { signal: 'alkek/bell' },
              { spawn: { unit: 'penitent', at: 'hinge', count: 2 } },
            ],
          },
          { phase: 'alkek/cough', actions: [lines.copy] },
        ],
        finish: [{ alert: false }, { signal: 'alkek/pen-drops' }],
      },
      { id: 'Turn the page', kind: 'interact', area: 'page', finish: [{ signal: 'alkek/roll-of-missing' }] },
    ] satisfies Objective[]
  ).map(watchExits),
} satisfies Mission;
