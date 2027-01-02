// KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/start-at.ts 11
// After collecting all missions: same command with --write instead of the number.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Game, type SimOptions } from '../../src/sim/index.ts';
import { LOOK } from '../../src/shared/goals.ts';
import { actTick } from '../../src/sim/acts.ts';
import { record } from '../../content/missions/campaign.ts';
import { startAt } from '../../src/sim/start-at.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from './level.ts';
import { through } from './act-route.ts';

const dir = 'reports/start-at';
type Item = { state: string; at?: Vec3 };
type Group = Record<string, Item>;
const distance = (a?: Vec3, b?: Vec3) => a && b ? Math.round(Math.hypot(...a.map((v,k) => v-b[k]))) : undefined;
const item = (state: unknown, at?: Vec3): Item => ({ state: JSON.stringify(state), at: at && [...at] });
export function facts({s}: Game) {
  const a = s.army, v = a.view, groups: Record<string, number> = {};
  for (let i = 0; i < v.count; i++) {
    const name = a.groups[a.group[i]];
    if (name && a.hp[i] > 0) groups[name] = (groups[name] ?? 0) + 1;
  }
  return {
    player: Object.fromEntries(s.players.map((p,i) => [p.id, item([p.vehicle, p.carrying, s.kit[i].guns], p.position)])),
    props: Object.fromEntries(s.props.map(p => [p.id, item([p.active, s.used.includes(p.id)], p.active ? p.position : undefined)])),
    people: Object.fromEntries(s.people.map(p => [p.id, item([p.kind, p.health !== 0, p.mode, p.player], p.position)])),
    groups: Object.fromEntries(Object.entries(groups).map(([key,n]) => [key, item(n)])),
    vehicles: Object.fromEntries(s.vehicles.map(v => [v.tag ?? '#' + v.id, item([v.kind, v.health > 0, !!v.throttleLocked, v.occupants], v.position)])),
    // A quiet, unmarked goal receives its default caption in guidance(),
    // one tick earlier on a live transition than on a fresh game.
    goal: { objective: item([s.objective?.id, s.objective?.goal ?? (s.objective?.target ? undefined : LOOK)], s.objective?.target ?? undefined) },
    counters: Object.fromEntries(Object.entries(s.counters).map(([k,n]) => [k, item(n)])),
  } satisfies Record<string, Group>;
}
type Facts = ReturnType<typeof facts>;
function matches(a: Item, b: Item, category: string) {
  if (!a || !b || a.state !== b.state) return false;
  if (!a.at || !b.at) return a.at === b.at;
  const [x,y,z] = a.at, [u,v,w] = b.at;
  // A crew can stand beside a mark. An interaction or a goal must be the same point.
  return Math.abs(y-v) <= 1 && Math.hypot(x-u,z-w) <= (category === 'player' ? 5 : category === 'people' ? 2 : 0.5);
}
export function differences(a: Facts, b: Facts, reads: Set<string>) {
  const diff: Record<string,string[]> = {};
  for (const k of Object.keys(a) as (keyof Facts)[]) {
    const left: Group = a[k], right: Group = b[k];
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    const changed = [...keys].filter(id => (k !== 'counters' || reads.has(id)) && !matches(left[id], right[id], k));
    if (changed.length) diff[k] = changed;
  }
  return diff;
}

// A self-contained closing film can be playable with older rooms different.
// Check the actual ending, in both worlds. No dialogue, choices, new tasks,
// missing friends, or early completion can qualify through this check.
function ending(g: Game) {
  const {s} = g, act = g.mission.acts!.at(-1)!;
  if (s.objective?.id !== act.id || !act.resumeAt || s.objective.target || act.goal || !act.quiet) return;
  const films: string[] = [];
  for (let tick = 1; tick <= 600; tick++) {
    s.time++;
    g.events.length = 0;
    actTick(g);
    for (const e of g.events) {
      if (e.type === 'line') return;
      if (e.type !== 'mission') continue;
      if (Object.keys(record({},e.phase)).length) return;
      if (e.phase.startsWith('film/')) films.push(e.phase);
    }
    if (s.objective?.target || (s.objective?.goal && s.objective.goal !== LOOK) || s.players.some(p => p.health <= 0)) return;
    if (!s.objective) return films.length ? { tick, films } : undefined;
  }
}
export type Row = { id: string; diff: Record<string,string[]>; missed: string[]; film?: string; bot?: number; player?: number; goal?: number };
export function allowed(rows: Row[]) {
  return rows.filter(r => {
    if (r.diff.skip || r.diff.player || r.diff.goal) return false;
    return r.film || (!r.missed.length && !Object.keys(r.diff).length);
  }).map(r => r.id);
}

// Capture a real, unassisted bot game for the same check without a second
// playthrough. Keep only the first arrival in each act, never an act restart.
export function capture(g: Game, folder: string) {
  const path = folder + '/' + g.mission.id + '.entries.json';
  const entries: Record<string, { tick: number; state: Facts }> = {};
  mkdirSync(folder, {recursive:true});
  return () => {
    const id = g.runtime.id;
    if (!id || Object.hasOwn(entries,id)) return;
    entries[id] = { tick:g.s.time, state:facts(g) };
    writeFileSync(path, JSON.stringify(entries));
  };
}

export async function measure(mission: string, level: Promise<() => SimOptions>, save = false, half?: 0 | 1) {
  const g = new Game({mission,seed:1,players:[{id:0,character:'raghav',name:''}]}, (await level)());
  const path = process.env.KOM_ENTRIES && process.env.KOM_ENTRIES + '/' + mission + '.entries.json';
  const bot: Record<string, {tick:number; state:Facts}> = path && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const base = g.save(), expected: { state: Facts; missed: string[]; reads: Set<string> }[] = [];
  // Observe actual lookups (including computed names) from entry onward.
  // Keep the proxy out of checkpoints.
  const counters = g.s.counters;
  const watched = new Proxy(counters, {
    get(obj,key) {
      if (typeof key === 'string') for (const row of expected) row.reads.add(key);
      return Reflect.get(obj,key);
    },
  });
  let last: ReturnType<Game['copy']> | undefined;
  try {
    through(g, missed => {
      g.s.counters = counters;
      expected.push({state:facts(g), missed, reads:new Set()});
      const final = g.mission.acts!.at(-1)!;
      if (half !== 0 && final.resumeAt && final.quiet && !final.goal && g.runtime.id === final.id && !g.s.objective?.target) last = g.copy();
      g.s.counters = watched;
    });
    g.s.counters = counters;
    if (last) g.restore(last);
    const closing = last && ending(g);
    const rows: Row[] = [];
    const split = Math.ceil(expected.length/2);
    for (const [i,act] of g.mission.acts!.entries()) {
      if (half !== undefined && half !== Number(i >= split)) continue;
      g.restore(base);
      const { state, missed, reads } = expected[i], real = bot[act.id];
      startAt(g,act.id);
      const actual = facts(g), reference = real?.state ?? state;
      const diff = differences(reference,actual,reads);
      const trial = closing && i === expected.length-1 && !diff.player && !diff.goal;
      const end = trial ? ending(g) : undefined;
      if (save && i === expected.length-1 && act.resumeAt) console.log('finale', reference.player[0], actual.player[0], closing, end);
      const film = end && JSON.stringify(end) === JSON.stringify(closing) ? end.films.join(',') : undefined;
      if (trial) { g.restore(base); startAt(g,act.id); }
      g.tick();
      if (g.runtime.id !== act.id) diff.skip = [g.runtime.id || 'end'];
      rows.push({id:act.id, diff, missed:real ? [] : missed, film:diff.skip ? undefined : film, bot: real?.tick,
        player: distance(reference.player[0].at, actual.player[0].at),
        goal: distance(reference.goal.objective.at, actual.goal.objective.at)});
      if (save) console.log(mission,act.id, JSON.stringify(diff).slice(0,135),missed);
    }
    if (save) {
      mkdirSync(dir,{recursive:true});
      const path = dir+'/'+mission;
      if (half === undefined) writeFileSync(path+'.json', JSON.stringify(rows));
      else {
        writeFileSync(path+'.'+half+'.json', JSON.stringify(rows));
        if (existsSync(path+'.'+(1-half)+'.json')) {
          const all = [0,1].flatMap(k => JSON.parse(readFileSync(path+'.'+k+'.json','utf8')));
          writeFileSync(path+'.json', JSON.stringify(all));
        }
      }
    }
    return rows;
  } finally { g.world.rest(); }
}

const evidence = 'docs/evidence/codex/start-at.md', manifest = 'src/sim/continuations.ts';
const generated = (table: Record<string,string[]>) =>
  '// Generated by tools/lab/start-at.ts --write. See docs/evidence/codex/start-at.md.\n' +
  'export const continuations: Readonly<Record<string, readonly string[]>> = {\n' +
  Object.entries(table).map(([id,names]) => '  '+JSON.stringify(id)+': '+JSON.stringify(names)+',').join('\n')+'\n};\n';

async function write() {
  const table: Record<string,string[]> = {}, lines = ['| Mission | Act | Reference | Differences | Continue |','|---|---|---|---|---|'];
  for (const mission of CAMPAIGN) {
    const acts = (await loadMission(mission)).acts!;
    const rows: Row[] = JSON.parse(readFileSync(dir+'/'+mission+'.json','utf8'));
    if (acts.length !== rows.length || acts.some((a,i) => rows[i].id !== a.id)) throw Error('Incomplete: '+mission);
    const safe = table[mission] = allowed(rows);
    if (safe[0] !== acts[0].id) throw Error('Opening differs: '+mission);
    let last = safe[0];
    for (const row of rows) {
      if (safe.includes(row.id)) last = row.id;
      const ref = row.bot !== undefined ? 'bot '+row.bot : row.missed.length ? 'staged after '+row.missed[0] : 'logic';
      const details = Object.entries(row.diff).map(([k,ids]) => {
        const metres = k === 'player' ? row.player : k === 'goal' ? row.goal : undefined;
        if (metres) return k+' '+metres+' m';
        if (k === 'player') return 'player or seat';
        if (k === 'goal') return 'goal';
        // Put the names the mission uses before incidental traffic and dressing.
        const sorted = ids.slice().sort((a,b) => Number(/^(life|sim|car)\//.test(a))-Number(/^(life|sim|car)\//.test(b)));
        return k+' '+sorted.slice(0,2).join(', ')+(ids.length>2?' +'+(ids.length-2):'');
      }).join(' · ');
      lines.push('| '+[mission.slice(0,2), row.id, ref, (details || 'same')+(row.film?' · matched '+row.film:''),last].join(' | ')+' |');
    }
  }
  const heading = readFileSync(evidence,'utf8').split('## Comparisons')[0];
  writeFileSync(evidence, heading+'## Comparisons\n\n'+lines.join('\n')+'\n');
  writeFileSync(manifest, generated(table));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--write') await write();
  else for (const id of process.argv.slice(2)) {
    const [number,part] = id.split(':');
    if (part && part !== '0' && part !== '1') throw Error('Expected :0 or :1');
    const mission = CAMPAIGN.find(m => m === number || m.startsWith(number+'-'));
    if (!mission) throw Error('Expected a mission number, got '+id);
    await measure(mission, levelFor(mission), true, part ? part === '0' ? 0 : 1 : undefined);
  }
}
