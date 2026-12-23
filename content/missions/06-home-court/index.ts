import type { Action, Mission, MissionContext, Objective } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, building, gates, scoreboard, start, toShelter, toStar, westSeats } from './places.ts';
import { walk } from './walkers.ts';
import { lines } from './lines.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from './host.ts';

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

const climb = (id: string, begin: Action[]): Objective => ({
  id, kind: 'script', area: id === 'Cross the lobby' ? 'viewNE' : 'viewSW', next: 'Watch the roll call', start: begin,
  update(c) { if (upstairs(c)) c.act({ goto: 'Watch the roll call' }); },
});

export default {
  id: '06-home-court', day: 4, contingent: 'pilgrims', start, yaw: Math.PI / 2, areas,
  setup: [
    { weather: 'overcast', hour: 15.2 },
    { spawn: { at: 'front', unit: 'levy', count: 3, pose: 'guard', group: 'porch' } },
    { spawn: { at: 'guardSouth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true } },
    { spawn: { at: 'guardNorth', unit: 'crossbowman', pose: 'guard', group: 'towers', fixed: true } },
    { spawn: { at: 'court', unit: 'levy', count: 8, pose: 'eat', group: 'mess', fixed: true } },
    { spawn: { at: 'scorer', unit: 'priest', pose: 'work', group: 'mess', fixed: true } },
    { spawn: { at: 'yard', unit: 'levy', count: 320, yaw: -Math.PI / 2, pose: 'guard', group: 'host', fixed: true } },
    ...sides.map((s): Action => ({ person: held[s], kind: s === 'SW' ? 'wounded' : 'prisoner', at: ('cell' + s) as keyof typeof areas, hideAt: 'shelter' })),
    ...others.map((o): Action => ({ person: o.id, kind: 'prisoner', at: o.at, hideAt: 'shelter' })),
    ...sides.map((s) => enable('cell/' + s, false)),
    enable('pins', false), enable('winch', false),
  ],
  props: [
    ...sides.map((s) => ({
      id: 'cell/' + s, at: 'gate' + s, via: 'use' as const, radius: 2.4,
      actions: [{ collapse: building, panels: [gates[s]] }, { person: held[s], mode: 'hide' as const }, ...others.filter((o) => o.pen === s).map((o): Action => ({ person: o.id, mode: 'hide' })), ...answer[s]],
    })),
    { id: 'pins', at: 'footSW', via: 'use', radius: 3, actions: [{ collapse: building, panels: westSeats }, cue('seats/drop')] },
    { id: 'winch', at: 'display', via: 'shot', radius: 2.6, actions: [{ collapse: building, panels: [scoreboard] }, cue('board/fall')] },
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
    passage('Make the place ready', 'court', 48, 'Hold the west side', [cue('court/sweep'), enable('pins'), enable('winch'), { reward: 'ammo', at: 'scorer' }, { reward: 'heal', at: 'footSE' }], [
      after(12, lines.pins), after(26, cue('court/water')), after(40, cue('dock/ram')),
    ]),
    // West: a smoke screen walks a shield wall under the scoreboard, then onto seats that fold.
    passage('Hold the west side', 'court', 84, 'Catch your breath', [cue('dock/breaks'), { reward: 'heal', at: 'footSW' }, { reward: 'ammo', at: 'footSW' }, men('concourse', 'censer'), men('concourse', 'manAtArms', 2, false)], [
      after(18, men('aisleNW', 'crossbowman', 1, false)), after(34, { reward: 'ammo', at: 'scorer' }), after(32, men('aisleSW', 'levy', 3), men('aisleNW', 'levy', 3)), after(52, men('concourse', 'spearman', 2, false), men('concourse', 'priest'), { reward: 'ammo', at: 'scorer' }),
      after(68, men('footNW', 'penitent', 2, false)),
    ], { checkpoint: true }),
    passage('Catch your breath', 'scorer', 34, 'Hold the lobby side', [cue('court/quiet'), { reward: 'heal', at: 'scorer' }, { reward: 'ammo', at: 'footSE' }, { reward: 'ammo', at: 'scorer' }], [
      after(10, cue('court/ball')), after(28, cue('lobby/glass')),
    ]),
    // East: the threat comes from above and below at once, with hooks to pull anyone off the seats.
    passage('Hold the lobby side', 'eastLine', 80, 'Carry him to the lockers', [{ reward: 'heal', at: 'footSW' }, { reward: 'ammo', at: 'scorer' }, men('aisleNE', 'climber', 3, false)], [
      after(18, men('lobby', 'levy', 5, false)), after(36, men('footSE', 'hookman', 2), men('footNE', 'netter'), { reward: 'ammo', at: 'scorer' }), after(54, men('lobby', 'knight', 1, false), { reward: 'heal', at: 'footSE' }),
      after(66, men('aisleNE', 'penitent', 3)),
    ], { checkpoint: true }),
    {
      id: 'Carry him to the lockers', kind: 'script', area: 'lockers', checkpoint: true,
      start: [lines.lockers, { person: 'hurt', kind: 'wounded', at: 'gateSW', hideAt: 'lockers' }, { reward: 'ammo', at: 'lockers' }],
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
      if (o.id === 'Walk out the front') walk(c, 'star', toStar, 0.5);
      else walk(c, 'shelter', toShelter);
      if ('update' in o) o.update?.(c);
    },
  })),
} satisfies Mission;
