// The hand of next-mission.mjs in the simulation of a mission: begins it at its last act and helps where somebody would have to go or press. Nothing here runs in the game.
import { startAt } from '../../src/sim/start-at.ts';

/** Seconds he only stands there, then goes to the goal and uses what is there, and when the test ends the mission with its own hand. */
const ALONE = 12, FORCE = 110;
/** What the acts before would have left behind and nobody can do from here. 2: the two cars of Walt's people have come home. 7: the dam has broken and its wave is over. */
const SET = { '02-toll-road': ['home/one', 'home/two'], '07-high-water': ['dam/breaks', 'wave/over'] };
/** 16: the marks lead him round the desk in short steps, the hand puts him beside the free chair. */
const GO = { '16-first-day': 'seat' };
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export function lastAct(g) {
  const act = g.mission.acts.at(-1).id; startAt(g, act);
  const told = { act: g.s.objective?.id, films: [], helped: [], forced: false }, began = g.s.time;
  const before = () => {
    const { s } = g, t = (s.time - began) / 30; if (!s.objective) return;
    for (const p of s.players) if (p.health > 0) p.health = 100;
    if (t < ALONE || (s.time - began) % 90) return;
    for (const key of SET[g.mission.id] ?? []) if (s.counters[key] === undefined) { s.counters[key] = s.time; told.helped.push(key); }
    if (t > FORCE) { if (!told.forced) { told.forced = true; s.next = 'complete'; } return; }
    const to = s.props.find((p) => p.active && p.id === GO[g.mission.id])?.position ?? s.objective.target;
    if (to) for (const p of s.players) if (flat(p.position, to) > 2.5 && p.vehicle === null) { p.position = [to[0], g.world.groundHeight(to[0], to[2], to[1] + 0.6), to[2]]; if (!Number.isFinite(p.position[1])) p.position[1] = to[1]; p.velocity = [0, 0, 0]; told.helped.push(`goal ${t.toFixed(0)} s`); }
    s.props.forEach((p, i) => { const d = g.mission.props?.[i]; if (p.active && d?.says && s.players.some((q) => flat(q.position, p.position) < 4 && Math.abs(q.position[1] - p.position[1]) < 3)) { g.runtime.activate(i); told.helped.push(`${p.id} ${t.toFixed(0)} s`); } });
  };
  const after = (events) => { for (const e of events) if (e.type === 'mission') { if (e.phase.startsWith('film/')) told.films.push(e.phase.slice(5)); if (e.phase === 'complete') { told.seconds = Math.round((g.s.time - began) / 3) / 10; told.complete = true; } } };
  return { told, before, after };
}
