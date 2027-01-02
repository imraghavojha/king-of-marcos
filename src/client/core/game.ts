import { ShotQueue } from '../combat/fire-line.ts';
import * as THREE from 'three/webgpu';
import { localTape } from './tape.ts';
import { quantizeInput } from '../../shared/codec.ts';
import { ANIMS, TICK_DT } from '../../shared/constants.ts';
import { toWorld } from '../../shared/course.ts';
import { footing, newFooting } from '../../shared/footing.ts';
import { canUseWeaponInSeat, seatEye } from '../../shared/boards.ts';
import { eyeHeight, flatWorld } from '../../shared/movement.ts';
import { Button, type SimEvent, type Transport, type Vec3 } from '../../shared/types.ts';
import { cleanHabits, habitsTold } from '../../shared/habits.ts';
import { merge } from '../../../content/missions/campaign.ts';
import { decided } from '../../shared/decisions.ts';
import { filterLocalEchoes, predictLocalShot } from '../combat/prediction.ts';
import { waitingRoom } from '../ui/friends.ts';
import { endScreen, pauseScreen, titleCard } from '../ui/menu.ts';
import { startingWeapons, WEAPON_STATS } from '../../shared/weapons.ts';
import { SOCKETS } from '../combat/sockets.ts';
import { aimPoint, anglesTo, barrelBlock, blockedSight, direction, steer } from './aim.ts';
import { moduleReady, retryModule } from './fetch-file.ts';
import { InstallError, openAssets, TRIED } from './assets.ts';
import { firstPacks } from './install-manifest.ts';
import { ChaseCamera } from './camera.ts';
import { depthAt } from '../../shared/under.ts';
import { receiveSnapshot, type ClientContext } from './context.ts';
import { debugBodies } from './debug.ts';
import { Held, HOPELESS, LastView, mayReload } from './held.ts';
import { Input } from './input.ts';
import { applyDamage, loadLevel, resetWorld, worldQuery } from './level.ts';
import { createModules } from './modules.ts';
import { Mirror } from './mirror.ts';
import { Predictor, Stepper } from './predict.ts';
import { after, finish, keep, playsAs, save } from './save.ts';
import { pickTier, settings } from './settings.ts';
import { render } from '../render/api.ts';
import { standIn } from '../lean/stand-in.ts';
import { chooseLean, wantsLean } from '../lean/wanted.ts';
import { hourAfter, hoursTo, openingLight } from './hours.ts';
import { Curtain, curtain, facing } from './curtain.ts';
import { Carry, coverMs, rampartFade, seen as openStep } from './carry.ts';
import { Away } from './absent.ts';
import { inPicture } from './seen.ts';
import { OWN } from './strikes.ts';
import { startSolo, warnUnsaved, type SoloTransport } from './solo.ts';
import { refusal, retype, typed } from '../ui/refusals.ts';
import { connect, NetError, ticketFor, type NetTransport } from './transport.ts';
import { Turns } from './turns.ts';
import { passOn, passedOn, soundIsFree, waitingFor } from './seam.ts';

const isApp = () => 'desktop' in globalThis;
const DEATH = ANIMS.indexOf('death');

const reasons: Partial<Record<string, string>> = {
  full: 'That game is full.', 'not-found': 'There is no game with that code.', unreachable: 'Could not reach the server.', version: 'Your game and your friend’s are different versions. Reload this page to get the newest one.',
  'room-closed': 'The host closed the game.', replaced: 'You joined this game from another window.', 'disk-full': 'Not enough space on this computer.', offline: 'You are offline.', slow: 'The server is not answering.', outdated: 'Reload to update the game.',
};
/** A file of the game itself did not come: Chrome, Firefox and Safari each say it in their own words. */
const lost = (error: unknown) => error instanceof TypeError && /dynamically imported module|module script|failed to fetch|load failed|networkerror/i.test(error.message);
const explain = (error: unknown) => lost(error) ? (navigator.onLine ? reasons.slow! : reasons.offline!) : error instanceof InstallError && error.reason === 'offline' && navigator.onLine ? reasons.slow! : (error instanceof NetError || error instanceof InstallError ? reasons[error.reason] : undefined) ?? 'Something went wrong.';

const firstTry = (build: string) => { try { if (sessionStorage.getItem(TRIED) === build) return false; sessionStorage.setItem(TRIED, build); return true; } catch { return false; } };

const underfoot = newFooting();
/** A lens that stands apart may travel (Gaze.stands). The simulation moves it thirty times a second and the picture sixty: it glides after it. Further than four metres is a cut. */
let glided: Vec3 | undefined;
function glide(to: Vec3 | undefined, dt: number): Vec3 | undefined {
  if (!to || !glided || Math.hypot(to[0] - glided[0], to[1] - glided[1], to[2] - glided[2]) > 4) return (glided = to && [...to]);
  const k = 1 - Math.exp(-12 * dt);
  return (glided = glided.map((v, n) => v + (to[n] - v) * k) as Vec3);
}

declare const __SIM_BUILD__: string;

export async function run(params: URLSearchParams) {
  const ui = document.querySelector<HTMLElement>('#ui')!, canvas = document.querySelector<HTMLCanvasElement>('#game')!;
  const testing = params.has('only') || params.has('play'), playing = !params.has('only') || params.has('play');
  // tools/play plays as somebody at the keys does: with the menus and the last screen, but without the click before the first picture.
  const machine = testing && !params.has('person');
  const online = params.has('host') || params.has('join');
  const lab = params.has('lab') && playing && !online ? await (await import('../lab/index.ts')).openLab(params, ui) : null;
  let missionId = params.get('mission') ?? params.get('host') ?? 'yard';
  /** Somebody who has never played finds the first keys on the card of the first mission. */
  const named = (mission: string) => { const made = titleCard(ui, mission); if (mission === '01-quiet-hours' && !save.done.length) made.teach(); return made; };
  let shown = params.has('join') ? passedOn() : missionId, card = testing ? null : named(shown);
  function returnHome() {
    document.exitPointerLock();
    titleCard(ui, '').fail('The host closed the game.');
  }
  // A friend's card has no name yet. From the start, for before he is asked at all there are files to read.
  const calls = params.has('join') ? setTimeout(() => card?.say('Connecting…'), 400) : 0;
  try { await start(); moduleReady(); } catch (error) {
    clearTimeout(calls);
    if (retryModule(error)) return;
    if (error instanceof NetError && error.reason === 'room-closed') return returnHome();
    console.error(error);
    if (!card) throw error;
    // Back leads to the page where he wrote the code, and it still stands there.
    if (error instanceof NetError && params.get('join')) retype(params.get('join')!, params.get('server'));
    const words = isApp() && error instanceof NetError ? refusal(error.reason) : undefined;
    if (words) return card.fail(words.said, words.again, words.hints);
    card.fail(explain(error), lost(error) || (error instanceof InstallError && error.reason === 'offline'));
  }

  /** Does the game end when he leaves, and for somebody else as well? */
  function ending(net: NetTransport | null) { return !net?.closes ? null : net.roster.some((r) => r.connected && r.id !== net.playerId) ? 'others' : 'alone'; }

  /**
   * He comes when the mission is over already: his window was closed at the last picture, or a friend is late. There is nothing left to load in it,
   * so he stands where the others stand, and goes on with them. `back`: he was in this room before.
   */
  async function between(net: NetTransport, back: boolean) {
    const over = net.mission, next = after(over);
    if (back) { keep({ campaign: merge(save.campaign, net.decided ?? {}) }); finish(over); }
    card?.open();
    const update = endScreen(ui, next, () => { if (next && net.leads) net.startMission(next); }, () => { net.close(); location.search = ''; }, () => ending(net));
    net.onRoster(() => update(net.leads, net.hostAway));
    // The card of the next one, as soon as it is being built.
    net.onBuilding((mission) => { if (mission === over || shown === mission) return; update.remove(); card = named(shown = mission); });
    await new Promise<void>((go, no) => {
      net.onStart(() => { if (!net.completed) go(); });
      net.onStatus((status, reason) => { ui.classList.toggle('offline', status === 'reconnecting'); if (status === 'closed') no(new NetError(reason ?? 'unreachable')); });
    });
    net.onRoster(() => {});
    net.onBuilding(() => {});
    update.remove();
    if (shown !== net.mission) card = named(shown = net.mission);
  }

  async function start() {
    const requested = pickTier(params.get('tier') ?? (wantsLean(params) ? 'low' : null)), lean = chooseLean(params, requested);
    // Without a graphics driver some computers offer WebGPU drawn by the processor, a picture every few seconds. WebGL on their real card is the better way then.
    const drawnByProcessor = !lean && !!(await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null))?.info?.isFallbackAdapter;
    const renderer = lean ? standIn(canvas) : new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: drawnByProcessor || params.has('webgl') });
    const [assets] = await Promise.all([openAssets(requested, params), renderer.init()]);
    const tier = 'tier' in assets ? assets.tier : requested;
    // A browser that has the whole game opens its own copy, and without this it would play that one for ever. Once per build, so nothing can go round in circles.
    if (playing && 'update' in assets && assets.update && firstTry(assets.update.build)) {
      try { await assets.update.open(); return; } catch (error) { console.warn('The new version could not be opened, this one goes on:', error); }
    }

    let net: NetTransport | null = null, solo: SoloTransport | null = null;
    if (online) {
      const code = params.get('join') ?? undefined, server = params.get('server') ?? undefined;
      const lobby = waitingRoom(ui);
      const url = server ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`, ticket = ticketFor(code, url);
      try {
        net = await connect({
          syncStart: true, lobby: params.has('lobby'), continueGame: params.has('continue'), onLobby: lobby.show, onUnsaved: warnUnsaved, build: 'build' in assets ? assets.build : undefined,
          url, code, mission: params.get('host') ?? undefined, difficulty: save.difficulty, character: save.character,
          name: save.name, habits: cleanHabits(save.habits), campaign: save.campaign,
          token: ticket,
        });
      } finally { clearTimeout(calls); card?.say(''); lobby.hide(); }
      typed();
      missionId = net.mission;
      playsAs(net.roster, net.playerId);
      // From here a reload comes back to the same place in the same room.
      history.replaceState(null, '', `?${new URLSearchParams({ join: net.code, ...(server && { server }) })}`);
      if (net.completed && !testing) await between(net, !!ticket);
      missionId = net.mission;
      if (card && shown !== missionId) { card.open(); card = named(missionId); }
    }
    // Overlap the download with level construction, worker startup and shader work.
    // Only count missing bytes. The final 30% represents initialization and warm-up.
    let installed = 1, initialized = 0, startDetail: (() => void) | undefined;
    const progress = () => card?.progress(installed * 0.7 + initialized * 0.2);
    let foreground: Promise<void> | undefined;
    if (playing && 'prepare' in assets && assets.prepare) {
      const opening = missionId === '01-quiet-hours';
      const cold = !lean && opening && tier === 'low' && renderer.hasFeature('texture-compression-bc') && assets.has?.('city/ground/preview/colour.bc7')
        && (await assets.missing('ground-detail') > 0 || await assets.missing('wall-detail') > 0);
      if (cold) assets.afterStart = new Promise<void>(resolve => { startDetail = resolve; });
      const wanted = firstPacks(missionId, save.character, Boolean(cold), lean);
      installed = 0;
      foreground = assets.prepare(wanted, (done, total) => { installed = Math.max(installed, done / Math.max(total, 1)); progress(); });
      // An early rejection must still reach the title card if another module is loading.
      void foreground.catch(() => {});
    }
    const loading = createModules(params);
    void loading.catch(() => {});
    const level = playing ? await loadLevel(missionId, assets, lab ? lab.campaign : net ? net.campaign : save.campaign) : null;
    if (!net) {
      const config = { mission: playing ? missionId : 'none', difficulty: save.difficulty, campaign: save.campaign, seed: Number(params.get('seed') ?? 1), players: [{ id: 0, character: save.character, name: '', habits: cleanHabits(save.habits) }] };
      solo = lab ? await lab.transport(config, level) : startSolo(config, level);
    }
    const transport: Transport = net ?? solo!;

    const preroll = !!(testing && lab?.filming && params.has('preroll') && !params.has('only') && tier === 'high');
    const ctx: ClientContext = {
      preroll,
      renderer, tier, transport, params, assets, level, ui,
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(60, 1, 0.08, 6000),
      environment: { ...openingLight(level?.mission.setup), day: 363, wetness: 0, snow: 0, wind: [1, 0, 0.3] },
      world: level ? worldQuery(level.world) : { groundHeight: () => 0, raycast: () => null },
      draw: null, snapshot: null, previous: null, alpha: 0, local: null,
    };
    if (level) ctx.camera.position.fromArray(level.mission.start); else ctx.camera.position.set(0, 1.7, 4);

    const input = new Input(canvas), view = new ChaseCamera(), stepper = new Stepper();
    const tape = !testing && !lab && !net ? localTape(canvas, {
      mission: missionId, tier, campaign: save.campaign, character: save.character, difficulty: save.difficulty,
      seed: Number(params.get('seed') ?? 1), drs: params.get('drs') ?? 'auto', build: typeof __SIM_BUILD__ === 'string' ? __SIM_BUILD__ : 'dev',
    }) : undefined;
    const mirror = level && (level.ground || level.tiles.length) ? new Mirror(level) : null;
    const predictor = mirror?.predictor ?? new Predictor(flatWorld);
    let rewound = false, snapshotTime = 0, seq = 0, paused = false, waiting = !testing || preroll, over = false;
    let pending: SimEvent[] = [];
    const shots = new ShotQueue();
    const turns = new Turns(), acts = new Set(level?.mission.acts?.map((a) => a.id));
    let inFlight = 0, skippedTime = 0;
    /** The time of day the mission wants. A change of up to an hour and a half is a change of light, not a cut. */
    let hour: number | null = null, lit = false;
    /** Choices made in this mission, with the moment they were made. A checkpoint takes back whatever came after it. */
    let choices: { signal: string; tick: number }[] = [];
    if (net && mirror) { net.carries = mirror.carries; net.floor = mirror.floor; }
    let arrived!: () => void;
    const begun = new Promise<void>((resolve) => { arrived = resolve; });
    solo?.onSkipped?.(() => { if (inFlight) inFlight--; });
    transport.onSnapshot((snapshot) => {
      arrived();
      if (solo && inFlight) inFlight--;
      if (net) mirror?.aboard(snapshot, net.playerId, ctx.snapshot);
      receiveSnapshot(ctx, snapshot, rewound);
      snapshotTime = performance.now();
      if (rewound) { rewound = false; choices = choices.filter((c) => c.tick <= snapshot.tick); }
      // Online the ground is as new as the answer it belongs to, see Mirror.answer.
      if (!net) mirror?.ground(snapshot, snapshot.vehicles, snapshot.players);
      const me = net ? null : snapshot.players.find((p) => p.id === transport.playerId);
      if (me) predictor.answer(me);
      if (snapshot.weather) ctx.environment.weather = snapshot.weather;
      if (snapshot.hour !== undefined) hour = snapshot.hour;
    });
    // Online, this player's own shots were already shown when they fired.
    transport.onEvents((events) => { pending.push(...(net ? filterLocalEchoes(ctx, events) : events)); });

    // The solo worker builds a separate world. Prepare the picture while it does
    // so, in the usual module order. Both must finish before the first input.
    const pictureReady = loading.then(async (modules) => {
      for (const [i, module] of modules.entries()) { await module.init(ctx); initialized = (i + 1) / modules.length; progress(); }
      await foreground;
      return modules;
    });
    const [modules] = await Promise.all([pictureReady, solo?.ready]).catch((error) => {
      solo?.close();
      throw error;
    });
    choices = solo?.resumed?.choices ?? [];
    view.yaw = solo?.resumed?.yaw ?? level?.mission.yaw ?? 0;
    // An explicit empty campaign loadout starts at slot zero on the host.
    const guns: string[] = solo?.resumed?.guns ?? [...startingWeapons(level?.mission.weapons, !!level?.mission.acts)];
    input.slots = guns.length;
    if (solo?.resumed) input.select(solo.resumed.selected);

    const drawBodies = params.get('debug') === 'bodies' ? debugBodies(ctx) : null;
    const held = new Held(), lastView = new LastView();
    /** Out of here: the picture and the sound go first. */
    let going = false;
    const reset = (broken: Record<number, number[]>) => { if (mirror) mirror.reset(broken); else if (level) resetWorld(level.world, broken); pending = []; shots.reset(); turns.reset(); view.resetImpacts(); if (ctx.local) delete ctx.local.down; rewound = true; lit = false; for (const module of modules) try { module.reset?.(broken, ctx); } catch (error) { held.note(module.name + ' reset', error); } };
    solo?.onReset(reset);
    net?.onStatus((status, reason) => { ui.classList.toggle('offline', status === 'reconnecting'); if (status === 'closed') { over = true; if (reason === 'room-closed') return returnHome(); const words = isApp() ? refusal(reason ?? 'unreachable', true) : undefined; titleCard(ui, '').fail(words?.said ?? reasons[reason ?? 'unreachable'] ?? 'Disconnected.', words?.again, words?.hints); document.exitPointerLock(); } });

    // One of these is lost with a new driver, a second screen or a laptop that wakes up. Nothing that lay on it comes back, so the page does.
    let gone = false;
    const recover = (what: string, error?: unknown) => {
      if (gone || going || (over && !net)) return;
      gone = true;
      console.error(`${what} is gone:`, error ?? '');
      document.exitPointerLock();
      const again = !testing && mayReload(sessionStorage), told = titleCard(ui, '');
      if (again) told.fail('The picture was interrupted. The game comes back.'); else { told.fail('The graphics stopped working. Close other programs, or choose a lower quality in the settings.', true); return; }
      setTimeout(() => location.reload(), 900);
    };
    const threeLost = renderer.onDeviceLost?.bind(renderer);
    renderer.onDeviceLost = (info) => { threeLost?.(info); recover('The graphics device', info?.message); };
    if (lean) canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); recover('The graphics context'); });
    solo?.onLost?.(() => recover('The simulation'));

    /** As large as it was when the picture was last built for it: width, height and the pixels of the screen it is on. */
    let sized = [0, 0, 0], asked = 0;
    const resize = () => {
      const { innerWidth: w, innerHeight: h } = window;
      // Put away in the task bar it has no size at all, and nothing can be drawn for that.
      if (w < 16 || h < 16) return;
      sized = [w, h, devicePixelRatio];
      ctx.camera.aspect = w / h;
      ctx.camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      for (const module of modules) module.resize?.(w, h, ctx);
    };
    resize();
    /** Every picture asks, because a window that goes to another screen does not always say so. While it is being drawn larger all its buffers would be built anew sixty times a second. */
    const fits = (now: number) => {
      if (innerWidth === sized[0] && innerHeight === sized[1] && devicePixelRatio === sized[2]) { asked = 0; return false; }
      asked ||= now;
      if (now - asked <= 120) return false;
      asked = 0;
      resize();
      return true;
    };

    // One dark over everything of the game, under every menu. See curtain.ts.
    const lid = new Curtain(), cloth = document.createElement('div');
    cloth.style.cssText = 'position:absolute;inset:0;z-index:1;background:#000;opacity:0;pointer-events:none';
    ui.append(cloth);
    /** The mission whose card is up already, because the room is building it. */
    let ahead = '';
    const comes = (next: string) => { if (ahead === next) return; ahead = next; lid.close(0.45, true); titleCard(ui, next, true); };
    const onward = (where: () => void, next?: string) => {
      if (going) return;
      going = true;
      const there = !!next && ahead === next;
      if (next) comes(next); else lid.close(0.45, true);
      setTimeout(where, there ? 60 : 500);
    };
    net?.onBuilding((mission) => { if (over && !going && mission !== missionId) comes(mission); });
    // A new mission means a different part of town, so the page begins anew. Before and after it stands the same card: the name and the date of the next mission.
    net?.onStart((s) => { if (s.mission === missionId) reset(s.broken); else onward(() => { passOn(s.mission); location.reload(); }, s.mission); });
    const ends = () => ending(net);
    const leave = () => {
      if (going) return;
      const saved = !over && solo?.flush?.();
      onward(async () => { if (saved) await saved; net?.close(); location.search = ''; });
    };
    const pause = machine ? null : pauseScreen(ui, {
      // The browser may keep the mouse. The menu closes all the same.
      resume: () => { void input.capture().then(() => { if (!over && document.pointerLockElement !== canvas) { pause!.show(false); paused = false; } }); },
      code: () => net?.code ?? null, leave, ends,
      ...(solo?.again && { again: () => { solo.again!(); pause!.show(false); void input.capture().then(() => { if (!over && document.pointerLockElement !== canvas) paused = false; }); } }),
    });
    if (pause) document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === canvas;
      if (over || waiting) return;
      pause.show(!locked);
      // Friends keep playing while one of them is in the menu.
      paused = !locked && !net;
    });
    // Escape gives the mouse back, and that opens the menu. If the browser has refused the mouse, nothing is given back, and this opens it.
    if (pause) window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || over || waiting || pause.open || document.pointerLockElement) return;
      pause.show(true);
      paused = !net;
    });

    // Out of the last mission everybody comes straight into this one. Then the first key takes the mouse.
    input.eager = () => !testing && !over && !waiting && !pause?.open;
    const note = document.createElement('div');
    note.className = 'note';
    note.role = 'status';
    let darkFor = 0, freeFor = 0;
    /** What a friend has to know while nothing happens: the others still watch the last scene, or his mouse is not in the game. */
    function tell(dt: number) {
      if (!net || testing) return;
      const dark = !over && inDark(), free = !over && !waiting && !ctx.film?.active && !input.usingPad && !ui.classList.contains('pad') && !input.active && !pause?.open;
      if (dark) net.skipped();
      darkFor = dark ? darkFor + dt : 0;
      freeFor = free && !dark ? freeFor + dt : 0;
      const text = darkFor > 1.5 && net.roster.some((r) => r.connected && r.id !== net!.playerId) ? 'The others are still watching.' : freeFor > 1.5 ? 'Click to look around.' : '';
      if (note.textContent !== text) note.textContent = text;
      if (text && !note.isConnected) ui.append(note); else if (!text) note.remove();
    }

    if (pause) window.addEventListener('kom-pause', () => {
      if (over || waiting || pause.open) return;
      if (document.pointerLockElement) document.exitPointerLock(); else { pause.show(true); paused = !net; }
    });

    // A camera sweep or a pose update asks about the same pieces many times.
    // Only share placements inside a synchronous read, after prediction has set the clock.
    function withPieces(read: () => void) {
      const course = level?.world.course;
      if (course?.def.pieces?.length) course.sampleTops(read);
      else read();
    }

    function step() {
      const buttons = input.take(), me = predictor.current;
      // Behind the last picture nobody walks about any more.
      const still = over || (ctx.film?.holds ?? false), pace = buttons & Button.sprint ? 1 : ctx.film?.pace ?? 1;
      let yaw = view.yaw, pitch = view.pitch, moveX = still ? 0 : input.moveX * pace, moveY = still ? 0 : input.moveY * pace;
      if (me && ctx.local) {
        const ride = me.vehicle === null ? undefined : ctx.snapshot?.vehicles.find(v => v.id === me.vehicle);
        const free = me.vehicle === null || (!!ride && !ride.settles && canUseWeaponInSeat(me.id, ride));
        const eye: Vec3 = [me.position[0], me.position[1] + (seatEye(ride) ?? eyeHeight(me)) - 0.09, me.position[2]];
        const aim = aimPoint(level?.world ?? null, ctx.snapshot?.soldiers, DEATH, view.position, direction(view.yaw + view.glance, view.pitch - view.tip), eye);
        ctx.local.aim = aim;
        const spec = WEAPON_STATS[me.weapon];
        const obstruction = free && !me.unarmed && spec.penetration && spec.reload.length
          ? barrelBlock(level?.world ?? null, eye, aim, spec.range, ctx.snapshot?.soldiers, DEATH, me.aiming ? 0.3 /* to his hands */ + -SOCKETS[me.weapon].muzzle[2] : 0) : undefined;
        if (obstruction) blockedSight.set(ctx.camera, obstruction);
        else blockedSight.delete(ctx.camera);
        if (free) [yaw, pitch] = anglesTo(eye, aim);
        // Reins and steering use the raw stick even when the shot crosses
        // the body to meet the sight. Only foot movement needs compensation.
        if (me.vehicle === null) {
          if (!moveX && !moveY) view.letGo();
          [moveX, moveY] = steer(moveX, moveY, view.yaw - view.bent, yaw);
        }
      }
      let frame = { seq: ++seq, moveX, moveY, yaw, pitch, buttons: still ? 0 : buttons, weaponSlot: input.slot };
      if (net) frame = quantizeInput(frame);
      if (lab) frame = lab.frame(frame);
      // The host needs the original controls. Local prediction sees the
      // occupied hands, so selecting a loop on the pad cannot cause a jump.
      const move = me?.pack?.opened !== undefined
        ? { ...frame, buttons: Math.hypot(frame.moveX, frame.moveY) < 0.15 ? Button.crouch : 0 }
        : frame;
      // Whatever is wrong with the guess, the step itself has to go out.
      try {
        if (net && mirror) mirror.step(move); else predictor.step(move);
        if (net && !input.packing) predictLocalShot(ctx, frame, (event) => pending.push(event));
      } catch (error) { held.note('guess', error); }
      tape?.tick(frame);
      transport.send(frame);
      if (solo) inFlight++;
    }

    /** A scene that ends a mission is over, or has been skipped, and its picture stays dark. */
    const inDark = () => ui.classList.contains('over') && !ctx.film?.active;
    function complete() {
      over = true;
      // With friends the room knows best: he may have come in after something had been decided.
      keep({ campaign: merge(save.campaign, net?.decided ?? decided(choices)) });
      finish(missionId);
      document.exitPointerLock();
      const next = after(missionId);
      // Leadership can change while this screen is up. Recheck on each roster, including reconnects.
      const show = () => {
        if (ctx.film?.active) { setTimeout(show, 100); return; }
        // Most missions end in a scene that has gone dark already. Where one does not, it goes dark now. Only then there is something to choose.
        const dark = inDark();
        lid.close(dark ? 0.1 : 0.9, false);
        setTimeout(() => {
          const update = endScreen(ui, next, () => {
            if (!next) return;
            if (!net) onward(() => { location.search = `?mission=${next}`; }, next);
            else if (net.leads) net.startMission(next);
          }, leave, ends);
          if (net) net.onRoster(() => update(net!.leads, net!.hostAway));
          else update(true);
        }, dark ? 100 : 1200);
      };
      setTimeout(show, inDark() ? 900 : 2500);
    }

    /** Somebody is put where it happens. Over a short and open way he is seen being fetched (carry.ts). Otherwise the picture closes briefly over the jump. */
    const carry = new Carry();
    let patch: HTMLDivElement | undefined, lids = -Infinity, returning = 0;
    const breach = () => missionId === '16-first-day' && ctx.snapshot?.objective?.id === 'breach';
    function blink(open = false) {
      if (returning) return;
      const haul = breach(), ms = coverMs(open, haul, performance.now() - lids);
      if (!ms) return;
      // Two who are fetched at once are one blink.
      if (performance.now() - lids < 250) return;
      lids = performance.now();
      const cover = patch = document.createElement('div');
      cover.style.cssText = `position:absolute;inset:0;background:${haul ? '#242628' : '#000'};pointer-events:none`;
      ui.prepend(cover);
      const remove = () => { cover.remove(); if (patch === cover) patch = undefined; };
      cover.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }).finished.then(remove, remove);
    }

    // A local landmark must not turn the player back towards a fight.
    let approachAfter = 0;
    const away = new Away();
    /** Where he looked when an act began: there it was saved. */
    let looked: number | undefined;
    function react(events: SimEvent[]) {
      if (level) try { applyDamage(level.world, events); } catch (error) { held.note('walls', error); }
      const me = predictor.current;
      // One that cannot be shown must not swallow the others: the end of the mission may be among them.
      for (const e of events) try {
        if (e.type === 'shot' && e.shooter === transport.playerId) {
          approachAfter = performance.now() + 1500;
          view.shot(e.weapon, me?.aiming ?? false);
        }
        else if (e.type === 'brought' && e.player === transport.playerId) {
          if (returning) { carry.forget(); view.yaw = e.yaw; view.pitch = 0; }
          else if (ctx.film?.active && !breach()) { view.yaw = e.yaw; view.pitch = 0; blink(); }
          else carry.ask(e.yaw);
        }
        // In a scene the camera is elsewhere and nobody sees it.
        else if (e.type === 'moved' && e.player === transport.playerId && !ctx.film?.active) carry.ask(null);
        // Whose line is back: his body comes as it went (absent.ts), and nobody's fight goes dark for that.
        else if (e.type === 'brought' && away.back(e.player)) continue;
        // A friend who goes from here, or comes to here, in front of my eyes.
        else if ((e.type === 'brought' || e.type === 'moved') && !ctx.film?.active) {
          const places = [ctx.previous, ctx.snapshot].flatMap((s) => s?.players.find((p) => p.id === e.player)?.position ?? []);
          if ([0, 3].some((k) => places.length > k && inPicture(ctx.camera, [places[k], places[k + 1], places[k + 2]], ctx.world))) {
            const clear = breach() && (places.length !== 6 || !ctx.world || openStep([places[0], places[1], places[2]], [places[3], places[4], places[5]], ctx.world, true));
            blink(clear);
          }
        }
        else if (e.type === 'playerHurt' && e.player === transport.playerId) {
          approachAfter = performance.now() + 1500;
          view.shake(Math.min(0.6, 0.15 + e.amount / 60));
        }
        else if (e.type === 'body' && e.player && e.who === transport.playerId) view.touched(e);
        else if (e.type === 'explosion' && me) {
          const shake = Math.max(0, 0.9 - Math.hypot(...e.position.map((v, i) => v - me.position[i])) / (e.radius * 5));
          if (shake > 0) approachAfter = performance.now() + 1500;
          view.shake(shake);
        }
        else if (e.type === 'pickup' && e.player === transport.playerId && !guns.includes(e.weapon)) { guns.push(e.weapon); input.slots = guns.length; }
        // The host has put another gun into his hands. The wheel goes on from there.
        else if (e.type === 'swap' && e.player === transport.playerId) input.select(guns.indexOf(e.weapon));
        else if (e.type === 'mission') {
          if (e.phase === 'restore') {
            carry.forget();
            // Back in the same way in every mission: out of the dark, with his face to where he has to go.
            const back = ctx.snapshot?.players.find((p) => p.id === transport.playerId);
            if (back && back.vehicle === null && !testing) { const to = facing(back.position, ctx.snapshot?.objective?.target, ctx.world, looked); if (to !== undefined) { view.yaw = to; view.pitch = 0; } }
            lid.restored();
          } else if (acts.has(e.phase) || e.phase.startsWith('big/')) looked = view.yaw;
          // Told once, when the mission is over, for each player his own.
          const habits = testing || lab ? undefined : habitsTold(e.phase, net?.playerId ?? 0);
          if (habits) keep({ habits });
          choices.push({ signal: e.phase, tick: ctx.snapshot?.tick ?? 0 });
          if (e.phase === 'complete' && !over && !machine) complete();
        }
      } catch (error) { held.note('event ' + e.type, error); }
    }

    const follow = (dt: number) => {
      if (hour === null) return;
      const e = ctx.environment, left = hoursTo(e.hour, hour);
      if (!lit || Math.abs(left) > 1.5) { e.hour = hour; lit = true; } else if (left) e.hour = Math.abs(left) <= dt * 0.012 ? hour : hourAfter(e.hour, Math.sign(left) * dt * 0.012);
    };
    let last = performance.now(), wasSwapping = false, warmFrames = 0, warmFrom = 0, warm = false;
    let warmed!: () => void;
    const firstView = new Promise<void>((resolve) => { warmed = resolve; });
    document.addEventListener('visibilitychange', () => { last = performance.now(); });
    const picture = () => {
      render.motionBlur = settings.motionBlur;
      const now = performance.now(), real = (now - last) / 1000, passed = lab && !(preroll && waiting) ? lab.time(real) : real, dt = Math.min(passed, 0.1);
      last = now;
      if (gone) return;
      held.next();
      const fresh = fits(now);
      // Keep the last view under solo menus. Test cameras can still move with a paused sim.
      lid.update(dt, ctx.snapshot?.players, waiting || (paused && !net), !over && inDark());
      returning = ctx.snapshot && breach() ? rampartFade(ctx.snapshot, ctx.alpha) : 0;
      const shut = String(Math.round(Math.max(curtain.shut, returning) * 100) / 100);
      if (cloth.style.opacity !== shut) cloth.style.opacity = shut;
      tell(dt);
      if (!machine && !net && ((!testing && document.hidden) || paused || (waiting && warm))) {
        // The sound has to be told that time stands still, or the fight goes on behind the menu. And what he sets there he hears at once.
        if (paused && !document.hidden) for (const module of modules) if (module.name === 'audio') try { module.update?.(dt, ctx); } catch (error) { held.note('audio in the menu', error); }
        // A window that has just got another size is empty, also behind the menu.
        if (fresh && warm && !document.hidden) ctx.draw?.();
        return;
      }
      if (net) {
        try { net.pump(now); mirror?.answer(net); } catch (error) { held.note('answers', error); }
      }
      if (playing) {
        // Friends play on behind the pause, but not with the stick that moves through it.
        input.enabled = !pause?.open;
        const p = predictor.current;
        const car = p?.vehicle == null ? undefined : ctx.snapshot?.vehicles.find(v => v.id === p.vehicle);
        input.handsBusy = !!p && p.vehicle !== null && (!car || !!car.settles || !canUseWeaponInSeat(p.id, car));
        input.pack = p?.pack;
        input.packing = input.pack?.opened !== undefined;
        ctx.usingPad = input.usingPad;
        const turned = input.poll(dt, view.slows), facing = ctx.film?.facing;
        view.taped = !!facing;
        if (facing) [view.yaw, view.pitch] = facing; else view.turn(...turned);
      }
      lab?.look(view, stepper.alpha);
      const swapping = !input.handsBusy && input.isHeld(Button.swapShoulder);
      if (swapping && !wasSwapping) view.shoulder = view.shoulder === 1 ? -1 : 1;
      wasSwapping = swapping;
      // Solo time stands still behind the title card and the pause menu, except for the first step that fills the picture.
      if ((!paused && !waiting) || !ctx.snapshot) {
        if (net && net.status !== 'connected') stepper.advance(passed);
        // A scene that ends the mission has been skipped before the mission itself was over: nobody sits in the dark for the rest of it.
        else if (stepper.catchUp(solo && !testing && !lab && !over && inDark() ? passed * 6 : passed, inFlight, step) && ctx.snapshot && !waiting) {
          skippedTime = dt;
          return;
        }
      }
      // Solo snapshots answer our own steps, so everyone else moves on exactly the same clock as this player.
      const mine = net ? null : ctx.snapshot?.players.find((p) => p.id === transport.playerId);
      ctx.alpha = mine ? Math.min(Math.max(stepper.alpha + seq - mine.ackSeq, 0), 1) : net ? net.blend(now) : Math.min((now - snapshotTime) / (TICK_DT * 1000), 1);
      // Every frame, because somebody may be waiting for his turn to speak.
      const events = ctx.snapshot && level ? turns.pass(pending, ctx.snapshot.tick * TICK_DT, level.mission.id, acts) : pending;
      pending = [];
      if (net && ctx.snapshot) away.look(ctx.snapshot, net.roster);
      // A reconnect or slow load can span the frame with the completion event.
      if (net?.completed && !over && !testing && !waiting && !events.some(e => e.type === 'mission' && e.phase === 'complete')) complete();
      if (events.length) {
        const shown = shots.collect(events,ctx.scene);
        try { react(shown); } catch (error) { held.note('events', error); }
        for (const module of modules) try { module.events?.(events,ctx,shown); } catch (error) { held.note(module.name + ' events', error); }
      }
      const me = predictor.current;
      if (playing && me) try {
        const seen = carry.show(dt, mirror ? mirror.show(dt, stepper.alpha, net, ctx.previous, ctx.snapshot, ctx.alpha) : predictor.show(dt, stepper.alpha), me.vehicle === null ? me.position : null, view, ctx.world, breach()), position = seen.at;
        if (!seen.open) blink();
        // The ground under him is drawn at the clock of his own steps, and online those do not fall together with the snapshots.
        const phase = net ? stepper.alpha : ctx.alpha;
        const course = level?.world.course, gaze = course?.state.gaze;
        view.guide = gaze ? { at: gaze.on ? toWorld(course!.pose(course!.piece(gaze.on)), gaze.at) : gaze.at, pull: gaze.pull ?? 0.5, wider: gaze.wider ?? 0, back: gaze.back ?? 0, low: gaze.low ?? 0, stands: glide(gaze.stands, dt) } : null;
        view.army = ctx.snapshot?.soldiers ?? null;
        view.others = ctx.snapshot;
        view.slope = course?.def.pieces?.length && me.vehicle === null && footing(course, position, (me.clock ?? course.now) - 1 + phase, underfoot) ? underfoot.up : null;
        view.down = ctx.local?.down ?? null; if (ctx.local) ctx.local.hit = view.culprit;
        view.own = OWN.has(level?.mission.id ?? ''); view.finds.mission = level?.mission.id ?? ''; view.strikes(course, (me.clock ?? course?.now ?? 1) - 1 + phase, position, dt);
        // Resolve this frame's falling pieces first. A fixed landmark never competes
        // with the authored view, the impact camera or a player getting back up.
        if (level?.mission.approach && !gaze && !view.strike && !view.down?.falls && !ctx.film?.active && now >= approachAfter &&
            !me.floored && !me.stunt && !me.play && !me.aiming && !me.reloading && me.health > 0 &&
            me.vehicle === null && (me.stance === 'stand' || me.stance === 'crouch') &&
            !input.isHeld(Button.fire | Button.aim | Button.melee | Button.throwItem) && ctx.snapshot?.objective) {
          view.guide = level.mission.approach(ctx.snapshot.objective.id, position, me, ctx.snapshot);
        }
        const ride = me.vehicle === null ? undefined : ctx.snapshot?.vehicles.find((v) => v.id === me.vehicle);
        withPieces(() => view.update(dt, me, position, level?.world ?? null, ctx.camera, me.vehicle === null ? null : ride?.kind, false, ride?.occupants[0] === me.id ? ride : null));
        const local = (ctx.local ??= { state: me, position, yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [...position], shake: (n) => view.shake(n), turned: () => (ctx.film?.active ? [0, 0] : input.since(view.slows)) });
        local.state = me; local.phase = phase; local.position = position; local.yaw = view.yaw; local.pitch = view.pitch; local.zoom = view.zoom; local.shoulder = view.visibleShoulder; local.atHim = view.atHim; view.sights(position, local.seen); const lens = ctx.camera.position.toArray(); local.blow = view.hides(lens); local.blowFar = view.nearest(lens);
        // A scene that cannot go on would hold him for good.
        try { ctx.film?.camera(Math.min(0.1, dt + skippedTime), ctx); } catch (error) { if (held.note('scene', error) > 10) ctx.film?.stop?.(ctx); }
        lab?.camera(ctx.camera, Math.min(real, 0.1));
        if (level?.world.under) local.depth = depthAt(level.world, ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z);
      } catch (error) { held.note('lens', error); }
      if (!lastView.keep(ctx.camera)) {
        // It follows its own last place, so it begins anew, behind him as on the first day.
        held.note('camera', new Error('a place that is not a number'));
        Object.assign(view, new ChaseCamera(), { yaw: Number.isFinite(view.yaw) ? view.yaw : me?.yaw || 0, shoulder: view.shoulder });
      }
      try { drawBodies?.(); } catch (error) { held.note('bodies', error); }
      if (!testing && document.hidden) return;
      const visualDt = Math.min(0.1, dt + skippedTime);
      follow(visualDt);
      skippedTime = 0;
      for (const module of modules) {
        try {
          if (module.name === 'characters' || module.name === 'vehicles') withPieces(() => module.update?.(visualDt, ctx));
          else module.update?.(visualDt, ctx);
        } catch (error) {
          if (held.note(module.name, error) >= HOPELESS && (module.name === 'characters' || module.name === 'render')) recover(module.name, error);
        }
        if (module.name === 'characters') try {
          const fired = shots.release(visualDt);
          if (fired?.length) {
            react(fired);
            for (const listener of modules) listener.fired?.(fired,ctx);
          }
        } catch (error) { held.note('shots', error); }
      }
      try { if (ctx.draw) ctx.draw(); else renderer.render(ctx.scene, ctx.camera); } catch (error) { if (held.note('picture', error) >= HOPELESS) recover('The picture', error); }
      if (!waiting) tape?.picture(now, ctx.local?.position, view.yaw, view.pitch, ctx.camera.fov);
      lab?.drawn(real * 1000, performance.now() - now);
      if (waiting && !warm && warmFrames < 36) card?.progress(0.9 + 0.09 * warmFrames / 36);
      // Long enough to compile what is in view, and then as long as the surroundings take. A stuck loader must not lock the door.
      if (waiting && !warm && ctx.local && ++warmFrames >= 36 && (now - (warmFrom ||= now) > 180_000 || modules.every((module) => {
        try {
          const settled = module.settled;
          return typeof settled === 'function' ? settled.call(module, ctx) : settled ?? true;
        } catch (error) { held.note(module.name + ' settled', error); return true; }
      }))) { warm = true; warmed(); }
    };
    void renderer.setAnimationLoop(() => {
      try { picture(); } catch (error) { if (held.note('loop', error) >= HOPELESS) recover('The picture', error); }
    });

    // Read by the bench and by automated checks.
    Object.assign(window, { __game: { ctx, modules, THREE, input, view, predictor, net, tape, lab, pause: (on: boolean) => { paused = on; }, ready: true } });
    lab?.start({ ctx, modules, input, view });
    // Behind the card the simulation waits, but building fades and the camera need real time.
    // The recorder starts the tape only after this promise resolves.
    if (preroll) { await firstView; waiting = false; render.playing = true; ctx.preroll = false; }
    if (card) {
      if (!net) await firstView;
      // With friends everybody has said already that he plays. Only a browser that keeps its sound until it is clicked asks once more.
      if (!net || !await soundIsFree()) await card.start();
      void input.capture();
    }
    if (net?.loaded(missionId) && !ctx.snapshot && card) {
      const room = net, on = card, names = () => on.say(waitingFor(room.roster, room.playerId));
      net.onRoster(names);
      await begun;
      net.onRoster(() => {});
    }
    if (card) { card.open(); waiting = false; render.playing = true; }
    startDetail?.();
    if (playing && 'ensureAll' in assets) void assets.ensureAll().catch((error) => console.warn('Offline install incomplete', error));
  }
}
