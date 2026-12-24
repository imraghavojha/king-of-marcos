import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { wound } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, cases, coldLine, eaters, indoors, rack, room, stock } from './places.ts';
import { lines } from './lines.ts';

// The truce, the supper, the man himself, the cook and her van, the net. All memory is in the saved counters.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const alive = (c: C) => c.players.filter((p) => p.health > 0);

// ---- The truce
export const over = (c: C) => c.counters['truce/end'] !== undefined;
/** Somebody has a gun up, has used one, or stands where nobody was asked to stand. */
function breach(c: C) {
  return !host(c).s.weaponsLowered || c.kills > 0 || c.melee() || c.noise > 45 || c.inside('back_rooms') || c.inside('top') || alive(c).some((p) => p.aiming);
}
/** `ours`: we were first. Then they need a second to believe it. */
export function end(c: C, ours: boolean) {
  if (!mark(c, 'truce/end')) return;
  c.act({ weaponsLowered: false });
  c.act({ pace: 'run' });
  c.act(cue(ours ? 'truce/broken' : 'truce/over'));
  c.counters['truce/ours'] = ours ? 1 : 0;
  if (ours) c.act(lines.early);
  else if (c.id === 'supper') c.act(lines.silence);
  for (const group of ['mess', 'hungry', 'tailor']) c.act({ group, pose: 'flee' });
  if (!ours) rise(c);
}
function rise(c: C) {
  if (!mark(c, 'risen')) return;
  for (let i = 0; i < eaters.length; i++) c.act({ group: 'eater' + i, pose: 'join' });
  for (const group of ['door', 'guard', 'roofmen']) c.act({ group, pose: 'join' });
  c.act({ spawn: { unit: 'boss', boss: 'quartermaster', at: room(0, 2.2), group: 'host', contingent: 'redBoar' } });
  c.act({ group: 'host', pose: 'join' });
  c.act({ director: true });
}
export function truce(c: C) {
  if (!over(c)) {
    // Whoever turns his back on an invitation is a stranger again.
    if (alive(c).some((p) => flat(p.position, areas.booth.center) > 150)) {
      c.act(lines.gone);
      c.act({ send: ['cavalry', 'cavalry', 'cavalry'], from: 'cook', group: 'hunt', horn: true, contingent: 'orsola' });
      end(c, false);
    } else if (breach(c)) end(c, true);
    return;
  }
  // The first second belongs to whoever drew first.
  if (since(c, 'truce/end') > 1.3) rise(c);
}

// ---- Supper
/** What he says, and after how many spoons. The room is the clock, and everybody can see it. */
const talk: [spoons: number, line: Action, cue?: string][] = [
  [0, lines.seat, 'ledger/open'], [1, lines.count, 'ledger/tally'], [2, lines.answer], [3, lines.took], [5, lines.terms, 'meal/wrap'], [7, lines.no],
];
export const spoons = (c: C) => c.counters.spoons ?? 0;
export function supper(c: C) {
  if (over(c)) return;
  const { counters } = c;
  // He begins as soon as somebody comes to the table, and he does not wait for ever for anybody to.
  if (counters.sat === undefined) {
    if (c.inside('table') || c.near(areas.table.center, 3.4) || c.elapsed > 9) mark(c, 'sat');
    return;
  }
  const guests = alive(c), far = guests.length && guests.every((p) => flat(p.position, areas.table.center) > 5.5);
  // Walking about makes them nervous. So does somebody at the kitchen, and at the door.
  const pace = (far ? 2.2 : 1) * (guests.some((p) => flat(p.position, areas.pass.center) < 3.2) ? 1.8 : 1);
  counters.patience = (counters.patience ?? 0) + pace / 30;
  if (c.used('bread') && mark(c, 'ate')) {
    counters.patience = Math.max(0, counters.patience - 5);
    c.act(lines.bread);
    c.act(cue('guards/eat'));
  }
  for (const [k, [n, line, signal]] of talk.entries()) if (spoons(c) >= n && counters.patience > 1.2 + n * 5 && !counters['say/' + k] && (!k || counters['say/' + (k - 1)] === 1)) {
    counters['say/' + k] = 1;
    c.act(line);
    if (signal) c.act(cue(signal));
    break;
  }
  const n = Math.min(eaters.length, Math.floor((counters.patience - 3) / 5));
  if (n > spoons(c)) {
    counters.spoons = n;
    c.act({ group: 'eater' + (n - 1), pose: 'guard' });
    c.act(cue('spoon/down'));
  }
  if (counters.patience > 3 + eaters.length * 5 + 4) end(c, false);
}

// ---- The Quartermaster in his stock
export function stores(c: C) {
  const boss = c.boss('quartermaster');
  if (!boss || c.counters.beaten !== undefined) return;
  const g = host(c), a = g.s.army, i = a.view.id.indexOf(boss.id);
  if (i < 0) return;
  const at: Vec3 = [a.view.x[i], a.view.y[i], a.view.z[i]];
  const drop = (key: string, used: boolean, what: Action[], under: Vec3) => {
    if (!used || !mark(c, key)) return;
    for (const x of what) c.act(x);
    c.act(lines.shelf);
    if (flat(at, under) < 3.4) wound(g, i, 190, [0, -4, 0], 'crush');
  };
  drop('fell/cases', c.used('cutBand'), [cases, { collapse: stock.id, panels: [0] }, cue('cases/spill')], areas.spill.center);
  drop('fell/rack', c.used('pullChain') || c.used('shootLatch'), [rack, cue('rack/fall')], areas.beneath.center);
  // He is a man who counts. When he can no longer stand he does that.
  if (a.hp[i] > 0 && a.hp[i] < 90) {
    c.counters['beaten/x'] = at[0];
    c.counters['beaten/z'] = at[2];
    mark(c, 'beaten');
    c.retire(boss.id);
    c.act(cue('host/beaten'));
    c.act(lines.beaten);
    for (let k = 0; k < eaters.length; k++) c.act({ group: 'eater' + k, pose: 'flee' });
  }
}

// ---- The cook
export const free = (c: C) => c.counters['cook/out'] !== undefined;
export function cook(c: C) {
  if (!over(c)) return;
  const h = c.person('cook');
  if (!h) return;
  if (!free(c)) {
    const alone = since(c, 'truce/end') > (alive(c).every((p) => flat(p.position, h.position) > 45) ? 110 : 200);
    if (!c.used('breakerPin') && !alone) return;
    mark(c, 'cook/out');
    c.act(coldLine);
    c.act({ setProp: 'breakerPin', active: false });
    c.act(cue('cooler/open'));
    c.act(alone && !c.used('breakerPin') ? lines.herself : lines.cook1);
    c.act({ person: 'cook', to: 'van', pace: 'run' });
  }
}
/** Out of the walls, whichever way. */
export const outdoors = (c: C) => alive(c).some((p) => !indoors(p.position, 1.2));
/** Her van stands by the road. It is full, and it goes without you. */
export function van(c: C) {
  const v = c.vehicle('van');
  if (!v) return;
  const g = host(c);
  for (const p of g.s.players) if (p.vehicle === v.id) {
    exit(g, p);
    if (mark(c, 'said/van')) c.act(lines.van1);
  }
  if (c.counters['van/go'] === undefined) return;
  if (mark(c, 'van/left')) {
    g.s.people = g.s.people.filter((h) => h.id !== 'cook');
    delete g.s.errands.cook;
    c.act({ throttle: 'van', enabled: true });
    c.act(cue('meal/load'));
  }
  const way: Vec3[] = [[2699, -32, -394], [2724, -32, -394], [2752, -32, -388], [2790, -31.4, -372]];
  let i = c.counters['van/leg'] ?? 0;
  if (i < way.length && flat(v.position, way[i]) < 9) c.counters['van/leg'] = ++i;
  if (!v.health || i >= way.length || since(c, 'van/left') > 30) {
    delete v.route;
    return;
  }
  v.route = [way[i]];
  v.waypoint = 0;
  // Nobody is run over by a cook.
  v.cruise = since(c, 'van/left') > 1.5 && !alive(c).some((p) => flat(p.position, v.position) < 3.6) ? 9 : 0;
  if (!v.cruise) v.speed = 0;
}

/** The camp goes quiet: whoever is out of the way is simply not there any more, the rest walk off. */
export function melt(c: C) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0)) continue;
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], near = Math.min(...alive(c).map((p) => flat(p.position, at)));
    if (near > 26 || (indoors(at) && !alive(c).some((p) => indoors(p.position)))) c.retire(v.id[i]);
  }
  for (const group of new Set(a.groups)) if (group) c.act({ group, pose: 'flee' });
}

// ---- The net. The players can fight it, run or stand still with the bag. It ends when it has them.
const held = (c: C) => c.players.filter((p) => p.netTicks || p.health <= 0).length;
export function net(c: C) {
  const { counters } = c;
  if (counters.caught === undefined) {
    const g = host(c), all = held(c) === c.players.length;
    // Whoever is still loose after a minute has the one from the dark behind him.
    if (c.elapsed > 58) for (const p of g.s.players) if (p.health > 0) p.netTicks = 70;
    if (c.elapsed < 7 || (!all && !(held(c) && c.elapsed > 34) && c.elapsed < 60)) return;
    counters.caught = c.tick;
    c.act({ weaponsLowered: true, allowRaise: false });
    c.act({ director: false });
    for (const group of new Set(g.s.army.groups)) if (group) c.act({ group, pose: 'guard' });
    g.s.missiles.length = 0;
    c.act(cue('film/caught'));
    c.act(lines.bag);
  }
}
