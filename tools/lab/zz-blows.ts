// How many blows are on their way to one player at once. One whole game, the same as `npm run lab -- acts` plays.
//   node --experimental-strip-types --no-warnings tools/lab/zz-blows.ts <mission> <crew> <seed> [longest game in minutes, 25]
//
// Looked at after every tick, for each player. A blow is on its way to him from the moment it is announced until it lands or is dropped:
//   close   somebody on foot has drawn back his arm and means him (army.wind above 0, army.target)
//   horse   the same from the saddle
//   shot    the same with a bow, a net, a hook or a fire pot in his hand, and whatever else somebody throws      engine   the same with a machine
//   head    the head of an army: a blow, a cut from the saddle, a ride from the raised lance until it has struck or is past
// Not counted: a bolt that has left the bow; a shove or a grab (army.press), printed apart; scenes in which the mission itself wounds somebody
// (its riders in 03, 04, 11 and 15, fire, water, falls). The blade of the captain in 10 names nobody: it counts for whoever is nearest to him.
// RULES in src/sim/pressure.ts allow two blows from close by AND one shot at one player (hard: three and one). So both numbers are printed:
// of all kinds, and without shots, throws and engines ("from close by").
import { CAMPAIGN } from '../../content/missions/index.ts';
import { UNITS } from '../../src/shared/constants.ts';
import type { Session } from '../../src/lab/session.ts';
import { HAND } from '../../src/sim/body.ts';
import { netsLeft } from '../../src/sim/control.ts';
import { play } from './curve.ts';
import { levelFor } from './level.ts';

type Game = Session['game'];
type Kind = 'close' | 'horse' | 'shot' | 'engine' | 'head';
interface Blow { player: number; kind: Kind; who: string }
interface Case { act: string; from: number; ticks: number; player: number; most: number; near: number; men: string; difficulty: string; down: boolean }

const KINDS: Kind[] = ['close', 'horse', 'head', 'shot', 'engine'], BY_HAND = new Set<Kind>(['close', 'horse', 'head']), MANY = 3;
/** Whoever strikes from 8 m or more, as range() in army.ts has it. */
const FAR = new Set(['crossbowman', 'longbowman', 'firePot', 'pavise', 'hookman', 'netter', 'siphoneer', 'lantern', 'porter']);
/** What the champion of mission 04 does in the saddle: content/missions/04-new-year/champion.ts. */
const SALUTES = 1, RIDES = 2;

function blows(g: Game): Blow[] {
  const { s } = g, a = s.army, v = a.view, out: Blow[] = [], c = s.counters as Record<string, number | undefined>, stands = s.players.filter((p) => p.health > 0);
  const nearest = (i: number) => (i < 0 ? undefined : [...stands].sort((p, q) => far(i, p.id) - far(i, q.id))[0]?.id), far = (i: number, id: number) => { const p = s.players.find((q) => q.id === id)!.position; return Math.hypot(v.x[i] - p[0], v.z[i] - p[2]); };
  const add = (player: number | undefined, kind: Kind, i: number, name: string) => { if (player !== undefined && s.players.some((p) => p.id === player)) out.push({ player, kind, who: `${name}${i < 0 ? '' : ` #${v.id[i]} ${far(i, player).toFixed(1)} m`}` }); };
  // A posed man is moved by somebody else, and whatever stands in his wind is old.
  for (let i = 0; i < v.count; i++) {
    if (!(a.wind[i] > 0) || !(a.hp[i] > 0) || v.pose[i]) continue;
    const unit = UNITS[v.unit[i]];
    // Without a hand, without a net, with the lamp set down, behind his shield: then he has only what he holds.
    // From mission 8 on a looter may have picked up a gun, and shoots with it: range() in army.ts.
    const armed = unit === 'looter' && !!a.loot[i] && !(a.maimed[i] & HAND) && (g.mission.armedLooters ?? (g.mission.day ?? 0) >= 8);
    const shoots = armed || FAR.has(unit) && !(a.maimed[i] & HAND) && !(unit === 'lantern' && a.deployed[i]) && !(unit === 'siphoneer' && a.disabled[i]) && !(unit === 'porter' && !v.shield[i]) && !(unit === 'netter' && !netsLeft(g));
    const kind: Kind = v.engine[i] ? 'engine' : a.boss[i] ? 'head' : v.flags[i] & 8 || unit === 'cavalry' ? 'horse' : a.hurl[i] || shoots ? 'shot' : 'close';
    add(a.target[i], kind, i, `${kind === 'head' ? 'head' : kind}: ${a.hurl[i] ? `${unit} throws` : unit}`);
  }
  for (const key of Object.keys(c)) {
    // boss/<name>/slot, and under the same name what he is doing. See bosses/basis.ts, ride.ts and rider.ts.
    const name = /^boss\/(.+)\/slot$/.exec(key)?.[1];
    if (!name) continue;
    const at = (k: string) => c[`boss/${name}/${k}`], since = (k: string) => (at(k) === undefined ? Infinity : s.time - at(k)!), i = a.hp[c[key]!] > 0 ? c[key]! : -1;
    if (i < 0 || at('end') !== undefined) continue;
    // A blow at a place and not at somebody is meant for nobody.
    if (at('blow') !== undefined && since('blowAt') < (at('long') ?? 0) && (at('whom') ?? -1) >= 0) add(at('whom'), 'head', i, `head: ${name} strikes`);
    if (at('ride') !== undefined && (at('leg') ?? 0) < 2 && at(`struck/${at('last')}`) === undefined) add(at('last'), 'head', i, `head: ${name} rides`);
    if (since('cutAt') < (at('cutTell') ?? 0)) add(at('last'), 'head', i, `head: ${name} cuts`);
  }
  // Two missions have a head with a file of his own: 04 in the saddle (on foot he strikes like the army), and the captain of 10.
  const slot = (group: string) => { const k = a.groups.indexOf(group); return k < 0 ? -1 : a.boss.findIndex((b, i) => b > 0 && a.group[i] === k && a.hp[i] > 0); };
  if (c['ch/mode'] === SALUTES || (c['ch/mode'] === RIDES && !c['ch/ran'])) { const i = slot('champion'); if (i >= 0 && v.flags[i] & 8) add(a.blow[i] > s.time && stands.some((p) => p.id === a.target[i]) ? a.target[i] : stands.some((p) => p.id === c['ch/who']) ? c['ch/who'] : nearest(i), 'head', i, 'head: champion rides'); }
  if ((c['captain/wind'] ?? 0) > 0) { const i = a.boss.findIndex((b, j) => b > 0 && a.hp[j] > 0 && v.pose[j] === 8); if (i >= 0) add(nearest(i), 'head', i, 'head: captain strikes'); }
  return out;
}

const [name = '', crew = '4', seed = '1', minutes = '25'] = process.argv.slice(2), mission = CAMPAIGN.find((id) => id === name || id.startsWith(`${name.padStart(2, '0')}-`));
if (!mission || ![crew, seed, minutes].every((n) => Number(n) > 0)) { console.error('zz-blows.ts <mission> <crew> <seed>, for example 13 4 1'); process.exit(2); }
const cases: Case[] = [], open = new Map<number, Case>(), top: Record<string, number> = { all: 0, near: 0, push: 0 }, long = { all: 0, near: 0 };
let tick = 0, difficulty = '';
const game = play({ mission, crew: Number(crew), seed: Number(seed), minutes: Number(minutes) }, await levelFor(mission), 1500, (g) => {
  tick++;
  const { s } = g, a = s.army, all = blows(g), act = g.mission.acts?.[s.step]?.id ?? 'end';
  difficulty = s.difficulty;
  for (const p of s.players) {
    const mine = all.filter((b) => b.player === p.id), near = mine.filter((b) => BY_HAND.has(b.kind)).length;
    let push = 0;
    for (let i = 0; i < a.view.count; i++) if (a.press[i] > 0 && a.target[i] === p.id && a.hp[i] > 0 && !a.view.pose[i]) push++;
    top.all = Math.max(top.all, mine.length); top.near = Math.max(top.near, near); top.push = Math.max(top.push, push);
    for (const k of KINDS) top[k] = Math.max(top[k] ?? 0, mine.filter((b) => b.kind === k).length);
    if (near >= MANY) long.near++;
    if (mine.length < MANY) { open.delete(p.id); continue; }
    long.all++;
    let o = open.get(p.id);
    if (!o) { cases.push((o = { act, from: tick, ticks: 0, player: p.id, most: 0, near: 0, men: '', difficulty: s.difficulty, down: false })); open.set(p.id, o); }
    o.ticks++;
    o.down ||= p.health <= 0;
    // The men of its worst moment.
    if (mine.length > o.most || (mine.length === o.most && near > o.near)) o.men = mine.map((b) => b.who).join(', ');
    o.most = Math.max(o.most, mine.length);
    o.near = Math.max(o.near, near);
  }
});
const seconds = (n: number) => (n / 30).toFixed(1), downs = game.fell.reduce((x, y) => x + y, 0);
console.log(`${mission}, ${crew} player${crew === '1' ? '' : 's'}, seed ${seed}, ${difficulty}: ${game.seconds} s, ${game.finished ? 'finished' : 'NOT finished'}, ${downs} downs, ${game.restarts.length} restarts`);
console.log(`most at one player at once: ${top.all} of all kinds, ${top.near} from close by   (${KINDS.map((k) => `${k} ${top[k] ?? 0}`).join(', ')}; not counted: shoves and grabs ${top.push})`);
console.log(`three or more at one player: ${seconds(long.all)} s of all kinds in ${cases.length} cases, ${seconds(long.near)} s from close by in ${cases.filter((o) => o.near >= MANY).length} cases`);
for (const o of cases) console.log(`${o.near >= MANY ? '!! ' : '   '}${o.act}, second ${seconds(o.from)}, player ${o.player}${o.down ? ' (down)' : ''}, ${o.difficulty}: ${o.most} for ${(o.ticks / 30).toFixed(2)} s, ${o.near} from close by: ${o.men}`);
