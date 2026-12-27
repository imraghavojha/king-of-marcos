import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState } from '../../../src/shared/types.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { host } from '../06-home-court/host.ts';

// The Herald's company fights in turns: in his act, and with real swords and on the way to the bus for whoever is alone. As many men as ever, and every blow costs what it always did. Of 177 downs with four players
// 36 came from a second hit within two seconds, nearly always a bolt drawn before the first had landed, and 24 from a bolt that was meant for a friend: whoever it hit had not been told.
//
//   Nobody draws on a player while somebody else is about to strike him, nor in the moment after it. He goes for somebody else meanwhile, or finds a better place.
//   Nobody looses through a friend of the one he aims at. He keeps his bow up until the line is free, for a second at most, and then draws anew.
//
// Whoever waits for his turn is not seen waiting: he shakes his weapon, points at them, holds his shield or his bow ready and shifts his ground.
//
// Not on hard.
type C = MissionContext;
const BOWS = new Set([UNITS.indexOf('crossbowman'), UNITS.indexOf('pavise')]);
/** On the causeway there is nothing to stand behind, and it is the only way for whoever does not swim: 9 of 13 who went down there had no cover within six metres.
 * So much time to get on, or to shoot back. */
const BARE = 80;
/** Ticks after a blow or a loosed bolt before the next man begins. A bowman needs one and a half seconds himself, so two bolts lie at least two apart.
 * More for whoever is alone: he has no friend who takes the next one off him. */
export const after = (c: C) => (c.players.length > 1 ? 24 : c.id === 'bridge' ? BARE : 36);
/** Metres beside a bolt's way that are too close, how far it is dangerous, and ticks for which he waits. */
const WIDE = 0.75, FAR = 45, WAITS = 30;

/** Another player who stands where this bolt will pass. */
export function between(c: C, i: number, whom: PlayerState): PlayerState | undefined {
  const { world, s } = host(c), { army: a } = s, v = a.view, x = v.x[i], y = v.y[i] + 1.42, z = v.z[i];
  const dx = a.aimX[i] - x, dy = a.aimY[i] - y, dz = a.aimZ[i] - z, d = Math.max(0.1, Math.hypot(dx, dz));
  return s.players.find((p) => {
    if (p.id === whom.id || p.health <= 0) return false;
    const [X, Y, Z] = p.position, along = ((X - x) * dx + (Z - z) * dz) / d, high = y + (dy * along) / d;
    return along > 0.5 && along < FAR && Math.abs((X - x) * dz - (Z - z) * dx) / d < WIDE && high > Y - 0.3 && high < Y + 2 && !world.covered(x, y, z, X, Y + 1, Z);
  });
}
/** Every tick of his act, from the moment he fights himself. */
export function turns(c: C) {
  const g = host(c), { army: a, players, time } = g.s, v = a.view, m = c.counters, pause = after(c);
  if (g.s.difficulty === 'hard') return;
  for (let i = 0; i < v.count; i++) {
    if (!a.wind[i] || a.hp[i] <= 0 || a.boss[i]) continue;
    const p = players[g.playerIndex(a.target[i])], bow = BOWS.has(v.unit[i]);
    if (!p || p.health <= 0) continue;
    const key = 'turns/' + v.id[i];
    if (a.wind[i] > 2 && m[key] !== undefined) delete m[key];
    if (bow && a.wind[i] === 1) {
      if (!between(c, i, p)) delete m[key];
      else if ((m[key] = (m[key] ?? 0) + 1) <= WAITS) a.wind[i] = 2;
      else { delete m[key]; a.wind[i] = 0; a.delay[i] = Math.max(a.delay[i], 15); continue; }
    }
    const guard = guardOf(g, p), until = time + a.wind[i] + pause;
    guard.shot = Math.max(guard.shot, until);
    // With friends about, swords follow each other as they do everywhere. Alone there is nobody to take the second one off him.
    if (bow || players.length < 2) guard.strike = Math.max(guard.strike, until);
  }
  // Whoever has the staff over him has enough to look at.
  const him = c.id !== 'herald' || m['boss/herald/blow'] === undefined ? -1 : a.boss.findIndex((n, i) => n > 0 && a.hp[i] > 0 && a.groups[a.group[i]] === 'herald');
  if (him >= 0) for (const p of players) if (Math.hypot(p.position[0] - v.x[him], p.position[2] - v.z[him]) < 4) {
    const guard = guardOf(g, p);
    guard.shot = Math.max(guard.shot, time + pause);
    guard.strike = Math.max(guard.strike, time + pause);
  }
}

const [IDLE, WALK, BRACE, WALL, CHEER, POINT] = (['idle', 'walk', 'brace', 'shieldWall', 'cheer', 'point'] as const).map((n) => ANIMS.indexOf(n));
/** One round of it in ticks: he threatens, holds himself ready, and takes a step or two to one side, the next time to the other. */
const ROUND = 170, THREAT = 36, POINTS = 66, SHIFTS = 118, PACE = 1.2;
/** After the army has moved. Only for those who would stand there with their hands down. */
export function restless(c: C) {
  const g = host(c), { army: a, players, time } = g.s, v = a.view, w = g.world;
  if (g.s.difficulty === 'hard') return;
  for (let i = 0; i < v.count; i++) {
    if (v.anim[i] !== IDLE || a.hp[i] <= 0 || v.pose[i] || a.boss[i] || a.wind[i] || a.passive[i] || a.panic[i] || a.stun[i]) continue;
    const x = v.x[i], z = v.z[i];
    if (!players.some((p) => p.health > 0 && Math.hypot(p.position[0] - x, p.position[2] - z) < 40)) continue;
    const t = time + v.id[i] * 53, beat = t % ROUND;
    v.anim[i] = beat < THREAT ? CHEER : beat < POINTS ? POINT : v.shield[i] ? WALL : BRACE;
    if (beat < SHIFTS || (a.deployed[i] && v.shield[i])) continue;
    // Never into somebody, off an edge or against a wall. If there is no room on that side he takes the other, and if there is none at all he only holds himself ready.
    const first = Math.floor(t / ROUND) % 2 ? 1 : -1, step = (PACE * Math.sin((Math.PI * (beat - SHIFTS)) / (ROUND - SHIFTS))) / 30, X = Math.cos(v.yaw[i]), Z = -Math.sin(v.yaw[i]);
    const side = [first, -first].find((s) => {
      const level = (far: number) => Math.abs(w.groundHeight(x + X * s * far, z + Z * s * far, v.y[i] + 0.4) - v.y[i]) < 0.2;
      if (!level(0.05) || !level(0.45) || w.blocked(x + X * s * 0.15, v.y[i], z + Z * s * 0.15, 0.3, 1.66)) return false;
      for (let k = 0; k < v.count; k++) if (k !== i && a.hp[k] > 0 && Math.abs(v.y[k] - v.y[i]) < 1.5 && ((v.x[k] - x) * X + (v.z[k] - z) * Z) * s > 0 && Math.hypot(v.x[k] - x, v.z[k] - z) < 0.95) return false;
      return true;
    });
    if (!side) continue;
    // placed: at most a few centimetres a tick, and `side` above has already asked the ground, the walls and everybody beside him for this very way.
    v.x[i] += X * side * step; v.z[i] += Z * side * step;
    v.y[i] = w.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
    v.anim[i] = WALK;
  }
}
