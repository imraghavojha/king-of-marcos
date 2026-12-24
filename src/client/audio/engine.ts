import type { SimEvent, SurfaceId } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { settings } from '../core/settings.ts';
import { Bank } from './bank.ts';
import { Garage, Players } from './body.ts';
import { Cues } from './cues.ts';
import { Fight } from './fight.ts';
import { Film } from './film.ts';
import { Host, Voices } from './host.ts';
import { createMaster, type Master } from './master.ts';
import { Mass } from './mass.ts';
import { Mixer } from './mixer.ts';
import { Music } from './music.ts';
import { Surroundings } from './place.ts';
import { Reverb, Space } from './space.ts';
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
  'bow.draw', 'crossbow.wind', 'crossbow.loose', 'bow.loose', 'arrow.pass', 'bolt.pass', 'volley.loose', 'volley.pass', 'volley.land', 'player.hurt', 'player.down', 'player.up', 'shell.brass', 'shell.shotgun', 'blast.far', 'blast.grenade', 'blast.firePot', 'land',
  'break.glass', 'break.wood', 'break.masonry', 'break.drywall', 'foot.concrete', 'foot.grass', 'foot.wood', 'foot.dirt', 'mail.move', 'plate.move', 'crowd.fight.small', 'crowd.fight.large'];

/** Everything heard. Works on a live context in the game and on an offline one in tools/audio. */
export class Scene {
  readonly ac: BaseAudioContext;
  readonly ctx: ClientContext;
  readonly bank: Bank;
  readonly space = new Space();
  mixer!: Mixer; music!: Music; reverb!: Reverb; master!: Master; out!: GainNode; hearing!: BiquadFilterNode;
  readonly fight = new Fight(this); readonly host = new Host(this); readonly voices = new Voices(this);
  readonly players = new Players(this); readonly garage = new Garage(this); readonly around = new Surroundings(this); readonly cues = new Cues(this); readonly film = new Film(this); readonly touch = new Touch(this); readonly mass = new Mass(this);
  mission = '';
  /** The library mission starts with a silencer on the pistol. */
  quietGuns = false;
  private tick = -1; private still = 0; private asleep = false; private wait = 0;

  constructor(ac: BaseAudioContext, ctx: ClientContext) { this.ac = ac; this.ctx = ctx; this.bank = new Bank(ac, ctx.assets, ctx.tier); }

  get me() { return this.ctx.transport.playerId; }
  enemies() { return this.host.strength > 0; }

  async open(destination: AudioNode, meter?: (levels: Float32Array) => void) {
    const { ac, ctx } = this;
    await this.bank.open();
    this.master = await createMaster(ac, meter);
    this.out = new GainNode(ac, { gain: 0 });
    // After a blast at your feet the world goes dull for a moment.
    this.hearing = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 22000, Q: 0.2 });
    this.master.output.connect(this.hearing).connect(this.out).connect(destination);
    this.reverb = new Reverb(ac, this.master.world);
    this.mixer = new Mixer(ac, this.bank, this.master, this.reverb.input, ctx.tier);
    this.mixer.muffle = this.space.muffle;
    this.music = new Music(ac, this.bank, this, this.master.music);
    this.mission = ctx.level?.mission.id ?? '';
    this.quietGuns = this.mission.startsWith('12');
    const city = ctx.level?.cityIndex;
    this.space.open(ctx.level?.world ?? null, this.mission, (b) => { const at = city?.buildings[b]; return at && city?.heroes?.[at.source]; });
    this.fight.open();
    this.voices.open();
    this.around.open();
    const guns = ctx.level?.mission.weapons ?? [];
    const first = [...READY, ...(this.quietGuns ? ['gun.suppressed.close'] : []), ...['pistol', ...guns].flatMap((g) => [`gun.${g}.close`, `mech.${g}.rack`, `mech.${g}.magIn`, `mech.${g}.magOut`])];
    for (const place of ['room', 'street', 'open', 'stair']) for (const kind of ['small', 'rifle', 'shotgun']) first.push(`tail.${kind}.${place}`);
    // A scene is timed to the frame, so none of it may still be decoding.
    if (this.mission.startsWith('01')) first.push(...this.bank.ids('film.'));
    first.push(...this.bank.ids('special.'), 'horn.orsola', 'horn.household');
    await this.bank.opening(first.filter((id) => this.bank.has(id)));
    // Shouts are short and must not miss their moment either. They load while the game starts.
    void this.bank.prepare(Object.keys(this.bank.manifest.voice ?? {}).filter((id) => id.startsWith('v:') || id.startsWith('calm:')));
  }

  /** What a boot meets at this spot. */
  readonly ground = (x: number, y: number, z: number): string => {
    const { ctx } = this, w = ctx.level?.world, env = ctx.environment;
    let surface: SurfaceId = 'asphalt', covered = false;
    if (w) {
      const hit = w.boxes.length ? w.ray(x, y + 0.35, z, 0, -1, 0, 0.75) : -1;
      if (hit >= 0) { surface = w.boxes[hit].panel.surface; covered = w.boxes[hit].panel.storey > 0; } else if (w.ground) surface = w.ground.surfaceAt(x, z, y + 0.4);
    }
    const foot = FEET[surface] ?? 'foot.concrete';
    if (covered || foot === 'foot.carpet') return foot;
    if (env.snow > 0.4 && foot !== 'foot.water') return 'foot.snow';
    if (env.wetness > 0.35 || env.weather === 'rain' || env.weather === 'storm') return HARD.has(foot) ? 'foot.wet' : foot === 'foot.dirt' ? 'foot.mud' : foot;
    return foot;
  };
  /** Earth or grass rather than pavement. */
  soft(x: number, z: number) { const s = this.ctx.level?.world.ground?.surfaceAt(x, z); return s === 'grass' || s === 'dirt' || s === 'mud' || s === 'foliage' || s === 'snow'; }

  events(events: SimEvent[]) {
    this.touch.events(events);
    this.fight.events(events);
    for (const e of events) {
      if (e.type === 'line') this.cues.line(e);
      else if (e.type === 'mission' && e.id === this.mission) {
        const goals = this.ctx.level?.mission.objectives;
        if (e.phase === 'restore') this.reset();
        else if (e.phase === 'complete') this.music.won(true);
        else if (goals?.some((o) => o.id === e.phase)) this.music.won(false);
        else if (e.phase.startsWith('director/')) this.music.mood = e.phase.slice(9);
        else this.cues.signal(e.phase, e.at);
      }
    }
  }

  update(dt: number) {
    const { ctx, mixer, space, ac } = this, c = ctx.camera.position, m = ctx.camera.matrixWorld.elements;
    if (!mixer) return;
    this.settings();
    // The ear sits between the camera and the head, so walls behind the camera do not muffle the fight.
    const at = ctx.local?.position, k = at && !this.film.playing ? 0.6 : 0, x = c.x + ((at?.[0] ?? c.x) - c.x) * k, y = c.y + ((at ? at[1] + 1.6 : c.y) - c.y) * k, z = c.z + ((at?.[2] ?? c.z) - c.z) * k;
    mixer.frame(x, y, z, -m[8], -m[9], -m[10]);
    if (this.paused(dt)) return;
    space.update(dt, x, y, z, at?.[1] ?? y);
    this.reverb.set(space.place, ac.currentTime);
    this.fight.update(dt);
    this.touch.update(dt);
    this.host.update(dt);
    this.players.update(dt);
    this.garage.update(dt);
    this.around.update(dt);
    this.cues.update();
    this.master.duck(this.cues.duck);
    this.music.update(dt);
    this.hearing.frequency.setTargetAtTime(22000 * this.fight.hearing ** 3, ac.currentTime, 0.05);
    if ((this.wait -= dt) <= 0) { this.wait = 0.1; mixer.sweep(); }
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

  private shown = '';
  private settings() {
    const s = settings, key = `${s.volume}|${s.music}|${s.effects}|${s.voices}|${s.night}|${s.mono}|${this.asleep}`;
    if (key === this.shown) return;
    this.shown = key;
    const t = this.ac.currentTime, fx = curve(s.effects), { trim } = this.mixer;
    this.out.gain.setTargetAtTime(curve(s.volume), t, 0.04);
    // The music slider is balanced so that its default, 0.7, is the intended mix.
    this.music.volume = Math.min(1.7, curve(s.music) / curve(0.7)) * (this.asleep ? 0.5 : 1);
    trim.loud = trim.world = trim.bed = trim.call = fx; trim.voice = curve(s.voices);
    this.master.night(s.night);
    this.master.mono(s.mono);
  }

  reset() { this.mixer.silence(); this.fight.reset(); this.host.reset(); this.voices.reset(); this.players.reset(); this.garage.reset(); this.around.reset(); this.cues.reset(); this.film.reset(); this.touch.reset(); this.mass.reset(); this.music.reset(); }
}
