import type { Action, Mission, MissionContext, Objective, Spawn } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, building, diners, gates, mess, scoreboard, start, toShelter, toStar, westSeats } from './places.ts';
import { board, CLOCK } from './board.ts';
import { settle } from './solid.ts';
import { walk } from './walkers.ts';
import { extra, upright, watch } from './nerve.ts';
import { lines } from './lines.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from './host.ts';

type Side = keyof typeof gates;
const sides: Side[] = ['NW', 'SW', 'NE', 'SE'];
const held = { NW: 'coach', SW: 'nurse', NE: 'janitor', SE: 'student' } as const;
/** One more in every pen. */
const others = sides.map((s) => ({ id: s + '0', pen: s, at: [areas[('cell' + s) as 'cellNW'].center[0] - 0.8, areas.cellNW.center[1], areas[('cell' + s) as 'cellNW'].center[2] + 0.9] as Vec3 }));
const opened = (c: MissionContext) => sides.filter((s) => c.used('cell/' + s)).length;
/** Each pen answers with a different fight, so the order is a decision. */
const answer: Record<Side, Action[]> = {
  NW: [men('footNW', 'penitent', 3)],
  SW: [men('footSW', 'manAtArms', 2), men('concourse', 'netter')],
  NE: [men('aisleNE', 'climber', 2)],
  SE: [men('footSE', 'levy', 5), men('lobby', 'surgeon')],
};
const upstairs = (c: MissionContext) => ['viewNW', 'viewSW', 'viewNE', 'viewSE'].some((a) => c.inside(a));

/** The board lands a moment after its cable goes, and from then on it is the only solid thing on the court. */
function drop(c: MissionContext) {
  if (c.used('winch')) mark(c, 'board/drop');
  if (since(c, 'board/drop') > 1.4 && !c.prop('board')?.active) c.act({ setProp: 'board', active: true });
  settle(host(c).world, host(c).mission.structures, host(c).s.props);
}
/** The afternoon goes while they work. By the time the lamps fail there is little light left outside either. */
function dusk(c: MissionContext) {
  const s = host(c).s, end = c.id === 'Catch your breath' || c.id === 'Get up in the seats' || c.id === 'Fight from the seats' ? 17.45 : 16.7;
  if (c.tick % 30 === 0 && c.used('cell/NW') && (s.hour ?? 0) < end) c.act({ weather: 'overcast', hour: Math.min(end, (s.hour ?? 15.2) + (end > 17 ? 0.04 : 0.012)) });
}
/** Whoever comes through the lobby in the dark. They leave together when the horn goes. */
const night = (at: string, unit: Spawn['unit'], count: number): Action => ({ spawn: { at, unit, count, group: 'night' } });

const climb = (id: string, begin: Action[]): Objective => ({
  id, kind: 'script', area: id === 'Cross the lobby' ? 'viewNE' : 'viewSW', next: 'Watch the roll call', start: begin,
  update(c) { if (upstairs(c)) c.act({ goto: 'Watch the roll call' }); },
});

export default {
  id: '06-home-court', day: 4, contingent: 'pilgrims', start, yaw: Math.PI / 2, areas, structures: [board],
  setup: [
    { weather: 'overcast', hour: 15.2 },
    { spawn: { at: 'front', unit: 'levy', count: 3, pose: 'guard', group: 'porch' } },
    { spawn: { at: 'guardSouth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true } },
    { spawn: { at: 'guardNorth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true } },
    ...diners.map(({ at, yaw }): Action => ({ spawn: { at, yaw, unit: 'levy', pose: 'eat', group: 'mess', fixed: true } })),
    { spawn: { at: 'scorer', unit: 'priest', pose: 'work', group: 'mess', fixed: true } },
    { spawn: { at: 'yard', unit: 'levy', count: 320, yaw: -Math.PI / 2, pose: 'guard', group: 'host', fixed: true } },
    ...sides.map((s): Action => ({ person: held[s], kind: 'prisoner', at: ('cell' + s) as keyof typeof areas, hideAt: 'shelter' })),
    ...others.map((o): Action => ({ person: o.id, kind: 'prisoner', at: o.at, hideAt: 'shelter' })),
    ...sides.map((s) => enable('cell/' + s, false)),
    enable('pins', false), enable('winch', false), enable('board', false),
  ],
  props: [
    ...sides.map((s) => ({
      id: 'cell/' + s, at: 'gate' + s, via: 'use' as const, radius: 2.4,
      actions: [{ collapse: building, panels: [gates[s]] }, { person: held[s], mode: 'hide' as const }, ...others.filter((o) => o.pen === s).map((o): Action => ({ person: o.id, mode: 'hide' })), ...answer[s]],
    })),
    { id: 'pins', at: 'pins', via: 'use', radius: 3, actions: [{ collapse: building, panels: westSeats }, cue('seats/drop')] },
    { id: 'winch', at: 'display', via: 'shot', radius: 2.6, actions: [{ collapse: building, panels: [scoreboard, ...mess] }, cue('board/fall')] },
    // Not a target. It says that the board is down, to the client as well.
    { id: 'board', at: 'court', via: 'shot', radius: 0.001, repeat: true, actions: [] },
  ],
  objectives: ([
    {
      id: 'Get inside', kind: 'script', area: 'front',
      triggers: [
        { enter: 'anyDoor', actions: [{ goto: 'Cross the lobby' }] },
        { enter: 'dock', actions: [{ goto: 'Follow the bread cart' }] },
        { enter: 'passage', actions: [{ goto: 'Cut through the weights' }] },
        // Straight onto the court, in front of everybody.
        { enter: 'court', actions: [{ goto: 'Open the pens' }] },
      ],
    },
    climb('Cross the lobby', [{ group: 'porch', pose: 'join' }, men('stairHead', 'crossbowman', 2), men('lobby', 'levy', 4)]),
    climb('Follow the bread cart', [cue('dock/cart'), men('concourse', 'porter')]),
    climb('Cut through the weights', [cue('weights/dark'), men('weights', 'penitent', 3)]),
    // No marker: the view from the seats is the point. A shot or a step onto the court starts the fight early.
    {
      id: 'Watch the roll call', kind: 'script', start: [cue('rollcall/start')],
      triggers: [
        after(8, lines.count), after(18, cue('rollcall/names')), after(28, cue('host/recall')), after(31, lines.horn),
        after(44, { goto: 'Open the pens' }), { noise: 30, actions: [{ goto: 'Open the pens' }] }, { enter: 'court', actions: [{ goto: 'Open the pens' }] },
      ],
    },
    {
      id: 'Open the pens', kind: 'script', area: 'court', checkpoint: true,
      start: [{ group: 'towers', pose: 'join' }, { group: 'mess', pose: 'join' }, { reward: 'heal', at: 'scorer' }, { reward: 'ammo', at: 'scorer' }, ...sides.map((s) => enable('cell/' + s))],
      triggers: [{ used: 'cell/SW', actions: [{ reward: 'heal', at: 'gateSW' }] }, { used: 'cell/NE', actions: [{ reward: 'ammo', at: 'gateNE' }] }],
      // Stragglers can hide behind the stands. Once all four pens are open they cannot hold the party here.
      update(c) {
        if (opened(c) < 4) return;
        mark(c, 'pens/open');
        if (c.remaining() < 3 || since(c, 'pens/open') > 22) c.act({ goto: 'Try the loading door' });
      },
    },
    { id: 'Try the loading door', kind: 'reach', area: 'dock', start: [lines.thanks, cue('dock/light')] },
    passage('Bar the loading door', 'dock', 32, 'Make the place ready', [cue('host/turn'), lines.shut, { reward: 'heal', at: 'dock' }], [
      after(7, men('concourse', 'levy', 3, false)), after(20, men('concourse', 'hookman')), after(28, cue('dock/barred')),
    ], { checkpoint: true }),
    passage('Make the place ready', 'fort', 28, 'Shoot the scoreboard down', [cue('court/sweep'), { reward: 'ammo', at: 'fortNorth' }, { reward: 'heal', at: 'fortSouth' }], [after(12, cue('court/water')), after(22, cue('dock/ram'))]),
    {
      id: 'Shoot the scoreboard down', kind: 'script', area: 'fort', start: [enable('winch'), lines.cable],
      triggers: [after(16, cue('dock/ram'))],
      update(c) {
        // Nobody waits for a party that will not shoot. The door goes and takes the cable with it.
        if (c.elapsed > 26 && !c.used('winch')) host(c).runtime.activate(host(c).mission.props!.findIndex((q) => q.id === 'winch'));
        if (since(c, 'board/drop') > 3 && upright(c)) c.act({ goto: 'Hold behind the scoreboard' });
      },
    },
    // A fixed line. Everything comes from the west, straight at the board, first behind smoke and then behind shields.
    passage('Hold behind the scoreboard', 'fort', 100, 'Catch your breath', [cue('dock/breaks'), { reward: 'heal', at: 'fortNorth' }, men('concourse', 'censer'), men('concourse', 'manAtArms', 2, false)], [
      after(16, men('aisleNW', 'crossbowman', 1, false)), after(28, men('concourse', 'pavise', 2, false), men('concourse', 'levy', 3, false), { reward: 'ammo', at: 'fortSouth' }), after(48, men('concourse', 'spearman', 2, false), men('concourse', 'priest')),
      after(62, men('footNW', 'penitent', 3, false), { reward: 'ammo', at: 'fortNorth' }), after(80, men('concourse', 'knight', 1, false), men('aisleSW', 'levy', 4, false)),
    ], { checkpoint: true }),
    // The hall goes dark one bank at a time, until the only light left is the clock on the board they shot down.
    passage('Catch your breath', 'fort', 30, 'Get up in the seats', [cue('court/quiet'), { reward: 'ammo', at: 'fortNorth' }], [
      after(8, cue('court/ball')), after(16, cue('strahan/dark')), after(20, cue('clock/start')), after(24, cue('lobby/glass'), lines.seats),
    ]),
    { id: 'Get up in the seats', kind: 'reach', area: 'perch', checkpoint: true, start: [cue('strahan/dark'), cue('clock/start'), enable('pins'), { reward: 'ammo', at: 'perch' }, { reward: 'heal', at: 'viewSW' }, night('lobby', 'levy', 4)] },
    // From above and in the dark. They cross the light of the clock to reach the aisles, and the rows below fold under them.
    {
      id: 'Fight from the seats', kind: 'script', area: 'perch', checkpoint: true, start: [cue('strahan/dark'), cue('clock/run'), night('lobby', 'levy', 3)],
      triggers: [
        after(14, night('lobby', 'levy', 4)), after(28, night('footSE', 'hookman', 1), { reward: 'ammo', at: 'perch' }), after(44, night('lobby', 'levy', 4), { reward: 'ammo', at: 'perch' }, { reward: 'heal', at: 'perch' }), after(60, night('lobby', 'levy', 2)),
      ],
      update(c) { extra(c, 16, night('lobby', 'crossbowman', 1)); extra(c, 28, night('lobby', 'spearman', 2)); extra(c, 40, night('lobby', 'knight', 1)); extra(c, 58, night('footNE', 'penitent', 3));
        // The next checkpoint must not catch the whole party on the floor.
        if (c.elapsed < CLOCK || !upright(c)) return;
        for (const a of [cue('strahan/power'), cue('buzzer/zero'), { group: 'night', pose: 'flee' }, enable('pins', false), { goto: 'Carry him to the lockers' }] as Action[]) c.act(a);
      },
    },
    {
      id: 'Carry him to the lockers', kind: 'script', area: 'lockers', checkpoint: true,
      start: [lines.same, { person: 'hurt', kind: 'wounded', at: 'gateSW', hideAt: 'lockers' }, { reward: 'ammo', at: 'lockers' }],
      triggers: [after(5, lines.lockers)],
      update(c) {
        const p = c.nearest('gateSW');
        if (p && !p.carrying && !c.used('hurt') && c.inside('gateSW')) c.act({ person: 'hurt', mode: 'carry', player: p.id });
        if (c.inside('lockers') && c.elapsed > 30) { c.act({ person: 'hurt', mode: 'drop' }); c.act({ goto: 'Reach the scorer’s table' }); }
      },
    },
    { id: 'Reach the scorer’s table', kind: 'reach', area: 'scorer', start: [men('footNW', 'manAtArms', 3), men('footNE', 'penitent', 3), men('aisleSW', 'crossbowman', 1, false), { reward: 'heal', at: 'weights' }, { reward: 'ammo', at: 'weights' }, cue('host/enters')] },
    passage('Hold down the buzzer', 'scorer', 26, 'Walk out the front', [cue('buzzer/on'), lines.buzzer], [
      after(6, men('footSW', 'levy', 5)), after(14, cue('host/listens')), after(22, { group: 'host', pose: 'flee' }, { alert: false }, cue('host/leaves')),
    ]),
    { id: 'Walk out the front', kind: 'reach', area: 'star', start: [cue('front/open')], finish: [cue('front/coats')] },
  ] satisfies Objective[]).map((o): Objective => ({
    ...o,
    update(c) {
      drop(c);
      dusk(c);
      watch(c);
      if (o.id === 'Walk out the front') walk(c, 'star', toStar, 0.5);
      else walk(c, 'shelter', toShelter);
      if ('update' in o) o.update?.(c);
    },
  })),
} satisfies Mission;
