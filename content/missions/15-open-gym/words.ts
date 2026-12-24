import type { Beat, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines, type LineId } from './lines.ts';

// One voice at a time. The picture shows only the newest sentence, so two in the same second are one nobody has read. Every sentence of
// this mission goes through here: it waits until the one before it has been read, and when its moment has passed by then, it is not said.
// What has been said is known after a fall as well, or the same advice comes after every restart.
type C = MissionContext;
/** Ticks a sentence stands on the screen: src/client/ui/index.ts. */
export const reads = (line: string) => Math.ceil(45 + line.length * 1.65);
/** Ticks between two voices. */
const BREATH = 12;
const ALL = Object.keys(lines) as LineId[];
const n = (c: C) => c.counters;
/** Kept in the checkpoint too: whoever falls remembers what a friend has told them. */
function remember(c: C, key: string, value: number) {
  n(c)[key] = value;
  const kept = (host(c) as unknown as { checkpoint?: { state: { counters: Record<string, number> } } }).checkpoint;
  if (kept) kept.state.counters[key] = value;
}
const speaks = (c: C, line: string, pause = 0) => {
  const to = c.tick + reads(line) + pause * 30;
  n(c)['talk/to'] = Math.max(n(c)['talk/to'] ?? 0, to);
  // The friend on the phone waits for this as well. The engine only knows of voices that are not a mission's own.
  host(c).s.acts.crew.spoke = Math.max(host(c).s.acts.crew.spoke, c.tick);
};
/** Nobody is speaking, and nobody has for a breath. */
export const free = (c: C) => c.tick >= (n(c)['talk/to'] ?? -99) + BREATH;
/** So many seconds belong to the picture. */
export const hush = (c: C, seconds: number) => { n(c)['talk/to'] = Math.max(n(c)['talk/to'] ?? 0, c.tick + seconds * 30); };
export const told = (c: C, id: LineId) => n(c)['told/' + id] !== undefined;
/** Seconds since it was said, or -1. */
export const ago = (c: C, id: LineId) => since(c, 'said/' + id);
function say(c: C, id: LineId) {
  const l = lines[id];
  remember(c, 'told/' + id, (n(c)['told/' + id] ?? 0) + 1);
  n(c)['said/' + id] = c.tick;
  delete n(c)['wants/' + id];
  c.act(l);
  speaks(c, l.line);
}
/** What it cannot wait for: a warning, or the one second it is about. */
export function shout(c: C, id: LineId) { if (!told(c, id)) say(c, id); }
/** To be said once within `keep` seconds, as soon as nobody else speaks. For something that has just happened. */
export function tell(c: C, id: LineId, keep = 3) { if (!told(c, id) && n(c)['wants/' + id] === undefined) { n(c)['wants/' + id] = c.tick; n(c)['keeps/' + id] = keep * 30; } }
/** Once, while `when` is still true, and at most `keep` seconds after it has become so. For a place or a state. */
export const word = (id: LineId, when: (c: C) => boolean, keep = 4): Beat => ({
  id: 'word/' + id,
  when: (c) => {
    if (told(c, id)) return false;
    if (!when(c)) { delete n(c)['since/' + id]; return false; }
    mark(c, 'since/' + id);
    if (since(c, 'since/' + id) > keep || !free(c)) return false;
    say(c, id);
    return true;
  },
  actions: [],
});
/** Reminders, for somebody who gets no further. The first one that is still true, and none of them more than twice. */
export function remind(c: C, ...ids: (LineId | false | undefined)[]) {
  const id = ids.find((o): o is LineId => !!o && (n(c)['told/' + o] ?? 0) < 2);
  if (id && free(c)) say(c, id);
  return [];
}
/** First of all in every tick: who has spoken since. */
export function hear(c: C) { for (const e of host(c).events) if (e.type === 'line') speaks(c, e.id); }
/** Last of all: whoever has been waiting longest and still has something to say that is true. */
export function speak(c: C) {
  let next: LineId | null = null;
  for (const id of ALL) {
    const at = n(c)['wants/' + id];
    if (at === undefined) continue;
    if (c.tick - at > n(c)['keeps/' + id]) delete n(c)['wants/' + id];
    else if (!next || at < n(c)['wants/' + next]) next = id;
  }
  if (next && free(c)) say(c, next);
}
