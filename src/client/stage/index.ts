import { rainSheet } from './rain-glass.ts';
import { propPose } from './prop-pose.ts';
import { part } from '../core/held.ts';
import { PropShadows } from './prop-shadows.ts';
import { supperFrame } from '../core/supper.ts';
import * as T from 'three/webgpu';
import type { ClientModule, ClientContext } from '../core/context.ts';
import type { SimEvent } from '../../shared/types.ts';
import { drawn } from '../core/leaves.ts';
import { render, type LocalLight } from '../render/api.ts';
import { vehicles } from '../vehicles/api.ts';
import { beamPose, shoulderPose, hornPose, slungPose } from './carry.ts';
import { Canopy } from './canopy.ts';
import { loadTransport, transport } from './transport.ts';
import { piece } from './kit.ts';
import { ladder, models } from './props.ts';
import { spring } from './spring.ts';
import { crossing } from './crossing.ts';
import { business } from './business.ts';
import { effects } from './effects.ts';
import { street } from './street.ts';
import { supplies } from './supplies.ts';
import { arena } from './arena.ts';
import { river } from './river.ts';
import { workshops } from './workshops.ts';
import { build, isThing } from './things/index.ts';
import { city } from '../world/buildings/api.ts';
import { pens, planks } from './pens.ts';
import { Takes } from './takes.ts';
import { Falls } from './falls.ts';
import * as small from './small.ts';
import { dayShaft, foamFront, foamRing, poolWake, roofMap, sprite, wetWalls } from './sprites.ts';
import { bore, crest, gush, gushes, sparse } from './flood.ts';
import { Shock } from './shock.ts';
import { Arrivals, type Sees } from './arrivals.ts';
import { solidRay } from '../core/aim.ts';
import { Sift } from './sift.ts';
import { around } from './folk/mind.ts';
import { Siege } from './siege/index.ts';
import { Stand } from './stand.ts';
import { Boxes } from './seats.ts';
import { HostLamps } from './host-lamps.ts';
import { LooseHorses } from './missions/11-horses.ts';
import { Herd } from './herd.ts';
import { material } from './bowl/kit.ts';
import { rough } from './missions/toll-kit.ts';
import { stageHorse } from '../characters/army/index.ts';
import { freed } from './missions/04-horse.ts';
import { tied } from '../../../content/missions/02-toll-road/camp.ts';
import { performer, roles, wardrobe } from './people.ts';
import { Torch } from './torch.ts';
import { Timeline, type Note } from './score.ts';
import { quills } from './quills.ts';
import { frame } from '../render/uniforms.ts';
import { WayLight } from './way-light.ts';
import { common } from './common.ts';
import { Company } from './company.ts';
import { Heaving } from './heave.ts';
import { Aside, withFades } from './aside.ts';
import { locate, publish, Speaking } from './lines.ts';
import { Venues } from './venues.ts';
import { loadScore } from './missions.ts';
import type { combatFor } from '../combat/index.ts';
import { Blocking } from './film/blocking.ts';
import { close, ENDS, Film, SCENES, Moments, MOMENTS, Gaze, Morning, SETS, WALKS, Walks, worth, Touch, HOLDS, heard, quiet, watcher } from './film/index.ts';
export { onStageCut, onStageLine, onStageSound, type Sound, type Speech } from './lines.ts';
const catalogue = { ...models, ...supplies, ...street, ...effects, ...business, ...crossing, ...arena, ...river, ...workshops };
/** Cloth and wood of mission 2. Made when the first of it is drawn. */
let weave: ReturnType<typeof material> | undefined;
const spot = new T.Vector3(), ray: [number, number, number] = [0, 0, 0];
/** Is any of a man who stands there in this picture, and nothing solid before him? */
const seen = (ctx: ClientContext): Sees => ([x, y, z]) => {
  const { camera } = ctx, { position: o } = camera;
  for (const up of [1.6, 1.05, 0.5]) {
    ray[0] = x - o.x; ray[1] = y + up - o.y; ray[2] = z - o.z;
    const far = Math.hypot(...ray);
    spot.set(x, y + up, z).project(camera);
    if (Math.abs(spot.x) > 1.06 || Math.abs(spot.y) > 1.06 || spot.z > 1 || spot.z < -1) continue;
    for (let k = 0; k < 3; k++) ray[k] /= far;
    if (solidRay(ctx.level!.world, [o.x, o.y, o.z], ray, far, true) > far - 0.35) return true;
  }
  return false;
};
interface Item {
  signature: string;
  rigid?: boolean;
  seen: number;
  offset?: number;
  object?: T.Object3D;
  light?: LocalLight;
  actor?: ReturnType<typeof performer>;
}
function drop(item: Item) {
  item.object?.removeFromParent();
  item.light?.remove();
  item.actor?.mesh.skeleton.dispose();
}
function make(n: Note, signature: string): Item {
  if (n.model === 'spring') return { signature, seen: 0, object: spring(n.key === 'otherSide') };
  if (n.model === 'bore' || n.model === 'crest' || n.model === 'gush') return { signature, seen: 0, object: n.model === 'bore' ? bore() : n.model === 'crest' ? crest() : gush() };
  if (n.model === 'surge') return { signature, seen: 0, object: foamFront() };
  if (n.model === 'poolWake') return { signature, seen: 0, object: poolWake() };
  if (n.model === 'foamRing') return { signature, seen: 0, object: foamRing(1.9, 1.7) };
  if (n.model === 'dayShaft') return { signature, seen: 0, object: dayShaft() };
  if (n.model === 'roofMap' || n.model === 'lidMap') return { signature, seen: 0, object: roofMap(n.model === 'lidMap') };
  if (n.model === 'rainGlass' || n.model === 'rainEdge' || n.model === 'rainSill') return { signature, seen: 0, object: rainSheet(n.model) };
  if (n.model === 'wetWalls') return { signature, seen: 0, object: wetWalls() };
  if (n.model === 'torchFire' || n.model === 'flame' || n.model === 'steam' || n.model === 'fume' || n.model === 'spume' || n.model === 'silt') return { signature, seen: 0, object: sprite(n.model) };
  if (isThing(n.model)) return { signature, seen: 0, object: build(n.model) };
  if (n.model === 'sedan') return { signature, seen: 0, object: transport(n.model) };
  if (n.model === 'light')
    return {
      signature,
      seen: 0,
      light: render.lights.add({ position: n.position, candela: n.cd!, radius: n.radius!, color: n.color }),
    };
  if (n.model === 'actor') {
    const actor = performer(n.role!);
    let seed = 0;
    for (const c of n.key) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
    return { signature, seen: 0, actor, offset: (seed % 19) * 0.23, object: actor.mesh };
  }
  const real = small.build(n.model, n.key);
  if (real) return { signature, seen: 0, object: real, rigid: true };
  const object =
    n.model === 'ladder' ? piece(signature, (p) => ladder(p, n.height!, n.rails)) : piece(n.model, catalogue[n.model as keyof typeof catalogue]);
  if (rough.has(n.model)) object.material = weave ??= material();
  return { signature, seen: 0, object, rigid: true };
}

/** `film` starts a scene by name, for tests and recordings. */
export function create(): ClientModule & { film(id: string): void } {
  const falls = new Falls(), low = (o?: T.Object3D) => { const g = (o as T.Mesh | undefined)?.geometry; if (!g) return 0; if (!g.boundingBox) g.computeBoundingBox(); return -g.boundingBox!.min.y; };
  const takes = new Takes(), extent = new T.Box3(), span = new T.Vector3();
  const drawnOf = (o?: T.Object3D) => { if (!o) return; extent.setFromObject(o); return { long: Math.max(...extent.getSize(span).toArray()), middle: extent.getCenter(span).toArray() as [number, number, number] }; };
  const group = new T.Group(),
    items = new Map<string, Item>(),
    timeline = new Timeline(),
    torch = new Torch(),
    company = new Company(),
    shock = new Shock(),
    arrivals = new Arrivals(),
    sift = new Sift(),
    heaving = new Heaving(),
    stand = new Stand(),
    boxes = new Boxes(),
    aside = new Aside(),
    shadows = new PropShadows(),
    siege = new Siege(),
    canopy = new Canopy(),
    wayLight = new WayLight(),
    venues = new Venues(),
    blocking = new Blocking(),
    film = new Film(),
    moments = new Moments(),
    touch = new Touch(),
    gaze = new Gaze(),
    walks = new Walks();
  let lamps: HostLamps | null = null;
  let horses: Herd | null = null;
  const loose = new LooseHorses(), shown = new Set<number>();
  function resetLoose(ctx?: ClientContext) {
    loose.reset();
    if (ctx) {
      for (const id of shown) stageHorse(ctx, 400 + id, null);
      shown.clear();
    }
  }
  let libraryBanner: import('./missions/12-banner.ts').LibraryBanner | undefined;
  let morning: Morning | null = null,
    signals: string[] = [],
    brought = false,
    filmed = -99;
  let asked: string | null = null;
  /** With friends the room says which film runs. The one this page has seen, by its first tick, and whether it is seen to its end or skipped. */
  let filmSeen = -1, watching = false;
  let ignite: ((at: Note['position'], size: number, seed: number) => void) | undefined;
  let weapon: import('./score.ts').Frame['weapon'];
  let grains: (() => NonNullable<ReturnType<typeof combatFor>>['fx'] | undefined) | undefined;
  const speech = new Map<string, number>(),
    speaking = new Speaking();
  let soldierPose: typeof import('../characters/army/index.ts').soldierPose | undefined, leaving: typeof import('../characters/army/index.ts').leaving | undefined;
  const holdDoor = (id: number, door: string) => vehicles.car(id)?.opens(door, 0.15);
  let openTrunk: number | undefined;
  let hatch = 'trunk';
  function trunk(id?: number, door = 'trunk') {
    if (openTrunk === id && hatch === door) return;
    if (openTrunk !== undefined) vehicles.openDoor(openTrunk, hatch, false);
    openTrunk = id;
    hatch = door;
    if (id !== undefined) vehicles.openDoor(id, hatch, true);
  }
  let pending: SimEvent[] = [],
    serial = 0,
    /** Milliseconds this picture has spent on making props. */
    making = 0,
    ready = false,
    army = false;
  function reset(broken: Record<number, number[]> = {}, ctx?: ClientContext) {
    company.reset(ctx);
    resetLoose(ctx);
    stand.reset();
    boxes.reset();
    siege.reset();
    timeline.reset(); takes.reset(); falls.reset();
    torch.reset();
    shock.reset();
    arrivals.reset();
    blocking.reset();
    sift.reset();
    venues.reset(broken);
    if (libraryBanner) libraryBanner.mesh.visible = false;
    canopy.reset();
    render.fill = null;
    trunk();
    asked = null;
    // After a cut line it goes on where the others are, but nobody sees twice what he has skipped.
    if (watching) { filmSeen = -1; watching = false; }
    signals = [];
    filmed = -99;
    moments.reset();
    touch.reset();
    gaze.reset();
    walks.reset();
    if (ctx) film.reset(ctx);
    pending = [];
    speech.clear();
    speaking.reset();
    publish(null);
    // What stands there before and after stays: making it all again in one frame is a standstill. Whatever is not wanted any more goes with the next update.
    for (const [key, i] of items)
      if (i.actor) {
        drop(i);
        items.delete(key);
      }
  }
  function present(n: Note, ctx: ClientContext, time: number) {
    const eye = ctx.camera.position,
      [x, y, z] = n.position;
    // The combat effects own fire. It burns for as long as somebody keeps asking for it.
    if (n.model === 'blaze') {
      if ((eye.x - x) ** 2 + (eye.z - z) ** 2 < 170 ** 2) ignite?.(n.position, n.size ?? 1, n.key.length * 131 + n.key.charCodeAt(n.key.length - 1));
      return;
    }
    if (n.model === 'glare') {
      const fx = grains?.();
      if (fx) fx[n.role === 'hearth' ? 'hearth' : 'glare'] = n.size ?? 1;
      return;
    }
    const range =
      n.far ??
      // Thirty-eight metres of falling steel is seen from the other end of the field.
      (n.model === 'lampMast' || n.model === 'lampStump'
        ? 260
        : // What burns or stands at the other end of the Quad, and the sky over Old Main.
          n.key.startsWith('far/')
        ? 330
        : n.model === 'light'
        ? (n.key.startsWith('rake') ? 102 : 68) + (n.radius ?? 0)
        : n.model === 'actor' && ctx.tier === 'low'
          ? 38
          : 76);
    if ((eye.x - x) ** 2 + (eye.z - z) ** 2 + (eye.y - y) ** 2 > range * range || (n.model === 'actor' && !ready))
      return;
    // Dust and sparks as well: every grain flies by itself.
    if (n.model === 'dust' || n.model === 'sparks') {
      const fx = grains?.();
      if (fx && n.model === 'sparks') sift.spit(n.key, n.position, n.size ?? 1, time, fx.particles, ctx);
      else if (fx) sift.fall(n.key, n.position, n.size ?? 1, n.yaw, time, fx.particles, ctx, fx.haze);
      return;
    }
    // With a file that arrives in the middle of play the older drawing is changed for the model.
    // The surge rolls up and dies down by scaling the same mesh every frame.
    const signature = n.model + (n.role ?? '') + (n.model === 'surge' ? '' : n.height ?? '') + (small.has(n.model) ? '*' : '');
    let item = items.get(n.key);
    if (item?.light) item.light.shadow = n.shadow;
    if (!item || item.signature !== signature) {
      // A whole room of props at once would hold up the picture. In a scene of a film nothing may come in late.
      if (making > 6 && render.playing && !film.active) {
        if (item) item.seen = serial;
        return;
      }
      const from = performance.now();
      if (item) { shadows.drop(item.object); drop(item); }
      item = make(n, signature);
      making += performance.now() - from;
      items.set(n.key, item);
      if (item.object) {
        item.object.name = 'stage/' + n.key;
        group.add(item.object);
      }
    }
    item.seen = serial;
    if (item.light) item.light.set({ position: n.position, candela: n.cd, color: n.color, radius: n.radius, ...(n.dir && { direction: n.dir, angle: n.angle ?? 0.5, softness: 0.85 }) });
    const obj = item.object;
    if (!obj) return;
    if (n.model === 'flag') obj.visible = (x - eye.x) ** 2 + (z - eye.z) ** 2 > 2.4 ** 2 || Math.abs(eye.y - y) > 3.62;
    if (item.rigid) {
      if (n.carrier === undefined && !n.ground && !n.clear) {
        propPose(obj, n);
        if (obj.userData.shape) small.fit(obj, n.model, Math.hypot(eye.x - x, eye.y - y, eye.z - z));
        return;
      }
      // A carried prop may return to the stage under the same key.
      obj.matrixAutoUpdate = true;
    }
    obj.position.set(x, y, z);
    if (n.clear) obj.visible = (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 > n.clear ** 2;
    // Survey heights on the open road may sit below the current terrain pack.
    if (ctx.level && n.ground) obj.position.y = ctx.level.world.thingFloor(x, y, z);
    obj.rotation.set(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ');
    if (n.carrier !== undefined) {
      const carrier = ctx.snapshot?.players.find((p) => p.id === n.carrier);
      if (carrier) if (n.raised) hornPose(ctx, carrier, obj, n.rises ? { k: 1 - n.rises.k, hand: { position: n.rises.from } } : n.raised); else (n.hugged ? beamPose : n.slung ? slungPose : shoulderPose)(ctx, carrier, obj);
      if (n.rises && !n.raised) { const { from, k } = n.rises, t = k * k * (3 - 2 * k); obj.position.set(from[0] + (obj.position.x - from[0]) * t, from[1] + (obj.position.y - from[1]) * t, from[2] + (obj.position.z - from[2]) * t); }
    }
    if (!item.actor) {
      obj.scale.setScalar(n.size ?? 1);
      if (n.model === 'surge') obj.scale.y = n.height ?? 1;
      if (n.model === 'gush') gushes(obj, n.position, n.yaw, n.size ?? 1, n.height ?? n.size ?? 1, (X, Z, Y) => ctx.level?.world.groundHeight(X, Z, Y) ?? Y - 1);
      if (n.model === 'torchFire' && n.height !== undefined) obj.scale.y = n.height;
      small.fit(obj, n.model, Math.hypot(eye.x - x, eye.y - y, eye.z - z));
    }
    else item.actor.mesh.castShadow = ctx.tier !== 'low' || (eye.x - x) ** 2 + (eye.z - z) ** 2 < 18 * 18;
    item.actor?.animate(
      n.pose ?? 'wait',
      time + (item.offset ?? 0),
      (speech.get(n.key) ?? 0) > time,
      n.carrier !== undefined,
      n.fall,
    );
  }
  let score: Awaited<ReturnType<typeof loadScore>> = null;
  return {
    name: 'stage',
    settled: () => heaving.settled,
    film(id) {
      asked = id;
    },
    async init(ctx) {
      if (!ctx.level) return;
      void import('../combat/index.ts').then(({ combatFor }) => {
        ignite = (at, size, seed) => combatFor(ctx)?.fx.ignite(at, size, 0.4, seed);
        grains = () => combatFor(ctx)?.fx;
        weapon = (id) => combatFor(ctx)?.rigs.get(id)?.root;
      });
      army = !!ctx.scene.getObjectByName('Army') || !!ctx.scene.getObjectByName('Army hair');
      if (army) ({ soldierPose, leaving } = await import('../characters/army/index.ts'));
      score = await loadScore(ctx.level.mission.id);
      film.init(ctx);
      heaving.init(ctx);
      film.me = ctx.transport?.playerId ?? 0;
      film.touch = touch;
      film.gaze = gaze;
      film.walks = walks;
      for (const id of SETS[ctx.level.mission.id] ?? []) film.build(SCENES[id], ctx);
      if (ENDS[ctx.level.mission.id]) film.build(ENDS[ctx.level.mission.id], ctx);
      if (ctx.level.mission.id === '01-quiet-hours') {
        morning = new Morning(ctx);
        touch.holds = HOLDS;
      }
      if (ctx.level.mission.id === '16-first-day') lamps = new HostLamps(ctx);
      if (ctx.level.mission.id === '15-open-gym') horses = new Herd();
      asked = ctx.params.get('film');
      group.name = 'Stage';
      ctx.scene.add(group);
      const day = Number(ctx.level.mission.id.slice(0, 2));
      const car = day === 1 || day === 2 ? 'sedan' : null;
      // What a mission puts down stands in no scene until its moment comes. One of each kind is shown behind the title card, or its shader is written in that moment.
      const props = [piece('latch', models.latch), build('backpack')].flatMap((m) =>
        [true, false].map((casts) => {
          const one = m.clone();
          one.castShadow = casts;
          return one as T.Object3D;
        }),
      );
      // The roadside canvas uses a different material from the other
      // stage props. First seeing a tent from the truck must not compile it.
      if (day === 2 || day === 11) {
        const tent = piece('tollTentA', catalogue.tollTentA);
        tent.material = weave ??= material();
        props.push(tent);
      }
      const effects = (['torchFire', 'flame', 'steam', 'fume', 'spume', 'silt'] as const).map(sprite);
      const early = withFades(props, effects, !!ctx.level.mission.acts?.some((act) => act.big));
      // These four shapes come into range together on the way out of
      // the bowl. Building their curved straps there stalls three frames.
      if (day === 4) early.push(build('saddleGirth'), build('saddlePeg'), build('workSaddle'), build('workSaddleDark'));
      if (day === 13) early.push(rainSheet('rainGlass'), rainSheet('rainEdge'), rainSheet('rainSill'));
      if (day === 15 && ctx.tier !== 'low') early.push(poolWake());
      // The wreck is a big thing: made in the moment it sinks, it stops the picture for half a second.
      if (day === 5) early.push(spring(true), spring(false), build('glassWreck'), build('deepBack'), build('knockedTiles'), build('longBack'), foamFront(), foamRing(1.9, 1.7), dayShaft(), wetWalls(), roofMap(false), roofMap(true));
      if (day === 7) { sparse(ctx.tier === 'low'); early.push(bore(), crest(), gush()); }
      if (day === 12) {
        const { LibraryBanner } = await import('./missions/12-banner.ts');
        libraryBanner = new LibraryBanner();
        group.add(libraryBanner.mesh);
        early.push(libraryBanner.mesh);
      }
      // What flies when the gate goes: in that second nothing may be made or sent.
      if (day === 16) early.push(build('wallStake'), build('wallStakeHalf'), build('gateBoard'), build('gateSplinter'), build('fireJar'));
      render.prepare(...early);
      const things = small.load(ctx);
      await Promise.all([
        // On a first visit play does not wait for them.
        ctx.assets?.afterStart ? null : things,
        car &&
          loadTransport(ctx.assets, car)
            .then(() => render.prepare(transport(car)!))
            .catch((e) => console.warn('Stage transport', e)),
        wardrobe()
          .then(() => {
            ready = true;
            // Actors walk in on cue. Every face brings its own expressions and with them its own shader, so one of each is shown early.
            for (const role of roles) render.prepare(performer(role).mesh);
          })
          .catch((e) => console.warn('Stage wardrobe', e)),
        company.init(ctx).catch((e) => console.warn('Stage actors', e)),
        stand.init(ctx).catch((e) => console.warn('Stage stand', e)),
        Promise.resolve().then(() => siege.init(ctx)).catch((e) => console.warn('Stage siege', e)),
        venues.init(ctx).catch((e) => console.warn('Stage venue', e)),
      ]);
    },
    reset,
    events(events, ctx) {
      part('scene events', () => film.events(events, ctx));
      part('company events', () => company.events(events));
      part('shock events', () => shock.events(events)); takes.events(events);
      part('heaving events', () => heaving.events(events, ctx));
      part('siege events', () => siege.events(events, ctx));
      if (ctx.level?.mission.structures) part('walls of the mission', () => planks(events, ctx.level!.mission.structures ?? [], (specs, seed, push) => city.rubble(specs, seed, [...push])));
      for (const e of events) {
        if (e.type === 'brought' && e.player === ctx.local?.state.id) brought = true;
        if (e.type === 'mission' && e.id === ctx.level?.mission.id) {
          if (e.phase === 'restore') { resetLoose(ctx); timeline.reset(); takes.reset(); falls.reset(); torch.reset(); arrivals.reset(); }
          if (e.phase.startsWith('film/') && !ctx.transport.watches) asked = e.phase.slice(5);
          if (e.phase === 'complete') close(film, e.id, ctx);
          if (e.phase.startsWith('moment/')) signals.push(e.phase.slice(7));
          pending.push(e);
        } else if (e.type === 'line' || e.type === 'panelBreak' || e.type === 'collapse') pending.push(e);
      }
    },
    update(dt, ctx) {
      if (!ctx.level || !ctx.snapshot) return;
      const runs = ctx.snapshot.film;
      if (runs && ctx.local && runs.at !== filmSeen) {
        filmSeen = runs.at;
        watching = !!SCENES[runs.id] && film.play(SCENES[runs.id], ctx, runs.at);
        ctx.transport.watches?.(watching);
      } else if (watching && !film.holds) { watching = false; ctx.transport.watches?.(false); }
      if (asked && ctx.local && SCENES[asked]) {
        film.play(SCENES[asked], ctx);
        asked = null;
      }
      if (!part('scene', () => film.update(dt, ctx))) film.stop(ctx);
      part('heaving', () => heaving.update(dt, ctx));
      const f = timeline.read(ctx.level.mission, ctx.snapshot, pending);
      if (f.m.id === '05-still-water') canopy.update(ctx);
      part('venues before', () => venues.prepare(f));
      common(f, ctx.previous, ctx.alpha);
      f.weapon = weapon;
      f.lot = ctx.level.world.lot; f.before = ctx.previous; f.alpha = ctx.alpha;
      f.holdDoor = holdDoor;
      if (weapon) f.beam = (player, glass) => torch.direction(player, glass, ctx, dt);
      f.low = ctx.tier === 'low';
      f.eye = [ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z];
      part('stage of the mission', () => score?.(f));
      if (!film.active) part('light on his way', () => wayLight.read(f, f.s.players.find((p) => p.id === ctx.local?.state.id), frame.exposure.value as number));
      if (f.m.structures) part('walls of the mission', () => pens(f, ctx.level!.world, f.m.structures));
      part('taken', () => takes.apply(f, dt, (n) => drawnOf(items.get(n.key)?.object), film.active));
      part('falls', () => falls.apply(f, dt, (n) => { const o = items.get(n.key)?.object; return o && { position: o.position.toArray(), turn: [o.rotation.x, o.rotation.y, o.rotation.z], low: low(o) }; }, (x, y, z) => ctx.level?.world.thingFloor(x, y, z) ?? y));
      // In a film everybody does what the scene says.
      if (film.active) shock.reset();
      else part('shock', () => shock.apply(f, ctx.level!.world));
      around.struck = shock.eyes;
      part('quills', () => quills(f));
      film.staged(f);
      const cut = film.takeCut() || brought, sees = seen(ctx);
      part('arrivals', () => arrivals.apply(f, sees, [f.eye!], ctx.level!.world, cut));
      part('blocking', () => {
        if (!blocking.apply(f, ctx.level!.world, sees, film.active, cut)) film.cutAway(ctx);
      });
      brought = false;
      if (f.m.id === '11-last-mile') trunk(f.cargo?.id, f.cargo?.kind === 'sedan' ? 'trunk' : 'tailgate');
      speaking.update(ctx.snapshot, f.t);
      for (const e of pending)
        if (e.type === 'line') part('line', () => {
          const line = locate(e, f);
          if (line.source === 'soldier' && typeof line.entity === 'number') {
            const pose = soldierPose?.(ctx, line.entity);
            if (pose) line.position = [...pose.head];
          }
          publish(line);
          speaking.add(line, f.t);
          if (line.source === 'actor') speech.set(String(line.entity), f.t + line.duration);
        });
      if (film.active) filmed = f.t;
      for (const id of signals) part('moment', () => {
        const moment = MOMENTS[f.m.id]?.[id];
        if (moment) moments.ask(id, moment, f.t);
        heard(id, f, f.t - filmed < 12);
      });
      signals.length = 0;
      part('moments', () => moments.update(f, watcher(ctx)));
      part('stage lamps', () => lamps?.update(f, ctx));
      part('stage horses', () => horses?.update(f, ctx, dt));
      libraryBanner?.update(f);
      if (f.m.id === '02-toll-road') tied.forEach((h, k) => stageHorse(ctx, 200 + k, f.is('line', 'strip') ? { ...h, speed: 0 } : null));
      if (f.m.id === '04-new-year') freed(f, ctx);
      if (f.m.id === '11-last-mile') {
        loose.read(f.s, ctx.level.world);
        for (const id of shown) if (!loose.horses.has(id)) {
          stageHorse(ctx, 400 + id, null);
          shown.delete(id);
        }
        for (const [id, h] of loose.horses) {
          const [x, y, z] = h.position, eye = ctx.camera.position;
          if ((eye.x - x) ** 2 + (eye.z - z) ** 2 > 150 ** 2) {
            if (shown.delete(id)) stageHorse(ctx, 400 + id, null);
            continue;
          }
          const [a, b, c] = h.previous, t = ctx.alpha;
          stageHorse(ctx, 400 + id, { ...h, position: [a + (x - a) * t, b + (y - b) * t, c + (z - c) * t] });
          shown.add(id);
        }
      }
      part('morning', () => morning?.update(f, ctx, dt));
      const calm = quiet(ctx, f);
      part('touch', () => touch.update(dt, ctx, calm));
      if (morning) {
        gaze.subjects = worth(f);
        gaze.update(dt, ctx, calm, watcher(ctx).clear);
      }
      walks.update(f, dt, WALKS[f.m.id] ?? [], !film.active && ctx.local?.state.vehicle === null && ctx.local.state.stance === 'stand' && !ctx.local.state.aiming);
      part('company', () => company.update(f, ctx, dt));
      part('stand', () => stand.update(f, ctx, dt));
      part('siege', () => siege.update(f, ctx, dt));
      part('venues events', () => venues.receive(pending));
      part('venues', () => venues.update(f, dt));
      pending.length = 0;
      serial++;
      making = 0;
      sift.begin(ctx, f.t);
      const lights = grains?.();
      if (lights) lights.glare = lights.hearth = 1;
      for (const n of f.notes) present(n, ctx, f.t);
      aside.begin(ctx, leaving?.(ctx));
      for (const n of f.notes) {
        const o = items.get(n.key)?.object;
        if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh) continue;
        if (n.slung) aside.ask(o, true);
        else if (n.carrier === undefined) aside.ask(o, n.pulled !== undefined && ctx.local?.state.dragging === n.pulled);
      }
      aside.settle(dt);
      if (render.sun) for (const n of f.notes) {
        if (!(n.model in catalogue || isThing(n.model) || small.has(n.model))) continue;
        const item = items.get(n.key), mesh = item?.object;
        if (n.carrier !== undefined) shadows.drop(mesh);
        else if (mesh instanceof T.Mesh && !(mesh instanceof T.SkinnedMesh) && !(mesh instanceof T.InstancedMesh)) shadows.update(mesh, dt, item?.rigid && !mesh.matrixAutoUpdate ? mesh.matrix : undefined);
      }
      part('boxes to sit on', () => boxes.update(dt, ctx.scene, ctx.camera, f.s.soldiers, ctx.level!.world, (x, z) => f.notes.some((n) => n.model !== 'actor' && n.model !== 'light' && Math.abs(n.position[0] - x) < 0.55 && Math.abs(n.position[2] - z) < 0.55)));
      drawn(f.notes);
      if (f.m.id === '03-dine-in' && ctx.level) supperFrame(ctx.level.world, f.notes);
      for (const [key, item] of items)
        if (item.seen !== serial) {
          shadows.drop(item.object);
          if (item.object) aside.drop(item.object);
          drop(item);
          items.delete(key);
        }
    },
  };
}
