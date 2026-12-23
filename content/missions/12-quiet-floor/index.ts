import type { Action, Mission, MissionContext, Objective } from '../../../src/sim/mission.ts';
import { host } from '../06-home-court/host.ts';
import { areas, start } from './places.ts';
import { lines } from './lines.ts';
import { footsteps, listen } from './acoustics.ts';

const monk = (at: keyof typeof areas, passive = true): Action => ({
  spawn: { unit: 'lantern', at, passive, fixed: true },
});
function listenForSteps(c: MissionContext) {
  if (footsteps(c) > 10) c.act({ goto: 'Cut the bell rope' });
}
function quiet(id: string, area: keyof typeof areas, start: Action[] = []): Objective {
  return { id, kind: 'stealth', area, noiseLimit: 65, failTo: 'Cut the bell rope', start, update: listenForSteps };
}

export default {
  id: '12-quiet-floor', day: 11, start, yaw: 1.55, areas, contingent: 'lantern',
  weapons: ['crossbow', 'knife', 'autoShotgun', 'pistol'],
  setup: [{ weather: 'clear', hour: 22.4 }, monk('gate'), monk('coffee'),
    { reward: 'ammo', at: 'gallery' }, { reward: 'heal', at: 'commons' }],
  props: [
    { id: 'wick/desk', at: 'candles', via: 'use', radius: 3, actions: [{ signal: 'alkek/dark-north' }] },
    { id: 'wick/lab', at: 'lab', via: 'use', radius: 3, actions: [{ signal: 'alkek/dark-south' }] },
    { id: 'silence', at: 'rope', via: 'shot', radius: .85, actions: [{ signal: 'alkek/clapper' }] },
  ],
  objectives: [
    { ...quiet('Enter the library', 'seal', [lines.carpet]),
      triggers: [{ enter: 'gallery', actions: [{ goto: 'Climb past the lifts' }] }],
      update(c) {
        const [x,y,z] = areas.desk.center;
        // Some terrain packs still seal the excavated north wing. Use the
        // other real L2 entrance while that happens, never skip a floor.
        if (c.inside('seal') && host(c).world.groundHeight(x,z,y+.4)>y+1)
          c.act({ goto: 'Enter the theatre stair' });
        listenForSteps(c);
      }, next: 'Pass the desk' },
    { ...quiet('Enter the theatre stair', 'theatreStair', [monk('west')]), next: 'Cross the third floor' },
    quiet('Pass the desk', 'desk'),
    quiet('Climb past the lifts', 'stair'),
    quiet('Cross the third floor', 'commons', [monk('models'), monk('language'),
      { signal: 'alkek/pages' }, { spawn: { unit: 'crossbowman', at: 'screens', passive: true } }]),
    { ...quiet('Take the southeast stair', 'southStair'), checkpoint: true },
    quiet('Cross the study', 'tutoring', [monk('data'), monk('southDoor')]),
    { ...quiet('Slip past the bell', 'northStair'),
      next: 'Find the quiet floor', finish: [{ signal: 'alkek/hands-still' }] },
    // A noisy party can shoot the clapper from the stair, pull the rope out
    // by hand, or let the call finish and fight through the returning column.
    { id: 'Cut the bell rope', kind: 'interact', area: 'bell', timeout: 46, failTo: 'Get past the column',
      next: 'Find the quiet floor',
      start: [{ alert: true }, { signal: 'alkek/bell' }, lines.bell, monk('data', false),
        { spawn: { unit: 'levy', at: 'west', count: 4, contingent: 'pilgrims' } },
        { reward: 'autoShotgun', at: 'stair' }],
      triggers: [
        { used: 'silence', actions: [{ goto: 'Find the quiet floor' }] },
        { after: 14, actions: [{ signal: 'alkek/bell' }, { spawn: { unit: 'hookman', at: 'southDoor', fixed: true } }] },
        { after: 31, actions: [{ signal: 'alkek/bell' }, { spawn: { unit: 'penitent', at: 'stair', count: 2 } }] },
      ], finish: [{ signal: 'alkek/clapper' }] },
    { id: 'Get past the column', kind: 'reach', area: 'northStair',
      start: [{ spawn: { unit: 'censer', at: 'data', fixed: true } },
        { spawn: { unit: 'manAtArms', at: 'tutoring', count: 3 } }, { reward: 'ammo', at: 'bell' }] },
    { id: 'Find the quiet floor', kind: 'reach', area: 'archive',
      start: [{ signal: 'alkek/door-shuts' }, { setProp: 'silence', active: false }, { alert: false }] },
    { id: 'Follow the scratching', kind: 'boss', checkpoint: true, update: listen,
      start: [lines.pen, monk('end'), monk('north'), { reward: 'heal', at: 'archive' }],
      phases: [
        { id: 'alkek/pen', finish: [{ signal: 'alkek/chair' }] },
        { id: 'alkek/chain', enter: [monk('east')] },
        { id: 'alkek/cough', enter: [{ spawn: { at: 'carrel', unit: 'boss', boss: 'archivist', passive: true } }],
          blocked: [{ signal: 'alkek/cough' }] },
      ],
      triggers: [
        { noise: 30, actions: [{ alert: true }, { signal: 'alkek/bell' },
          { spawn: { unit: 'penitent', at: 'hinge', count: 2 } }] },
        { phase: 'alkek/cough', actions: [lines.copy] },
      ], finish: [{ alert: false }, { signal: 'alkek/pen-drops' }] },
    { id: 'Turn the page', kind: 'interact', area: 'page', finish: [{ signal: 'alkek/roll-of-missing' }] },
  ],
} satisfies Mission;
