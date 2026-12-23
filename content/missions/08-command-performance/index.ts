import type { Action, Mission } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, bars, building, seats, start, traps } from './places.ts';
import { lines } from './lines.ts';
import { act, perform } from './staging.ts';

const drop = (n: number): Action[] => [{ collapse: building, panels: [bars[n]] }, cue('fly/fall' + n)];
const herald = (at: string): Action => ({ boss: 'herald', role: 'foot', at });

export default {
  id: '08-command-performance', day: 6, contingent: 'household', start, yaw: -1.42, areas,
  setup: [
    { weather: 'clear', hour: 17.6 },
    ...seats.map((at): Action => ({ spawn: { at, unit: 'levy', pose: 'spectate', group: 'audience', yaw: 0.145, fixed: true } })),
    { spawn: { at: 'lectern', unit: 'boss', boss: 'herald', pose: 'talk', group: 'herald' } },
    { spawn: { at: 'westDoor', unit: 'manAtArms', count: 2, pose: 'guard', group: 'ushers', fixed: true } },
    { spawn: { at: 'shop', unit: 'engineer', count: 3, pose: 'work', group: 'carpenters', fixed: true } },
    { spawn: { at: 'dressingA', unit: 'levy', count: 3, pose: 'work', group: 'players', fixed: true } },
    ...['fly/0', 'fly/1', 'fly/2', 'lever', 'weight'].map((id) => enable(id, false)),
  ],
  props: [
    { id: 'fly/2', at: 'bar2', via: 'shot', radius: 1.2, actions: drop(2) },
    { id: 'fly/0', at: 'bar0', via: 'shot', radius: 1.2, phase: 'act/one', bossIn: 'under0', actions: [...drop(0), { advanceBoss: true }] },
    // Not targets. They carry the light and the falling weight to the client.
    { id: 'spot', at: 'lectern', via: 'shot', radius: 0.001, phase: 'act/two', repeat: true, actions: [] },
    { id: 'weight', at: 'lectern', via: 'shot', radius: 0.001, repeat: true, actions: [] },
    { id: 'lever', at: 'lever', via: 'use', radius: 2.6, phase: 'act/three', bossIn: 'overTrap', actions: [{ collapse: building, panels: [traps[1]] }, cue('trap/open'), { advanceBoss: true }] },
    { id: 'fly/1', at: 'bar1', via: 'shot', radius: 1.2, phase: 'act/three', bossIn: 'under1', actions: [...drop(1), { advanceBoss: true }] },
  ],
  objectives: [
    {
      id: 'Find a way in', kind: 'script', area: 'westDoor', start: [cue('bridge/torches')],
      triggers: [
        { enter: 'westDoor', actions: [{ goto: 'Get past the ushers' }] },
        { enter: 'northDoor', actions: [{ goto: 'Go through the workshop' }] },
        { enter: 'southDoor', actions: [{ goto: 'Go through the dressing rooms' }] },
      ],
    },
    passage('Get past the ushers', 'gantryWest', 22, 'Climb above the stage', [{ group: 'ushers', pose: 'join' }, men('boxOffice', 'crossbowman')], [after(10, men('lobby', 'levy', 4, false))]),
    passage('Go through the workshop', 'dockWest', 22, 'Climb above the stage', [{ group: 'carpenters', pose: 'join' }, cue('shop/saw')], [after(10, men('northDoor', 'levy', 4, false))]),
    passage('Go through the dressing rooms', 'dressingA', 22, 'Climb above the stage', [{ group: 'players', pose: 'join' }, cue('dressing/costumes')], [after(10, men('studio', 'penitent', 2, false))]),
    { id: 'Climb above the stage', kind: 'reach', area: 'balcony', start: [cue('play/drum'), { reward: 'heal', at: 'gantryWest' }] },
    // No marker and nothing to do but watch. A shot starts the second half early.
    {
      id: 'Watch the play', kind: 'script', checkpoint: true, phases: [{ id: 'play' }], start: [cue('house/hush')],
      triggers: [
        after(4, lines.one), after(12, cue('play/truck')), after(18, lines.two), after(24, lines.us), after(30, cue('play/deaths'), lines.three), after(37, cue('house/laugh')),
        after(46, { goto: 'Survive the first act' }), { noise: 30, actions: [{ goto: 'Survive the first act' }] },
      ],
    },
    passage('Survive the first act', 'lectern', 70, 'Search under the stage', [
      lines.begin, cue('lamps/find'), herald('booth'), { group: 'herald', pose: 'guard' }, men('wingL', 'manAtArms', 2, false), men('wingR', 'sergeant'),
      // Whoever was working by the doors the party did not use comes running now.
      ...['ushers', 'carpenters', 'players'].map((group): Action => ({ group, pose: 'join' })), { reward: 'ammo', at: 'wingL' }, enable('fly/2'),
    ], [
      after(12, men('dockWest', 'levy', 4, false), men('dockEast', 'drummer')), after(18, lines.bars), after(28, men('catwalkEast', 'crossbowman', 1, false)), after(42, men('dockEast', 'spearman', 3, false)), after(58, men('wingR', 'levy', 3, false)),
    ], { checkpoint: true }),
    passage('Search under the stage', 'pit', 54, 'Clear the scene dock', [cue('pit/footsteps'), { reward: 'heal', at: 'pit' }], [after(12, cue('pit/dust')), after(20, men('dockWest', 'hookman', 1, false), men('dockEast', 'levy', 3, false))]),
    passage('Clear the scene dock', 'shop', 52, 'Sit out the interval', [cue('dock/doors'), { reward: 'heal', at: 'shop' }, men('shop', 'hornblower'), men('northDoor', 'manAtArms', 2, false)], [
      after(18, men('dockWest', 'penitent', 3, false)), after(36, men('northDoor', 'crossbowman', 1, false)),
    ]),
    passage('Sit out the interval', 'dressingA', 38, 'Cut the actors loose', [cue('interval/bell'), { reward: 'heal', at: 'dressingA' }, { reward: 'ammo', at: 'dressingB' }, { reward: 'poleaxe', at: 'dressingB' }], [
      after(12, cue('interval/masks')), after(24, cue('house/restless')), after(33, lines.scene),
    ], { checkpoint: true }),
    // The four on stage were never soldiers. Neighbours were given our coats and told to lose.
    { id: 'Cut the actors loose', kind: 'interact', area: 'dressingB', start: [{ person: 'actor', kind: 'neighbour', at: 'dressingB', hideAt: 'dressingA' }, cue('actors/coats')], finish: [lines.actors, cue('actors/rope'), { person: 'actor', mode: 'hide' }] },
    // The house is waiting for its second half. Go on in the actors' place and play the marks from the first one.
    { id: 'Go on for them', kind: 'reach', area: 'wingR', checkpoint: true, start: [lines.coats, { weaponsLowered: true }, cue('part/coats'), { reward: 'ammo', at: 'wingR' }, { spawn: { at: 'dockWest', unit: 'manAtArms', pose: 'guard', group: 'stagehands', fixed: true } }] },
    { id: 'Play the part', kind: 'script', area: 'wingL', update: act, start: [cue('part/lights'), { target: null }, herald('lectern'), { group: 'herald', pose: 'talk' }] },
    {
      id: 'Bring him under the scenery', kind: 'boss', area: 'lectern', checkpoint: true,
      start: [{ weaponsLowered: false }, { group: 'stagehands', pose: 'join' }, herald('lectern'), { group: 'herald', pose: 'talk' }, { reward: 'heal', at: 'dockWest' }],
      update: perform,
      phases: [
        { id: 'act/one', enter: [men('dockEast', 'manAtArms', 2, false)], blocked: [cue('herald/parry')], finish: [cue('trap/exit')] },
        { id: 'act/two', enter: [cue('deck/turn'), lines.weights, men('dockWest', 'manAtArms', 1, false), men('dockEast', 'levy', 2, false), { reward: 'heal', at: 'wingR' }, { reward: 'ammo', at: 'wingL' }], blocked: [cue('herald/parry')], finish: [cue('deck/throw'), { setProp: 'weight', active: false }] },
        { id: 'act/three', enter: [cue('house/stand'), men('dockWest', 'knight'), { reward: 'heal', at: 'wingL' }], blocked: [cue('herald/parry')], finish: [cue('curtain/fall'), { group: 'audience', pose: 'flee' }] },
      ],
    },
    { id: 'Read the last page', kind: 'interact', area: 'lectern', start: [cue('house/empty'), { alert: false }], finish: [lines.last, cue('script/page')] },
    // They come for the four witnesses last.
    passage('Hold the dressing rooms', 'dressingB', 62, 'See the actors out', [{ person: 'actor', mode: 'hide' }, { reward: 'heal', at: 'dressingB' }, men('studio', 'manAtArms', 2, false), { reward: 'ammo', at: 'dressingB' }], [
      after(16, men('studio', 'netter'), men('southDoor', 'levy', 4, false)), after(36, men('dressingA', 'penitent', 2, false)),
    ], { checkpoint: true }),
    passage('See the actors out', 'westDoor', 30, 'complete', [cue('bridge/capes'), { person: 'actor', mode: 'follow' }], [after(18, cue('bridge/coats'))]),
  ],
} satisfies Mission;
