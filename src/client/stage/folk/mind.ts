import type { Vec3 } from '../../../shared/types.ts';
import { FACE, FACES, type Motion, type Who } from './data.ts';
import type { Wish } from './body.ts';

/** Something worth a look. `pull` is how much, 0 to 1. `fear`: how much it frightens. */
export interface Sight {
  at: Vec3;
  pull: number;
  fear: number;
  kind: 'fire' | 'soldier' | 'bang' | 'player' | 'person';
}
/** What everybody on the stage can see and hear in this frame. company.ts fills it. */
export interface Around {
  sights: Sight[];
  people: { key: string; at: Vec3 }[];
  players: { at: Vec3; head: number; vx: number; vz: number }[];
  time: number;
  /** How frightened everybody is whatever there is to see, 0 to 1. The mission says it, see `dread` in score.ts. */
  dread: number;
  /** Whom something terrible has just frightened, and where it was. Belongs to shock.ts. */
  struck: ReadonlyMap<string, { at: Vec3; back: boolean; /** Whom they hold by the shoulder. */ hand?: string }>;
}
export const around: Around = { sights: [], people: [], players: [], time: 0, dread: 0, struck: new Map() };

/** What everybody who may choose is doing at the moment. Two who stand together never do the same. */
export const doing = new Map<string, string>();

/** Poses a mission may ask for. The first line is what there was before; the meaning has stayed. */
export const POSES = [
  'wait', 'walk', 'run', 'carry', 'sit', 'hide', 'write', 'wrap', 'work', 'eat', 'read', 'wave', 'pull', 'vault',
  'stand', 'cold', 'mouth', 'head', 'film', 'call', 'talk', 'point', 'beckon', 'help', 'cough', 'breathless', 'bang', 'listen', 'shawl', 'child', 'bag', 'hug', 'hugged', 'comfort',
  'kerb', 'despair', 'huddle', 'floor', 'floorHug', 'tend', 'lie', 'cower', 'yield', 'pace', 'flee', 'limp', 'support', 'glance',
  'swim', 'afloat', 'vest',
  'lead', 'led', 'clutch', 'case', 'start', 'push', 'lines', 'shake', 'bread', 'asleep', 'hark',
  'sitShake', 'sitHold',
  'startle', 'frozen', 'trip', 'haul', 'hauled', 'urge', 'against',
  // On a seat: bent over the knees with the arms over the head, a hand before the mouth, both hands on the head.
  'sitDuck', 'sitMouth', 'sitHead',
] as const;
export type Pose = (typeof POSES)[number];

/** Pose to clip, for everything that is one clip whatever happens around it. */
const PLAIN: Partial<Record<Pose, string>> = {
  carry: 'carry', hide: 'hide', sit: 'chair', write: 'desk', wrap: 'desk', eat: 'desk', work: 'work', read: 'phoneFilm', wave: 'waveOn', pull: 'pull', vault: 'hide', cold: 'cold', mouth: 'mouth', head: 'handsHead', film: 'phoneFilm', call: 'phoneCall', talk: 'talk', point: 'point', beckon: 'waveOn',
  help: 'waveHelp', cough: 'cough', breathless: 'knees', bang: 'bang', listen: 'listen', shawl: 'wrap', child: 'child', bag: 'bag', hug: 'hugA', hugged: 'hugB', comfort: 'armRound', kerb: 'kerb', despair: 'kerbHead', huddle: 'kerbWrap', floor: 'floor', floorHug: 'floorHug', tend: 'tend', lie: 'lie', cower: 'cower', yield: 'yield',
  swim: 'swim', afloat: 'afloat', vest: 'vest', lead: 'restR', led: 'restL', clutch: 'restR', case: 'case', start: 'start', push: 'push', lines: 'lines', shake: 'cold', bread: 'bread', asleep: 'asleep', hark: 'restR', sitShake: 'chair', sitHold: 'chair',
  sitDuck: 'chair', sitMouth: 'chair', sitHead: 'chair',
  startle: 'duck', frozen: 'frozen', trip: 'trip', haul: 'haul', hauled: 'hauled', urge: 'waveOn', against: 'against',
};
/** Arms that go on doing what they did when the legs begin to walk. */
const KEEP: Partial<Record<Pose, string>> = { child: 'child', bag: 'bag', film: 'phoneFilm', call: 'phoneCall', shawl: 'wrap', cold: 'cold', support: 'armRound', limp: 'holdSelf', carry: 'carry', mouth: 'mouth', head: 'handsHead', yield: 'handsHead', comfort: 'armRound', case: 'case', lines: 'lines', shake: 'cold' };
/** Several clips that say the same thing. People change from one to another after a while, so nothing is seen to repeat. */
const VARIED: Partial<Record<Pose, string[]>> = { kerb: ['kerb', 'kerb', 'kerbHead'], floor: ['floor', 'floorHug'], huddle: ['kerbWrap', 'kerbWrap', 'kerb'], head: ['handsHead', 'mouth', 'handsHead'], mouth: ['mouth', 'mouth', 'holdSelf'], film: ['phoneFilm', 'phoneFilm', 'phoneFilm', 'mouth'], cough: ['cough', 'knees'], breathless: ['knees', 'cough', 'knees'], listen: ['listen', 'bang'], bang: ['bang', 'bang', 'listen'], shawl: ['wrap', 'wrap', 'holdSelf'] };
/** Seconds the parts of a fright take, for whoever plans one: how long at most until somebody starts, the duck, from the stumble to the hands and knees, the whole fall, being pulled up. */
export const FRIGHT = { late: 0.35, duck: 1.1, down: 0.7, trip: 1.5, haul: 1.6 } as const;
/** These happen where they happen, also while the body still slides along. */
const FALLS = new Set<Pose>(['trip', 'haul', 'hauled']);
/** Both hands flat against the back of a car that rolls, as far ahead of the feet as in the clip where it does not. */
const PUSHES = { L: [-0.21, 1.04, -0.62], R: [0.21, 1.04, -0.62] } as const;
/** How frightened somebody is who does this, whatever there is to see. */
const SCARED: Partial<Record<Pose, number>> = { startle: 1, frozen: 0.8, flee: 1, trip: 1, haul: 0.8, hauled: 0.9, urge: 0.8, against: 1, cower: 1, help: 0.6, sitDuck: 1, sitHead: 0.7, sitMouth: 0.6 };
/** Their hands hold somebody or something at a place: shoulders that go up would take them away from it. */
const HELD = new Set<Pose>(['hug', 'hugged', 'comfort', 'support', 'tend', 'clutch', 'lie', 'asleep', 'swim', 'afloat', 'vest', 'start', 'push', 'case', 'child', 'bread', 'lines', 'carry', 'write', 'wrap', 'eat', 'read', 'film', 'call', 'pull', 'vault', 'sit', 'sitHold']);
/** Runs in which the head is over the shoulder by itself. */
const TURNED = new Set(['panic', 'hasten', 'urge', 'lookBack']);
/** What somebody does when the duck is over and it still goes on: arms over the head and bent, holding on to themselves, a hand before the mouth. At most every fifth stares. */
const AFTER = [[0.18, 'frozen', 0.08], [0.56, 'handsHead', 0.36], [0.8, 'holdSelf', 0.24], [1, 'mouth', 0.14]] as const;
/** Nobody's shoes on the feet. */
const BARE = new Set(['barefoot', 'oneshoe']);
const WRAPPED = new Set(['shawl', 'robe', 'parka', 'nightcoat']);

/** Decides, for one person, what the body does and where the eyes go. It has a will of its own only while the mission says 'wait'. */
export class Mind {
  readonly wish: Wish = { clip: 'restR', arms: null, look: null, mood: new Array<number>(FACES).fill(0), talk: false, fade: 0.9, still: false };
  private readonly who: Who;
  private seed: number;
  private until = 0;
  private pose: Pose | '' = '';
  private choice = 'restR';
  /** When this pose began. */
  began = 0;
  /** Past the first steps of a run. */
  private running = false;
  private fast = false;
  private glance = 0;
  private target: Vec3 | null = null;
  private readonly aim: Vec3 = [0, 0, 0];
  private noticed = -99;
  /** How frightened, 0 to 1. Comes at once and goes slowly. */
  private scare = 0;
  private thought = 0;
  private greeted = 0;
  constructor(who: Who, seed: number) {
    this.who = who;
    this.seed = seed || 1;
  }
  /** A number of one's own, 0 to 1. The same person in the same scene always decides alike. */
  private dice() {
    this.seed = (Math.imul(this.seed, 48271) >>> 0) % 2147483647 || 1;
    return this.seed / 2147483647;
  }

  /** `here`: feet in the world, `yaw`: where the body faces, `speed`: over the ground. */
  think(pose: Pose, here: Vec3, yaw: number, speed: number, talk: boolean, key: string, motion: Motion, still = false): Wish {
    const { wish, who } = this,
      now = around.time;
    wish.talk = talk || pose === 'lines';
    wish.reach = null;
    wish.side = wish.fear = wish.lean = 0;
    wish.shake = pose === 'shake' || pose === 'sitShake' ? 1 : 0;
    wish.still = still;
    if (still) {
      wish.clip = pose === 'lie' ? 'lie' : 'restR';
      wish.arms = wish.look = null;
      return wish;
    }
    let fear = 0,
      fire = 0;
    for (const s of around.sights) {
      const d = Math.hypot(s.at[0] - here[0], s.at[2] - here[2]);
      fear = Math.max(fear, s.fear * Math.max(0, 1 - d / 45));
      if (s.kind === 'fire') fire = Math.max(fire, s.pull * Math.max(0, 1 - d / 110));
    }
    fear = Math.max(fear, around.dread);
    // Whoever runs where there is something to be afraid of runs from it.
    const told = Math.max(SCARED[pose] ?? 0, around.struck.has(key) ? 0.75 : 0, speed > 2.4 && fear > 0.15 ? 0.85 : 0, fear > 0.25 ? fear * 0.8 : 0);
    this.scare = Math.max(told, this.scare - clamp(now - this.thought, 0, 0.2) / 6);
    this.thought = now;
    const { scare } = this;
    wish.fear = HELD.has(pose) ? 0 : scare;
    const fresh = pose !== this.pose;
    this.pose = pose;
    if (fresh || now < this.began) {
      this.began = now;
      this.running = false;
    }
    if (speed > 0.6) this.running = true;
    // Which legs.
    const moving = !FALLS.has(pose) && pose !== 'swim' && pose !== 'afloat' && (speed > 0.22 || pose === 'run' || pose === 'flee' || pose === 'walk');
    if (moving && speed > 0.12) {
      wish.clip = this.gait(pose, speed);
      wish.arms = KEEP[pose] ?? null;
      wish.fade = 0.35;
      // On the way already: they go on, bent low, with the arms over the head for a moment.
      if (pose === 'startle' && now - this.began < FRIGHT.late + FRIGHT.duck) { wish.arms = 'handsHead'; wish.lean = speed > 2.2 ? 0.24 : 0.6; }
      else if (scare > 0.5 && speed > 1.2 && (pose === 'flee' || pose === 'startle' || pose === 'wait' || pose === 'run' || pose === 'frozen')) this.cover(key, now);
      // The car rolls: they walk behind it, and the hands stay on it.
      if (pose === 'push') { wish.reach = PUSHES; wish.lean = 0.5; }
      this.until = 0;
    } else if (FALLS.has(pose) || (pose === 'startle' && !this.running)) {
      // Each a little later than the other. Then down, then up again, staring at it.
      const t = now - this.began,
        late = pose === 'startle' ? FRIGHT.late * chance(key) : 0;
      wish.clip = pose === 'startle' ? (t < late ? wish.clip : t < late + FRIGHT.duck ? 'duck' : this.after(key)) : pose === 'trip' && t > FRIGHT.trip ? 'fallen' : PLAIN[pose]!;
      if (t >= late) wish.arms = null;
      wish.fade = wish.clip === 'duck' ? 0.1 : pose === 'startle' && wish.clip !== 'frozen' ? 0.5 : 0.16;
      doing.set(key, wish.clip);
    } else {
      if (fresh || now > this.until || now < this.until - 60) {
        const list = VARIED[pose];
        this.choice = pose === 'startle' ? 'knees' : pose === 'wait' || pose === 'stand' || pose === 'pace' || moving ? this.idle(pose === 'wait', fire, fear, key, here) : list ? list[fresh ? 0 : (this.dice() * list.length) | 0] : (PLAIN[pose] ?? 'restR');
        this.until = now + 9 + this.dice() * 17;
        wish.fade = fresh ? 0.55 : 1.1;
      }
      wish.clip = motion.clips[this.choice] ? this.choice : 'restR';
      // On a seat only the arms say what somebody does.
      wish.arms = pose === 'sitShake' ? 'cold' : pose === 'sitHold' ? 'armRound' : pose === 'sitMouth' ? 'mouth' : pose === 'sitDuck' || pose === 'sitHead' ? 'handsHead' : null;
      wish.lean = pose === 'sitDuck' ? 0.85 : pose === 'sitHead' ? 0.22 : pose === 'sitMouth' ? 0.1 : 0;
      doing.set(key, this.choice);
    }
    this.eyes(pose, here, yaw, key, speed, moving);
    const m = wish.mood, own = chance(key + '^');
    m.fill(0);
    // Fear sits in the brows and in lids that narrow. The eyes fly open for half a second only, and the mouth is a slit that opens for breath.
    m[FACE.worry] = Math.min(0.9, 0.12 + fire * 0.5 + Math.max(fear * 0.6, scare * 0.8));
    m[FACE.wide] = now - this.noticed < 0.5 ? 0.3 : 0.12 * Math.max(fear, scare);
    m[FACE.pain] = scare * (0.16 + 0.16 * own);
    m[FACE.blink] = scare * 0.08;
    const pant = pose === 'breathless' || speed > 2.4 ? 1 : scare * 0.45;
    m[FACE.jaw] = Math.min(0.24, fire * 0.08 + pant * (0.03 + (0.09 + 0.1 * own) * Math.max(0, Math.sin(now * (speed > 2.4 ? 9.4 : 5.2) + own * 6.3))));
    if (pose === 'asleep') {
      m.fill(0);
      m[FACE.blink] = 1;
      m[FACE.jaw] = 0.12;
    }
    if (pose === 'lie' || wish.clip === 'cough' || pose === 'limp') m[FACE.pain] = 0.6;
    // Whoever calls does it word by word, with the mouth shut between them.
    const call = Math.max(0, Math.sin(now * 3.1 + own * 6.3)) ** 0.5;
    if (pose === 'help' || wish.clip === 'waveHelp') m[FACE.shout] = 0.26 * call;
    if (pose === 'urge') m[FACE.shout] = 0.3 * call;
    // One in five of those who run screams now and then.
    if (pose === 'flee' && own < 0.2 && (now * 0.2 + own * 5) % 1 < 0.3) m[FACE.shout] = 0.34;
    if (pose === 'trip' || pose === 'hauled') m[FACE.pain] = 0.5;
    void who;
    return wish;
  }

  /** Who stands there after the duck, and how bent. */
  private after(key: string): string {
    const [, clip, lean] = AFTER.find(([k]) => chance(key + '!') < k)!;
    this.wish.lean = lean;
    return clip;
  }
  /** Arms over the head while they run: some with both for a few steps, some with one and longer, some never. After a bang all of them. */
  private cover(key: string, now: number) {
    const { wish } = this, kind = chance(key + '#'), u = (now / (4.2 + 2.6 * chance(key + '~')) + chance(key + '%')) % 1, bang = now - this.noticed < 1.7;
    if (!bang && (kind > 0.74 || u > (kind < 0.42 ? 0.42 : 0.6))) return;
    wish.arms = 'handsHead';
    // Over the shoulder one looks past one arm only.
    wish.side = TURNED.has(wish.clip) || (!bang && kind >= 0.42) ? (chance(key + '&') < 0.5 ? -1 : 1) : 0;
    wish.lean = 0.14;
  }

  private gait(pose: Pose, speed: number): string {
    const { who } = this,
      old = who.age > 60,
      own = hashOf(who.id),
      flees = pose === 'flee' || pose === 'startle' || pose === 'frozen' || pose === 'trip' || pose === 'against' || ((pose === 'wait' || pose === 'run') && this.scare > 0.5);
    // Not to and fro where one run becomes another.
    this.fast = speed > (this.fast ? 4.1 : 4.6);
    if (pose === 'limp') return speed > 1.9 ? 'hobble' : speed > 1.2 ? 'limp' : 'drag';
    // Who pulls looks back again and again. Who is pulled stumbles after.
    if (pose === 'lead') return speed < 0.55 ? 'stroll' : speed < 1.9 ? 'lookBack' : this.fast ? 'panic' : 'hasten';
    if (pose === 'led') return speed < 1.5 ? 'limp' : this.fast ? 'flail' : 'trot';
    if (pose === 'case' || (pose === 'push' && speed < 1.9)) return 'walk';
    if (pose === 'urge' && speed > 1.9) return 'urge';
    if (speed < 0.55) return 'scared';
    if (old && speed > 1.2 && speed < 3.4) return 'hurry';
    if (speed < 1.9) return pose === 'glance' || flees ? 'lookBack' : old ? 'stroll' : (['walk', 'stroll', 'walk', 'holdSide'] as const)[pose === 'pace' ? 0 : own % 3];
    if (pose === 'support' || pose === 'child' || pose === 'carry' || pose === 'bag' || pose === 'shawl' || old) return this.fast ? 'dash' : 'trot';
    if (flees) {
      // Every few seconds, each in their own time, a look back at what is behind.
      const turn = (around.time * 0.23 + (own % 89) / 89) % 1;
      if (turn < 0.28) return this.fast ? 'panic' : 'hasten';
      if (BARE.has(who.id)) return speed < 5.2 ? 'bare' : 'flail';
      return this.fast ? (own % 2 ? 'flail' : 'sprint') : (['run', 'dash', 'trot', 'bare'] as const)[own % 4];
    }
    return this.fast ? 'sprint' : own % 3 === 0 ? 'hasten' : own % 3 === 1 ? 'dash' : 'run';
  }

  private idle(free: boolean, fire: number, fear: number, key: string, here: Vec3): string {
    const near = new Set<string>();
    for (const o of around.people) if (o.key !== key && Math.hypot(o.at[0] - here[0], o.at[2] - here[2]) < 4) near.add(doing.get(o.key) ?? '');
    const calm = ['restR', 'restL', 'restR', 'holdSelf', 'restL'],
      wrapped = WRAPPED.has(this.who.id),
      list = !free ? ['restR', 'restL'] : fear > 0.45 ? ['holdSelf', 'mouth', 'cold', 'handsHead'] : fire > 0.25 ? ['mouth', 'cold', 'restR', 'restL', 'handsHead', 'holdSelf', wrapped ? 'wrap' : 'cold', this.who.age < 45 ? 'phoneFilm' : 'mouth'] : [...calm, wrapped ? 'wrap' : 'cold'];
    const open = list.filter((c) => c !== this.choice && !near.has(c)),
      from = open.length ? open : list;
    return from[(this.dice() * from.length) | 0];
  }

  /** Eyes go to a bang at once, to the fire again and again, to each other, to the ground, and to a player only if one is close and in front. */
  private eyes(pose: Pose, here: Vec3, yaw: number, key: string, speed: number, moving: boolean) {
    const { wish } = this,
      now = around.time;
    const bang = around.sights.find((s) => s.kind === 'bang');
    if (bang && now - this.noticed > 2.5) {
      this.noticed = now;
      this.target = bang.at;
      this.glance = now + 1.4 + this.dice() * 1.6;
    }
    if (now > this.glance || now < this.glance - 30) {
      this.target = null;
      const p = around.players.find((q) => {
        const dx = q.at[0] - here[0],
          dz = q.at[2] - here[2],
          d = Math.hypot(dx, dz);
        return d < 3.6 && (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / (d || 1) > -0.1;
      });
      const roll = this.dice();
      if (p && now > this.greeted) {
        this.target = p.at;
        this.greeted = now + 6 + this.dice() * 9;
        this.glance = now + 1.2 + this.dice() * 1.6;
      } else if (roll < 0.62) {
        // The heaviest thing in reach, with some luck in it.
        let best = 0;
        for (const s of around.sights) {
          const d = Math.hypot(s.at[0] - here[0], s.at[2] - here[2]),
            k = (s.pull * (0.6 + 0.8 * this.dice())) / (1 + d / 60);
          if (k > best && d < 140) {
            best = k;
            this.target = s.at;
          }
        }
        this.glance = now + (moving ? 0.7 : 2.4) + this.dice() * 4.5;
      } else if (roll < 0.84) {
        let near = 7;
        for (const o of around.people) {
          const d = Math.hypot(o.at[0] - here[0], o.at[2] - here[2]);
          if (o.key !== key && d > 0.2 && d < near * (0.6 + 0.6 * this.dice())) {
            near = d;
            this.target = o.at;
          }
        }
        this.glance = now + 1 + this.dice() * 1.8;
      } else this.glance = now + 1 + this.dice() * 2.2;
    }
    // Some poses say themselves where the head is.
    const own = pose === 'bread' || pose === 'asleep' || pose === 'push' || pose === 'lines' || pose === 'shake' || pose === 'sitShake' || pose === 'start' || pose === 'case' || pose === 'afloat' || pose === 'vest' || pose === 'despair' || pose === 'floorHug' || pose === 'cower' || pose === 'tend' || pose === 'hug' || pose === 'hugged' || pose === 'write' || pose === 'eat' || pose === 'work' || pose === 'wrap' || pose === 'cough' || pose === 'breathless' || FALLS.has(pose) || pose === 'startle' || pose === 'frozen' || pose === 'urge' || pose === 'against' || wish.clip === 'panic' || wish.clip === 'hasten' || wish.clip === 'lookBack' || wish.clip === 'kerbHead' || wish.clip === 'listen';
    const struck = around.struck.get(key);
    // Where it happened, and for as long as the fright lasts. Whoever ducks has the head down.
    if (struck && pose !== 'startle' && pose !== 'sitDuck' && pose !== 'floorHug' && pose !== 'cower' && !FALLS.has(pose)) {
      this.aim[0] = struck.at[0];
      this.aim[1] = struck.at[1] + 0.5;
      this.aim[2] = struck.at[2];
      wish.look = this.aim;
    }
    // Whoever runs for their life looks where they run. The run turns the head back by itself; whoever's does not, does it now and then.
    else if (moving && (wish.fear ?? 0) > 0.5 && speed > 1.9) {
      const over = !TURNED.has(wish.clip) && (now * 0.27 + chance(key + '<')) % 1 < 0.24, side = yaw + (chance(key + '&') < 0.5 ? 1.9 : -1.9);
      wish.look = over ? [here[0] - Math.sin(side) * 6, here[1] + 1.5, here[2] - Math.cos(side) * 6] : null;
    }
    // Whoever has given up does not look up, whatever happens.
    else if (pose === 'sitDuck' || own && (now - this.noticed > 1.8 || FALLS.has(pose) || pose === 'startle' || pose === 'despair' || pose === 'floorHug' || pose === 'shake' || pose === 'sitShake' || pose === 'asleep')) wish.look = null;
    // Up to where the noise comes from, a little ahead, and nowhere else.
    else if (pose === 'hark') wish.look = [here[0] - Math.sin(yaw) * 3 + 0.4 * Math.sin(now * 0.7), here[1] + 4.2, here[2] - Math.cos(yaw) * 3];
    else if (this.target) {
      const player = around.players.some((q) => q.at === this.target);
      this.aim[0] = this.target[0];
      this.aim[1] = this.target[1] + (player || around.people.some((q) => q.at === this.target) ? 1.55 : 0);
      this.aim[2] = this.target[2];
      wish.look = this.aim;
    } else wish.look = null;
  }
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** 0 to 1. Names that differ in the last digit only, as those of a crowd do, are far apart. */
export const chance = (key: string) => {
  let h = hashOf(key);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const hashOf = (id: string) => {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};
