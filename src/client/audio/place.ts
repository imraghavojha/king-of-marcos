import type { Scene } from './engine.ts';
import { FLAT, OPEN } from './mixer.ts';
import type { Nature } from './picture.ts';
import { ROOMS } from './space.ts';

const RAIN: Record<string, number> = { rain: -2, storm: 3 };
// The motel yard, the net, and the bus in front of Tower Hall. A scene can
// outlast its objective, and the bus scene only starts once it has ended.
const WET_ENDS: Record<string, string> = { '02-toll-road': 'motel', '03-dine-in': 'home', '13-bus-loop': '' };

/** Weather, rooms, water, birds and the hum of the city. */
export class Surroundings {
  private readonly scene: Scene;
  private wait = 0;
  private waveAt = -100;
  private thunderAt = 6; private gustAt = 8; private birdAt = 5; private trainAt = 70; private dropAt = 0;
  private water: [number, number, number, number] | null = null;
  private look = 0;
  /** Set by mission cues. */
  floodlights = false;
  neon: [number, number, number] | null = null;
  constructor(scene: Scene) { this.scene = scene; }
  flood(phase: string) {
    const now = this.scene.mixer.now;
    if (phase === 'dam/breaks') { this.waveAt = now; this.thunderAt = now + 35; }
    // A random thunderclap must not steal one of the two thunder channels
    // from a visible flash. Leave the final rumble alone as it recedes.
    if (phase.startsWith('storm/strikes/') || phase === 'storm/last') {
      this.thunderAt = Math.max(this.thunderAt, now + 15);
      if (phase === 'storm/strikes/0') this.scene.mixer.cut('thunder.', 0.26);
    }
    if (phase === 'wave/takes' || phase === 'wave/after' || phase === 'storm/last') this.waveAt = -100;
  }
  reset() { this.waveAt = -100; this.floodlights = false; this.neon = this.sign(); }
  /** The pylon outside the taco place hums until someone shoots it. */
  private sign() { const areas = this.scene.ctx.level?.mission.areas, at = this.scene.mission.startsWith('03') ? areas?.sign ?? areas?.pylon ?? areas?.bell : undefined; return at ? at.center : null; }
  open() { this.neon = this.sign(); }

  private rain(db: number) {
    const { ctx, space, mixer } = this.scene, inside = space.indoors, out = 1 - inside;
    const rain = ctx.environment.weather === 'storm' ? 'rain.heavy' : ROOMS[space.place].tail === 'open' ? 'rain.open' : 'rain.street';
    if (out > 0.03) mixer.hold('rain', rain, 0, 0, 0, db + 20 * Math.log10(out), FLAT);
    if (inside > 0.03) mixer.hold('rainIn', 'rain.inside', 0, 0, 0, db + 20 * Math.log10(inside), FLAT);
  }

  update(dt: number) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.1;
    const { film, ctx, mixer, space, fight, mission } = this.scene, env = ctx.environment, now = mixer.now, inside = space.indoors, out = 1 - inside;
    if (film.clear) {
      // Between cues keep the same air as gameplay, even outside. Crossfade at
      // doorways without restarting either loop. Leave the pause after the dogs alone.
      if (!film.still && out > 0.03) mixer.hold('air', 'tone.outside', 0, 0, 0, film.tone + 10 * Math.log10(out), FLAT);
      if (inside > 0.03) mixer.hold('tone', space.tone, 0, 0, 0, film.tone + 10 * Math.log10(inside), FLAT, space.pitch);
      // Keep the weather under the close shots, without random thunder over a line.
      if (!film.still && env.weather in RAIN && mission in WET_ENDS && (!this.scene.act || this.scene.act === WET_ENDS[mission])) {
        this.rain(RAIN[env.weather] + film.tone);
      }
      // The camera is down in the rain with the turtle. Keep the same loop under the
      // opening shots and hand it to the normal weather mix when the player takes over.
      if (film.playing && !film.still && mission === '07-high-water' && this.scene.act === 'rain' && env.weather === 'storm') {
        mixer.hold('rain', 'rain.heavy', 0, 0, 0, -15, FLAT);
      }
      return;
    }
    const hour = env.hour, night = hour < 6.2 || hour > 18.7, wet = env.weather in RAIN, wind = Math.hypot(env.wind[0], env.wind[2]);
    // Fighting pushes the scenery back, as attention does.
    const { picture, after } = this.scene, calm = -5 * fight.heat + picture.back, may = (kind: Nature) => picture.nature(kind);
    const bed = (key: string, id: string, share: number, db: number) => { if (share > 0.03) mixer.hold(key, id, 0, 0, 0, db + calm + 20 * Math.log10(share), FLAT); };
    if (wet) {
      const db = RAIN[env.weather] - (mission.startsWith('07') ? 5 : 0);
      this.rain(db + calm);
      if (space.width < 7) bed('rainWin', 'rain.window', inside * 0.8, db - 3);
      if (now > this.thunderAt) {
        const close = env.weather === 'storm' && Math.random() < 0.3;
        this.thunderAt = now + (env.weather === 'storm' ? 14 : 50) + Math.random() * 40;
        mixer.play(close ? 'thunder.close' : 'thunder.far', 0, 0, 0, -8 * inside - (close ? 0 : 2), FLAT);
      }
    } else if (env.weather === 'lightSnow') bed('snow', 'snow.air', out, 0);
    const high = mission.startsWith('09') || (mission.startsWith('16') && mixer.ear.y > 25);
    const w = may('wind');
    if (w !== null) bed('wind', high ? 'wind.high' : 'wind.light', Math.max(0.12, out), Math.min(4, wind * 1.6 - 5) + (env.weather === 'storm' ? 4 : 0) + w);
    if (inside > 0.5 && wind > 1.5) bed('gap', 'wind.gap', inside, -6);
    if (now > this.gustAt) { this.gustAt = now + 14 + Math.random() * 26; const g = may('gust'); if (out > 0.4 && g !== null) mixer.play('wind.gust', 0, 0, 0, (high ? 2 : -6) + g + picture.back, FLAT); }
    if (inside > 0.03) mixer.hold('tone', space.tone, 0, 0, 0, calm + film.tone + 20 * Math.log10(inside), FLAT, space.pitch);
    const a = may('air');
    if (a !== null) bed('air', 'tone.outside', out, -1 + a);
    if (!wet && !this.scene.enemies()) {
      const c = may('crickets'), b = may('birds');
      if (night) { if (c !== null && after.crickets) bed('crickets', 'night.crickets', out, (env.weather === 'lightSnow' ? -12 : -3) + c); }
      else if (b !== null && after.birds) bed('birds', hour < 8.5 ? 'birds.dawn' : 'birds.day', out, (env.weather === 'fog' ? -7 : 0) + b);
      if (now > this.birdAt && may('caller') !== null && after.birds) {
        this.birdAt = now + 18 + Math.random() * 45;
        const a = Math.random() * 6.3, e = mixer.ear;
        mixer.play(night ? 'owl' : 'crow', e.x + Math.cos(a) * 45, e.y + 9, e.z + Math.sin(a) * 45);
      }
      // The line through town still runs, far off and only when nothing else happens.
      if (now > this.trainAt && may('train') !== null) { this.trainAt = now + 240 + Math.random() * 200; mixer.play('train.horn', mixer.ear.x + 420, mixer.ear.y, mixer.ear.z + 260, 3, OPEN); }
    }
    const wave = now - this.waveAt;
    if (wave >= 0 && wave < 10 && !ctx.local?.state.under && ctx.local?.state.stunt?.kind !== 'swept' && ctx.local?.state.stunt?.kind !== 'borne') {
      const e = mixer.ear, distance = 17 - wave * 0.85;
      mixer.hold('wave:rear', 'flood.growl', e.x - e.fx * distance, e.y, e.z - e.fz * distance, -10 + wave * 0.7, OPEN, 0.88 + wave * 0.018);
    }
    this.river();
    this.fires();
    // A wet tunnel says how long it is with every drop.
    if (space.place === 'tunnel' && now > this.dropAt) { if (this.dropAt) { const a = Math.random() * 6.283, d = 3 + Math.random() * 11, e = mixer.ear; mixer.play('drop.well', e.x + Math.cos(a) * d, e.y - 1.4, e.z + Math.sin(a) * d, 0, OPEN); } this.dropAt = now + 0.9 + Math.random() * 3.4; }
    if (this.floodlights) mixer.hold('lights', 'lights.stadium', mixer.ear.x, mixer.ear.y + 24, mixer.ear.z - 30, -4, OPEN);
    if (this.neon) mixer.hold('neon', 'neon', ...this.neon);
  }

  /** The nearest open water, found with a slow spiral of samples. */
  private river() {
    const { ctx, mixer, mission } = this.scene, ground = ctx.level?.world.ground, e = mixer.ear;
    if (!ground) return;
    for (let k = 0; k < 6; k++) {
      const i = (this.look = (this.look + 1) % 96), r = 4 + (i >> 4) * 13, a = (i & 15) * 0.3927 + (i >> 4), x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r;
      const y = ground.waterLevel(x, z);
      if (Number.isFinite(y) && y > ground.terrainHeight(x, z) + 0.15) { const d = Math.hypot(x - e.x, y - e.y, z - e.z); if (!this.water || d < mixer.distance(this.water[0], this.water[1], this.water[2])) this.water = [x, y, z, d]; }
    }
    if (!this.water) return;
    const [x, y, z] = this.water, d = mixer.distance(x, y, z);
    if (d > 85) { this.water = null; return; }
    const flood = ctx.snapshot?.flood?.crest ?? 0;
    mixer.hold('water', flood > 0.4 ? 'torrent' : mission.startsWith('05') ? 'lake' : ctx.environment.weather === 'storm' ? 'river.fast' : 'river', x, y, z, Math.min(3, flood * 2), OPEN);
  }

  private fires() {
    const { ctx, mixer } = this.scene, fires = ctx.snapshot?.fires;
    if (!fires?.length) return;
    let near = 0;
    for (const f of fires) { if (near > 2) break; if (mixer.distance(...f.position) < 40) mixer.hold(FIRE[near++], f.radius > 2.5 ? 'fire.large' : 'fire.small', ...f.position); }
  }
}
const FIRE = ['fire:0', 'fire:1', 'fire:2'];
