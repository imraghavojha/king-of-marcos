import type { SimEvent, SurfaceId } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { curtain } from '../core/curtain.ts';
import { settings } from '../core/settings.ts';
import { Bank } from './bank.ts';
import { Aftermath } from './after.ts';
import { Garage, Players } from './body.ts';
import { Core, OP } from './core.ts';
import { Cover } from './cover.ts';
import { Under } from './under.ts';
import { Cues } from './cues.ts';
import { Fight } from './fight.ts';
import { Film } from './film.ts';
import { Host, Voices } from './host.ts';
import { Friends } from './friends.ts';
import { Lungs } from './lungs.ts';
import { Pots } from './pots.ts';
import { Mass } from './mass.ts';
import { Tide } from './tide.ts';
import { Pictures } from './picture.ts';
import { Calls } from './calls.ts';
import { Riders } from './ride.ts';
import { Siege } from './siege.ts';
import { Solo } from './solo.ts';
import { Tells } from './tells.ts';
import { Mixer, voicesOf } from './mixer.ts';
import { Music, SCORE } from './music.ts';
import { Surroundings } from './place.ts';
import { Reverb, Space } from './space.ts';
import { Steel } from './steel.ts';
import { Stunts } from './stunt.ts';
import { Touch } from './touch.ts';

/** A slider at 0.7 is moderate, 1 is full. The curve follows how loudness is heard. */
const curve = (v: number) => Math.max(0, Math.min(1, v)) ** 1.6;

const FEET: Partial<Record<SurfaceId, string>> = {
  asphalt: 'foot.concrete', concrete: 'foot.concrete', limestone: 'foot.concrete', brick: 'foot.concrete', stucco: 'foot.concrete', drywall: 'foot.wood', wood: 'foot.wood', metal: 'foot.metal',
  glass: 'foot.tile', plate: 'foot.metal', mail: 'foot.metal', flesh: 'foot.mud', cloth: 'foot.carpet', grass: 'foot.grass', dirt: 'foot.dirt', mud: 'foot.mud', water: 'foot.water', snow: 'foot.snow', tile: 'foot.tile', carpet: 'foot.carpet', foliage: 'foot.grass',
};
const HARD = new Set(['foot.concrete', 'foot.wood', 'foot.tile', 'foot.metal']);
/** Decoded before the first frame, because they must never miss their moment. */
const READY = ['imp.flesh', 'imp.plate', 'imp.mail', 'imp.wood', 'imp.concrete', 'imp.asphalt', 'imp.brick', 'imp.drywall', 'imp.dirt', 'imp.grass', 'imp.metal', 'imp.glass', 'imp.stucco', 'ricochet', 'shield.hit', 'blade.swing', 'body.fall', 'plate.fall',
  'bow.draw', 'crossbow.wind', 'crossbow.loose', 'bow.loose', 'arrow.pass', 'bolt.pass', 'volley.loose', 'volley.pass', 'volley.land', 'player.hurt', 'player.down', 'player.up', 'shell.brass', 'shell.shotgun', 'blast.far', 'blast.grenade', 'blast.firePot', 'land', 'sword.swing', 'sword.thrust', 'sword.bite', 'sword.stab', 'hit.flesh', 'hit.head', 'hit.clang', 'hit.punch', 'hit.mail', 'hit.shield', 'kick',
  'break.glass', 'break.wood', 'break.masonry', 'break.drywall', 'foot.concrete', 'foot.grass', 'foot.wood', 'foot.dirt', 'foot.tile', 'foot.carpet', 'foot.wet', 'foot.snow', 'foot.mud', 'foot.water', 'foot.metal', 'gear', 'duck', 'mail.move', 'plate.move', 'crowd.fight.small', 'crowd.fight.large', 'gun.body.small', 'gun.body.rifle', 'gun.body.shotgun', 'gun.body.big', 'roll.street', 'roll.open', 'hoof.road', 'hoof.stone', 'hoof.wood', 'hoof.grass', 'tack', 'horse.breath', 'ring.after', 'breath.in.light', 'breath.out.light', 'breath.in.mid', 'breath.out.mid', 'breath.in.hard', 'breath.out.hard'];

/** The steps of a big moment in which something enormous comes down. The others warn, wait or look back. */
const BIG = /^big\/.*(slab|wing|front|corner|falls|hits|lands|breaks|goes|splits|collapse|tips|crash)/;

/** Everything heard. Works on a live context in the game and on an offline one in tools/audio. */
export class Scene {
  readonly ac: BaseAudioContext;
  readonly ctx: ClientContext;
  readonly bank: Bank;
  readonly space = new Space();
  mixer!: Mixer; music!: Music; reverb!: Reverb; core!: Core; out!: AudioNode;
  readonly fight = new Fight(this); readonly host = new Host(this); readonly voices = new Voices(this);
  readonly players = new Players(this); readonly garage = new Garage(this); readonly around = new Surroundings(this); readonly cues = new Cues(this); readonly cover = new Cover(this); readonly under = new Under(this); readonly film = new Film(this); readonly touch = new Touch(this); readonly steel = new Steel(this); readonly stunts = new Stunts(this); readonly mass = new Mass(this); readonly tide = new Tide(this); readonly picture = new Pictures(this); readonly calls = new Calls(this); readonly tells = new Tells(this); readonly siege = new Siege(this);
  readonly riders = new Riders(this); readonly solo = new Solo(this); readonly after = new Aftermath(this); readonly lungs = new Lungs(this); readonly friends = new Friends(this); readonly pots = new Pots(this);
  mission = '';
  /** The library mission starts with a silencer on the pistol. */
  quietGuns = false;
  private tick = -1; private still = 0; private asleep = false; private wait = 0;

  constructor(ac: BaseAudioContext, ctx: ClientContext) { this.ac = ac; this.ctx = ctx; this.bank = new Bank(ac, ctx.assets, ctx.tier); }

  get me() { return this.ctx.transport.playerId; }
  /** The moving ground of a big moment, where a mission has one. */
  get course() { return this.ctx.level?.world.course; }
  /** The act of the mission that is played now. */
  get act() { return this.ctx.snapshot?.objective?.id ?? ''; }
  enemies() { return this.host.strength > 0; }

  async open(destination: AudioNode, meter?: (levels: Float32Array) => void) {
    const { ac, ctx } = this;
    await this.bank.open();
    const voices = voicesOf(ctx.tier);
    this.core = this.bank.core = await Core.open(ac, { voices: voices + SCORE, lean: ctx.tier === 'low', meter: !!meter }, meter);
    this.out = this.core.output;
    this.out.connect(destination);
    this.reverb = new Reverb(this.core);
    this.mixer = new Mixer(ac, this.bank, this.core, ctx.tier);
    this.mixer.muffle = this.space.muffle;
    this.music = new Music(ac, this.bank, this, this.core, voices);
    this.mission = ctx.level?.mission.id ?? '';
    this.quietGuns = this.mission.startsWith('12');
    const city = ctx.level?.cityIndex;
    this.space.open(ctx.level?.world ?? null, this.mission, (b) => { const at = city?.buildings[b]; return at && city?.heroes?.[at.source]; });
    this.fight.open();
    this.voices.open();
    this.around.open();
    const guns = ctx.level?.mission.weapons ?? [];
    const first = [...READY, ...(this.quietGuns ? ['gun.suppressed.close'] : []), ...['pistol', ...guns].flatMap((g) => [`gun.${g}.close`, `gun.${g}.burst`, `mech.${g}.rack`, `mech.${g}.magIn`, `mech.${g}.magOut`])];
    for (const place of ['room', 'street', 'open', 'stair']) for (const kind of ['small', 'rifle', 'shotgun']) first.push(`tail.${kind}.${place}`);
    // A scene is timed to the frame, so none of it may still be decoding.
    first.push(...this.film.opening());
    first.push(...this.bank.ids('special.'), 'horn.orsola', 'horn.household');
    await this.bank.opening(first.filter((id) => this.bank.has(id)));
    // Shouts are short and must not miss their moment either. They load while the game starts. Small machines have no room for
    // six hundred of them: there only the cries that everybody shares are ready, and words are decoded when somebody says them.
    this.bank.playing();
    const lean = ctx.tier === 'low';
    void this.bank.prepare(Object.keys(this.bank.manifest.voice ?? {}).filter((id) => lean ? id.startsWith('v:any.') : id.startsWith('v:') || id.startsWith('calm:')));
  }

  /** What a boot meets at this spot. */
  readonly ground = (x: number, y: number, z: number): string => {
    const { ctx } = this, w = ctx.level?.world, env = ctx.environment;
    let surface: SurfaceId = 'asphalt', covered = false;
    if (w) {
      const hit = w.boxes.length ? w.ray(x, y + 0.35, z, 0, -1, 0, 0.75) : -1;
      if (hit >= 0) { surface = w.boxes[hit].panel.surface; covered = w.boxes[hit].panel.storey > 0; } else if (w.ground) surface = w.ground.surfaceAt(x, z, y + 0.4);
      // On a deck that tips, not on the street below it.
      if (w.course) { const top = w.course.top(x, z, y + 0.35); if (top > y - 0.4) { surface = w.course.surface; covered = false; } }
    }
    const foot = FEET[surface] ?? 'foot.concrete';
    if (covered || foot === 'foot.carpet') return foot;
    // A ground-floor slab has storey zero. Check above the contact only in precipitation.
    if ((env.snow > 0.4 || env.wetness > 0.35 || env.weather === 'rain' || env.weather === 'storm') &&
        w?.boxes.length && w.ray(x, y + 0.45, z, 0, 1, 0, 24) >= 0) return foot;
    if (env.snow > 0.4 && foot !== 'foot.water') return 'foot.snow';
    if (env.wetness > 0.35 || env.weather === 'rain' || env.weather === 'storm') return HARD.has(foot) ? 'foot.wet' : foot === 'foot.dirt' ? 'foot.mud' : foot;
    return foot;
  };
  /** Earth or grass rather than pavement. */
  soft(x: number, z: number) { const s = this.ctx.level?.world.ground?.surfaceAt(x, z); return s === 'grass' || s === 'dirt' || s === 'mud' || s === 'foliage' || s === 'snow'; }

  events(events: SimEvent[]) {
    if (!this.mixer) return;
    this.mixer.now = this.ac.currentTime;
    this.touch.events(events);
    this.steel.events(events);
    this.stunts.events(events);
    this.fight.events(events);
    for (const e of events) {
      if (e.type === 'line') this.cues.line(e);
      else if (e.type === 'mission' && e.id === this.mission) {
        if (this.mission.startsWith('07')) this.around.flood(e.phase);
        const goals = this.ctx.level?.mission.objectives;
        this.music.signal(e.phase);
        if (BIG.test(e.phase) && e.at) this.after.big(...e.at, 0.8);
        if (e.phase === 'restore') this.reset();
        else if (e.phase === 'complete') { this.music.won(true); this.picture.over(); }
        else if (goals?.some((o) => o.id === e.phase)) this.music.won(false);
        else if (e.phase.startsWith('director/')) this.music.mood = e.phase.slice(9);
        else if (e.phase.startsWith('mercy/')) this.voices.mercy(e.phase.slice(6), e.at);
        else if (e.phase.startsWith('ranks/')) this.voices.ranks(e.phase.slice(6), e.at);
        else if (this.calls.signal(e.phase, e.at) || this.film.signal(e.phase)) continue;
        else { if (!this.tells.signal(e.phase, e.at)) this.cues.signal(e.phase, e.at, events); this.cover.signal(e.phase); this.picture.signal(e.phase, e.at); this.siege.signal(e.phase); }
      }
    }
    // What is drawn now is heard now. The rest of the frame can take a while.
    this.core.flush();
  }

  update(dt: number) {
    const { ctx, mixer, space, ac } = this, c = ctx.camera.position, m = ctx.camera.matrixWorld.elements;
    if (!mixer || this.deaf()) return;
    this.settings();
    // The ear sits between the camera and the head, so walls behind the camera do not muffle the fight.
    const at = ctx.local?.position, k = at && !this.film.playing ? 0.6 : 0, x = c.x + ((at?.[0] ?? c.x) - c.x) * k, y = c.y + ((at ? at[1] + 1.6 : c.y) - c.y) * k, z = c.z + ((at?.[2] ?? c.z) - c.z) * k;
    mixer.frame(x, y, z, -m[8], -m[9], -m[10]);
    if (this.paused(dt)) { this.master(); this.core.flush(); return; }
    mixer.din = this.fight.heat;
    space.update(dt, x, y, z, at?.[1] ?? y);
    this.reverb.set(this.under.deep > 0.5 ? 'under' : space.place, ac.currentTime); this.mixer.shell = space.indoors * 0.55; this.mixer.walls = space.width * 2 + 8;
    this.fight.update(dt);
    this.touch.update(dt);
    this.steel.update();
    this.stunts.update(dt);
    this.host.update(dt);
    this.tide.beat();
    this.solo.beat();
    this.riders.update(dt);
    this.under.update(dt, ctx.local?.state ?? ctx.snapshot?.players.find((p) => p.id === this.me));
    this.players.update(dt);
    this.garage.update(dt);
    this.picture.update();
    this.after.update(dt);
    this.pots.update();
    this.around.update(dt);
    this.cues.update();
    this.friends.update(dt);
    this.cover.update();
    this.film.update();
    this.siege.update();
    this.calls.update();
    this.music.update(dt);
    if ((this.wait -= dt) <= 0) { this.wait = 0.1; mixer.sweep(); }
    this.master();
    this.core.flush();
  }

  /** Until the first click, and in a tab nobody sees, the browser holds all sound back. Nothing is said to nobody, and nothing piles up for later. */
  private deaf() {
    const { ac, core } = this;
    if (ac.state === 'suspended' && !('startRendering' in ac)) return true;
    if (core.lost) { core.lost = false; this.told.fill(-1); this.mixer.silence(); this.reverb.lost(); this.music.lost(); }
    return false;
  }

  /** Solo time stands still in the menu. So does the sound, apart from the score, which steps back. */
  private paused(dt: number) {
    const tick = this.ctx.snapshot?.tick ?? -1;
    if (tick !== this.tick) { this.tick = tick; this.still = 0; if (this.asleep) this.asleep = false; return false; }
    this.still += dt;
    if (this.still < 0.35 || tick < 0) return false;
    if (!this.asleep) { this.asleep = true; this.mixer.silence(0.25); }
    this.music.update(dt);
    return true;
  }

  /** Volume, night mode and mono as the player wants them, how far the rest steps back, and how well he still hears. Said when one of them changes. */
  private readonly told = [-1, -1, -1, -1, -1, -1, -1];
  private master() {
    const { told } = this, volume = curve(settings.volume) * (1 - curtain.quiet), night = settings.night ? 1 : 0, mono = settings.mono ? 1 : 0, duck = this.cues.duck, hearing = Math.round(Math.min(this.fight.hearing, this.under.hearing, Math.max(this.after.hearing, this.cues.speaks ? 0.62 : 0)) * 100) / 100, voices = curve(settings.voices), speaks = this.cues.speaks || this.mixer.now < this.friends.until ? 1 : 0;
    if (told[0] === volume && told[1] === night && told[2] === mono && told[3] === duck && told[4] === hearing && told[5] === voices && told[6] === speaks) return;
    told[0] = volume; told[1] = night; told[2] = mono; told[3] = duck; told[4] = hearing; told[5] = voices; told[6] = speaks;
    this.core.say(OP.set, volume, night, mono, duck, hearing, voices, speaks);
  }

  private settings() {
    const s = settings, fx = curve(s.effects), { trim } = this.mixer;
    // The music slider is balanced so that its default, 0.7, is the intended mix.
    this.music.volume = Math.min(1.7, curve(s.music) / curve(0.7)) * (this.asleep ? 0.5 : 1);
    trim.loud = trim.world = trim.bed = trim.call = trim.hit = trim.ui = trim.ear = fx; trim.voice = trim.line = curve(s.voices);
  }

  reset() { this.mixer.silence(); this.fight.reset(); this.host.reset(); this.voices.reset(); this.players.reset(); this.garage.reset(); this.around.reset(); this.cues.reset(); this.cover.reset(); this.under.reset(); this.film.reset(); this.touch.reset(); this.steel.reset(); this.stunts.reset(); this.mass.reset(); this.tide.reset(); this.picture.reset(); this.calls.reset(); this.tells.reset(); this.siege.reset(); this.riders.reset(); this.solo.reset(); this.friends.reset(); this.after.reset(); this.lungs.reset(); this.music.reset(); }
}
