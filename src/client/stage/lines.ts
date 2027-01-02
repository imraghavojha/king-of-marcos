import type { SimEvent, Snapshot, Vec3 } from '../../shared/types.ts';
import { BOSSES } from '../../shared/look.ts';
import { ANIMS, CHARACTERS, UNITS } from '../../shared/constants.ts';
import { kinds, named } from '../../sim/voices.ts';
import { isPerson } from './folk/roles.ts';
import { shift, type Frame, type Note } from './score.ts';

const DEATH = ANIMS.indexOf('death'), DOG = UNITS.indexOf('dog'), BOSS = UNITS.indexOf('boss');
/** Of the army, under names that are no kind of soldier. */
const ARMED = new Set<string>(['guard', 'rider', 'marshal', 'steward', 'oldhand', 'pageBoy', 'scribe', 'master', 'groom', 'clerk', ...BOSSES]);

/** Somebody of the army. His name stands before what he says when nobody sees him say it: an order to his men would be taken for one to the player (ui/index.ts). */
export const ofArmy = (speaker: string) => ARMED.has(speaker) || (UNITS as readonly string[]).includes(speaker);

export interface Speech {
  mission: string;
  id: string;
  speaker: string;
  position: Vec3;
  tick: number;
  duration: number;
  /** thing: a telephone, a loudspeaker, a door somebody stands behind. party: from the players' side, because nobody is there. air: the same on purpose. */
  source: 'actor' | 'soldier' | 'player' | 'thing' | 'party' | 'air';
  entity?: string | number;
  /** Nobody is seen saying it, so it does not draw anybody anywhere. */
  quiet?: true;
  /** Nobody of that name was there. This one stood nearest. */
  guess?: true;
}
type Listener = (speech: Speech | null) => void;
const listeners = new Set<Listener>();
/** A null cue cancels all pending voices on reset. */
export function onStageLine(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function publish(line: Speech | null) {
  for (const send of listeners) send(line);
}
const cuts = new Set<Listener>();
/** Somebody has been silenced in the middle of his sentence. */
export function onStageCut(listener: Listener) {
  cuts.add(listener);
  return () => cuts.delete(listener);
}
/** Those who are speaking. Whoever dies says no more. */
export class Speaking {
  private lines: { speech: Speech; until: number }[] = [];
  add(speech: Speech, now: number) { if (speech.source === 'soldier' || speech.source === 'player') this.lines.push({ speech, until: now + speech.duration + 4 }); }
  reset() { this.lines.length = 0; }
  /** `now` in seconds of the world. */
  update(s: Snapshot, now: number) {
    if (!this.lines.length) return;
    this.lines = this.lines.filter(({ speech, until }) => {
      if (now > until) return false;
      if (speech.source === 'player'
        ? s.players.some(p => p.id === speech.entity && p.health > 0)
        : living(s, speech.entity as number) >= 0) return true;
      for (const send of cuts) send(speech);
      return false;
    });
  }
}
/** Something that can be heard in a scene or a staged moment. The receiver chooses the sample. */
export interface Sound {
  id: string;
  position: Vec3;
  /** Part of a scene: silence it when the scene is skipped. */
  scene?: boolean;
  seconds?: number;
  text?: string;
}
const ears = new Set<(sound: Sound | null) => void>();
/** A null means that the scene is over and whatever still sounds from it should stop. */
export function onStageSound(listener: (sound: Sound | null) => void) {
  ears.add(listener);
  return () => ears.delete(listener);
}
export function sound(what: Sound | null) {
  for (const send of ears) send(what);
}
export function boss(s: Snapshot, speaker: string) {
  const a = s.soldiers;
  for (let i = 0; i < a.count; i++)
    if (a.unit[i] === BOSS && a.anim[i] !== DEATH && BOSSES[(a.look[i] & 1023) % BOSSES.length] === speaker) return i;
  return -1;
}
/** Poses in which nobody says a word to anybody. */
const SILENT = new Set(['asleep', 'lie']);
const LOW = new Set(['sit', 'sitShake', 'sitHold', 'eat', 'write', 'wrap', 'hide']);
/** Metres within which somebody nobody has named may be taken for the one who said it. */
const AROUND = 40;
/** Where this soldier is in the snapshot, or -1 when he is dead or gone. */
export function living(s: Snapshot, id: number) {
  const a = s.soldiers;
  for (let i = 0; i < a.count; i++) if (a.id[i] === id) return a.anim[i] === DEATH ? -1 : i;
  return -1;
}
const mouthOf = (a: Snapshot['soldiers'], i: number): Vec3 => [a.x[i], a.y[i] + (a.pose?.[i] === 1 ? 1.16 : 1.58), a.z[i]];

/** `mate` is `person:mate` as well, and `runner*` everybody whose name begins so. */
const is = (key: string, name: string) => { const k = key.replace('person:', ''); return name.endsWith('*') ? k.startsWith(name.slice(0, -1)) : k === name || key === name; };

/** Whose mouth it is. In this order: a player, a commander, whom the mission names (`voices`, src/sim/voices.ts), somebody on the stage who is called like that, a soldier of
 *  this kind, and else the nearest one who could have said it. Where there is nobody at all it is said from the players' side, quietly. Never from the goal: a voice leads people on. */
export function locate(e: Extract<SimEvent, { type: 'line' }>, f: Frame): Speech {
  const { speaker, id } = e,
    { s, m } = f;
  const line = {
    mission: m.id,
    id,
    speaker,
    tick: s.tick,
    duration: Math.min(7, 0.52 + id.split(/\s+/).length * 0.35),
  };
  // `player` is whoever is there: the first one who is still up. The friend on the telephone is at his ear.
  const up = s.players.find((p) => p.health > 0);
  const player = speaker === 'player' || speaker === 'phone' ? up : s.players.find(p => p.character === speaker && p.health > 0);
  if (player) return { ...line, position: shift(player.position, 0, 1.6), source: speaker === 'phone' ? 'thing' : 'player', entity: player.id };
  const beside = (quiet: boolean): Speech => ({ ...line, position: shift(up?.position ?? m.start, 0, 1.55), source: 'party', ...(quiet && { quiet: true as const }) });
  // A queued recording has no visible speaker if its owner is absent or has gone down.
  if (CHARACTERS.some(c => c === speaker)) return beside(false);
  if (speaker === 'player' || speaker === 'phone') return beside(true);

  const soldier = (i: number): Speech => ({ ...line, position: mouthOf(s.soldiers, i), source: 'soldier', entity: s.soldiers.id[i] });
  const actor = (n: Note): Speech => ({ ...line, position: shift(n.position, 0, LOW.has(n.pose ?? '') ? 1.24 : 1.59), source: 'actor', entity: n.key });
  const far = (x: number, y: number, z: number) => {
    let best = Infinity;
    for (const p of s.players) best = Math.min(best, Math.hypot(p.position[0] - x, p.position[1] - y, p.position[2] - z));
    return best;
  };
  // Nor does whoever drifts on his back under the water.
  const people = f.notes.filter((n) => n.model === 'actor' && !SILENT.has(n.pose ?? '') && Math.abs(n.pitch ?? 0) < 1);
  const nearest = (yes: (n: Note) => boolean) => people.filter(yes).sort((a, b) => far(...a.position) - far(...b.position))[0] as Note | undefined;

  const lead = boss(s, speaker);
  if (lead >= 0) return soldier(lead);
  // During the escape both neighbours can be in the same room. A
  // bystander passing closer must not take the guide's voice.
  const names = m.id === '01-quiet-hours' && speaker === 'mate'
    ? [s.players.length > 1 ? 'runner0' : 'mate']
    : named(m.voices, speaker, id);
  // Those who could have said it when it was given. Meanwhile one of them may have died.
  const by = (e.by ?? []).map((who) => living(s, who)).find((i) => i >= 0);
  const his = by === undefined ? Infinity : far(...mouthOf(s.soldiers, by)),
    one = nearest((p) => names.some((name) => is(p.key, name)));
  if (one && far(...one.position) <= his) return actor(one);
  if (names.length && by !== undefined) return soldier(by);
  for (const name of names) {
    if (name === 'air') return { ...beside(true), source: 'air' };
    const at = name.startsWith('@') ? f.at(name.slice(1)) : undefined;
    if (at && Number.isFinite(at[0])) return { ...line, position: shift(at, 0, 1.2), source: 'thing' };
  }
  const called = people.find((n) => is(n.key, speaker)) ?? (names.length ? undefined : nearest((n) => n.role === speaker));
  if (called) return actor(called);
  if (by !== undefined) return soldier(by);

  // Nobody of that name is there. The nearest one who could have said it: one of the army for one of the army, and one of the people for everybody else.
  if (kinds(speaker).length || ARMED.has(speaker)) {
    const a = s.soldiers;
    let best = AROUND,
      who = -1;
    for (let i = 0; i < a.count; i++) {
      if (a.anim[i] === DEATH || a.engine?.[i] || a.unit[i] === DOG || a.unit[i] === BOSS) continue;
      const d = far(a.x[i], a.y[i], a.z[i]);
      if (d < best) (best = d), (who = i);
    }
    if (who >= 0) return { ...soldier(who), guess: true };
  } else {
    const n = nearest((p) => !!p.role && isPerson(p.role) && p.carrier === undefined);
    if (n && far(...n.position) < AROUND) return { ...actor(n), guess: true };
  }
  return beside(true);
}
