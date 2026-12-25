// Who stands next to something terrible and shows nothing? Part of `blocked` (npm run lab -- blocked 01), no picture and no GPU.
// Asked is everybody, soldier or not, within 12 m of a death, an explosion or something that falls, with nothing solid between it and his eyes.
// He has two seconds for one of: a turn, a step (or an end to his steps), a word, a crouch or another pose of fright. Whoever strikes, shoots or loads is fighting.
//
// Counted apart: men who hold on purpose (`calm`, `steady` for good or renewed again and again by their group, and those who sit in the stands), and whoever was
// frightened a few seconds ago: the simulation lets nobody jerk twice within seven seconds, and nobody is asked twice within ten.
// Holding on purpose is also, when something falls and only then, whoever knows the play: the groups in `unmoved` of the mission.
// A boss who is fighting is not asked: he looks at his opponent. Men whom `shock()` of the simulation frightens at this very blow are asked although it sets `steady`
// on them, and are measured like everybody else: being on its list is no answer.
// Also apart: people who move head and eyes only, on purpose (HANDS in witness.ts, a hand that a script holds to something, `nerve` of a scene).
// The small flinch and the glance that the picture adds to every person at a bang (folk/mind.ts) are no reaction here.
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { locate } from '../../src/client/stage/lines.ts';
import type { Frame } from '../../src/client/stage/score.ts';
import type { Game } from '../../src/sim/index.ts';
import { actOf } from '../../src/lab/adapter.ts';
import { crowd, FRIGHT, HANDS, SHOCK } from './witness.ts';

export const NEAR = 12, WAIT = 60;
/** Metres from a player within which it still belongs to his picture. */
const SEEN = 60, HELD = 900, AGAIN = 300, /** A group that holds its men gives them a few steps at a time, again and again. */ RENEWED = 12, /** Samples of the past, three steps each: half a second. */ PAST = 5;
const set = (...names: (typeof ANIMS)[number][]) => new Set(names.map((n) => ANIMS.indexOf(n)));
const FIGHTS = set('attackHigh', 'attackLow', 'thrust', 'shoot', 'reload', 'throw', 'shove', 'grab', 'mountedCharge'), DUCKS = set('stagger', 'knockdown', 'getUp', 'kneel', 'flee', 'flinch', 'pray', 'cower', 'shieldWall'), SPEAKS = set('shout', 'point'), DEATH = ANIMS.indexOf('death'), SPECTATOR = 6;
/** Steps after a blow of his own in which a boss is still fighting. */
const DUEL = 300;
/** Not in every build yet: src/sim/shock.ts and `unmoved` of a mission (src/sim/ranks.ts). */
interface Later { shock?: readonly { slot: number }[] }
export function unmoved(list: readonly string[] | undefined, group: string) { return !!list?.some((n) => (n.endsWith('*') ? group.startsWith(n.slice(0, -1)) : n === group)); }

export type Answer = 'fights' | 'crouch' | 'step' | 'turn' | 'word' | 'nothing';
export type Kind = 'explosion' | 'death' | 'falling';
export interface One { who: string; soldier: boolean; at: Vec3; far: number; answer: Answer; held: boolean; /** Head and eyes only, on purpose. */ eyes: boolean; /** He was looking there anyway. */ faced: boolean; pose: string }
export interface Terror { what: Kind; act: string; tick: number; at: Vec3; people: One[] }
interface Now { who: string; soldier: boolean; at: Vec3; yaw: number; pose: string; frightened: boolean; fights: boolean; speaks: boolean; eyes: boolean; boss: boolean; /** His group knows the play. */ knows: boolean; /** One of those whom the simulation frightens just now. */ shocked: boolean; /** For good. */ calm: boolean; /** Until when he does not jerk. */ steady: number }
interface Asked extends One { yaw: number; speed: number; last: Vec3; t: number; calm: boolean; renewed: boolean; knows: boolean }

const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export class Bystanders {
  readonly out: Terror[] = [];
  private readonly g: Game;
  private past: Map<string, Now>[] = [];
  private open: { terror: Terror; people: Map<string, Asked> }[] = [];
  private asked = new Map<string, number>();
  /** When a boss struck last. */
  private struck = new Map<string, number>();
  constructor(g: Game) { this.g = g; }

  /** Every third step, with all events since the last time. */
  after(t: number, s: Snapshot, events: readonly SimEvent[], frame: Frame | null) {
    const there = this.everybody(s, frame), words: Vec3[] = [];
    if (frame) for (const e of events) if (e.type === 'line') try { words.push(locate(e, frame).position as Vec3); } catch { /* Nobody knows who speaks. */ }
    for (const [key, b] of there) if (b.boss && b.fights) this.struck.set(key, t);
    for (const o of this.open) this.follow(o, t, there, words);
    this.open = this.open.filter((o) => t - o.terror.tick < WAIT || (this.close(o), false));
    for (const [what, at] of this.terrible(events, s)) if (s.players.some((p) => flat(p.position, at) < SEEN)) this.begin(what, at, t, s, there);
    this.past.push(there); if (this.past.length > PAST) this.past.shift();
  }
  /** What was not over when the game ended says nothing. */
  end(): Terror[] { this.open = []; return this.out; }

  private terrible(events: readonly SimEvent[], s: Snapshot): [Kind, Vec3][] {
    return events.flatMap((e): [Kind, Vec3][] => {
      if (e.type === 'explosion' && e.kind !== 'firework') return [['explosion', e.position]];
      if (e.type === 'soldierDeath') return [['death', e.position]];
      if (e.type === 'playerDowned') { const p = s.players.find((q) => q.id === e.player); return p ? [['death', p.position]] : []; }
      // Creaking and cracking are the warning. What counts is that it strikes or breaks, from the weight of a door on.
      if (e.type === 'heave' && (e.what === 'hit' || e.what === 'break') && e.energy >= 0.3) return [['falling', e.position]];
      if (e.type === 'collapse') {
        const { world } = this.g, base = world.panelBase(e.building), all = base === undefined ? [] : e.panels.flatMap((id) => (world.boxes[base + id] && world.boxes[base + id].panel.kind !== 'window' ? [world.boxes[base + id].panel.center] : []));
        if (!all.length) return [];
        // Where it comes down, not where it hung.
        const x = all.reduce((n, c) => n + c[0], 0) / all.length, z = all.reduce((n, c) => n + c[2], 0) / all.length;
        return [['falling', [x, world.groundHeight(x, z, Math.min(...all.map((c) => c[1]))), z]]];
      }
      return [];
    });
  }
  private everybody(s: Snapshot, frame: Frame | null): Map<string, Now> {
    const out = new Map<string, Now>(), v = s.soldiers, a = this.g.s.army, shocked = new Set(((this.g.s as Later).shock ?? []).map((x) => x.slot)), list = (this.g.mission as { unmoved?: readonly string[] }).unmoved;
    for (const [key, b] of crowd(s, frame)) out.set(key, { who: b.who, soldier: false, at: b.at, yaw: b.yaw, pose: b.pose, frightened: FRIGHT.has(b.pose) || SHOCK.has(b.pose), fights: false, speaks: false, eyes: b.eyes, boss: false, knows: false, shocked: false, calm: false, steady: 0 });
    for (let i = 0; i < v.count; i++) {
      const at: Vec3 = [v.x[i], v.y[i], v.z[i]], pose = v.pose?.[i] ?? 0;
      if (v.anim[i] === DEATH || !a.hp[i] || v.engine?.[i] || v.water?.[i] || a.thrown[i] || a.dazed[i] || UNITS[v.unit[i]] === 'dog' || !s.players.some((p) => flat(p.position, at) < SEEN + NEAR)) continue;
      out.set(`s${v.id[i]}`, { who: UNITS[v.unit[i]], soldier: true, at, yaw: v.yaw[i], pose: `${ANIMS[v.anim[i]]}${pose ? `, posed ${['', 'sit', 'eat', 'guard', 'work', 'talk', 'spectate', 'flee', 'patrol'][pose] ?? pose}` : ''}`, frightened: DUCKS.has(v.anim[i]) || pose === 7, fights: FIGHTS.has(v.anim[i]), speaks: SPEAKS.has(v.anim[i]), eyes: false, boss: !!a.boss[i], knows: unmoved(list, a.groups[a.group[i]] ?? ''), shocked: shocked.has(i), calm: !!a.calm[i] || pose === SPECTATOR || a.steady[i] > s.tick + HELD, steady: Math.max(0, a.steady[i] - s.tick) });
    }
    return out;
  }
  private begin(what: Kind, at: Vec3, t: number, s: Snapshot, there: Map<string, Now>) {
    const people = new Map<string, Asked>(), { world } = this.g;
    for (const [key, b] of there) {
      const far = flat(b.at, at);
      if (far > NEAR || far < 0.3 || Math.abs(b.at[1] - at[1]) > 5 || (this.asked.get(key) ?? -1) > t) continue;
      if (b.boss && (s.duel?.accepted || t - (this.struck.get(key) ?? -DUEL) < DUEL)) continue;
      // Frightened by a shot just before, and not held: his next jerk comes only later. Unless it is this blow that frightens him.
      const now = b.shocked && !this.past.at(-1)?.get(key)?.shocked;
      if (!now && !b.calm && b.steady > RENEWED) continue;
      // A thing that has come down does not hide itself: its last metre and a half on his side is free.
      const free = what === 'falling' ? Math.min(1.5, far - 0.3) / far : 0, eye = b.at[1] + 1.55, from: Vec3 = [at[0] + (b.at[0] - at[0]) * free, at[1] + 1 + (eye - at[1] - 1) * free, at[2] + (b.at[2] - at[2]) * free];
      if (world.covered(...from, b.at[0], eye, b.at[2])) continue;
      this.asked.set(key, t + AGAIN);
      const before = this.past[0]?.get(key), speed = before ? flat(before.at, b.at) / ((this.past.length * 3) / 30) : 0, dx = at[0] - b.at[0], dz = at[2] - b.at[2];
      people.set(key, { who: b.who, soldier: b.soldier, at: b.at, far, answer: b.fights ? 'fights' : b.frightened && !HANDS.has(b.pose) ? 'crouch' : 'nothing', held: false, eyes: b.eyes, faced: (-Math.sin(b.yaw) * dx - Math.cos(b.yaw) * dz) / far > 0.8, pose: b.pose, yaw: b.yaw, speed, last: b.at, t, calm: !now && b.calm, renewed: !now && b.steady > 0, knows: b.knows && what === 'falling' });
    }
    if (people.size) this.open.push({ terror: { what, act: actOf(s), tick: t, at: [...at], people: [] }, people });
  }
  private follow(o: { people: Map<string, Asked> }, t: number, there: Map<string, Now>, words: readonly Vec3[]) {
    for (const [key, p] of o.people) {
      const b = there.get(key);
      // Taken off the stage, dead or thrown through the air: nobody can say what he would have done.
      if (!b) { o.people.delete(key); continue; }
      p.calm &&= b.calm; p.eyes &&= b.eyes; p.renewed &&= b.steady > 0 && b.steady <= RENEWED;
      if (p.answer !== 'nothing') continue;
      if (b.fights) p.answer = 'fights';
      else if (b.frightened && b.pose !== p.pose) p.answer = 'crouch';
      else if (b.speaks || words.some((w) => flat(w, b.at) < 0.8 && Math.abs(w[1] - b.at[1]) < 2.5)) p.answer = 'word';
      else if (t - p.t >= 15) {
        // Half a second at a time. Who stood takes a step, who walked stops, hurries or is put off his way. Whoever is put somewhere else did nothing.
        const way = flat(p.last, b.at), speed = way / ((t - p.t) / 30);
        if (way < 6 && (p.speed < 0.3 ? way > 0.3 : speed < p.speed * 0.5 || speed > p.speed * 1.5 + 0.3)) p.answer = 'step';
        p.last = b.at; p.t = t;
      }
      if (p.answer === 'nothing' && turned(p.yaw, b.yaw) > (p.speed < 0.3 ? 0.4 : 0.8)) p.answer = 'turn';
    }
  }
  private close({ terror, people }: { terror: Terror; people: Map<string, Asked> }) {
    for (const { who, soldier, at, far, answer, eyes, faced, pose, calm, renewed, knows } of people.values()) terror.people.push({ who, soldier, at, far, answer, held: calm || renewed || knows, eyes, faced, pose });
    if (terror.people.length) this.out.push(terror);
  }
}

// ---- In words ----

const clock = (tick: number) => `${Math.floor(tick / 1800)}:${String(Math.floor(tick / 30) % 60).padStart(2, '0')}`;
export interface Game_ { terrors: readonly Terror[]; mission: string; seed: number }
/** `asked` and `nothing` without those who hold on purpose or move the eyes only. */
export interface Count { asked: number; nothing: number; faced: number; held: number; heldNothing: number; eyes: number }
export function count(games: readonly Game_[], of: (p: One) => boolean = () => true): Count {
  const n: Count = { asked: 0, nothing: 0, faced: 0, held: 0, heldNothing: 0, eyes: 0 };
  for (const g of games) for (const t of g.terrors) for (const p of t.people) if (of(p)) {
    const idle = p.answer === 'nothing';
    if (p.held) { n.held++; if (idle) n.heldNothing++; } else if (p.eyes) n.eyes++; else { n.asked++; if (idle) { n.nothing++; if (p.faced) n.faced++; } }
  }
  return n;
}
export interface Spot { mission: string; act: string; what: Kind; at: Vec3; when: string; nothing: number; asked: number; games: number; who: string }
/** Where most of them stand and do nothing, over all games given. The same act within ten metres is one place. The time is the worst single case. */
export function worst(games: readonly Game_[], most = 10, of: (p: One) => boolean = () => true): Spot[] {
  const spots: (Spot & { seeds: Set<number>; top: number })[] = [];
  for (const g of games) for (const t of g.terrors) {
    const asked = t.people.filter((p) => !p.held && !p.eyes && of(p)), idle = asked.filter((p) => p.answer === 'nothing').sort((a, b) => a.far - b.far);
    if (!idle.length) continue;
    let s = spots.find((x) => x.mission === g.mission && x.act === t.act && flat(x.at, t.at) < 10);
    if (!s) spots.push((s = { mission: g.mission, act: t.act, what: t.what, at: t.at, when: '', nothing: 0, asked: 0, games: 0, who: '', seeds: new Set(), top: 0 }));
    s.nothing += idle.length; s.asked += asked.length; s.seeds.add(g.seed); s.games = s.seeds.size;
    if (idle.length > s.top) {
      const kinds = new Map<string, number>(); for (const p of idle) kinds.set(p.who, (kinds.get(p.who) ?? 0) + 1);
      s.top = idle.length; s.what = t.what; s.when = `${clock(t.tick)}, seed ${g.seed}`;
      s.who = `${[...kinds].slice(0, 3).map(([w, n]) => (n > 1 ? `${n} ${w}` : w)).join(', ')}; nearest ${idle[0].far.toFixed(0)} m, ${idle[0].pose}`;
    }
  }
  return spots.sort((a, b) => b.nothing - a.nothing).slice(0, most).map(({ seeds: _, top: __, ...s }) => s);
}
export const share = (n: Count) => (n.asked ? `${Math.round((n.nothing / n.asked) * 100)}% of ${n.asked}` : 'nobody');
export function indifferent(games: readonly Game_[], most = 3): string[] {
  const all = count(games), men = count(games, (p) => p.soldier), people = count(games, (p) => !p.soldier);
  return [`within ${NEAR} m of a death, an explosion or something falling, in sight of it, and no turn, step, word or crouch in ${WAIT / 30} s: ${share(all)} (soldiers ${share(men)}, people ${share(people)}; ${all.faced} of them faced it already). Holding on purpose: ${all.heldNothing} of ${all.held}${all.eyes ? `. Head and eyes only, on purpose: ${all.eyes} more` : ''}`,
    ...worst(games, most).map((s) => `  ${s.nothing} of ${s.asked} at the ${s.what} at ${s.at.map((v) => v.toFixed(0)).join(' ')} (${s.when}), act ${s.act}: ${s.who}`)];
}
