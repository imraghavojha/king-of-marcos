import type { Bank } from './bank.ts';
import type { Scene } from './engine.ts';
import { toGain } from './sounds.ts';

/** How open each layer is, in decibels. -60 is closed. */
type Mix = Record<'bed' | 'pulse' | 'lead' | 'power', number>;
interface Section { cue: string; index: number; start: number; end: number; bar: number; out: GainNode; stems: Map<string, GainNode>; sources: AudioBufferSourceNode[] }
interface Next { cue: string; index: number; buffers: Record<string, AudioBuffer> | null; bar: number; length: number }

/** Keeps the score under the shooting. */
const TRIM = 0.75;
const QUIET = new Set(['dread', 'library', 'water', 'theme']);
const BOSS_CUE: Record<string, string> = { quartermaster: 'quarter', champion: 'champion', herald: 'herald', archivist: 'archivist', king: 'king' };

/**
 * The score. Every cue is a set of sections that follow one another in any order, each with four layers.
 * What happens on screen opens and closes layers at once, and changes cue on a bar line.
 */
export class Music {
  volume = 1;
  /** What the director is doing in missions made of acts: build, peak, fade, rest. Empty elsewhere. */
  mood = '';
  /** For tests and the settings page: what plays now. */
  get playing() { return this.now ? `${this.now.cue}/${this.now.index}` : ''; }
  private readonly ac: BaseAudioContext;
  private readonly bank: Bank;
  private readonly scene: Scene;
  private readonly out: GainNode;
  private now: Section | null = null;
  private fading: Section[] = [];
  private next: Next | null = null;
  private want = '';
  private wanted = '';
  private since = 0;
  private lastIndex = new Map<string, number>();
  private played = 0;
  private restUntil = 0;
  private tension = 0;
  private calmSince = 0;
  private fought = 0;
  private wonUntil = 0;
  /** For a while after a victory the quiet moments belong to the four friends, not to the army. */
  private hopeUntil = 0;
  private alternate = false;
  private bossUntil = 0; private bossCue = '';
  private ended = false;

  constructor(ac: BaseAudioContext, bank: Bank, scene: Scene, out: AudioNode) {
    this.ac = ac; this.bank = bank; this.scene = scene;
    this.out = new GainNode(ac);
    this.out.connect(out);
  }

  reset() { this.tension = 0; this.fought = 0; this.wonUntil = 0; this.hopeUntil = 0; this.bossUntil = 0; this.mood = ''; this.ended = false; this.calmSince = this.ac.currentTime; this.stopAll(1.2); this.restUntil = this.ac.currentTime + 1.5; }
  /** A goal reached after a real fight earns its music. */
  won(final: boolean) { if (final) this.ended = true; else if (this.fought > 25) { this.wonUntil = this.ac.currentTime + 18; this.hopeUntil = this.ac.currentTime + 140; this.fought = 0; } }

  update(dt: number) {
    const t = this.ac.currentTime;
    this.out.gain.setTargetAtTime(this.volume * TRIM, t, 0.08);
    // Scenes carry themselves, and the silence after one belongs to nobody. The score returns well after it.
    if (this.scene.film.clear) { if (this.now || this.next) this.stopAll(0.5); this.want = this.wanted = ''; this.restUntil = t + 3; this.fading = this.fading.filter((s) => { if (s.end + 4 > t) return true; s.out.disconnect(); return false; }); return; }
    const cue = this.choose(t, dt);
    if (cue !== this.want) { this.want = cue; this.since = t; }
    // Hold a new idea for a moment. Going up is quick, coming down takes patience.
    const up = !QUIET.has(this.want) && (QUIET.has(this.wanted) || this.wanted === '' || this.wanted === 'approach');
    const patience = up ? (this.want === 'approach' ? 1.2 : 0.35) : QUIET.has(this.want) && this.wanted === 'approach' ? 14 : 3;
    if (this.want !== this.wanted && t - this.since > patience) { this.wanted = this.want; this.next = null; this.played = 0; if (up) this.restUntil = 0; }
    this.advance(t);
    this.layers(t);
    this.fading = this.fading.filter((s) => { if (s.end + 4 > t) return true; s.out.disconnect(); return false; });
  }

  private choose(t: number, dt: number): string {
    const { host, fight, ctx, mission, me } = this.scene, own = ctx.snapshot?.players.find((p) => p.id === me);
    // The director knows a second or two before the ear does. It leans on the score, it does not play it.
    const lean = this.mood === 'peak' ? 0.22 : this.mood === 'build' ? 0.05 : this.mood === 'rest' ? -0.25 : 0;
    const press = lean + Math.min(1, host.threat / 3.2) * 0.6 + fight.heat * 0.65 + Math.min(0.25, host.strength / 90);
    this.tension += (Math.max(0, Math.min(1, press)) - this.tension) * Math.min(1, dt / (press > this.tension ? 0.9 : this.mood === 'rest' ? 3 : 6));
    if (this.tension > 0.42) { this.calmSince = t; this.fought += dt; }
    if (this.ended) return mission.startsWith('16') ? 'finale' : 'victory';
    if (own && (own.stance === 'downed' || own.stance === 'dead')) return 'defeat';
    if (host.boss && host.bossDistance < 60 && (this.tension > 0.2 || this.bossUntil > t)) { this.bossUntil = t + 12; this.bossCue = BOSS_CUE[host.boss] ?? 'captains'; }
    if (this.bossUntil > t) return this.bossCue;
    if (t < this.wonUntil && this.tension < 0.3) return 'victory';
    const busy = this.tension > 0.42 || (t - this.calmSince < 7 && this.fought > 6);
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
    if (host.strength > 2 || this.tension > 0.16) return 'approach';
    return t < this.hopeUntil ? 'theme' : 'dread';
  }

  private advance(t: number) {
    const now = this.now;
    if (!this.wanted) return;
    if (t < this.restUntil && QUIET.has(this.wanted)) return;
    const changing = !now || now.cue !== this.wanted;
    if (!this.next && (changing || now!.end - t < 5)) {
      // Silence is part of the score. After a while the quiet cues leave the stage for the place itself.
      if (!changing && QUIET.has(this.wanted) && this.played >= 2) { this.played = 0; this.restUntil = now!.end + 25 + Math.random() * 35; this.fading.push(now!); this.now = null; return; }
      this.prepare(this.wanted);
    }
    const n = this.next;
    if (!n?.buffers) { if (now && now.end < t) { this.fading.push(now); this.now = null; } return; }
    if (!now) { this.begin(n, t + 0.06); return; }
    if (!changing) { if (now.end - t < 0.35) { this.fading.push(now); this.begin(n, now.end); } return; }
    // Change on the next bar line that leaves time to schedule.
    const bars = Math.ceil((t + 0.12 - now.start) / now.bar), at = Math.min(now.end, now.start + bars * now.bar);
    if (at - t > 0.4) return;
    const loud = !QUIET.has(n.cue) && n.cue !== 'defeat';
    now.out.gain.setTargetAtTime(0, at, loud ? 0.06 : now.bar * 0.35);
    for (const s of now.sources) s.stop(at + (loud ? 0.5 : now.bar * 2.2));
    now.end = at;
    this.fading.push(now);
    this.begin(n, at);
  }

  private prepare(cue: string) {
    const sections = this.bank.manifest.music?.[cue];
    if (!sections?.length) { this.wanted = ''; return; }
    const last = this.lastIndex.get(cue) ?? -1;
    // The first section opens a cue. After that any but the last one heard, or the finale in order.
    let index = cue === 'finale' ? (last + 1) % sections.length : last < 0 ? 0 : Math.floor(Math.random() * sections.length);
    if (index === last && sections.length > 1) index = (index + 1) % sections.length;
    const next: Next = { cue, index, buffers: null, bar: sections[index].bar, length: sections[index].len };
    this.next = next;
    this.bank.stems(cue, index).then((buffers) => { next.buffers = buffers; }, (error) => { console.warn(`Music ${cue} could not be loaded`, error); if (this.next === next) this.next = null; this.restUntil = this.ac.currentTime + 20; });
  }

  private begin(n: Next, at: number) {
    const out = new GainNode(this.ac), stems = new Map<string, GainNode>(), sources: AudioBufferSourceNode[] = [], mix = this.mix(n.cue);
    if (this.merged) mix.power = Math.max(mix.power, mix.pulse - 2);
    for (const [stem, buffer] of Object.entries(n.buffers!)) {
      const gain = new GainNode(this.ac, { gain: toGain(mix[stem as keyof Mix]) }), source = new AudioBufferSourceNode(this.ac, { buffer });
      source.connect(gain).connect(out);
      source.start(at);
      stems.set(stem, gain); sources.push(source);
    }
    out.connect(this.out);
    this.now = { cue: n.cue, index: n.index, start: at, end: at + n.length, bar: n.bar, out, stems, sources };
    this.lastIndex.set(n.cue, n.index);
    this.played++;
    if (n.cue === 'combat' || n.cue === 'seven') this.alternate = n.cue === 'combat';
    this.next = null;
  }

  private mix(cue: string): Mix {
    const x = this.tension, open = (from: number, to: number) => { const k = Math.max(0, Math.min(1, (x - from) / (to - from))); return k <= 0 ? -60 : 20 * Math.log10(k); };
    if (cue === 'approach') return { bed: 0, pulse: open(0.05, 0.3), lead: -3, power: open(0.24, 0.5) };
    if (QUIET.has(cue) || cue === 'victory' || cue === 'defeat' || cue === 'finale') return { bed: 0, pulse: 0, lead: 0, power: 0 };
    return { bed: 0, pulse: Math.max(-7, open(0.1, 0.5)), lead: Math.max(-10, open(0.3, 0.7)), power: Math.max(-26, open(0.42, 0.85)) };
  }

  private layers(t: number) {
    if (!this.now) return;
    const mix = this.mix(this.now.cue);
    if (this.merged) mix.power = Math.max(mix.power, mix.pulse - 2);
    for (const [stem, gain] of this.now.stems) { const db = mix[stem as keyof Mix]; gain.gain.setTargetAtTime(db < -50 ? 0 : toGain(db), t, 0.9); }
  }

  /** Low downloads two layers instead of four: pulse and power share one. */
  private get merged() { return this.scene.ctx.tier === 'low'; }

  private stopAll(fade: number) {
    const t = this.ac.currentTime;
    if (this.now) { this.now.out.gain.setTargetAtTime(0, t, fade / 3); for (const s of this.now.sources) s.stop(t + fade * 2); this.now.end = t; this.fading.push(this.now); }
    this.now = null; this.next = null;
  }
}
