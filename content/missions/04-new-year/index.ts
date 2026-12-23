import type { Action, Mission } from '../../../src/sim/mission.ts';
import { areas, look, south, start, yaw } from './places.ts';
import { lines } from './lines.ts';

const lamps: Action[] = [
  { signal: 'stadium/floodlights' }, { weather: 'clear', hour: 23.93 },
  { spawn: { at: 'west', unit: 'levy', count: 12, fixed: true, passive: true } },
  { spawn: { at: 'east', unit: 'levy', count: 6, fixed: true, passive: true } },
  { spawn: { at: 'south', unit: 'bearer', count: 3, fixed: true, passive: true } },
  { vehicle: 'pickup', at: 'truck', tag: 'red', yaw: south },
];
export default {
  id: '04-new-year', day: 2, contingent: 'orsola', start, yaw: look, areas,
  setup: [{ weather: 'clear', hour: 23.75 }, { signal: 'stadium/dark' },
    { spawn: { at: 'kiosk', unit: 'dog', fixed: true, passive: true } },
    { spawn: { at: 'shutter', unit: 'levy', count: 3, passive: true } },
    { setProp: 'lists', active: false }],
  props: [
    { id: 'lists', via: 'vehicle', at: 'rail', radius: 5, actions: [{ signal: 'lists/break' }] },
    { id: 'touchOff', phase: 'midnight', via: 'use', at: 'plunger', radius: 2.8, bossIn: 'rack',
      actions: [{ advanceBoss: true }] },
    { id: 'lightFuse', phase: 'midnight', via: 'shot', at: 'fuse', radius: 0.75, bossIn: 'rack',
      actions: [{ advanceBoss: true }] },
  ],
  objectives: [
    { id: 'Slip through the concourse', kind: 'stealth', area: 'breaker', noiseLimit: 8,
      failTo: 'Outrun the hounds', next: 'Restore power',
      triggers: [{ enter: 'fence', actions: [lines.dark] }],
      update(ctx) {
        if (ctx.players.some(p => p.health < 100)) ctx.act({ goto: 'Outrun the hounds' });
      } },
    { id: 'Outrun the hounds', kind: 'reach', area: 'breaker',
      start: [{ alert: true }, { spawn: { at: 'fence', unit: 'dog', count: 2 } },
        { spawn: { at: 'switchAisle', unit: 'falconer', fixed: true } }] },
    { id: 'Restore power', kind: 'interact', area: 'breaker',
      finish: [{ signal: 'stadium/relay' }, { reward: 'heal', at: 'tunnel' }] },
    { id: 'Light the field', kind: 'interact', area: 'bank', checkpoint: true,
      start: [lines.lights], triggers: [{ after: 3, actions: [lines.answer] }], finish: lamps },
    { id: 'Bring out the truck', kind: 'script', area: 'truck', vehicle: 'red', failTo: 'Dodge the charge',
      start: [{ signal: 'stadium/colour' }], triggers: [{ after: 5, actions: [lines.call] }],
      update(ctx) {
        if (ctx.players.some(p => p.vehicle !== null)) ctx.act({ goto: 'Ride the lists' });
        else if (ctx.inside('rail')) ctx.act({ goto: 'Dodge the charge' });
      } },
    { id: 'Ride the lists', kind: 'chase', area: 'lane', vehicle: 'red', checkpoint: true,
      start: [{ setProp: 'lists', active: true }, { spawn: { unit: 'cavalry', contingent: 'household', at: 'lane', yaw, fixed: true, group: 'grey' } }],
      timeout: 35, failTo: 'Dodge the charge', next: 'Turn for the second pass',
      triggers: [{ used: 'lists', actions: [{ signal: 'stadium/cheer' }] }] },
    { id: 'Turn for the second pass', kind: 'chase', area: 'line', vehicle: 'red',
      start: [{ spawn: { unit: 'cavalry', contingent: 'household', at: 'truck', yaw: south, fixed: true, group: 'escort' } }],
      timeout: 36, failTo: 'Dodge the charge', next: 'Reach the fireworks' },
    { id: 'Dodge the charge', kind: 'reach', area: 'line',
      start: [{ spawn: { at: 'saddle', unit: 'cavalry', fixed: true } }, { signal: 'lists/foul' }] },
    { id: 'Reach the fireworks', kind: 'reach', area: 'bench',
      start: [{ setProp: 'lists', active: false }, { signal: 'horse/loose' },
        { reward: 'heal', at: 'bench' }, { reward: 'firework', at: 'bench' }] },
    { id: 'Lure him over fireworks', kind: 'boss', area: 'rack', checkpoint: true,
      start: [{ signal: 'stadium/countdown' }, lines.feet, { spawn: { at: 'saddle', unit: 'boss', boss: 'champion', contingent: 'household' } }],
      phases: [{ id: 'midnight', enter: [{ signal: 'rack/sparks' }], blocked: [{ signal: 'shield/sparks' }],
        finish: [{ weather: 'clear', hour: 0 }, { signal: 'stadium/salvo' }, { blast: 'rack', radius: 7 }] }],
      triggers: [{ after: 2, actions: [lines.fuse] }],
      finish: [{ signal: 'stadium/encore' }] },
  ],
} satisfies Mission;
