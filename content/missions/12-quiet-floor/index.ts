import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, BAR, OUTSIDE, RED, BESIDE_BENCH, BROTHERS, deskOf, start, starts, structures, WEST, WICKS, leaves } from './places.ts';
import { alarmed, copyistsLeft, ears } from './ears.ts';
import { blind, gallery } from './blind.ts';
import { barProps } from './hold.ts';
import { approach, door, indoors, inWing, out, readers, wayDown, wayUp } from './door.ts';
import { called, hushed, life, things } from './life.ts';
import { act as fire, ashes, peopled, wayOut } from './fire.ts';
import { fireAreas, fireCourse, STANDS } from './well.ts';
import { lines, voices } from './lines.ts';
import set from './set.json' with { type: 'json' };

// Seven floors, one of them lit. Nobody attacks until somebody rings, and nobody rings without a reason. See PLAN.md.
type C = MissionContext;
const northStair = (c: C) => mark(c, 'said/northStair') ? [lines.idleDark] : [];
const northDoor = (c: C) => mark(c, 'said/northDoor') ? [lines.idleOut] : [];
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (...parts: ((c: C) => void)[]): Beat => ({ id: 'house', when: (c) => { for (const part of parts) part(c); return false; }, actions: [] });
const house = alive((c) => ears(hushed(c)), door, readers, (c) => called(c, blind), life);

const night: Encounter[] = [
  // All of them were brothers, and all brothers do the same: they stand while one looks at them. Now each group is its own problem in an aisle three metres wide.
  // The silent ones, who come closer when nobody looks. Look at them.
  { id: 'brothers', contingent: 'lantern', units: ['lantern', 'levy', 'lantern', 'manAtArms'] },
  // The king's men from the door: shoulder to shoulder, spears in front, step by step. Round the shelf, or something that rolls among them.
  { id: 'watch', contingent: 'household', units: ['manAtArms', 'spearman', 'spearman'] },
  // A big shield that comes down the aisle with a bow behind it. From the side, when he pulls it out of the floor.
  { id: 'shelves', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'looter'] },
  // A hook on a rope, out of the dark. Whoever stands behind a shelf cannot be pulled.
  { id: 'hooks', contingent: 'lantern', units: ['hookman', 'levy', 'lantern'] },
];
const calmDown = (c: C) => {
  // They let the people with the books live, and somebody up there noticed.
  c.act(cue(copyistsLeft(c) >= 4 ? 'stacks/safe' : 'stacks/lost'));
  const g = host(c), a = g.s.army, v = a.view;
  // Hand each occupied seat to the stage in the tick the army releases
  // it. Everyone else leaves by the usual route, out of sight.
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) {
    const seat = c.counters['fire/seat/' + v.id[i]];
    if (seat !== undefined) c.act(cue('fire/saved/' + (a.groups[a.group[i]] === 'blind' ? 'blind' : seat)));
    c.retire(v.id[i], seat !== undefined);
  }
  g.s.missiles.length = 0;
};
/** The two with the chest end up outside, near the bench. When the door is open they are done and go, as soon as nobody sees them. Otherwise they would vanish beside whoever comes out. */
const goHome = (c: C) => {
  const g = host(c), a = g.s.army, v = a.view;
  if (c.counters['door/open'] === undefined || c.tick % 10) return;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] && a.groups[a.group[i]]?.startsWith('life/chest/') && hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
};

export default {
  // Trees of the town that grew through a stair or a floor here (tools/lab/trunks.ts).
  felled: [[-515.66, 32.18], [-378.42, 51.01], [-339.67, 34.82]],
  id: '12-quiet-floor', supplies: 'lean', voices,
  day: 11,
  // These roles have their own reactions to sound. A generic turn to
  // watch a falling shelf stops just one member of the hand-on-shoulder
  // line for up to 1.3 m, longer than the gap between them.
  unmoved: ['blind', 'novice/0', 'novice/1', 'life/sleeper/0', 'copyists'],
  contingent: 'lantern',
  start,
  starts,
  yaw: WEST,
  areas: { ...areas, ...fireAreas },
  course: fireCourse,
  set: set as unknown as Mission['set'],
  structures,
  weapons: ['crossbow', 'knife', 'pumpShotgun', 'pistol'],
  objectives: [],
  // Nobody rings anybody in here.
  phone: false,
  setup: [
    { weather: 'fog', hour: 22.25 },
    { setProp: 'switch', active: false },
    { setProp: 'lock', active: false },
    ...barProps.map((p): Action => ({ setProp: p.id, active: false })),
    { reward: 'bottle', at: [-347, -3.7, 43.4] },
    { reward: 'brick', at: [-371, -1.2, 47.4] },
    { reward: 'bottle', at: [-414, 3.18, 31] },
    { reward: 'bottle', at: [-421, 3.18, 27] },
    { reward: 'brick', at: [-404, 8.6, 21] },
    { reward: 'bottle', at: [-407, 13, 25] },
    { reward: 'bottle', at: [-398, 13, 60] },
    { reward: 'brick', at: [-392, 18.12, 79] },
    { reward: 'bottle', at: [-397, 17.4, 56] },
    { reward: 'ammo', at: [-400, 8.6, 30] },
    { reward: 'heal', at: [-412, 13, 60] },
    { reward: 'ammo', at: [-407, 26.2, 20] },
  ],
  props: [
    // The same rope is cut by hand at the bell or shot from below.
    { id: 'rope', at: 'bell', via: 'use', radius: 3.2, work: 0.6, says: 'Cut bell rope', actions: [{ setProp: 'silence', active: false }, cue('rope/cut')] },
    { id: 'silence', at: [-396.6, 6.4, 16.1], via: 'shot', radius: 0.5, actions: [{ setProp: 'rope', active: false }, cue('rope/shot')] },
    { id: 'cable', at: 'cable', via: 'use', radius: 2.4, work: 0.8, says: 'Cut alarm cable', actions: [cue('cable/cut')] },
    { id: 'lock', at: RED, via: 'shot', radius: 0.38, actions: [cue('door/off')] },
    // Nothing anybody can use: as long as it is active the exit is shut (sim/structures.ts).
    { id: 'exitShut', at: BAR, via: 'shot', radius: 0.01, actions: [] },
    { id: 'exit', says: 'Push door', at: BAR, via: 'use', radius: 2.4, actions: [] },
    { id: 'breakIn', says: 'Push door', at: OUTSIDE, via: 'use', radius: 2.2, actions: [] },
    { id: 'switch', at: 'switch', via: 'use', radius: 2.6, work: 0.5, says: 'Release door', actions: [cue('door/off')] },
    ...WICKS.map(({ id, of }) => ({ id, says: 'Put the light out', at: deskOf(BROTHERS.find((b) => b.id === of)!), via: 'use' as const, radius: 1.7, actions: [cue('wick/out')] })),
    ...barProps,
    { id: 'list', at: 'list', via: 'use', radius: 2.6, work: 0.5, says: 'Take names', actions: [] },
    { id: 'names', says: 'Read names', at: 'bench', via: 'use', radius: 3.4, actions: [cue('names/read')] },
    ...things,
  ],
  acts: [
    {
      id: 'candles',
      goal: 'Reach the lit floor',
      region: ['quad', 'terrace'],
      beacon: approach,
      quiet: true,
      arrive: [{ setProp: 'names', active: false }, cue('film/pen')],
      // Everybody out here has ears as well: see BROTHERS.
      beats: [
        house,
        { id: 'light', when: (c) => c.elapsed > 13, actions: [lines.light] },
        { id: 'door/quad', when: (c) => c.elapsed > 28 && !!c.near(start, 12) && mark(c, 'said/northDoor'), actions: [lines.idleOut] },
        { id: 'names', gap: 5, when: (c) => c.elapsed > 13, actions: [lines.names] },
      ],
      nudge: northDoor,
      done: (c) => c.players.some((p) => p.health > 0 && inWing(p.position)),
    },
    {
      id: 'quiet', goal: 'Follow the stair candles',
      region: ['low', 'quad', 'terrace'],
      beacon: wayUp,
      quiet: true,
      pressure: { limit: 9, rest: [20, 32], mix: night, mobs: false },
      beats: [
        house,
        { id: 'hush', when: (c) => c.elapsed > 5 && !alarmed(c), actions: [lines.hush] },
        { id: 'bell', when: (c) => !!c.looks('bell', 22) || !!c.near('rope2', 7), actions: [lines.bell] },
      ],
      nudge: (c) => {
        const y = c.players.find(p => p.health > 0 && indoors(p.position))?.position[1];
        if (y === undefined) return northDoor(c);
        if (y >= 16.6) return northStair(c);
        return y >= 12.2 ? [lines.idleIn] : [];
      },
      done: (c) => c.players.some((p) => p.health > 0 && indoors(p.position) && p.position[1] > 16.6),
    },
    {
      id: 'dark',
      goal: 'Find the list upstairs',
      region: ['high', 'low'],
      // The lower floors belong to the act before as well, so only standing up there begins it.
      enter: 'done',
      beacon: wayUp,
      quiet: true,
      pressure: { limit: 8, rest: [20, 32], mix: night, mobs: false },
      beats: [
        house, { ...alive(gallery), id: 'gallery' },
        // Let the tapping and the warning land before pointing across
        // the unlit stacks. Someone already past them needs no reminder.
        { id: 'dark/stair', when: (c) => since(c, 'said/chain') > 10 && !!c.near('fifthSouth', 13) &&
          (c.counters['said/blind'] === undefined || since(c, 'said/blind') > 4) && mark(c, 'said/northStair'), actions: [lines.idleDark] },
      ],
      nudge: northStair,
      settle: [cue('list/taken')],
      done: (c) => since(c, 'list') > 2,
    },
    fire(house),
    {
      id: 'door', resumeAt: STANDS.four[0],
      goal: 'Down the south stairs',
      region: ['low', 'high', 'quad', 'terrace'],
      beacon: wayOut,
      enter: 'done',
      quiet: true,
      breath: 20,
      pressure: { limit: 10, rest: [16, 26], mix: night },
      // The cable hangs beside the stair they come down now, and everybody cut it in passing: nobody ever heard the alarm. Whoever did it on the way up
      // walks out in silence. After the fire it is a black string.
      arrive: [
        { setProp: 'list', active: false }, { setProp: 'cable', active: false },
        { reward: 'ammo', at: [-420, 13, 86] }, { reward: 'heal', at: 'lobby' }, { reward: 'ammo', at: [-407, 3.18, 63] },
        // The exit is a long hold. Stock the return through the east stacks
        // and the recess just inside the alarmed door, on either side of the machine.
        { reward: 'ammo', at: [-387, 3.18, 82.5] }, { reward: 'ammo', at: [-394, 3.18, 78.5] },
        { reward: 'ammo', at: [-414, 3.18, 64] },
      ],
      beats: [peopled(house), alive((c) => ears(hushed(c)), door, ashes, goHome)],
      nudge: (c) => c.counters['door/open'] !== undefined ? [] : [c.counters.pushed !== undefined ? lines.sign : lines.idleDoor],
      // Whoever begins at the names finds the exit open behind the readers, and nothing to push.
      settle: [...['exitShut', 'exit', 'breakIn'].map((id): Action => ({ setProp: id, active: false })), ...leaves.map(({ id }): Action => ({ piece: id, do: 'done' }))],
      done: (c) => c.id === 'door' && out(c),
    },
    {
      id: 'names', resumeAt: BESIDE_BENCH,
      region: ['quad'],
      beacon: BESIDE_BENCH,
      enter: 'done',
      quiet: true,
      pace: 'walk',
      arrive: [{ director: false }, { setProp: 'names', active: true }, cue('alkek/still')],
      beats: [
        peopled(house),
        alive(ashes),
        { id: 'gone', when: (c) => (c.elapsed > 0.1 ? (calmDown(c), true) : false), actions: [] },
        { id: 'read', when: (c) => c.elapsed > 1.5 && (!!c.near('bench', 6) || !!c.sees('bench', 14)), actions: [lines.read] },
      ],
      // Not before `gone` has run: whoever stands at the bench already and is quicker than that would lose the people in the stacks he has saved.
      done: (c) => c.id === 'names' && ((c.used('names') && c.elapsed > 0.1 && mark(c, 'done')) || c.counters.done !== undefined || c.elapsed > 38),
    },
  ],
} satisfies Mission;
