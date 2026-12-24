import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { walk } from '../06-home-court/walkers.ts';
import { inside } from '../../../src/sim/region.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { areas, DOME, held, RETURN, SILL, structures, toSnow } from './places.ts';
import { flat, say } from './trial.ts';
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

/**
 * Whoever ran after them stops here. It is a court: those who are in already go down on their knees and wait for him to
 * finish, the others stay outside the door. Hurt one, and he gets up.
 */
export function hold(c: C) {
  if (c.id !== 'court') return;
  const g = host(c), a = g.s.army;
  for (const e of g.events) if (e.type === 'soldierHit' && inside(areas.court, ...e.position) && !a.boss[a.view.id.indexOf(e.soldier)]) c.counters['court/hit'] = c.tick;
  if (since(c, 'court/hit') > 12) delete c.counters['court/hit'];
  if (c.tick % 10) return;
  const v = a.view, up = c.players.filter((p) => p.health > 0);
  if (!up.length || !up.every((p) => inside(areas.court, ...p.position))) return;
  const free = (i: number) => { for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.abs(v.x[j] - v.x[i]) < 0.6 && Math.abs(v.z[j] - v.z[i]) < 0.6 && Math.abs(v.y[j] - v.y[i]) < 1.5) return false; return true; };
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || a.boss[i] || v.engine[i] || a.stun[i] || a.climb[i]) continue;
    const within = inside(areas.court, v.x[i], v.y[i], v.z[i]);
    if (!v.pose[i] && !a.wind[i] && (within || flat([v.x[i], 0, v.z[i]], DOME) < 45) && since(c, 'court/hit') === -1 && free(i)) { pose(g, i, within ? 'patrol' : 'guard'); a.steady[i] = c.tick + 90; }
    if (within && v.pose[i] === 8) v.anim[i] = anim.kneel;
  }
}
/** It is over, and everybody who is left knows it. */
export function peace(c: C) {
  if (c.tick % 10) return;
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.boss[i] && !v.engine[i]) { pose(g, i, 'guard'); [a.steady[i], a.calm[i]] = [4e9, 1]; }
  g.s.missiles = g.s.missiles.filter((m) => !m.enemy);
}

/** Ten of them walk out through the hall. The others are behind them. */
export function out(c: C) {
  if (!opened(c)) return;
  const t = since(c, 'opened');
  if (t > 1.2) say(c, 'over', lines.over);
  if (t > 2.6) say(c, 'no', lines.no);
  if (t > 1.6) walk(c, 'snow', toSnow, 0.8);
}

/** Seconds from the first name until she reaches for the bulb, until the whole string is lit, and until it is over. */
const BULB = 12.6, STRING = 14.2, OVER = 17;
/** She reads them out herself. People answer. One name gets no answer. */
export function reading(c: C) {
  const h = c.person('okafor');
  if (c.counters.reading === undefined) {
    // She begins when somebody has come out to hear it. If nobody does, or something keeps her, the list is read all the same.
    const table = RETURN[RETURN.length - 1], ready = h && flat(h.position, table) < 1.6 && c.near(table, 13) && !c.inside('court');
    if (c.elapsed < 4 || (!ready && c.elapsed < 45 && c.counters.asks === undefined)) return;
    if (mark(c, 'asks') && ready) c.act(lines.page);
    if (since(c, 'asks') < 2.4) return;
    mark(c, 'reading');
    c.act({ signal: 'film/names' });
    c.act({ signal: 'names/read' });
  }
  const t = since(c, 'reading');
  lines.reading.forEach(([at, line], i) => { if (t >= at) say(c, 'name' + i, line); });
  if (t >= BULB && mark(c, 'names/bulb')) c.act({ signal: 'names/bulb' });
  if (t >= STRING && mark(c, 'string')) c.act({ signal: 'freed/square' });
}
export const read = (c: C) => since(c, 'reading') > OVER;
