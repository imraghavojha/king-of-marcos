import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { walk } from '../06-home-court/walkers.ts';
import { held, SILL, structures, toSnow } from './places.ts';
import { say } from './trial.ts';
import { lines } from './lines.ts';

// The court, and who waits behind its wooden door. All memory is in the saved counters.
type C = MissionContext;

/** The waiting room is open: somebody opened the door, or there is no door any more, or somebody stands inside. */
export function door(c: C) {
  if (c.counters.opened !== undefined) return;
  const { world } = host(c), base = world.panelBase(structures[0].id);
  const broken = base !== undefined && [0, 1, 3, 4, 5].some((k) => world.hp[base + k] <= 0);
  if (!c.used('waiting') && !broken && !c.inside('waiting')) return;
  mark(c, 'opened');
  if (base !== undefined && world.hp[base] > 0) c.act({ collapse: structures[0].id, panels: [0] });
  c.act({ signal: 'court/door' });
  held.forEach((_, i) => c.act({ person: 'held' + i, mode: 'hide' }));
  c.act({ checkpoint: true });
}
export const opened = (c: C) => c.counters.opened !== undefined;

/** They knock, and stop, and knock again, louder when somebody is near. */
export function knock(c: C) {
  if (opened(c) || c.tick % 30) return;
  const near = c.near(SILL, 24), age = since(c, 'knock');
  if (age >= 0 && age < (near ? 5 : 11)) return;
  c.counters.knock = c.tick;
  c.act({ signal: near ? 'court/knock' : 'court/knocks' });
  if (near && c.near(SILL, 12)) say(c, 'knock', lines.knock);
}

/** Ten of them walk out through the hall. The others are behind them. */
export function out(c: C) {
  if (!opened(c)) return;
  const t = since(c, 'opened');
  if (t > 1.2) say(c, 'over', lines.over);
  if (t > 2.6) say(c, 'no', lines.no);
  if (t > 1.6) walk(c, 'snow', toSnow, 0.8);
}
