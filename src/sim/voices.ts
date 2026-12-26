import type { SimEvent } from '../shared/types.ts';
import { ANIMS, UNITS } from '../shared/constants.ts';
import type { Game } from './index.ts';

// Whose mouth a line comes out of. The army has no names on the screen, so for every line that one of its men says the simulation looks who could
// have said it: the men of the group that the mission names in `voices`, or all of his kind. It writes their numbers into the event and changes
// nothing else: no dice, no state. src/client/stage/lines.ts takes the first of them who is still alive when the line's turn has come.

/** Whose voice it is, by speaker or by the whole sentence, which counts more. Of several the nearest one who is there speaks.
 *  - `gate`, `gate*`: a group of soldiers, or all whose name begins so. `gate:sergeant`: only the sergeants of it. `levy`: every man of this kind.
 *  - `mate`, `runner*`: somebody of the simulation or of the stage, by id or key.
 *  - `@horn`: a thing, by prop or area: a radio, a loudspeaker, a door behind which somebody stands. No mouth moves. Only when none of the others is there, like the next.
 *  - `air`: somebody who is not in the picture on purpose. It is said from the players' side, and quietly. */
export type Voices = Record<string, string | readonly string[]>;
export const named = (voices: Voices | undefined, speaker: string, text: string): readonly string[] => { const v = voices?.[text] ?? voices?.[speaker]; return v === undefined ? [] : typeof v === 'string' ? [v] : v; };

/** What a speaker is when nobody has said it. */
const KINDS: Record<string, readonly string[]> = { guard: ['manAtArms', 'sergeant', 'spearman', 'knight', 'levy'], sergeant: ['sergeant', 'manAtArms'], rider: ['cavalry'], marshal: ['knight', 'sergeant'], engineer: ['engineer', 'sapper'] };
export const kinds = (speaker: string): readonly string[] => KINDS[speaker] ?? ((UNITS as readonly string[]).includes(speaker) ? [speaker] : []);
const DEATH = ANIMS.indexOf('death'), DOG = UNITS.indexOf('dog'), DOWN = 16;
/** How many are named, and how many of the nearest are asked whether they can be seen. */
const NAMED = 6, ASKED = 12, HIDDEN = 40;

/** Those who could have said it, the nearest to a player first. Whoever cannot be seen counts as standing forty metres further away. */
export function mouths(g: Game, speaker: string, text: string): number[] {
  const { army, players } = g.s, v = army.view, names = named(g.mission.voices, speaker, text), up = players.filter((p) => p.health > 0), ears = up.length ? up : players;
  const from = (yes: (i: number) => boolean) => {
    const out: { i: number; far: number; by: (typeof ears)[number] }[] = [];
    for (let i = 0; i < v.count; i++) {
      if (army.hp[i] <= 0 || v.anim[i] === DEATH || v.engine?.[i] || v.flags[i] & DOWN || v.unit[i] === DOG || !yes(i)) continue;
      let far = Infinity, by = ears[0];
      for (const p of ears) { const d = Math.hypot(v.x[i] - p.position[0], v.y[i] - p.position[1], v.z[i] - p.position[2]); if (d < far) { far = d; by = p; } }
      out.push({ i, far, by });
    }
    out.sort((a, b) => a.far - b.far || a.i - b.i);
    out.length = Math.min(out.length, ASKED);
    for (const m of out) if (m.by && g.world.covered(m.by.position[0], m.by.position[1] + 1.6, m.by.position[2], v.x[m.i], v.y[m.i] + 1.5, v.z[m.i])) m.far += HIDDEN;
    return out.sort((a, b) => a.far - b.far || a.i - b.i).slice(0, NAMED).map((m) => v.id[m.i]);
  };
  const wanted = names.map((name) => { const [group, unit] = name.split(':'), kind = UNITS.indexOf((unit ?? group) as never); return { is: (n: string) => !!n && (group.endsWith('*') ? n.startsWith(group.slice(0, -1)) : n === group), kind, both: unit !== undefined }; });
  const found = wanted.length ? from((i) => wanted.some((w) => { const his = w.is(army.groups[army.group[i]] ?? ''); return w.both ? his && v.unit[i] === w.kind : his || v.unit[i] === w.kind; })) : [];
  if (found.length) return found;
  // Where the mission says who it is, nobody else of his kind says it for him.
  if (names.length) return [];
  for (const kind of kinds(speaker)) { const his = UNITS.indexOf(kind as never), all = from((i) => v.unit[i] === his); if (all.length) return all; }
  return [];
}

/** Last in a tick, when everybody has said what he had to say. */
export function voicesTick(g: Game) {
  for (const e of g.events as SimEvent[]) if (e.type === 'line' && !e.by) { const by = mouths(g, e.speaker, e.id); if (by.length) e.by = by; }
}
