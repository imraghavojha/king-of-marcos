import type { Bank, Layer } from './bank.ts';
import { BUS, FLAT_MODE, OP, type Core } from './core.ts';
import type { Scene } from './engine.ts';
import { scoreInstalled, spotFor, type Spot } from './spotting.ts';
import { toGain } from './sounds.ts';

/** How open each layer is, in decibels. -60 is closed. */
type Mix = Record<'bed' | 'pulse' | 'lead' | 'power', number>;
interface Section { cue: string; index: number; start: number; end: number; bar: number; parts: Part[] }
/** One layer of a section: its voice in core.ts and the level it was last told. */
interface Part { stem: string; voice: number; level: number }
interface Next { cue: string; index: number; buffers: Layer[] | null; bar: number; length: number }

/** Voices for the score: four layers each of what plays, what fades and what fades behind that. */
export const SCORE = 16;
/** Keeps the score under the shooting. */
const TRIM = 0.75;
/** The high strings are not switched on. They are there after about two seconds. */
const STRINGS = 0.8;
const QUIET = new Set(['dread', 'library', 'water', 'theme']);
const BOSS_CUE: Record<string, string> = { quartermaster: 'quarter', champion: 'champion', herald: 'herald', archivist: 'archivist', king: 'king' };

/**
 * The ways an act of the director can be played. Silence is one of the instruments.
 *
 * build  open: from the bed upwards. drum: the pulse alone, the rest follows. late: nothing at all until they are close.
 * peak   straight: everything on the next bar line. gap: one bar of nothing first, and then everything. drop: only the drums for a bar.
 * fade   thin: one layer after the other. cut: it stops on a bar line, and you hear yourself breathe. drum: the pulse walks on alone, then stops.
 * rest   nothing: the place has it to itself. late: a quiet cue after a while. friends: the theme, soon.
 */
export const FORMS: Record<string, readonly string[]> = { build: ['open', 'drum', 'late'], peak: ['straight', 'gap', 'drop'], fade: ['thin', 'cut', 'drum'], rest: ['nothing', 'late', 'friends'] };

/**
 * What they are after colours the score for a while: how much more it leans forward, and decibels for the layers.
 * Someone who only holds a passage is a threat that does not move. A thief is all legs. When they leave, so does the music.
 */
const GOAL: Record<string, readonly [lean: number, bed: number, pulse: number, lead: number, power: number]> = {
  kill: [0.1, 0, 0, 0, 1], door: [0.06, 0, 1, -3, 1], burn: [0.08, 0, 0, 1, 1], free: [0, 1, -2, 1, -3], cut: [0.08, -2, 2, 0, -1], steal: [0.02, -4, 3, -3, -2], hold: [-0.08, 2, -4, -4, -4], leave: [-0.3, 0, -6, 0, -30],
};
const NOTHING = [0, 0, 0, 0, 0] as const, COLOUR = 26;
/** The sections with the whole brass (tools/audio/music/cues.py). Kept for the moment in which it turns: if they always play, they say nothing. */
export const TURN: Record<string, readonly number[]> = { combat: [3, 9, 11], seven: [2] };

/**
 * The score. Every cue is a set of sections that follow one another in any order, each with four layers.
 * What happens on screen opens and closes layers at once, and changes cue on a bar line.
 */
export class Music {
  volume = 1;
  /** What the director is doing in missions made of acts: build, peak, fade, rest. Empty elsewhere. */
  get mood() { return this.act; }
  set mood(mood: string) { this.turn(mood); }
  private act = ''; private actAt = 0;
  /** How this build, peak, fade and rest are played. Drawn anew each time, and never the same twice in a row. */
  readonly form: Record<string, string> = {};
  /** Nothing begins before this. Unlike a rest it holds for loud cues too. */
  private heldUntil = 0; private liftUntil = 0;
  /** The brass is asked for, on the next bar line. */
  private turns = false;
  private aim = ''; private aimAt = -99; private easeUntil = 0; private listenUntil = 0;
  /** For tests and the settings page: what plays now. */
  get playing() { return this.now ? `${this.now.cue}/${this.now.index}` : ''; }
  private readonly ac: BaseAudioContext;
  private readonly bank: Bank;
  private readonly scene: Scene;
  private readonly core: Core;
  private readonly first: number; private readonly inUse = new Float64Array(SCORE);
  private now: Section | null = null;
  private fading: Section[] = [];
  private next: Next | null = null;
  private want = '';
  private wanted = '';
  private since = 0;
  private lastIndex = new Map<string, number>(); private olderIndex = new Map<string, number>();
  private played = 0;
  private restUntil = 0;
  private tension = 0;
  private calmSince = 0;
  private fought = 0;
  private pressure: 'few' | 'many' | 'clearing' = 'few';
  private phraseBar = 0;
  private nextBar = 0;
  private wonUntil = 0;
  /** For a while after a victory the quiet moments belong to the four friends, not to the army. */
  private hopeUntil = 0;
  private alternate = false;
  private bossUntil = 0; private bossCue = '';
  private asked = false;
  private ended = false;
  private spot: Spot | null = null;

  /** A cut or a change of orchestration on a mission signal. A score
   * without the new banks continues to use the director throughout. */
  signal(phase: string) {
    if (this.ended) return;
    // Only the falling tower during the turn ends the response.
    if (phase === 'tower0/falls' && this.spot?.cue !== 'turns') return;
    const edit = spotFor(this.scene.mission, phase);
    if (edit === undefined || edit === this.spot) return;
    if (!scoreInstalled(this.scene.mission, this.bank.manifest.music)) return;
    if (!edit || this.spot?.cue !== edit.cue) {
      this.stopAll(edit?.cue ? 0.18 : 0.075);
      this.want = this.wanted = '';
      this.played = 0;
      this.turns = false;
      if (edit?.cue) this.heldUntil = 0;
    }
    this.spot = edit;
  }

  /** `first`: the first of its own voices in core.ts. */
  constructor(ac: BaseAudioContext, bank: Bank, scene: Scene, core: Core, first: number) { this.ac = ac; this.bank = bank; this.scene = scene; this.core = core; this.first = first; }

  /** Everything it said was lost. It begins again. */
  lost() { if (this.now?.cue === 'list') this.played = 0; for (let v = 0; v < SCORE; v++) this.core.say(OP.stop, this.first + v, 0.1); this.inUse.fill(0); this.now = this.next = null; this.fading.length = 0; }
  reset() { this.pressure = 'few'; this.phraseBar = this.nextBar = 0; this.asked = false; this.spot = null; this.tension = 0; this.fought = 0; this.wonUntil = 0; this.hopeUntil = 0; this.bossUntil = 0; this.act = this.aim = ''; this.heldUntil = this.liftUntil = this.easeUntil = this.listenUntil = 0; this.ended = false; this.calmSince = this.ac.currentTime; this.stopAll(1.2); this.restUntil = this.ac.currentTime + 1.5; }
  /** Nothing for so long, whatever happens. A big moment, a dead boss: what comes after it is heard because nothing plays. */
  hush(seconds: number, fade = 0.25, cause?: 'impact') {
    this.liftUntil = 0;
    this.heldUntil = Math.max(this.heldUntil, this.ac.currentTime + seconds);
    // The mast, bridge and sinking roof share one performance. Let the dome hit
    // punch a hole in it without replaying the first bar when the roof gives way.
    if (cause === 'impact' && this.spot?.cue === 'list' && this.now?.cue === 'list') {
      for (const p of this.now.parts) {
        p.level = 0;
        this.core.say(OP.aim, this.first + p.voice, 0, 20000, 0, fade / 3);
      }
      return;
    }
    this.stopAll(fade);
  }
  /** The fight is only half of it: something enormous is happening. The score plays everything for so long. */
  lift(seconds: number) { if (!this.lifted && this.now && !this.ordered(this.now.cue) && TURN[this.now.cue] && !TURN[this.now.cue].includes(this.now.index)) { this.turns = true; this.next = null; } this.heldUntil = 0; this.restUntil = 0; this.liftUntil = Math.max(this.liftUntil, this.ac.currentTime + seconds); }
  /** The director has sent somebody, and this is what they want. */
  goal(what: string) {
    const t = this.ac.currentTime; this.aim = what; this.aimAt = t;
    if (what !== 'leave' || this.lifted || this.act === 'peak') return;
    // Their horn goes away, and nobody is there any more. The friends have the road to themselves.
    if (this.now && !QUIET.has(this.now.cue)) this.leave(this.now.bar * 0.35, this.line(this.now, t));
    this.restUntil = Math.max(this.restUntil, t + 11); this.hopeUntil = Math.max(this.hopeUntil, t + 60); this.heldUntil = Math.max(this.heldUntil, t + 9); this.tension *= 0.3; this.calmSince = Math.min(this.calmSince, t - 8);
  }
  /** A band has lost its idea. The weight goes for a few bars, and the tune is left. */
  relief() { this.easeUntil = this.ac.currentTime + 7; }
  /** Something is being said with a sound. The drums step back for it. */
  listen(seconds: number) { this.listenUntil = Math.max(this.listenUntil, this.ac.currentTime + seconds); }
  /** The colour of the goal, whole for the first half and then less and less. */
  private get colour(): readonly number[] { return GOAL[this.aim] ?? NOTHING; }
  private get colourful() { return Math.max(0, Math.min(1, 2 - (2 * (this.ac.currentTime - this.aimAt)) / COLOUR)); }
  private get lifted() { return this.ac.currentTime < this.liftUntil; }
  /** They changed the act. */
  private turn(mood: string) {
    if (mood === this.act) return;
    const t = this.ac.currentTime, before = this.act, ways = FORMS[mood];
    this.act = mood; this.actAt = t;
    if (!ways) return;
    const free = ways.filter((w) => w !== this.form[mood]), form = (this.form[mood] = free[Math.floor(Math.random() * free.length)]);
    if (this.spot) return;
    if (mood === 'peak' && form === 'gap' && this.now && !QUIET.has(this.now.cue) && t >= this.heldUntil) {
      const { now } = this, at = this.line(now, t), bar = Math.min(2.6, now.bar);
      this.leave(0.03, at);
      this.heldUntil = at + bar;
      // What comes back is asked for now, so that it stands ready on its bar line.
      this.wanted = this.want = ''; this.since = t - 9;
    }
    if (mood === 'rest') {
      if (this.now && !QUIET.has(this.now.cue)) this.leave(this.now.bar * 0.3, this.line(this.now, t));
      this.restUntil = t + (form === 'nothing' ? 60 : form === 'late' ? 11 + Math.random() * 7 : 4 + Math.random() * 2);
      if (form === 'friends') this.hopeUntil = Math.max(this.hopeUntil, t + 45);
      this.heldUntil = Math.max(this.heldUntil, t + 5); this.played = 0;
    }
    if (mood === 'build' && before === 'rest') this.restUntil = Math.min(this.restUntil, t);
  }
  /** The next bar line that leaves time to say so. */
  private line(now: Section, t: number) { return Math.min(now.end, now.start + Math.ceil((t + 0.12 - now.start) / now.bar) * now.bar); }
  /** Ends what plays at a moment to come, and puts nothing in its place. */
  private leave(tau: number, at: number) { const { now } = this; if (!now) return; this.stopParts(now, tau, at); now.end = at; this.fading.push(now); this.now = null; this.next = null; }
  /** A goal reached after a real fight earns its music. */
  won(final: boolean) { if (final) { this.ended = true; this.spot = null; } else if (this.fought > 25) { this.wonUntil = this.ac.currentTime + 18; this.hopeUntil = this.ac.currentTime + 140; this.fought = 0; } }

  update(dt: number) {
    const t = this.ac.currentTime;
    // Scenes carry themselves, and the silence after one belongs to nobody. The score returns well after it.
    if (this.scene.film.clear) { if (this.now || this.next) this.stopAll(0.5); this.want = this.wanted = ''; this.restUntil = t + 3; this.tidy(t); return; }
    // The first build of a mission is not announced.
    if (!this.act && this.scene.ctx.level?.mission.acts?.length) this.turn('build');
    const cue = this.choose(t, dt);
    if (this.spot && cue !== 'defeat') {
      if (this.next && this.next.cue !== this.spot.cue) this.next = null;
      this.want = this.wanted = this.spot.cue;
      this.advance(t);
      this.layers();
      this.tidy(t);
      return;
    }
    if (cue === 'king' && this.now?.cue === 'question' && this.wanted !== cue) {
      this.want = this.wanted = cue;
      this.next = null;
    }
    if (cue !== this.want) { this.want = cue; this.since = t; }
    // Hold a new idea for a moment. Going up is quick, coming down takes patience.
    const up = !QUIET.has(this.want) && (QUIET.has(this.wanted) || this.wanted === '' || this.wanted === 'approach');
    const patience = up ? (this.want === 'approach' ? 1.2 : 0.35) : this.act === 'rest' ? 0.2 : QUIET.has(this.want) && this.wanted === 'approach' ? 14 : 3;
    if (this.want !== this.wanted && t - this.since > patience) { this.wanted = this.want; this.next = null; this.played = 0; if (up) this.restUntil = 0; }
    this.fade(t);
    this.advance(t);
    this.layers();
    this.tidy(t);
  }

  private choose(t: number, dt: number): string {
    const { host, fight, ctx, mission, me } = this.scene, own = ctx.snapshot?.players.find((p) => p.id === me);
    // The director knows a second or two before the ear does. It leans on the score, it does not play it.
    const lean = this.mood === 'peak' ? 0.22 : this.mood === 'build' ? 0.05 : this.mood === 'rest' ? -0.25 : 0, aim = this.colour[0] * this.colourful;
    const press = lean + aim + Math.min(1, host.threat / 3.2) * 0.6 + fight.heat * 0.65 + Math.min(0.25, host.strength / 90);
    this.tension += (Math.max(0, Math.min(1, press)) - this.tension) * Math.min(1, dt / (press > this.tension ? 0.9 : this.mood === 'rest' ? 3 : 6));
    if (this.tension > 0.42) { this.calmSince = t; this.fought += dt; }
    if (this.ended) return mission.startsWith('16') ? 'finale' : 'victory';
    if (this.spot?.cue === '') return '';
    if (own && (own.stance === 'downed' || own.stance === 'dead')) return 'defeat';
    if (this.spot) return this.spot.cue;
    if (host.boss && host.bossDistance < 60 && (this.tension > 0.2 || this.bossUntil > t)) { this.bossUntil = t + 12; this.bossCue = BOSS_CUE[host.boss] ?? 'captains'; }
    if (this.bossUntil > t) {
      // Let the king ask once, then pass the pursuit back to his combat cue.
      if (this.bossCue === 'king' && this.bank.manifest.music?.question?.length &&
          (!this.asked || (this.now?.cue === 'question' && this.now.end - t > .5))) return 'question';
      return this.bossCue;
    }
    // They have been beaten off. No memory of the fight keeps the score going.
    if (this.act === 'rest' && this.tension < 0.62) this.calmSince = Math.min(this.calmSince, t - 8);
    if (t < this.wonUntil && this.tension < 0.3) return 'victory';
    const busy = this.act === 'peak' || this.lifted || this.tension > (this.act === 'rest' ? 0.62 : 0.42) || (t - this.calmSince < 7 && this.fought > 6);
    if (busy) {
      if (mission.startsWith('11')) return 'chase';
      if (mission.startsWith('04')) return 'stadium';
      if (mission.startsWith('16')) return this.tension > 0.6 ? 'finale' : 'combat';
      if (this.wanted === 'combat' || this.wanted === 'seven') return this.played > 5 ? (this.alternate ? 'combat' : 'seven') : this.wanted;
      return this.alternate ? 'seven' : 'combat';
    }
    if (mission.startsWith('12')) return 'library';
    if (mission.startsWith('05')) return 'water';
    if (mission.startsWith('11') && own && own.vehicle !== null) return 'chase';
    if (this.act === 'rest') return t < this.hopeUntil ? 'theme' : 'dread';
    // They come, and nothing tells you.
    if (this.act === 'build' && this.form.build === 'late' && this.tension < 0.34 && t - this.actAt < 40) return '';
    if (host.strength > 2 || this.tension > 0.16) return 'approach';
    return t < this.hopeUntil ? 'theme' : 'dread';
  }

  /** After the peak it leaves, each time in another way. */
  private fade(t: number) {
    const { now } = this, since = t - this.actAt;
    if (this.act !== 'fade' || this.lifted || !now || QUIET.has(now.cue) || now.cue === 'defeat' || this.bossUntil > t) return;
    const after = this.form.fade === 'cut' ? 2.5 : 14;
    // While they still press, nobody is let off.
    if (since < after || this.tension > (since < 20 ? 0.62 : 0.8)) return;
    this.leave(this.form.fade === 'cut' ? 0.04 : now.bar * 0.3, this.line(now, t));
    this.heldUntil = t + 9 + Math.random() * 5;
  }

  private advance(t: number) {
    const now = this.now;
    if (!this.wanted) { if (now && !this.want && t - this.since > 1) this.leave(now.bar * 0.35, this.line(now, t)); return; }
    // The list cue is a single descent. Its last chord dies under the planks.
    // A slow crossing should not bring the first blow of the mast back.
    if (this.spot?.cue === 'list' && this.played > 0) {
      if (now && now.end <= t) { this.fading.push(now); this.now = null; }
      return;
    }
    if (t < this.heldUntil - 6) return;
    if (t < this.restUntil && QUIET.has(this.wanted)) return;
    const changing = !now || now.cue !== this.wanted || this.turns;
    if (!this.next && (changing || now!.end - t < 5)) {
      // Silence is part of the score. After a while the quiet cues leave the stage for the place itself.
      if (!changing && QUIET.has(this.wanted) && this.played >= 2) { this.played = 0; this.restUntil = now!.end + 25 + Math.random() * 35; this.fading.push(now!); this.now = null; return; }
      this.prepare(this.wanted);
    }
    const n = this.next;
    if (!n?.buffers) { if (now && now.end < t) { this.fading.push(now); this.now = null; } return; }
    if (!now) { if (this.heldUntil - t < 0.25) this.begin(n, Math.max(t + 0.06, this.heldUntil)); return; }
    if (!changing) { if (now.end - t < 0.35) { this.fading.push(now); this.begin(n, now.end); } return; }
    // Change on the next bar line that leaves time to schedule.
    const bars = Math.ceil((t + 0.12 - now.start) / now.bar), at = Math.min(now.end, now.start + bars * now.bar);
    if (at - t > 0.4) return;
    const loud = !QUIET.has(n.cue) && n.cue !== 'defeat';
    this.stopParts(now, loud ? 0.06 : now.bar * 0.35, at);
    now.end = at;
    this.fading.push(now);
    this.begin(n, at);
  }

  // A long performance can be delivered in short pieces to limit decoded memory.
  // The turn is in its power layer. Jumping to a legacy brass index would skip bars.
  private ordered(cue: string) { return cue === 'finale' || !!this.bank.manifest.music?.[cue]?.[0]?.ordered; }

  private prepare(cue: string) {
    const sections = this.bank.manifest.music?.[cue];
    if (!sections?.length) { this.wanted = ''; return; }
    const last = this.lastIndex.get(cue) ?? -1, ordered = this.ordered(cue);
    // The first section opens a cue. After that any but the last one heard, or the next piece in a continuous performance.
    let index = ordered ? (last + 1) % sections.length : last < 0 ? 0 : Math.floor(Math.random() * sections.length);
    const older = this.olderIndex.get(cue) ?? -1;
    const turn = TURN[cue], wrong = (n: number) => !!turn && turn.some((t) => t < sections.length) && turn.includes(n) !== this.lifted;
    for (let k = 0; k < sections.length && !ordered && (index === last || wrong(index) || (index === older && sections.length > 2 && !this.lifted)); k++) index = (index + 1) % sections.length;
    const next: Next = { cue, index, buffers: null, bar: sections[index].bar, length: sections[index].len };
    this.next = next;
    this.bank.section(cue, index).then((buffers) => { next.buffers = buffers; }, (error) => {
      if (this.next !== next) return;
      console.warn(`Music ${cue} could not be loaded`, error);
      this.next = null;
      // A lost scene bank must not issue a fresh request on every frame.
      if (this.spot?.cue === cue) { this.spot = null; this.want = this.wanted = ''; }
      this.restUntil = this.ac.currentTime + 20;
    });
  }

  private begin(n: Next, at: number) {
    const parts: Part[] = [];
    // A note can cross the splice in a continuous performance. Only fade it in once.
    const continuing = this.now?.cue === n.cue && this.bank.manifest.music?.[n.cue]?.[0]?.ordered;
    if (this.now?.cue !== n.cue) this.phraseBar = 0;
    this.now = { cue: n.cue, index: n.index, start: at, end: at + n.length, bar: n.bar, parts };
    this.played++;
    this.shape(n.cue, at);
    const mix = this.orchestration(n.cue);
    if (this.merged) mix.power = Math.max(mix.power, mix.pulse - 2);
    for (const { stem, slot, seconds } of n.buffers!) {
      const v = this.inUse.findIndex((until) => until <= at);
      if (v < 0) continue;
      const level = this.level(mix[stem as keyof Mix]);
      this.inUse[v] = at + seconds + 0.1;
      this.core.say(OP.start, this.first + v, slot, Math.round(at * this.core.rate), 1, 0, 0, 0, BUS.music, FLAT_MODE, level, 20000, 0, stem === 'lead' && !continuing && !this.lifted && !QUIET.has(n.cue) ? STRINGS : 0);
      parts.push({ stem, voice: v, level });
    }
    this.olderIndex.set(n.cue, this.lastIndex.get(n.cue) ?? -1); this.lastIndex.set(n.cue, n.index);
    if (n.cue === 'question') this.asked = true;
    this.turns = false;
    if (n.cue === 'combat' || n.cue === 'seven') this.alternate = n.cue === 'combat';
    this.next = null;
  }

  /** What the act allows, on top of what the fight asks for, in the colour of what they want. */
  private mix(cue: string): Mix {
    if (this.spot?.cue === cue) {
      const { bed, lead, pulse, power } = this.spot;
      const listening = this.ac.currentTime < this.listenUntil;
      // Low banks contain both pitched parts on bed. A solo lead must
      // survive there even when its accompaniment is closed.
      return { bed: this.merged ? Math.max(bed, lead) : bed, lead: lead - (listening ? 3 : 0),
        pulse: pulse - (listening ? 7 : 0), power: power - (listening ? 9 : 0) };
    }
    const m = this.play(cue), t = this.ac.currentTime;
    if (QUIET.has(cue) || cue === 'victory' || cue === 'defeat' || this.lifted) return m;
    const c = this.colour, k = this.colourful, ease = t < this.easeUntil, listen = t < this.listenUntil;
    m.bed += c[1] * k; m.pulse += c[2] * k - (listen ? 7 : 0); m.lead += c[3] * k + (ease ? 2 : 0) - (listen ? 3 : 0); m.power += c[4] * k - (ease ? 14 : 0) - (listen ? 9 : 0);
    return m;
  }
  private play(cue: string): Mix {
    const m = this.ask(cue), since = this.ac.currentTime - this.actAt, slow = (after: number, rate: number) => -Math.max(0, since - after) * rate;
    if ((!this.act && !this.lifted) || QUIET.has(cue) || cue === 'victory' || cue === 'defeat' || cue === 'finale') return m;
    if (this.act === 'peak' || this.lifted) {
      if (!this.lifted && this.form.peak === 'drop' && since < 2.6) return { bed: -60, pulse: 0, lead: -60, power: -60 };
      return { bed: 0, pulse: 0, lead: Math.max(m.lead, -2), power: Math.max(m.power, -4) };
    }
    if (this.act === 'build') {
      // Something is held back, always. That is what a build is. Only a long and hard one gets a hint of it.
      m.power = Math.min(m.power, this.tension > 0.7 && since > 25 ? -11 : -60);
      if (this.form.build === 'drum' && since < 12) { m.pulse = Math.max(m.pulse, -5); m.lead = -60; m.bed = since < 7 ? -60 : -9; }
      else m.lead = Math.min(m.lead, -14 + Math.min(12, since * 0.4) + 10 * Math.max(0, this.tension - 0.5));
      return m;
    }
    if (this.act === 'fade') {
      m.power = Math.min(m.power, slow(0, 9)); m.lead = Math.min(m.lead, this.form.fade === 'drum' ? slow(0.5, 8) : slow(3, 4));
      if (this.form.fade === 'drum') { m.bed = Math.min(m.bed, slow(1.5, 6)); m.pulse = -2 + slow(6, 1); } else m.pulse = Math.min(m.pulse, slow(7, 3));
      return m;
    }
    return { bed: -3, pulse: Math.min(m.pulse, -10), lead: Math.min(m.lead, -8), power: -60 };
  }
  private ask(cue: string): Mix {
    const x = this.tension, open = (from: number, to: number) => { const k = Math.max(0, Math.min(1, (x - from) / (to - from))); return k <= 0 ? -60 : 20 * Math.log10(k); };
    if (cue === 'approach') return { bed: 0, pulse: open(0.05, 0.3), lead: -3, power: open(0.24, 0.5) };
    if (QUIET.has(cue) || cue === 'victory' || cue === 'defeat' || cue === 'finale') return { bed: 0, pulse: 0, lead: 0, power: 0 };
    return { bed: 0, pulse: Math.max(-7, open(0.1, 0.5)), lead: Math.max(-10, open(0.3, 0.7)), power: Math.max(-26, open(0.42, 0.85)) };
  }

  /** Sample the fight once per bar. A lone pursuer has a rhythm, an
   * advancing column has a tune, a retreat leaves the low strings.
   * Keep the original first pass of a scripted moment intact. */
  private shape(cue: string, at: number) {
    if (this.ended || !cue || QUIET.has(cue) || cue === 'victory' || cue === 'defeat' || cue === 'question') {
      this.pressure = 'few';
      this.phraseBar = 0;
      return;
    }
    const { host, fight } = this.scene;
    const force = host.threat + Math.min(1.5, host.strength / 10) + 1.6 * fight.heat;
    // Hysteresis keeps a single incoming arrow from calling the brass back.
    if (force >= 3.1 || (this.pressure === 'many' && force >= 2.3)) this.pressure = 'many';
    else if (force < .85 || (this.pressure === 'clearing' && force < 1.3)) this.pressure = 'clearing';
    else this.pressure = 'few';
    this.phraseBar++;
    this.nextBar = at + this.now!.bar;
  }

  private orchestration(cue: string): Mix {
    const m = this.mix(cue);
    if (!this.phraseBar || this.lifted || (this.spot && this.played === 1)) return m;
    // Only subtract from the director's mix. In particular a cut stays
    // closed, and a call or warning still clears its own space.
    if (this.pressure === 'few') {
      m.power -= 14;
      m.pulse -= 4;
      m.lead -= (this.phraseBar % 8 < 4 ? 12 : 5);
      if (this.merged) m.bed -= 3;
    } else if (this.pressure === 'clearing') {
      m.power = -60;
      m.pulse -= 22;
      m.lead -= 8;
      m.bed -= 1;
    } else if (this.phraseBar % 8 === 0) {
      // A breath even if the pressure never lets up.
      m.pulse -= 6;
      m.power -= 5;
    }
    return m;
  }

  private layers() {
    if (!this.now) return;
    if (this.now.cue === 'list' && this.ac.currentTime < this.heldUntil) return;
    if (this.phraseBar && this.ac.currentTime >= this.nextBar) this.shape(this.now.cue, this.nextBar);
    const mix = this.orchestration(this.now.cue);
    if (this.merged) mix.power = Math.max(mix.power, mix.pulse - 2);
    // Told only when it makes a difference one could hear.
    for (const p of this.now.parts) { const to = this.level(mix[p.stem as keyof Mix]); if (Math.abs(to - p.level) > 0.02 * Math.max(to, p.level) + 1e-4) { p.level = to; this.core.say(OP.aim, this.first + p.voice, to, 20000, 0, 0.9); } }
  }
  private level(db: number) { return db < -50 ? 0 : toGain(db) * this.volume * TRIM; }
  /** `at`: the moment the fade begins, in seconds. Left out: now. */
  private stopParts(s: Section, tau: number, at = 0) { for (const p of s.parts) { this.core.say(OP.stop, this.first + p.voice, tau, Math.round(at * this.core.rate)); this.inUse[p.voice] = Math.min(this.inUse[p.voice], (at || this.ac.currentTime) + tau * 11); } }
  /** Lets go of what has sounded. */
  private tidy(t: number) {
    for (let i = this.fading.length - 1; i >= 0; i--) if (this.fading[i].end + 4 < t) this.fading.splice(i, 1);
  }

  /** Low downloads two layers instead of four: pulse and power share one. */
  private get merged() { return this.scene.ctx.tier === 'low'; }

  private stopAll(fade: number) {
    const t = this.ac.currentTime;
    if (this.now) { this.stopParts(this.now, fade / 3); this.now.end = t; this.fading.push(this.now); }
    this.now = null; this.next = null;
  }
}
