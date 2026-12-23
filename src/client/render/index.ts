import * as THREE from 'three/webgpu';
import type { WeatherId } from '../../shared/types.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import { render, screenTextures, type Stage } from './api.ts';
import { sunDirection } from './astronomy.ts';
import { DecalPass } from './decal-pass.ts';
import { fogOver } from './fog.ts';
import { Gpu, isLit } from './gpu.ts';
import { SceneLighting } from './lighting.ts';
import { createNoises } from './noise.ts';
import { Post } from './post.ts';
import { Precipitation } from './precipitation.ts';
import { QUALITY } from './quality.ts';
import { Screen } from './screen.ts';
import { Cover, Layer, Shadows } from './shadows.ts';
import { Sky } from './sky.ts';
import { useCover } from './surface.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame, skyLight } from './uniforms.ts';
import { WEATHER, approach, type Weather } from './weather.ts';

const { context, vec4, positionWorld, float } = tsl;

const JITTER = Array.from({ length: 16 }, (_, i) => {
  const radical = (n: number, base: number): number => { let f = 1, r = 0; while (n > 0) { f /= base; r += f * (n % base); n = Math.floor(n / base); } return r; };
  return [radical(i + 1, 2) - 0.5, radical(i + 1, 3) - 0.5] as const;
});

/** How bright the average of a picture is shown, for scenes of 0.01, 0.1, 1 ... 10,000 nits. */
const TONE = [0.034, 0.05, 0.078, 0.128, 0.17, 0.2, 0.215];
const tone = (depth: number): number => { const x = THREE.MathUtils.clamp(depth + 2, 0, TONE.length - 1.001), i = Math.floor(x); return THREE.MathUtils.lerp(TONE[i], TONE[i + 1], x - i); };

export function create(): ClientModule {
  let gpu: Gpu, sky: Sky, shadows: Shadows, cover: Cover, marks: DecalPass, falling: Precipitation;
  let screen: Screen | null = null, post: Post | null = null;
  let ctx: ClientContext;
  let scale = 1, slow = 0, quick = 0, time = 0, index = 0, step = 1 / 60;
  const now: Weather = { ...WEATHER.clear }, air: Weather = { ...WEATHER.clear };
  let weather: WeatherId = 'clear', hour = 8, met = false, refill = false, flash = 0, nextFlash = 4;
  /** What the eye is used to, as a power of two in nits. */
  let sight = 10;
  const wrote = { wet: 0, white: 0 };
  let forced: Partial<ClientContext['environment']> | null = null;
  const forward = new THREE.Vector3(), eye = new THREE.Vector3(), clean = new THREE.Matrix4(), nudge = new THREE.Matrix4();
  const size = new THREE.Vector2(), balance = new THREE.Vector3(1, 1, 1), NIGHT = new THREE.Vector3(1, 1, 1);

  /** Follows ctx.environment, which other modules set. */
  const follow = (dt: number): void => {
    const e = ctx.environment;
    // The game sets the hour from every snapshot. In tests the asked-for value wins.
    if (forced) Object.assign(e, forced);
    // The mission's first weather arrives with the first snapshot. That is a start, not a change.
    if (!met && ctx.snapshot) { met = true; if (e.weather !== weather || Math.abs(e.hour - hour) > 0.02) render.snap = refill = true; }
    weather = e.weather; hour = e.hour;
    const share = render.snap ? 1 : 1 - Math.exp(-dt * 3 / render.weatherSeconds);
    approach(now, WEATHER[weather], share);
    // The ground gets wet or white by itself, faster than it dries. Anyone who sets these values takes over.
    if (e.wetness === wrote.wet) e.wetness = wrote.wet = render.snap ? now.wet : wrote.wet + (now.wet - wrote.wet) * Math.min(1, dt / (now.wet > wrote.wet ? 45 : 240));
    if (e.snow === wrote.white) e.snow = wrote.white = render.snap ? now.white : wrote.white + (now.white - wrote.white) * Math.min(1, dt / 120);
    environment.wetness.value = e.wetness; environment.snow.value = e.snow;
    environment.rain.value = now.rain; environment.snowfall.value = now.snow; environment.wind.value.set(...e.wind);
    if (now.lightning > 0.3) {
      nextFlash -= dt;
      if (nextFlash < 0) { flash = 1; nextFlash = 5 + Math.random() * 13; }
    }
    flash = Math.max(0, flash - dt * 2.4);
    // Two strokes close together, like the real thing.
    const beat = flash > 0 ? flash ** 3 + (flash > 0.55 && flash < 0.68 ? 0.7 : 0) : 0;
    environment.flash.value.set(0.8, 0.88, 1, beat * 2600 * now.lightning);
    // Moisture and dust gather when the sun is low, and low sun is what makes them glow. This is most of what a war film looks like.
    const golden = 1 - THREE.MathUtils.smoothstep(Math.abs(sunDirection(e.day, e.hour)[1] - 0.06), 0.05, 0.3), drama = golden * now.sun;
    Object.assign(air, now).haze = now.haze * (1 + 1.7 * drama);
    sky.update(e.day, e.hour, air, e.wind, dt);
    if (render.snap) { sky.forget(); sky.update(e.day, e.hour, air, e.wind, 0); }
    if (render.snap) { render.snap = false; post?.reset(); }

    environment.fogDensity.value = now.fog * (1 + 5.5 * drama); environment.fogHeight.value = now.fogHeight; environment.fogSky.value = now.fogSky;
    environment.fogBase.value = ctx.world.groundHeight(eye.x, eye.z) || 0;
    environment.hazeDensity.value = 1.1e-5 + 1.4e-5 * now.haze;
    const mean = skyLight[0].value as THREE.Vector3;
    environment.fogColor.value.copy(mean).multiplyScalar(0.282095);

    // Exposure from the light that is really there. The eye in post.ts corrects what this cannot know.
    const up = Math.max(environment.sunDirection.value.y, 0);
    const lux = sky.sunLux * (0.35 + 0.65 * up) + sky.skyLux;
    const guess = Math.max(lux, Math.min(render.lights.nearbyLux * 0.35, 60), 0.3) * 0.2 / Math.PI, seen = post?.measured;
    let goal = Math.log2(guess);
    // Outdoors the weather is a steadier guide than whatever happens to be in the middle of the picture.
    if (seen) goal = THREE.MathUtils.lerp(Math.log2(Math.max(seen.nits, 1e-3)), goal, 0.3 * seen.open);
    goal = THREE.MathUtils.clamp(goal, -6.6, 13);
    if (render.snap || (seen && seen.id < 4)) sight = goal;
    else sight += (goal - sight) * (1 - Math.exp(-dt / (goal > sight ? 0.35 : 1)));
    // Bright scenes are shown bright, dim rooms a little dim, and night stays night.
    const depth = sight * Math.LOG10E * Math.LN2, dark = THREE.MathUtils.clamp((depth + 0.8) / 2.6, 0, 1);
    // A low sun is worth seeing against dark ground. Evening everything out would lose it.
    frame.exposure.value = tone(depth) * 2 ** (now.stops * 0.6 - 0.3 * drama) / 2 ** sight;
    // The eye calls the main light white. It does so fully under cloud and only in part at sunset, or sunsets would vanish.
    const main = balance.copy(environment.sunColor.value).multiplyScalar(up).add(sky.skyColor), bright = Math.max(main.x * 0.2126 + main.y * 0.7152 + main.z * 0.0722, 1e-9);
    const trust = THREE.MathUtils.lerp(0.42 - 0.22 * golden, 0.88, 1 - now.sun);
    balance.set(...(['x', 'y', 'z'] as const).map((k) => THREE.MathUtils.clamp(bright / Math.max(main[k], 1e-9), 0.45, 2.2) ** trust) as [number, number, number]);
    if (dark < 0.35) balance.lerp(NIGHT, 1 - dark / 0.35);
    post?.setGrade(render.grade, now.saturation, 1 + 0.24 * drama - 0.05 * (1 - now.sun), balance);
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
    screen?.dispose(); post?.dispose();
    screen = new Screen(gpu, q, w, h, sky, shadows, cover);
    post = new Post(gpu, q, screen, cover, size.x, size.y);
    frame.outputSize.value.copy(size);
    screenTextures.behind.value = screen.behind.texture; screenTextures.far.value = screen.far.texture;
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

  /** Lowers the resolution when the GPU falls behind and raises it again slowly. */
  const settle = (): void => {
    if (ctx.params.has('res') || ctx.params.get('drs') === '0') { scale = Number(ctx.params.get('scale') ?? 1); return; }
    const q = QUALITY[ctx.tier], ms = gpu.total || (step > 0.0195 ? q.gpuBudgetMs * 1.3 : 0);
    if (!ms) return;
    // The GPU slows its clock when it has time to spare, so a long frame only matters once frames are late.
    if (ms > q.gpuBudgetMs && step > 0.0178) { quick = 0; if (++slow > 5) { scale = Math.max(q.minScale, scale * Math.max(0.86, Math.sqrt(q.gpuBudgetMs * 0.92 / ms))); slow = 0; } }
    else if (ms < q.gpuBudgetMs * 0.78) { slow = 0; if (++quick > 45) { scale = Math.min(1, scale + 0.04); quick = 0; } }
    else slow = quick = 0;
  };

  const custom = (stage: Stage, color: THREE.RenderTarget | null, dt: number): void => {
    for (const pass of render.passes) {
      if (pass.stage !== stage) continue;
      gpu.begin(pass.name);
      pass.render({ renderer: ctx.renderer, camera: ctx.camera, color, depth: screen!.depth, dt });
      gpu.end();
    }
  };

  const draw = (): void => {
    const { renderer, scene, camera } = ctx, s = screen, p = post;
    if (!s || !p) return;
    gpu.beginFrame();
    const autoUpdate = scene.matrixWorldAutoUpdate, auto = renderer.autoClear;
    scene.updateMatrixWorld();
    if (!camera.parent) camera.updateMatrixWorld();
    scene.matrixWorldAutoUpdate = false; renderer.autoClear = true;
    scene.background = null; scene.fog = null;
    settle(); place(camera);
    eye.copy(frame.cameraPosition.value); camera.getWorldDirection(forward);
    follow(step);
    render.lights.update(camera, step, time);
    render.probes.update(eye);
    falling.update();
    void sky.draw(refill); refill = false;
    const mask = camera.layers.mask;
    renderer.setMRT(null); renderer.setClearColor(0x000000, 0);
    cover.update(eye);
    shadows.update(eye, forward);
    custom('beforeOpaque', null, step);

    camera.layers.mask = 1 << Layer.dynamic | 1 << Layer.fixed;
    renderer.opaque = true; renderer.transparent = false;
    s.opaque.viewport.set(0, 0, frame.size.value.x, frame.size.value.y);
    render.lights.adopting = true;
    gpu.begin('Scene');
    renderer.setRenderTarget(s.opaque); renderer.setMRT(s.outputs as THREE.MRTNode);
    renderer.render(scene, camera);
    gpu.end();
    renderer.setMRT(null);
    renderer.opaque = true; renderer.transparent = true;
    marks.draw(s, camera);
    custom('afterOpaque', s.opaqueColor, step);
    s.draw();
    if (screenTextures.usesBehind) renderer.copyTextureToTexture(s.lit.texture, s.behind.texture);

    renderer.autoClear = false; renderer.opaque = false;
    s.over.viewport.set(0, 0, frame.size.value.x, frame.size.value.y);
    gpu.begin('Transparent');
    renderer.setRenderTarget(s.over);
    renderer.render(scene, camera);
    gpu.end();
    renderer.opaque = true; renderer.autoClear = true;
    custom('afterTransparent', s.over, step);
    if (ctx.local) {
      const { zoom, aim } = ctx.local, blur = ctx.local.state.vehicle === null ? zoom * 0.55 : 0;
      render.focus.amount = blur;
      if (blur > 0) render.focus.distance += (Math.max(1.5, Math.hypot(aim[0] - eye.x, aim[1] - eye.y, aim[2] - eye.z)) - render.focus.distance) * (1 - Math.exp(-step * 9));
    }
    p.focus.distance.value = render.focus.distance; p.focus.amount.value = render.focus.amount; p.focus.range.value = render.focus.distance * 0.35;
    p.draw(s, step);
    custom('afterTonemap', null, step);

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
      gpu = new Gpu(renderer);
      const quality = QUALITY[ctx.tier];
      render.lights.most = quality.maxLights; render.decals.capacity = quality.decals;
      mark('start');
      const shapes = await createNoises(gpu);
      mark('noise');
      shadows = new Shadows(gpu, scene, quality); cover = new Cover(gpu, scene, quality);
      render.sun = shadows; useCover(cover);
      render.staticListener = (box) => { shadows.changed(box); cover.changed(box); };
      sky = new Sky(gpu, shapes, quality);
      marks = new DecalPass(gpu, render.decals); falling = new Precipitation(scene, cover, quality);
      renderer.lighting = new SceneLighting({ shadows, cover, probes: render.probes, lights: render.lights });
      // Runs for every material. Opaque ones are handled by the outputs in screen.ts.
      renderer.contextNode = context({
        getOutput: (result: Node, builder: Node) => {
          const { material } = builder;
          if (material.userData?.decal) return vec4(result.rgb.mul(frame.exposure).min(400), result.a);
          if (material.isShadowPassMaterial || material.transparent !== true || builder.renderer.getMRT()) return result;
          const adds = material.blending === THREE.AdditiveBlending || (material.blending === THREE.CustomBlending && material.blendDst === THREE.OneFactor);
          const light = result.rgb.mul(isLit(material) ? frame.exposure : float(1));
          return vec4(fogOver(light, positionWorld, adds ? float(0) : material.premultipliedAlpha ? result.a : float(1)).min(400), result.a);
        },
      });
      const mission = ctx.level?.mission.id ?? params.get('mission');
      if (mission) render.setGrade(mission);
      follow(0);
      render.snap = true;
      await sky.draw(true);
      mark('sky once');
      follow(0);
      await sky.draw(true);
      mark('sky twice');
      ctx.draw = draw;
      /** For tests: change the time or weather and wait until the sky has caught up. */
      const jump = async (change: Partial<ClientContext['environment']>): Promise<void> => {
        forced = { ...forced, ...change };
        render.snap = true; follow(0); await sky.draw(true); follow(0); await sky.draw(true); post?.reset();
      };
      Object.assign(window, { __render: { jump, gpu, render, frame, environment, quality, get scale() { return scale; }, set scale(v: number) { scale = v; }, get screen() { return screen; }, get post() { return post; }, get sight() { return sight; }, sky, now } });
      if (params.has('stage')) await (await import('./stage.ts')).build(ctx, params.get('stage')!);
    },
    update(dt) { step = dt || 1 / 60; time += dt; frame.timePrevious.value = frame.time.value; frame.time.value = time; },
    resize(width, height) { build(width, height); },
    reset() {
      render.decals.clear();
      for (const light of render.lights.all) if (light.life !== Infinity) light.remove();
      flash = 0; met = false;
      render.staticChanged(); post?.reset();
    },
  };
}
