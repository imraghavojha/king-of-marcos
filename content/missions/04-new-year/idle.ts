import type { MissionContext } from '../../../src/sim/mission.ts';
import { unit as U } from '../../../src/sim/state.ts';
import { doing, gesture, type Gesture } from '../../../src/sim/gesture.ts';
import { duo, hushed, idles, tell, telling, type Story } from '../../../src/sim/duo.ts';
import { restless } from '../../../src/sim/pastime.ts';
import { host } from '../06-home-court/host.ts';
import { BLOCKS, east } from './places.ts';

// What the men do whom the players look at longest, while nothing concerns them. The spears at the foot of the seats wait for their turn to go
// into the ring, and they are afraid of it: one sees to his boot, one to a strap, one says a short prayer, one looks at the way out for too
// long, two bet or quarrel in low voices. Nobody sits and nobody sleeps, the first of each file moves least, because he is next, and all of
// them go still when a gate opens. The marshals above them drink and see to their boots. Below, in the passage by the cells, one sits against the wall and sleeps, and the
// bars wake him. Everything stops when the stadium holds its breath, and for good when the ring burns.

const files = BLOCKS.map((_, k) => 'line/' + k),
  marshals = BLOCKS.map((_, k) => 'marshal/' + k),
  WAITING: readonly Gesture[] = ['tend', 'pray', 'stare', 'laces', 'chat', 'stare', 'pray'],
  QUARRELS: readonly Story[] = ['place', 'bet'],
  /** Seconds they hold their breath when somebody is let in. */
  GATE = 5,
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
  const recent = (key: string) => c[key] !== undefined && ctx.tick - c[key] < GATE * 30,
    opens = recent('gate') || recent('r' + (c.round ?? 0)) || [1, 2, 3, 4].some((k) => recent('r1/' + k));
  const men = new Map<string, number[]>();
  for (let i = 0; i < v.count; i++) {
    const name = a.groups[a.group[i]] ?? '';
    if (a.hp[i] > 0 && (name === 'escort' || name.startsWith('line/') || name.startsWith('marshal/'))) men.set(name, [...(men.get(name) ?? []), i]);
  }
  files.forEach((name, k) => {
    const key = 'idle/' + k,
      row = men.get(name) ?? [];
    if (still || opens) hushed(g, name);
    if (duo(g, name)) {
      c[key + '/next'] = time + 90 + Math.floor(200 * dice(k, c[key + '/n'] ?? 0, 1));
      return;
    }
    if (still || opens) return row.forEach((i) => gesture(g, i, null));
    // Between two stories one of them prays, sees to a strap or his boot, has a word with his neighbour. Not the first: he is next.
    const first = Math.min(...row.map((i) => v.id[i]));
    restless(g, [name], east, WAITING, (i) => v.id[i] !== first);
    // Not all seven at once when the players come up.
    if (time < (c[key + '/next'] ??= time + Math.floor(420 * dice(k, 0, 2)))) return;
    const n = c[key + '/n'] ?? 0,
      // Neighbours, and not the one with the standard.
      spears = row.filter((i) => v.unit[i] !== U.bearer && v.id[i] !== first && idles(g, i) && !doing(g, i)).sort((i, j) => v.id[i] - v.id[j]),
      pairs = spears.flatMap((i, m) => (m + 1 < spears.length && Math.hypot(v.x[i] - v.x[spears[m + 1]], v.z[i] - v.z[spears[m + 1]]) < 3 ? [[i, spears[m + 1]]] : []));
    if (!pairs.length) return;
    const [one, other] = pairs[Math.floor(dice(k, n, 3) * pairs.length)];
    // Every file begins with another one, and none has the same twice running.
    const what = QUARRELS[(k + n) % QUARRELS.length];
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
