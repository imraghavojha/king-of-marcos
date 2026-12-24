import type { Vec3 } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { CONTINGENT, HORN, NAMES } from './host.ts';
import { CALL, FLAT, NOW, OPEN, URGENT } from './mixer.ts';
import { falloff, specOf } from './sounds.ts';

/**
 * What the army is up to, told by ear: `encounter/<band>/<goal>`, `band/<plan>/<phase>`, `band/<plan>/broken`, `answer/<habit>/seen` and `/over` (docs/DIRECTOR.md).
 * Every goal and every answer has a rhythm of its own, so that after two evenings you know what comes before you see it.
 */
/** Sound, decibels, seconds later, pitch. `a|b`: b as long as a is not in the pack. `@horn`: the horn of whoever stands there. */
type Beat = readonly [id: string, db?: number, wait?: number, rate?: number];
/** What a house shouts at such a moment, if it has the words. */
type Words = Partial<Record<(typeof NAMES)[number], string>>;
interface Call { beats: readonly Beat[]; words?: Words }

export const GOALS: Record<string, Call> = {
  // They come for you: a horn, and voices.
  kill: { beats: [['@horn', 0], ['crowd.roar', -9, 0.7]] },
  // Three blows on wood that are not at your door yet.
  door: { beats: [['ram.hit', -3], ['ram.hit', -3, 0.62], ['ram.hit', -1, 1.24]], words: { guild: 'guild.work' } },
  // Two sparks, and it catches.
  burn: { beats: [['spark', 4], ['spark', 5, 0.34], ['fire.catch', 5, 0.6]] },
  // A hand bell and a chain: they want somebody back.
  free: { beats: [['call.bell|special.bell', 0], ['chain', 3, 0.5], ['chain', 4, 0.95, 1.12]] },
  // One whistles, another answers.
  cut: { beats: [['call.two|warn.looter', 0]] },
  // Low, quick, and gone with something heavy.
  steal: { beats: [['call.low|warn.porter', 3], ['coins', 7, 0.5], ['porter.throw', 0, 0.75]] },
  // Stakes: evenly, by people who mean to stay.
  hold: { beats: [['pick', 6, 0, 0.8], ['pick', 6, 0.7, 0.8], ['pick', 6, 1.4, 0.8], ['shield.clack', 7, 1.95]], words: { boar: 'boar.order' } },
  // A horn that goes away. This is your rest.
  leave: { beats: [['call.leave|horn.pilgrims', -3]] },
};
export const ANSWERS: Record<string, Call> = {
  roof: { beats: [['call.up|warn.climber', 0], ['rope.strain', 2, 0.55]], words: { guild: 'guild.spot' } },
  blast: { beats: [['shield.clack', 9], ['shield.clack', 8, 0.24], ['shield.clack', 6, 0.62], ['shield.clack', 3, 1.2]] },
  far: { beats: [['cart.roll', 2], ['warn.pavise', 0, 0.5]] },
  still: { beats: [['warn.firePot', 0], ['steam', -4, 0.4]] },
  run: { beats: [['dog.bark', 3], ['rope.tug', 4, 0.5], ['dog.bark', 1, 0.8, 0.94]], words: { orsola: 'orsola.order' } },
  // The wrong man gives the signal: too high, and cut off.
  officer: { beats: [['horn.pilgrims', -2, 0, 1.19], ['horn.household', -6, 0.9, 0.84]] },
  wheels: { beats: [['pick', 2, 0, 1.25], ['pick', 2, 0.26, 1.25], ['pick', 2, 0.52, 1.25], ['hook.bite', 1, 0.9]] },
  indoors: { beats: [['shutter', 6], ['brace.wall', 7, 0.7], ['steam', -3, 1.1]] },
};
/** The phases of a band, by what their names begin with. A plan may invent new ones: then it is the drum that says that something changed. */
export const PHASES: readonly [name: RegExp, call: Call][] = [
  // Three hammers on a wedge, nine seconds, and the note climbs: that is how long you have.
  [/^drive/, { beats: [['sig.wedge.drive|pick', 6]] }],
  // Two crossbows out of cover. They shoot 1.2 s later.
  [/^step-out/, { beats: [['sig.step.out|foot.wood', 8], ['crossbow.wind', -4, 0.1, 1.5]] }],
  // A few of them go in, the others stay where they are.
  [/^go$/, { beats: [['strike.shout', 5], ['mail.move', 10, 0.1], ['mail.move', 9, 0.3]] }],
  [/^(form|gather)/, { beats: [['shield.clack', 8], ['shield.clack', 6, 0.21], ['warn.pavise', 0, 0.3]], words: { boar: 'boar.order' } }],
  [/^(volley|loose|shoot|aim|draw)/, { beats: [['crossbow.wind|bow.draw', 4], ['drum.stroke.weak|shield.clack', 0, 0.05]], words: { household: 'household.order' } }],
  [/^(charge|rush|storm|run|ride)/, { beats: [['@horn', 0], ['mass.surge|crowd.roar', -4, 0.25]] }],
  [/^(dogs|release|hunt)/, { beats: [['dog.bark', 4], ['dog.bark', 3, 0.3, 0.93]], words: { orsola: 'orsola.order' } }],
  [/^(smoke|throw|pot|burn|light|fire)/, { beats: [['warn.firePot', 1]] }],
  [/^(net|hook|grab|pull|rope)/, { beats: [['rope.strain', 3], ['warn.hookman', 0, 0.1]] }],
  [/^(lift|carry|steal|take|heave|dig|build)/, { beats: [['warn.porter', 1]], words: { guild: 'guild.work' } }],
  [/^(wind|reload|rest|wait)/, { beats: [['crossbow.wind', 0]] }],
  [/^(open|part|gap)/, { beats: [['shield.clack', 0, 0, 1.08], ['mail.move', 2, 0.1]] }],
  [/^(close|wall|lock|hold|brace|shut|stand)/, { beats: [['wall.step|body.slam', 4], ['shield.clack', 8, 0.02], ['shield.clack', 6, 0.09]] }],
  [/^(walk|advance|push|step|march|roll|move)/, { beats: [['drum.stroke.strong|shield.clack', 0], ['wall.step|plate.move', 1, 0.02]] }],
];
const OTHER: Call = { beats: [['drum.stroke.weak|shield.clack', 0], ['shield.clack', -3, 0.12]] };
/** The idea is lost: shields go down out of step, and somebody says so. */
export const BROKEN: Call = { beats: [['drop.shield', 16], ['shield.clack', 9, 0.12, 0.9], ['drop.shield', 14, 0.33], ['crowd.gasp', 6, 0.15], ['drop.weapon', 12, 0.6]] };
const HORNS = specOf('horn.');
const OVER: Beat = ['call.down|cloth.snap', 0];

interface Waiting { call: Call; place: Vec3 | undefined; since: number; quiet: number; listen: number; talk?: boolean }

export class Calls {
  private readonly scene: Scene;
  private readonly waiting: Waiting[] = [];
  private free = 0;
  /** While a call sounds everything else steps back a little. */
  until = 0;
  private readonly said = new Map<string, number>();
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.waiting.length = 0; this.said.clear(); this.free = this.until = 0; }

  /** True if this signal was one of these, and nobody else needs to look for a sound for it. */
  signal(name: string, place?: Vec3): boolean {
    const [kind, who, what] = name.split('/'), { music, mass, mixer } = this.scene;
    if (what === undefined) return false;
    if (kind === 'encounter') {
      const call = GOALS[what];
      if (!call) return true;
      music.goal(what);
      // The special ones of the director have been announced by name already, three seconds ago. The goal comes after that, never over it.
      this.ask({ call, place, since: mixer.now, quiet: 0, listen: 1.6 });
      return true;
    }
    if (kind === 'answer') {
      const call = ANSWERS[who];
      if (!call) return true;
      // Somebody says it the first time. After that you know the sound.
      if (what === 'seen') { this.ask({ call, place, since: mixer.now, quiet: 1, listen: 2.2, talk: !this.said.has(who) }); this.said.set(who, mixer.now); }
      // They give it up: a whistle that falls, and the same thing once more, slack.
      else if (what === 'over') this.ask({ call: { beats: [OVER, [call.beats[0][0], (call.beats[0][1] ?? 0) - 7, 0.55, 0.84 * (call.beats[0][3] ?? 1)]] }, place, since: mixer.now, quiet: -3, listen: 0 });
      return true;
    }
    if (kind === 'band') {
      // A phase can be dangerous 0.4 s from now. It does not wait for its turn.
      const last = this.said.get(name) ?? -9;
      if (mixer.now - last < 0.4) return true;
      this.said.set(name, mixer.now);
      // Whatever they were at, they are at something else now. Hammers do not go on by themselves.
      if (who === 'wedge') mixer.cut('sig.wedge.drive', 0.1);
      if (what === 'broken') { this.play(BROKEN, place, 0); music.relief(); mass.still(1.1, 0.25, 0.5); return true; }
      const call = PHASES.find(([test]) => test.test(what))?.[1] ?? OTHER;
      // The same order for the third time in a row needs no shouting.
      this.play(call, place, mixer.now - last < 6 ? -4 : 0, mixer.now - last > 12);
      return true;
    }
    return false;
  }

  private ask(w: Waiting) { if (this.waiting.length > 2) this.waiting.shift(); this.waiting.push(w); }

  update() {
    const { waiting, scene } = this, now = scene.mixer.now;
    if (!waiting.length) return;
    // A film or a big moment has the stage. What was to be said by then is no longer true.
    if (scene.film.clear) { waiting.length = 0; return; }
    if (now < this.free || scene.cues.calls) return;
    const w = waiting.shift()!;
    if (now - w.since > 5) return;
    if (w.listen) scene.music.listen(w.listen);
    this.play(w.call, w.place, w.quiet, w.talk);
    this.free = now + 1.9;
  }

  private play(call: Call, place: Vec3 | undefined, db: number, talk = true) {
    const { scene } = this, { mixer, bank, voices } = scene, house = place ? this.house(place) : -1;
    // In a fight they do it louder, or it would be for nobody.
    const over = 6 * Math.min(1, scene.fight.heat);
    // An order given again and again does not hold the world's breath each time.
    if (db > -4) this.until = Math.max(this.until, mixer.now + Math.min(2, (call.beats.at(-1)![2] ?? 0) + 0.55));
    for (const [id, more = 0, wait = 0, rate = 1] of call.beats) {
      const clip = id === '@horn' ? HORN[Math.max(0, house)] : id.includes('|') ? id.split('|').find((c) => bank.has(c)) : id;
      if (!clip) continue;
      // Without a place it comes from nowhere in particular, never from a wrong side.
      if (place) mixer.play(clip, place[0], place[1] + 1.4, place[2], db + more + over + this.carry(clip, place), URGENT | NOW | OPEN | CALL, rate, wait); else mixer.play(clip, 0, 0, 0, db + more - 10, FLAT | CALL, rate, wait);
    }
    const words = talk && house >= 0 ? call.words?.[NAMES[house]] : undefined, line = words && voices.pick(words);
    if (line && place) mixer.play(line, place[0], place[1] + 1.6, place[2], 2 + over, URGENT | NOW | OPEN | CALL, 1, 0.35);
  }

  /** A stake or a chain is made to be heard across a room. As a call it reaches as far as a horn, in decibels more. Never more than 24. */
  private carry(clip: string, [x, y, z]: Vec3) {
    const spec = specOf(clip), d = this.scene.mixer.distance(x, y, z);
    return spec.bus === 'call' ? 0 : Math.max(0, Math.min(24, 20 * Math.log10(falloff(HORNS, d) / falloff(spec, d))));
  }

  /** Whose men stand there. -1: nobody near enough to tell. */
  private house([x, , z]: Vec3) {
    const s = this.scene.ctx.snapshot?.soldiers; let best = 625, who = -1;
    if (s) for (let i = 0; i < s.count; i++) { const d = (s.x[i] - x) ** 2 + (s.z[i] - z) ** 2; if (d < best) { best = d; who = CONTINGENT[(s.look[i] >> 10) & 15]; } }
    return who;
  }
}
