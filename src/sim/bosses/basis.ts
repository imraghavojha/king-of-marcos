import type { PlayerState, SimEvent, Vec3, VehicleState } from '../../shared/types.ts';
import type { Boss } from '../../shared/look.ts';
import type { MissionContext } from '../mission.ts';
import type { Game } from '../index.ts';
import { hurt } from '../combat.ts';
import { bossIndex } from '../roles.ts';
import { mayControl, reach, spared, took } from '../control.ts';
import { guardOf, knock, pushed, rules } from '../pressure.ts';
import { anim } from '../state.ts';
import { quiet } from './quiet.ts';
import { gather, uphill } from '../legs.ts';
import { gait } from '../../shared/gait.ts';
import { heed, stretch } from '../../shared/stride.ts';
import { more } from './way.ts';

// What all the people at the head of the army have in common. See README.md in this folder.
// Nothing is kept outside the saved counters, so a checkpoint, a restart and a late joiner all find the same fight.
export type C = MissionContext;
export const game = (c: C) => (c as unknown as { g: Game }).g;
export const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Ticks. No blow of a boss lands sooner than this after its tell, on any difficulty. */
export const TELL = 14;
/** The first time an attack comes it is slower by this, and never shorter than so many ticks. */
const LESSON = 1.8, SHOWN = 40;
/** Health that is left to somebody whom an attack hits that they have never seen. */
export const KEPT = 25;
/** Ticks after an attack has been shown for the first time in which he begins no other. Enough to get up and away. */
const RESPITE = 90;
/** Metres from which somebody who sees an attack has learnt it as well. */
const SEEN = 30;
/** Ticks after a wound in which he only gets away. */
export const CHANGE = 40;
/** Ticks for which somebody who has just joined is not chosen. */
const NEW = 120;
/** The bits of armour.ts that say what he wears on his head. */
const HEAD = 3 << 2;
const PATROL = 8;
/** Corners of his way that he remembers. */
const CORNERS = 4;

export type End = 'dead' | 'yields' | 'talks' | 'leaves';
const ENDS: End[] = ['dead', 'yields', 'talks', 'leaves'];

export interface Blow {
  id: string;
  /** Ticks of warning on regular. Never shorter than TELL. */
  tell: number;
  /** spot: around the place he chose when the tell began. arc: in front of him. */
  shape: 'spot' | 'arc';
  /** Metres: of the circle, or of the blade. */
  reach: number;
  /** Cosine of half the arc. Default 0.18, a bit less than a half circle. */
  arc?: number;
  damage: number;
  push?: number;
  /** Ticks after the blow in which he can do nothing. This is the opening. */
  rest: number;
  /** Ticks before the blow at which he stops following whoever he aims at. Default: the whole tell. */
  fixed?: number;
  /** A roll or a dive goes under it. */
  under?: boolean;
  /** The rule it follows. Until it has been shown once, it hits nobody. */
  rule?: string;
}
export interface Def {
  /** First word of all his signals and of all his memory. */
  name: string;
  boss: Boss;
  /** What he does differently, one after the other. There are as many wounds as phases. */
  phases: readonly string[];
  blows: readonly Blow[];
  /** Part of the last third of his health at which he gives up. 0: he fights until he falls. Default 0.4. */
  gives?: number;
  /**
   * Cosine of half the arc in front of him that something he carries keeps free of bullets and blades, except in an opening:
   * a shield, a staff, a book bound in iron. From the side and from behind every gun does what it always does.
   */
  ward?: number;
  spawn: { at: Vec3; yaw?: number; mounted?: boolean; group?: string };
}

/** The run he comes out of it with. */
function carried(g: Game, i: number, pace: number) {
  if (gait.on) g.s.army.ledV[i] = pace, g.s.army.ledAt[i] = g.s.time;
  return pace;
}
const mounted = (g: Game, i: number) => !!(g.s.army.view.flags[i] & 8);

/** Somebody at the head of the army, for the length of one tick. */
export class Body {
  readonly c: C;
  readonly g: Game;
  readonly def: Def;
  /** Slot in the army, -1 without him. */
  readonly i: number;
  private key: string;
  constructor(c: C, def: Def, i: number) {
    this.c = c;
    this.g = game(c);
    this.def = def;
    this.i = i;
    this.key = 'boss/' + def.name + '/';
  }

  // ---- Memory
  get(k: string, none = 0) { return this.c.counters[this.key + k] ?? none; }
  has(k: string) { return this.c.counters[this.key + k] !== undefined; }
  set(k: string, v: number) { this.c.counters[this.key + k] = v; }
  del(k: string) { delete this.c.counters[this.key + k]; }
  add(k: string, n = 1) { const v = this.get(k) + n; this.set(k, v); return v; }
  /** True the first time only. */
  once(k: string) { if (this.has(k)) return false; this.set(k, this.c.tick); return true; }
  /** Ticks since k was set to the time, or Infinity. */
  since(k: string) { return this.has(k) ? this.c.tick - this.get(k) : Infinity; }
  mark(k: string) { this.set(k, this.c.tick); }
  put(k: string, p: ArrayLike<number>) { this.set(k + 'X', p[0]); this.set(k + 'Y', p[1]); this.set(k + 'Z', p[2]); }
  place(k: string): Vec3 { return [this.get(k + 'X'), this.get(k + 'Y'), this.get(k + 'Z')]; }
  /** Same seed, same evening. */
  chance(n: number) { return Math.floor((this.g.random() / 4294967296) * n); }

  say(what: string) { this.c.act({ signal: this.def.name + '/' + what }); }

  // ---- Him
  get at(): Vec3 { const v = this.g.s.army.view; return [v.x[this.i], v.y[this.i], v.z[this.i]]; }
  get yaw() { return this.g.s.army.view.yaw[this.i]; }
  get id() { return this.g.s.army.view.id[this.i]; }
  get mounted() { return mounted(this.g, this.i); }
  act(kind: keyof typeof anim, phase = (this.c.tick / 40) % 1) { const v = this.g.s.army.view; v.anim[this.i] = anim[kind]; v.phase[this.i] = phase; }

  // ---- Phases
  get phase() { return this.get('phase'); }
  /** Ticks in this phase. */
  get t() { return this.c.tick - this.get('phaseAt', this.c.tick); }
  enter(n: number) {
    this.set('phase', n);
    this.mark('phaseAt');
    this.still();
    this.say('phase/' + this.def.phases[n]);
  }
  /** Nothing he was about to do happens any more. */
  still() { this.del('blow'); this.del('openTo'); }
  get wounds() { return this.get('wounds'); }
  /** He has been hurt and only wants to get away from there. */
  get changing() { return this.since('hurtAt') < CHANGE; }

  // ---- A rule that is taught
  taught(rule: string) { return this.has('rule/' + rule); }
  teach(rule: string) { if (this.once('rule/' + rule)) this.say('rule/' + rule); }

  // ---- Every attack teaches itself. The first time it is slower, its sign is larger, and it kills nobody.
  /** Has nobody seen this attack yet? */
  first(id: string) { return !this.has('lesson/' + id); }
  /** Ticks of warning for this attack now. Ask when it begins, and keep the answer: it changes when it lands. */
  slow(id: string, ticks: number, way?: number) { return this.first(id) ? Math.max(SHOWN, this.warned(ticks * LESSON, way)) : this.warned(ticks, way); }
  /** The larger sign. Call it when an attack begins, together with whatever else is said. */
  announce(id: string) { if (this.first(id)) this.say('first/' + id); }
  /** It hits somebody. Whoever has never seen it lives to tell. */
  hurts(id: string, p: PlayerState, amount: number, from: Vec3) {
    // Nor does it kill whoever has got up only this moment: the staff of mission 12 had him down again three seconds later.
    if (!this.has('saw/' + id + '/' + p.id) || this.g.s.time < (guardOf(this.g, p).helps ?? 0)) amount = Math.min(amount, p.health - KEPT);
    if (amount > 0) hurt(this.g, p, amount, from, false, true);
  }
  /** It has come down, on somebody or on nobody. Whoever was near enough and could see it knows it from now on. */
  shown(id: string) {
    if (this.first(id)) this.set('respite', this.c.tick + stretch(RESPITE));
    this.mark('lesson/' + id);
    for (const p of this.standing()) if (flat(p.position, this.at) < SEEN && this.sees(p)) this.set('saw/' + id + '/' + p.id, 1);
  }
  /** They have just been taught something. He begins nothing new until they have had time to get away. */
  get respite() { return this.c.tick < this.get('respite'); }

  // ---- Openings
  get open() { return this.c.tick < this.get('openTo') ; }
  opens(ticks: number, why: string) {
    this.set('openTo', Math.max(this.get('openTo'), this.c.tick + ticks));
    this.say('open/' + why);
  }

  // ---- Whom he means
  standing() { return this.c.players.filter((p) => p.health > 0); }
  /** The nearest, but not the same one three times while somebody else is about, and nobody who has only just come. */
  pick(reach: number, fits?: (p: PlayerState) => boolean): PlayerState | null {
    let best: PlayerState | null = null, least = Infinity;
    const at = this.at;
    for (const p of this.c.players) {
      const d = flat(p.position, at);
      if (p.health <= 0 || d > reach || this.since('seen/' + p.id) < this.get('new/' + p.id) || (fits && !fits(p))) continue;
      const cost = d + (this.get('last', -1) === p.id && this.get('turns') > 1 ? 1000 : 0);
      if (cost < least) [best, least] = [p, cost];
    }
    return best;
  }
  /** He has decided on somebody. */
  chose(p: PlayerState) {
    this.set('turns', this.get('last', -1) === p.id ? this.get('turns') + 1 : 1);
    this.set('last', p.id);
  }
  sees(p: PlayerState, up = 1.1) {
    const [x, y, z] = this.at;
    return !this.g.world.covered(x, y + 1.4, z, p.position[0], p.position[1] + up, p.position[2]);
  }

  // ---- Blows
  /** Ticks that this blow is announced, here and now. */
  tell(b: Blow) { return this.busy && this.def.blows[this.get('blow')].id === b.id ? this.get('long', this.warned(b.tell, b.reach)) : this.slow(b.id, b.tell, b.reach); }
  /** Ticks after it in which he can do nothing. */
  rest(b: Blow) { return b.rest > 0 ? b.rest + more(b.reach) : 0; }
  /** A warning of this many ticks on this difficulty, as for everybody in the army, but never as short as theirs may be. `way`: metres that somebody has to go to be out of it. */
  warned(ticks: number, way?: number) { return Math.max(TELL, Math.round(ticks * rules(this.g).tell)) + (way === undefined ? heed() : more(way)); }
  get busy() { return this.has('blow'); }
  strike(id: string, at: ArrayLike<number>, whom?: PlayerState) {
    const n = this.def.blows.findIndex((b) => b.id === id);
    if (n < 0 || this.busy || this.open || this.respite) return false;
    const b = this.def.blows[n];
    // Never two things at once: not while somebody whom it would meet is in a net or on a hook.
    if (this.standing().some((p) => (p === whom || flat(p.position, at) < b.reach + 1) && this.spared(p))) return false;
    const long = this.tell(b);
    if (whom && b.push) this.grip(whom, long);
    this.set('long', long);
    this.set('blow', n);
    this.mark('blowAt');
    this.put('blow', at);
    this.set('whom', whom ? whom.id : -1);
    // So long he holds a place at them. See drive.ts.
    this.g.s.army.blow[this.i] = this.g.s.time + long;
    if (whom) this.chose(whom);
    this.say('tell/' + id);
    this.announce(id);
    return true;
  }
  /** Carries a blow on. True while it, or the rest after it, is all he does. Returns whom it hit through `hits`. */
  blow(hits?: PlayerState[]): boolean {
    if (!this.busy) return false;
    const b = this.def.blows[this.get('blow')], long = this.tell(b), t = this.since('blowAt'), v = this.g.s.army.view;
    const whom = this.c.players.find((p) => p.id === this.get('whom', -1) && p.health > 0);
    const lesson = this.first(b.id), fixed = b.fixed === undefined ? undefined : Math.max(TELL, b.fixed) * (lesson ? LESSON : 1) + more(b.reach);
    if (whom && fixed !== undefined && t < long - fixed) this.put('blow', whom.position);
    const to = this.place('blow');
    if (whom && t < long) this.aims(whom);
    if (t <= long) {
      if (b.shape === 'spot' || t < 4 || (fixed !== undefined && t < long - fixed)) this.turn(to, 9);
      // The first time he throws up his arms before he strikes. That can be seen from the other end of a hall.
      v.anim[this.i] = lesson ? (t < long * 0.45 ? anim.cheer : anim.attackHigh) : t < long * 0.7 ? anim.brace : anim.attackHigh;
      v.phase[this.i] = Math.min(0.99, t / long);
    }
    if (t === long) this.lands(b, to, hits);
    if (t <= long) return true;
    v.anim[this.i] = anim.stagger;
    v.phase[this.i] = Math.min(0.99, (t - long) / Math.max(1, this.rest(b)));
    if (t < long + this.rest(b)) return true;
    this.del('blow');
    return false;
  }
  private lands(b: Blow, to: Vec3, hits: PlayerState[] = []) {
    const shown = !b.rule || this.taught(b.rule), at = this.at, yaw = this.yaw;
    this.say('blow/' + b.id);
    for (const p of this.c.players) {
      const [x, y, z] = p.position;
      if (!shown || p.health <= 0 || Math.abs(y - at[1]) > 2.4) continue;
      if (b.under && p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) continue;
      const dx = x - at[0], dz = z - at[2], d = Math.hypot(dx, dz);
      if (b.shape === 'spot' ? flat(p.position, to) > b.reach : d > b.reach || (d > 0.5 && (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d < (b.arc ?? 0.18))) continue;
      if (this.g.world.covered(at[0], at[1] + 1.3, at[2], x, y + 1, z)) continue;
      this.hurts(b.id, p, b.damage, [at[0], at[1] + 1.4, at[2]]);
      // The wound is one thing, being thrown another.
      if (b.push && this.takes(p)) {
        knock(p, dx, dz, b.push);
        if (b.push >= 6) pushed(this.g, p);
      }
      hits.push(p);
    }
    // A blow that could not hit anybody yet has not been the first one.
    if (shown) this.shown(b.id);
    if (b.rule) this.teach(b.rule);
    this.set('hit', hits.length ? 1 : 0);
    if (b.rest > 0) this.opens(this.rest(b), b.id);
  }

  // ---- Taking control away. The rules are those of control.ts, for bosses and soldiers together.
  /** May he try to seize, pull, blind or throw him now? */
  free(p: PlayerState) { return mayControl(this.g, p, this.i); }
  /** Call this when he begins to, with the ticks until it is decided. False: not now. The others hold back meanwhile. */
  grip(p: PlayerState, ticks: number) {
    if (!this.free(p)) return false;
    reach(this.g, p, this.i, ticks);
    return true;
  }
  /** It is about to happen. True if he has begun it with grip(), or may do it out of hand. Counts as done from here on. */
  takes(p: PlayerState) {
    const c = this.g.s.controls[p.id], his = !!c && c.by === this.id && this.g.s.time <= c.until;
    if (!his && !this.free(p)) return false;
    took(this.g, p);
    return true;
  }
  /** Somebody else has hold of him, or is about to. Nobody starts a blow now. */
  spared(p: PlayerState) { return spared(this.g, p, this.i); }
  /** For as long as this is called every tick, control.ts sees that he is about to strike this player, and lets nobody else seize him. */
  aims(p: PlayerState) {
    const a = this.g.s.army;
    a.target[this.i] = p.id;
    a.press[this.i] = 2;
  }

  // ---- Legs
  turn(to: ArrayLike<number>, rate: number) {
    const v = this.g.s.army.view, i = this.i, left = wrap(Math.atan2(v.x[i] - to[0], v.z[i] - to[2]) - v.yaw[i]);
    v.yaw[i] += Math.max(-rate / 30, Math.min(rate / 30, left));
    return Math.abs(left);
  }
  /** One tick straight ahead. False when something stands in the way. `ridden`: he is carried along at exactly this pace, by a horse in a ride or by his own rush. */
  step(to: ArrayLike<number>, pace: number, ridden = false, ownMount?: VehicleState): boolean {
    const { world: w, s } = this.g, v = s.army.view, i = this.i, dx = to[0] - v.x[i], dz = to[2] - v.z[i], d = Math.hypot(dx, dz);
    if (d < 0.02) return true;
    const k = Math.min(1, (ridden ? carried(this.g, i, pace) : uphill(this.g, i, dx / d, dz / d, gather(this.g, i, dx, dz, pace))) / 30 / d), X = v.x[i] + dx * k, Z = v.z[i] + dz * k, Y = w.groundHeight(X, Z, v.y[i] + 0.6);
    const [r, high, rise] = this.mounted ? [0.42, 2.4, 0.9] : [0.3, 1.8, 0.7];
    if (Math.abs(Y - v.y[i]) > rise || w.blocked(X, Y, Z, r, high, false, false, ownMount)) return false;
    v.x[i] = X;
    v.y[i] = Y;
    v.z[i] = Z;
    const fast = this.mounted ? 7 : 3;
    v.anim[i] = this.mounted ? (pace > fast ? anim.mountedCharge : anim.mounted) : pace > fast ? anim.run : anim.walk;
    v.phase[i] = (v.phase[i] + pace * (this.mounted ? 0.0062 : 0.017)) % 1;
    return true;
  }
  /** Whether he could ride there in one line, by the measures of `step`. */
  private straight(to: ArrayLike<number>) {
    const { world: w } = this.g, [x, high, z] = this.at, far = flat(this.at, to), n = Math.ceil(far / 0.4);
    let y = high;
    for (let k = 1; k <= n; k++) {
      const X = x + ((to[0] - x) * k) / n, Z = z + ((to[2] - z) * k) / n, Y = w.groundHeight(X, Z, y + 0.6);
      if (Math.abs(Y - y) > 0.9 || w.blocked(X, Y, Z, 0.42, 2.4)) return false;
      y = Y;
    }
    return Math.abs(y - to[1]) < 2;
  }
  /** Towards a place, round corners. True once he is there. A second wound can be seen in his legs. */
  go(to: ArrayLike<number>, pace: number, near = 0.6): boolean {
    const at = this.at, { land } = this.g;
    if (flat(at, to) < near && Math.abs(at[1] - to[1]) < 2) return true;
    if (!this.mounted && this.wounds > 1) pace *= 0.75;
    let next: Vec3 = [to[0], to[1], to[2]];
    if (land) {
      // A long way is looked for less often, and its next corners are remembered. It costs a millisecond.
      const far = flat(at, to), old = this.since('wayAt');
      if (this.get('corner') < CORNERS && flat(this.place('way' + this.get('corner')), at) < 0.5) this.add('corner');
      const corner = this.get('corner');
      if (old >= (far > 60 ? 60 : 12) || flat(this.place('goal'), to) > (far > 60 ? 6 : 1.5) || corner >= this.get('corners')) {
        this.mark('wayAt');
        this.put('goal', to);
        // The map is for people on foot. It leads a rider to doors his horse is too tall for, so he takes the straight way wherever she fits.
        const straight = this.mounted && this.straight(to), from = straight ? -1 : land.near(at, 3), goal = from < 0 ? -1 : land.near([to[0], to[1], to[2]], 4, land.part[from]);
        let way: ArrayLike<number> | undefined | null;
        if (goal >= 0 && from !== goal) {
          land.spread(from, Math.min(420, Math.max(90, far * 2.2)), goal);
          way = land.route(goal);
        }
        const n = way && way.length > 5 ? Math.min(CORNERS, way.length / 3 - 1) : 0;
        for (let k = 0; k < n; k++) this.put('way' + k, [way![k * 3 + 3], way![k * 3 + 4], way![k * 3 + 5]]);
        if (!n) this.put('way0', to);
        this.set('corners', n || 1);
        this.set('corner', 0);
      }
      next = this.place('way' + this.get('corner'));
    }
    // Going round something, he keeps to it for a moment instead of turning back into it.
    if (this.since('bendAt') < 10) {
      const h = this.get('bend');
      if (this.step([at[0] + Math.sin(h) * 2, at[1], at[2] + Math.cos(h) * 2], pace)) return false;
    }
    this.turn(next, 7);
    if (this.step(next, pace)) return false;
    // A post, a chair, a corner: round it, always on the same side until he is past.
    const yaw = Math.atan2(next[0] - at[0], next[2] - at[2]), side = this.get('side', 1);
    for (const a of [0.7, 1.3, -0.7, -1.3, 2.1, -2.1]) {
      const h = yaw + a * side;
      if (!this.step([at[0] + Math.sin(h) * 2, at[1], at[2] + Math.cos(h) * 2], pace)) continue;
      if (a < 0) this.set('side', -side);
      this.mark('bendAt');
      this.set('bend', h);
      return false;
    }
    this.act('idle');
    return false;
  }

  // ---- The end
  get end(): End | null { return this.has('end') ? ENDS[this.get('end')] : null; }
  finish(how: End) {
    if (this.end) return;
    this.set('end', ENDS.indexOf(how));
    this.mark('endAt');
    this.still();
    this.say('end/' + how);
  }
}

/** 1: straight at his face. -1: into his back. */
const facing = (yaw: number, d: ArrayLike<number>) => (d[0] * Math.sin(yaw) + d[2] * Math.cos(yaw)) / Math.max(0.001, Math.hypot(d[0], d[2]));

function watch(b: Body) {
  const { g } = b;
  // Somebody new, or everybody after a restart, is told where the fight stands. Cues are for the others.
  let told = g.events.some((e) => e.type === 'mission' && e.phase === 'restore');
  for (let id = 0; id < 8; id++) {
    const here = g.playerIndex(id) >= 0, known = b.has('seen/' + id);
    if (here && !known) {
      b.mark('seen/' + id);
      b.set('new/' + id, b.has('met') ? NEW : 0);
      if (b.has('met')) told = true;
    } else if (!here && known) {
      b.del('seen/' + id);
      b.del('new/' + id);
    }
  }
  b.once('met');
  if (told) {
    b.say('now/' + (b.end ? 'end/' + b.end : b.def.phases[b.phase]));
    if (b.wounds) b.say('now/wound/' + b.wounds);
  }
}

/** Bullets, blades and blasts since the last tick. */
function suffer(b: Body) {
  const { g, i, def } = b, a = g.s.army, v = a.view, parts = def.phases.length, last = b.get('hp', a.max[i]), id = v.id[i];
  let hp = a.hp[i];
  const struck = b.has('struck');
  b.del('struck');
  if (struck && !b.end) hp = Math.min(hp, last - a.max[i] / parts - 1);
  if (hp >= last) return;
  const hits = g.events.filter((e): e is Extract<SimEvent, { type: 'soldierHit' }> => e.type === 'soldierHit' && e.soldier === id),
    blast = g.events.some((e) => e.type === 'explosion');
  const fell = hp <= 0;
  const back = () => {
    if (!fell) return;
    // He was not that easy to kill. See hooks/wounds.patch, with which this never happens. The event may be one tick old
    // already, when something of the mission did it after his own turn. The kill was counted all the same.
    const death = g.events.findIndex((e) => e.type === 'soldierDeath' && e.soldier === id);
    if (death >= 0) g.events.splice(death, 1);
    g.s.kills--;
    v.anim[i] = anim.stagger;
    v.phase[i] = 0;
  };
  const front = !struck && def.ward !== undefined && !b.open && !b.end && !b.changing && !blast && b.get('unwarded') === 0;
  if (front) {
    // Slung over the back, for a ride away from everybody: then it is there, and nothing in front.
    const way = v.yaw[i] + (b.get('slung') ? Math.PI : 0);
    // A knife leaves no direction behind. Its owner stands somewhere.
    const from = hits.length
      ? hits.map((h) => facing(way, h.impulse))
      : [facing(way, [v.x[i] - (b.pick(3)?.position[0] ?? v.x[i]), 0, v.z[i] - (b.pick(3)?.position[2] ?? v.z[i])])];
    const turned = from.filter((f) => f > def.ward!).length;
    // Sparks, not blood.
    for (const h of hits) if (facing(way, h.impulse) > def.ward!) h.armor = 'deflect';
    if (turned) {
      hp = last - (last - hp) * (1 - turned / from.length);
      if (b.since('wardAt') > 12) {
        b.mark('wardAt');
        b.say('ward');
      }
    }
  }
  if (b.end) {
    // From here on it is somebody's choice. Not in the same breath as the shot that made him give up.
    if (b.since('endAt') < CHANGE) {
      hp = last;
      back();
    } else if (hp <= 0 && b.end !== 'dead') b.say('end/killed');
    a.hp[i] = hp;
    b.set('hp', hp);
    return;
  }
  // One wound at a time, whatever it was. He has as much health as the engine gives him, in as many parts as he has phases.
  if (b.changing) {
    hp = last;
    back();
  } else {
    const part = a.max[i] / parts, w = b.wounds, gives = def.gives ?? 0.4, floor = w < parts - 1 ? a.max[i] - part * (w + 1) : part * gives;
    // Health is kept in 32 bits, the floor is not.
    if (hp <= floor + 0.01 && floor > 0) {
      hp = floor;
      back();
      if (w < parts - 1) {
        b.set('wounds', w + 1);
        b.mark('hurtAt');
        b.still();
        // It shows: first the helmet goes, then he limps. The client draws both from what it gets anyway.
        v.flags[i] &= ~2;
        a.armour[i] &= ~HEAD;
        b.say('wound/' + (w + 1));
      } else {
        b.finish('yields');
      }
    } else if (hp > 0 && b.since('ouch') > 15) {
      b.mark('ouch');
      b.say('hurt');
    }
  }
  a.hp[i] = hp;
  b.set('hp', hp);
}

/**
 * Call this once in every tick, first of all. Returns him, or null while there is nothing to do: he has fallen, or he has
 * not come yet. Puts him there the first time.
 */
export function body(c: C, def: Def): Body | null {
  const g = game(c), a = g.s.army, v = a.view;
  let i = bossIndex(g, def.boss);
  if (c.counters['boss/' + def.name + '/slot'] === undefined) {
    if (i < 0) {
      const { at, yaw = 0, mounted = false, group = def.name } = def.spawn;
      c.act({ spawn: { unit: 'boss', boss: def.boss, at, yaw, group, pose: 'patrol', passive: true, role: mounted ? 'mounted' : 'foot' } });
      i = bossIndex(g, def.boss);
      if (i < 0) return null;
    }
    const b = new Body(c, def, i);
    b.set('slot', i);
    b.set('hp', a.hp[i]);
    b.set('phase', 0);
    b.mark('phaseAt');
    b.put('home', b.at);
  }
  if (i < 0) return null;
  const b = new Body(c, def, i);
  watch(b);
  if (a.hp[i] > 0 || b.get('hp') > 0) suffer(b);
  if (!(a.hp[i] > 0)) {
    b.finish('dead');
    quiet(b);
    return null;
  }
  // He belongs to his own file. Posed men are left alone by everything else, see blind.ts and captain.ts.
  if (v.pose[i] !== PATROL) v.pose[i] = PATROL;
  a.passive[i] = a.calm[i] = 1;
  a.steady[i] = 4e9;
  a.startle[i] = a.flinch[i] = a.stun[i] = a.wind[i] = a.press[i] = a.special[i] = a.dazed[i] = a.burn[i] = 0;
  a.vx[i] = a.vy[i] = a.vz[i] = 0;
  v.flags[i] &= ~4;
  // A trapdoor, a stair that is gone: he falls like anybody else, and gets up.
  const under = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.41);
  if (under < v.y[i] - 0.05) v.y[i] = Math.max(under, v.y[i] - 0.28);
  quiet(b);
  // With hooks/wounds.patch the engine itself stops here.
  c.counters['floor/' + v.id[i]] = b.end ? 0 : b.wounds < def.phases.length - 1 ? a.max[i] * (1 - (b.wounds + 1) / def.phases.length) : (a.max[i] / def.phases.length) * (def.gives ?? 0.4);
  return b;
}

/** Something of the mission's own has come down on him: a weight, a gate, a machine. One wound, and nothing he carries turns it. */
export const strikes = (c: C, name: string) => { c.counters['boss/' + name + '/struck'] = 1; };
/** How it ended, for a mission: null while it goes on. */
export function ended(c: C, name: string): End | null {
  const n = c.counters['boss/' + name + '/end'];
  return n === undefined ? null : ENDS[n];
}
/** Which phase he is in, from 0, or -1 before he has come. */
export const phaseOf = (c: C, name: string) => c.counters['boss/' + name + '/phase'] ?? -1;
