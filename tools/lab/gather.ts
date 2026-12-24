import type { Result } from './play.ts';

export interface Problem { rule: string; act: string; what: string; at: number[]; tick: number; games: number; r: Result; f: Result['failures'][number] | null; report?: string }

/** The same rule broken in the same act is one problem, however many players ran into it. */
export function gather(results: Result[]): Problem[] {
  const groups = new Map<string, { r: Result; f: Result['failures'][number] }[]>(), problems: Problem[] = [];
  for (const r of results) for (const f of r.failures) { const place = f.rule.startsWith('moment') ? f.part ?? '' : ['stuck', 'inside a wall', 'below ground'].includes(f.rule) ? `${Math.round(f.at[0] / 12)},${Math.round(f.at[2] / 12)}` : '', key = `${f.rule}|${f.act}|${place}`, list = groups.get(key); if (list) list.push({ r, f }); else groups.set(key, [{ r, f }]); }
  for (const list of groups.values()) {
    // Somebody who plays along and still misses it is the worst case, and the one to look at first.
    const { r, f } = list.find((x) => x.r.job.who === 'moment, plays along') ?? list.reduce((a, b) => (b.f.tick < a.f.tick ? b : a)); const tried = [...new Set(list.map((x) => x.r.job.who.replace('moment, ', '')))];
    problems.push({ ...f, ...(f.rule === 'moment missed' && { what: `"${f.part}" missed by whoever ${tried.join(', ')}. ${f.what}` }), ...(f.rule === 'moment never began' && { what: `nothing big began for whoever ${tried.join(', ')}` }), ...(f.rule === 'stranger lost' && list.length > 1 && { what: `${list.length} strangers got lost here. The first: ${f.what}` }), games: new Set(list.map((x) => x.r)).size, r, f }); }
  // Rule 6. An act that takes the same time for everybody is ended by a clock. One player who ended it sooner is enough to clear it.
  const ends = new Map<string, { r: Result; ticks: number; end: number }[]>();
  for (const r of results) for (const a of r.acts) if (!a.big) { const list = ends.get(a.id), e = { r, ticks: a.ticks, end: a.end }; if (list) list.push(e); else ends.set(a.id, [e]); }
  for (const [act, list] of ends) {
    const ticks = list.map((e) => e.ticks), least = Math.min(...ticks), most = Math.max(...ticks), who = new Set(list.map((e) => e.r.job.who));
    if (who.size >= 3 && least > 600 && most - least <= 30) problems.push({ rule: 'fixed wait', act, what: `takes ${(least / 30).toFixed(0)} s for everybody, whatever they do`, at: list[0].r.track.at(Math.min(Math.floor(list[0].end / 15), list[0].r.track.length - 1))?.flatMap((v, i) => (i ? [0, v] : [v])) ?? [0, 0, 0], tick: list[0].end, games: list.length, r: list[0].r, f: null });
  }
  const worst = ['crash', 'cannot finish', 'moment out of reach', 'moment never began', 'moment missed', 'won by accident', 'not a number', 'goal out of reach', 'act does not begin', 'stranger lost', 'stuck', 'below ground', 'inside a wall', 'fixed wait', 'waiting', 'nothing happens', 'death', 'too few ways in'], rank = (p: Problem) => { const i = worst.indexOf(p.rule); return i < 0 ? 99 : i; };
  // Infinity and NaN arrive here as null, and one of them must not cost the results of all the other games. The next best place is where he was then.
  for (const p of problems) if (!p.at.every(Number.isFinite)) {
    const [x, z] = p.r.track[Math.min(Math.floor(p.tick / 15), p.r.track.length - 1)] ?? [];
    p.at = p.at.map((v, k) => (Number.isFinite(v) ? v : [x, 0, z][k] ?? 0)); p.what += ' (its place was not a number)';
  }
  return problems.sort((a, b) => rank(a) - rank(b) || b.games - a.games);
}
