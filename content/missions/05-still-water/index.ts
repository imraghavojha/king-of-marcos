import type { Mission, MissionContext, Objective, Action, Trigger } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, bearing, start, yaw, below } from './places.ts';
import { lines } from './lines.ts';

// A crew who gets to the boat first can cast off without the keys.
// The padlock gives them away. Taking the hall route keeps the watch quiet.
function earlyLaunch(ctx: MissionContext) {
  if (!ctx.players.some((p) => p.vehicle === 0)) return;
  if (!ctx.counters.keys) {
    ctx.counters.horn = 1;
    ctx.act(cue('patrol/horn'));
    ctx.act({ group: 'curators', pose: 'join' });
  }
  ctx.act({ goto: 'Pass the reeds' });
}
const hull = { vehicle: 'glass', failTo: 'Make for the bank' };
const diver = (group: string, at: keyof typeof areas): Action => ({
  spawn: { unit: 'lantern', at: below(at), group, diver: true, submerged: true, pose: 'guard', fixed: true },
});
function surface(divers: string): Action {
  return { divers, submerged: false };
}
function hear(...actions: Action[]): Trigger {
  return { noise: 8, actions: [cue('watch/answer'), ...actions] };
}
function sail(id: string, area: string, start: Action[], triggers: Trigger[] = []): Objective {
  return { id, kind: 'chase', area, start, triggers, ...hull };
}
// Undisturbed water is a route. Cutting the engine before the watch rounds
// the bend lets the crew keep their guns down. At speed a second boat joins.
function drift(
  id: string,
  area: keyof typeof areas,
  seconds: number,
  next: string,
  start: Action[],
  triggers: Trigger[],
): Objective {
  // A quiet crew never spends the noise branch. Only in those beats
  // can the last physical cue replace the normal deadline.
  const until = triggers.some((t) => t.noise !== undefined)
    ? Math.max(0, ...triggers.map((t) => t.after ?? 0))
    : seconds;
  return {
    id,
    kind: 'script',
    area,
    seconds,
    next,
    start,
    triggers,
    readyEarly: {
      when: (ctx) =>
        ctx.players.some((p) => p.health > 0 && p.vehicle === 0 && Math.hypot(p.velocity[0], p.velocity[2]) < 1.3),
    },
    ...hull,
    update(ctx) {
      if (
        ctx.elapsed >= until &&
        ctx.players.some(
          (p) =>
            p.health &&
            p.vehicle === 0 &&
            Math.hypot(p.position[0] - areas[area].center[0], p.position[2] - areas[area].center[2]) <=
              areas[area].radius &&
            Math.hypot(p.velocity[0], p.velocity[2]) < 1.3,
        )
      )
        ctx.act({ goto: next });
    },
  };
}
export default {
  id: '05-still-water',
  day: 3,
  contingent: 'lantern',
  start,
  yaw,
  areas,
  props: [
    { id: 'rope', at: 'steps', via: 'use', radius: 3, actions: [cue('boat/moored')] },
    { id: 'hood', at: 'lamp', via: 'use', radius: 3, actions: [cue('lamp/snuff')] },
  ],
  setup: [
    enable('rope', false),
    enable('hood', false),
    { weather: 'fog', hour: 7.48 },
    { vehicle: 'glassBoat', tag: 'glass', at: 'boat', yaw: bearing },
    { reward: 'crossbow', at: 'landing' },
    { spawn: { unit: 'lantern', at: 'booth', fixed: true, passive: true } },
  ],
  objectives: [
    passage(
      'Get past the ticket booth',
      'passage',
      34,
      'Follow the wet footprints',
      [cue('lamp/shutters')],
      [
        after(8, cue('lamp/turn')),
        after(14, cue('lamp/shed')),
        hear(men('booth', 'lantern')),
        { after: 14, enter: 'passage', actions: [{ goto: 'Follow the wet footprints' }] },
      ],
      { update: earlyLaunch },
    ),
    // The hall teaches the difference between a reflection and a
    // handprint. Its two lanterns move separately from the patrol.
    passage(
      'Follow the wet footprints',
      'terrace',
      42,
      'Slip behind the display',
      [lines.key, { spawn: { unit: 'lantern', at: 'glassDoor', group: 'curators', pose: 'guard', fixed: true } }],
      [after(8, cue('lamp/turn')), after(22, cue('lamp/pair')), after(32, cue('lamp/shutters'))],
      { update: earlyLaunch },
    ),
    passage(
      'Slip behind the display',
      'lobby',
      34,
      'Take the dock keys',
      [{ group: 'curators', pose: 'work' }],
      [
        after(7, cue('lamp/sweep')),
        after(16, cue('glass/print'), lines.print),
        after(25, { group: 'curators', pose: 'flee' }),
      ],
      {
        update(ctx) {
          earlyLaunch(ctx);
          // The beam runs across the display at shoulder height.
          if (
            !ctx.counters.spotted &&
            ctx.elapsed >= 15 &&
            ctx.elapsed <= 17 &&
            ctx.players.some(
              (p) =>
                p.health &&
                p.stance === 'stand' &&
                Math.hypot(p.position[0] - areas.lobby.center[0], p.position[2] - areas.lobby.center[2]) < 2.6,
            )
          ) {
            ctx.counters.spotted = 1;
            ctx.act(cue('watch/answer'));
            ctx.act({ group: 'curators', pose: 'join' });
          }
        },
      },
    ),
    { id: 'Take the dock keys', kind: 'interact', area: 'exhibit', update: earlyLaunch, finish: [cue('lamp/out')] },
    passage(
      'Follow the lamp downstairs',
      'oldSlip',
      32,
      'Stay below the lights',
      [{ group: 'curators', pose: 'guard' }, cue('lamp/turn')],
      [after(6, cue('glass/drag')), after(18, cue('patrol/port')), after(25, cue('lamp/shed'))],
      {
        update(ctx) {
          ctx.counters.keys = 1;
          earlyLaunch(ctx);
        },
      },
    ),
    passage(
      'Stay below the lights',
      'landing',
      38,
      'Slip the mooring',
      [cue('watch/answer')],
      [
        after(6, cue('lamp/false')),
        after(12, cue('lamp/turn')),
        after(21, cue('glass/print')),
        after(32, cue('lamp/steps')),
      ],
      { update: earlyLaunch },
    ),
    passage(
      'Slip the mooring',
      'landing',
      30,
      'Cast off',
      [cue('boat/knot'), lines.hush],
      [after(4, cue('boat/loose')), after(9, cue('glass/print')), after(14, cue('lamp/out'))],
      { update: earlyLaunch },
    ),
    {
      id: 'Cast off',
      kind: 'script',
      area: 'boat',
      ...hull,
      update(ctx) {
        if (ctx.players.some((p) => p.vehicle === 0)) ctx.act({ goto: 'Pass the reeds' });
      },
    },
    sail(
      'Pass the reeds',
      'reeds',
      [cue('lamp/sweep'), diver('first', 'reeds')],
      [hear(cue('diver/submerge'), { spawn: { at: 'landing', unit: 'crossbowman', group: 'pierBow', fixed: true } })],
    ),
    drift(
      'Let the shadow pass',
      'reeds',
      32,
      'Follow the bubbles',
      [cue('diver/cross'), { group: 'pierBow', pose: 'guard' }],
      [
        after(9, surface('first'), cue('diver/knock')),
        after(18, { divers: 'first', submerged: true }, cue('glass/drag')),
        after(19, cue('bubbles/bow')),
      ],
    ),
    sail('Follow the bubbles', 'ropeLine', [
      lines.boat,
      { vehicle: 'glassBoat', tag: 'watch', at: 'patrol', yaw: bearing },
      { spawn: { unit: 'lantern', at: 'patrol', deck: 'watch', group: 'watch', pose: 'guard', fixed: true } },
      { spawn: { unit: 'crossbowman', at: 'lookout', deck: 'watch', group: 'watch', pose: 'sit', fixed: true } },
      cue('patrol/oars'),
    ]),
    drift(
      'Drift past the patrol',
      'shallows',
      42,
      'Cross the sounding line',
      [cue('patrol/beam'), diver('sounder', 'skiff')],
      [
        hear({ goto: 'Lose the patrol' }),
        after(12, cue('patrol/port')),
        after(24, surface('sounder'), cue('diver/line')),
        after(28, cue('patrol/astern')),
      ],
    ),
    passage(
      'Lose the patrol',
      'shallows',
      48,
      'Cross the sounding line',
      [lines.go, cue('patrol/horn'), { group: 'watch', pose: 'join' }, surface('sounder')],
      [
        after(2, cue('patrol/volley')),
        after(5, { group: 'watch', pose: 'guard' }),
        after(27, cue('patrol/wash')),
        after(30, cue('patrol/astern')),
      ],
      {
        ...hull,
        update(ctx) {
          ctx.counters.horn = 1;
        },
      },
    ),
    sail('Cross the sounding line', 'shadow', [{ divers: 'sounder', submerged: true }, cue('line/slip')]),
    drift(
      'Wait for the last bubbles',
      'vent',
      35,
      'Drift over the spring',
      [cue('vent/rush'), diver('below', 'reflection')],
      [after(12, cue('glass/faces')), after(16, cue('vent/silence'))],
    ),
    { ...sail('Drift over the spring', 'reflection', [cue('lamp/out')]), checkpoint: true },
    {
      id: 'Look through the glass',
      kind: 'script',
      area: 'reflection',
      ...hull,
      start: [cue('glass/sky')],
      triggers: [after(8, lines.reply), after(14, cue('glass/reach'))],
      update(ctx) {
        if (ctx.elapsed > 9 && ctx.players.some((p) => p.vehicle === 0 && p.pitch < -0.5))
          ctx.act({ goto: 'Follow the split' });
        else if (ctx.elapsed >= 17 || !ctx.inside('reflection')) ctx.act({ goto: 'Follow the split' });
      },
    },
    sail(
      'Follow the split',
      'thread',
      [cue('glass/fade'), surface('below')],
      [hear({ spawn: { at: 'steps', unit: 'netter', fixed: true, passive: true } })],
    ),
    drift(
      'Coast into the fog',
      'drift',
      34,
      'Clear the propeller',
      [cue('motor/miss')],
      [after(12, cue('rope/tight')), after(16, lines.jam)],
    ),
    {
      ...drift(
        'Clear the propeller',
        'drift',
        38,
        'Prime the motor',
        [cue('motor/dead'), lines.cut, cue('rope/cut'), diver('shaft', 'drift')],
        [
          after(12, cue('motor/choke')),
          after(20, surface('shaft'), cue('diver/hand')),
          after(28, { divers: 'shaft', submerged: true }, cue('rope/free')),
        ],
      ),
      update(ctx) {
        // A passenger can cut the foul while a friend keeps the helm.
        if (
          !ctx.players.some(
            (p) => p.health && (p.deck === 0 || p.vehicle === 0) && Math.hypot(p.velocity[0], p.velocity[2]) < 1.3,
          )
        )
          return;
        if (ctx.players.some((p) => p.health && p.deck === 0 && ctx.melee(p.id))) {
          ctx.act(cue('rope/free'));
          ctx.act({ divers: 'shaft', submerged: true });
          ctx.act({ goto: 'Prime the motor' });
        } else if (ctx.elapsed >= 38) ctx.act({ goto: 'Prime the motor' });
      },
    },
    drift(
      'Prime the motor',
      'drift',
      26,
      'Take the south channel',
      [cue('motor/choke')],
      [after(12, cue('glass/drag')), after(14, cue('motor/start'))],
    ),
    sail(
      'Take the south channel',
      'branch',
      [cue('vent/boil')],
      [hear(cue('diver/surface'), { spawn: { unit: 'netter', at: 'steps', passive: true, fixed: true } })],
    ),
    sail(
      'Round the island',
      'bend',
      [cue('lamp/false')],
      [hear({ spawn: { unit: 'lantern', at: 'bank', passive: true } })],
    ),
    drift(
      'Pass between the floats',
      'floats',
      42,
      'Slip past the lanterns',
      [cue('net/float'), diver('net', 'chain')],
      [
        after(9, cue('net/rise')),
        after(21, surface('net'), cue('net/knife')),
        after(24, cue('net/fall')),
        hear({ group: 'net', pose: 'join' }),
      ],
    ),
    {
      ...sail(
        'Slip past the lanterns',
        'narrows',
        [cue('lamp/pair')],
        [hear({ alert: true }, { spawn: { unit: 'crossbowman', at: 'bank', group: 'bankBow', fixed: true } })],
      ),
      checkpoint: true,
    },
    drift(
      'Duck under the chain',
      'net',
      36,
      'Beach the boat',
      [cue('chain/taut')],
      [
        after(5, { group: 'bankBow', pose: 'guard' }),
        after(14, cue('chain/dip')),
        after(17, cue('chain/slack')),
        hear(men('steps', 'lantern')),
      ],
    ),
    {
      ...sail('Beach the boat', 'mooring', [cue('lamp/steps')], [hear({ alert: true }, men('steps', 'lantern'))]),
      next: 'Tie off',
    },
    {
      id: 'Make for the bank',
      kind: 'reach',
      area: 'steps',
      start: [cue('glass/leak'), { alert: true }, { reward: 'heal', at: 'steps' }],
      next: 'Put out the lamp',
    },
    {
      id: 'Tie off',
      kind: 'interact',
      area: 'steps',
      start: [enable('rope'), lines.shore],
      update(ctx) {
        // A horn carries to the landing. The shore party was waiting for
        // the watch boat. A crew who slipped by gets the empty pier.
        if (ctx.elapsed <= 1 / 30 && ctx.counters.horn) {
          ctx.act(men('trail', 'spearman', 2));
          ctx.act(men('bank', 'crossbowman'));
        }
      },
    },
    {
      id: 'Put out the lamp',
      kind: 'interact',
      area: 'lamp',
      start: [enable('rope', false), enable('hood'), { spawn: { unit: 'lantern', at: 'bank', passive: true } }],

      update(ctx) {
        if (ctx.counters.horn && ctx.elapsed <= 1 / 30) {
          ctx.act(men('bank', 'netter'));
          ctx.act(men('trail', 'crossbowman'));
          ctx.act(men('bank', 'porter'));
        }
      },
      finish: [enable('hood', false), cue('watch/dark')],
      triggers: [hear({ alert: true }, men('trail', 'netter'))],
      next: 'Reach the tree line',
    },
    {
      id: 'Reach the tree line',
      kind: 'reach',
      area: 'trail',
      triggers: [after(7, { group: 'pursuit', pose: 'flee' })],
      update(ctx) {
        if (ctx.elapsed <= 1 / 30 && ctx.counters.horn) {
          ctx.act({ spawn: { at: 'trail', unit: 'pavise', group: 'pursuit', fixed: true } });
          ctx.act({ spawn: { at: 'trail', unit: 'netter', group: 'pursuit', fixed: true } });
          ctx.act({ spawn: { at: 'trail', unit: 'crossbowman', group: 'pursuit', fixed: true } });
        }
        if (!ctx.players.some((p) => p.health)) ctx.act({ group: 'pursuit', pose: 'flee' });
      },
    },
  ],
} satisfies Mission;
