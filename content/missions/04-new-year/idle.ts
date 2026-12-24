import type { MissionContext } from '../../../src/sim/mission.ts';
import { unit as U } from '../../../src/sim/state.ts';
import { doing, gesture, type Gesture } from '../../../src/sim/gesture.ts';
import { duo, hushed, idles, STORIES, tell, telling } from '../../../src/sim/duo.ts';
import { restless } from '../../../src/sim/pastime.ts';
import { host } from '../06-home-court/host.ts';
import { BLOCKS, east } from './places.ts';

// What the men do whom the players look at longest, while nothing concerns them. The spears at the foot of the seats have stood there since
// noon: they bet on the players, quarrel over the place with the better view, and one of them always sleeps on his spear until somebody kicks
// him. The marshals above them drink and see to their boots. Below, in the passage by the cells, one sits against the wall and sleeps, and the
// bars wake him. Everything stops when the stadium holds its breath, and for good when the ring burns.

const files = BLOCKS.map((_, k) => 'line/' + k),
  marshals = BLOCKS.map((_, k) => 'marshal/' + k),
  SMALL: readonly Gesture[] = ['drink', 'laces', 'tend'],
  BELOW: readonly Gesture[] = ['nap', 'drink', 'nap', 'tend'];

/** 0 to 1, own to a group and its n-th turn. */
function dice(k: number, n: number, salt: number) {
  let h = Math.imul(k + 17, 0x9e3779b1) ^ Math.imul(n + 5, 0x85ebca6b) ^ Math.imul(salt + 3, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export function idle(ctx: MissionContext) {
  const g = host(ctx),
    c = ctx.counters,
    { army: a, time } = g.s,
    v = a.view;
  if (c['ring/burns'] !== undefined && c['idle/over'] !== undefined) return;
  const still = (c.hush ?? 0) > ctx.tick || c['ring/burns'] !== undefined;
  if (c['ring/burns'] !== undefined) c['idle/over'] = ctx.tick;
  const men = new Map<string, number[]>();
  for (let i = 0; i < v.count; i++) {
    const name = a.groups[a.group[i]] ?? '';
    if (a.hp[i] > 0 && (name === 'escort' || name.startsWith('line/') || name.startsWith('marshal/'))) men.set(name, [...(men.get(name) ?? []), i]);
  }
  files.forEach((name, k) => {
    const key = 'idle/' + k,
      row = men.get(name) ?? [];
    if (still) hushed(g, name);
    if (duo(g, name)) {
      c[key + '/next'] = time + 90 + Math.floor(200 * dice(k, c[key + '/n'] ?? 0, 1));
      return;
    }
    if (still) return row.forEach((i) => gesture(g, i, null));
    // Between two stories one of them shifts, has a word with his neighbour, sees to his boot.
    restless(g, [name], east);
    // Not all seven at once when the players come up.
    if (time < (c[key + '/next'] ??= time + Math.floor(420 * dice(k, 0, 2)))) return;
    const n = c[key + '/n'] ?? 0,
      // Neighbours, and not the one with the standard.
      spears = row.filter((i) => v.unit[i] !== U.bearer && idles(g, i) && !doing(g, i)).sort((i, j) => v.id[i] - v.id[j]),
      pairs = spears.flatMap((i, m) => (m + 1 < spears.length && Math.hypot(v.x[i] - v.x[spears[m + 1]], v.z[i] - v.z[spears[m + 1]]) < 3 ? [[i, spears[m + 1]]] : []));
    if (!pairs.length) return;
    let [one, other] = pairs[Math.floor(dice(k, n, 3) * pairs.length)];
    // Every file begins with another one, and none has the same twice running.
    const what = STORIES[(k + n) % STORIES.length];
    if (what === 'kick' && v.unit[one] !== U.spearman) [one, other] = [other, one];
    if (tell(g, name, what, one, other, east)) c[key + '/n'] = n + 1;
  });
  // Everybody for himself.
  const alone = (i: number, key: string, k: number, list: readonly Gesture[]) => {
    if (still) return void gesture(g, i, null);
    const n = c[key + '/n'] ?? 0;
    if (time < (c[key + '/next'] ??= time + Math.floor(300 * dice(k, 0, 4))) || doing(g, i)) return;
    // The third of them below sits already.
    if (!idles(g, i) && !(v.pose[i] === 1 && a.hp[i] >= a.max[i] && a.wits[i] < 25)) return;
    const until = time + 240 + Math.floor(300 * dice(k, n, 5));
    if (!gesture(g, i, list[(k + n) % list.length], { until })) return;
    c[key + '/n'] = n + 1;
    c[key + '/next'] = until + 120 + Math.floor(240 * dice(k, n, 6));
  };
  marshals.forEach((name, k) => men.get(name)?.forEach((i, m) => alone(i, `idle/m${k}${m}`, k * 2 + m, SMALL)));
  // Whoever rattles the bars wakes the one who sleeps beside them. He sits up, looks, and has something else to do.
  const rattled = g.events.some((e) => e.type === 'mission' && e.phase === 'bars/rattle');
  men.get('escort')?.forEach((i, m) => {
    if (rattled && doing(g, i)?.does === 'nap') gesture(g, i, null);
    alone(i, 'idle/e' + m, m, BELOW);
  });
}
export const storyOf = (ctx: MissionContext, k: number) => telling(host(ctx), files[k]);
