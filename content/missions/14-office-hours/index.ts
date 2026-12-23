import type { Action, Mission, MissionContext, Objective, Spawn } from '../../../src/sim/mission.ts';
import type { Campaign, Captain } from '../campaign.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { ranks, watchExits } from './ranks.ts';
import { tow, flag } from './column.ts';
import { areas, batteries, start, siegeFiles, ladders, inTowPath, inProcession } from './places.ts';
import { lines } from './lines.ts';
import { shoot } from './siege.ts';

type Place = keyof typeof areas;
function line(unit: Spawn['unit'], at: Place, count: number, contingent: Captain): Action {
  return { spawn: { unit, at, count, contingent } };
}

export function officeHours(state: Campaign = {}): Mission {
  function company(house: Captain, boss: Spawn['boss'], at: Place, ...escort: Action[]): Action[] {
    if ((state.captains?.[house] ?? 'fighting') !== 'fighting') return [{ signal: 'empty/' + house }];
    return [{ spawn: { unit: 'boss', boss, at, group: 'captains', contingent: house } }, ...escort];
  }
  const response = {
    west: company(
      'orsola',
      'orsolaCaptain',
      'westEnd',
      line('cavalry', 'westEnd', 2, 'orsola'),
      line('falconer', 'westEnd', 1, 'orsola'),
    ),
    north: company(
      'guild',
      'guildCaptain',
      'north',
      line('sapper', 'northWall', 1, 'guild'),
      line('climber', 'north', 2, 'guild'),
    ),
    east: company(
      'redBoar',
      'boarCaptain',
      'eastEnd',
      line('pavise', 'eastEnd', 1, 'redBoar'),
      line('surgeon', 'eastEnd', 1, 'redBoar'),
    ),
  };
  function volley(c: MissionContext) {
    for (const b of batteries) shoot(c, b, response[b.name]);
    const left = batteries.filter((b) => since(c, 'open/' + b.name) < 0);
    if (!left.length) {
      // The last battery gives up its ammunition. If that engine was
      // wrecked, its crew took the box forward to lay the charge.
      const last = batteries.find((b) => since(c, 'open/' + b.name) === 0);
      if (last) c.act({ reward: 'ammo', at: since(c, 'powder/' + last.name) >= 0 ? last.wall : last.cast });
      c.act({ goto: 'Face the remaining captains' });
      return;
    }
    if (left.length === 2 && mark(c, 'first')) {
      c.act({ signal: 'quad/flags-turn' });
      c.act({ reward: 'heal', at: 'oaks' });
    }
    if (left.length === 1 && mark(c, 'last')) {
      c.act({ weather: 'clear', hour: 16.6 });
    }
    // Keep the objective on the nearest unbroken emplacement, including a
    // knocked-out one's powder charge. No fixed order, even with four users.
    const g = host(c),
      a = g.s.army;
    let d = Infinity;
    for (const b of left) {
      const i = a.group.subarray(0, a.view.count).indexOf(a.groups.indexOf(b.name));
      const pos = areas[i >= 0 && a.hp[i] && !(a.view.flags[i] & 16) ? b.cast : b.wall].center;
      for (const p of c.players) {
        const n = Math.hypot(p.position[0] - pos[0], p.position[2] - pos[2]);
        if (p.health && n < d && g.s.objective) {
          d = n;
          g.s.objective.target = pos;
        }
      }
    }
  }
  return {
    id: '14-office-hours',
    day: 14,
    contingent: 'household',
    start,
    yaw: -1.32,
    areas,
    ladders,
    weapons: ['battleRifle', 'poleaxe', 'revolver'],
    props: [
      { id: 'wheel/chain', at: 'letters', via: 'use', radius: 3.5, actions: [{ signal: 'quad/chain' }] },
      { id: 'sheet', at: 'westWall', via: 'use', repeat: true, actions: [] },
    ],
    setup: [
      { setProp: 'sheet', active: false },
      ...ranks(siegeFiles, 'reserve', 1710, (x, z) => inTowPath(x, z) || inProcession(x, z)),
      { spawn: { unit: 'siegeTower', at: 'north', pose: 'guard', group: 'enemyTower' } },
      { weather: 'overcast', hour: 15.7 },
      { reward: 'fiftyCal', at: 'dorm' },
      { reward: 'heal', at: 'kiosk' },
      { reward: 'ammo', at: 'court' },
    ],
    objectives: (
      [
        {
          id: 'Flank the siege line',
          kind: 'reach',
          area: 'kiosk',
          start: [line('pavise', 'trail', 2, 'redBoar'), line('hookman', 'screening', 1, 'redBoar')],
          triggers: [
            { enter: 'dorm', actions: [{ signal: 'mesquite/arcade' }, { goto: 'Approach through the dorms' }] },
          ],
          next: 'Bring the tower around',
        },
        {
          id: 'Approach through the dorms',
          kind: 'reach',
          area: 'letters',
          start: [line('looter', 'crossing', 2, 'redBoar'), { reward: 'heal', at: 'letters' }],
        },
        ...tow,
        {
          id: 'Take the low ground',
          kind: 'reach',
          area: 'oaks',
          checkpoint: true,
          start: [
            line('porter', 'cat', 1, 'guild'),
            line('netter', 'eastCast', 1, 'redBoar'),
            line('manAtArms', 'oaks', 3, 'pilgrims'),
            line('censer', 'westCast', 1, 'pilgrims'),
          ],
        },
        {
          id: 'Turn the trebuchets',
          kind: 'script',
          area: 'northCast',
          update: volley,
          start: [
            lines.line,
            ...batteries.map(({ name, cast }): Action => ({
              spawn: { unit: 'trebuchet', at: cast, group: name, passive: true, contingent: 'guild' },
            })),
          ],
          triggers: [
            { after: 33, actions: [line('looter', 'crossing', 2, 'redBoar')] },
            { after: 72, actions: [line('hookman', 'cat', 1, 'redBoar'), line('climber', 'kiosk', 2, 'guild')] },
          ],
        },
        {
          id: 'Face the remaining captains',
          kind: 'clear',
          group: 'captains',
          checkpoint: true,
          start: [
            { reward: 'heal', at: 'eastCast' },
            ...company(
              'pilgrims',
              'pilgrimCaptain',
              'upper',
              line('priest', 'eastEnd', 1, 'pilgrims'),
              line('penitent', 'eastEnd', 2, 'pilgrims'),
            ),
          ],
          triggers: [
            { after: 24, actions: [lines.captain, { goto: 'Lower their colours' }] },
            { enter: 'upper', actions: [{ goto: 'Lower their colours' }] },
          ],
          next: 'Collect the white sheet',
        },
        {
          id: 'Lower their colours',
          checkpoint: true,
          kind: 'interact',
          area: 'upper',
          triggers: [{ cleared: 'captains', actions: [{ goto: 'Collect the white sheet' }] }],
          finish: [{ signal: 'captains/stand-down' }, { group: 'captains', pose: 'guard' }, { alert: false }],
        },
        ...flag,
        {
          id: 'Walk up the Quad',
          kind: 'reach',
          area: 'porch',
          start: [{ weather: 'clear', hour: 17 }, { signal: 'quad/four-empty-poles' }],
        },
      ] satisfies Objective[]
    ).map(watchExits),
  };
}
export default officeHours();
