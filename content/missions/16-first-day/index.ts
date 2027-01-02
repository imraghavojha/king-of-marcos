import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { Campaign, Captain } from '../campaign.ts';
import { unseenNear } from '../../../src/sim/entrance.ts';
import { ranks } from './ranks.ts';
import { areas, aisles, bays, BRIDGES, EAST, files, inStakes, ladders, mass, start, starts, structures, THEIRS, towerWays, WEST } from './places.ts';
import { atQuad, atWall, decided, engineStands, hour, keepers, openQuad, quad, wall } from './night.ts';
import { fray } from './fray.ts';
import { atBreach, big, breach, course, ruins } from './breach.ts';
import { friends } from './friends.ts';
import { hill } from './hill.ts';
import { king, morning, release, wayUp } from './king.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { ladderProps } from './ladders.ts';
import { lines, voices } from './lines.ts';
import { life, lifeProps, lifeSetup } from './life.ts';
import set from './set.json' with { type: 'json' };

// The last night of the siege, and the morning after it. PLAN.md has the reasons, NOTES.md says what is where.
type C = MissionContext;
// The visible props and approach points sit at foot level. Reach above
// the sloped roof and the paving by the gate, which cover their centres.
const reach = (name: 'rope' | 'bench' | 'basket'): [number, number, number] => {
  const [x, y, z] = areas[name].center;
  return [x, y + 0.65, z];
};
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, ...parts: ((c: C) => void)[]): Beat => ({ id, when: (c) => { for (const part of parts) part(c); return false; }, actions: [] });
const inAisle = (x: number, z: number) =>
  aisles.some((way) => way.slice(1).some((b, i) => {
    const a = way[i], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a[0] - t * dx, z - a[2] - t * dz) < 2.6;
  }));

const camp: Encounter[] = [
  { id: 'camp', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy', 'penitent'] },
  { id: 'pavises', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'levy', 'manAtArms'] },
  { id: 'household', contingent: 'household', units: ['knight', 'manAtArms', 'spearman'] },
  { id: 'guildmen', contingent: 'guild', units: ['climber', 'firePot', 'engineer', 'manAtArms'] },
];
const CAPTAINS = {
  orsola: ['orsolaCaptain', 'trail'],
  guild: ['guildCaptain', 'comal'],
  redBoar: ['boarCaptain', 'fire2'],
  pilgrims: ['pilgrimCaptain', 'fire1'],
} as const;

export type FirstDay = Mission & { homecoming: Campaign };
export function firstDay(state: Campaign = {}): FirstDay {
  const freed = state.freed, fighting = (Object.keys(CAPTAINS) as Captain[]).filter((house) => (state.captains?.[house] ?? 'fighting') === 'fighting');
  const siege = alive('siege', wall, quad, (c) => friends(c, freed), (c) => { if ((c.id === 'wall' && c.counters.lamps !== undefined) || c.big === 'hold') fray(c, freed); if (c.id === 'breach') breach(c, freed); else if (c.id === 'quad') ruins(c); }, life);
  return {
    // Trees of the town that grew through a stair or a floor here (tools/lab/trunks.ts).
    felled: [[-277.81, -79.82], [-135.3, -77.64], [-199.79, -43.79], [-148.08, -47.02], [-72.46, -48.62], [-378.42, 51.01], [-339.67, 34.82], [112.24, 33.53]],
    id: '16-first-day', supplies: 'army', voices,
    // Horses keep out of walls and columns with head and croup, and never squeeze through. See horse.ts.
    firmHorses: true,
    // Whatever the host on the hill hears, it stays as it is.
    unmoved: ['hill'],
    // The stage reads what earlier missions decided from here, on entry and after a restart.
    homecoming: { freed: { ...state.freed }, captains: { ...state.captains }, bus: state.bus, car: state.car },
    day: 15,
    contingent: 'household',
    start,
    starts,
    yaw: EAST,
    areas,
    set: set as unknown as Mission['set'],
    structures,
    course,
    ladders,
    siegeRamps: BRIDGES,
    weapons: ['battleRifle', 'pumpShotgun', 'poleaxe'],
    objectives: [],
    setup: [
      { weather: 'clear', hour: 5.85 },
      { setProp: 'rack', active: false },
      { setProp: 'rope', active: false },
      { setProp: 'bench', active: false },
      { setProp: 'bar', active: false },
      { setProp: 'seat', active: false },
      ...ladderProps.map((p): Action => ({ setProp: p.id, active: false })),
      { ladder: 'hatch', state: 'disable' },
      { ladder: 'household', state: 'disable' },
      ...ranks(files, 'hill', 1250, inAisle),
      // Four blocks behind the towers. Only seen when something burns.
      ...ranks(mass, 'mass', 220, inStakes).map((a, i): Action => ('spawn' in a ? { spawn: { ...a.spawn, unit: i % 10 === 3 ? 'longbowman' : a.spawn.unit, group: 'mass' + (i % 4), pose: 'guard', yaw: WEST } } : a)),
      { reward: 'ammo', at: 'soup' },
      { reward: 'heal', at: [-350, -3.7, 46] },
      { reward: 'grenadeLauncher', at: [-341.6, -3.7, 41.4] },
      ...lifeSetup,
      // They wait behind the stakes in the dark until the signal to roll.
      ...towerWays.map((way, k): Action => ({ spawn: { unit: 'siegeTower', at: way[0], yaw: Math.atan2(way[0][0] - way[1][0], way[0][2] - way[1][2]), group: 'tower' + k, contingent: 'guild', passive: true, pose: 'guard', fixed: true } })),
    ],
    props: [
      { id: 'basket', says: 'Light basket', at: reach('basket'), via: 'use', radius: 2.4, actions: [] },
      { id: 'rack', says: 'Fire rockets', at: 'rack', via: 'use', radius: 2.6, actions: [] },
      // On the bar itself, as it lies in its hooks: whoever holds the key walks up to this place, and his hands reach 60 cm.
      { id: 'bar', says: 'Lift the bar', at: [-145.02, -7.7, 6.8], via: 'use', radius: 3.2, work: 0.8, actions: [cue('bar/lifted')] },
      { id: 'rope', says: 'Take the rope', at: reach('rope'), via: 'use', radius: 3.2, repeat: true, actions: [] },
      { id: 'seat', says: 'Take your seat', at: 'seat', via: 'use', radius: 1.9, actions: [] },
      { id: 'bench', says: 'Sit beside him', at: reach('bench'), via: 'use', radius: 1.7, actions: [] },
      ...ladderProps,
      ...lifeProps,
    ],
    acts: [
      {
        id: 'wall',
        region: ['west', 'field'],
        beacon: atWall,
        // The siege has its own rhythm. The director only looks after people who leave.
        quiet: true,
        // These two lie below the wall from the first charge. The second
        // is already by the gate before the walk above it collapses.
        arrive: [cue('film/siege'), { reward: 'ammo', at: [-307.5, -8.27, 24.5] }, { reward: 'ammo', at: [-309, -7.72, 40] }],
        beats: [siege],
        nudge: (c) => (c.counters['rack/ready'] !== undefined && c.counters.seen === undefined && !c.used('rack') ? [lines.idleWall] : undefined),
        done: decided,
      },
      {
        // One way, three minutes. Nobody can walk round it: `quad` only begins behind it.
        id: 'breach', resumeAt: areas.rampart.center,
        goal: 'Climb the wall',
        region: ['west', 'field'],
        enter: 'done',
        beacon: atBreach,
        quiet: true,
        arrive: [{ setProp: 'rack', active: false }, { reward: 'ammo', at: [-321.8, -6.4, 43.6] }, { reward: 'heal', at: [-322.6, -6.4, 42.6] }],
        beats: [siege],
        big,
        settle: [cue('wall/blown')],
        done: (c) => c.big === 'over',
      },
      {
        // A direct restart has already crossed the wall. Its rampart falls as the ruins load.
        id: 'quad', resumeAt: areas.field1.center,
        goal: 'Break through the stockade',
        enter: 'done',
        // Not our own camp: nobody may be put there any more.
        region: ['low', 'north', 'south', 'field'],
        beacon: atQuad,
        breath: 9,
        arrive: [
          { spawn: { unit: 'trebuchet', at: 'engine', group: 'gun', passive: true, contingent: 'guild', yaw: EAST } },
          { reward: 'ammo', at: 'field1' },
          { reward: 'heal', at: 'fire1' },
          { reward: 'ammo', at: 'engineWest' },
          { reward: 'ammo', at: [-244.5, -10.09, 19] },
          cue('quad/out'),
          { setProp: 'rack', active: false },
          { setProp: 'basket', active: false },
          { setProp: 'bar', active: true },
        ],
        population: [
          { id: 'cooks', kind: 'camp', pastime: true, at: 'fire1', count: [5, 6, 8, 9], contingent: 'pilgrims' },
          { id: 'smiths', kind: 'camp', pastime: true, at: 'fire2', count: [5, 6, 8, 9], contingent: 'redBoar', units: ['crossbowman', 'levy', 'manAtArms'] },
          { id: 'gunners', kind: 'guard', at: 'engine', count: [3, 4, 5, 6], contingent: 'guild', units: ['engineer', 'engineer', 'manAtArms'], pose: 'work' },
          { id: 'bows', kind: 'guard', at: [-147.6, -9.3, 3], count: [3, 4, 5, 6], contingent: 'household', units: ['longbowman', 'crossbowman'] },
          { id: 'lanemen', kind: 'patrol', pastime: true, at: 'lane', count: [3, 4, 5, 6], contingent: 'redBoar' },
          { id: 'riders', kind: 'horses', at: 'trail', count: [2, 3, 4, 5], contingent: 'orsola' },
          { id: 'letters', kind: 'camp', pastime: true, at: 'letters', count: [4, 5, 6, 7], contingent: 'pilgrims' },
          { kind: 'patrol', groups: 2 },
        ],
        pressure: { limit: 13, rest: [9, 15], mix: camp, things: { hold: 'stockade' }, second: { from: 1, pause: 9, bows: 0, men: 2 } },
        beats: [
          siege,
          // The camp is already in view from the end of the breach.
          // Bring each surviving captain in from reachable cover, waiting
          // if a split party can see every approach.
          ...fighting.map((house): Beat => ({
            id: 'captain/' + house,
            when(c) {
              const [boss, post] = CAPTAINS[house];
              const at = unseenNear(host(c), areas[post].center);
              if (!at) return false;
              c.act({ spawn: { unit: 'boss', boss, at, group: 'captain/' + house, contingent: house, pose: 'guard', wakes: 'seen' } });
              return true;
            },
            actions: [],
          })),
          alive('night', keepers, (c) => hour(c, 6.75, 0.006)),
          { id: 'where', when: (c) => c.elapsed > 6, actions: [lines.fire] },
          { id: 'engine', gap: 4, when: (c) => c.counters['again/engine'] === undefined && engineStands(c) && !!c.near('engine', 26), actions: [lines.engine] },
          { id: 'round', gap: 4, when: (c) => c.counters['again/round'] === undefined && c.elapsed > 70 && !c.near('engine', 26) && !c.near('stockade', 14), actions: [lines.round] },
        ],
        // A pause can bring either call forward. Whichever came first
        // owns that line, including across a checkpoint.
        nudge: (c) => {
          if (c.near('stockade', 14)) return;
          const beat = engineStands(c) && c.near('engine', 40) ? 'engine' : 'round';
          if (!host(c).s.acts.beats['quad/' + beat] && mark(c, 'again/' + beat)) return [lines[beat]];
        },
        // Skipping ahead must remove the same timber the player sees fall.
        settle: [cue('stockade/falls'), { collapse: THEIRS, panels: bays.map((_, k) => k), alone: true }],
        done: openQuad,
      },
      {
        id: 'hill', resumeAt: areas.behind.center,
        goal: 'Reach Old Main',
        region: ['slope', 'hill'],
        beacon: (c) => {
          const p = c.players.find((q) => q.health > 0);
          if (!p) return 'westDoor';
          const [x, , z] = p.position;
          if (x > 0) return z > -7 ? 'southDoors' : 'eastPorch';
          if (x < -111 && Math.abs(z - 4) < 24) return 'flights';
          return x < -62 ? 'plaza' : 'westDoor';
        },
        quiet: true,
        breath: 30,
        arrive: [
          { setProp: 'bar', active: false },
          { reward: 'heal', at: 'behind' }, { reward: 'ammo', at: 'behind' },
          { reward: 'ammo', at: [-147, -8.68, 10] },
        ],
        beats: [alive('host', hill, quad, ruins, life)],
        nudge: () => [lines.quiet],
        settle: [cue('sky/opens')],
        done: (c) => c.inside('westDoor') || c.inside('southDoors') || c.inside('eastPorch') || c.inside('main'),
      },
      {
        // A good step into the hall: in the middle of the foyer the lens hangs beside the open leaf of the front door, and its edge
        // was a white line from top to bottom of the first picture.
        id: 'king', resumeAt: [areas.foyer.center[0] + 1.19, areas.foyer.center[1], areas.foyer.center[2] - 0.17],
        goal: 'Go to the king',
        region: ['main', 'ridge', 'hill'],
        beacon: wayUp,
        quiet: true,
        arrive: [{ weather: 'clear', hour: 7.95 }, { reward: 'heal', at: 'upper' }],
        beats: [alive('king', (c) => king(c, freed), release, life)],
        // Before he has asked he goes on by himself.
        // The surgeon says how it is held, in `king`.
        nudge: () => undefined,
        done: (c) => c.id === 'king' && c.counters.sky2 !== undefined && (c.tick - c.counters.sky2) / 30 > 5,
      },
      {
        id: 'class',
        // Not the town around it: whoever is in there has been put there.
        region: ['main'],
        // Through the arch, then turn square to the narrow doorway.
        // A straight line to the seat crosses the wall by the stair bench.
        beacon: (c) => {
          if (c.counters.seated !== undefined) return null;
          // The chair backs leave no route straight from the door.
          // Walk round the front of the desk, then up the middle aisle.
          const p = c.near('inside201', 7);
          if (!p) return areas.turn201.center;
          const [x, , z] = p.position, [u, , v] = areas.turn201.center;
          const [a, , b] = areas.inside201.center;
          const into = ((x - u) * (a - u) + (z - v) * (b - v)) / 2.4;
          const along = ((z - v) * (a - u) - (x - u) * (b - v)) / 2.4;
          if (into < 0.8 && Math.abs(along) > 0.3) return areas.turn201.center;
          if (into < 2.05) return areas.inside201.center;
          if (into >= 6.1) return areas.seat.center;
          return along > 2.8 || into > 3.1 ? areas.aisle201.center : areas.board201.center;
        },
        quiet: true,
        pace: 'walk',
        arrive: [
          { director: false },
          { weaponsLowered: true, allowRaise: false },
          { setProp: 'seat', active: true },
          { setProp: 'rope', active: false },
          { ladder: 'household', state: 'disable' },
          cue('film/swords'),
        ],
        beats: [alive('class', morning, life)],
        nudge: (c) => mark(c, 'said/coming') ? [lines.coming] : [],
        done: (c) => c.id === 'class' && since(c, 'seated') > 15.5,
      },
    ],
  };
}
export default firstDay();
