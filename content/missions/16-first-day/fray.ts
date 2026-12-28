import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { anim, unit as U } from '../../../src/sim/state.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import type { Campaign } from '../campaign.ts';
import { host, since } from '../06-home-court/host.ts';
import { FRIENDS, HEAP, here, stands } from './friends.ts';
import { climbing } from './ladders.ts';

// Many at the wall, and few at you. Two may strike or shoot at one player at the same time, and after a wound there is a moment before the next.
// Nobody else stands about: he fights the friend who stands there, or drags somebody back who cannot walk. The rest press and shout, that is the engine's.
type C = MissionContext;
const AT_ONCE = 2,
  /** So many may come up to one player. Two of them strike, the others are what one sees over their shoulders. */
  COME = 4,
  /** And one with a crossbow further back, who needs no place beside him. Among the nearest four he never was, and so nobody ever shot at the wall. */
  SHOOTS = 1, FAR = 42,
  /** Seconds after a wound in which nobody begins a blow at him. Alone there is nobody who could take one off you. */
  AFTER = [1.2, 0.8], ON_THE_HEAP = [2.6, 1.8],
  /** And nobody shoots at him again, with three or four of you: the bows have enough others to aim at. Three bolts in fourteen seconds took one after the other off his feet. */
  BOLTS = 8,
  /** A friend at arm's length, and from how far off he is worth a fight. */
  ARM = 1.5, WORTH = 9,
  /** The rescuer hands him off here. The wall still overlooks the field. */
  GONE = -282;
const flat = (x: number, z: number, x2: number, z2: number) => Math.hypot(x - x2, z - z2);

/** The breath in the middle: a tower burns, and everybody looks at what stands behind it. */
export const breath = (c: C) => { const t = since(c, 'seen'); return t > 0.5 && t < 5.2; };

export function fray(c: C, freed: Campaign['freed']) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c, lone = c.players.length === 1;
  const men: number[] = [];
  for (const name of ['assault', 'holders', 'press']) {
    const group = a.groups.indexOf(name);
    if (group > 0) for (let i = 0; i < v.count; i++) if (a.group[i] === group && a.hp[i] > 0 && !(c.big === 'hold' && a.passive[i]) && !v.pose[i] && !a.panic[i] && !climbing(c, v.id[i])) men.push(i);
  }
  const still = breath(c);
  // With three or four of you it is one crossbow for every two, by turns, and none while one of you lies there: whoever kneels beside him cannot look for the next bolt too.
  const helps = c.players.some((p) => p.stance === 'downed'), turn = Math.floor(c.tick / 270) & 1, shot = (p: { id: number }) => !helps && (c.players.length < 3 || (p.id & 1) === turn);
  // Wounded, and the ones who may.
  const may = new Set<number>();
  for (const p of c.players) {
    const key = 'fray/hp/' + p.id, was = counters[key] ?? p.health, guard = guardOf(g, p);
    counters[key] = p.health;
    if (p.health < was - 2) guard.strike = Math.max(guard.strike, (guard.shot = Math.max(guard.shot, c.tick + (c.big === 'hold' ? ON_THE_HEAP : AFTER)[lone ? 0 : 1] * 30)));
    if (p.health < was - 2 && c.players.length > 2) guard.shot = Math.max(guard.shot, c.tick + BOLTS * 30);
    if (!(p.health > 0)) continue;
    const order = men.filter((i) => counters['drag/' + v.id[i]] === undefined).map((i) => [i, flat(v.x[i], v.z[i], p.position[0], p.position[2]) + Math.abs(v.y[i] - p.position[1]) * 2 - (a.wind[i] ? 50 : 0)])
      .sort((m, n) => m[1] - n[1] || m[0] - n[0]);
    for (const [i] of [...order.slice(0, COME), ...order.slice(COME).filter(([i, far]) => v.unit[i] === U.crossbowman && far < FAR).slice(0, c.id === 'wall' && shot(p) ? SHOOTS : 0)]) { may.add(i); counters['fray/' + v.id[i]] = c.tick; }
  }
  // A bow stays wound meanwhile. Set back to winding again and again he would do nothing else.
  const waits = (i: number, n: number) => {
    if (v.unit[i] === U.crossbowman) a.aimAfter[i] = Math.max(a.aimAfter[i], c.tick + n);
    else a.delay[i] = Math.max(a.delay[i], n);
  };
  if (helps) for (const i of men) if (v.unit[i] === U.crossbowman && !a.wind[i]) waits(i, 10);
  // Two blows or shots at one player are under way: whoever else stands ready waits.
  for (const p of c.players) {
    const at = men.filter((i) => flat(v.x[i], v.z[i], p.position[0], p.position[2]) < 40 && g.crowd.near[i] === g.s.players.findIndex((q) => q.id === p.id));
    if (at.filter((i) => a.wind[i] > 0).length >= AT_ONCE) for (const i of at) if (!a.wind[i]) waits(i, 8);
  }
  const posts = FRIENDS.filter((f) => here(f, freed)).map((f) => stands(f, c.big === 'hold' ? HEAP : 0)), taken = new Set<number>();
  for (const i of men) {
    const id = v.id[i];
    if (still) {
      a.delay[i] = Math.max(a.delay[i], 20);
      if (!a.wind[i] && !a.stun[i]) keep(i, id, anim.idle, 0, Math.atan2(v.x[i] + 285, v.z[i] - 34));
      continue;
    }
    if (may.has(i)) { let_go(id); continue; }
    // Whoever has begun a blow ends it.
    if (!a.wind[i]) waits(i, 14);
    if (a.wind[i] || a.stun[i] || a.climb[i] || c.near([v.x[i], v.y[i], v.z[i]], 2.6)) { let_go(id); continue; }
    if (drags(i, id)) continue;
    let post = -1, near = WORTH;
    posts.forEach((p, k) => { const d = flat(v.x[i], v.z[i], p[0], p[2]); if (!taken.has(k) && d < near && Math.abs(v.y[i] - p[1]) < (c.big === 'hold' ? 2.6 : 1.6)) [post, near] = [k, d]; });
    if (post < 0) { let_go(id); continue; }
    taken.add(post);
    const [px, , pz] = posts[post], yaw = Math.atan2(v.x[i] - px, v.z[i] - pz), t = (c.tick + id * 17) % 84;
    if (near > ARM + 0.3) step(i, id, px, pz, 3.1, anim.run);
    else keep(i, id, t < 16 ? anim.brace : t < 27 ? anim.attackHigh : t < 52 ? anim.shieldWall : t < 62 ? anim.shove : anim.brace, (t % 27) / 27, yaw);
  }

  /** The place he was kept at is an old one, if a blow, the heap or the gate has moved him since. Back there would be a jump. */
  function moved(i: number, id: number) { const x = counters[`fray/${id}/x`]; if (x !== undefined && flat(v.x[i], v.z[i], x, counters[`fray/${id}/z`]) > 0.4) let_go(id); }
  function let_go(id: number) { delete counters[`fray/${id}/x`]; delete counters[`fray/${id}/z`]; }
  /** He stays where he is, whatever the engine would like him to do. */
  function keep(i: number, id: number, how: number, phase: number, yaw: number) {
    moved(i, id);
    v.x[i] = counters[`fray/${id}/x`] ??= v.x[i];
    v.z[i] = counters[`fray/${id}/z`] ??= v.z[i];
    [v.anim[i], v.phase[i], v.yaw[i]] = [how, phase, yaw];
  }
  function step(i: number, id: number, x: number, z: number, pace: number, how: number, backwards = false) {
    moved(i, id);
    const x0 = (counters[`fray/${id}/x`] ??= v.x[i]), z0 = (counters[`fray/${id}/z`] ??= v.z[i]), d = flat(x, z, x0, z0) || 1;
    const x1 = x0 + ((x - x0) / d) * (pace / 30), z1 = z0 + ((z - z0) / d) * (pace / 30), y = g.world.groundHeight(x1, z1, v.y[i] + 0.6);
    // Something in his way: then the engine finds a way for him.
    if (Math.abs(y - v.y[i]) > 0.6 || g.world.blocked(x1, y, z1, 0.28, 1.66)) { let_go(id); return false; }
    [counters[`fray/${id}/x`], counters[`fray/${id}/z`]] = [x1, z1];
    [v.x[i], v.y[i], v.z[i]] = [x1, y, z1];
    v.yaw[i] = Math.atan2(x0 - x, z0 - z) + (backwards ? Math.PI : 0);
    [v.anim[i], v.phase[i]] = [how, ((c.tick + i * 5) / (backwards ? 34 : 19)) % 1];
    return true;
  }
  /** One pair at a time. The one who cannot go on is out of it, and the other one comes back. */
  function drags(i: number, id: number): boolean {
    const mate = counters['drag/' + id];
    if (mate === undefined) {
      if (counters['drag/on'] !== undefined && c.tick < counters['drag/on']) return false;
      const hurt = men.find((j) => j !== i && a.hp[j] < a.max[j] * 0.5 && !may.has(j) && counters['drag/' + v.id[j]] === undefined && flat(v.x[i], v.z[i], v.x[j], v.z[j]) < 5 && !c.near([v.x[j], v.y[j], v.z[j]], 4));
      if (hurt === undefined || a.hp[i] < a.max[i] * 0.5) return false;
      counters['drag/' + id] = v.id[hurt];
      counters['drag/' + v.id[hurt]] = -id;
      counters['drag/on'] = c.tick + 26 * 30;
      return true;
    }
    if (mate < 0) {
      // He lies, until the one who has him is dead. Then he gets up by himself, or tries.
      const k = v.id.indexOf(-mate);
      if (k < 0 || !(a.hp[k] > 0) || counters['drag/' + -mate] !== id) { delete counters['drag/' + id]; let_go(id); return false; }
      a.delay[i] = 30;
      keep(i, id, anim.knockdown, 1, v.yaw[i]);
      return true;
    }
    const j = v.id.indexOf(mate), done = () => { delete counters['drag/' + id]; delete counters['drag/' + mate]; let_go(id); let_go(mate); return false; };
    if (j < 0 || !(a.hp[j] > 0)) return done();
    if (flat(v.x[i], v.z[i], v.x[j], v.z[j]) > 1.5) return step(i, id, v.x[j], v.z[j], 3.4, anim.run) || done();
    const to: Vec3 = [GONE + 4, 0, v.z[i] * 0.98 + 0.7];
    if (v.x[i] > GONE) { c.retire(mate); return done(); }
    if (!step(i, id, to[0], to[2], 1.25, anim.grab, true)) return done();
    // Take up the slack without snapping a man two metres across his rescuer.
    const dx = v.x[i] - 1.1 - v.x[j], dz = v.z[i] - v.z[j];
    const pull = Math.min(1, (3.4 / 30) / (Math.hypot(dx, dz) || 1));
    counters[`fray/${mate}/x`] = v.x[j] + dx * pull;
    counters[`fray/${mate}/z`] = v.z[j] + dz * pull;
    v.y[j] += Math.max(-0.12, Math.min(0.12, v.y[i] - v.y[j]));
    v.yaw[j] = Math.PI / 2;
    return true;
  }
}
