import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hurt as harm } from '../../../src/sim/combat.ts';
import { anim } from '../../../src/sim/state.ts';
import { more } from '../../../src/sim/bosses/way.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, BLIND_WAY, NOVICES } from './places.ts';
import { alarmed, lampUp, own, ring, sees, slot, sounds, step, wayTo } from './ears.ts';
import { lines } from './lines.ts';

// The Archivist. He has read every book here and can no longer see one. He walks, he drags a chain, and he listens.
type C = MissionContext;
const FLOOR = 17.4;
const near = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const WAIT = 0, WALK = 1, HUNT = 2, STRIKE = 3;
/** Metres round the place he strikes at. Ticks from the first sign to the blow: as many more as somebody needs more to be out of it. */
const ROUND = 1.9, lifts = () => 14 + more(ROUND);
/** Whoever it meets for the first time keeps so much. */
const KEPT = 25;

/** They turn their heads slowly from one side to the other. A lamp that is held up they see from one end of the floor to the other, and ring for him. */
function novices(c: C): Vec3 | undefined {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c;
  if (mark(c, 'novices')) NOVICES.forEach(({ at, yaw }, k) => c.act({ spawn: { unit: 'surgeon', at, group: 'novice/' + k, pose: 'guard', yaw, fixed: true, contingent: 'lantern' } }));
  let shown: Vec3 | undefined;
  NOVICES.forEach(({ yaw }, k) => {
    const i = slot(c, 'novice/' + k);
    if (i < 0 || !(a.hp[i] > 0)) return;
    own(c, i);
    if (g.s.lures.some((l) => l.slot === i)) return;
    const p = sees(c, i, 24), at = 'novice/' + k + '/t', last = at + '/last', fresh = c.tick - (counters[last] ?? -999) > 180;
    if (p) counters[last] = c.tick;
    if (!p) v.yaw[i] = yaw + 1.15 * Math.sin(c.tick / 95 + k * 2);
    else {
      v.yaw[i] = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]);
      // He rings when he finds somebody, not as long as he sees them. If they stay, after twenty seconds once more. And not while the old man stands beside them.
      const old = slot(c, 'blind'), there = old >= 0 && a.hp[old] > 0 && near([v.x[old], 0, v.z[old]], p.position) < 6;
      if (!there && c.tick - (counters[at] ?? -999) > (fresh ? 120 : 600)) {
        counters[at] = c.tick;
        c.act({ signal: 'novice/rings' });
        if (mark(c, 'said/light')) c.act(lines.lamp);
        shown = [...p.position];
      }
    }
  });
  return shown;
}
export function blind(c: C) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c;
  if (mark(c, 'blind')) c.act({ spawn: { unit: 'boss', boss: 'archivist', at: BLIND_WAY[0], group: 'blind', pose: 'guard', passive: true, yaw: 0, contingent: 'lantern' } });
  const shown = novices(c), i = slot(c, 'blind');
  if (i < 0) return;
  if (!(a.hp[i] > 0)) {
    if (mark(c, 'blind/dead')) c.act({ signal: 'blind/dead' });
    return;
  }
  own(c, i);
  v.pose[i] = 3;
  a.wind[i] = a.special[i] = 0;
  const at: Vec3 = [v.x[i], v.y[i], v.z[i]], up = c.players.filter((p) => p.health > 0 && Math.abs(p.position[1] - FLOOR) < 2.4);
  if (up.length && mark(c, 'said/dark')) c.act(lines.dark);
  if (since(c, 'said/dark') > 6 && mark(c, 'said/chain')) c.act(lines.chain);
  if (up.some((p) => near(p.position, at) < 9 && !g.world.covered(...at.with(1, at[1] + 1.4) as Vec3, p.position[0], p.position[1] + 1.4, p.position[2])) && mark(c, 'said/blind')) c.act(lines.blind);
  let state = counters['blind/s'] ?? WALK;
  const set = (s: number, to?: Vec3) => {
    state = counters['blind/s'] = s;
    counters['blind/t'] = c.tick;
    counters['blind/d'] = 0;
    [counters['blind/x'], counters['blind/y'], counters['blind/z']] = at;
    if (to) [counters['blind/u'], counters['blind/v'], counters['blind/w']] = to;
  };
  // He hears twice as well as anybody else, and only on his own floor. A bottle is as good as a foot to him.
  const heard = [
    ...sounds(c).map((s) => ({ at: s.at, reach: s.reach * 1.7 })),
    ...g.events.flatMap((e) => (e.type === 'clatter' ? [{ at: e.position, reach: 30 }] : [])),
  ].filter((s) => Math.abs(s.at[1] - FLOOR) < 2.6 && near(s.at, at) < s.reach).sort((x, y) => near(x.at, at) - near(y.at, at))[0];
  if (state !== STRIKE && heard && (state !== HUNT || c.tick - counters['blind/t'] > 12)) {
    if (state !== HUNT) c.act({ signal: 'blind/hears' });
    set(HUNT, heard.at);
  }
  if (shown && state !== STRIKE) set(HUNT, shown);
  // Close enough to hear your heart. That is all the warning there is.
  if (c.tick % 75 === 0 && up.some((p) => near(p.position, at) < 6)) c.act({ signal: 'blind/near' });
  // Within arm's length, and it moved. Not whoever has got up only this moment: he had him down again before he was past the shelf.
  // No blow goes through a shelf or a wall, and he knows where they stand.
  const clear = (p: { position: ArrayLike<number> }) => !g.world.covered(at[0], at[1] + 1.3, at[2], p.position[0], p.position[1] + 1.3, p.position[2]);
  const fresh = (p: { id: number }) => g.s.time < (g.s.guards[p.id]?.helps ?? 0), close = up.find((p) => near(p.position, at) < 2.3 && !fresh(p) && clear(p));
  if (close && state !== STRIKE) {
    if (mark(c, 'said/still') && state === WALK) c.act(lines.still);
    if (Math.hypot(close.velocity[0], close.velocity[2]) > 0.5) {
      // He strikes where you are going.
      const ahead = (0.38 * lifts()) / 14;
      set(STRIKE, [close.position[0] + close.velocity[0] * ahead, close.position[1], close.position[2] + close.velocity[2] * ahead]);
      c.act({ signal: 'blind/lifts' });
    }
  }
  if (state === STRIKE) {
    const t = c.tick - counters['blind/t'], tell = lifts(), later = t - tell + 14;
    v.yaw[i] = Math.atan2(at[0] - counters['blind/u'], at[2] - counters['blind/w']);
    v.anim[i] = t < tell - 1 ? anim.brace : anim.attackLow;
    v.phase[i] = Math.min(0.99, t < tell ? (t / tell) * (14 / 38) : later / 38);
    if (t === tell) {
      // Where he heard you, not where you are.
      const hit: Vec3 = [counters['blind/u'], at[1], counters['blind/w']];
      c.act({ signal: 'blind/strikes' });
      for (const p of up) if (near(p.position, hit) < ROUND && clear(p)) harm(g, g.s.players.find((o) => o.id === p.id)!, mark(c, 'blind/met/' + p.id) || fresh(p) ? Math.max(1, Math.min(62, p.health - KEPT)) : 62, at);
    }
    if (later > 40 + more(ROUND)) set(WAIT);
    return;
  }
  if (state === WAIT) {
    v.anim[i] = anim.idle;
    if (c.tick - counters['blind/t'] > 70) set(WALK);
    return;
  }
  const from: Vec3 = [counters['blind/x'] ?? at[0], counters['blind/y'] ?? at[1], counters['blind/z'] ?? at[2]];
  if (state === HUNT) {
    // A noise on the stairs tells him which way to go. Using its height
    // as a waypoint can put a direct path through the slab beneath him.
    const d = (counters['blind/d'] = (counters['blind/d'] ?? 0) + 4.5 / 30), to: Vec3 = [counters['blind/u'], FLOOR, counters['blind/w']];
    if (step(c, i, wayTo(c, from, to), d, true)) {
      c.act({ signal: 'blind/loses' });
      set(WAIT);
    }
    return;
  }
  // His round. It leads past everybody sooner or later.
  if (counters['blind/d'] === undefined) set(WALK);
  const n = (counters['blind/n'] ??= 1), d = (counters['blind/d'] += 1.05 / 30);
  // An iron-shod stick, left, right. Only where he can be heard: then it says that he is near.
  if (c.tick % 26 === 0 && c.near(at, 18)) c.act({ signal: 'blind/cane' });
  if (step(c, i, wayTo(c, from, BLIND_WAY[n % BLIND_WAY.length]), d, false)) {
    counters['blind/n'] = n + 1;
    set(WALK);
  }
}

/** The lit floor. They do not fight for it, and they do not call for help against somebody who has hurt nobody and came with his lamp covered. */
export function gallery(c: C) {
  const { counters } = c;
  if (c.near('gallery', 9)) {
    if (mark(c, 'said/scribe')) c.act(lines.scribe);
    if (c.players.some((p) => p.health > 0 && lampUp(p) && Math.abs(p.position[1] - areas.gallery.center[1]) < 2)) counters.bright = (counters.bright ?? 0) + 1;
  }
  if (c.used('list') && mark(c, 'list')) {
    // Half a second of standing up is a mistake. Two seconds are a visit. A bell that is long over is forgiven, a dead man is not.
    if (host(c).s.kills > 0 || (counters.bright ?? 0) > 60 || alarmed(c) || (counters.relit !== undefined && since(c, 'relit') < 15)) mark(c, 'boy/goes');
    c.act({ signal: 'list/taken' });
    c.act(counters['boy/goes'] === undefined ? lines.shh : lines.got);
    c.act({ checkpoint: true });
  }
  // A boy runs for the horn. He is not fast, and nobody has to hurt him.
  // Once it burns nobody needs a horn.
  if (c.counters.fire !== undefined) return;
  if (since(c, 'boy/goes') > 9 && !alarmed(c) && mark(c, 'boy')) ring(c, 'horn');
}
