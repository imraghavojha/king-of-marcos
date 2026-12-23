import { Button } from '../../../src/shared/types.ts';
import type { Action, Mission, Objective, Spawn } from '../../../src/sim/mission.ts';
import type { Campaign } from '../campaign.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { ranks, watchExits } from '../16-quad/ranks.ts';
import { hill } from './procession.ts';
import { reversal, attic, towers, morning } from './chapters.ts';
import { areas, start, ladders, rooms, hostFiles, inAisle, ridgeBoards } from './places.ts';
import { king, truce, hatch, reef } from './roof.ts';
import { lines } from './lines.ts';

const guard = (unit: Spawn['unit'], at: keyof typeof areas, count = 1): Action => ({
  spawn: { unit, at, count, fixed: unit === 'siphoneer' || unit === 'surgeon' },
});
export type FirstDay = Mission & { homecoming: Campaign };
export function firstDay(state: Campaign = {}): FirstDay {
  return {
    id: '16-first-day',
    // Stage the same saved decisions on entry and on a checkpoint restore.
    // A replay makes its own decision at the seam.
    homecoming: { freed: { ...state.freed }, captains: { ...state.captains }, bus: state.bus, car: state.car },
    day: 15,
    structures: [ridgeBoards],
    start,
    yaw: 0.37,
    areas: { ...areas, ...rooms, seat: rooms.seat201 },
    ladders: [...ladders, { foot: rooms.walk.center, height: 6.7 }],
    contingent: 'household',
    weapons: ['battleRifle', 'pumpShotgun', 'poleaxe'],
    setup: [
      { setProp: 'sail', active: false },
      { setProp: 'roof/return-cord', active: false },
      { setProp: 'roof/anchor', active: false },
      ...ranks(hostFiles, 'hill', 2050, inAisle),
      // These men are visible throughout the approach. Break ranks at
      // the arrow, even if someone surges ahead of the white cloth.
      ...(['leftPost', 'topPost', 'rightPost'] as const).map(
        (at) =>
          ({
            spawn: { unit: 'manAtArms', at, group: 'landing', pose: 'guard', fixed: true, yaw: Math.PI },
          }) as const,
      ),
      { spawn: { unit: 'censer', at: 'incense', group: 'landing', pose: 'guard', fixed: true } },
      { spawn: { unit: 'hookman', at: 'oak', group: 'landing', pose: 'guard', fixed: true } },
      { spawn: { unit: 'firePot', at: 'southDoors', group: 'doorway', pose: 'guard', fixed: true } },
      { ladder: 1, state: 'disable' },
      { ladder: 0, state: 'disable' },
      { weather: 'clear', hour: 8.05 },
      { vehicle: 'bus', at: 'busBay', yaw: 0.14 },
      { reward: 'heal', at: 'booth' },
      { reward: 'ammo', at: 'foyer' },
      ...(state.bus === 'relief' ? [] : [{ reward: 'fiftyCal', at: 'booth' } as const]),
      ...(state.car === 'home' ? [{ vehicle: 'sedan', at: 'fork' } as const] : []),
    ],
    props: [
      {
        id: 'roof/anchor',
        at: 'guyFoot',
        via: 'shot',
        radius: 0.86,
        actions: [{ signal: 'roof/hatch' }, { goto: 'Return to the catwalk' }],
      },
      { id: 'roof/return-cord', at: 'returnCord', via: 'use', radius: 1.5, actions: [{ goto: 'Cross the catwalk' }] },
      { id: 'sail', at: 'westRail', via: 'use', repeat: true, actions: [] },
      { id: 'rope/handhold', at: 'westRail', phase: 'king/passage', via: 'use', repeat: true, actions: [] },
    ],
    objectives: (
      [
        ...hill,
        {
          id: 'Take the east stair',
          kind: 'reach',
          area: 'service',
          start: [
            { weaponsLowered: false },
            guard('pavise', 'service', 2),
            guard('climber', 'canopy', 2),
            guard('netter', 'bend'),
          ],
          next: 'Enter under the canopy',
        },
        {
          id: 'Enter under the canopy',
          kind: 'reach',
          area: 'canopy',
          start: [guard('knight', 'eastStair')],
          next: 'Cross the display hall',
        },
        {
          id: 'Break the stair guard',
          kind: 'reach',
          area: 'wall',
          start: [
            { weaponsLowered: false },
            guard('falconer', 'fork'),
            guard('longbowman', 'west'),
            { group: 'landing', pose: 'join' },
          ],
          triggers: [{ enter: 'cheek', actions: [{ group: 'doorway', pose: 'join' }] }],
        },
        {
          id: 'Enter the three arches',
          kind: 'reach',
          area: 'southDoors',
          start: [{ reward: 'heal', at: 'oak' }, guard('siphoneer', 'arch')],
          triggers: [{ enter: 'west', actions: [{ goto: 'Cross the display hall' }] }],
        },
        {
          id: 'Cross the display hall',
          kind: 'reach',
          area: 'foyer',
          checkpoint: true,
          start: [guard('porter', 'arch'), guard('surgeon', 'eastStair'), guard('looter', 'hall', 2)],
          finish: [{ signal: 'paper/rack-falls' }],
        },
        ...reversal.map((o) =>
          o.id === 'Take him down alive' && state.freed?.court
            ? {
                ...o,
                // A freed Strahan crew meets the litter halfway down the hill.
                // Leave the main approach together instead of running the same
                // whole stretch down and up again.
                area: 'south',
                finish: [
                  { person: 'boy', mode: 'hide' },
                  { signal: 'bus/blanket' },
                  { signal: 'hill/relief' },
                  { reward: 'heal', at: 'south' },
                ] as Action[],
              }
            : o,
        ),
        {
          id: 'Find the split stair',
          kind: 'reach',
          area: 'eastStair',
          start: [{ signal: 'sky/glass' }],
          triggers: [{ enter: 'upper', actions: [{ goto: 'Follow the white ribs' }] }],
          update(c) {
            const w = host(c).world,
              [x, y, z] = areas.upper.center;
            if (c.inside('eastStair') && w.boxes.length && w.groundHeight(x, z, y + 0.5) < y - 2)
              c.act({ goto: 'Scale the household ladder' });
          },
        },
        {
          id: 'Cross the upper hall',
          kind: 'reach',
          area: 'upper',
          // A marker on the other end of the floor looks like an order
          // to run back through the lower corridor. Lead around the turn.
          update(c) {
            const leg = c.counters.upperTurn ?? 0;
            const way = ['eastStair', 'eastLanding', 'eastTurn', 'eastHead'] as const;
            if (leg >= way.length || c.players.some((p) => p.health && p.position[1] > 4.5)) {
              c.act({ target: 'upper' });
              return;
            }
            const pt = way[leg];
            const [x, y, z] = host(c).point(pt);
            if (
              c.players.some(
                (p) =>
                  p.health &&
                  Math.hypot(p.position[0] - x, p.position[2] - z) < 1.04 &&
                  Math.abs(p.position[1] - y) < 0.77,
              )
            )
              c.counters.upperTurn = leg + 1;
            c.act({ target: way[c.counters.upperTurn ?? 0] ?? 'upper' });
          },
          start: [guard('pavise', 'upper'), guard('hookman', 'classroom'), guard('knight', 'eastRoom')],
        },
        ...attic,
        {
          id: 'Follow the white ribs',
          kind: 'reach',
          area: 'ribs',
          start: [
            { signal: 'sky/chapel-light' },
            { reward: 'ammo', at: 'ribs' },
            { spawn: { unit: 'lantern', at: 'dormerEast', fixed: true } },
            // The knights wait on the far side of the dormer before
            // the player arrives at the checkpoint below the ribs.
            { spawn: { unit: 'knight', at: 'dormer', group: 'eastWatch', pose: 'guard', count: 2, fixed: true } },
            guard('penitent', 'loft', 2),
          ],
        },
        {
          id: 'Get through the dormer',
          kind: 'reach',
          area: 'dormer',
          checkpoint: true,
          start: [guard('bearer', 'loft'), { group: 'eastWatch', pose: 'join' }, guard('netter', 'loft')],
        },
        ...towers,
        {
          id: 'Climb to the ridge',
          kind: 'reach',
          area: 'tile',
          start: [{ signal: 'sky/updraft' }, { reward: 'heal', at: 'dormer' }],
          finish: [{ alert: false }, { signal: 'sky/wind-stops' }],
          next: 'Catch the west line',
        },
        {
          id: 'Scale the household ladder',
          kind: 'reach',
          area: 'tile',
          start: [
            { ladder: 0, state: 'enable' },
            { signal: 'sky/ladder' },
            guard('knight', 'arch'),
            guard('bearer', 'hall'),
          ],
          finish: [{ alert: false }, { signal: 'sky/wind-stops' }],
        },
        {
          id: 'Catch the west line',
          kind: 'interact',
          area: 'westRail',
          checkpoint: true,
          // The last sentry kneels as the party crests the ladder. Combat
          // is over. The only threat to the line up here is the wind.
          start: [{ signal: 'sky/sail' }, { spawn: { unit: 'lantern', at: 'standard', fixed: true, pose: 'sit' } }],
          update: truce,
          finish: [{ signal: 'sky/tether' }, { setProp: 'sail', active: true }],
        },
        {
          id: 'Bring the standard east',
          kind: 'script',
          area: 'westRail',
          update(c) {
            reef(c, state.captains?.orsola === 'paroled');
          },
          start: [{ signal: 'sky/crosswind' }],
        },
        {
          id: 'Lower your weapon',
          kind: 'boss',
          checkpoint: true,
          area: 'crown',
          update: king,
          start: [
            { weaponsLowered: true },
            { spawn: { unit: 'boss', boss: 'king', at: 'crown', passive: true } },
            lines.king,
          ],
          phases: [
            { id: 'king/guard', blocked: [{ signal: 'king/parry' }] },
            { id: 'king/rope', enter: [lines.hand, { goto: 'Hold the rope' }] },
          ],
        },
        {
          id: 'Hold the rope',
          kind: 'script',
          area: 'westRail',
          start: [{ weaponsLowered: true }],
          update: king,
          phases: [{ id: 'king/passage', blocked: [{ signal: 'king/parry' }] }],
        },
        {
          id: 'Let go',
          kind: 'script',
          update(c) {
            truce(c);
            if (c.elapsed <= 1 / 30) {
              hatch(c);
              c.act({ ladder: 1, state: 'disable' });
            }
            // Keep the ridge in view for the stage's contracting seam.
            // Once released, touching the rope again cannot change the choice.
            if (since(c, 'released') >= 0) {
              if (since(c, 'released') >= 4.6) c.act({ goto: 'Go back downstairs' });
              return;
            }
            if (c.players.some((p) => p.health && (p.motion?.buttons ?? 0) & Button.use)) {
              if (c.elapsed >= 5) {
                c.act({ signal: 'sky/thread' });
                c.act({ goto: 'Go back downstairs' });
              }
              return;
            }
            mark(c, 'released');
            c.act({ signal: 'sky/closes' });
          },
        },
        {
          id: 'Go back downstairs',
          kind: 'reach',
          area: 'rack',
          update(c) {
            truce(c);
            // Yesterday's crates must not light up the empty school.
            const pickups = host(c).s.pickups;
            if (pickups.length) pickups.length = 0;
          },
          start: [
            { weaponsLowered: true, allowRaise: false },
            { weather: 'clear', hour: 9.46 },
            { signal: 'class/fluorescents' },
          ],
          triggers: [{ after: 8, actions: [{ signal: 'class/bus-brakes' }] }],
        },
        {
          id: 'Pick up the papers',
          kind: 'interact',
          area: 'rack',
          update: truce,
          finish: [{ signal: 'paper/rack-upright' }],
        },
        ...morning,
        {
          id: 'Make room',
          kind: 'interact',
          area: 'seat201',
          start: [{ signal: 'class/chairs' }, lines.class],
          update(c) {
            truce(c);
            const g = host(c),
              w = g.world,
              [x, y, z] = rooms.seat201.center;
            if (g.s.objective) g.s.objective.target = [x, y, z];
            const floor = w.boxes.length ? w.groundHeight(x, z, y + 0.5) : y;
            if (c.elapsed <= 1 / 30) {
              // The student who followed from the bus now takes the seat.
              const arrival = g.s.people.findIndex((p) => p.id === 'incoming');
              if (arrival >= 0) g.s.people.splice(arrival, 1);
              c.act({ person: 'classmate', kind: 'student', at: rooms.windowSeat.center });
            }
            if (floor >= y - 2) return;
            if (
              c.players.some(
                (p) =>
                  p.health &&
                  Math.hypot(x - p.position[0], z - p.position[2]) < rooms.seat201.radius &&
                  (p.motion?.buttons ?? 0) & Button.use,
              )
            ) {
              c.act(lines.seat);
              c.act({ signal: 'class/bag-under-chair' });
              c.act({ goto: 'complete' });
            }
          },
          finish: [lines.seat, { signal: 'class/bag-under-chair' }],
        },
      ] satisfies Objective[]
    ).map(watchExits),
  };
}
export default firstDay();
