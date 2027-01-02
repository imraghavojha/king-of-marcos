import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import type { Order } from './bands.ts';
import { finely } from './fine.ts';
import { Ways } from './navigation.ts';
import { shutOn } from './tread.ts';

// A plan gives a man a place, and it is arithmetic: two metres before the hammer, the third behind the shields. Whether one gets there in a straight line nobody had asked. He walked at it,
// met a fire basket or the corner of a house, and after 24 ticks the place where he stood was as good as his own, thirteen metres short of it. So he looks where he goes: as long as the
// straight way is free he takes it, otherwise the one the map knows (one field for all who go to the same square), and between things that stand close on a finer net.
// Whoever finds none says so to his band (Band.cannot), stands, and asks again. What becomes of it is up to the plan.

/** His shoulders, as everywhere in the army. How far he looks ahead, and how close to his place he is there: others stand round him. */
const BODY = 0.28, AHEAD = 5, THERE = 0.8,
  /** Ticks between two looks, until he gives up a corner he walks to, and until he asks again for a way that was not there. */
  LOOKS = 6, LASTS = 60, ASKS = 60,
  /** Ticks on one spot with something in his way: then the map is not fine enough here. */
  STUCK = 10, CLIMB = 0.42, DROP = 0.55,
  /** So near to his place he stays with the others: no way round that is more than twice as long and a bit, and without one he stands as close to it as it goes. */
  CLOSE = 4, LONGER = 3,
  /** Metres of water the map of the ground walks through. */
  DEEP = 0.7;
const flows = new WeakMap<object, Ways>();
/** Can he walk there in a straight line, without a wall, a car, a step too high, an edge or water he would have to swim? At the dam of 7 it led down the bank into the pool, in twenty kilos of iron. */
function free(g: Game, here: Vec3, X: number, Z: number, far = Infinity) {
  const w = g.world, d = Math.hypot(X - here[0], Z - here[2]), m = Math.min(d, far), wet = Math.max(DEEP, w.waterHeight(here[0], here[2]) - here[1]);
  for (let k = 1, n = Math.ceil(m / 0.3), h = here[1]; k <= n; k++) {
    const t = (m * k) / n / (d || 1), u = here[0] + (X - here[0]) * t, v = here[2] + (Z - here[2]) * t, floor = w.groundHeight(u, v, h + CLIMB);
    if (floor - h > CLIMB || h - floor > DROP || w.waterHeight(u, v) - floor > wet) return false;
    h = floor;
  }
  return shutOn(g, here, [X, here[1], Z], m, BODY) === undefined;
}
/** The square of the map he means, or the nearest one as good as his place. -1: the map does not know it. */
function square(land: Game['land'], x: number, y: number, z: number) {
  let best = land.at(x, y, z, 0.6), least = 1.6;
  if (best < 0) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
    const k = land.at(x + u, y, z + v, 0.6), d = k < 0 ? 9 : Math.hypot(land.x[k] - x, land.z[k] - z);
    if (d < least) { least = d; best = k; }
  }
  return best;
}
const saidSo = (g: Game, i: number) => g.s.bands.find((o) => o.id === g.s.army.band[i]);
/** 'straight': nothing in the way. 'round': to wayX and wayZ first. 'nowhere': there is no way from here, and he stands. Whoever has none close to his place keeps trying it straight. His band knows of both. */
export function onHisWay(g: Game, i: number, place: Order): 'straight' | 'round' | 'nowhere' {
  const a = g.s.army, b = a.view, w = g.world, t = g.s.time, here: Vec3 = [b.x[i], b.y[i], b.z[i]], [x, y, z] = here,
    far = Math.hypot(place.x - x, place.z - z), band = saidSo(g, i), lost = band?.lost?.[i];
  const open = () => { a.detour[i] = 0; if (lost !== undefined) delete band!.lost![i]; return 'straight' as const; };
  if (far < THERE || !(w.boxes.length || w.lot)) return open();
  const none = far < CLOSE ? ('straight' as const) : ('nowhere' as const);
  if (lost !== undefined && lost > t) return none;
  const nowhere = () => { a.detour[i] = 0; if (band) (band.lost ??= {})[i] = t + ASKS; return none; }, stuck = a.jam[i] >= STUCK;
  if (a.detour[i] && !stuck && (a.wayX[i] - x) ** 2 + (a.wayZ[i] - z) ** 2 > 0.06) {
    a.detour[i]--;
    if ((t + i) % LOOKS) return 'round';
  } else if (!a.detour[i] && !a.jam[i] && (t + i) % LOOKS) return 'straight';
  // The last bit before the place is his neighbours' business.
  if (!stuck && free(g, here, place.x, place.z, Math.min(AHEAD, far - THERE / 2))) return open();
  const { land } = g, Y = w.groundHeight(place.x, place.z, y + 1.2), goal = land ? square(land, place.x, Y, place.z) : 0;
  let to: [number, number] | undefined;
  if (goal >= 0) {
    let own = flows.get(g.crowd);
    if (!own) flows.set(g.crowd, (own = new Ways(4)));
    const f = own.flows[a.band[i] & 3];
    if (land) f.update(w, land.x[goal], land.y[goal], land.z[goal]);
    else f.update(w, place.x, Y, place.z);
    const on = f.next(x, z, w, y), long = far < CLOSE && on >= 0 && f.cost[on] > far * 2 + LONGER;
    if (long) return nowhere();
    if (!stuck) for (let k = on, n = 0; k >= 0 && n < AHEAD; k = f.parent[k], n++) {
      if (!free(g, here, f.tx(k), f.tz(k))) break;
      to = [f.tx(k), f.tz(k)];
      if (!f.cost[k]) break;
    }
    if (!to && land) to = finely(g, here, BODY, (u, h, v) => {
      const k = land.at(u, h, v, 0.91);
      return k >= 0 && f.cost[k] >= 0 && Math.hypot(land.x[k] - u, land.z[k] - v) < 0.36 ? f.cost[k] + Math.abs(land.x[k] - u) + Math.abs(land.z[k] - v) : undefined;
    });
  } else {
    // The map has no such place: the crown of a dam that will break, the deck of something that drives. Its nearest square may lie on the other side of the water.
    // So he feels his way towards it, and that has to bring him nearer.
    to = finely(g, here, BODY, (u, _, v) => 5 * Math.hypot(u - place.x, v - place.z));
    if (to && Math.hypot(to[0] - place.x, to[1] - place.z) > far - 0.3) to = undefined;
  }
  if (!to) return nowhere();
  if (lost !== undefined) delete band!.lost![i];
  [a.wayX[i], a.wayZ[i]] = to;
  a.detour[i] = LASTS;
  if (stuck) a.jam[i] = 0;
  return 'round';
}
