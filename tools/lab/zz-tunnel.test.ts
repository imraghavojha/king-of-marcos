import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { hidden } from '../../src/sim/director.ts';
import { problems } from '../../src/sim/population.ts';
import { guideOf, startAt } from '../../src/lab/adapter.ts';
import { toWorld } from '../../src/shared/course.ts';
import { inTheWay, Lens, sight } from './view.ts';
import { PACE } from '../../src/shared/gait.ts';
import { levelFor } from './level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { areas, court, held, inHall, LINE, row, seat, sides, start, table, WALK, type Side } from '../../content/missions/06-home-court/places.ts';
import { HOLDS, LEANS } from '../../content/missions/06-home-court/army.ts';
import { boardAt, CLOCK, course, T } from '../../content/missions/06-home-court/board.ts';
import { BARS, BELT, BOX, FRONT, HOOP, HORN, LEASH, LINE as THROW, PHONES, SAINT, WALL } from '../../content/missions/06-home-court/life.ts';
import { lines } from '../../content/missions/06-home-court/lines.ts';
import { Group } from 'three/webgpu';
import { CORNER, OVERLOOK, POST2 } from '../../content/missions/06-home-court/horn.ts';
import { DOOR, eight, GATE, PASSAGE } from '../../content/missions/06-home-court/lead.ts';
import { LOCKER, NOOK, ONE } from '../../content/missions/06-home-court/missing.ts';
import { BALLS, holds, things } from '../../content/missions/06-home-court/ready.ts';
import { above } from '../../content/missions/06-home-court/roof.ts';
import { EDGE, FOOT, HORNS, roofAt } from '../../content/missions/06-home-court/ladder.ts';
import { shape } from '../../src/client/stage/things/index.ts';
import { camp } from '../../src/client/stage/missions/06-camp.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { halted } from '../../content/missions/06-home-court/people.ts';

// Mission 6 in the real hall. One test for each way it can be played, the wrong ones included.
const level = await levelFor('06-home-court');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, ACTS = ['yard', 'doors', 'keys', 'pens', 'out', 'missing', 'ready', 'board', 'dark', 'zero', 'roof', 'star'] as const, STEPS = ['brake', 'snaps', 'tears', 'drops', 'swings', 'runs', 'hits', 'shuts', 'quiet'] as const;
const BRIDGE = court(-1, WALK, LINE), BOARD = court(0, 9.5, 0), UP = seat(-21.4, 5), STAR = areas.star.center;
const begin = (players = 1) => new Game({ seed: 3, mission: '06-home-court', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const shown = (g: Game) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
const act = (g: Game) => g.runtime.id;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
interface How { at?: Vec3 | (Vec3 | undefined)[]; look?: Vec3; buttons?: number; forward?: number; holds?: true; until?(e: SimEvent[], g: Game): boolean; each?(g: Game): void }
/** Plays. Whoever has a place in `at` is held there. Everybody stays healthy. */
function run(g: Game, seconds: number, { at, look, buttons = 0, forward = 0, holds, until, each }: How = {}) {
  const events: SimEvent[] = [], places = at && typeof at[0] === 'number' ? g.s.players.map(() => at as Vec3) : ((at ?? []) as (Vec3 | undefined)[]);
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const spot = places[k];
      if (spot) { p.position = [spot[0], g.world.groundHeight(spot[0], spot[2], spot[1] + 0.6), spot[2]]; p.velocity = [0, 0, 0]; }
      p.health = 100;
      const e = [p.position[0], p.position[1] + 1.62, p.position[2]], d = look && [look[0] - e[0], look[1] - e[1], look[2] - e[2]];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: forward, yaw: d ? Math.atan2(-d[0], -d[2]) : 0, pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: !holds && buttons & (Button.fire | Button.use) && i % 10 ? 0 : buttons });
    });
    each?.(g);
    events.push(...g.tick().events);
    if (until?.(events, g)) break;
  }
  return events;
}
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const when = (events: SimEvent[], phase: string) => events.findIndex((e) => e.type === 'mission' && e.phase === phase);
const soldiers = (g: Game, test: (group: string, at: Vec3, i: number) => boolean) => { const a = g.s.army, v = a.view, out: number[] = []; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && test(a.groups[a.group[i]] ?? '', [v.x[i], v.y[i], v.z[i]], i)) out.push(i); return out; };
const alive = (g: Game, group: string) => soldiers(g, (name) => name === group).length;
const indoors = (at: Vec3) => { const [x, y, z] = inHall(at); return Math.abs(x) < 28 && Math.abs(z) < 35 && y > -1 && y < 12; };
const clear = (g: Game) => { const v = g.s.army.view; for (const i of soldiers(g, () => true).reverse()) ctx(g).retire(v.id[i]); };
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id));
/** From an act on, as a checkpoint or somebody's save would begin it. */
function from(id: (typeof ACTS)[number], players = 1) {
  const g = begin(players);
  startAt(g, id);
  run(g, 0.2);
  assert.equal(act(g), id);
  return g;
}
/** Onto the bridge, and as far as `step`. From there on they do nothing at all. */
function drop(g: Game, step = 'over', places: How['at'] = BRIDGE) {
  const events = run(g, 24, { at: places, look: BOARD, until: (e) => said(e, 'big/brake') });
  assert.ok(said(events, 'big/brake'), 'it has not begun');
  if (step !== 'brake') events.push(...run(g, 90, { until: (e) => said(e, 'big/' + step) }));
  assert.ok(said(events, 'big/' + step), 'never came to ' + step);
  return events;
}

test('tunnel', () => {
  for (const players of [1, 4]) {
    const g = from('board', players), was = new Map<number, string>(), bad: string[] = [];
    const age = () => g.world.course!.age(g.world.course!.piece('board')), wall = (x: number, y: number, z: number) => [0.6, 1.2].some((h) => [0, 1, 2, 3].some((k) => g.world.covered(x, y + h, z, x + 0.3 * Math.cos(k * 1.571), y + h, z + 0.3 * Math.sin(k * 1.571))));
    let last = -1, told = -1;
    const each = () => { const t = age(), v = g.s.army.view, a = g.s.army;
      if (t >= 1 && last < 0) { last = 1; for (let z = -20; z <= 20; z++) console.log('M' + String(z).padStart(4) + ' ' + Array.from({ length: 50 }, (_, i) => { const at = court(-11 - i * 0.5, 0, z), y = g.world.groundHeight(at[0], at[2], at[1] + 0.6), d = y - at[1]; return d > 0.35 ? '^' : d < -0.35 ? 'v' : wall(at[0], y, at[2]) ? '#' : hidden(g, at[0], y, at[2]) ? '.' : 'S'; }).join('')); }
      const men = soldiers(g, (n) => /^(flood|pushers)/.test(n)); if (process.env.MAPLESS === undefined && men.length && was.size < 80) for (const i of men) if (!was.has(v.id[i])) console.log('PLACED', a.groups[a.group[i]], inHall([v.x[i], v.y[i], v.z[i]]).map((q) => q.toFixed(1)).join(' '));
      for (const i of men) if (!was.has(v.id[i])) { const at: Vec3 = [v.x[i], v.y[i], v.z[i]], n = a.groups[a.group[i]]; was.set(v.id[i], n); if (!hidden(g, ...at) || wall(...at)) bad.push(`${n} t${t.toFixed(1)} ${hidden(g, ...at) ? '' : 'SEEN '}${wall(...at) ? 'WALL ' : ''}${inHall(at).map((q) => q.toFixed(1)).join(' ')}`); }
      if (t - told > 0.7 && t < 16) { told = t; const by: Record<string, number[]> = {}; for (const i of men) { const p = inHall([v.x[i], v.y[i], v.z[i]]); (by[a.groups[a.group[i]]] ??= []).push(p[0]); } console.log(`T${players} t${t.toFixed(1)} on court ${men.filter((i) => { const p = inHall([v.x[i], v.y[i], v.z[i]]); return Math.abs(p[0]) < 11.5 && Math.abs(p[2]) < 13; }).length} of ${men.length}: ` + Object.entries(by).map(([k, x]) => `${k} ${Math.min(...x).toFixed(0)}..${Math.max(...x).toFixed(0)}`).join(', ')); } };
    drop(g, 'brake'); run(g, 40, { each, until: (e) => said(e, 'board/falls') });
    console.log(`BAD${players} ${bad.length}: ` + bad.join('; '));
  }
});
