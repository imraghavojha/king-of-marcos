// Single pictures become cases: the same thing in the same body, with no more than a third of a second between.
export interface Sight { cause: string; key: string; who: string; does: string; more: string; deep: number; act: string; tick: number; at: [number, number, number]; lens: number; seen: boolean }
export interface Case { mission: string; seed: number; cause: string; key: string; who: string; does: string; more: string; act: string; /** First and last step, and the step at which it was worst. */ from: number; to: number; worst: number; /** Metres: most, and the depth that it has for at least half of the time. */ deep: number; half: number; at: number[]; /** Metres from the nearest lens, least while in sight. */ lens: number; /** Seconds in sight. */ seen: number; seconds: number }
const GAP = 10;
/** Metres and seconds from which a case is light, and from which it is severe: docs/CONTACT.md, "Classes". */
export function classOf(c: Case): 'severe' | 'light' | null {
  if (!(c.seen > 0) || c.lens > 60) return null; const k = c.cause;
  if (k === 'foot slides') return c.deep > 0.2 ? 'severe' : 'light'; if (k === 'stands in the air' || k.endsWith('in the ground')) return c.deep > 0.15 && c.seconds >= 0.3 ? 'severe' : c.deep > 0.06 && c.seconds >= 1 ? 'light' : null; if (k === 'rider seat') return null;
  return c.deep > 0.25 && c.seconds >= 0.3 ? 'severe' : c.deep > 0.08 && c.seconds >= 0.5 ? 'light' : null;
}
export class Cases {
  readonly done: Case[] = []; private readonly open = new Map<string, Case & { all: number[]; last: number; step: number }>(); private readonly mission: string; private readonly seed: number;
  constructor(mission: string, seed: number) { this.mission = mission; this.seed = seed; }
  add(s: Sight) {
    const id = `${s.cause}|${s.key}`; let c = this.open.get(id); if (c && s.tick - c.last > GAP) { this.close(id); c = undefined; }
    if (!c) { c = { mission: this.mission, seed: this.seed, cause: s.cause, key: s.key, who: s.who, does: s.does, more: s.more, act: s.act, from: s.tick, to: s.tick, worst: s.tick, deep: 0, half: 0, at: [], lens: 99, seen: 0, seconds: 0, all: [], last: s.tick, step: 1 }; this.open.set(id, c); }
    const d = Math.max(1, s.tick - c.last); c.to = c.last = s.tick; c.all.push(s.deep); if (s.seen) { c.seen += Math.min(d, 3) / 30; c.lens = Math.min(c.lens, s.lens); } if (s.deep > c.deep) { c.deep = s.deep; c.worst = s.tick; c.at = s.at.map((v) => +v.toFixed(2)); c.does = s.does; c.more = s.more; }
  }
  private close(id: string) { const c = this.open.get(id)!; this.open.delete(id); const { all, last, step, ...rest } = c; void last; void step; all.sort((a, b) => a - b); rest.half = all[all.length >> 1]; rest.seconds = (rest.to - rest.from + 1) / 30; for (const k of ['deep', 'half', 'lens', 'seen', 'seconds'] as const) rest[k] = +rest[k].toFixed(3); if (rest.seen > 0 || rest.cause === 'rider seat') this.done.push(rest); }
  finish() { for (const id of [...this.open.keys()]) this.close(id); return this.done; }
}
/** By cause: cases that count, severe and light, and the worst. */
export function table(all: { cases: Case[]; ticks: number }[]): string {
  const by = new Map<string, { s: Case[]; l: Case[]; n: number }>(); let minutes = 0; for (const r of all) { minutes += r.ticks / 1800; for (const c of r.cases) { const e = by.get(c.cause) ?? { s: [], l: [], n: 0 }; by.set(c.cause, e); e.n++; const k = classOf(c); if (k) e[k === 'severe' ? 's' : 'l'].push(c); } }
  const rows = [...by].sort((a, b) => b[1].s.length * 5 + b[1].l.length - a[1].s.length * 5 - a[1].l.length), sum = (l: Case[]) => l.reduce((n, c) => n + c.seen, 0).toFixed(0);
  return [`${minutes.toFixed(1)} minutes of play`, '| Cause | severe | light | seconds in sight | half as deep as, cm | worst, cm |', '|---|---|---|---|---|---|', ...rows.map(([k, e]) => { const d = [...e.s, ...e.l].map((c) => c.deep).sort((a, b) => a - b); return `| ${k} | ${e.s.length} | ${e.l.length} | ${sum([...e.s, ...e.l])} | ${d.length ? (d[d.length >> 1] * 100).toFixed(0) : ''} | ${d.length ? (d.at(-1)! * 100).toFixed(0) : ''} |`; })].join('\n');
}
