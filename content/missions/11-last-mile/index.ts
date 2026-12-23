import { host } from '../06-home-court/host.ts';
import type { Action, Mission, Objective, Spawn, Trigger } from '../../../src/sim/mission.ts';
import type { Campaign } from '../campaign.ts';
import { areas, start, west, spurs } from './places.ts';
import { convoy } from './convoy.ts';
import { lines } from './lines.ts';

type Place = keyof typeof areas;
const hunt = (at: Place, unit: Spawn['unit'], count = 1): Action => ({
  spawn: { at, unit, count, fixed: unit === 'falconer' },
});
const rider = (group: string): Action => {
  const [from, to] = spurs[group];
  return {
    spawn: {
      unit: 'cavalry',
      group,
      pose: 'guard',
      fixed: true,
      at: from,
      yaw: Math.atan2(from[0] - to[0], from[2] - to[2]),
    },
  };
};
const pass = (enter: Place, ...actions: Action[]): Trigger => ({ enter, actions });
const spare = (id: string, area: Place, next: string): Objective => ({
  id,
  kind: 'reach',
  area,
  next,
  // The next checkpoint accepts the salvaged load by any means. The
  // replacement starts back at the last stop, never on top of a moving car.
});

export function lastMile(state: Campaign = {}): Mission {
  const freed = state.freed ?? {};
  const downtown: Trigger[] = [
    pass('crest', { signal: 'car/mirror' }),
    pass('arena', hunt('ponies', 'cavalry', 3), hunt('east', 'falconer')),
    pass('river', hunt('east', 'dog', 3), hunt('theatre', 'spearman', 2)),
    pass('theatre', hunt('alleys', 'cavalry', 2)),
    pass('bridge', hunt('dogs', 'dog', 4), hunt('dogs', 'falconer')),
    pass('eastGate', hunt('escape', 'dog', 2)),
  ];
  const climb: Trigger[] = [
    pass('turnNorth', hunt('escape', 'cavalry', 3)),
    pass('uphill', { signal: 'car/radiator' }, hunt('avenue', 'falconer'), hunt('avenue', 'dog', 4)),
    pass('bendWest', hunt('hill', 'cavalry', 2)),
    pass('gate', hunt('last', 'spearman', 2), hunt('last', 'dog', 2)),
    pass('viaduct', hunt('switch', 'cavalry', 2), { signal: 'car/steam' }),
    pass('switch', hunt('rise', 'dog', 3), hunt('rise', 'falconer')),
    pass('rise', hunt('westFork', 'hookman'), { signal: 'hunt/ridge' }),
    pass('loop', { signal: 'loop/headlights' }),
  ];
  const drive = (id: string, area: Place, next: string, failTo: string, triggers: Trigger[]): Objective => ({
    id,
    kind: 'chase',
    vehicle: 'blue',
    area,
    next,
    failTo,
    triggers,
  });
  return {
    id: '11-last-mile',
    day: 10,
    contingent: 'orsola',
    start,
    yaw: west,
    areas,
    weapons: ['leverAction', 'pumpShotgun', 'knife'],
    setup: [
      { weather: 'clear', hour: 9.2 },
      rider('creekCut'),
      rider('ovensCut'),
      rider('overpassCut'),
      { setProp: 'free-reins', active: false },
      { setProp: 'latch', active: false },
      { vehicle: 'sedan', tag: 'blue', at: 'keys', yaw: west },
      { vehicle: 'pickup', tag: 'hill', at: 'hillCar', yaw: 2.4 },
      { vehicle: 'pickup', tag: 'tail', at: 'turnout', yaw: 2.32 },
      { vehicle: 'sedan', tag: 'river', at: 'spare', yaw: 2.9 },
      ...(freed.kitchen === false ? [] : [{ reward: 'heal', at: 'loading' } as const]),
      ...(freed.stadium === false ? [] : [{ reward: 'repair', at: 'workshop' } as const]),
      ...(freed.square === false ? [] : [{ reward: 'ammo', at: 'cooler' } as const]),
    ],
    props: [
      {
        id: 'latch',
        at: 'latch',
        via: 'use',
        radius: 2.5,
        actions: [{ signal: 'bus/heater-starts' }, { goto: 'complete' }],
      },
      {
        id: 'free-reins',
        at: 'loose',
        via: 'use',
        radius: 3.2,
        actions: [{ person: 'rider', mode: 'hide' }, { signal: 'orsola/paroled' }, { signal: 'horse/rises' }],
      },
      {
        id: 'shutters',
        at: 'lot',
        via: 'vehicle',
        radius: 18,
        actions: [{ signal: 'market/shutters-down' }, { blast: 'lane', radius: 4 }],
      },
    ],
    objectives: (
      [
        {
          id: 'Take the blue sedan',
          kind: 'script',
          area: 'keys',
          start: [lines.keys],
          update(c) {
            if (c.players.some((p) => p.vehicle !== null)) c.act({ goto: 'Drive to the kitchens' });
          },
        },
        drive('Drive to the kitchens', 'ovens', 'Load the fuel', 'Borrow the pickup', [
          pass('exit', hunt('bend', 'dog', 3)),
          pass('creek', hunt('pursuit', 'falconer')),
        ]),
        spare('Borrow the pickup', 'ovens', 'Load the fuel'),
        {
          id: 'Load the fuel',
          area: 'loading',
          kind: 'interact',
          start: [hunt('kennel', 'dog', 3), hunt('ditch', 'falconer'), { vehicle: 'suburban', at: 'ditch', yaw: 1.5 }],
          finish: [{ signal: 'car/jerrycans' }, { reward: 'repair', at: 'ovens' }],
        },
        {
          ...drive('Take Thorpe or Aquarena', 'fork', 'Choose a crossing', 'Carry fuel west', [
            pass('crossing', hunt('ramp', 'cavalry', 3)),
          ]),
          checkpoint: true,
        },
        spare('Carry fuel west', 'fork', 'Choose a crossing'),
        {
          id: 'Choose a crossing',
          kind: 'script',
          area: 'stands',
          start: [lines.fork, rider('stadiumCut'), rider('marketCut')],
          triggers: [
            pass('stands', { goto: 'Cross the high bridge' }),
            pass('turn', { goto: 'Cut through the market' }),
            pass('lot', { goto: 'Reach the Square' }),
            pass('deck', { goto: 'Reach the Square' }),
            pass('square', { goto: 'Pack the cold box' }),
          ],
        },
        {
          id: 'Cross the high bridge',
          area: 'deck',
          kind: 'reach',
          next: 'Reach the Square',
          start: [rider('stadiumReturn'), rider('riverCut'), hunt('crest', 'cavalry', 2), hunt('deck', 'falconer')],
          triggers: freed.stadium === false ? [] : [pass('workshop', lines.wrench)],
        },
        {
          id: 'Cut through the market',
          area: 'lot',
          kind: 'reach',
          start: [rider('marketReturn'), hunt('lane', 'dog', 5), hunt('forecourt', 'cavalry', 2)],
        },
        {
          ...drive('Reach the Square', 'square', 'Pack the cold box', 'Bring fuel downtown', downtown),
          checkpoint: true,
        },
        { ...spare('Bring fuel downtown', 'square', 'Pack the cold box'), triggers: downtown },
        {
          id: 'Pack the cold box',
          kind: 'interact',
          area: 'cooler',
          start: [
            { person: 'rider', kind: 'wounded', at: 'stirrup', hideAt: 'steps' },
            { vehicle: 'pickup', at: 'pawn', yaw: 1.68 },
            hunt('steps', 'dog', 3),
            hunt('escape', 'falconer'),
            { reward: 'heal', at: 'cooler' },
          ],
          finish: [{ signal: 'car/ice' }, { setProp: 'free-reins', active: true }, lines.reins],
        },
        {
          id: 'Get back behind wheels',
          kind: 'script',
          area: 'square',
          checkpoint: true,
          triggers: [pass('handoff', { goto: 'Open the trunk' })],
          update(c) {
            if (!c.players.some((p) => p.health && p.vehicle !== null)) return;
            if (!c.used('free-reins')) c.act(hunt('steps', 'cavalry', 3));
            c.act({ goto: 'Cross Hopkins under fire' });
          },
        },
        {
          id: 'Cross Hopkins under fire',
          kind: 'reach',
          area: 'bank',
          start: [
            lines.diverted,
            { signal: 'road/ambulance' },
            { vehicle: 'suburban', at: 'rescue', yaw: -1.4 },
            { spawn: { unit: 'trebuchet', at: 'engine', group: 'battery', pose: 'work' } },
          ],
          triggers: [
            pass('eastGate', { signal: 'road/ramp' }),
            pass('springboard', lines.jump),
            pass('ditchWest', hunt('bank', 'dog', 3)),
          ],
          finish: [{ signal: 'road/river-clear' }],
        },
        {
          id: 'Find the stalled ambulance',
          kind: 'reach',
          area: 'infirmary',
          triggers: [
            pass('austin', { signal: 'road/turn-north' }, hunt('stadiumRoad', 'cavalry', 3)),
            pass(
              'stadiumRoad',
              hunt('cortege', 'netter'),
              hunt('infirmary', 'falconer'),
              hunt('cortege', 'crossbowman', 2),
            ),
          ],
        },
        {
          id: 'Carry the stretcher',
          kind: 'interact',
          area: 'ambulance',
          checkpoint: true,
          start: [
            // The medic walks with the stretcher. A second carry action
            // here would intercept every attempt to open a car door.
            { person: 'medic', kind: 'neighbour', at: 'ambulance', hideAt: 'latch' },
            { reward: 'heal', at: 'ambulance' },
            { vehicle: 'pickup', at: 'cortege', yaw: 1.98 },
          ],
          finish: [{ signal: 'car/seat-out' }, { person: 'medic', mode: 'follow' }, lines.steam],
        },
        {
          id: 'Clamp the radiator hose',
          kind: 'interact',
          area: 'hose',
          update(c) {
            if (c.elapsed > 1 / 30) return;
            // Leave the clamp kit on the passenger side of the actual
            // delivery vehicle, including the spare if the sedan was lost.
            const [x, , z] = areas.ambulance.center;
            const car = host(c)
              .s.vehicles.filter((v) => v.health > 0)
              .sort(
                (a, b) =>
                  Math.hypot(a.position[0] - x, a.position[2] - z) - Math.hypot(b.position[0] - x, b.position[2] - z),
              )[0];
            if (car && Math.hypot(car.position[0] - x, car.position[2] - z) < 38) {
              const [u, y, w] = car.position;
              c.act({ reward: 'repair', at: [u + 1.52 * Math.cos(car.yaw), y, w - 1.52 * Math.sin(car.yaw)] });
            }
          },
          finish: [{ signal: 'car/wire' }, rider('southCut'), rider('ridgeCut'), rider('busCut')],
        },
        {
          ...drive('Run for the bus loop', 'handoff', 'Open the trunk', 'Carry the cold box', climb),
          finish: [{ signal: 'car/home' }],
        },
        { ...spare('Carry the cold box', 'handoff', 'Open the trunk'), triggers: climb },
        {
          id: 'Open the trunk',
          kind: 'interact',
          start: [lines.latch, { setProp: 'latch', active: true }],
        },
      ] satisfies Objective[]
    ).map(convoy),
  };
}
export default lastMile();
