import { watchExits } from '../14-office-hours/ranks.ts';
import type { Action, Mission, Objective, Spawn, Trigger } from '../../../src/sim/mission.ts';
import { areas, busYaw, start } from './places.ts';
import { approach, shepherd, routes } from './evacuation.ts';
import { lines } from './lines.ts';

type Place = keyof typeof areas;
const send = (unit: Spawn['unit'], at: Place, count = 1, group?: string): Action => ({
  spawn: { unit, at, count, group, fixed: unit === 'sapper' || unit === 'hookman' },
});
const at = (after: number, ...actions: Action[]): Trigger => ({ after, actions });
// The passengers keep moving if the party ranges ahead. Catch them at the
// next shelter to release the next stretch. A head start buys time to flank.
function crossing(id: string, area: Place, seconds: number, triggers: Trigger[], signal: string): Objective {
  const path = routes[area]!;
  const passenger = area === 'link' ? 'first-row' : area === 'ramp' ? 'ballroom-row' : 'garage-row';
  return {
    id,
    area,
    kind: 'script',
    start: [{ signal: 'queue/' + signal }],
    triggers,
    seconds,
    next: nextStop[area]!,
    // Only the final wait at a shelter can be shortened. Each intermediate
    // corner and every scheduled attack still has to play.
    readyEarly: { area: path.at(-1), after: seconds - 9, when: (c) => c.counters['queue/' + area] === path.length - 1 },
    finish: [{ person: passenger, mode: 'hide' }, { signal: 'queue/past-' + path.at(-1) }, { signal: 'queue/knock' }],
    update(c) {
      shepherd(c, area, seconds, nextStop[area]!);
    },
  };
}
const nextStop: Partial<Record<Place, string>> = {
  link: 'Release the ballroom doors',
  ramp: 'Stop the sappers',
  terrace: 'Find the missing student',
};
const departure: Trigger[] = [
  { enter: 'bend', actions: [{ signal: 'bus/wipers' }, send('netter', 'service')] },
  { enter: 'west', actions: [send('manAtArms', 'flank', 4), send('hookman', 'flank')] },
  { enter: 'junction', actions: [{ signal: 'bus/seats-fold' }] },
];
export default {
  id: '13-bus-loop',
  day: 12,
  contingent: 'guild',
  start,
  yaw: 0.74,
  areas,
  weapons: ['battleRifle', 'doubleBarrel', 'knife'],
  setup: [
    { weather: 'storm', hour: 15.3 },
    { vehicle: 'bus', at: 'doors', yaw: busYaw, tag: 'coach' },
    { person: 'porter-chair', kind: 'wounded', at: 'bowl', hideAt: 'doors' },
    { person: 'first-row', kind: 'student', at: 'desk', hideAt: 'doors' },
    { person: 'ballroom-row', kind: 'student', at: 'ballroom', hideAt: 'doors' },
    { person: 'garage-row', kind: 'student', at: 'switchback', hideAt: 'doors' },
    { reward: 'heal', at: 'desk' },
    { reward: 'grenadeLauncher', at: 'high' },
    { setProp: 'sprinkler', active: false },
    { setProp: 'wheel-stop', active: false },
  ],
  props: [
    {
      id: 'short-ramp',
      via: 'use',
      at: 'bowl',
      radius: 2.45,
      actions: [{ person: 'porter-chair', mode: 'carry' }, { signal: 'queue/side-ramp' }],
    },
    { id: 'sprinkler', via: 'use', at: 'pit', radius: 4, actions: [{ signal: 'garage/fuses-soaked' }] },
    {
      id: 'wheel-stop',
      via: 'shot',
      at: 'brakePin',
      radius: 1.3,
      actions: [{ blast: 'towerStop', radius: 5 }, { signal: 'garage/axle' }],
    },
  ],
  objectives: (
    [
      {
        id: 'Open a way upstairs',
        kind: 'interact',
        area: 'desk',
        start: [lines.split, send('climber', 'gallery', 2), send('looter', 'market')],
        update(c) {
          if (c.players.some((p) => p.carrying === 'porter-chair')) c.act({ goto: 'Bring chairs up the ramp' });
        },
        triggers: [{ used: 'short-ramp', actions: [{ goto: 'Bring chairs up the ramp' }] }],
        next: 'Cover the main stair',
      },
      {
        id: 'Bring chairs up the ramp',
        kind: 'reach',
        area: 'awning',
        start: [send('hookman', 'dock'), send('climber', 'gallery', 2)],
        finish: [
          { person: 'porter-chair', mode: 'hide' },
          { person: 'first-row', mode: 'hide' },
          { signal: 'queue/chairs-board' },
        ],
        next: 'Release the ballroom doors',
      },
      crossing(
        'Cover the main stair',
        'link',
        53,
        [
          at(6, send('porter', 'market'), send('looter', 'market')),
          at(28, send('climber', 'office', 2), send('hookman', 'gallery')),
        ],
        'main-stair',
      ),
      {
        id: 'Release the ballroom doors',
        kind: 'interact',
        area: 'ballroom',
        checkpoint: true,
        start: [
          { person: 'porter-chair', mode: 'hide' },
          { signal: 'ballroom/chairs-fold' },
          { reward: 'heal', at: 'ballroom' },
          { reward: 'ammo', at: 'ballroom' },
        ],
      },
      crossing(
        'Shepherd them past the bays',
        'ramp',
        68,
        [
          at(7, send('crossbowman', 'dock'), send('climber', 'stop', 1)),
          at(25, { signal: 'garage/creak' }, send('siegeTower', 'wheels', 1, 'tower')),
          // Follow the tower around the north end, clear of the retaining wall.
          at(39, send('hookman', 'bend'), send('manAtArms', 'dock', 2)),
          at(58, lines.below, { signal: 'garage/picks' }),
        ],
        'bays',
      ),
      {
        id: 'Stop the sappers',
        kind: 'script',
        area: 'pit',
        checkpoint: true,
        start: [
          send('sapper', 'feet', 2, 'miners'),
          send('sapper', 'jack', 1, 'miners'),
          send('engineer', 'switchback', 2),
          { setProp: 'sprinkler', active: true },
        ],
        triggers: [at(16, { signal: 'garage/fuse' }), at(29, send('climber', 'ramp', 2))],
        update(c) {
          if (c.used('sprinkler') || (c.inside('pit') && !c.remaining('miners'))) {
            c.act({ signal: 'garage/clear' });
            c.act({ goto: 'Climb above the tower' });
          } else if (c.elapsed >= 45) c.act({ goto: 'Divert the boarding line' });
        },
      },
      {
        id: 'Divert the boarding line',
        kind: 'interact',
        area: 'stop',
        start: [
          { signal: 'garage/ramp-lost' },
          { blast: 'jack', radius: 5 },
          send('siphoneer', 'cone'),
          { reward: 'heal', at: 'awning' },
        ],
        finish: [{ signal: 'queue/walk-around' }],
      },
      {
        id: 'Climb above the tower',
        kind: 'reach',
        area: 'high',
        start: [{ setProp: 'sprinkler', active: false }, send('climber', 'top', 3), { signal: 'garage/ladders' }],
      },
      {
        id: 'Break the siege tower',
        kind: 'clear',
        group: 'tower',
        timeout: 61,
        failTo: 'Drop the fire shutter',
        next: 'Release the counterweight',
        triggers: [
          { used: 'wheel-stop', actions: [{ goto: 'Release the counterweight' }] },
          at(12, send('climber', 'switchback', 2)),
          at(40, send('hookman', 'top')),
        ],
        finish: [{ signal: 'tower/falls' }],
      },
      {
        id: 'Drop the fire shutter',
        kind: 'interact',
        area: 'switchback',
        start: [{ signal: 'tower/bridge-down' }, send('knight', 'high'), send('climber', 'top', 2)],
      },
      {
        id: 'Release the counterweight',
        kind: 'interact',
        area: 'cable',
        checkpoint: true,
        start: [{ signal: 'garage/flood-line' }, { reward: 'heal', at: 'high' }, lines.water],
        finish: [{ signal: 'garage/cable' }],
      },
      {
        id: 'Get below the water',
        kind: 'reach',
        area: 'drain',
        start: [{ signal: 'garage/trickle' }, send('engineer', 'drain', 2)],
        triggers: [{ enter: 'counterweight', actions: [{ goto: 'Wind it backwards' }] }],
      },
      {
        id: 'Unstick the drain',
        kind: 'interact',
        area: 'pit',
        start: [{ signal: 'garage/grille' }, send('netter', 'feet')],
        update(c){if(c.inside('pit'))c.counters['pit/empty']=1;},
        finish: [{ signal: 'garage/surge' }],
        next: 'Bring up the wheelchair',
      },
      {
        id: 'Wind it backwards',
        kind: 'interact',
        area: 'winch',
        start: [{ signal: 'garage/winch' }, send('hookman', 'cable')],
        finish: [{ signal: 'garage/roll-back' }],
      },
      {
        id: 'Bring up the wheelchair',
        kind: 'script',
        area: 'winch',
        start: [{ signal: 'garage/stranded' }, { reward: 'ammo', at: 'counterweight' }],
        triggers:[at(12,send('crossbowman','upperRamp')),at(34,send('hookman','top'))],
        update(c) {
          // Pulling the grille at the bottom restores the lift. Bypassing
          // it leaves the rescuers winding by hand on the upper deck.
          const drained=c.counters['pit/empty']===1;
          shepherd(c,'winch',drained?56:82,'Cover the last crossing');
        },
      },
      {
        ...crossing(
          'Cover the last crossing',
          'terrace',
          76,
          [
            at(10, send('sapper', 'service'), send('crossbowman', 'ramp')),
            at(28, send('climber', 'cone', 2), send('hookman', 'office')),
            at(53, send('porter', 'stop'), send('looter', 'stop', 1)),
          ],
          'jackson',
        ),
        checkpoint: true,
        start: [
          { signal: 'queue/jackson' },
          { reward: 'heal', at: 'ramp' },
          { reward: 'ammo', at: 'terrace' },
        ],
      },
      {
        id: 'Find the missing student',
        kind: 'reach',
        area: 'bowl',
        start: [
          lines.count,
          { person: 'late', kind: 'student', at: 'bowl', hideAt: 'doors' },
          { signal: 'queue/empty-chair' },
        ],
        finish: [lines.last, { person: 'late', mode: 'follow' }],
      },
      {
        id: 'Bring her to the bus',
        kind: 'reach',
        area: 'box',
        start: [send('netter', 'market'), send('manAtArms', 'link', 3)],
        finish: [{ person: 'late', mode: 'hide' }, { signal: 'queue/ramp-folds' }, { reward: 'repair', at: 'doors' }],
      },
      {
        id: 'Drive out of the loop',
        kind: 'chase',
        area: 'safe',
        checkpoint: true,
        vehicle: 'coach',
        failTo: 'Transfer at the bend',
        next: 'complete',
        triggers: departure,
        finish: [{ signal: 'bus/loop' }],
      },
      {
        id: 'Transfer at the bend',
        kind: 'reach',
        area: 'relief',
        start: [
          lines.spare,
          { vehicle: 'bus', at: 'relief', yaw: 1.98, tag: 'second' },
          { signal: 'queue/transfer' },
          { reward: 'heal', at: 'bend' },
        ],
      },
      {
        id: 'Take the relief bus',
        kind: 'chase',
        area: 'safe',
        vehicle: 'second',
        checkpoint: true,
        triggers: departure,
        finish: [{ signal: 'bus/relief' }],
      },
    ] satisfies Objective[]
  )
    .map(approach)
    .map(watchExits),
} satisfies Mission;
