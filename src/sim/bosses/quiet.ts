import { note } from '../choice.ts';
import { flat, type Body } from './basis.ts';

// Bosses and the director do not talk over each other. In the words of docs/DIRECTOR.md a boss is an encounter, the one that
// acts, so the director has no idea of his own while somebody fights him. Only his own ideas wait: whoever has been announced
// still comes, and so does everybody whom the author of the mission orders, and what a weak team is given.
// Nothing has to be switched back on. As soon as nobody asks for it any more he goes on by himself.

/** Metres within which a boss is what they are busy with. Whoever runs further has the war again. */
const NEAR = 70;
/** Ticks after his end in which nobody comes. That moment is his. */
const AFTER = 240;

export function quiet(b: Body) {
  const { g } = b, m = g.s.acts, d = g.s.director;
  let until = g.s.time + 2;
  if (b.end) {
    if (!b.once('after')) return;
    until += AFTER;
  } else if (!b.standing().some((p) => flat(p.position, b.at) < NEAR)) return;
  else if (g.mission.acts && b.once('noted')) {
    // Remembered like any other, so that what comes afterwards is something else.
    const p = b.standing()[0].position, at = b.at;
    note(g, { band: 'boss/' + b.def.name, goal: 'kill', side: Math.round((Math.atan2(at[0] - p[0], at[2] - p[2]) * 4) / Math.PI) & 7 });
  }
  d.next = Math.max(d.next, until);
  m.nextIdea = Math.max(m.nextIdea, until);
  // The end of a rest would send somebody in the same tick.
  if (m.mood === 'rest') m.restUntil = Math.max(m.restUntil, until);
}
