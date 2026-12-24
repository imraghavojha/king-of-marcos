import { anim as A } from '../state.ts';
import { dissolve, registerPlan, type Band, type Plan } from '../bands.ts';
import { carry, face, front, gathered, line, off, reached, roofed, room, sees, spot, step, target, patient, type Front } from './ground.ts';

// Bows far back, better still on a roof, and men with blades in front. First those in front step away from you: that is
// the sign. Then arrows come down where you stand, one after the other, and under them the others walk closer. When the
// quivers are empty they run at you, and the bows kneel and pull arrows out of the ground. That is the time to go for
// them. Under a roof no arrow is wasted on you, and only the blades come.

interface State extends Front {
  /** The men with blades are a front of their own. */
  foot: Front;
  /** Thinks in a row with somebody right at the bows. */
  close: number;
  loose: boolean;
  /** So many rains. */
  rains: number;
}
const FAR = 32,
  STEP = 0.9,
  AWAY = 13,
  UP = 10,
  NOCK = 75,
  /** Two or three arrows, at the pace the base allows. */
  RAIN = { easy: 250, regular: 210, hard: 75 },
  RUSH = 95,
  /** From when they kneel until the next arrow can be on the string. */
  OPEN = 150,
  RUN = { easy: 2, regular: 2, hard: 2 },
  /** Somebody who gets this close to the bows has won. */
  CLOSE = 7;
/** The men with blades go so near, or so far away. */
function walk(c: Band, s: State, to: number) {
  const { g } = c,
    f = s.foot,
    p = c.player.position,
    d = off(f, p[0], p[2]);
  face(f, p[0], p[2], 0.15);
  if (Math.abs(d - to) < 0.4 || !sees(g, f.x, f.y, f.z, c.player)) return;
  const k = Math.max(-STEP, Math.min(STEP, d - to)) / Math.max(0.1, d);
  step(g, f, f.x + (p[0] - f.x) * k, f.z + (p[2] - f.z) * k, STEP);
}

const archers: Plan<State> = {
  id: 'archers',
  roles: [
    { id: 'bow', units: ['longbowman'], least: 1, most: 5 },
    { id: 'cover', units: ['pavise'], most: 4 },
    { id: 'foot', units: ['levy', 'manAtArms', 'spearman', 'penitent', 'knight'] },
  ],
  after: 'run',
  begin(c) {
    carry(c);
    return { ...front(c, c.in('bow')), foot: front(c, c.in('foot')), close: 0, loose: false, rains: 0 };
  },
  think(c, s) {
    const { g } = c,
      p = c.player.position,
      foot = c.in('foot'),
      to = target(c, s);
    if (!to) {
      c.enter('loose');
      for (const i of foot) c.call(i);
      return dissolve(g, c.data, false);
    }
    s.loose = !gathered(c, s, c.in('bow'));
    if ((s.loose || (s.hid && c.phase !== 'form')) && c.phase !== 'rush') return;
    s.close = g.s.players.some((q) => q.health > 0 && Math.abs(q.position[1] - s.y) < 2.5 && off(s, q.position[0], q.position[2]) < CLOSE) ? s.close + 1 : 0;
    face(s, p[0], p[2], 0.15);
    if (c.phase === 'form') {
      // The first shot does not send the bows home before they have done anything.
      for (const i of c.in('bow')) g.s.army.steady[i] = Math.max(g.s.army.steady[i], g.s.time + 8);
      if (c.age > 60) c.enter('near');
      return;
    }
    if (c.age % 20 < 5) {
      reached(c, s, to);
      // On a roof or a wall they stay where they are: no step leads down from there.
      const left = to === p ? off(s, p[0], p[2]) - FAR : off(s, to[0], to[2]) - 0.5;
      if (left > 0.3 && c.phase !== 'rain') step(g, s, to[0], to[2], Math.min(STEP, left));
    }
    const slow = c.age % 15 < 5;
    if (c.phase === 'near') {
      if (slow) walk(c, s, AWAY);
      if (c.age < 45 || off(s, p[0], p[2]) > 62) return;
      // Nobody shoots at a roof. Then those with blades have to do it alone.
      if (roofed(g, c.player) || c.player.vehicle !== null) {
        if (off(s.foot, p[0], p[2]) < AWAY + 4) rush(c, s);
      } else c.enter('nock');
    } else if (c.phase === 'nock') {
      if (slow) walk(c, s, AWAY);
      if (c.age > NOCK) {
        s.rains++;
        c.enter('rain');
      }
    } else if (c.phase === 'rain') {
      if (slow) walk(c, s, UP);
      if (c.age > RAIN[g.s.difficulty]) rush(c, s);
    } else if (c.phase === 'rush') {
      if (c.age < RUSH) return;
      for (const i of foot) c.call(i);
      c.enter('open');
    } else if (slow) {
      walk(c, s, AWAY);
      if (c.age > OPEN - RUSH) c.enter('near');
    }
  },
  place(c, i, s, out) {
    out.pace = 3.4;
    if (c.is(i, 'bow')) {
      if (s.loose) return false;
      const men = line(c, s, 'bow'),
        n = men.indexOf(i) - (men.length - 1) / 2;
      [out.x, out.z] = spot(s, n * 1.5, 0);
      out.yaw = s.yaw;
      out.anim = c.phase === 'nock' || c.phase === 'rain' ? A.shoot : c.phase === 'rush' || c.phase === 'open' ? A.kneel : A.brace;
      return;
    }
    if (c.is(i, 'cover')) {
      if (s.loose) return false;
      // A big shield before every bow. It moves half a step aside for the arrows, and that is when the bow can be shot.
      const men = line(c, s, 'cover'),
        n = men.indexOf(i) - (men.length - 1) / 2;
      [out.x, out.z] = spot(s, n * 1.5 + (c.phase === 'rain' ? 0.8 : 0), 0.75);
      out.yaw = s.yaw;
      out.anim = A.shieldWall;
      return;
    }
    const f = s.foot,
      men = line(c, f, 'foot'),
      n = men.indexOf(i) - (men.length - 1) / 2;
    if (!s.hid && !sees(c.g, f.x, f.y, f.z, c.player)) return false;
    [out.x, out.z] = spot(f, n * Math.min(1.5, room(c.g, f, men.length * 1.5) / men.length), 0);
    out.yaw = f.yaw;
    out.anim = A.brace;
  },
  // Blades and arrows take turns. Nobody goes near him with a sword while arrows come down there.
  strikes: (c, i) => (c.is(i, 'bow') ? c.phase === 'rain' && !roofed(c.g, c.player) : c.is(i, 'foot') && (c.phase === 'rush' || (c.phase === 'near' && c.far(i) < 3.6))),
  broken: (c, s) => s.close > 5 || c.men.length < s.of * 0.35,
};
function rush(c: Band, s: State) {
  c.enter('rush');
  let left = RUN[c.g.s.difficulty];
  for (const i of s.foot.row) if (left && c.in('foot').includes(i) && !c.g.s.army.stun[i] && c.send(i)) left--;
}
registerPlan(patient(archers));
