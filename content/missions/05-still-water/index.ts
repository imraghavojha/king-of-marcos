import type { Mission, Objective, Action } from '../../../src/sim/mission.ts';
import { areas, bearing, start, yaw } from './places.ts';
import { lines } from './lines.ts';

// A crossbow carries seven metres. A wake carries twice the boat's speed.
// Each watch hears only its own stretch. Easing off buys silence again.
function crossing(id: string, area: keyof typeof areas, loud: Action[], start: Action[] = []): Objective {
  return { id, kind: 'chase', area, start, vehicle: 'glass', failTo: 'Make for the bank',
    triggers: [{ noise: 8, actions: [{ signal: 'watch/answer' }, ...loud] }] };
}
export default {
  id: '05-still-water', day: 3, contingent: 'lantern', start, yaw, areas,
  setup: [{ weather: 'fog', hour: 7.48 }, { vehicle: 'glassBoat', tag: 'glass', at: 'boat', yaw: bearing },
    { reward: 'crossbow', at: 'landing' }, { spawn: { unit: 'lantern', at: 'booth', fixed: true, passive: true } }],
  objectives: [
    { id: 'Cast off', kind: 'script', area: 'boat', vehicle: 'glass', failTo: 'Make for the bank',
      triggers: [{ enter: 'landing', actions: [lines.hush] }],
      update(ctx) {
        if (ctx.players.some(p => p.vehicle !== null)) ctx.act({ goto: 'Pass the reeds' });
      } },
    crossing('Pass the reeds', 'reeds', [{ signal: 'diver/submerge' },
      { spawn: { unit: 'crossbowman', at: 'landing', fixed: true } }], [{ signal: 'lamp/sweep' }]),
    crossing('Follow the bubbles', 'shallows', [{ signal: 'diver/knock' }, { spawn: { unit: 'lantern', at: 'lamp', passive: true } }],
      [{ signal: 'diver/cross' }]),
    { id: 'Drift over the spring', kind: 'chase', vehicle: 'glass', area: 'reflection',
      checkpoint: true, failTo: 'Make for the bank', start: [{ signal: 'lamp/out' }] },
    { id: 'Look through the glass', kind: 'script', area: 'reflection', vehicle: 'glass',
      failTo: 'Make for the bank', start: [{ signal: 'glass/sky' }, lines.glass],
      triggers: [{ after: 8, actions: [lines.reply] }],
      update(ctx) {
        if (ctx.elapsed > 3 && ctx.players.some(p => p.vehicle !== null && p.pitch < -0.5))
          ctx.act({ goto: 'Follow the split' });
        else if (ctx.elapsed >= 17 || !ctx.inside('reflection')) ctx.act({ goto: 'Follow the split' });
      } },
    crossing('Follow the split', 'branch', [{ signal: 'diver/surface' },
      { spawn: { unit: 'netter', at: 'steps', fixed: true, passive: true } }], [{ signal: 'glass/fade' }]),
    crossing('Round the island', 'bend', [{ spawn: { unit: 'lantern', at: 'bank', passive: true } }],
      [{ signal: 'diver/hand' }]),
    { ...crossing('Slip past the lanterns', 'narrows', [
      { alert: true }, { spawn: { unit: 'crossbowman', at: 'bank', fixed: true } },
    ], [{ signal: 'lamp/pair' }]), checkpoint: true },
    { id: 'Beach the boat', kind: 'chase', area: 'mooring', vehicle: 'glass', failTo: 'Make for the bank',
      triggers: [{ noise: 8, actions: [{ alert: true }, { spawn: { unit: 'lantern', at: 'steps' } }] }],
      next: 'Tie off' },
    { id: 'Make for the bank', kind: 'reach', area: 'steps',
      start: [{ signal: 'glass/leak' }, { alert: true }, { reward: 'heal', at: 'steps' }],
      next: 'Put out the lamp' },
    { id: 'Tie off', kind: 'interact', area: 'steps', start: [lines.shore] },
    { id: 'Put out the lamp', kind: 'interact', area: 'lamp',
      start: [{ spawn: { unit: 'lantern', at: 'bank', passive: true } }],
      triggers: [{ noise: 8, actions: [{ alert: true }, { spawn: { at: 'trail', unit: 'netter', fixed: true } }] }],
      finish: [{ signal: 'watch/dark' }] },
  ],
} satisfies Mission;
