import type { MissionContext } from '../../../src/sim/mission.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';
import { lines } from './lines.ts';

type Mark = keyof typeof areas;
/** He plays to the seats and keeps to his marks. Each walk passes under what can fall on him, then waits there a moment. */
const blocking: Record<string, { marks: Mark[]; pace: number; hold: number }> = {
  'act/one': { marks: ['lectern', 'fly0', 'wingL', 'fly0'], pace: 1.5, hold: 2.6 },
  'act/three': { marks: ['trapEast', 'lectern', 'fly1', 'fly2'], pace: 2.3, hold: 1.7 },
};
const [X, STAGE, Z] = areas.lectern.center;

/**
 * Act two sets his machines against each other. The follow spot hunts the nearest player on stage and he drops a stage
 * weight wherever it settles. He rides the turntable, out of reach. Lead the light onto the turntable, step off, and his
 * own weight jams it. The third one throws him. Everything lives in counters, so a checkpoint restores it exactly.
 */
export const DECK = { radius: 2.5, blast: 1.7, warning: 1.35 };
function lights(c: MissionContext) {
  const m = c.counters, g = host(c), jams = m['deck/jams'] ?? 0;
  if (m['spot/x'] === undefined) { m['spot/x'] = areas.wingL.center[0]; m['spot/z'] = areas.wingL.center[2]; }
  const calling = since(c, 'weight/call');
  if (calling >= 0) {
    if (calling < DECK.warning) return;
    delete m['weight/call'];
    m['weight/rest'] = c.tick;
    const x = m['weight/x'], z = m['weight/z'], a = g.s.army, v = a.view;
    c.act({ setProp: 'weight', active: false });
    c.act({ signal: 'weight/land' });
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && Math.abs(v.y[i] - STAGE) < 2 && Math.hypot(v.x[i] - x, v.z[i] - z) < DECK.blast) wound(g, i, 160, [0, -4, 0], 'crush');
    for (const p of g.s.players) if (p.health > 0 && Math.abs(p.position[1] - STAGE) < 2 && Math.hypot(p.position[0] - x, p.position[2] - z) < DECK.blast) hurt(g, p, 62, [x, STAGE + 4, z]);
    if (Math.hypot(x - X, z - Z) > DECK.radius + 0.5) return;
    m['deck/jams'] = jams + 1;
    c.act({ signal: 'deck/jam' + (jams + 1) });
    if (jams === 2) c.act({ advanceBoss: true });
    else if (!jams) c.act(lines.again);
    return;
  }
  // Whoever is on the stage and closest to the light has it. With nobody there it sweeps the wings.
  let who: { x: number; z: number } | undefined, best = Infinity;
  for (const p of c.players) {
    const [x, y, z] = p.position, d = Math.hypot(x - m['spot/x'], z - m['spot/z']);
    if (p.health > 0 && y > STAGE - 0.7 && y < STAGE + 2 && Math.hypot(x - X, z - Z) < 9 && d < best) { best = d; who = { x, z }; }
  }
  const t = c.tick / 30, to = who ?? { x: X + Math.sin(t * 0.7) * 4.5, z: Z + Math.cos(t * 0.5) * 2 };
  const dx = to.x - m['spot/x'], dz = to.z - m['spot/z'], d = Math.hypot(dx, dz), step = Math.min(d, (jams ? 4.2 : 3.4) / 30);
  if (d > 0.01) { m['spot/x'] += (dx / d) * step; m['spot/z'] += (dz / d) * step; }
  c.act({ moveProp: 'spot', at: [m['spot/x'], STAGE + 0.05, m['spot/z']] });
  m['spot/held'] = who && d < 1 ? (m['spot/held'] ?? 0) + 1 : 0;
  if (m['spot/held'] < (jams ? 21 : 27) || (m['weight/rest'] !== undefined && since(c, 'weight/rest') < 1.6)) return;
  m['spot/held'] = 0;
  m['weight/call'] = c.tick;
  m['weight/x'] = m['spot/x'];
  m['weight/z'] = m['spot/z'];
  c.act({ moveProp: 'weight', at: [m['spot/x'], STAGE + 0.05, m['spot/z']] });
  c.act({ setProp: 'weight', active: true });
  c.act({ signal: 'weight/call' });
}

/**
 * The second half. The party goes on in the actors' coats, weapons down, in front of sixty men. The Herald reads the same
 * lines as before, and anyone who watched the play knows where each one is said: they ran, they begged on their knees,
 * they fell. Hit the marks and he never looks up. Miss two, or raise a gun, and he has the guard out first.
 */
const part: { at: Mark; line: (typeof lines)[keyof typeof lines]; kneel?: boolean; seconds: number }[] = [
  { at: 'wingL', line: lines.one, seconds: 11 }, { at: 'apron', line: lines.two, kneel: true, seconds: 12 }, { at: 'trapEast', line: lines.three, kneel: true, seconds: 11 },
];
export function act(c: MissionContext) {
  const m = c.counters, go = (caught: boolean) => { if (caught) m['part/caught'] = 1; c.act({ weaponsLowered: false }); c.act(caught ? lines.caught : lines.now); c.act({ goto: 'Bring him under the scenery' }); };
  if (!host(c).s.weaponsLowered) return go(true);
  const n = m['part/n'] ?? -1;
  if (n < 0) { if (c.elapsed < 3) return; }
  else {
    const cue = part[n];
    if (!cue) { if (since(c, 'part/since') > 3.2) go((m['part/miss'] ?? 0) > 1); return; }
    const hit = c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - areas[cue.at].center[0], p.position[2] - areas[cue.at].center[2]) < 1.7 && (!cue.kneel || p.stance === 'crouch'));
    // Being early is fine. He still finishes the line.
    if (!(hit && since(c, 'part/since') > 5.5) && since(c, 'part/since') < cue.seconds) return;
    if (!hit) m['part/miss'] = (m['part/miss'] ?? 0) + 1;
    c.act({ signal: hit ? 'part/hit' : 'part/miss' });
    if ((m['part/miss'] ?? 0) > 1) return go(true);
  }
  m['part/n'] = n + 1;
  m['part/since'] = c.tick;
  const next = part[n + 1];
  c.act({ target: next ? next.at : null });
  if (next) c.act(next.line);
}

/** Where he stands is a function of the time since the act began, so a restored checkpoint plays on correctly. */
export function perform(c: MissionContext) {
  const act = blocking[c.phase], boss = c.boss('herald'), riding = c.phase === 'act/two';
  if ((!act && !riding) || !boss?.health) return;
  mark(c, 'herald/' + c.phase);
  // Seen through, the party meets the household drawn up on both sides.
  if (c.counters['part/caught'] && mark(c, 'part/guard')) for (const at of ['wingL', 'wingR']) c.act({ spawn: { at, unit: 'manAtArms', count: 2 } });
  const g = host(c), a = g.s.army, v = a.view, i = v.id.indexOf(boss.id);
  const place = (x: number, z: number, yaw: number, walking: boolean) => {
    v.x[i] = x;
    v.z[i] = z;
    v.y[i] = g.world.groundHeight(x, z, STAGE + 0.45);
    v.yaw[i] = yaw;
    v.anim[i] = ANIMS.indexOf(walking ? 'walk' : 'idle');
  };
  if (riding) {
    lights(c);
    if (c.phase !== 'act/two') return;
    // The first jam stops the table for good.
    if ((c.counters['deck/jams'] ?? 0) > 0) mark(c, 'deck/stopped');
    const stopped = since(c, 'deck/stopped'), turn = (since(c, 'herald/act/two') - Math.max(0, stopped)) * 0.62;
    place(X + Math.cos(turn) * 1.15, Z - Math.sin(turn) * 1.15, turn + Math.PI, false);
  } else {
    const points = act.marks.map((m) => areas[m].center), legs = points.map((p, k) => {
      const q = points[(k + 1) % points.length];
      return Math.hypot(q[0] - p[0], q[2] - p[2]) / act.pace;
    });
    let t = since(c, 'herald/' + c.phase) % legs.reduce((sum, s) => sum + s + act.hold, 0), k = 0;
    while (t > act.hold + legs[k]) { t -= act.hold + legs[k]; k++; }
    const f = Math.max(0, t - act.hold) / (legs[k] || 1), p = points[k], q = points[(k + 1) % points.length], x = p[0] + (q[0] - p[0]) * f, z = p[2] + (q[2] - p[2]) * f;
    place(x, z, f > 0 ? Math.atan2(p[0] - q[0], p[2] - q[2]) : Math.atan2(x - areas.house.center[0], z - areas.house.center[2]), f > 0);
  }
  // His staff clears the space around him. Crowding him is the one wrong answer.
  for (const player of g.s.players) {
    const [x, y, z] = player.position;
    if (player.health <= 0 || Math.hypot(x - v.x[i], z - v.z[i]) > (riding ? 1.7 : 2) || Math.abs(y - v.y[i]) > 1.5) continue;
    const key = 'staff/' + player.id, last = since(c, key);
    if (last >= 0 && last < 1.6) continue;
    c.counters[key] = c.tick;
    c.act({ signal: 'herald/staff' });
    if (last >= 0) hurt(g, player, 24, [v.x[i], v.y[i] + 1.3, v.z[i]]);
  }
}
