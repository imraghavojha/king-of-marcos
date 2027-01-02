import type { Act, Action, MissionContext } from '../../../src/sim/mission.ts';
import { host, since } from '../06-home-court/host.ts';
import { lines, questions } from './lines.ts';
import { T, YET } from './sign.ts';

// One mouth for the whole mission. There is one line of text on the screen, and whoever speaks next takes it away from
// whoever has just spoken. So nobody speaks into somebody else's sentence: he waits for his turn for a moment, and if
// by then it is about something that has passed he does not say it. What is said by the way is only said when nobody has
// said anything for a while, and never into the count, the lanterns, a question at the table, her door in the kitchen or her van.
// Everybody here goes on calling c.act(lines.x) when he has something to say. This listens at the end of the tick.
type C = MissionContext;
type Line = { speaker: string; line: string };
const spoken = (a: Action) => a as Line;
const all: string[] = [], index = new Map<string, number>();
for (const a of [...Object.values(lines), ...Object.values(questions).flatMap((q) => [q.ask, q.yes, q.no, q.none])] as Action[]) { const { speaker, line } = spoken(a), key = speaker + '|' + line; if (!index.has(key)) index.set(key, all.push(key) - 1); }
const set = (...list: Action[]) => new Set(list.map((a) => spoken(a).speaker + '|' + spoken(a).line));

/** Nobody waits with these. */
const NOW = set(lines.up1, lines.up2, lines.drawn, lines.notOurs, lines.seen);
/** These are what the moment is about. They wait as long as they have to. */
const MUST = set(
  ...Object.values(questions).flatMap((q) => [q.ask, q.yes, q.no, q.none]),
  lines.self, lines.apart, lines.doubt, lines.finder, lines.silence, lines.slipped, lines.deal, lines.refused, lines.refused2,
  lines.countOff, lines.countOne, lines.countTwo, lines.countFour, lines.countThree,
  lines.keys, lines.sit, lines.sitDown, lines.whoLives, lines.three, lines.isThree, lines.isFive, lines.oursOnly, lines.tooMany, lines.nobodyThree, lines.hisThree, lines.notThree, lines.noBook, lines.hisSilence,
  lines.catches, lines.van2, lines.van3, lines.light, lines.turned, lines.ledger, lines.bookBeaten, lines.beaten,
  lines.door, lines.short, lines.hatch, lines.hatch2, lines.hatch3, lines.wall, lines.list, lines.missing, lines.notMine,
  lines.hintLoaded, lines.hintAll, lines.hintOrder, lines.hintRoad, lines.toWindow, lines.toCold, lines.toWall, lines.toHim,
  lines.down, lines.onlyMe, lines.promised, lines.hers, lines.noHer, lines.truce, lines.truceSat, lines.bag,
);
/** Said by the way, by people who are busy with something else, or a reminder. Better unsaid than said into a sentence. */
const ASIDE = set(
  lines.thanks, lines.sole, lines.neon, lines.ropes, lines.old, lines.tooth, lines.leavers, lines.stew, lines.dog, lines.home, lines.warm, lines.friend, lines.curious,
  lines.idleCamp, lines.idleKitchen, lines.idleHouse, lines.idleOut, lines.idleKeys, lines.idleSit, lines.idlePush, lines.idleRide, lines.idlePlug, lines.idleDrive, lines.idleLane,
  lines.askRow, lines.cold, lines.saving, lines.paid, lines.crate, lines.whoIsIt, lines.stirred, lines.eats,
);
/** About this very second. The next one it is wrong. */
const BARK = set(lines.whole, lines.five, lines.two, lines.none, lines.shelf, lines.dust, lines.behind);
/** Seconds. How long somebody waits for his turn, and how quiet it has to have been for something by the way. */
const WAITS = { bark: 0.6, turn: 2.6, must: 9 }, LULL = 2, BREATH = 0.25, SLOTS = 5;

/** Seconds somebody needs to read it, or to hear it, whichever is longer. */
export const needs = (line: string) => Math.max(0.33 + line.length / 17, 0.3 + 0.044 * line.length + 0.07 * (line.match(/[.,!?…]/g)?.length ?? 0));
/** Is somebody in the middle of a sentence, or waiting for his turn? */
export const talks = (c: C) => (c.counters['mouth/until'] ?? 0) > c.tick || c.counters['mouth/0'] !== undefined;
/** Seconds nobody has said anything. */
export const hushed = (c: C) => (talks(c) ? 0 : (c.tick - (c.counters['mouth/until'] ?? 0)) / 30);

/** The picture alone: from the moment the roof gives until the last word before the sign tears loose. */
const picture = (c: C) => { const t = c.piece('sign'); return t > T.roof - 0.3 && t < YET; };
/** Something is going on between people that nobody else talks into. */
function scene(c: C) {
  const { counters: n } = c, within = (from: string, to: string, more: number) => n[from] !== undefined && (n[to] === undefined || since(c, to) < more);
  return (c.id === 'supper' && n['tb/ask'] !== undefined) || (n.risen === undefined && n['quiet/broken'] === undefined && within('quiet/off', 'quiet/three', 3)) || (c.id === 'keys' && n['keys/seen'] === undefined && within('party/in', 'party/leaves', 1)) || (since(c, 'van/go') >= 0 && since(c, 'van/go') < 9) || (c.id === 'kitchen' && since(c, 'cold/hears') >= 0 && since(c, 'cold/hears') < 14);
}
function say(c: C, key: string) {
  const [speaker, line] = key.split('|');
  c.counters['mouth/until'] = c.tick + Math.round((needs(line) + BREATH) * 30);
  host(c).events.push({ type: 'line', speaker, id: line, ...(MUST.has(key) && { must: true }) });
}
/** Last in every tick of an act: takes what everybody has wanted to say in it, and lets one of them speak. */
export function mouth(c: C) {
  const { events } = host(c), { counters: n } = c, wants: string[] = [];
  // For tests that ask who wants to say something, not who gets to.
  if (n['mouth/off']) return;
  for (let i = events.length - 1; i >= 0; i--) { const e = events[i]; if (e.type === 'line' && index.has(e.speaker + '|' + e.id)) { wants.unshift(e.speaker + '|' + e.id); events.splice(i, 1); } }
  const alone = picture(c), busy = scene(c);
  // What the friends shout by themselves, whatever mission it is. Nobody talks into that either, and they do not talk into a scene.
  for (let i = events.length - 1; i >= 0; i--) { const e = events[i]; if (e.type !== 'line') continue; if (alone || busy) events.splice(i, 1); else n['mouth/until'] = Math.max(n['mouth/until'] ?? 0, c.tick + Math.round((needs(e.id) + BREATH) * 30)); }
  const queue: [key: string, until: number][] = [];
  // A lethal hit can land while his line is waiting behind somebody else's.
  const dead = n['host/dead'] !== undefined || (n.beaten === undefined && c.boss('quartermaster')?.health === 0);
  const silent = (key: string) => dead && key.startsWith('quartermaster|');
  const step = host(c).s.step, moved = n['mouth/act'] !== step;
  for (let k = 0; k < SLOTS && n['mouth/' + k] !== undefined; k++) { const key = all[n['mouth/' + k]], until = n[`mouth/${k}/by`]; if (until > c.tick && !silent(key) && (!moved || MUST.has(key))) queue.push([key, until]); delete n['mouth/' + k]; delete n[`mouth/${k}/by`]; }
  n['mouth/act'] = step;
  const calm = hushed(c);
  for (const key of wants) {
    if (silent(key)) continue;
    if (NOW.has(key)) { queue.length = 0; say(c, key); continue; }
    const must = MUST.has(key), aside = ASIDE.has(key), his = key.startsWith('quartermaster|');
    if (!must && (alone || (busy && !(his && c.id === 'supper')))) continue;
    if (aside && (queue.length || (n['mouth/until'] ?? 0) > c.tick || calm < LULL)) continue;
    if (queue.length < SLOTS && !queue.some(([q]) => q === key)) queue.push([key, c.tick + Math.round((must ? WAITS.must : BARK.has(key) ? WAITS.bark : WAITS.turn) * 30)]);
  }
  if (!alone && queue.length && (n['mouth/until'] ?? 0) <= c.tick) say(c, queue.shift()![0]);
  queue.forEach(([key, until], k) => { n['mouth/' + k] = index.get(key)!; n[`mouth/${k}/by`] = until; });
}
/** Every act listens like that, and nobody is reminded of anything while somebody talks to him. */
export const voiced = (acts: Act[]): Act[] => acts.map((act) => ({
  ...act,
  beats: [...(act.beats ?? []), { id: 'mouth', when: (c: C) => (mouth(c), false), actions: [] }],
  ...(act.nudge && { nudge: (c: C) => {
    const list = act.nudge!(c) ?? [], line = list.find((a) => 'line' in a);
    if (!line || c.counters['mouth/off']) return list;
    if (hushed(c) < LULL || scene(c) || picture(c)) return list.filter((a) => a !== line);
    c.counters['mouth/until'] = c.tick + Math.round((needs(spoken(line).line) + BREATH) * 30);
    return list;
  } }),
}));
