import { ANIMS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import { actOf, isComplete, led } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { locate } from '../../src/client/stage/lines.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { Timeline, type Frame, type Score } from '../../src/client/stage/score.ts';
import type { Failure } from './rules.ts';
import { Body, flat, seeker } from './players.ts';
import { route } from './route.ts';
import { drawing, Lens } from './view.ts';
import './gait.ts';
import { stretch } from '../../src/shared/stride.ts';

// Somebody who plays for the first time and never reads the marker. Goes where it is brightest, where people look, where a voice comes from,
// and otherwise where he has not been. What there is to see and hear comes from the same script that places the lamps and the people in the
// real game (src/client/stage/missions), so it needs no picture. Fires, thrown things and collapses come from the simulation.
// Whoever finds the goal of an act like this was led there by the level. Where he gets lost, the marker is all there is, and a person gets lost too.
// He does not die and does not run dry: this is about the way, not about the fight.

const DEATH = ANIMS.indexOf('death'), FACING = new Set(['point', 'film', 'watch', 'look', 'wait', 'pray', 'cheer', 'wave']);
/** Lost: so many seconds with nobody to fight and nobody speaking, and not three metres nearer. Longer for slower legs. */
export const LOST = Math.round(stretch(60));
/** Without a marker nobody can say what nearer is. Then it is so many quiet seconds in which nothing new happens. */
const ADRIFT = Math.round(stretch(120));
/** With enemies about he has other worries. After so many seconds in all he is lost even so. */
const HUNTED = Math.round(stretch(180));
/** How far a lamp draws somebody, a voice carries, and a look can be followed. */
const FAR = 70, HEARD = 45, FOLLOWED = 26;

export interface Draw { kind: 'light' | 'gaze' | 'voice' | 'noise'; name: string; at: Vec3; pull: number }
export interface Stray { acts: { id: string; seconds: number; /** Got through without the marker. */ alone: boolean }[]; /** Whether the lamps and people of the stage were known. */ sees: boolean }

/** What there is to see and hear, half a second at a time. */
export class Senses {
  private readonly line = new Timeline();
  private heard: { draw: Draw; until: number }[] = [];
  private events: SimEvent[] = [];
  private frame: Frame | null = null;
  broken = '';
  private readonly g: Game;
  private readonly score: Score | null;
  constructor(g: Game, score: Score | null) { this.g = g; this.score = score; }
  /** Somebody is speaking right now. Then a person listens. */
  get spoken() { return this.heard.some((h) => h.draw.kind === 'voice'); }
  hear(events: SimEvent[]) { this.events.push(...events); }
  look(s: Snapshot): Draw[] {
    const out: Draw[] = [], { events } = this, t = s.tick;
    this.events = [];
    if (this.score) try { this.frame = this.line.read(this.g.mission, s, events); this.score(this.frame); } catch (error) { this.broken ||= String(error).split('\n')[0]; }
    const add = (kind: Draw['kind'], name: string, at: Vec3, pull: number) => { if (at.every(Number.isFinite)) out.push({ kind, name, at, pull }); };
    for (const e of events) {
      const say = (kind: Draw['kind'], name: string, at: Vec3, pull: number, seconds: number) => this.heard.push({ draw: { kind, name, at, pull }, until: t + seconds * 30 });
      if (e.type === 'line' && this.frame) { const { position: from, source } = locate(e, this.frame); if (from && source !== 'player' && source !== 'party' && e.speaker !== 'phone') say('voice', `${e.speaker}: ${e.id}`, [...from] as Vec3, 5, 8); }
      else if (e.type === 'explosion') say('noise', 'explosion', e.position, 3, 5);
      else if (e.type === 'ring') say('noise', 'telephone', e.position, 3, 6);
      else if (e.type === 'heave' && e.energy > 0.3) say('noise', e.piece, e.position, 3, 5);
    }
    this.heard = this.heard.filter((h) => h.until > t && h.until < t + 600);
    out.push(...this.heard.map((h) => h.draw));
    for (const f of s.fires ?? []) add('light', 'fire', [f.position[0], f.position[1] + 0.5, f.position[2]], 2.5);
    // The candle in his own hand leads nobody anywhere. Half a second later it is where he was, and he would run after it.
    const held = (at: Vec3) => s.players.some((p) => flat(p.position, at) < 1.3 && Math.abs(at[1] - p.position[1]) < 2.2);
    for (const n of this.frame?.notes ?? []) {
      if (n.model === 'light' && held(n.position)) continue;
      // Candela over many orders of size: an eye sees them as steps.
      if (n.model === 'light') add('light', n.key, n.position, Math.log10(1 + (n.cd ?? 0)));
      else if (n.model === 'blaze') add('light', n.key, n.position, 2.5 + Math.min(1.5, n.size ?? 1));
      // Whoever only minds himself shows nobody the way.
      else if (n.model === 'actor' && FACING.has(n.pose ?? 'wait')) { const far = this.sight(n.position, n.yaw); if (far > 4) add('gaze', n.key, [n.position[0] - Math.sin(n.yaw) * far, n.position[1] + 1, n.position[2] - Math.cos(n.yaw) * far], n.pose === 'point' ? 3 : 1.2); }
    }
    return out;
  }
  private sight(at: Vec3, yaw: number) { this.g.world.ray(at[0], at[1] + 1.5, at[2], -Math.sin(yaw), 0, -Math.cos(yaw), FOLLOWED); return this.g.world.distance; }
}

/** Without the serial number: twenty lamps of a kind are one thing to him. */
const called = (d: Draw) => `${d.kind} "${d.kind === 'voice' ? d.name : d.name.replace(/[-.\d]+$/, '')}"`;

export function stranger(g: Game, seed: number, senses: Senses) {
  const { world } = g, body = new Body(world, seed + 31), been = new Map<string, number>(), done = new Map<string, number>(), count = new Map<string, number>();
  const cell = (p: Vec3) => `${Math.round(p[0] / 5)},${Math.round(p[2] / 5)},${Math.round(p[1] / 3)}`;
  let aim: { draw: Draw | null; at: Vec3; from: number } | null = null, act = '';
  body.smooth = true;
  /** Of all there is to see or hear from here, what draws most. A lamp close by looks brighter than the same lamp far away. */
  const choose = (s: Snapshot, p: Vec3, list: Draw[]) => {
    let best = 0.45, pick: Draw | null = null;
    for (const d of list) {
      const far = Math.hypot(flat(p, d.at), d.at[1] - p[1]), reach = d.kind === 'voice' ? HEARD : FAR;
      if (far > reach || far < 2.5 || (d.kind === 'voice' && done.has(d.name))) continue;
      // A voice comes through a wall. Light and looks have to be seen.
      if (d.kind !== 'voice' && !body.sees(p, d.at[0], d.at[1] + 0.2, d.at[2])) continue;
      // Several who look at the same spot draw more than one, and a lit spot that people look at more than either.
      const together = list.reduce((n, o) => n + (o !== d && flat(o.at, d.at) < 4 ? 0.35 * Math.min(2, o.pull) : 0), 0);
      const score = ((d.pull + Math.min(3, together)) * (1.15 - far / reach)) / (1 + 1.6 * (done.get(d.name) ?? 0) + 0.5 * (been.get(cell(d.at)) ?? 0)) + body.rnd() * 0.3;
      if (score > best) { best = score; pick = d; }
    }
    return pick;
  };
  /** Nothing draws him: somewhere open where he has not been. */
  const curious = (p: Vec3): Vec3 => {
    let best = -1e9, at = p;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + body.rnd() * 0.3, free = Math.min(22, body.room(p, a, 24) - 1);
      if (free < 1.5) continue;
      const q: Vec3 = [p[0] - Math.sin(a) * free, p[1], p[2] - Math.cos(a) * free];
      q[1] = world.groundHeight(q[0], q[2], p[1] + 1.2);
      const score = Math.min(free, 14) - (been.get(cell(q)) ?? 0) * 4 + body.rnd() * 5;
      if (Math.abs(q[1] - p[1]) < 4 && score > best) { best = score; at = q; }
    }
    return at;
  };
  return {
    /** What he followed in this act, most often first. */
    get followed() { return [...count].sort((a, b) => b[1] - a[1]).map(([name, n]) => (n > 1 ? `${name} ${n}x` : name)); },
    play(s: Snapshot, list: Draw[]): InputFrame {
      const p = s.players[0], at = p.position, f = body.blank(s, 0);
      if (actOf(s) !== act) { act = actOf(s); aim = null; done.clear(); count.clear(); }
      if (!p.health) { f.buttons = B.use; return f; }
      if (s.tick % 30 === 0) been.set(cell(at), (been.get(cell(at)) ?? 0) + 1);
      const age = aim ? s.tick - aim.from : 0, there = aim && flat(at, aim.at) < 2.6;
      if (aim && (there || age > 420)) { if (aim.draw) done.set(aim.draw.name, (done.get(aim.draw.name) ?? 0) + 1); aim = null; }
      // A new voice turns anybody's head. For anything else he first finishes what he began.
      const call = aim?.draw?.kind !== 'voice' ? list.find((d) => d.kind === 'voice' && !done.has(d.name) && flat(at, d.at) < HEARD && flat(at, d.at) > 2.5) : undefined;
      if (!aim || call) {
        const draw = call ?? choose(s, at, list), name = draw && called(draw);
        if (name) count.set(name, (count.get(name) ?? 0) + 1);
        const to: Vec3 = draw ? [...draw.at] : curious(at);
        // A lamp hangs. One walks to the floor under it.
        if (draw) { const y = world.groundHeight(to[0], to[2], to[1] + 0.3); if (Number.isFinite(y) && to[1] - y < 14) to[1] = y; }
        aim = { draw, at: to, from: s.tick };
      }
      body.go(f, s, 0, aim.at, 1.6, flat(at, aim.at) > 14);
      // The words on the screen he does read.
      if (p.use) f.buttons |= p.use === 'work' ? (s.tick % 300 > 100 ? B.use : 0) : body.tap(s, 0, 14);
      if (!s.weaponsLowered && !p.unarmed) { const j = body.enemy(s, 0, 28); if (j >= 0) body.shoot(f, s, 0, j); }
      return f;
    },
  };
}

/** One game. After getting lost the marker comes back until the act is over, so that the acts behind it are looked at as well. */
export async function stray(recipe: Recipe, level: ConstructorParameters<typeof Session>[1], seed: number, limit: number, enough: () => boolean, score?: Score | null) {
  const s = new Session(recipe, level), { game } = s, real = score === undefined ? await loadScore(recipe.mission) : score, senses = new Senses(game, real), player = stranger(game, seed, senses), guide = seeker(game, seed);
  const failures: (Failure & { picture: string })[] = [], out: Stray = { acts: [], sees: !!real }, track: [number, number][] = [], blank: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  s.every = 150; s.do({ do: 'god', on: true }); s.do({ do: 'ammo', on: true });
  let { snapshot, events } = s.step([{ ...blank, yaw: game.s.players[0].yaw }]), act = actOf(snapshot), from = 0, helped = false, best = Infinity, free = 0, adrift = 0, hunted = 0, list: Draw[] = [], finished = false;
  let look: [number, number] = [0, 0];
  /** What he sees where he gives up, with the place he should have found in red, through walls as well. Drawn, so it needs no screen. The camera comes to rest behind him only now: moving it at every step would cost more than the game. */
  const picture = (text: string, to?: Vec3) => {
    const lens = new Lens(game.world);
    let eye = lens.step(snapshot, snapshot.players[0], look);
    for (let i = 0; i < 45; i++) eye = lens.step(snapshot, snapshot.players[0], look);
    return drawing(game.world, snapshot, eye, to ? [{ step: 'goal', middle: [to[0], to[1] + 1, to[2]], half: [1, 1, 1], r: [1, 0, 0, 0, 1, 0, 0, 0, 1], point: true }] : [], text);
  };
  const told = new Set<string>();
  /** Told for the first time. A reminder is not news, and neither is the small life beside the way. */
  const news = (list: SimEvent[]) => list.reduce((any, e) => { if (e.type !== 'mission' || /^(encounter|director|life|habits|answer|goal\/|special|horn)/.test(e.phase) || told.has(e.phase)) return any; told.add(e.phase); return true; }, false);
  /** Metres on foot to where the marker is. As the crow flies where there is no way. */
  const left = () => {
    const to = led(game, snapshot).objective?.target, p = snapshot.players[0].position;
    if (!to) return null;
    const way = route(game.world, p, to, 1.5, 25_000);
    return way.reached ? way.points.reduce((n, q, i) => (i ? n + flat(way.points[i - 1], q) : 0), 0) : flat(p, to);
  };
  while (s.tick < limit && !finished && !(s.tick % 300 === 0 && enough())) {
    const p = snapshot.players[0];
    senses.hear(events);
    if (s.tick % 15 === 0) { list = senses.look(snapshot); track.push([+p.position[0].toFixed(1), +p.position[2].toFixed(1)]); }
    // At the wheel the road is the way, and a big moment carries people along. Neither is a question of finding it.
    const led_ = helped || p.vehicle !== null;
    const f = led_ ? guide.play(led(game, snapshot), 0) : player.play(snapshot, list);
    ({ snapshot, events } = s.step([f]));
    look = [f.yaw, f.pitch];
    finished = isComplete(events);
    const now = actOf(snapshot);
    if (now !== act || finished) { out.acts.push({ id: act, seconds: Math.round((s.tick - from) / 30), alone: !helped }); act = now; from = s.tick; helped = false; best = Infinity; free = adrift = hunted = 0; }
    // Something new happened: he is on the right way, whatever the marker says.
    if (news(events)) free = adrift = hunted = 0;
    if (s.tick % 30 || helped || finished || !snapshot.objective) continue;
    const v = snapshot.soldiers, q = snapshot.players[0].position;
    let foe = false;
    for (let j = 0; j < v.count && !foe; j++) foe = v.anim[j] !== DEATH && !v.pose?.[j] && Math.hypot(v.x[j] - q[0], v.z[j] - q[2]) < 30 && Math.abs(v.y[j] - q[1]) < 6;
    if (!foe && !senses.spoken && snapshot.players[0].vehicle === null && snapshot.players[0].health > 0) { free++; adrift++; }
    if (snapshot.players[0].vehicle === null) hunted++;
    if (s.tick % 150 === 0) {
      const m = left();
      if (m === null) {
        free = 0;
        if (adrift < ADRIFT) continue;
        const names = player.followed.slice(0, 3);
        failures.push({ rule: 'stranger lost', what: `nothing new for ${ADRIFT} s, and there is no marker either. ${names.length ? `Followed ${names.join(', ')}` : 'Nothing at all drew him'}`, at: [...q], tick: s.tick, act, picture: picture(`stranger, "${act}": nothing new for ${ADRIFT} s`) });
        helped = true;
      }
      else if (m < 6 || m < best - 3) { best = Math.min(best, m); free = hunted = 0; }
      else if (free >= LOST || hunted >= HUNTED) {
        const to = led(game, snapshot).objective!.target!, near = list.filter((d) => flat(d.at, to) < 8), names = player.followed.slice(0, 3);
        const goal = near.length ? `At the goal there is ${[...new Set(near.map(called))].slice(0, 2).join(' and ')}, but it did not draw him` : 'At the goal there is no light, nobody looks there and no voice comes from there';
        failures.push({ rule: 'stranger lost', what: `${free >= LOST ? `${LOST} s` : `${HUNTED} s, most of them with enemies about,`} without getting nearer, still ${Math.round(m)} m to go. ${names.length ? `Followed ${names.join(', ')}` : 'Nothing at all drew him'}. ${goal}`, at: [...q], tick: s.tick, act, picture: picture(`stranger, "${act}": ${Math.round(m)} m to go`, to) });
        helped = true;
      }
    }
  }
  if (!finished && act) out.acts.push({ id: act, seconds: Math.round((s.tick - from) / 30), alone: false });
  return { session: s, failures, stray: out, track, finished, reached: finished ? 'complete' : act, broken: senses.broken };
}
