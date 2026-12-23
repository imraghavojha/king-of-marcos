import type { Mission, Action } from '../../../src/sim/mission.ts';
import { areas, facing, start, uphill, west } from './places.ts';
import { lines } from './lines.ts';

const blockade: Action[] = [
  { spawn: { at: 'pikes', unit: 'spearman', count: 3, yaw: facing, group: 'pikes', passive: true } },
  { spawn: { at: 'wall', unit: 'manAtArms', count: 12, yaw: facing, group: 'wall', passive: true } },
  { spawn: { at: 'gap', unit: 'manAtArms', count: 5, yaw: facing, group: 'wall', passive: true } },
  { spawn: { at: 'flag', unit: 'bearer', yaw: facing, group: 'flag', fixed: true, passive: true } },
  { setProp: 'tollCart', active: true },
];
export default {
  id: '02-toll-road', day: 1, contingent: 'household', start, yaw: west, areas,
  setup: [{ weather: 'rain', hour: 16.2 }, { setProp: 'axlePin', active: false }, { setProp: 'tollCart', active: false },
    { vehicle: 'pickup', at: 'truck', yaw: uphill, tag: 'truck' }],
  props: [
    { id: 'axlePin', at: 'fuse', via: 'shot', radius: 0.65, actions: [{ blast: 'axle', radius: 6 }] },
    { id: 'tollCart', at: 'cart', via: 'vehicle', radius: 5, actions: [{ signal: 'toll/broken' }] },
  ],
  objectives: [
    { id: 'Get under the bridge', kind: 'reach', area: 'eastPier',
      start: [{ spawn: { at: 'paint', unit: 'levy', count: 5 } }],
      triggers: [{ enter: 'paint', actions: [{ spawn: { at: 'axle', unit: 'spearman', count: 2 } },
        { spawn: { at: 'island', unit: 'crossbowman', fixed: true } }] }] },
    { id: 'Stop the ram', kind: 'clear', group: 'ram',
      start: [lines.wheels, { setProp: 'axlePin', active: true }, { spawn: { at: 'axle', unit: 'ram', contingent: 'guild', group: 'ram', yaw: -west } },
        { spawn: { at: 'island', unit: 'manAtArms', count: 4 } }],
      finish: [{ setProp: 'axlePin', active: false }, { reward: 'leverAction', at: 'island' }] },
    { id: 'Cross under the span', kind: 'reach', area: 'island', checkpoint: true,
      start: [{ reward: 'heal', at: 'island' }],
      finish: [{ spawn: { at: 'shoulder', unit: 'spearman', count: 2 } },
        { spawn: { at: 'cut', unit: 'levy', count: 6 } }] },
    { id: 'Climb the embankment', kind: 'reach', area: 'shoulder' },
    { id: 'Take the pickup', kind: 'script', area: 'truck', vehicle: 'truck', failTo: 'Climb onto the freeway',
      start: [lines.keys, ...blockade],
      update(ctx) {
        if (ctx.players.some(p => p.vehicle !== null)) ctx.act({ goto: 'Drive onto the bridge' });
        else if (ctx.inside('stop')) ctx.act({ goto: 'Flank the shields' });
      } },
    { id: 'Drive onto the bridge', kind: 'chase', vehicle: 'truck', area: 'stop',
      checkpoint: true, timeout: 65, failTo: 'Climb onto the freeway', next: 'Break the toll line' },
    { id: 'Climb onto the freeway', kind: 'reach', area: 'stop', next: 'Flank the shields' },
    { id: 'Break the toll line', kind: 'script', area: 'cart', vehicle: 'truck', failTo: 'Abandon the pickup',
      start: [lines.brake, { signal: 'spears/set' }],
      triggers: [
        { used: 'tollCart', actions: [{ goto: 'Open the northbound lanes' }] },
        { cleared: 'flag', actions: [{ goto: 'Open the northbound lanes' }] },
        { after: 3, actions: [{ alert: true }] },
        { after: 12, actions: [{ spawn: { at: 'flag', unit: 'crossbowman', fixed: true } }] },
      ],
      update(ctx) {
        if (!ctx.used('tollCart') && ctx.remaining('flag') && !ctx.players.some(p => p.vehicle !== null))
          ctx.act({ goto: 'Flank the shields' });
      } },
    { id: 'Abandon the pickup', kind: 'reach', area: 'wall', start: [lines.wreck] },
    { id: 'Flank the shields', kind: 'clear', group: 'flag',
      start: [{ alert: true }, { reward: 'ammo', at: 'stop' }],
      triggers: [{ used: 'tollCart', actions: [{ goto: 'Open the northbound lanes' }] },
        { enter: 'flag', actions: [{ goto: 'Open the northbound lanes' }] }] },
    { id: 'Open the northbound lanes', kind: 'reach', area: 'open',
      start: [{ signal: 'toll/retreat' }], finish: [{ signal: 'traffic/north' }] },
  ],
} satisfies Mission;
