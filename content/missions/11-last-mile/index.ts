import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { Campaign } from '../campaign.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, EAST, roads, SPARES, start, starts, structures, TRUCK, WALL } from './places.ts';
import set from './set.json' with { type: 'json' };
import { ahead } from './ahead.ts';
import { away, done, gone } from './away.ts';
import { mercy } from './alone.ts';
import { beds, driven, ours } from './bed.ts';
import { again, barrels, dead, engine, loses, saves, together, flight, kerb, leaps, lift, limit, patch, rival, theft, truck, locked, LOCKED } from './crew.ts';
import { grab, guest, her, HER, lane, ready, takes, toward, waits, wanted } from './guest.ts';
import { halted, hunted, riders } from './riders.ts';
import { wagons, wall } from './wall.ts';
import { GATE, atCamp, behind, boarded, boarding, camp, campAreas, campPeople, campProps, campSetup, campStructures, gap, handed, hints, inside, onward, opened, riding, rode, spareBed } from './wagons.ts';
import { arrived, back, coming, garage, into, lost, OFF } from './into.ts';
import { big } from './garage.ts';
import { lines } from './lines.ts';
import { lens } from './lens.ts';
import { life, lifeProps, lifeSetup } from './life.ts';
import { doors } from './lost.ts';

// Somebody steals your truck. You steal it back, and it turns out that somebody else has been stolen as well. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const gift = (reward: 'heal' | 'repair' | 'ammo', at: [number, number, number]): Action => ({ reward, at });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, ...parts: ((c: C) => void)[]): Beat => ({ id, when: (c) => { for (const part of parts) part(c); return false; }, actions: [] });
const wheels = [doors, mercy, again, lift, leaps, (c: C) => beds(c, takes(c), (car) => waits(c, car)), (c: C) => riders(c, grab(c)), ahead, limit, wagons, lens];
/** While she waits for you or drives herself: no spare cars. */
const onFoot = [doors, mercy, again, leaps, (c: C) => beds(c, takes(c), (car) => waits(c, car)), (c: C) => riders(c, grab(c)), limit, wagons];

const horse: Encounter[] = [
  { id: 'dogs', contingent: 'orsola', units: ['dog', 'dog', 'dog', 'levy'] },
  { id: 'corner', contingent: 'orsola', units: ['spearman', 'crossbowman', 'levy', 'levy'] },
  { id: 'boars', contingent: 'redBoar', units: ['manAtArms', 'levy', 'crossbowman'] },
];
const street = { limit: 9, rest: [14, 24] as [number, number], mix: horse, mobs: true };

export function lastMile(state: Campaign = {}): Mission {
  const freed = state.freed ?? {};
  return {
    // Trees of the town that grew through a stair or a floor here (tools/lab/trunks.ts).
    felled: [[-552.09, -31.47]],
    id: '11-last-mile', supplies: 'army',
    // Riders released from the chase still have to wait for a clear way past.
    firmHorses: true,
    day: 10,
    contingent: 'orsola',
    start,
    starts,
    yaw: 0.2,
    areas: { ...areas, ...campAreas },
    // Only the garage is on it. No depths: the town lies far below the zero of the map, and everybody in it would be dead.
    course: garage,
    // The acts are places. Between them the street is the way, and nobody is hunted for being on it.
    roads,
    set: set as unknown as Mission['set'],
    structures: [...structures, ...campStructures],
    weapons: ['leverAction', 'pumpShotgun', 'knife'],
    objectives: [],
    setup: [
      { weather: 'clear', hour: 14.6 },
      { setProp: 'bonnet', active: false },
      { setProp: 'her', active: false },
      { vehicle: 'pickup', tag: 'truck', at: TRUCK, yaw: EAST },
      { throttle: 'truck', enabled: false },
      { vehicle: 'sedan', tag: 'blue', at: 'sedan', yaw: EAST },
      { vehicle: 'suburban', tag: 'big', at: 'suburban', yaw: EAST },
      { vehicle: 'dirtBike', tag: 'bike', at: 'bike', yaw: EAST + 0.4 },
      // Along every street something with wheels has been left. Losing the truck is a pity and not the end.
      ...SPARES,
      // What you have freed shows itself on the kerb of the Square.
      ...(freed.kitchen === false ? [] : [gift('heal', [-168, -25.5, 697])]),
      ...(freed.stadium === false ? [] : [gift('repair', [-186, -25, 686.5])]),
      ...(freed.square === false ? [] : [gift('ammo', [-179, -25.1, 698])]),
      ...lifeSetup,
      ...campSetup,
    ],
    props: [
      { id: 'cooler', at: 'cooler', via: 'use', radius: 2.8, says: 'Load the cooler', actions: [{ setProp: 'bonnet', active: true }, cue('cooler/up'), lines.bonnet] },
      { id: 'bonnet', at: 'bonnet', via: 'use', radius: 2.8, says: 'Start the engine', actions: [cue('engine/starts')] },
      { id: 'her', at: TRUCK, via: 'shot', radius: 0, repeat: true, actions: [] },
      ...lifeProps,
      ...campProps,
    ],
    acts: [
      {
        id: 'load',
        goal: 'Load cooler, start engine',
        region: ['square'],
        beacon: (c) => (c.used('cooler') ? 'bonnet' : 'cooler'),
        quiet: true,
        arrive: [cue('film/key')],
        beats: [
          alive('life', life),
          alive('kerb', kerb, dead, engine, theft, locked, (c) => { if (c.counters.stolen !== undefined) beds(c); }),
          // The unskipped key scene holds the controls for 10.5 seconds.
          { id: 'cooler', when: (c) => c.elapsed > 10.5 + 3 && !c.used('cooler'), actions: [lines.cooler] },
        ],
        nudge: () => [lines.idleSquare],
        settle: [cue('cooler/up')],
        done: (c) => since(c, 'stolen') > 1,
      },
      {
        id: 'chase',
        goal: 'Catch the truck',
        region: ['square', 'bend'],
        enter: 'done',
        beacon: (c) => { const t = truck(c); return !t ? null : ours(c, t) ? coming(c, t) : lane(c, t.position, 'thief'); },
        arrive: [{ setProp: 'cooler', active: false }, { setProp: 'bonnet', active: false }, { throttle: 'truck', enabled: true }, { weather: 'clear', hour: 15.4 }],
        pressure: street,
        beats: [
          alive('life', life),
          // Whoever begins here from the checkpoint of an older build has not seen the theft. Without it the truck stands at the Square and nothing ever ends.
          alive('late', (c) => { if (c.counters.stolen === undefined) { mark(c, 'engine'); theft(c); } }),
          // Whoever rides along has nothing to do but to look round. So they come sooner after each other then.
          alive('drive', locked, flight, barrels, loses, ...wheels, (c) => { const t = truck(c), rides = !!t && ours(c, t); if (rides && mark(c, 'rides')) c.counters['pack/next'] = c.tick + 30; hunted(c, rides ? 16 : 30, 1, 2, ['bed'], rides ? 6 : 3); }),
          { id: 'cars', gap: 1.5, when: (c) => c.elapsed > 1.5 && !driven(c).length, actions: [lines.cars] },
        ],
        nudge: (c) => {
          const t = truck(c);
          return t && t.health > 0 && !ours(c, t) && (c.counters['truck/at'] ?? 0) < OFF ? [lines.idleChase] : [];
        },
        // Nobody wins it back on the street: whoever climbs on rides along, into the garage.
        done: (c) => { const t = truck(c); return since(c, 'stolen') > LOCKED && (!t || !(t.health > 0) || (arrived(c, t) && !!c.near([...t.position], 40)) || lost(c, t)); },
      },
      {
        id: 'garage',
        goal: 'Hold on',
        region: ['garage'],
        enter: 'done',
        beacon: null,
        quiet: true,
        arrive: [{ director: false }, { weather: 'clear', hour: 15.6 }],
        beats: [alive('life', life), alive('ride', into)],
        big,
        done: (c) => c.big === 'over',
        settle: [{ director: true }],
      },
      {
        id: 'run',
        goal: 'Drive to Holland Street',
        region: ['before', 'hillside'],
        enter: 'done',
        beacon: (c) => toward(c, 'before'),
        // Whoever goes on here from an older checkpoint has skipped the theft and the garage, and with them the key.
        arrive: [{ throttle: 'truck', enabled: true }, cue('truck/ours'), { weather: 'clear', hour: 16.4 }],
        pressure: street,
        beats: [alive('life', life), alive('drive', back, (c) => { if (c.elapsed < 0.1) rested(c, 75); }, guest, ...wheels, spareBed, homeHunt, halted, saves, (c) => together(c, false), wall)],
        // Twice is a hint. The third time it is a parrot, and from another man's saddle it is a joke at her cost.
        nudge: (c) => (c.counters.her === 2 || (c.counters.nudged = (c.counters.nudged ?? 0) + 1) > 2 ? [] : [lines.idleRun]),
        done: (c) => c.counters.lid !== undefined && atCamp(c) && !!c.near('before', 50),
      },
      {
        id: 'wagons',
        goal: 'Open the wagon wall',
        region: ['before', 'camp'],
        enter: 'done',
        beacon: inside,
        arrive: [{ checkpoint: true }, { director: false }, { weather: 'clear', hour: 17 }],
        population: campPeople,
        pressure: { ...street, limit: 7, mobs: false, specials: false, goals: ['kill', 'hold'] },
        beats: [alive('life', life), alive('drive', lens, (c) => { if (c.elapsed < 0.1) (ready(c), patch(c)); }, camp, guest, ...onFoot, wall)],
        nudge: hints,
        done: opened,
        settle: [{ collapse: WALL, panels: [GATE] }, cue(`wagon/${GATE}/gone`), cue('wall/breaks')],
      },
      {
        id: 'bed',
        goal: 'Get onto the truck',
        region: ['camp'],
        enter: 'done',
        beacon: behind,
        arrive: [{ checkpoint: true }, { director: false }],
        beats: [alive('life', life), alive('drive', (c) => { if (c.elapsed < 0.1) ready(c); }, boarding, gap, guest, ...onFoot, wall)],
        done: boarded,
      },
      {
        id: 'ride',
        goal: 'Hold on',
        region: ['camp'],
        enter: 'done',
        beacon: onward,
        arrive: [{ checkpoint: true }, { director: false }, { weather: 'clear', hour: 17.2 }],
        beats: [alive('life', life), alive('drive', (c) => { if (c.elapsed < 0.1) ready(c); }, riding, gap, guest, ...onFoot, wall)],
        done: rode,
      },
      {
        id: 'gold',
        goal: 'Reach the porch light',
        region: ['field', 'porch'],
        enter: 'done',
        beacon: (c) => toward(c, 'porch'),
        arrive: [cue('gold/light'), { director: true }, { weather: 'clear', hour: 17.45 }],
        pressure: { ...street, limit: 7 },
        beats: [
          alive('life', life),
          alive('drive', (c) => { if (c.elapsed < 0.1) (handed(c), ready(c), patch(c), rested(c)); }, gap, guest, ...wheels, saves, (c) => together(c, false), (c) => { if (c.elapsed > 3) rival(c, 'out', areas.porch.center); }, (c) => hunted(c, 16, 3, 6, ['bed', 'guest'], 3)),
          // Wait until she can see her own porch from the car or the road.
          { id: 'left', when: (c) => (c.counters.her === HER.car || c.counters.her === HER.road) &&
            !!c.near(her(c), 14) && !!c.near('porch', 75) && !c.near('porch', 15), actions: [lines.gold] },
        ],
        done: (c) => home(c),
      },
      {
        id: 'porch',
        // The goal before is wherever she is, and for whoever begins here that was the street of the first act, 1.6 kilometres away.
        resumeAt: areas.porch.center,
        region: ['porch'],
        enter: 'done',
        beacon: 'porch',
        quiet: true,
        pace: 'walk',
        arrive: [{ director: false }, cue('car/home')],
        beats: [alive('still', rest, gap, life)],
        done: (c) => c.id === 'porch' && c.elapsed > 2.5,
      },
    ],
  };
}
/** The riders on the way home. They reach for her until they have had her, and then for the car. With friends five turns. Alone two, farther apart: they all reach him now, each one that lands costs a third of his health, and nobody else is there to get him off the bed. */
const homeHunt = (c: C) => {
  if (c.counters.lid === undefined) return;
  const one = c.players.length < 2;
  hunted(c, one ? 50 : c.players.length > 2 ? 42 : 33, 2, 4, wanted(c) ? (one ? ['guest'] : ['guest', 'bed']) : ['bed'], one ? 3 : 5);
};
/** What the ride has left of them is not enough for what comes now. */
const rested = (c: C, least = 65) => { for (const p of c.players) if (p.health > 0) p.health = Math.max(least, p.health); };
/** She is at her own door, and whoever brought her is not going past it at seventy. */
const home = (c: C) => {
  const [x, , z] = her(c), [u, , w] = areas.porch.center, car = host(c).s.vehicles[c.counters['her/car']];
  return Math.hypot(x - u, z - w) < areas.porch.radius && (c.counters.her === 3 || (c.counters.her === 1 && Math.abs(car.speed) < 3))
    // It is her door, but it is yours as well: it waits until one of you is on their feet beside her.
    && c.players.some((p) => p.health > 0 && p.stance !== 'downed' && Math.hypot(p.position[0] - x, p.position[2] - z) < 12);
};
/** Whatever was still coming turns round. It is one house too far. */
const rest = (c: C) => {
  if (mark(c, 'rest')) { done(c); host(c).s.missiles.length = 0; }
  away(c, true);
  // In the very step in which the picture changes, not before.
  if (c.elapsed > 2.5) gone(c);
};
export default lastMile();
