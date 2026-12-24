import type { Game } from '../index.ts';
import { anim as A, unit as U } from '../state.ts';
import { run } from '../nerve.ts';
import type { Group } from './types.ts';
import { age, bear, become, clear, fence, line, march, measure, part, rush, say, send, shake, shatter, spot, stairs, turn, type Kind } from './core.ts';

// A crowd of ordinary men who walk in step, because a drum in their middle tells them when. Every few seconds it rolls,
// the officer points, and some of them come running. Two men hold it together, and both walk behind two big shields in the
// middle. At every roll these part, because the drummer wants to see and the officer has to be seen. That is the moment.

const DRUM = 0,
  OFFICER = 1,
  MASS = 2,
  SENT = 3,
  SHIELD = 4,
  /** The loop of the drum: 92 beats a minute, eight to a round. */
  BEAT = 19.565,
  ROUND = 8,
  STEP = 0.8,
  STOP = 9,
  /** From the roll to the first man who runs. */
  TELL = { easy: 54, regular: 42, hard: 33 },
  RUSH = 150,
  GAP = { easy: 105, regular: 80, hard: 60 },
  PAUSE = { easy: 200, regular: 160, hard: 125 },
  /** How far the shields part. */
  PART = 0.75,
  /** Below this share of his life the officer has had enough. */
  HURT = 0.5;

/** `apart`: metres by which the two big shields have moved to the sides. */
function places(g: Game, b: Group, moving: boolean, apart = 0) {
  const v = g.s.army.view,
    all = line(g, b, MASS),
    // Shields and spears in front, if there are any.
    rank = (i: number) => (v.unit[i] === U.manAtArms ? 0 : v.unit[i] === U.spearman ? 1 : 2),
    files = Math.max(2, Math.min(5, Math.floor(b.room / 0.95) + 1)) & ~1,
    men = [...all].sort((i, j) => rank(i) - rank(j) || all.indexOf(i) - all.indexOf(j));
  for (let n = 0; n < men.length; n += files) {
    const row = men.slice(n, n + files).sort((i, j) => all.indexOf(i) - all.indexOf(j)),
      half = row.length / 2;
    row.forEach((i, m) => {
      // The big shields stand in the middle of the first row.
      const side = (m < half ? -1 : 1) * (1.25 + apart + 0.9 * (m < half ? Math.ceil(half) - 1 - m : m - Math.ceil(half))),
        [x, z] = spot(b, side, (-n / files) * 1.05);
      send(i, x, z, b.yaw, moving ? 3.2 : 2.4, v.shield[i] ? A.shieldWall : A.idle);
    });
  }
  const shields = line(g, b, SHIELD);
  shields.forEach((i, n) => {
    const side = shields.length > 1 ? (n - (shields.length - 1) / 2) * 0.8 : 0;
    send(i, ...spot(b, side + (side < 0 ? -apart : apart), 0.25), b.yaw, moving ? 3.2 : 2.6, A.shieldWall);
  });
  return [...shields, ...men];
}

export const drum: Kind = {
  id: 'drumOfficer',
  front: true,
  start(g, b) {
    const v = g.s.army.view;
    b.parts = b.men.map((i) => (v.unit[i] === U.drummer ? DRUM : v.unit[i] === U.sergeant ? OFFICER : v.unit[i] === U.pavise ? SHIELD : MASS));
    // Only one of them commands.
    b.parts.forEach((k, n) => k === OFFICER && b.parts.indexOf(OFFICER) < n && (b.parts[n] = MASS));
    bear(g, b);
  },
  tick(g, b, q) {
    const s = g.s,
      a = s.army,
      v = a.view,
      level = s.difficulty,
      t = age(g, b),
      [drummer] = part(b, DRUM),
      [officer] = part(b, OFFICER);
    if (drummer === undefined) {
      // For half a second they only hear that they hear nothing.
      if (!b.mark) {
        b.mark = s.time;
        b.parts = b.parts.map((k) => (k === SENT ? MASS : k));
        say(g, b, 'band/drumOfficer/silence');
      }
      places(g, b, false);
      if (officer !== undefined) send(officer, v.x[officer], v.z[officer], b.yaw, 0, A.idle);
      if (s.time - b.mark > 16) shatter(g, b, 'silence', 60, 25);
      return;
    }
    if (officer !== undefined && a.hp[officer] < HURT * a.max[officer]) {
      // Not dead, only gone. That is worse for them.
      shatter(g, b, 'officer', 76, 14);
      run(g, officer, 330);
      return;
    }
    if (s.time % 10 === 0) measure(g, b, 4.2);
    const beat = Math.floor((s.time - b.born) / BEAT),
      now = beat !== Math.floor((s.time - b.born - 1) / BEAT);
    // The drum itself is heard for as long as the drummer lives (client/audio/host.ts). This says where in the round it is.
    if (now && beat % ROUND === 0 && b.state !== 'open') say(g, b, 'band/drumOfficer/beat');
    // While it beats nobody wavers.
    if (b.state !== 'open') b.nerve = Math.max(b.nerve, Math.min(60, b.nerve + 0.06));
    {
      send(drummer, ...spot(b, 0, -0.75), b.yaw, 3.4, b.state === 'open' ? A.idle : A.operate);
    }
    const lead = (anim: number, ahead: number) => {
      if (officer === undefined) return;
      send(officer, ...spot(b, ahead > 0 ? 0.75 : 0.45, ahead > 0 ? ahead : -1.6), b.state === 'striking' ? Math.atan2(-q.dx, -q.dz) : b.yaw, 3.4, anim);
    };

    if (b.state === 'forming') {
      turn(b, q, 0.05);
      places(g, b, true);
      lead(A.idle, 0);
      let there = 0;
      for (const i of b.men) if (Math.hypot(v.x[i] - b.x, v.z[i] - b.z) < 4.5) there++;
      if (t > 60 && (there >= b.men.length * 0.8 || t > 180)) {
        become(g, b, 'coming');
        b.next = s.time + PAUSE[level] / 2;
      }
      return;
    }
    if (b.state === 'coming') {
      turn(b, q, 0.02);
      const seen = clear(g, b, q),
        steep = q.d < 14 && (Math.abs(q.p.position[1] - b.y) > 2.6 || stairs(g, b));
      if (now && (q.d > STOP || !seen)) {
        if (steep || !march(g, b, q, STEP)) b.stuck += BEAT;
        else b.stuck = Math.max(0, b.stuck - 10);
      }
      fence(g, b, places(g, b, true));
      lead(A.idle, 0);
      // A crowd can go where a wall cannot, but not in step.
      if (b.stuck > 200) return shatter(g, b, 'ground');
      if (officer !== undefined && s.time >= b.next && seen && q.d < 24 && part(b, MASS).length > 1) {
        become(g, b, 'striking');
        say(g, b, 'host/charge/group');
      }
      return;
    }
    if (b.state === 'striking') {
      const tell = TELL[level],
        many = Math.min(part(b, MASS).length, 2 + Math.ceil(s.players.length / 2) + (level === 'hard' ? 1 : 0));
      if (t <= tell) {
        // They step out of the rank first. Whoever looks can count them.
        const near = part(b, MASS)
          .sort((i, j) => Math.hypot(v.x[i] - q.p.position[0], v.z[i] - q.p.position[2]) - Math.hypot(v.x[j] - q.p.position[0], v.z[j] - q.p.position[2]) || i - j)
          .slice(0, many);
        // Chosen once, or they would take turns.
        if (t === 1) for (const i of near) b.parts[b.men.indexOf(i)] = SENT;
        const sent = part(b, SENT);
        places(g, b, false, PART);
        sent.forEach((i, n) => {
          // To the left and right of the gap, never in it.
          const [x, z] = spot(b, (n & 1 ? 1 : -1) * (1.7 + 0.9 * (n >> 1)), 1.5);
          send(i, x, z, Math.atan2(-q.dx, -q.dz), 3, A.cheer);
        });
        lead(A.cheer, 1.6);
        return;
      }
      const left = places(g, b, false, PART);
      fence(g, b, left);
      rush(g, b, part(b, SENT), q.p);
      lead(A.brace, 1.2);
      if (t > tell + RUSH || (!part(b, SENT).length && t > tell + 10)) {
        become(g, b, 'open');
        b.parts = b.parts.map((k) => (k === SENT ? MASS : k));
      }
      return;
    }
    // Open: the runners walk back, the drummer rests his arms, nobody stands where he should.
    places(g, b, false, PART);
    lead(A.idle, 0);
    if (t > GAP[level]) {
      become(g, b, 'coming');
      b.next = s.time + PAUSE[level];
    }
  },
  // The drum keeps them together, so one man less means little. Without it, see above.
  worth: (_g, b, n) => (b.parts[n] === DRUM ? 0 : b.parts[n] === OFFICER ? 0.9 : 0.35),
  after: [60, 25],
};
