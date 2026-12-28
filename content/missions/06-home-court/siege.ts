import type { UnitId } from '../../../src/shared/types.ts';
import { HOLDS } from './army.ts';
import { host, mark, since } from './host.ts';
import { another, came, COMPANY, crew, type Plan } from './people.ts';
import { inHall } from './places.ts';
import { barred } from './ready.ts';
import { cue, up, type C } from './small.ts';

// The hold before the fall (fall.ts, and the crowd in army.ts, are another story and begin with the brake).
// The way to the bridge is half a minute. They have three ways in and try them one after the other, each where he is just then: the ram has split
// a plank, and somebody comes through under the beams while he crosses the court. Then ropes over the stand while he is on the steps. Then
// those who have found the passage he used himself. Whoever is quick has all three under him when he stands at the brake.
type Way = 'door' | 'stands' | 'behind';
/** One hears it this long before anybody is in. */
export const TELL = 2.5;
interface Plank { way: Way; at: number; units: UnitId[]; more: UnitId[] }
export const FIRST: Plank[] = [
  { way: 'door', at: 1, units: ['levy', 'crossbowman', 'manAtArms', 'levy'], more: ['crossbowman', 'manAtArms', 'levy'] },
  // From below only a rope or a bolt reaches the steps, so these bring both.
  { way: 'stands', at: 8, units: ['climber', 'crossbowman', 'climber'], more: ['crossbowman', 'climber', 'climber'] },
  { way: 'behind', at: 15, units: ['crossbowman', 'manAtArms', 'crossbowman', 'levy'], more: ['crossbowman', 'climber', 'crossbowman'] },
];
const ORDER: Way[] = ['door', 'stands', 'behind'];
/** After the three they come when these are nearly beaten, and one has had time to breathe. Whoever needs longer must not have it harder and harder. */
const REACH = 20, PAUSE = 18, LATER = 30, LONG = 60;
/** The pose of somebody who is on his way in, see `send`. */
const MARCH = 8;

/** The door they come in by. Nobody comes through one that has weights or a chain across it: that is for the dark. */
function gate(c: C, way: Way): string {
  // He came in through the weight room himself. With both doors shut there is only the plank left, and that is what he has shut them for.
  const mine = way === 'behind' ? (['weights', 'northGate'] as const) : way === 'stands' ? (['northGate', 'weights'] as const) : [];
  return mine.find((d) => !barred(c, d)) ?? 'dock';
}
/** Theirs, on their feet or on their way in, in the hall. Those at the table count as well: whoever has not beaten them has nine on his hands as soon as they look up. */
function inside(c: C): number {
  const { s } = host(c), a = s.army, v = a.view;
  let many = 0;
  for (let i = 0; i < v.count; i++) {
    const name = a.groups[a.group[i]] ?? '';
    if (a.hp[i] <= 0 || (v.pose[i] && v.pose[i] !== MARCH && name !== 'mess') || name.startsWith('host')) continue;
    const p = inHall([v.x[i], v.y[i], v.z[i]]);
    if (Math.abs(p[0]) < 29 && Math.abs(p[2]) < 36 && p[1] > -7 && p[1] < 13) many++;
  }
  return many;
}
/** Marching in they would first go to the middle of the hall and look round there. Whoever has somebody in front of him does not. */
function runs(c: C) {
  const a = host(c).s.army, v = a.view, close = new Set<string>();
  for (let i = 0; i < v.count; i++) {
    const name = a.groups[a.group[i]] ?? '';
    if (a.hp[i] > 0 && v.pose[i] === MARCH && name.startsWith('siege') && up(c).some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < REACH)) close.add(name);
  }
  for (const group of close) c.act({ group, pose: 'join' });
}
export function siege(c: C) {
  if (c.id !== 'board') return;
  if (c.big !== '') {
    // At the brake the crowd takes over. Recall the siege parties from
    // the hall and cancel those still waiting for room to enter.
    if (mark(c, 'siege/over')) {
      const { acts, army } = host(c).s;
      acts.sends = acts.sends.filter((o) => !o.group.startsWith('siege'));
      for (let i = 0; i < army.view.count; i++)
        if (army.hp[i] > 0 && army.groups[army.group[i]]?.startsWith('siege')) c.retire(army.view.id[i]);
    }
    return;
  }
  mark(c, 'siege');
  const k = c.counters, t = since(c, 'siege'), hits = since(c, 'ram');
  // It has begun in `ready`. Out of a save it begins here.
  if (mark(c, 'ram')) return;
  if (hits > 5 && hits < HOLDS && c.tick % 135 === 0) cue(c, 'dock/ram');
  if (hits > HOLDS && mark(c, 'dock/breaks')) cue(c, 'dock/breaks');
  if (c.tick % 10 === 0) runs(c);
  const n = k['siege/n'] ?? 0, first = FIRST[n], told = since(c, 'siege/told');
  if (told < 0) {
    if (c.tick % 15) return;
    if (first ? t < first.at : t - (k['siege/last'] ?? 0) < (n > 5 ? LATER : PAUSE)) return;
    // Those who are up already are enough.
    if (inside(c) > 2 + 2 * crew(c) + (first ? 3 : 0)) return;
    // Later not while somebody is near the steps, or nobody would ever get up there. For a minute.
    if (!first && up(c).some((p) => { const [x, y, z] = inHall(p.position); return y > 6.6 && Math.abs(x) < 29 && Math.abs(z) < 36; })) { k['siege/up'] = (k['siege/up'] ?? 0) + 15; if (k['siege/up'] < LONG * 30) return; }
    k['siege/told'] = c.tick;
    cue(c, 'siege/' + ORDER[n % 3]);
    return;
  }
  if (told < TELL) return;
  delete k['siege/told'];
  const way = ORDER[n % 3], plan: Plan | null = first ? null : another(c, 'hooks', 'shields', 'smoke'), units = plan ? COMPANY[plan] : first.units;
  k['siege/n'] = n + 1;
  k['siege/last'] = t;
  if (plan) came(c, plan);
  c.act({ send: [...units, ...(first?.more ?? ['levy', 'manAtArms', 'levy'] as UnitId[]).slice(0, crew(c) - 1)], from: gate(c, way), atDoor: true, group: 'siege' + (n % 4), ...(plan && { plan }) });
}
