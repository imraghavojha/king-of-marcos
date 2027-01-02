import type { SimEvent } from '../../shared/types.ts';
import { PICTURES } from '../audio/picture.ts';

// Who may speak now. Everything somebody says goes through here before the screen, the voices and the faces get it, so all three have it at the same time.
//
// - One at a time. Nobody begins before the sentence before him has been said and can have been read.
// - Whoever shouts does not wait for the end of it, unless somebody else shouts already. The other one gets a second, so that nothing only flashes up.
// - A line has a moment. If its turn does not come in three seconds, or the act or the step it belongs to is over by then, it is not said at all.
// - Nobody says the same thing twice within twenty seconds, and each time after that he waits twice as long. A hint comes every 45 seconds, and after the third it is nagging.
// - When the picture of a mission is there (`finish` in audio/picture.ts), nobody speaks for four seconds.
// - `must: true` in an action: somebody cannot go on without this sentence, a question he has to answer or where he has to be. It is next, it waits up to ten seconds, and it is said over the picture as well.

type Line = Extract<SimEvent, { type: 'line' }>;
/** Seconds a line waits for its turn, a shout, and an answer: something the same scene goes on with. */
const MOMENT = 3, SHOUT = 1.7, ANSWER = 6, MUST = 10;
/** Seconds that belong to the picture, and how long before the same line may be said again. */
const PICTURE = 4, AGAIN = 20;
/** What a sentence has for itself before a shout may cut it short. */
const BEGUN = 1;

/** How long a sentence takes to be said, measured over 1426 recordings (0.22 s off on average), or to be read by somebody who also looks at the street. */
export const takes = (text: string) => Math.max(0.45 + 0.044 * text.length + 0.07 * (text.match(/[.!?…]/g)?.length ?? 0), 0.33 + text.length / 17, 0.8);
export const shouted = (text: string) => /!["”’]?$/.test(text.trim());

export class Turns {
  private waiting: { line: Line; from: number; until: number }[] = [];
  private free = 0; private begun = -BEGUN; private loud = false; private quiet = 0;
  private last = new Map<string, { at: number; pause: number }>();
  reset() { this.waiting.length = 0; this.free = this.quiet = 0; this.begun = -BEGUN; this.loud = false; this.last.clear(); }

  /** Takes the lines out of what has just happened and gives back what is said now. `now` in seconds of the world, so nothing passes while it stands still. */
  pass(events: readonly SimEvent[], now: number, mission: string, acts: ReadonlySet<string>): SimEvent[] {
    const out: SimEvent[] = [], picture = PICTURES[mission.slice(0, 2)];
    const leading = (l: Line) => mission === '01-quiet-hours' && l.speaker === 'mate' && l.must;
    let before = false;
    for (const e of events) {
      if (e.type !== 'line') {
        if (e.type === 'mission' && e.phase === 'restore') this.reset();
        else if (e.type === 'mission' && (picture?.finish ?? picture?.first)?.test(e.phase)) { this.quiet = now + PICTURE; this.waiting = this.waiting.filter((w) => w.line.must); }
        else if (e.type === 'mission' && (acts.has(e.phase) || e.phase.startsWith('big/'))) this.waiting = this.waiting.filter((w) => w.line.must || now - w.from < 0.5);
        out.push(e);
        continue;
      }
      // A direction belongs to the corner where it was called. Do not
      // replay the first half of a phone call after passing the corner.
      const last = this.last.get(e.id);
      if ((last && now - last.at < (e.must ? AGAIN : last.pause)) || this.waiting.some((w) => w.line.id === e.id)) continue;
      if (leading(e)) this.waiting.length = 0;
      // Given in one breath with the line before it: the mission means them as talk, and an answer may come later than a remark.
      this.waiting.push({ line: e, from: now, until: now + (shouted(e.id) ? SHOUT : e.must ? MUST : before ? ANSWER : MOMENT) });
      before = true;
    }
    this.waiting = this.waiting.filter((w) => w.until >= now);
    // Each time the first of them: what somebody needs, then whoever shouts, then the others as they came.
    const may = now < this.quiet ? this.waiting.filter((w) => w.line.must) : this.waiting, find = (yes: (l: Line) => boolean | undefined) => may.find((w) => yes(w.line));
    const cut = now >= this.begun + BEGUN && !this.loud ? find((l) => shouted(l.id)) : undefined, next = now >= this.free ? find((l) => l.must) ?? find((l) => shouted(l.id)) ?? may[0] : cut;
    if (next && leading(next.line)) {
      if (now - this.begun < ANSWER / 2) return out;
      this.quiet = now + ANSWER / 2;
      this.waiting = [next];
    }
    if (next) { this.waiting.splice(this.waiting.indexOf(next), 1); this.last.set(next.line.id, { at: now, pause: 2 * (this.last.get(next.line.id)?.pause ?? AGAIN / 2) }); this.begun = now; this.free = now + takes(next.line.id); this.loud = shouted(next.line.id); out.push(next.line); }
    return out;
  }
}

/** The same for a game that has been written down: what is left of it, and when. For tools/lab/words.ts. */
export function turns<L extends { at: number; who: string; text: string; must?: true }>(given: readonly L[], take: { mission: string; acts: [number, string][]; cuts: number[]; signals: [number, string][] }): L[] {
  const t = new Turns(), acts = new Set(take.acts.map(([, id]) => id)), out: L[] = [], by = new Map<SimEvent, L>(), end = Math.max(0, given.at(-1)?.at ?? 0) + 10;
  const all = [...take.cuts.map((at) => ({ at, e: { type: 'mission', id: take.mission, phase: 'restore' } as SimEvent })), ...take.signals.map(([at, phase]) => ({ at, e: { type: 'mission', id: take.mission, phase } as SimEvent })),
    ...given.map((g) => { const e: SimEvent = { type: 'line', speaker: g.who, id: g.text, ...(g.must && { must: true }) }; by.set(e, g); return { at: g.at, e }; })].sort((a, b) => a.at - b.at);
  for (let tick = 0, i = 0; tick < end * 30; tick++) {
    const now = tick / 30, news: SimEvent[] = [];
    while (i < all.length && all[i].at <= now + 0.001) news.push(all[i++].e);
    for (const e of t.pass(news, now, take.mission, acts)) { const g = by.get(e); if (g) out.push({ ...g, at: now }); }
  }
  return out;
}
