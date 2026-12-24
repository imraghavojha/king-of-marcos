import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cue, move, on, pressed, up, type C } from '../06-home-court/small.ts';
import { house, LAKE, pocket, POCKETS } from './places.ts';
import { boxOf, COIL } from './house.ts';
import { place, swim } from './quiet.ts';

// What sleeps in the pit. After the first box of air it is no longer where it was. In the second the water moves, and something goes past. From then on
// it goes to noise, as everything on this lake does: legs that kick hard are loud, a knock on the pipe is louder. That knock is what one has been
// following all the time, and while she knocks it lies at the end of the pipe and listens. Once somebody is with her she stops, and it is free.
//
// It never kills. It takes the breath, and lets go. The open lake is four metres above everywhere, so whoever goes straight up has air in time.

/** The far end of the pipe that runs through all three boxes: in front of the first row, where nobody has to go. */
export const MOUTH: Vec3 = house(1.5, -3.4, -12.5);
/** Faster than this and one hears him. At an even pace nobody does. */
const LOUD = 2.9;
/** Metres from which it hears legs, and while it listens at the pipe. Ticks of kicking before it minds. */
const HEARS = 19, LISTENS = 6, MINDS = 12;
/** Seconds a knock keeps it at the pipe: one of hers, and one of theirs. */
const HERS = 5, THEIRS = 11;
/** Seconds from the moment one hears it turn until it can have reached anybody. */
const WARNS = 2;
/** What it leaves of the air, in ticks: enough from the ground to the surface, twice over. And seconds until it does that to anybody again. */
const LEAVES = 150, SATED = 20;
/** Where it goes when there is nothing to hear: over the stage, along the seats, past the first row. */
const ROUND: Vec3[] = [house(0, 0, 9.4), house(6, 0, 1), house(0, 0, -8), house(-6.4, 0, 3)];

const d = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Whoever it is that has hurt him: he hears it, sees where it came from, and never dies of it. */
export function bruise(c: C, p: PlayerState, by: number, least: number, from: Vec3) {
  const amount = Math.min(by, Math.ceil(p.health) - least);
  if (amount <= 0) return;
  p.health -= amount;
  host(c).events.push({ type: 'playerHurt', player: p.id, from: [...from], amount });
}
/** Somebody has knocked. One can hear it as far as she does. */
export function knocked(c: C, seconds: number) { const k = c.counters; k['pit/drawn'] = Math.max(k['pit/drawn'] ?? 0, c.tick + seconds * 30); k['pit/round'] = 2; }
/** The pipe in each of the boxes, for whoever has his head in it. In hers only as long as the grate has nothing to say. */
export function pipes(c: C) {
  POCKETS.forEach((_, i) => {
    on(c, 'pipe' + i, up(c).some((p) => boxOf(p) === i) && c.counters['house/stirs'] !== undefined && c.counters['house/free'] === undefined && !(i === 2 && c.prop('grate')?.active) && (since(c, 'pit/knock') < 0 || since(c, 'pit/knock') > 1.5));
    if (!pressed(c, 'pipe' + i)) return;
    c.counters['pit/knock'] = c.tick;
    cue(c, 'house/pipe');
    knocked(c, THEIRS);
  });
}

/** Where it goes while nothing on the lake above is louder. False: it has nothing to do down here yet, or no longer. */
export function below(c: C): boolean {
  const k = c.counters, crew = up(c);
  if (c.id !== 'house' || since(c, 'dived/down') < 0 || k['house/free'] !== undefined) return false;
  if (crew.some((p) => boxOf(p) >= 0)) mark(c, 'pit/aired');
  if (k['house/stirs'] === undefined) {
    swim(c, COIL, 7);
    if (since(c, 'pit/aired') > 1.4 && d(place(c), COIL) < 2 && mark(c, 'house/stirs')) { cue(c, 'house/stirs'); cue(c, 'deep/turns'); }
    return true;
  }
  const at = place(c), sated = since(c, 'pit/took') >= 0 && since(c, 'pit/took') < SATED, drawn = c.tick < (k['pit/drawn'] ?? 0);
  // ---- Who kicks
  let loud: PlayerState | undefined;
  for (const p of crew) {
    const key = 'pit/loud/' + p.id, kicks = p.under && !p.stunt && Math.hypot(...p.velocity) > LOUD && d(p.position, at) < (drawn ? LISTENS : HEARS);
    k[key] = Math.max(0, Math.min(MINDS * 2, (k[key] ?? 0) + (kicks ? 1 : -1)));
    if (!sated && k[key] >= MINDS && (!loud || d(p.position, at) < d(loud.position, at))) loud = p;
  }
  if (loud) {
    if (k['pit/comes'] === undefined) { k['pit/comes'] = c.tick; cue(c, 'house/comes'); cue(c, 'deep/turns'); }
    k['pit/heard'] = c.tick;
    k['pit/x'] = loud.position[0]; k['pit/z'] = loud.position[2];
  }
  if (k['pit/comes'] !== undefined) {
    const to: Vec3 = [k['pit/x'], LAKE, k['pit/z']], left = swim(c, to, since(c, 'pit/comes') < 0.8 ? 1.2 : 4.4);
    const caught = loud && since(c, 'pit/comes') > WARNS && d(place(c), loud.position) < 1.8 ? loud : undefined;
    if (caught) { takes(c, caught); return true; }
    // Quiet in time: it goes on over the place and has lost him.
    if ((left < 1 && since(c, 'pit/heard') > 0.5) || since(c, 'pit/heard') > 5) { delete k['pit/comes']; cue(c, 'deep/loses'); }
    return true;
  }
  // ---- Past them, once, while they hang under the lid of the second box
  if (crew.some((p) => boxOf(p) === 1)) mark(c, 'pit/second');
  if (since(c, 'pit/second') > 5 && k['house/brush'] === undefined) {
    if (swim(c, pocket(1), 5.5) < 1.2 && mark(c, 'house/brush')) {
      cue(c, 'house/brush'); cue(c, 'house/touch');
      for (const p of crew) if (d(p.position, place(c)) < 3.5 && !p.stunt) { p.velocity[1] += 2; p.velocity[0] += (p.position[0] - pocket(0)[0]) * 0.06; }
    }
    return true;
  }
  // ---- To the pipe, or round and round
  if (drawn) { if (swim(c, MOUTH, 4.4) < 0.5 && mark(c, 'house/listens')) cue(c, 'house/listens'); return true; }
  // It has never hunted her. It brings her air.
  if (since(c, 'say/foot') > 1 && k['house/brings'] === undefined) { if (swim(c, pocket(2), 3) < 1.5 && mark(c, 'house/brings')) cue(c, 'house/brings'); return true; }
  k['pit/round'] ??= 0;
  if (swim(c, ROUND[k['pit/round'] % ROUND.length], 1.9) < 1) k['pit/round'] = (k['pit/round'] + 1) % ROUND.length;
  return true;
}
/** All the air there is, or nearly. Then it lets go of him, and wants nothing for a while. */
function takes(c: C, p: PlayerState) {
  const k = c.counters, at = place(c), far = Math.max(0.3, d(p.position, at));
  k['pit/took'] = c.tick;
  delete k['pit/comes'];
  k['pit/loud/' + p.id] = 0;
  p.air = Math.min(p.air ?? LEAVES, LEAVES);
  bruise(c, p, 8, 15, [at[0], p.position[1], at[2]]);
  p.velocity = [((p.position[0] - at[0]) / far) * 4, 1.5, ((p.position[2] - at[2]) / far) * 4];
  cue(c, 'house/takes'); cue(c, 'house/touch');
  k['pit/round'] = 2;
}
/** For the stage: where its back is, three metres behind its head, so that one sees which way it goes. */
export function trails(c: C) {
  const k = c.counters, at = place(c);
  if (k['house/stirs'] === undefined || !Number.isFinite(at[0])) return;
  k['pit/back/x'] ??= COIL[0]; k['pit/back/z'] ??= COIL[2];
  const x = at[0] - k['pit/back/x'], z = at[2] - k['pit/back/z'], far = Math.hypot(x, z);
  if (far > 3) { k['pit/back/x'] += (x * (far - 3)) / far; k['pit/back/z'] += (z * (far - 3)) / far; }
  if (c.tick % 3 === 0) move(c, 'sleeper', [k['pit/back/x'], LAKE - 2.9, k['pit/back/z']]);
}
export { HERS };
