import { hourAfter, hoursTo } from '../core/hours.ts';
import { WEATHER } from '../render/weather.ts';
import { Falling } from './falling.ts';
import * as THREE from 'three/webgpu';
import type { ClientContext, ClientModule } from '../core/context.ts';
import type { MotionData } from '../characters/army/data.ts';
import { render } from '../render/api.ts';
import { BLACK, BLACKS, GRADES, SUN_TURN } from '../render/grade.ts';
import { environment as shared, frame } from '../render/uniforms.ts';
import { CORE, Hearths } from '../render/fires.ts';
import { notes } from './gl.ts';
import { Bridge } from './bridge.ts';
import { Posts } from './posts.ts';
import { PROPS_PATH } from '../../shared/trunks.ts';
import { LeanBuildings } from './buildings.ts';
import { LeanCrowd } from './crowd.ts';
import { leanFiles } from './files.ts';
import { Ground, type GroundIndex } from './ground.ts';
import { Around, reading, Sight, type Seen } from './eye.ts';
import { EXPOSED, Hours } from './light.ts';
import { turnLate } from './late.ts';
import type { StandIn } from './stand-in.ts';
import { LeanRenderer, type Knobs, type Lamp, type LeanFrame } from './renderer.ts';

/** The lab owns ?film, even when its value is empty. Only ?leanFilm controls tone mapping. */
export function leanKnobs(params: URLSearchParams): Partial<Knobs> {
  const knobs: Partial<Knobs> = {};
  for (const key of ['pixels', 'detail', 'rooms', 'trees', 'cards', 'shadows', 'first', 'near', 'split', 'ahead'] as const) {
    if (params.has(key)) knobs[key] = Number(params.get(key)) as never;
  }
  const film = params.get('leanFilm');
  if (film === '0' || film === '1' || film === '2') knobs.film = Number(film) as Knobs['film'];
  return knobs;
}

/** Colours of the ground by the numbers in the height map, for where there is no picture of it. */
const GROUND = [0xab995e, 0x65723f, 0x75603e, 0xb79c75, 0x67533d, 0x959051, 0xa76443, 0xbcae92, 0x52514e, 0xb7afa2, 0xb7896d, 0x796e68, 0x736454, 0x666563, 0x467972, 0xb8a691].map((c) => new THREE.Color(c).toArray());
/** Milliseconds a picture may take the chip: below the first it grows, above the second it shrinks, to this share of each side at least. */
const CALM = [15, 19.5], LEAST = 0.7;
/** A chip that needs less than so many milliseconds gets a picture of more pixels, up to the last number. An old laptop never gets there, a newer one within seconds. */
const IDLE = 6.5, STEP = 1.7, MOST = 1920 * 1200;
const FAR_BACK = [-1e6, -1e6, -1e6], FAR_ON = [1e6, 1e6, 1e6];
/** An hour without sun, which the eye does not call white. The same in render/index.ts. */
const BLUE = [0.8, 0.96, 1.24];
let renderer: LeanRenderer | null = null;

/** Every army asks for this instead of a crowd of its own. All of them put their men into the same one, because that is what is drawn. */
export async function crowd(_ctx: ClientContext, data: MotionData): Promise<LeanCrowd> { if (renderer!.crowd) return renderer!.crowd; const c = new LeanCrowd(data, renderer!.menInfo); c.room = renderer!.menInfo.vertices + 390_000; c.ends = renderer!.menInfo.indices + 1_300_000; c.most = [renderer!.menInfo.vertices + 800_000, renderer!.menInfo.indices + 2_500_000]; renderer!.setCrowd(c); return c; }

/** Takes the place of `render`, `terrain`, `buildings` and `vegetation`. Everything else runs as always and puts its things into the scene. */
class Lean implements ClientModule {
  readonly name = 'render'; lean!: LeanRenderer; buildings!: LeanBuildings; posts!: Posts; hours!: Hours; private time = 0; private frames = 0; private slow = 0; private readonly lamps: Lamp[] = []; private readonly spots = new Float32Array(1100 * 4); private frame!: LeanFrame; private readonly centre = [0, 0, 0]; private weather = ''; private cuts = 0;
  readonly rows: number[][] = []; /** For the tools. */ readonly notes = notes; private last = 0; private paced = 0; private gaps = 0;
  /**
   * Draws a smaller picture when a fight is more than the chip can do, and goes back when it is over. The chip's own clock decides; a machine
   * without one is judged by how far apart its pictures are, which is twice as far when they are held at 30. `CALM` leaves room, because the processor heats the same few watts.
   */
  private pace(gap: number): void {
    const { lean } = this; this.gaps += gap; if (++this.paced < 24) return; const told = lean.clock.spent > 0, ms = told ? lean.clock.spent / this.paced : this.gaps / this.paced * (this.stand.apart ? 0.4 : 0.8); this.paced = this.gaps = lean.clock.spent = 0; if (this.fixed) { lean.share = this.fixed; return; }
    this.idle = told && lean.share === 1 && ms < IDLE ? this.idle + 1 : 0; if (this.idle > 5 && lean.knobs.pixels < Math.min(MOST, this.window[0] * this.window[1])) { this.idle = 0; lean.knobs.pixels = Math.min(MOST, lean.knobs.pixels * STEP); lean.resize(this.window[0], this.window[1]); }
    const k = Math.sqrt((ms > CALM[1] ? CALM[1] : ms < CALM[0] ? CALM[0] : ms) / Math.max(ms, 0.5)); lean.share = Math.min(1, Math.max(LEAST, lean.share * (1 + (Math.min(k, 1.25) - 1) * (k < 1 ? 0.6 : 0.3))));
  }
  private stand!: StandIn; private fixed = 0; private idle = 0; private window = [1280, 720];

  async init(ctx: ClientContext): Promise<void> {
    const files = leanFiles(ctx.assets), knobs = leanKnobs(ctx.params);
    const lean = this.lean = renderer = new LeanRenderer(ctx.renderer.domElement, knobs), { gl } = lean, height = ctx.level?.world.ground, start = ctx.level?.mission.start ?? [0, 0, 0], none = GROUND[0], around = Array.from({ length: 24 }, (_, i) => height?.heightAt(start[0] + Math.cos(i * 2.4) * (12 + i * 2), start[2] + Math.sin(i * 2.4) * (12 + i * 2), 'terrain') ?? 0).sort((a, b) => a - b); lean.bridge = new Bridge(gl); { const stand = ctx.renderer as unknown as StandIn; stand.ready = (t) => lean.bridge.prepare(t); for (const t of stand.waiting.splice(0)) stand.ready(t); }
    const [index, hours, buildings, props] = await Promise.all([files.json<GroundIndex>('lean/ground/index.json'), Hours.open(files, around[6] ?? start[1]), LeanBuildings.open(gl, ctx), ctx.assets.buffer(PROPS_PATH), lean.load(files, ctx.level?.mission.felled)]);
    this.posts = new Posts(new Float32Array(props));
    const mission = ctx.params.get('mission') ?? ctx.level?.mission.id; if (mission && GRADES[mission.slice(0, 2)]) render.setGrade(mission.slice(0, 2));
    this.fixed = Number(ctx.params.get('share') ?? 0); this.hours = hours; this.buildings = buildings; lean.town = buildings.town; lean.town.changed = (x, z) => lean.dirty(x, z);
    lean.ground = new Ground(gl, files, { height: (x, z) => height?.heightAt(x, z, 'terrain') ?? 0, water: (x, z) => height?.waterLevel(x, z) ?? -1e5, colour: (x, z) => GROUND[height?.materialAt(x, z) ?? 0] ?? none }, index); lean.finish();
    lean.plants.prepareWalks(height);
    this.lean.falling = this.falling; this.frame = { wind: ctx.environment.wind, eye: [0, 0, 0], view: [], world: [], fov: 60, aspect: 1, time: 0, centre: this.centre, light: null as never, skies: ['', ''], skyMix: 0, lamps: this.lamps, spots: this.spots, spotCount: 0, marks: render.decals, panes: [0, 0], rooms: { count: 0, low: new Float32Array(12), scale: new Float32Array(12), rows: new Float32Array(16), gain: [0, 0, 0], data: new Uint16Array(), version: -1, height: 0 }, indoor: 0, dawn: { print: 0, mirror: 1, lens: 0 }, grade: { film: [], tint: [1, 1, 1, 0], pull: [], gain: [1, 1, 1], shadows: [0, 0, 0], highlights: [0, 0, 0], grain: 0 } };
    render.lights.cells = false; const stand = this.stand = ctx.renderer as unknown as StandIn; ctx.draw = () => { const scene = !!ctx.film?.active; if (lean.knobs.ahead) stand.owed = () => { const me = ctx.local, /** A scene that ends between working out and drawing leaves its last picture as it was. */ turn = scene ? undefined : me?.turned?.(), back = me && turn && turnLate(ctx.camera, me.position, me.pitch, turn); this.draw(ctx); back?.(); }; else this.draw(ctx); }; Object.assign(window, { __lean: this }); this.light(ctx, 0, true);
  }
  /** The first pictures upload and compile a lot, so the title card stays until they flow. */
  settled(): boolean { return this.frames > 40 && !this.lean.bridge.pending && this.lean.settled && this.slow === 0; }
  /** The eye, the same as in the full renderer, and what it has to know of the place it is in. */
  readonly eye = new Sight(); readonly around = new Around(); private readings = 0; private shut = 0; private black = BLACK; private readonly at = new THREE.Vector3(); private seen: Seen | null = null;
  /** The hour that is shown: acts set theirs in jumps, and it glides there as in the full renderer. */
  private clock = 8; private bound = 8; private glide = 0;
  private hour(ctx: ClientContext, dt: number, snap: boolean): number {
    const { hour, weather } = ctx.environment; if (hour !== this.bound) { this.bound = hour; this.glide = Math.abs(hoursTo(this.clock, hour)) / ((weather as string) === 'mist' ? 15 : 28); }
    const left = hoursTo(this.clock, hour); return (this.clock = snap || Math.abs(left) > 3 || Math.abs(left) <= this.glide * dt ? hour : hourAfter(this.clock, Math.sign(left) * this.glide * dt));
  }
  private light(ctx: ClientContext, dt: number, snap: boolean): void {
    // In tests the asked-for value wins over the mission's.
    const e = ctx.environment, q = ctx.params, { eye, lean, falling } = this; if (q.has('weather') && q.get('weather')! in WEATHER) e.weather = q.get('weather') as typeof e.weather; if (q.has('hour')) e.hour = Number(q.get('hour'));
    const hour = this.hour(ctx, dt, snap), l = { ...this.hours.update(e.weather, hour, dt, snap, render.weatherSeconds) }, s = l.sunDirection, turn = SUN_TURN[(ctx.level?.mission.id ?? '').slice(0, 2)]; falling.update(ctx, hour, dt, snap, render.weatherSeconds, turn && hour < turn.until && e.weather === 'sunrise' ? turn.sunrise : undefined); const { now } = falling;
    // Every few pictures the chip says how bright the last ones were.
    if (snap) { lean.forget(); this.seen = null; this.readings = 0; this.shut = 40; } if (this.cuts !== render.cuts) { this.cuts = render.cuts; this.shut = 40; lean.hasty = 8; } else if (this.shut > 0) this.shut--;
    if (lean.readings !== this.readings) { this.readings = lean.readings; const { around } = this; this.seen = { nits: 2 ** reading(lean.levels, around.sky, around.within, around.open, eye.outdoors), open: around.open, inside: around.inside, id: this.readings }; }
    eye.update(dt, snap, now, { lux: l.lux, nits: l.nits[0] * 0.21 + l.nits[1] * 0.72 + l.nits[2] * 0.07, up: s[1] }, this.seen, render.lights.nearbyLux, render.probes.holds(ctx.camera.position), falling.flash > 0);
    const { print, room, dark, drama } = eye, grown = 1 + 4 * print; l.exposure = eye.exposure * EXPOSED; l.gains = [l.gains[0] * l.exposure, l.gains[1] * l.exposure]; render.lights.sky = l.lux; render.lights.spared = eye.spared; for (let i = 0; i < 3; i++) render.skyNits[i] = l.nits[i];
    if (falling.flash) { const k = Math.min(30, 2.2 / Math.max(1e-4, l.exposure * (l.skySide[0] + l.skySide[1] + l.skySide[2]) / 3)) * falling.flash; l.skyUp = l.skyUp.map((v, i) => v * (1 + k * [0.8, 0.88, 1][i])); l.skySide = l.skySide.map((v, i) => v * (1 + k * [0.8, 0.88, 1][i])); }
    // Before sunrise the sky lights things more than it is bright itself, and most of all blue. That is how the full renderer keeps a street readable under a dark sky.
    if (print > 0) for (const c of ['skyUp', 'skySide', 'bounce'] as const) l[c] = l[c].map((v, i) => v * (1 + 4 * print * [0.65, 1, 1.45][i]));
    if (this.frame) { this.frame.light = l; this.frame.skies = this.hours.skies; this.frame.skyMix = this.hours.mix; const fill = render.fill ?? THREE.MathUtils.lerp(0.65, 0.34, dark * (1 - 0.6 * eye.indoor)) * (1 - 0.65 * eye.known * eye.indoor); this.frame.dawn = { print, mirror: 1 / grown, lens: fill / Math.PI / eye.exposure }; }
    // The mission's grade, or a scene's, on top of what the hour asks for.
    const g = render.grade, bright = 2 ** g.stops / EXPOSED, contrast = g.contrast * (1 + 0.24 * drama - 0.05 * (1 - now.sun) - 0.1 * (1 - dark) + 0.12 * print), act = BLACKS[(ctx.level?.mission.id ?? '').slice(0, 2) + '/' + (ctx.snapshot?.objective?.id ?? '')] ?? BLACK; this.black += (act - this.black) * (snap ? 1 : 1 - Math.exp(-dt / 2));
    // The light of such an hour was taken in blue. A room takes that back, and a grade may ask for the same blue at another hour.
    const navy = g.navy * (1 - room) * (1 - now.blue), tint = BLUE.map((v, i) => (1 + (v - 1) * navy) * (1 + (1 / l.balance[i] - 1) * now.blue * room));
    if (this.frame) this.frame.grade = { film: [contrast, contrast / (1 + 0.24 * drama), g.saturation * now.saturation, g.vignette], tint: [...tint, navy], pull: [0.3 * drama, drama, 0.24 - 0.16 * drama, 0.2 - 0.07 * drama], gain: [(1 + g.warmth * 0.16) * bright, (1 + g.tint * 0.08) * bright, (1 - g.warmth * 0.18) * bright], shadows: g.shadows.map((v, i) => v - this.black * print * [0.8, 1, 1.4][i]), highlights: g.highlights, grain: g.grain }; l.air = [l.air[0] * g.haze / l.hazed, l.air[1], l.air[2], l.air[3]];
    // By day a lamp in a room is hardly seen from outside. The same numbers as in world/buildings/material.ts, times what the furniture leaves of them.
    if (this.frame) { const night = THREE.MathUtils.smoothstep(Math.abs(e.hour - 12.4), 4.6, 6); this.frame.panes[0] = 0.3 * (150 + (34 - 150) * night); this.frame.panes[1] = 0.3 * (1100 + (42 - 1100) * night); }
    // A few modules ask for these on the processor.
    frame.exposure.value = l.exposure; shared.sunDirection.value.set(s[0], s[1], s[2]); shared.sunColor.value.set(l.sun[0] * Math.PI, l.sun[1] * Math.PI, l.sun[2] * Math.PI); 
  }
  /** The mission's first weather comes with the first snapshot. That is a start and no change, also for somebody who has waited for his friends behind the card for a while. */
  private met = false;
  update(dt: number, ctx: ClientContext): void {
    if (!this.met && ctx.snapshot) { this.met = true; render.snap = true; }
    this.time += dt; this.light(ctx, dt, render.snap || this.frames < 30); render.snap = false; this.weather = ctx.environment.weather; this.buildings.update(dt); this.posts.update(ctx, dt); this.dt = dt; frame.time.value = this.time;
  }
  private dt = 0; private readonly falling = new Falling();
  /** For the tools: what the meter says in nits, what the eye is used to in powers of two, how open the sky is, how much of the picture lies under a roof, and whether that makes it a room. */
  get meter(): number[] { const { seen, eye } = this; return [seen?.nits ?? 0, eye.sight, seen?.open ?? 0, seen?.inside ?? 0, eye.room]; }
  private roofed = false;
  events(events: Parameters<NonNullable<ClientModule['events']>>[0]): void { this.buildings.events(events); }
  reset(broken: Record<number, number[]>): void { this.buildings.reset(broken); render.decals.clear(); render.snap = true; this.lean.crowd?.rows; }
  resize(w: number, h: number): void { const k = Math.min(devicePixelRatio, 2); this.window = [w * k, h * k]; this.lean.resize(w * k, h * k); }

  /** The light that was baked for furnished rooms, from where the full renderer keeps it. */
  private rooms(eye: THREE.Vector3, f: LeanFrame): void {
    const p = render.probes as unknown as { update(eye: THREE.Vector3): void; shown: (object | null)[]; low: { value: THREE.Vector3 }[]; scale: { value: THREE.Vector3 }[]; rows: { value: THREE.Vector4 }[]; sheet: THREE.Data3DTexture; power: { value: number } }, r = f.rooms; p.update(eye); r.count = 0; r.height = 0;
    p.shown.forEach((v, i) => { if (!v) return; const n = r.count++; p.low[i].value.toArray(r.low, n * 3); p.scale[i].value.toArray(r.scale, n * 3); p.rows[i].value.toArray(r.rows, n * 4); r.height = Math.max(r.height, p.rows[i].value.w + p.rows[i].value.y); });
    const k = p.power.value / Math.PI; r.gain = [k * f.light.balance[0], k * f.light.balance[1], k * f.light.balance[2]]; r.data = p.sheet.image.data as unknown as Uint16Array; r.version = p.sheet.version;
  }
  private draw(ctx: ClientContext): void {
    const began = performance.now(), { lean, frame: f, lamps, spots } = this, cam = ctx.camera, { crowd: men } = lean; cam.updateMatrixWorld(); ctx.scene.updateMatrixWorld(); const eye = cam.matrixWorld.elements;
    // Under a roof the eye opens until the room can be read. Out of doors the dark of the hour stays dark.
    this.around.look(ctx, this.shut === 39 || this.frames < 2, (p) => render.probes.holds(p), this.at);
    if (this.frames % 9 === 0) this.roofed = !!ctx.world.raycast([eye[12], eye[13], eye[14]], [0, 1, 0], 9);
    f.indoor += ((this.roofed ? 1 : 0) - f.indoor) * (this.shut > 0 ? 1 : 1 - Math.exp(-this.dt * 3)); f.eye = [eye[12], eye[13], eye[14]]; f.view = cam.matrixWorldInverse.elements; f.world = eye; f.fov = cam.zoom === 1 ? cam.fov : 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) / cam.zoom) * 180 / Math.PI; f.aspect = cam.aspect; f.time = this.time;
    const p = ctx.local?.position; f.centre = p && Math.hypot(p[0] - eye[12], p[2] - eye[14]) < 30 ? p : f.eye;
    // Where the open side of a burning house is. Without it the light of the flames would stand inside the wall and graze it.
    render.lights.hearths.top ??= (x, z) => ctx.world.groundHeight(x, z);
    render.lights.update(cam, this.dt, this.time); lamps.length = 0; const scale = 1 / Math.PI;
    for (const l of render.lights.picked) { if (lamps.length === 8) break; const k = l.power * scale; if (k * f.light.exposure < 0.0004) continue; /** The blue of the hour stays out of a warm lamp. */ const w = f.dawn.print * THREE.MathUtils.smoothstep(l.color.r / Math.max(l.color.b, 1e-5), 1.8, 3.5), b = f.light.balance, by = (i: number, warm: number): number => b[i] + ((b[0] * 0.2126 + b[1] * 0.7152 + b[2] * 0.0722) * warm - b[i]) * w; lamps.push({ at: l.position.toArray(), reach: l.radius, color: [l.color.r * k * by(0, 1.04), l.color.g * k * by(1, 1.055), l.color.b * k * by(2, 0.724)], to: l.direction.toArray(), cone: l.spot ? Math.cos(l.angle) : -2, core: Hearths.takes(l) ? (l.fire * CORE) ** 2 : l.wide ** 2, solid: l.spot ? (1 - Math.cos(Math.min(l.angle, Math.PI))) / 2 : 1, low: l.room?.min.toArray() ?? FAR_BACK, high: l.room?.max.toArray() ?? FAR_ON }); }
    this.rooms(cam.position, f); f.wind = ctx.environment.wind; if (this.falling.active) this.falling.shelter(ctx, f.eye);
    let n = 0; if (men) for (let i = 0; i < men.spotCount && n < 1000; i++) spots.set(men.spots.subarray(i * 4, i * 4 + 4), n++ * 4); for (const s of ctx.snapshot?.players ?? []) { const q = s.id === ctx.transport.playerId && p ? p : s.position; if (s.vehicle === null && s.stance !== 'air') { spots.set([q[0], q[1], q[2], 0.55], n * 4); n++; } } f.spotCount = n;
    // While the title card is up: whatever hangs in the scene, shown or not, and what others have said will come.
    lean.bridge.playing = render.playing; if (!render.playing && this.frames % 15 === 1 && (this.frames < 300 || !ctx.params.has('play'))) lean.bridge.announce([ctx.scene]); if (render.expected.length) lean.bridge.announce(render.expected.splice(0));
    lean.look(f); lean.bridge.gather(ctx.scene, lean.vp, f.eye, lean.seen); lean.draw(f); lean.gl.flush();
    // How long the last pictures took, for the title card and for the knob that keeps a slow machine moving.
    const now = performance.now(), gap = now - this.last; this.last = now; this.frames++; this.pace(Math.min(gap, 200)); if (this.frames > 10) this.slow = gap > 120 ? 6 : Math.max(0, this.slow - 1); this.rows.push([Math.round(now), Math.round(gap * 10) / 10, Math.round((now - began) * 100) / 100, lean.draws, Math.round(lean.triangles), men?.rows ?? 0, lean.bridge.objects]); if (this.rows.length > 40000) this.rows.splice(0, 20000);
  }
}
export function create(): ClientModule { return new Lean(); }
