import type { SimEvent, Snapshot, Vec3 } from '../../shared/types.ts';
import { BOSSES } from '../../shared/look.ts';
import { CHARACTERS, UNITS } from '../../shared/constants.ts';
import { shift, type Frame } from './score.ts';

export interface Speech {
  mission: string;
  id: string;
  speaker: string;
  position: Vec3;
  tick: number;
  duration: number;
  source: 'actor' | 'soldier' | 'player' | 'mark' | 'party';
  entity?: string | number;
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
    if (a.unit[i] === UNITS.indexOf('boss') && BOSSES[(a.look[i] & 1023) % BOSSES.length] === speaker) return i;
  return -1;
}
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
  // `player` is whoever is there: the first one who is still up. Without this the line would come from where the goal is.
  const player = s.players.find((p) => p.character === speaker) ?? (speaker === 'player' ? s.players.find((p) => p.health > 0) : undefined);
  if (player) return { ...line, position: shift(player.position, 0, 1.6), source: 'player', entity: player.id };
  const speakingPerson: Record<string, string> = {
    neighbour: m.id === '06-home-court' ? 'nurse' : m.id === '08-command-performance' ? 'cast0' : 'resident',
    driver: 'driver',
    student: m.id === '01-quiet-hours' ? 'runner0' : m.id === '13-bus-loop' ? (e.id.startsWith('Is it') ? 'ballroom' : e.id.startsWith('We') ? 'jackson' : 'deck') : 'classmate',
  };
  const lead = boss(s, speaker);
  if (lead >= 0) {
    const a = s.soldiers;
    return {
      ...line,
      position: [a.x[lead], a.y[lead] + (a.pose?.[lead] === 1 ? 1.16 : 1.58), a.z[lead]],
      source: 'soldier',
      entity: a.id[lead],
    };
  }
  const cast: Record<string, string> = {
    '09-top-down': 'guard',
    '10-epiphany': 'witness',
  };
  const actor =
    f.notes.find((n) => n.model === 'actor' && speaker === 'neighbour' && n.key === cast[m.id]) ??
    f.notes.find((n) => n.model === 'actor' && n.key === 'person:' + speakingPerson[speaker]) ??
    f.notes.find((n) => n.model === 'actor' && n.key === speaker) ??
    // Somebody of the simulation under his own name. Without this the roommate called from wherever the goal was.
    f.notes.find((n) => n.model === 'actor' && n.key === 'person:' + speaker) ??
    f.notes.find((n) => n.model === 'actor' && n.role === speaker);
  if (actor)
    return {
      ...line,
      position: shift(
        actor.position,
        0,
        ['sit', 'sitShake', 'sitHold', 'eat', 'write', 'wrap', 'hide'].includes(actor.pose ?? '') ? 1.24 : 1.59,
      ),
      source: 'actor',
      entity: actor.key,
    };
  const marks: Record<string, string> = {
    neighbour: f.from('Carry him to cover') ? 'clinic' : 'neighbour',
    cobbler: 'cobbler',
    herald: 'dais',
    quartermaster: 'throne',
    champion: 'saddle',
    archivist: 'desk',
    driver: f.m.areas.booth ? 'booth' : f.m.areas.doors ? 'doors' : 'bus',
    student: f.m.areas.seat201 ? 'seat201' : 'bowl',
    king: 'crown',
    mechanic: 'workshop',
  };
  const mark = m.areas[marks[speaker]]?.center;
  if (mark) return { ...line, position: shift(mark, 0, 1.47), source: 'mark' };
  return {
    ...line,
    position: shift(
      (!CHARACTERS.some((c) => c === speaker) && s.objective?.target) || s.players[0]?.position || m.start,
      0,
      1.55,
    ),
    source: 'party',
  };
}
