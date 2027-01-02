import { lightSlot } from './light-cycle.ts';
import * as THREE from 'three/webgpu';
import type { WeatherId } from '../../shared/types.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import { render, screenTextures, type LocalLight, type Stage } from './api.ts';
import { sunDirection } from './astronomy.ts';
import { DecalPass } from './decal-pass.ts';
import { fogOver } from './fog.ts';
import { depthOnly, filterPasses } from './draw-lists.ts';
import { Gpu, isLit } from './gpu.ts';
import { BLACK, BLACKS, bridgeFire, FIRES, RIFTS, STEADY, SUN_TURN } from './grade.ts';
import { LampShadows } from './lamp-shadows.ts';
import { SceneLighting } from './lighting.ts';
import { createNoises } from './noise.ts';
import { Post } from './post.ts';
import { Precipitation } from './precipitation.ts';
import { PLAIN, QUALITY } from './quality.ts';
import { Screen } from './screen.ts';
import { Cover, Layer, Shadows } from './shadows.ts';
import { Sky } from './sky.ts';
import { Columns } from './smoke.ts';
import { Bodies } from './bodies.ts';
import { useCover } from './surface.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame, skyLight } from './uniforms.ts';
import { Underwater, WaterPass, waterOver } from './under.ts';
import { depthAt } from '../../shared/under.ts';
import { Forge, Parade, sender } from './warm.ts';
import { guardBuffers } from './whole.ts';
import { bolt, struck, WEATHER, approach, weatherAt, type Weather } from './weather.ts';
import { hourAfter, hoursTo } from '../core/hours.ts';
import { dustLeft } from './dust.ts';
import { Flames } from './flames.ts';

const { context, vec4, positionWorld, float } = tsl;

const JITTER = Array.from({ length: 16 }, (_, i) => {
  const radical = (n: number, base: number): number => { let f = 1, r = 0; while (n > 0) { f /= base; r += f * (n % base); n = Math.floor(n / base); } return r; };
  return [radical(i + 1, 2) - 0.5, radical(i + 1, 3) - 0.5] as const;
});

/** How bright the average of a picture is shown, for scenes of 0.01, 0.1, 1 ... 10,000 nits. */
const TONE = [0.056, 0.072, 0.094, 0.132, 0.17, 0.2, 0.215];
/** Strength of a flash of lightning so many seconds after it struck. */
const stroke = (t: number): number => (t < 0.05 ? 1 : Math.exp((0.05 - t) / 0.022)) + (t < 0.15 ? 0 : 0.42 * (t < 0.19 ? 1 : Math.exp((0.19 - t) / 0.05)));
const tone = (depth: number): number => { const x = THREE.MathUtils.clamp(depth + 2, 0, TONE.length - 1.001), i = Math.floor(x); return THREE.MathUtils.lerp(TONE[i], TONE[i + 1], x - i); };

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function create(): ClientModule {
  let gpu: Gpu, sky: Sky, shadows: Shadows, cover: Cover, lamps: LampShadows, columns: Columns, flames: Flames | undefined, marks: DecalPass, falling: Precipitation, bodies: Bodies;
  let screen: Screen | null = null, post: Post | null = null;
  let ctx: ClientContext;
  /** Only in a mission with `under`. */
  let under: Underwater | null = null, waterPass: WaterPass | null = null;
  let parade: Parade, lantern: LocalLight | null = null, quiet = 0, forging = false, beside = true; const forge = new Forge();
  let scale = 1, slow = 0, quick = 0, sinceUp = 100, patience = 1, time = 0, index = 0, step = 1 / 60;
  const now: Weather = { ...WEATHER.clear }, air: Weather = { ...WEATHER.clear };
  let weather: WeatherId = 'clear', room = 0, black = BLACK, mission = '', known = 0, hour = 8, met = false, refill = false, flash = 0, nextFlash = 4, dazzled = 0, asked = bolt.asked, own = 9;
  /** The hour that is shown. In mist it glides to where a mission sets it. */
  let clock = 8, bound = 8, pace = 0;
  /** Seconds for which the clouds are still painted fast, because the hour moves or has just stopped. */
  let gliding = 0, changingUntil = 0;
  /** Height of the ground where the mission starts. Mist lies a little above it. */
  let home: number | null = null;
  /** What the eye is used to, as a power of two in nits. */
  let sight = 10, used = 10, shown = 0;
  const wrote = { wet: 0, white: 0 };
  let smoked = -1;
  let forced: Partial<ClientContext['environment']> | null = null;
  const forward = new THREE.Vector3(), eye = new THREE.Vector3(), clean = new THREE.Matrix4(), nudge = new THREE.Matrix4();
  const size = new THREE.Vector2(), balance = new THREE.Vector3(1, 1, 1), NIGHT = new THREE.Vector3(1, 1, 1), BLUE = new THREE.Vector3(0.8, 0.96, 1.24);

  /** Follows ctx.environment, which other modules set. */
  const follow = (dt: number): void => {
    const e = ctx.environment;
    // The game sets the hour from every snapshot. In tests the asked-for value wins.
    if (forced) Object.assign(e, forced);
    // The mission's first weather arrives with the first snapshot. That is a start, not a change.
    if (!met && ctx.snapshot) { met = true; if (e.weather !== weather || Math.abs(e.hour - hour) > 0.02) render.snap = refill = true; }
    if (render.snap) changingUntil = time + 3;
    else if (weather !== e.weather || hour !== e.hour) changingUntil = time + render.weatherSeconds;
    weather = e.weather; hour = e.hour;
    const cheat = SUN_TURN[(ctx.level?.mission.id ?? '').slice(0, 2)], turn = cheat && hour < cheat.until ? cheat.degrees * Math.PI / 180 : 0;
    sky.rift = RIFTS[(ctx.level?.mission.id ?? '').slice(0, 2)];
    if (turn !== sky.swing) { sky.swing = turn; render.snap = refill = true; }
    // Acts of a mission set the hour in jumps. The sky must not jump, so evening falls within half a minute, and a sunrise in mist takes
    // fifteen seconds. Only the picture does this. More than three hours is a cut: then the sky is refreshed in strips.
    if (hour !== bound) { bound = hour; pace = Math.abs(hoursTo(clock, hour)) / ((weather as string) === 'mist' ? 15 : 28); }
    if (!render.snap && Math.abs(hoursTo(clock, hour)) > 3) render.snap = refill = true;
    if (render.snap) clock = hour;
    else if (clock !== hour) { const left = hoursTo(clock, hour); clock = Math.abs(left) <= pace * dt ? hour : hourAfter(clock, Math.sign(left) * pace * dt); gliding = 3; }
    gliding -= dt;
    const share = render.snap ? 1 : 1 - Math.exp(-dt * 3 / render.weatherSeconds);
    const look = weatherAt(weather, clock);
    approach(now, turn && weather === 'sunrise' ? { ...look, ...cheat.sunrise } : look, share);
    // The ground gets wet or white by itself, faster than it dries. Anyone who sets these values takes over.
    if (e.wetness === wrote.wet) e.wetness = wrote.wet = render.snap ? now.wet : wrote.wet + (now.wet - wrote.wet) * Math.min(1, dt / (now.wet > wrote.wet ? 45 : 240));
    if (e.snow === wrote.white) e.snow = wrote.white = render.snap ? now.white : wrote.white + (now.white - wrote.white) * Math.min(1, dt / 120);
    environment.wetness.value = e.wetness; environment.snow.value = e.snow;
    environment.rain.value = now.rain; environment.snowfall.value = now.snow; environment.wind.value.set(...e.wind);
    own += dt;
    if (asked !== bolt.asked) { asked = bolt.asked; own = flash = 0; nextFlash = Math.max(nextFlash, 6); environment.bolt.value.set(bolt.x * Math.cos(bolt.up), Math.sin(bolt.up), bolt.z * Math.cos(bolt.up), (asked * 7.3) % 40); }
    if (now.lightning > 0.3 && !bolt.kept) {
      nextFlash -= dt;
      if (nextFlash < 0) {
        flash = 1; nextFlash = 5 + Math.random() * 13;
        const a = Math.random() * 6.283, up = 0.3 + Math.random() * 0.25;
        environment.bolt.value.set(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up), Math.random() * 40);
      }
    }
    dazzled = flash > 0 || own < bolt.long ? 0.4 : Math.max(0, dazzled - dt);
    // A hard stroke of three pictures, dark again, then a weaker one that dies away. It lives from its shadows, so it must be over before the eye calls it white.
    const beat = own < bolt.long ? struck(own, bolt.long) : flash > 0 ? stroke((1 - flash) / 2.4) : 0;
    flash = Math.max(0, flash - dt * 2.4);
    // Never so much more than the eye is used to that a dark morning turns white.
    environment.flash.value.set(0.8, 0.88, 1, beat * Math.min(2600, 12 * 2 ** sight) * now.lightning);
    // Moisture and dust gather when the sun is low, and low sun is what makes them glow. This is most of what a war film looks like.
    const golden = 1 - THREE.MathUtils.smoothstep(Math.abs(sunDirection(e.day, clock)[1] - 0.06), 0.05, 0.3), drama = golden * now.sun;
    environment.drama.value = drama;
    Object.assign(air, now).haze = now.haze * (1 + 1.7 * drama);
    sky.update(e.day, clock, air, e.wind, dt);
    if (render.snap) { sky.forget(); sky.update(e.day, clock, air, e.wind, 0); }
    if (render.snap) { render.snap = false; post?.reset(); }

    environment.fogDensity.value = now.fog * (1 + 5.5 * drama) * render.grade.haze; environment.fogHeight.value = now.fogHeight; environment.fogSky.value = now.fogSky;
    environment.roomAir.value = 0.0011 * render.grade.haze;
    environment.indoor.value += ((post?.measured ? THREE.MathUtils.smoothstep(1 - post.measured.open, 0.3, 0.9) : environment.indoor.value) - environment.indoor.value) * (render.snap || (post?.measured?.id ?? 0) < 4 ? 1 : 1 - Math.exp(-dt * 3));
    environment.fogBase.value = ctx.world.groundHeight(eye.x, eye.z) || 0;
    if (now.mist > 1e-4) {
      const start = ctx.level?.mission.start ?? ctx.local?.position;
      // Missions may begin upstairs, and floors and roofs count as ground here. Of many places around the start the lower ones are outdoors.
      if (home === null && start) {
        const around = Array.from({ length: 24 }, (_, i) => ctx.world.groundHeight(start[0] + Math.cos(i * 2.4) * (12 + i * 2), start[2] + Math.sin(i * 2.4) * (12 + i * 2))).filter(Number.isFinite).sort((a, b) => a - b);
        home = around[6] ?? start[1];
      }
      environment.mist.value.set(now.mist * (1 - 0.4 * now.blue), (home ?? environment.fogBase.value) + now.mistTop, 0.4 + 0.2 * Math.max(now.mistTop, 0), 2.6);
    } else environment.mist.value.x = 0;
    environment.hazeDensity.value = 1.1e-5 + 1.4e-5 * now.haze;
    const mean = skyLight[0].value as THREE.Vector3;
    // Before sunrise the mist itself is the light: it hangs under the open sky, brighter than walls and men, who stand in front of it as shapes.
    environment.fogColor.value.copy(mean).multiplyScalar(0.282095 * (1 + 1.5 * now.blue) * (1 - 0.65 * now.blue));

    const whole = 1 / (Math.PI * sky.softShare);
    for (const [i, axis] of (['x', 'y', 'z'] as const).entries()) render.skyNits[i] = sky.skyColor[axis] * whole;
    // Exposure from the light that is really there. The eye in post.ts corrects what this cannot know.
    const up = Math.max(environment.sunDirection.value.y, 0);
    const lux = sky.sunLux * (0.35 + 0.65 * up) + sky.skyLux;
    const guess = Math.max(lux, Math.min(render.lights.nearbyLux * 0.35, 60), 0.3) * 0.2 / Math.PI, seen = post?.measured;
    let goal = Math.log2(guess);
    // Outdoors the weather is a steadier guide than whatever happens to be in the middle of the picture.
    if (seen) goal = THREE.MathUtils.lerp(Math.log2(Math.max(seen.nits, 1e-3)), goal, 0.3 * seen.open);
    // Lamps nearby are only a hint. Where they shine elsewhere, or have just gone out, the picture decides.
    if (seen && lux < 60) goal = Math.min(goal, Math.log2(Math.max(seen.nits, 1e-3)) + 0.7);
    // A black night stays black: outdoors the last few stops are only half made up for.
    if (seen && goal < -4.2) goal += (-4.2 - goal) * 0.5 * seen.open;
    // Before sunrise neither a lamp nor a burning house may make the eye close, or the street gets darker the more light there is in it.
    if (now.blue > 0 && lux > 1) goal = Math.min(goal, THREE.MathUtils.lerp(goal, Math.log2(0.25 * (render.skyNits[0] * 0.21 + render.skyNits[1] * 0.72 + render.skyNits[2] * 0.07)), now.blue * (1 - room)));
    goal = THREE.MathUtils.clamp(goal, -6.6, 13);
    const steady = STEADY[mission.slice(0, 2) + '/' + (ctx.snapshot?.objective?.id ?? '')];
    // What it has been used to lately holds it, a third of a stop below.
    used = !steady || render.snap || (seen && seen.id < 4) ? goal : used + (goal - used) * (1 - Math.exp(-dt / steady));
    goal = Math.max(goal, used - 0.35);
    render.lights.sky = lux;
    if (render.snap || (seen && seen.id < 4)) sight = goal;
    // A film cuts from a dark house to a bright roof. Until the new picture has been measured, the light that falls there is the better guide than the house.
    else if (shown !== render.cuts && ctx.world && ctx.world.groundHeight(eye.x, eye.z) < eye.y && Math.abs(Math.log2(guess) - sight) > 2) sight = used = THREE.MathUtils.clamp(Math.log2(guess), -6.6, 13);
    // An eye does not get used to lightning. If it did, every flash would leave a few seconds of darkness behind.
    else if (dazzled === 0) sight += (goal - sight) * (1 - Math.exp(-dt / (goal > sight ? 0.35 / (1 + Math.max(goal - sight - 1, 0)) : 1)));
    shown = render.cuts;
    // Bright scenes are shown bright, dim rooms a little dim, and night stays night.
    const depth = sight * Math.LOG10E * Math.LN2, dark = THREE.MathUtils.clamp((depth + 0.8) / 2.6, 0, 1);
    // A low sun is worth seeing against dark ground. Evening everything out would lose it.
    // The dark of the hour belongs to the street. In a room with a lamp on, the lamp decides.
    // A room, not merely a roof overhead: there the lamps decide how things look, however early it is outside.
    const under = seen ? THREE.MathUtils.smoothstep(environment.indoor.value, 0.55, 0.95) * THREE.MathUtils.smoothstep(seen.inside, 0.5, 0.8) : room;
    room += (under - room) * (render.snap || (seen && seen.id < 4) ? 1 : 1 - Math.exp(-dt * 2));
    const stops = now.blue > 0 ? now.stops * (1 - 0.36 * now.blue * room) : now.stops;
    // Seen from there the world outside keeps nearly the darkness it has in the street, or every window would be a sheet of light.
    known += (Number(render.probes.holds(eye)) - known) * (render.snap || (seen && seen.id < 4) ? 1 : 1 - Math.exp(-dt * 2));
    render.lights.spared = Math.min(14, 2 ** (Math.max(-now.stops, 0) * 0.95 * now.blue * (1 - room)));
    environment.outdoors.value = 2 ** ((now.stops - stops) * 0.6 * 0.9 * known);
    // Under a closed deck nothing shines, and shown as bright as a sunny day it would only be pale.
    frame.exposure.value = tone(depth) * 2 ** (stops * 0.6 - 0.3 * drama - 0.45 * (1 - now.sun) * dark * (1 - environment.indoor.value)) / 2 ** sight;
    // The eye calls the main light white. It does so fully under cloud and only in part at sunset, or sunsets would vanish.
    const main = balance.copy(environment.sunColor.value).multiplyScalar(up).add(sky.skyColor), bright = Math.max(main.x * 0.2126 + main.y * 0.7152 + main.z * 0.0722, 1e-9);
    // A low sun lights only what faces it. Judged by the shade, which is most of the picture, the air would not look yellow.
    const trust = THREE.MathUtils.lerp(0.42 + 0.33 * golden, 0.88, 1 - now.sun);
    balance.set(...(['x', 'y', 'z'] as const).map((k) => THREE.MathUtils.clamp(bright / Math.max(main[k], 1e-9), 0.45, 2.2) ** trust) as [number, number, number]);
    // Half corrected yellow turns olive. A little less green makes it the peach of a real sunrise.
    balance.y *= 1 - 0.045 * drama;
    if (dark < 0.35) balance.lerp(NIGHT, 1 - dark / 0.35);
    const navy = Math.max(now.blue, render.grade.navy);
    if (navy > 0) balance.lerp(BLUE, navy * (1 - room));
    // In the street before sunrise the picture lives from black shapes against a few lights. Evenly lit fog has no black of its own, so the print makes it.
    const print = now.blue * (1 - room);
    const act = BLACKS[mission.slice(0, 2) + '/' + (ctx.snapshot?.objective?.id ?? '')] ?? BLACK; black += (act - black) * (render.snap ? 1 : 1 - Math.exp(-dt / 2));
    post?.setGrade(render.grade, now.saturation, 1 + 0.24 * drama - 0.05 * (1 - now.sun) - 0.1 * (1 - dark) + 0.12 * print, balance, drama, black * print, navy * (1 - room));
    // By day the light beside the lens would only flatten faces. In the dark it keeps people readable.
    // In a room with baked lamplight it steps back further, or it washes grey over every wall that the lamp leaves dark.
    // Before sunrise a man with the fire behind him would be a hole in the picture. A little more on people alone keeps the folds of a jacket.
    environment.halo.value = 1 + now.blue;
    environment.body.value = 1 + 1.6 * print;
    environment.dawn.value.set(1 + 4 * 0.65 * print, 1 + 4 * print, 1 + 4 * 1.45 * print);
    environment.fill.value = render.fill ?? THREE.MathUtils.lerp(0.65, 0.34, dark * (1 - 0.6 * environment.indoor.value)) * (1 - 0.65 * known * environment.indoor.value);
  };

  const build = (width: number, height: number): void => {
    const q = QUALITY[ctx.tier];
    const fixed = ctx.params.get('res')?.split('x').map(Number);
    const ratio = Math.min(devicePixelRatio, Math.sqrt(q.outputPixels / (width * height)));
    ctx.renderer.setPixelRatio(fixed ? 1 : ratio);
    ctx.renderer.getDrawingBufferSize(size);
    const share = Math.min(1, Math.sqrt(q.internalPixels / (size.x * size.y)));
    const even = (v: number): number => Math.max(64, Math.ceil(v / 8) * 8);
    const w = fixed ? even(fixed[0]) : even(size.x * share), h = fixed ? even(fixed[1]) : even(size.y * share);
    if (screen && screen.width === w && screen.height === h && post && frame.outputSize.value.equals(size)) return;
    screen?.dispose(); post?.dispose(); waterPass?.dispose();
    screen = new Screen(gpu, q, w, h, sky, shadows, cover, render.probes, bodies);
    post = new Post(gpu, q, screen, cover, render.probes, size.x, size.y);
    if (under) waterPass = new WaterPass(gpu, q, screen, sky, shadows);
    frame.outputSize.value.copy(size);
    render.dust.resize(w, h);
    screenTextures.behind.value = screen.behind.texture; screenTextures.far.value = screen.far.texture; screenTextures.sharp.value = screen.sharp.texture;
  };

  /** three.js would do this during the first draw, after the projection has been saved to be put back, and far things would then cover near ones. */
  const prepare = (camera: THREE.PerspectiveCamera): void => {
    const { coordinateSystem, reversedDepthBuffer } = ctx.renderer;
    if (camera.coordinateSystem === coordinateSystem && camera.reversedDepth === reversedDepthBuffer) return;
    camera.coordinateSystem = coordinateSystem;
    (camera as unknown as { _reversedDepth: boolean })._reversedDepth = reversedDepthBuffer;
    camera.updateProjectionMatrix();
  };

  const place = (camera: THREE.PerspectiveCamera): void => {
    prepare(camera);
    const f = frame, s = screen!;
    f.previousViewProjection.value.copy(f.viewProjection.value);
    f.view.value.copy(camera.matrixWorldInverse); f.cameraWorld.value.copy(camera.matrixWorld);
    f.cameraPosition.value.setFromMatrixPosition(camera.matrixWorld);
    f.viewProjection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (index === 0) f.previousViewProjection.value.copy(f.viewProjection.value);
    const w = Math.max(64, Math.round(s.width * scale / 8) * 8), h = Math.max(64, Math.round(s.height * scale / 8) * 8);
    f.size.value.set(w, h); f.scale.value.set(w / s.width, h / s.height);
    const [x, y] = ctx.params.has('nojitter') ? [0, 0] : JITTER[index % JITTER.length];
    f.jitter.value.set(x, y);
    clean.copy(camera.projectionMatrix);
    camera.projectionMatrix.premultiply(nudge.makeTranslation(-2 * x / w, 2 * y / h, 0));
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const p = camera.projectionMatrix.elements;
    f.lens.value.set(p[0], p[5], p[8], p[9]);
    const gl = !gpu.webgpu && !ctx.renderer.reversedDepthBuffer;
    f.depth.value.set(p[14], gl ? 2 : 1, gl ? p[10] - 1 : p[10]);
  };

  /**
   * Lowers the resolution when the GPU falls behind and raises it again. A GPU with time to spare slows its clock until a frame just
   * fits, so its own time says little while frames arrive in time. Going up is therefore a trial: if frames come late soon after, the
   * step is taken back and the next trial waits longer.
   */
  const settle = (): void => {
    if (ctx.params.has('res') || ctx.params.get('drs') === '0') { scale = Number(ctx.params.get('scale') ?? 1); return; }
    const q = QUALITY[ctx.tier], late = step > 0.0195, ms = gpu.total || (late ? q.gpuBudgetMs * 1.3 : 0);
    sinceUp += step;
    if (late && ms > q.gpuBudgetMs) {
      quick = 0;
      if (++slow > 5) {
        slow = 0;
        if (sinceUp < 3) patience = Math.min(patience * 2, 40);
        scale = Math.max(q.minScale, scale * Math.max(0.86, Math.sqrt(q.gpuBudgetMs * 0.92 / ms)));
      }
      return;
    }
    slow = 0;
    if (late || scale >= 1) { if (scale >= 1 && sinceUp > 20) patience = 1; quick = 0; return; }
    quick += step;
    if (quick > (ms > 0 && ms < q.gpuBudgetMs * 0.78 ? 0.5 : patience)) { quick = 0; sinceUp = 0; scale = Math.min(1, scale + 0.05); }
  };


  let lake = -1e4, lakeOf: unknown = null;
  /** How high the water stands that the lens is in, over, or was over last. Ground below that is the bed of a lake, also when it is seen from a jetty. */
  const lakeAt = ({ x, y, z }: THREE.Vector3): number => {
    const world = ctx.level?.world;
    if (world !== lakeOf) { lakeOf = world; lake = -1e4; }
    if (!world || !under) return -1e4;
    const level = y + depthAt(world, x, y, z);
    if (Number.isFinite(level)) lake = level;
    return under.deep || Math.abs(y - lake) < 25 ? lake : -1e4;
  };
  let cuts = 0;
  const custom = (stage: Stage, color: THREE.RenderTarget | null, dt: number): void => {
    for (const pass of render.passes) {
      if (pass.stage !== stage) continue;
      gpu.begin(pass.name);
      pass.render({ renderer: ctx.renderer, camera: ctx.camera, color, depth: screen!.depth, dt });
      gpu.end();
    }
  };

  /**
   * One frame. If something in it fails, only that frame is lost: the camera, the layers and the clock go back to how they were, and the
   * lamp that lights the stand-ins goes out. Left burning next to the lens it blinds the eye and turns the whole picture white and black.
   */
  const draw = (): void => {
    const { renderer, scene, camera } = ctx;
    if (!screen || !post) return;
    const mask = camera.layers.mask, autoUpdate = scene.matrixWorldAutoUpdate, auto = renderer.autoClear, over = scene.overrideMaterial, each = renderer.getRenderObjectFunction();
    clean.copy(camera.projectionMatrix);
    try { paint(); } catch (error) {
      parade.leave(); lantern?.remove(); lantern = null; shadows.always = false;
      camera.layers.mask = mask; camera.projectionMatrix.copy(clean); camera.projectionMatrixInverse.copy(clean).invert();
      scene.matrixWorldAutoUpdate = autoUpdate; renderer.autoClear = auto; renderer.opaque = renderer.transparent = true;
      // A shadow pass that failed would leave its own material on everything.
      scene.overrideMaterial = over; renderer.setRenderObjectFunction(each as Parameters<typeof renderer.setRenderObjectFunction>[0]);
      renderer.setMRT(null); renderer.setRenderTarget(null);
      gpu.dropFrame();
      throw error;
    }
  };

  let overList: ReturnType<typeof filterPasses>;
  let lightFrame = 0;
  const paint = (): void => {
    const { renderer, scene, camera } = ctx, s = screen, p = post;
    if (!s || !p) return;
    gpu.beginFrame();
    const autoUpdate = scene.matrixWorldAutoUpdate, auto = renderer.autoClear;
    scene.updateMatrixWorld();
    if (!camera.parent) camera.updateMatrixWorld();
    scene.matrixWorldAutoUpdate = false; renderer.autoClear = true;
    scene.background = null; scene.fog = null;
    settle(); place(camera);
    if (render.expected.length) for (const thing of render.expected.splice(0)) parade.scan(thing);
    const parading = parade.enter();
    // The title card says when it opens. Tests have none, so there it ends after four quiet seconds.
    if (parade.active && (render.playing || (parading || forge.pending ? (quiet = 0) : ++quiet) > 240)) { parade.active = false; forge.end(); if (beside) forge.meanwhile(renderer); }
    // The last program is there: what was drawn without it, and may be kept, is drawn again.
    if (forge.pending) forging = true; else if (forging) { forging = false; shadows.changed(); cover.changed(undefined, true); render.snap = true; p.reset(); }
    // Nothing kept may show them, and every pass has to run, also those this moment has no use for.
    // The lantern is there for its shadow map only. It is strong, to be picked, and black, so that no picture taken meanwhile shows it.
    if (parading) { shadows.changed(); cover.changed(undefined, true); shadows.always = true; if (parade.active) lantern ??= render.lights.add({ position: [0, 0, 0], color: 0x000000, candela: 1e7, radius: 6, shadow: true }); }
    lantern?.set({ position: [camera.matrixWorld.elements[12], camera.matrixWorld.elements[13] + 1, camera.matrixWorld.elements[14]] });
    if (cuts !== render.cuts) { cuts = render.cuts; p.cut(); frame.previousViewProjection.value.copy(frame.viewProjection.value); }
    eye.copy(frame.cameraPosition.value); camera.getWorldDirection(forward);
    follow(step);
    // Up to where the player stands, leaves and cloth may not block the view.
    const me = ctx.local?.position, back = me ? Math.hypot(me[0] - eye.x, me[1] + 1.4 - eye.y, me[2] - eye.z) : 1.6;
    environment.lens.value.set(0.3, THREE.MathUtils.clamp(back + 0.9, 0.7, 4.5));
    render.lights.hearths.top ??= (x, z) => ctx.world.groundHeight(x, z);
    render.lights.update(camera, step, time);
    render.flames = !!flames; flames?.update(render.lights.all, ctx.level?.world ?? null, render.decals, eye, time, render.snap, camera);
    render.probes.update(eye, renderer);
    falling.update();
    under?.update(ctx, step); environment.bed.value = lakeAt(ctx.camera.position); if (under?.deep) falling.active = false;
    if (smoked !== render.smokeVersion) { smoked = render.smokeVersion; columns.set(render.smoke); }
    const slot = gpu.webgpu && ctx.tier === 'high' && !parading && !refill && gliding <= 0
      ? lightSlot(lightFrame++, time >= changingUntil && now.gust <= 0.35 && !now.lightning && dazzled === 0) : undefined;
    void sky.draw(false, gliding > 0, refill, slot); refill = false;
    const mask = camera.layers.mask;
    renderer.setMRT(null); renderer.setClearColor(0x000000, 0);
    cover.update(eye);
    const told = ctx.snapshot;
    bodies.update(eye, render.crowd ?? told?.soldiers ?? null, told?.players ?? [], told?.vehicles ?? [], ctx.local?.position ?? null, ctx.local?.state.id ?? -1);
    depthOnly(renderer, () => {
      shadows.update(eye, forward, slot);
      lamps.update(render.lights.picked, eye, forward, 2 ** sight * Math.PI / 0.2);
    });
    render.lights.upload();
    custom('beforeOpaque', null, step);

    camera.layers.mask = 1 << Layer.dynamic | 1 << Layer.fixed | 1 << Layer.settled;
    renderer.opaque = true; renderer.transparent = false;
    s.opaque.viewport.set(0, 0, frame.size.value.x, frame.size.value.y);
    render.lights.adopting = true;
    gpu.begin('Scene');
    renderer.setRenderTarget(s.opaque); renderer.setMRT(s.outputs as THREE.MRTNode);
    overList.opaque(renderer, scene, camera, gpu.webgpu && !parading && !render.passes.some(p => p.stage === 'afterOpaque'));
    gpu.end();
    renderer.setMRT(null);
    renderer.opaque = true; renderer.transparent = true;
    marks.draw(s, camera);
    custom('afterOpaque', s.opaqueColor, step);
    s.draw();
    if (under) waterPass?.draw(gpu, s, under.active || parading);
    if (flames?.shown || render.sharp) s.drawSharp();
    if (screenTextures.usesBehind) s.copyBehind();
    const dusty = render.dust.draw(gpu, camera, flames?.farthest ?? Infinity, parading);
    const changed = flames?.dusty(dusty) ?? false;

    renderer.autoClear = false; renderer.opaque = false;
    s.over.viewport.set(0, 0, frame.size.value.x, frame.size.value.y);
    gpu.begin('Transparent');
    renderer.setRenderTarget(s.over);
    overList.transparent(renderer, scene, camera, changed);
    gpu.end();
    const warmWeather = index === 0 && (ctx.preroll || (!ctx.params.has('play') && !ctx.params.has('only')));
    p.falling.value = falling.active && !warmWeather ? 1 : 0;
    if (warmWeather) for (const child of falling.scene.children) child.visible = true;
    if (falling.active || warmWeather) {
      s.air.viewport.set(0, 0, frame.size.value.x, frame.size.value.y);
      gpu.begin('Rain and snow');
      renderer.autoClear = true;
      renderer.setRenderTarget(s.air);
      renderer.render(falling.scene, camera);
      gpu.end();
    }
    renderer.opaque = true; renderer.autoClear = true;
    custom('afterTransparent', s.over, step);
    if (ctx.local) {
      const { zoom, aim } = ctx.local, blur = ctx.local.state.vehicle === null ? zoom * 0.45 : 0;
      render.focus.amount = blur;
      if (blur > 0) render.focus.distance += (Math.max(9, Math.hypot(aim[0] - eye.x, aim[1] - eye.y, aim[2] - eye.z)) - render.focus.distance) * (1 - Math.exp(-step * 9));
    }
    // Nothing smears while aiming, and nothing up to a little behind the player ever does.
    const near = me ? Math.hypot(me[0] - eye.x, me[1] + 1 - eye.y, me[2] - eye.z) + (ctx.local!.state.vehicle === null ? 1 : 2.5) : 2;
    p.blur.near.value = near; p.blur.amount = render.motionBlur && !calm.matches ? Math.max(0, 1 - (ctx.local?.zoom ?? 0) * 4, render.shock * 2.6) : 0;
    render.shock = render.shock > 0.03 ? render.shock * Math.exp(-step * 14) : 0;
    p.focus.distance.value = render.focus.distance; p.focus.amount.value = render.focus.amount; p.focus.range.value = render.focus.distance * 0.35;
    p.focus.near.value = render.lens ? 1 : 0; p.focus.spread.value = render.lens?.spread ?? 1;
    if (render.lens) { p.focus.distance.value = render.lens.distance; p.focus.range.value = render.lens.range; p.focus.amount.value = 1; }
    if (parading) { p.focus.amount.value = Math.max(p.focus.amount.value as number, 0.02); p.blur.amount = Math.max(p.blur.amount, 0.03); }
    p.swift.value = render.sharp ? 0.17 : 0;
    p.draw(s, step);
    custom('afterTonemap', null, step);
    if (parading) { parade.leave(); if (!parade.waiting) { shadows.changed(); cover.changed(undefined, true); shadows.always = false; lantern?.remove(); lantern = null; if (parade.active) { render.snap = true; p.reset(); } } }

    camera.layers.mask = mask;
    camera.projectionMatrix.copy(clean); camera.projectionMatrixInverse.copy(clean).invert();
    scene.matrixWorldAutoUpdate = autoUpdate; renderer.autoClear = auto;
    gpu.endFrame();
    index++;
    frame.index.value = index;
  };

  return {
    name: 'render',
    async init(context0) {
      ctx = context0;
      const { renderer, scene, params, environment: e } = ctx;
      const asked: Partial<ClientContext['environment']> = {};
      if (params.has('weather') && params.get('weather')! in WEATHER) asked.weather = params.get('weather') as WeatherId;
      for (const key of ['hour', 'day', 'wetness', 'snow'] as const) if (params.has(key)) asked[key] = Number(params.get(key));
      if (Object.keys(asked).length) forced = asked;
      const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean; parameters: { reversedDepthBuffer?: boolean } };
      if (backend.isWebGPUBackend) {
        // Far buildings need it. Nothing has been drawn yet, so it is still safe to switch.
        (renderer as { reversedDepthBuffer: boolean }).reversedDepthBuffer = true;
        backend.parameters.reversedDepthBuffer = true;
      }
      const mark = (step: string): void => { if (params.has('trace')) console.info(`render: ${step} at ${performance.now().toFixed(0)} ms`); };
      prepare(ctx.camera);
      if (ctx.level && !params.has('day')) e.day = (362 + (ctx.level.mission.day ?? 0)) % 365 + 1;
      renderer.shadowMap.enabled = false;
      overList = filterPasses(renderer, scene, ctx.camera, () => screen);
      gpu = new Gpu(renderer);
      const quality = QUALITY[ctx.tier];
      for (const name of params.get('plain')?.split(',') ?? []) PLAIN.add(name);
      render.lights.most = quality.maxLights; render.decals.capacity = quality.decals;
      render.decals.panel = (building, id) => {
        const world = ctx.level?.world, base = world?.panelBase(building);
        if (base === undefined) return;
        const box = world?.boxes[base + id];
        return box?.b === building ? box.panel : undefined;
      };
      mark('start');
      const shapes = render.shapes = await createNoises(gpu);
      mark('noise');
      shadows = new Shadows(gpu, scene, quality); cover = new Cover(gpu, scene, quality); bodies = new Bodies(quality.aoSlices > 1); lamps = new LampShadows(gpu, scene, quality);
      render.sun = shadows; render.lampShadow = lamps; useCover(cover);
      render.staticListener = (box, casts) => { cover.changed(box); if (casts) { shadows.changed(box); lamps.changed(box); } };
      sky = new Sky(gpu, shapes, quality);
      marks = new DecalPass(gpu, render.decals); columns = new Columns(scene, shapes, quality.columnSteps); if (ctx.tier !== 'low') flames = new Flames(scene, shapes, quality.columnSteps, render.lights); falling = new Precipitation(cover, quality);
      if (ctx.level?.mission.under?.length) under = new Underwater(scene, ctx.level.mission.id);
      renderer.lighting = new SceneLighting({ shadows, cover, probes: render.probes, lights: render.lights, lamps });
      // Runs for every material. Opaque ones are handled by the outputs in screen.ts.
      renderer.contextNode = context({
        getOutput: (result: Node, builder: Node) => {
          const { material } = builder;
          if (material.userData?.decal) return vec4(result.rgb.mul(frame.exposure).min(400), result.a);
          if (material.userData?.ownFog) return result;
          if (material.isShadowPassMaterial || material.transparent !== true || builder.renderer.getMRT()) return result;
          const adds = material.blending === THREE.AdditiveBlending || (material.blending === THREE.CustomBlending && material.blendDst === THREE.OneFactor);
          // Drawn after the dust, so it has to be told what hangs before it: sparks, torches, the glass of lamps. The black smoke of a fire asks for it.
          const { renderOrder } = builder.object, left = (renderOrder > 20 && renderOrder < 40) || material.userData?.inDust ? dustLeft().toConst() : null;
          if (left) result = adds ? vec4(result.rgb.mul(left), result.a) : material.premultipliedAlpha ? result.mul(left) : vec4(result.rgb, result.a.mul(left));
          const light = result.rgb.mul(isLit(material) ? frame.exposure : float(1));
          const over = adds ? float(0) : material.premultipliedAlpha ? result.a : float(1);
          if (under) { const wet = waterOver(light, positionWorld, over, result.a); return vec4(wet.rgb.min(400), wet.a); }
          return vec4(fogOver(light, positionWorld, over).min(400), result.a);
        },
      });
      mission = ctx.level?.mission.id ?? params.get('mission') ?? '';
      if (mission) render.setGrade(mission);
      const fires = FIRES[mission.slice(0, 2)], start = ctx.level?.mission.start;
      if (fires && start) {
        // Around the bearing of the sun when the mission begins, because smoke looks best with the light behind it.
        const first = ctx.level!.mission.setup?.find((a) => 'weather' in a) as { hour?: number } | undefined, sun = sunDirection(e.day, first?.hour ?? e.hour), bearing = Math.atan2(sun[0], -sun[2]);
        const columns = fires.map(([turn, away, width, height, soot], i) => {
          const a = bearing + turn * Math.PI / 180, x = start[0] + Math.sin(a) * away, z = start[2] - Math.cos(a) * away;
          return { position: [x, (ctx.world.groundHeight(x, z) || start[1]) - 4, z] as [number, number, number], width, height, soot, seed: i * 0.37 + 0.1 };
        });
        render.setSmoke(mission.startsWith('01-') ? [bridgeFire, ...columns] : columns);
      }
      follow(0);
      render.snap = true;
      await sky.draw(true);
      mark('sky once');
      follow(0);
      await sky.draw(true);
      mark('sky twice');
      parade = new Parade(scene);
      parade.send = sender(renderer);
      guardBuffers(renderer, (params.has('lab') || params.has('film')) && !params.has('timing'));
      // Only where a title card hides the picture until everything is there. Tests look at once.
      if (ctx.preroll || (!params.has('play') && !params.has('only'))) forge.start(renderer);
      // A picture of one thing for a test has to have it.
      beside = !params.has('only');
      ctx.draw = draw;
      /** For tests: change the time or weather and wait until the sky has caught up. */
      const jump = async (change: Partial<ClientContext['environment']>): Promise<void> => {
        forced = { ...forced, ...change };
        render.snap = true; follow(0); await sky.draw(true); follow(0); await sky.draw(true); post?.reset();
      };
      Object.assign(window, { __render: { jump, gpu, render, frame, environment, quality, parade, forge, get scale() { return scale; }, set scale(v: number) { scale = v; }, get screen() { return screen; }, get cover() { return cover; }, get post() { return post; }, get sight() { return sight; }, sky, now } });
      if (params.has('stage')) await (await import('./stage.ts')).build(ctx, params.get('stage')!);
    },
    get settled() { return !!parade && !parade.waiting && !forge.pending && quiet > 8 && gpu.lag < 300; },
    update(dt) { step = dt || 1 / 60; time += dt; frame.timePrevious.value = frame.time.value; frame.time.value = time; },
    resize(width, height) { build(width, height); },
    events(events) { under?.events(events); },
    reset() {
      render.decals.clear();
      for (const light of render.lights.all) if (light.life !== Infinity) light.remove();
      flash = 0; met = false;
      render.staticChanged(); post?.reset(); under?.reset();
    },
  };
}
