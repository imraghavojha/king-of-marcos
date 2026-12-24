import { anim as A, unit as U } from '../state.ts';
import { warned } from '../pressure.ts';
import { dissolve, registerPlan, type Plan } from '../bands.ts';
import { behind, abreast, carry, face, front, gathered, line, off, reached, spot, step, target, patient, type Front } from './ground.ts';

// A drum behind two big shields, an officer, and a crowd that walks in step. While it beats nobody around loses his
// nerve, whatever band he belongs to. At a roll the shields part, the officer steps out and points, and some of them run
// at you. That is when he and the drummer can be shot. Without the drum most of them go home.

interface State extends Front {
  rolls: number;
  loose: boolean;
}
const BEAT = 20,
  STEP = 0.75,
  /** It stays back. It is dangerous for what the others do. */
  STOP = 20,
  /** Long enough to have looked at them before the first roll. */
  WALK = 150,
  ROLL = 42,
  RUSH = 210,
  REST = 75,
  /** As far as the drum is heard. */
  HEARD = 45,
  /** So many run at him, and one more out of a big crowd. The rest stay. */
  RUN = { easy: 1, regular: 2, hard: 2 };

const drum: Plan<State> = {
  id: 'drum',
  roles: [
    { id: 'drum', units: ['drummer'], least: 1, most: 1 },
    { id: 'officer', units: ['sergeant'], most: 1 },
    { id: 'shield', units: ['pavise', 'manAtArms'], most: 2 },
    { id: 'foot', units: ['levy', 'manAtArms', 'spearman', 'knight'], least: 1 },
  ],
  after: 'run',
  begin(c) {
    carry(c);
    return { ...front(c), rolls: 0, loose: false };
  },
  think(c, s) {
    const { g } = c,
      a = g.s.army,
      v = a.view,
      p = c.player.position,
      to = target(c, s),
      foot = c.in('foot');
    if (!to || s.stuck > 48) {
      c.enter('loose');
      for (const i of foot) c.call(i);
      return dissolve(g, c.data, false);
    }
    // Nobody wavers while it beats.
    const [d] = c.in('drum');
    if (d !== undefined && !a.stun[d])
      for (let i = 0; i < v.count; i++)
        if (a.hp[i] > 0 && !v.pose[i] && Math.hypot(v.x[i] - v.x[d], v.z[i] - v.z[d]) < HEARD) a.steady[i] = Math.max(a.steady[i], g.s.time + 8);
    s.loose = !gathered(c, s);
    if ((s.loose || (s.hid && c.phase !== 'form')) && c.phase !== 'rush') return;
    if (c.phase === 'form') {
      face(s, p[0], p[2], 0.3);
      if (c.age > 60) c.enter('walk');
      return;
    }
    if (c.phase === 'walk') {
      face(s, p[0], p[2], 0.08);
      reached(c, s, to);
      const left = off(s, to[0], to[2]) - (to === p ? STOP : 0.5);
      if (c.age % BEAT < 5 && left > 0.2 && abreast(c, s, 'shield', 0)) s.stuck = step(g, s, to[0], to[2], Math.min(STEP, left)) ? 0 : s.stuck + 4;
      // The first round of every eight beats, for the sound. The drum itself is heard as long as the drummer lives.
      if (c.age % (BEAT * 8) < 5) g.events.push({ type: 'mission', id: g.mission.id, phase: 'band/drum/beat', at: [s.x, s.y + 1, s.z] });
      if (c.age > WALK && c.in('officer').length && off(s, p[0], p[2]) < 34) c.enter('roll');
    } else if (c.phase === 'roll' && c.age > Math.max(30, warned(g, ROLL))) {
      s.rolls++;
      c.enter('rush');
      let left = RUN[g.s.difficulty] + (foot.length > 4 ? 1 : 0);
      // Those who stand closest to him. One who has missed the sign stays.
      for (const i of [...foot].sort((i, j) => c.far(i) - c.far(j) || i - j)) if (left && !c.spoils(i, s.rolls) && c.send(i)) left--;
    } else if (c.phase === 'rush' && c.age > RUSH) {
      c.enter('rest');
      for (const i of foot) c.call(i);
    } else if (c.phase === 'rest' && c.age > REST) c.enter('walk');
  },
  place(c, i, s, out) {
    if (s.loose) return false;
    const open = c.phase === 'roll' || c.phase === 'rush';
    out.yaw = s.yaw;
    out.pace = 3.6;
    const shields = c.in('shield').length;
    if (!open && shields && !c.is(i, 'shield')) {
      // A narrow column straight behind the shields: officer and drummer first, then the others. It opens at the roll.
      const men = [...c.in('officer'), ...c.in('drum'), ...line(c, s, 'foot')],
        [right, row] = behind(men.indexOf(i), shields);
      [out.x, out.z] = spot(s, right, -0.75 - row * 0.8);
      if (c.is(i, 'foot')) out.anim = A.brace;
    } else if (c.is(i, 'drum')) [out.x, out.z] = spot(s, 0, -1.4);
    else if (c.is(i, 'officer')) {
      [out.x, out.z] = open ? spot(s, 0.5, 1.3) : spot(s, 0, -2.5);
      if (c.phase === 'roll') out.anim = A.cheer;
    } else if (c.is(i, 'shield')) {
      const n = line(c, s, 'shield').indexOf(i);
      const alone = shields < 2;
      [out.x, out.z] = spot(s, (n ? 1 : -1) * (open ? 1.25 : alone ? 0 : 0.34), 0);
      out.anim = A.shieldWall;
    } else {
      // To the left and right of the drum, three wide, and the lane in the middle free.
      const n = line(c, s, 'foot').indexOf(i),
        k = n >> 1;
      [out.x, out.z] = spot(s, (n & 1 ? 1 : -1) * (2.1 + (k % 3) * 0.9), -Math.floor(k / 3) * 1.1);
      if (c.phase === 'roll') out.anim = A.cheer;
    }
  },
  // Those who were sent do not ask. The others only touch somebody who walks into them.
  strikes: (c, i) => c.g.s.army.view.unit[i] !== U.pavise && c.far(i) < 3.6,
  // Hurt and still on his feet he runs, and everybody sees him run. Dead he only takes the rolls with him.
  broken: (c) => c.in('officer').some((i) => c.g.s.army.hp[i] < 0.5 * c.g.s.army.max[i]),
};
registerPlan(patient(drum));
