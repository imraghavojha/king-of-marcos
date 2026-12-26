import type { Vec3 } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { FLAT, OPEN } from './mixer.ts';

/** What the place itself would do if nobody chose: each can be silenced, or made this many decibels quieter. */
export type Nature = 'birds' | 'crickets' | 'caller' | 'train' | 'wind' | 'gust' | 'air';
interface Lead {
  id: string; db?: number;
  /** Seconds between two of them. Left out: it goes on without end. */
  every?: readonly [number, number];
  /** Metres away, somewhere new each time. Left out: it is simply there. */
  round?: number;
  /** Metres above. */
  up?: number;
  /** Heard only in there, or only out here. */
  only?: 'in' | 'out';
  /** The acts it belongs to. Left out: all of them. */
  acts?: RegExp;
  /** A signal that ends it, and one that brings it back. */
  off?: RegExp; on?: RegExp;
  /** So many blows, at least and at most, and then so many seconds without. Always from the same two places. */
  bouts?: readonly [number, number, number, number];
  /** Goes on in a fight. The others leave the stage. */
  brave?: boolean;
}
interface Picture {
  /** Two or three sounds this mission is remembered by. The first one is alone at the beginning. */
  leads: readonly Lead[];
  /** What is missing here, and is missed. True: not a sound of it. */
  silent: Partial<Record<Nature, true | number>>;
  /** Seconds the first lead has to itself, and seconds in which the rest comes up behind it. */
  begin: readonly [number, number];
  /** What is left when it is over, and how long before the score says anything. */
  end: { id: string; every: readonly [number, number]; quiet: number };
  /** The big moment, by its signals. */
  warn?: RegExp; first?: RegExp; worse?: RegExp; finish?: RegExp; after?: RegExp;
  /** Which of them you feel in the floor. */
  blows?: RegExp;
}
const NOBODY = { birds: true, crickets: true, caller: true, train: true } as const;

export const PICTURES: Record<string, Picture> = {
  // Mist drips from the gutters, and under everything a rumble that is feet. No bird sings until you are out of there.
  '01': { leads: [{ id: 'drop.gutter', every: [5, 14], round: 8, db: -9, only: 'out' }, { id: 'host.under', db: -3, acts: /^(run|armed|truck|drive|overpass)$/, brave: true }], silent: { ...NOBODY, gust: -8 }, begin: [6, 9], end: { id: 'engine.tick', every: [0.5, 2.2], quiet: 7 },
    warn: /^big\/corner$/, first: /^big\/front$/, worse: /^big\/(slab|lot)$/, finish: /^big\/wing$/, after: /^big\/(quiet|over)$/, blows: /./ },
  // Rain on tin, and chains that move by themselves.
  '02': { leads: [{ id: 'rain.tin', db: -4, up: 2.5, only: 'out', brave: true }, { id: 'chain.sway', every: [4, 11], round: 11 }], silent: { ...NOBODY }, begin: [4, 8], end: { id: 'drop.gutter', every: [0.5, 1.8], quiet: 6 },
    warn: /^(chain\/taut|big\/groans)$/, first: /^(windlass\/turned|big\/gives)$/, worse: /^big\/trestle$/, finish: /^(gate\/falls|big\/falls)$/, after: /^big\/look$/, blows: /./ },
  // Eight men eat. You hear every spoon, and then one less, and one less.
  '03': { leads: [{ id: 'spoon', every: [0.6, 1.38], round: 5, db: -5, acts: /^(among|supper)$/, off: /^(truce\/|guards\/up)/ }, { id: 'drop.gutter', every: [5, 12], round: 9, db: -8, only: 'out' }], silent: { ...NOBODY, air: -6 }, begin: [5, 6], end: { id: 'neon', every: [1.5, 5], quiet: 6 },
    warn: /^spoon\/down$/, first: /^truce\//, worse: /^kitchen\/grate$/, finish: /^(rack\/fall|big\/down)$/, after: /^(host\/beaten|camp\/silence|big\/look back)$/, blows: /^(rack|kitchen|big\/down)/ },
  // Steel masts that work in the cold, fire in iron baskets, and underneath the feet of ten thousand.
  '04': { leads: [{ id: 'stomp.above', every: [3.4, 8], up: 7, acts: /Below/ }, { id: 'mast.creak', every: [8, 19], round: 26, up: 18, acts: /bowl|tower|Out/, brave: true }, { id: 'torch.flutter', up: 3, acts: /bowl|tower|Out/ }], silent: { ...NOBODY }, begin: [5, 5], end: { id: 'halyard', every: [1.8, 5], quiet: 8 },
    warn: /^(mast\/loose|tower\/rolls)$/, first: /^tower\/(falls|struck)$/, worse: /^(tower\/lands|mast\/falls)$/, finish: /^mast\/lands$/, after: /^(moment\/lookback|champion\/dead)$/, blows: /./ },
  // Fog. An oar that is not yours, and your own hull. Nothing else dares.
  '05': { leads: [{ id: 'hull.creak', every: [5, 13], round: 1.6 }, { id: 'oar.far', every: [10, 24], round: 48 }, { id: 'drop.well', every: [3, 9], round: 14, only: 'in' }], silent: { ...NOBODY, wind: -10, gust: true, air: -5 }, begin: [8, 12], end: { id: 'drop.gutter', every: [1, 3], quiet: 9 },
    warn: /^hall\/listen$/, first: /^glass\/falls$/, worse: /^room\/(slides|splash|roof)$/, finish: /^deep\/passes$/, after: /^room\/gone$/, blows: /./ },
  // A hall that is too large for what happens in it: lamps that hum, a roof that ticks, a ball nobody threw.
  '06': { leads: [{ id: 'lamp.hum', up: 9, only: 'in', off: /^strahan\/dark/, on: /^strahan\/power/ }, { id: 'roof.tick', every: [3.5, 11], round: 9, up: 12, only: 'in' }, { id: 'ball.far', every: [24, 55], round: 19, only: 'in' }], silent: { ...NOBODY }, begin: [4, 6], end: { id: 'ball.far', every: [6, 12], quiet: 6 },
    warn: /^board\/brake$/, first: /^board\/cable$/, worse: /^board\/(falls|runs)$/, finish: /^board\/hits$/, after: /^(court\/quiet|front\/open)$/, blows: /./ },
  // The river before you see it, and what it carries.
  '07': { leads: [{ id: 'flood.growl', db: -3, acts: /^(bed|dam|after)$/, brave: true, off: /^wave\/after$/ }, { id: 'trunk.knock', every: [2.6, 9], round: 24, acts: /^(bed|dam|after)$/, brave: true }, { id: 'drop.gutter', every: [0.5, 1.7], round: 7, acts: /^rain$/ }], silent: { ...NOBODY }, begin: [4, 7], end: { id: 'trunk.knock', every: [3, 8], quiet: 8 },
    warn: /^(dam\/groan|pin\/out|wave\/birds)$/, first: /^dam\/breaks$/, worse: /^(wave\/(front|hits)|mast\/falls)$/, finish: /^bridge\/struck$/, after: /^wave\/after$/, blows: /./ },
  // Ropes over your head, small flames, and a full house that tries not to cough.
  '08': { leads: [{ id: 'fly.rope', every: [5, 13], round: 6, up: 10, only: 'in' }, { id: 'torch.flutter', db: -3, up: 2, only: 'in' }, { id: 'cough', db: 3, every: [9, 26], round: 17, acts: /^play$/ }], silent: { caller: true, train: true, birds: true }, begin: [4, 6], end: { id: 'torch.flutter', every: [5, 5], quiet: 7 },
    warn: /^(moment\/spotted|weight\/call)$/, first: /^(house\/torches|herald\/hit1)$/, worse: /^(herald\/hit2|fly\/fall\d)$/, finish: /^(curtain\/fall|moment\/fire)$/, after: /^herald\/silent$/, blows: /^(fly|curtain|weight|moment\/fire)/ },
  // Wind through a facade with no glass in it, steel that gives a little, paper.
  '09': { leads: [{ id: 'wind.howl', brave: true }, { id: 'tower.groan', every: [8, 20], round: 5, up: 7, brave: true }, { id: 'paper.flutter', every: [2.5, 8], round: 7 }], silent: { ...NOBODY }, begin: [5, 7], end: { id: 'paper.flutter', every: [0.8, 3], quiet: 9 },
    warn: /^(eight\/groan|kellam\/warn\/\d)$/, first: /^stone\/(hit|beside)$/, worse: /^(eight\/goes|kellam\/fall\/[0-5])$/, finish: /^kellam\/fall\/6$/, after: /^(look\/back|dust\/over)$/, blows: /./ },
  // Snow takes everything away except the men who sing inside, and a string of dead bulbs against its mast.
  '10': { leads: [{ id: 'chant.far', round: 55, acts: /^(roofs|shot|court)$/, off: /^(trial\/ends|dome\/hit)$/ }, { id: 'halyard', db: -3, every: [4, 13], round: 21, up: 7, only: 'out' }, { id: 'drop.well', every: [4, 11], round: 9, acts: /^(court|names)$/, only: 'in' }], silent: { ...NOBODY, gust: -6, wind: -5 }, begin: [7, 9], end: { id: 'halyard', every: [2.5, 7], quiet: 9 },
    warn: /^(trial\/name|dome\/whistle|bridge\/creaks)$/, first: /^mast\/struck$/, worse: /^(mast\/(falls|sinks|slips)|roof\/falls)$/, finish: /^(dome\/hit|ring\/falls)$/, after: /^(trial\/ends|ring\/lands)$/, blows: /^(mast|roof|dome|ring)/ },
  // Dry grass, a hawk, and a very large sky.
  '11': { leads: [{ id: 'grass.wind', only: 'out' }, { id: 'falcon.call', db: 3, every: [22, 55], round: 40, up: 24, only: 'out' }], silent: { birds: true, crickets: true, train: true }, begin: [4, 6], end: { id: 'engine.tick', every: [0.5, 2], quiet: 6 },
    warn: /^wall\/drum$/, first: /^wagon\/breaks$/, finish: /^wall\/breaks$/, after: /^gold\/light$/, blows: /./ },
  // Pens, shelves, a page. The weather is not allowed in here.
  '12': { leads: [{ id: 'page', db: 12, every: [5, 17], round: 14, only: 'in' }, { id: 'shelf.creak', db: -4, every: [11, 28], round: 9, only: 'in' }], silent: { ...NOBODY, wind: true, gust: true, air: true }, begin: [8, 8], end: { id: 'page', every: [3, 7], quiet: 10 },
    warn: /^(monk\/goes|blind\/hears)$/, first: /^alkek\/dark$/, after: /^(alkek\/still|blind\/dead)$/ },
  // An axle as thick as a man comes down the hill, and the bus waits with its lights ticking.
  '13': { leads: [{ id: 'rain.tin', db: -3, up: 3, only: 'out', brave: true }, { id: 'hazard.tick', db: -5, round: 6, off: /^(bus\/go|hook\/on)$/ }, { id: 'axle', every: [4, 9], round: 46, acts: /^(queue|tower)$/, brave: true, off: /^(tower\/falls|big\/falls)$/ }], silent: { ...NOBODY }, begin: [4, 6], end: { id: 'hazard.tick', every: [7, 7], quiet: 6 },
    warn: /^(tower\/creak|big\/comes)$/, first: /^(tower\/bridge|big\/rams)$/, worse: /^(big\/(across|taut|tips)|bridge\/tips|hook\/taut)$/, finish: /^(tower\/falls|big\/falls)$/, after: /^big\/(look|over)/, blows: /^(tower\/(bridge|falls)|big\/(rams|tips|falls)|bridge)/ },
  // Two smiths who never quite agree on the beat, in rooms that hum.
  '14': { leads: [{ id: 'forge.hammer', every: [0.66, 1.14], round: 27, db: -6, bouts: [3, 7, 6, 13], off: /^(boiler\/burst|bell\/rung)$/ }, { id: 'lab.hum', only: 'in' }], silent: { ...NOBODY }, begin: [4, 5], end: { id: 'lab.hum', every: [7, 7], quiet: 6 },
    warn: /^(gun\/turns|boiler\/valve)$/, first: /^gun\/lit$/, worse: /^boiler\/burst$/, finish: /^(store\/gone|gun\/hits)$/, blows: /^(boiler|store|gun\/hits)/ },
  // Cloth in the wind, horses that breathe, water with nobody in it.
  '15': { leads: [{ id: 'horse.snort', db: -7, every: [3, 9], round: 13, acts: /^(stable|stampede)$/ }, { id: 'pool.lap', only: 'in' }, { id: 'flag.flap', every: [2.4, 8], round: 15, up: 5, only: 'out' }], silent: { crickets: true, train: true, caller: true }, begin: [4, 6], end: { id: 'flag.flap', every: [1.6, 5], quiet: 6 },
    warn: /^herd\/hush$/, first: /^herd\/go$/, worse: /^line\/charge$/, finish: /^banner\/down$/, blows: /^banner/ },
  // They are out there in the dark, all of them. In the end there is chalk, and birds.
  '16': { leads: [{ id: 'host.under', acts: /^(wall|quad|hill)$/, brave: true, off: /^sky\/opens$/ }, { id: 'torch.flutter', up: 3, acts: /^(wall|quad|hill|king)$/ }, { id: 'chalk', every: [2.5, 7], round: 6, acts: /^class$/ }], silent: { crickets: true, caller: true, train: true }, begin: [6, 8], end: { id: 'chalk', every: [2, 6], quiet: 4 },
    warn: /^(quad\/lamps|towers\/roll|light\/runs)$/, first: /^wall\/blown$/, worse: /^(breach\/meet|crush\/comes|breach\/hold)$/, finish: /^(tower0\/falls|stockade\/falls)$/, after: /^(breach\/look|sky\/opens|king\/dead)$/, blows: /^(wall|tower0\/falls|stockade)/ },
};
/** For places without a picture, the yard among them: whatever is called big. */
const PLAIN: Picture = { leads: [], silent: {}, begin: [0, 0], end: { id: '', every: [9, 9], quiet: 3 }, warn: /^big\/warning$/, worse: /^big\/(?!warning|over|quiet|look)/, after: /^big\/(over|quiet|look)/, blows: /./ };
export const STAGES = ['warn', 'first', 'worse', 'finish', 'after'] as const;
export type Stage = (typeof STAGES)[number];

/** How each mission sounds before anybody does anything: what leads, what is missing, how it begins, how it ends, and how its big moment is told. */
export class Pictures {
  /** Where the big moment stands. Empty when there is none. */
  stage: Stage | '' = '';
  private readonly scene: Scene;
  private picture: Picture = PLAIN; private key = '';
  private blowAt = -1;
  private born = -1; private stageAt = 0; private worst = 0; private afterAt = 0; private overAt = -1; private endAt = 0; private warnedAt = -99;
  private readonly at = new Float64Array(4); private readonly shut = [false, false, false, false]; private spoons = 8; private bout = 0; private side = 0;
  constructor(scene: Scene) { this.scene = scene; }

  /** Back to a checkpoint. The place is already known, so it does not introduce itself again. */
  reset() { this.blowAt = -1; this.stage = ''; this.worst = this.afterAt = 0; this.overAt = -1; this.warnedAt = -99; this.at.fill(0); this.shut.fill(false); this.spoons = 8; if (this.born >= 0) this.born = -1e3; }
  private get now() { return this.scene.mixer.now; }

  /** Decibels for the whole of nature: it waits at the beginning, holds back in a big moment, and comes home slowly after it. */
  get back() {
    const since = this.now - this.stageAt, [hold, rise] = this.picture.begin, age = this.now - this.born - hold;
    const intro = this.born < 0 || age > rise ? 0 : age < 0 ? -26 : -26 * (1 - age / rise) ** 2;
    const big = this.stage === 'warn' ? -9 : this.stage === 'after' ? -20 * Math.max(0, 1 - Math.max(0, since - 5) / 12) : this.stage ? -5 : 0;
    return Math.max(-30, intro + big + (this.overAt >= 0 ? -12 : 0));
  }
  /** Whether nature may do this here, in decibels, or null for no. */
  nature(kind: Nature): number | null { if (this.free(kind)) return 0; const q = this.picture.silent[kind]; return q === true ? null : q ?? 0; }
  /** The one place where they come back: when it is all over, there are birds. */
  private free(kind: Nature) { return kind === 'birds' && ((this.key === '16' && this.scene.act === 'class') || (this.key === '01' && this.scene.act === 'drive' && this.scene.ctx.environment.hour > 7)); }

  update() {
    const { scene, now } = this, { mixer, film } = scene, key = scene.mission.slice(0, 2);
    if (key !== this.key) { this.key = key; this.picture = PICTURES[key] ?? PLAIN; this.born = -1; this.reset(); }
    if (this.born < 0 && this.born > -1e3 && !film.clear) this.born = now;
    if (this.stage && this.stage !== 'after' && this.afterAt && now > this.afterAt) this.to('after', null, '');
    if (this.stage === 'after' && now - this.stageAt > 17) this.stage = '';
    // A warning that comes to nothing is forgotten.
    if ((this.stage === 'warn' || this.stage === 'first') && now - this.stageAt > 45) this.stage = '';
    if (film.clear) return;
    if (this.stage === 'after' && now - this.stageAt < 13) mixer.hold('after', 'after.air', mixer.ear.x, mixer.ear.y - 1, mixer.ear.z, 0, OPEN);
    const { end } = this.picture;
    if (this.overAt >= 0) { if (end.id && now > this.endAt) { this.endAt = now + end.every[0] + Math.random() * (end.every[1] - end.every[0]); this.strike({ id: end.id, round: 5 }, 0); } return; }
    this.leads();
  }

  private leads() {
    const { scene, now } = this, { mixer, fight, act } = scene, inside = scene.space.indoors, { leads } = this.picture, alone = this.born >= 0 && now - this.born < this.picture.begin[0];
    // After a big moment they need a while as well.
    const step = this.stage === 'after' ? -14 * Math.max(0, 1 - (now - this.stageAt) / 16) : this.stage === 'warn' ? 2 : 0;
    for (let k = 0; k < leads.length; k++) {
      const l = leads[k];
      if (this.shut[k] || (alone && k > 0) || (l.acts && !l.acts.test(act))) continue;
      const share = l.only === 'in' ? inside : l.only === 'out' ? 1 - inside : 1, heat = l.brave ? 0 : fight.heat;
      if (share < 0.12 || heat > 0.45) continue;
      const db = (l.db ?? 0) + step + 20 * Math.log10(share) - heat * 14;
      if (l.every) {
        if (now < this.at[k]) continue;
        const slow = l.id === 'spoon' ? 8 / Math.max(1, this.spoons) : 1;
        this.at[k] = now + (l.every[0] + Math.random() * (l.every[1] - l.every[0])) * slow;
        if (l.id === 'spoon' && this.spoons < 1) continue;
        if (l.bouts && --this.bout < 0) { const [least, most, from, to] = l.bouts; this.bout = least + Math.floor(Math.random() * (most - least + 1)); this.at[k] = now + from + Math.random() * (to - from); continue; }
        this.strike(l, db);
      } else mixer.hold(KEY[k], l.id, mixer.ear.x + (l.round ?? 0) * 0.8, mixer.ear.y + (l.up ?? 0), mixer.ear.z - (l.round ?? 0) * 0.6, db, l.round || l.up ? OPEN : FLAT);
    }
  }
  private strike(l: Lead, db: number) {
    const { mixer } = this.scene, a = l.bouts ? 0.9 + (this.side ^= 1) * 0.35 : Math.random() * 6.283, d = (l.round ?? 0) * (l.bouts ? 1 : 0.7 + Math.random() * 0.6), e = mixer.ear;
    mixer.play(l.id, e.x + Math.cos(a) * d, e.y + (l.up ?? (d > 12 ? 2 : -0.6)), e.z + Math.sin(a) * d, db, d > 20 ? OPEN : 0);
  }

  /** Every signal of the mission comes by here. */
  signal(name: string, place?: Vec3) {
    const p = this.picture;
    for (let k = 0; k < p.leads.length; k++) { if (p.leads[k].off?.test(name)) { this.shut[k] = true; if (!p.leads[k].every) this.scene.mixer.cut(p.leads[k].id, 0.05); } if (p.leads[k].on?.test(name)) this.shut[k] = false; }
    if (name === 'spoon/down') this.spoons--;
    // Only anticipate blows with a fixed interval in the mission. A checkpoint clears all pending holds.
    if (this.key === '06' && name === 'board/cable') this.prepare(6.6);
    if (this.key === '06' && name === 'board/runs') this.prepare(2.9);
    if (this.key === '03' && name === 'big/knock') { this.spoons = 0; this.scene.mixer.cut('spoon', 0.04); }
    if (this.key === '03' && name === 'big/through') this.prepare(4.2);
    if (this.key === '16' && name === 'big/silence') {
      this.scene.music.hush(5, 0.12); this.scene.mass.still(3.5, 0, 0); this.scene.cues.hush(2.6);
    }
    for (const s of STAGES) if (p[s]?.test(name)) { this.to(s, place ?? this.scene.cues.where(name), name); return; }
  }
  private prepare(seconds: number) {
    const { cues, mass } = this.scene;
    // The master opens over 400 ms. Give it a little of that time before the leading edge.
    cues.hush(0.85, seconds - 1.18);
    mass.still(1.15, seconds - 1.18, 0);
  }
  /** The mission is over. What it leads with is all that is left, and the score waits. */
  over() { if (this.overAt >= 0) return; this.overAt = this.now; this.endAt = this.now + 2.5; this.scene.music.hush(this.picture.end.quiet, 1.2); }

  private to(stage: Stage, at: Vec3 | null, name: string) {
    const { scene, now, picture: p } = this, { mixer, music, mass, cues } = scene, again = this.stage === stage && now - this.stageAt < 20;
    const before = this.stage; this.stage = stage; this.stageAt = again ? this.stageAt : now;
    this.afterAt = stage === 'finish' ? now + (p.after ? 7 : 3.2) : 0;
    if (stage === 'warn') {
      // Somebody stops talking. The score has gone before you know why.
      if (again) return;
      // Where the building warns every ten seconds, the score is only taken away now and then. Otherwise it stutters.
      this.worst = 0; if (now > this.warnedAt + 40) { this.warnedAt = now; music.hush(p.first || p.worse ? 9 : 4, 0.5); mass.still(1.6, 0.1); }
      cues.hush(0.7);
      if (this.key === '02' && name === 'big/groans') this.prepare(2.6);
      return;
    }
    if (stage === 'after') { if (before === 'after') return; music.hush(13, 0.8); mass.still(3.5, 0, 0.6); return; }
    // Each blow is larger than the one before it.
    const blow = p.blows?.test(name) && at;
    // The same contact can arrive as bridge/tips and big/tips in one batch.
    if (blow) {
      if (this.blowAt === now) return;
      this.blowAt = now;
    }
    if (stage === 'worse') this.worst = Math.min(4, this.worst + 1);
    // What it does to the ear and to the place, for a minute and more (after.ts).
    if (blow && stage !== 'first') scene.after.big(at[0], at[1], at[2], stage === 'finish' ? 1 : 0.45 + this.worst * 0.12, stage === 'finish');
    if (stage === 'finish') {
      if (blow) mixer.play('moment.finish', at[0], at[1], at[2], this.key === '06' ? -6 : -2, OPEN);
      music.hush(6, 0.09);
      return;
    }
    if (blow) mixer.play('moment.hit', at[0], at[1], at[2], stage === 'first' ? -6 : -5 + this.worst * 1.5, OPEN);
    music.lift(stage === 'first' ? 14 : 22);
  }
}
const KEY = ['lead:0', 'lead:1', 'lead:2', 'lead:3'];
