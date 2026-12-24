// Tactics, habits and answers together with their hooks, for tests. director.ts and the others belong to somebody else,
// so the lines that connect them are patches in src/sim/choice/hooks. As long as they have not been applied, this copies the
// simulation to a temporary folder, applies them there and plays that. So the hooks themselves are tested too.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { CharacterId, Vec3 } from '../../src/shared/types.ts';
import type { Panel } from '../../src/shared/city.ts';
import type { Act, Game as Played, Mission } from '../../src/sim/index.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, building, config, wall } from './arenas.ts';

const root = fileURLToPath(new URL('../../', import.meta.url)),
  hooks = join(root, 'src/sim/choice/hooks');
function patched() {
  if (readFileSync(join(root, 'src/sim/director.ts'), 'utf8').includes('split(g, x)')) return root;
  const sum = createHash('sha256'),
    files = (dir: string): string[] => readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|patch)$/.test(f)).sort().map((f) => join(root, dir, f));
  for (const f of [...files('src/sim'), ...files('src/shared')]) sum.update(f).update(readFileSync(f));
  const out = join(tmpdir(), 'kom-choice-' + sum.digest('hex').slice(0, 16));
  if (existsSync(out)) return out;
  // Several test files may get here at once. Whoever is last finds it done.
  const half = `${out}.${process.pid}`;
  mkdirSync(half, { recursive: true });
  // The simulation reads one small table from the tools, and package.json says that these are modules.
  for (const f of ['tools', 'content', 'package.json']) symlinkSync(join(root, f), join(half, f));
  for (const dir of ['sim', 'shared']) cpSync(join(root, 'src', dir), join(half, 'src', dir), { recursive: true });
  try {
    for (const f of readdirSync(hooks).sort()) execFileSync('git', ['apply', '--include=src/*', join(hooks, f)], { cwd: half, stdio: 'pipe', env: { ...process.env, GIT_CEILING_DIRECTORIES: tmpdir() } });
    renameSync(half, out);
  } catch (e) {
    rmSync(half, { recursive: true, force: true });
    if (!existsSync(out)) throw new Error('A patch in src/sim/choice/hooks no longer fits. Its file has changed since: ' + String((e as { stderr?: Buffer }).stderr ?? e));
  }
  return out;
}
export const home = patched();
const load = (file: string) => import(pathToFileURL(join(home, 'src/sim', file)).href);
export const { Game }: typeof import('../../src/sim/index.ts') = await load('index.ts');
export const { wound, explode, hurt, shoot }: typeof import('../../src/sim/combat.ts') = await load('combat.ts');
export const { limitOf, hunters, hidden }: typeof import('../../src/sim/director.ts') = await load('director.ts');
export const { BANDS }: typeof import('../../src/sim/choice.ts') = await load('choice.ts');
export const { doings, wits, TACTICS, WITS, mindTick }: typeof import('../../src/sim/tactics.ts') = await load('tactics.ts');
export const { habitOf, taste, keep, recall, HABITS, memory }: typeof import('../../src/sim/habits.ts') = await load('habits.ts');
export const { army, active, ANSWERS, leads }: typeof import('../../src/sim/answers.ts') = await load('answers.ts');
const { combinations }: typeof import('../../src/sim/director.ts') = await load('director.ts');
export const { LEVELS }: typeof import('../../src/sim/difficulty.ts') = await load('difficulty.ts');
export const { warned, RULES }: typeof import('../../src/sim/pressure.ts') = await load('pressure.ts');
export const { registerPlan }: typeof import('../../src/sim/bands.ts') = await load('bands.ts');
export const { strength }: typeof import('../../src/sim/army.ts') = await load('army.ts');
export type Game = Played;
export type Difficulty = 'easy' | 'regular' | 'hard';

/** Nine houses in a grid of streets, 100 m each way. Each has a door to the south, except the one in the middle. */
const panels: Panel[] = [];
for (const x of [-30, 0, 30])
  for (const z of [-30, 0, 30]) {
    const side = (at: Vec3, half: Vec3, more: Partial<Panel> = {}) => panels.push(wall(at, half, { health: 1e9, ...more }));
    side([x, 1.5, z - 7], [7, 1.5, 0.1]);
    side([x - 7, 1.5, z], [0.1, 1.5, 7]);
    side([x + 7, 1.5, z], [0.1, 1.5, 7]);
    side([x, 1.5, z + 7], [7, 1.5, 0.1], x || z ? { opening: [-1, -1.5, 1, 1.2] } : {});
    side([x, 0.05, z], [7, 0.05, 7], { kind: 'floor' });
    side([x, 3.1, z], [7, 0.1, 7], { kind: 'roof' });
  }
export const areas: Mission['areas'] = {
  town: polygon([[-50, -50], [50, -50], [50, 50], [-50, 50]], 1.5, 3),
  gate: { center: [45, 0, -45], radius: 4 },
};
export interface TownOptions {
  players?: number;
  seed?: number;
  difficulty?: Difficulty;
  start?: Vec3;
  act?: Partial<Act>;
  mission?: Partial<Mission>;
  habits?: (readonly number[] | undefined)[];
}
/** The director's own groups of ordinary men and nothing else, unless `act` says otherwise: not those with a plan of
 * their own from groups/, whatever is registered there. For them write `bands: undefined`. */
export function town({ players = 1, seed = 1, difficulty = 'regular', start = [-15, 0, 15], act = {}, mission = {}, habits = [] }: TownOptions = {}, truck = false) {
  const c = config(seed, players),
    pressure = { limit: 12, mobs: false, specials: false, ...act.pressure };
  if (!('bands' in pressure)) pressure.bands = (pressure.mix ?? combinations).map((m) => m.id);
  const g = new Game(
    { ...c, difficulty, players: c.players.map((p, i) => ({ ...p, habits: habits[i] })) },
    {
      mission: arena({ start, areas, ...mission, acts: [{ id: 'town', region: ['town'], beacon: 'gate', population: [], quiet: true, done: () => false, ...act, pressure }] }),
      buildings: [building(...panels)],
      capacity: 1500,
    },
  );
  // Quiet, so that nobody lives in these streets, and then the director after all.
  g.s.acts.filled[0] = true;
  g.s.director.enabled = true;
  if (truck) g.runtime.act({ vehicle: 'pickup', at: [-15, 0, -15], tag: 'truck' });
  return g;
}
export const member = (id: number, habits?: readonly number[]) => ({ id, character: 'aadin' as CharacterId, name: '', habits });
/** Plays so many ticks. Nobody dies, unless `mortal`. */
export function run(g: Game, ticks: number, each?: (events: ReturnType<Game['tick']>['events']) => unknown, mortal = false) {
  for (let t = 0; t < ticks; t++) {
    const { events } = g.tick();
    if (!mortal) for (const p of g.s.players) p.health = 100;
    if (each?.(events) === false) return;
  }
}
/** Somebody who defends himself: one man every so many ticks, the closest first. Returns the man's slot. */
export function defend(g: Game, every = 40, reach = 40, who = 0) {
  const p = g.s.players[who],
    v = g.s.army.view;
  if (!p || g.s.time % every) return -1;
  let best = -1,
    d = reach;
  for (let i = 0; i < v.count; i++) {
    const r = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
    if (g.s.army.hp[i] > 0 && !v.pose[i] && r < d) {
      d = r;
      best = i;
    }
  }
  if (best >= 0) wound(g, best, 999, [0, 0, 0], 'bullet');
  return best;
}
export interface Heard {
  at: number;
  band: string;
  goal: string;
  /** In eighths of a turn. */
  side: number;
  /** How they came. Only for ordinary men who came for the players. */
  tactic?: string;
  place: Vec3;
}
const counted = new WeakMap<Game, number>();
/** The encounter that began in this tick. The players only hear who and what for. */
export function words(g: Game, events: Readonly<ReturnType<Game['tick']>['events']>): Heard | undefined {
  const count = TACTICS.reduce((n, t) => n + (g.s.counters['tactic/' + t] ?? 0), 0),
    fresh = count > (counted.get(g) ?? 0);
  counted.set(g, count);
  for (const e of events) {
    const [kind, band, goal] = e.type === 'mission' ? e.phase.split('/') : [];
    if (kind !== 'encounter' || goal === 'leave' || e.type !== 'mission') continue;
    const said = g.s.acts.said.findLast((x) => x.band === band && x.goal === goal);
    return { at: g.s.time, band, goal, side: said?.side ?? -1, place: e.at as Vec3, ...(fresh && { tactic: doings(g).past.at(-1) }) };
  }
}
/**
 * Does something at the beginning of the next tick, as a weapon does. Whatever happens between two ticks is not heard
 * by anybody: the list of events starts empty.
 */
export function inside(g: Game, what: () => void) {
  const kit = g.s.kit[0],
    { frame } = kit;
  Object.defineProperty(kit, 'frame', {
    configurable: true,
    enumerable: true,
    get() {
      Object.defineProperty(kit, 'frame', { value: frame, writable: true, configurable: true, enumerable: true });
      what();
      return frame;
    },
  });
}
