import type { Mission, Action, Trigger, MissionContext } from '../../../src/sim/mission.ts';
import { areas, ladders, look, start } from './places.ts';
import { lines } from './lines.ts';

function rush(after: number, at: keyof typeof areas, count: number, extra: Action[] = []): Trigger {
  return { after, actions: [{ spawn: { unit: 'levy', at, count } }, ...extra] };
}

// Helping next door gives the evacuation a second pair of hands. The
// shortcut only takes effect in the courtyard, never from a safe balcony.
function evacuation(ctx: MissionContext) {
  if (ctx.used('door') && ctx.elapsed >= 118 && ctx.inside('court')) ctx.act({ goto: 'Get everyone inside' });
}

export default {
  id: '01-quiet-hours', day: 0, contingent: 'pilgrims', start, yaw: look, areas, ladders,
  weapons: ['pistol', 'pumpShotgun', 'huntingRifle', 'knife'],
  setup: [{ weather: 'clear', hour: 6.48 }, { setProp: 'unhook', active: false }],
  props: [
    { id: 'door', at: 'neighbour', via: 'use', radius: 2.5, actions: [
      lines.safe, { reward: 'heal', at: 'neighbour' }, { signal: 'neighbours/stairs' },
    ] },
    { id: 'unhook', at: 'rail', via: 'use', radius: 2.5, actions: [{ signal: 'ladder/fall' }] },
  ],
  objectives: [
    { id: 'Get out', kind: 'script', area: 'hall', triggers: [
      { after: 1.2, actions: [{ signal: 'stone/window' }, { blast: 'wall', radius: 3.7 }] },
      { after: 4, actions: [lines.wake] },
      { after: 6, enter: 'hall', actions: [{ goto: 'Help next door' }] },
      { after: 9, actions: [{ goto: 'Help next door' }] },
      { after: 8, enter: 'neighbour', actions: [{ goto: 'Help next door' }] },
      { after: 8, enter: 'stair', actions: [{ goto: 'Take the stairs' }] },
    ] },
    { id: 'Help next door', kind: 'script', area: 'neighbour',
      start: [lines.knock, { spawn: { unit: 'levy', at: 'stair', fixed: true } }],
      triggers: [
        { used: 'door', actions: [{ goto: 'Take the stairs' }] },
        { enter: 'stair', actions: [{ goto: 'Take the stairs' }] },
        { enter: 'out', actions: [{ goto: 'Reach the courtyard' }] },
        { after: 45, actions: [{ signal: 'neighbours/window' }, { goto: 'Take the stairs' }] },
      ] },
    { id: 'Take the stairs', kind: 'reach', area: 'stair',
      start: [{ spawn: { unit: 'climber', contingent: 'guild', at: 'farLadder', fixed: true } },
        { setProp: 'unhook', active: true }],
      triggers: [{ enter: 'out', actions: [{ goto: 'Reach the courtyard' }] }] },
    { id: 'Get downstairs', kind: 'reach', area: 'out', checkpoint: true,
      start: [lines.stairs, { blast: 'impact', radius: 2.2 },
        { signal: 'ladder/rail' }],
      triggers: [{ after: 8, actions: [{ goto: 'Watch the balconies' }] }],
      next: 'Reach the courtyard' },
    { id: 'Watch the balconies', kind: 'reach', area: 'out',
      update(ctx) {
        if (ctx.elapsed <= 1 / 30 && !ctx.used('unhook'))
          ctx.act({ spawn: { unit: 'climber', contingent: 'guild', at: 'ladder', fixed: true } });
      } },
    { id: 'Reach the courtyard', kind: 'reach', area: 'grill',
      start: [{ setProp: 'door', active: false }, { setProp: 'unhook', active: false },
        { weather: 'clear', hour: 6.98 }, { reward: 'ammo', at: 'breezeway' }],
      triggers: [{ enter: 'breezeway', actions: [{ signal: 'shutters/open' }] }] },
    { id: 'Hold the courtyard', kind: 'defend', area: 'court', seconds: 148, checkpoint: true,
      start: [lines.door, { signal: 'evacuation/start' }, { spawn: { at: 'road', count: 13, unit: 'levy' } },
        { spawn: { at: 'road', unit: 'bearer', fixed: true } }, { reward: 'heal', at: 'clinic' }],
      triggers: [
        rush(21, 'east', 6), rush(38, 'west', 4, [{ spawn: { unit: 'climber', at: 'breezeway', contingent: 'guild' } }]),
        { after: 56, actions: [{ weather: 'clear', hour: 7.24 }, { reward: 'ammo', at: 'court' }, { signal: 'evacuation/carry' }] },
        rush(76, 'east', 7, [{ spawn: { at: 'east', unit: 'bearer', fixed: true } }]),
        rush(95, 'carport', 9, [{ spawn: { at: 'west', unit: 'climber', count: 2, contingent: 'guild' } }]),
        rush(124, 'west', 6),
      ], update: evacuation },
    { id: 'Get everyone inside', kind: 'interact', area: 'clinic',
      start: [lines.last, { weather: 'clear', hour: 7.56 }], finish: [{ signal: 'clubhouse/latched' }] },
  ],
} satisfies Mission;
