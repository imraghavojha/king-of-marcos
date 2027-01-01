// Who sees something terrible and does nothing? Everybody of the stage within 25 m of an explosion or a killing is looked at for two seconds.
// RUNS: faster than a walk at any moment of it. DUCKS: a pose of fright or of somebody who has taken cover. LOOKS: his body faces it.
// NOTHING: none of the three. Part of every lab run (play.ts) and of `blocked`.
//
// The shared step that frightens everybody (src/client/stage/shock.ts) runs here as in the game, so what it does to the bodies counts. Whoever moves head and eyes
// only, on purpose, is counted apart: see HANDS.
//
// What the picture adds by itself is not counted, because it is the same for everybody: at a shot or an explosion each person flinches and turns the eyes
// to it for a moment (src/client/stage/people.ts, folk/mind.ts). Whoever does nothing here does no more than that.
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { isPerson } from '../../src/client/stage/folk/roles.ts';
import { common } from '../../src/client/stage/common.ts';
import { Timeline, type Frame, type Score } from '../../src/client/stage/score.ts';
import { Shock } from '../../src/client/stage/shock.ts';
import { Arrivals, type Sees } from '../../src/client/stage/arrivals.ts';
import type { Game } from '../../src/sim/index.ts';
import { actOf } from '../../src/lab/adapter.ts';

/** Metres within which it cannot be missed, steps until somebody should have done something, and how far from the player it still belongs to his picture. */
export const NEAR = 25, WAIT = 60, SEEN = 60;
/** How often the stage is asked, in steps. */
const EVERY = 3;
/** Metres a second. A hurried walk is less, see gait() in folk/mind.ts. */
const RUN = 2;
export const FRIGHT = new Set(['startle', 'frozen', 'trip', 'haul', 'hauled', 'against', 'flee', 'cower', 'hide', 'floor', 'floorHug', 'yield', 'vault', 'sitDuck']);
/** Hands before the mouth or on the head, and people who are down with it. Some stand like that all day, so here only whoever begins with it is frightened. */
export const SHOCK = new Set(['mouth', 'head', 'despair', 'huddle', 'sitMouth', 'sitHead']);
/** Both hands are somebody else's or busy, or the body does not obey: shock.ts moves the eyes only. tests/lab/witness.test.ts compares this list with it. */
export const HANDS = new Set(['hug', 'hugged', 'comfort', 'support', 'tend', 'clutch', 'lead', 'led', 'shake', 'despair', 'vest', 'start', 'push', 'bread', 'case', 'limp', 'carry']);
/** They cannot, or somebody else decides for them. */
export const UNABLE = new Set(['asleep', 'lie', 'hauled', 'swim', 'afloat', /* Run over: he lies, rolls over and gets up. */ 'felled', 'rises']);

export type Did = 'runs' | 'ducks' | 'looks' | 'nothing';
export interface Bang { what: 'explosion' | 'killing'; act: string; tick: number; at: Vec3; people: { who: string; at: Vec3; far: number; did: Did; pose: string; /** Head and eyes only, on purpose. */ eyes?: boolean }[] }
export interface Seen { bangs: Bang[]; /** Why the stage was not known, if it was not. */ blind?: string }
interface Body { who: string; at: Vec3; yaw: number; pose: string; eyes: boolean }
interface Open { bang: Bang; people: Map<string, { who: string; from: Vec3; last: Vec3; t: number; far: number; pose: string; began: string; eyes: boolean; ran: boolean; ducked: boolean; looked: boolean }> }

/** Everybody on the stage who could run, by name. */
export function crowd(s: Snapshot, frame: Frame | null): Map<string, Body> {
  const out = new Map<string, Body>(), hurt = new Set((s.people ?? []).filter((p) => p.kind === 'wounded').map((p) => `person:${p.id}`));
  for (const n of frame?.notes ?? []) if (n.model === 'actor' && !hurt.has(n.key) && n.role && isPerson(n.role) && n.carrier === undefined && !UNABLE.has(n.pose ?? '') && Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) < 0.7 && !((n.fall ?? 0) > 0.5)) out.set(n.key, { who: `${n.role} (${n.key})`, at: [...n.position], yaw: n.yaw, pose: n.pose ?? 'wait', eyes: HANDS.has(n.pose ?? '') || !!n.leftHand || !!n.rightHand || !!(n.nerve ?? frame!.nerve) });
  return out;
}

/** The stage as the game puts it together: first the people of the simulation, hostages and neighbours, then those of the mission's own script, and last what frightens them all.
 *  `shock` null: without that last step, for tests of the counting alone. */
export class Stage {
  private readonly line = new Timeline();
  private before: Snapshot | null = null;
  private readonly score: Score;
  private readonly shock: Shock | null;
  private readonly arrivals = new Arrivals();
  constructor(score: Score, shock: Shock | null = new Shock()) { this.score = score; this.shock = shock; }
  /** `film`: a scene is playing. Then everybody does what the scene says. */
  read(g: Game, s: Snapshot, events: SimEvent[], film = false, view?: { sees: Sees; eyes: Vec3[] }): Frame {
    const f = this.line.read(g.mission, s, events);
    // The browser has an active course for hands on a ledge. Without it
    // the witness only saw the two endpoints of a climb.
    common(f, this.before, 1, g.world.course ?? null);
    this.score(f);
    this.shock?.events(events);
    if (film) this.shock?.reset(); else this.shock?.apply(f, g.world);
    if (view) this.arrivals.apply(f, view.sees, view.eyes, g.world, film);
    // The simulation goes on writing into the same objects.
    this.before = { ...s, people: s.people?.map((p) => ({ ...p, position: [...p.position] })) };
    return f;
  }
}

export class Witness {
  readonly out: Seen = { bangs: [] };
  private readonly g: Game;
  private readonly stage: Stage | null;
  private queue: SimEvent[] = [];
  private open: Open[] = [];
  /** Until when somebody is not asked again: one fight is one fright. */
  private asked = new Map<string, number>();
  constructor(g: Game, score: Score | null, shock?: Shock | null) { this.g = g; this.stage = score && new Stage(score, shock); if (!score) this.out.blind = 'the mission has no stage script'; }

  /** `given`: the stage of this step, from somebody who has it already. Without it the stage is asked here. */
  after(t: number, s: Snapshot, events: readonly SimEvent[], given?: Frame | null) {
    this.queue.push(...events);
    if (t % EVERY || this.out.blind) return;
    let frame = given ?? null;
    if (!given) try { frame = this.stage!.read(this.g, s, this.queue); } catch (error) { this.out.blind = String(error).split('\n')[0]; return; }
    const news = this.queue; this.queue = [];
    const terrible = news.flatMap((e): [Bang['what'], Vec3][] => {
      // Fireworks are what people came for.
      if (e.type === 'explosion' && e.kind !== 'firework') return [['explosion', e.position]];
      if (e.type === 'soldierDeath') return [['killing', e.position]];
      if (e.type === 'playerDowned') { const p = s.players.find((q) => q.id === e.player); return p ? [['killing', p.position]] : []; }
      return [];
    });
    if (!terrible.length && !this.open.length) return;
    const there = crowd(s, frame);
    for (const o of this.open) this.follow(o, t, there);
    this.open = this.open.filter((o) => t - o.bang.tick < WAIT || (this.close(o), false));
    for (const [what, at] of terrible) if (s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < SEEN)) this.begin(what, at, t, s, there);
  }
  /** What was not over yet when the game ended says nothing. */
  end(): Seen { this.open = []; return this.out; }

  private begin(what: Bang['what'], at: Vec3, t: number, s: Snapshot, there: Map<string, Body>) {
    const people: Open['people'] = new Map();
    for (const [key, b] of there) {
      const far = Math.hypot(b.at[0] - at[0], b.at[2] - at[2]);
      if (far > NEAR || Math.abs(b.at[1] - at[1]) > 6 || (this.asked.get(key) ?? -1) > t) continue;
      // An explosion is heard through a wall. A man who falls has to be in sight.
      if (what === 'killing' && this.g.world.covered(at[0], at[1] + 1, at[2], b.at[0], b.at[1] + 1.55, b.at[2])) continue;
      this.asked.set(key, t + 300);
      people.set(key, { who: b.who, from: b.at, last: b.at, t, far, pose: b.pose, began: b.pose, eyes: b.eyes, ran: false, ducked: FRIGHT.has(b.pose), looked: false });
    }
    if (people.size) this.open.push({ bang: { what, act: actOf(s), tick: t, at: [...at], people: [] }, people });
  }
  private follow(o: Open, t: number, there: Map<string, Body>) {
    for (const [key, p] of o.people) {
      const b = there.get(key);
      // Taken off the stage, or beyond help: nobody can say what he did.
      if (!b) { o.people.delete(key); continue; }
      const step = Math.hypot(b.at[0] - p.last[0], b.at[2] - p.last[2]);
      // Half a second at a time. Whoever is put somewhere else has not run there.
      if (t - p.t >= 15) { if (step < 6) p.ran ||= step / ((t - p.t) / 30) > RUN; p.last = b.at; p.t = t; }
      p.ducked ||= FRIGHT.has(b.pose) || (SHOCK.has(b.pose) && b.pose !== p.began);
      p.eyes &&= b.eyes;
      p.pose = b.pose;
      const dx = o.bang.at[0] - b.at[0], dz = o.bang.at[2] - b.at[2], d = Math.hypot(dx, dz) || 1;
      p.looked ||= t - o.bang.tick >= 9 && (-Math.sin(b.yaw) * dx - Math.cos(b.yaw) * dz) / d > 0.6;
    }
  }
  private close(o: Open) {
    for (const p of o.people.values()) o.bang.people.push({ who: p.who, at: p.from, far: p.far, pose: p.pose, did: p.ran ? 'runs' : p.ducked ? 'ducks' : p.looked ? 'looks' : 'nothing', ...(p.eyes && { eyes: true }) });
    if (o.bang.people.length) this.out.bangs.push(o.bang);
  }
}

// ---- In words ----

const clock = (tick: number) => `${Math.floor(tick / 1800)}:${String(Math.floor(tick / 30) % 60).padStart(2, '0')}`;
export interface Tally { people: number; runs: number; ducks: number; looks: number; nothing: number; /** Not among the people before. */ eyes: number }
export function tally(bangs: readonly Bang[]): Tally {
  const n: Tally = { people: 0, runs: 0, ducks: 0, looks: 0, nothing: 0, eyes: 0 };
  for (const b of bangs) for (const p of b.people) if (p.eyes) n.eyes++; else { n.people++; n[p.did]++; }
  return n;
}
/** One line for the mission, and the three places where most people stay as they are. */
export function witnessed(games: readonly { seen: Seen; name: string }[], most = 3): string[] {
  const all = games.flatMap((g) => g.seen.bangs.map((bang) => ({ bang, g }))), n = tally(all.map((x) => x.bang)), blind = games.filter((g) => g.seen.blind), part = (k: number) => `${Math.round((k / n.people) * 100)}%`;
  const out = [n.people ? `within ${NEAR} m of an explosion or a killing: ${n.people} times somebody, of whom ${part(n.runs)} run, ${part(n.ducks)} duck, ${part(n.looks)} only face it, ${part(n.nothing)} do nothing for ${WAIT / 30} s${n.eyes ? `. Head and eyes only, on purpose: ${n.eyes} more` : ''}`
    : `nobody of the stage was within ${NEAR} m of an explosion or a killing`];
  const places: { act: string; what: string; at: Vec3; idle: number; people: number; when: string; who: string }[] = [];
  for (const { bang, g } of all) {
    const asked = bang.people.filter((p) => !p.eyes), idle = asked.filter((p) => p.did === 'nothing');
    if (!asked.length) continue;
    const p = places.find((x) => x.act === bang.act && Math.hypot(x.at[0] - bang.at[0], x.at[2] - bang.at[2]) < 15);
    if (p) { p.idle += idle.length; p.people += asked.length; if (!p.who && idle[0]) p.who = `${idle[0].who}, pose ${idle[0].pose}, ${idle[0].far.toFixed(0)} m away`; continue; }
    places.push({ act: bang.act, what: bang.what, at: bang.at, idle: idle.length, people: asked.length, when: `${clock(bang.tick)}, ${g.name}`, who: idle[0] ? `${idle[0].who}, pose ${idle[0].pose}, ${idle[0].far.toFixed(0)} m away` : '' });
  }
  for (const p of places.filter((x) => x.idle).sort((a, b) => b.idle - a.idle).slice(0, most)) out.push(`  ${p.idle} of ${p.people} do nothing at the ${p.what} at ${p.at.map((v) => v.toFixed(0)).join(' ')} (${p.when}), act ${p.act}: ${p.who}`);
  if (blind.length) out.push(`  the people of the stage are not known in ${blind.length} of ${games.length} games: ${blind[0].seen.blind}`);
  return out;
}
