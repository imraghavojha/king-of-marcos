import * as THREE from 'three/webgpu';
import type { WeatherId } from '../../shared/types.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import { render, screenTextures, type Stage } from './api.ts';
import { fogOver } from './fog.ts';
import { Gpu, isLit } from './gpu.ts';
import { SceneLighting } from './lighting.ts';
import { createNoises } from './noise.ts';
import { Post } from './post.ts';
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

export function create(): ClientModule {
  let gpu: Gpu, sky: Sky, shadows: Shadows, cover: Cover;
  let screen: Screen | null = null, post: Post | null = null;
  let ctx: ClientContext;
  let scale = 1, slow = 0, quick = 0, time = 0, index = 0, step = 1 / 60;
  const now: Weather = { ...WEATHER.clear };
  let weather: WeatherId = 'clear', flash = 0, nextFlash = 4;
  const forward = new THREE.Vector3(), eye = new THREE.Vector3(), clean = new THREE.Matrix4(), nudge = new THREE.Matrix4();
  const size = new THREE.Vector2();

  /** Follows ctx.environment, which other modules set. */
  const follow = (dt: number): void => {
    const e = ctx.environment;
    weather = e.weather;
    const share = render.snap ? 1 : 1 - Math.exp(-dt * 3 / render.weatherSeconds);
    approach(now, WEATHER[weather], share);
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
    sky.update(e.day, e.hour, now, e.wind, dt);
    if (render.snap) { render.snap = false; post?.reset(); }

    environment.fogDensity.value = now.fog; environment.fogHeight.value = now.fogHeight; environment.fogSky.value = now.fogSky;
    environment.fogBase.value = ctx.world.groundHeight(eye.x, eye.z) || 0;
    environment.hazeDensity.value = 1.1e-5 + 1.4e-5 * now.haze;
    const mean = skyLight[0].value as THREE.Vector3;
    environment.fogColor.value.copy(mean).multiplyScalar(0.282095);

    // Exposure from the light that is really there. The eye in post.ts corrects what this cannot know.
    const up = Math.max(environment.sunDirection.value.y, 0);
    const lux = sky.sunLux * (0.35 + 0.65 * up) + sky.skyLux;
    const lamps = Math.min(render.lights.nearbyLux * 0.35, 60);
    const level = Math.max(lux, lamps, 0.55);
    // Day is shown as day; night stays darker than a camera would make it.
    const dark = THREE.MathUtils.clamp(Math.log10(level / 0.5) / 3.6, 0, 1);
    const stops = now.stops + THREE.MathUtils.lerp(-1.55, 0, dark);
    frame.exposure.value = 0.18 / (level * 0.2 / Math.PI) * 2 ** stops * 0.92;
    post?.setAdaptation(THREE.MathUtils.lerp(0.35, 0.5, dark), THREE.MathUtils.lerp(1.5, 2.4, dark));
    post?.setGrade(render.grade, now.saturation, 0);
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
    post = new Post(gpu, q, screen, size.x, size.y);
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
    const gl = !(ctx.renderer.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend && !ctx.renderer.reversedDepthBuffer;
    f.depth.value.set(p[14], gl ? 2 : 1, gl ? p[10] - 1 : p[10]);
  };

  /** Lowers the resolution when the GPU falls behind and raises it again slowly. */
  const settle = (): void => {
    if (ctx.params.has('res') || ctx.params.get('drs') === '0') { scale = Number(ctx.params.get('scale') ?? 1); return; }
    const q = QUALITY[ctx.tier], ms = gpu.total || (step > 0.0195 ? q.gpuBudgetMs * 1.3 : 0);
    if (!ms) return;
    if (ms > q.gpuBudgetMs) { quick = 0; if (++slow > 5) { scale = Math.max(q.minScale, scale * Math.max(0.86, Math.sqrt(q.gpuBudgetMs * 0.92 / ms))); slow = 0; } }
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
    void sky.draw();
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
      if (params.has('weather') && params.get('weather')! in WEATHER) e.weather = params.get('weather') as WeatherId;
      for (const key of ['hour', 'day', 'wetness', 'snow'] as const) if (params.has(key)) e[key] = Number(params.get(key));
      const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean; parameters: { reversedDepthBuffer?: boolean } };
      if (backend.isWebGPUBackend) {
        // Far buildings need it. Nothing has been drawn yet, so it is still safe to switch.
        (renderer as { reversedDepthBuffer: boolean }).reversedDepthBuffer = true;
        backend.parameters.reversedDepthBuffer = true;
      }
      prepare(ctx.camera);
      renderer.shadowMap.enabled = false;
      gpu = new Gpu(renderer);
      const quality = QUALITY[ctx.tier];
      render.lights.most = quality.maxLights; render.decals.capacity = quality.decals;
      const shapes = await createNoises(gpu);
      shadows = new Shadows(gpu, scene, quality); cover = new Cover(gpu, scene, quality);
      render.sun = shadows; useCover(cover);
      render.staticListener = (box) => { shadows.changed(box); cover.changed(box); };
      sky = new Sky(gpu, shapes, quality);
      renderer.lighting = new SceneLighting({ shadows, cover, probes: render.probes, lights: render.lights });
      // Runs for every material. Opaque ones are handled by the outputs in screen.ts.
      renderer.contextNode = context({
        getOutput: (result: Node, builder: Node) => {
          const { material } = builder;
          if (material.isShadowPassMaterial || material.transparent !== true || builder.renderer.getMRT()) return result;
          const adds = material.blending === THREE.AdditiveBlending || (material.blending === THREE.CustomBlending && material.blendDst === THREE.OneFactor);
          const light = result.rgb.mul(isLit(material) ? frame.exposure : float(1));
          return vec4(fogOver(light, positionWorld, adds ? float(0) : material.premultipliedAlpha ? result.a : float(1)).min(400), result.a);
        },
      });
      if (params.has('mission')) render.setGrade(params.get('mission')!);
      follow(0);
      render.snap = true;
      await sky.draw(true);
      follow(0);
      await sky.draw(true);
      ctx.draw = draw;
      Object.assign(window, { __render: { gpu, render, frame, environment, quality, get scale() { return scale; }, set scale(v: number) { scale = v; }, get screen() { return screen; }, get post() { return post; }, now } });
      if (params.has('stage')) await (await import('./stage.ts')).build(ctx, params.get('stage')!);
    },
    update(dt) { step = dt || 1 / 60; time += dt; frame.timePrevious.value = frame.time.value; frame.time.value = time; },
    resize(width, height) { build(width, height); },
  };
}
