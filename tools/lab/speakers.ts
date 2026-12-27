// Who says it, and is somebody there? Every line of a mission, from real games in the simulation with the people of the stage, without a picture and without the GPU.
//
//   node --experimental-strip-types --no-warnings tools/lab/speakers.ts 01 [--seconds 60] [--crews 1,2] [--out reports/speakers]
//
// Each act is begun by itself and played by somebody who plays like a person. When a line is given, `locate()` is asked what the game would ask it.
// source: player, soldier, actor, thing (a radio, a loudspeaker, a door somebody stands behind), air (off the screen on purpose), near (nobody was found, it is said from
// the players' side), goal (nobody was found and it comes out of the goal: never again).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { ANIMS, CHARACTERS } from '../../src/shared/constants.ts';
import { mouths } from '../../src/sim/voices.ts';
import { locate } from '../../src/client/stage/lines.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { ROOT } from './level.ts';
import { Stage } from './witness.ts';
import { book, play } from './words.ts';

export interface Said { who: string; text: string; source: string; body: string; /** Metres from the nearest player. */ far: number; act: string; times: number; /** Nobody has said it in these games. It was asked every five seconds in every act who would, and this is the best answer. */ asked?: true }
const DEATH = ANIMS.indexOf('death'), flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** What `locate()` makes of one line, and whether somebody really stands there. */
export function judge(e: Extract<SimEvent, { type: 'line' }>, s: Snapshot, frame: Parameters<typeof locate>[1]): Omit<Said, 'act' | 'times' | 'who' | 'text'> {
  const at = locate(e, frame), far = Math.round(Math.min(...s.players.map((p) => flat(p.position, at.position)))), goal = s.objective?.target;
  let source: string = at.source, body = at.entity === undefined ? '' : String(at.entity);
  if (at.source === 'soldier') { const i = s.soldiers.id.indexOf(at.entity as number); if (i < 0 || i >= s.soldiers.count || s.soldiers.anim[i] === DEATH) source = 'corpse'; }
  if (at.source === 'party') source = goal && flat(goal, at.position) < 0.6 && far > 1 ? 'goal' : 'near';
  // Nobody of that name is there, and the nearest one says it.
  if ((at as { guess?: true }).guess) source += '?';
  return { source, body, far };
}

export async function listen(mission: string, crews: number[], seconds: number, all: ReadonlyMap<string, string>, tell: (text: string) => void = () => {}): Promise<{ lines: Map<string, Said>; broken: string[] }> {
  const lines = new Map<string, Said>(), broken: string[] = [], best = new Map<string, Said>(), rank = (l: { source: string }) => (l.source === 'goal' ? 0 : l.source === 'corpse' ? 1 : l.source === 'near' ? 2 : l.source.endsWith('?') ? 3 : l.source === 'air' ? 4 : 5), score = await loadScore(mission), acts = ((await loadMission(mission)) as { acts?: { id: string }[] }).acts?.map((a) => a.id) ?? [''];
  if (!score) broken.push('no stage script');
  for (const crew of crews) for (const act of acts) {
    const stage = new Stage(score ?? (() => {})), queue: SimEvent[] = [];
    let blind = '';
    const take = await play({ mission, seed: 1 + crew, crew, minutes: seconds / 60, act: act || undefined }, 240, (g, s, events) => {
      queue.push(...events);
      const said = events.filter((e) => e.type === 'line');
      if (!said.length && s.tick % 6 && s.tick % 150) return;
      let frame;
      try { frame = stage.read(g, s, queue.splice(0)); } catch (error) { blind ||= String((error as Error).stack).split('\n').slice(0, 2).join(' '); return; }
      for (const e of said) {
        const now = judge(e, s, frame), key = e.speaker + '|' + e.id, was = lines.get(key);
        // The worst of all the times it was said.
        best.delete(e.id);
        if (!was || (now.source === 'goal' && was.source !== 'goal')) lines.set(key, { who: e.speaker, text: e.id, ...now, act: s.objective?.id ?? '', times: (was?.times ?? 0) + 1 }); else was.times++;
      }
      if (s.tick % 150 === 0 && s.objective) for (const [id, speaker] of all) if (!lines.has(speaker + '|' + id)) {
        const by = mouths(g, speaker, id), now = judge({ type: 'line', speaker, id, ...(by.length > 0 && { by }) }, s, frame), was = best.get(id);
        if (!was || rank(now) > rank(was) || (rank(now) === rank(was) && now.far < was.far)) best.set(id, { who: speaker, text: id, ...now, act: s.objective.id, times: 0, asked: true });
      }
    });
    if (take.broken || blind) broken.push(`${act}, ${crew}: ${take.broken ?? ''} ${blind}`);
    tell(`${mission} ${act} with ${crew}: ${Math.round(take.seconds)} s, ${lines.size} lines heard so far`);
  }
  for (const l of best.values()) lines.set(l.who + '|' + l.text, l);
  return { lines, broken };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), option = (name: string, otherwise: string) => { const i = args.indexOf('--' + name); return i < 0 ? otherwise : args[i + 1]; };
  const out = resolve(option('out', join(ROOT, 'reports/speakers'))), wanted = args.filter((a) => /^\d\d$/.test(a));
  mkdirSync(out, { recursive: true });
  for (const mission of CAMPAIGN.filter((id) => !wanted.length || wanted.includes(id.slice(0, 2)))) {
    const all = await book(mission), { lines, broken } = await listen(mission, option('crews', '1,2').split(',').map(Number), Number(option('seconds', '60')), all, (t) => console.error(t));
    const rows = [...all].map(([text, who]): Said => lines.get(who + '|' + text) ?? { who, text, source: 'not said', body: '', far: 0, act: '', times: 0 });
    for (const [key, l] of lines) if (!all.has(l.text) && !rows.some((r) => r.who + '|' + r.text === key)) rows.push(l);
    const own = (r: Said) => r.who === 'player' || (CHARACTERS as readonly string[]).includes(r.who), count = (list: Said[]) => Object.entries(Object.groupBy(list, (r) => r.source)).map(([k, l]) => `${k} ${l!.length}`).join(', ');
    writeFileSync(join(out, mission + '.json'), JSON.stringify(rows, null, 1));
    writeFileSync(join(out, mission + '.md'), `# ${mission}\n\nPlayers' lines: ${count(rows.filter(own))}. Everybody else's: ${count(rows.filter((r) => !own(r)))}.${broken.length ? `\n\nBroken: ${broken.join('; ')}` : ''}\n\n| who | line | act | said by | body | m |\n|---|---|---|---|---|---|\n${rows.map((r) => `| ${r.who} | ${r.text} | ${r.act} | ${r.source}${r.asked ? ' (asked)' : ''} | ${r.body} | ${r.source === 'not said' ? '' : r.far} |`).join('\n')}\n`);
    console.log(`${mission}: ${rows.filter((r) => !own(r)).length} lines by others: ${count(rows.filter((r) => !own(r)))}${broken.length ? ` BROKEN ${broken.length}: ${broken[0].slice(0, 200)}` : ''}`);
  }
}
