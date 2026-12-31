import { otherGame } from '../../lab/build.ts';
import './lab.css';
import type * as THREE from 'three/webgpu';
import { WEAPONS, WEATHERS, TICK_DT } from '../../shared/constants.ts';
import type { InputFrame, SessionConfig, SimEvent, Snapshot, Vec3, WeaponId, WeatherId } from '../../shared/types.ts';
import { isJunk } from '../../shared/toss.ts';
import { acts, actOf, type Inside } from '../../lab/adapter.ts';
import { settle, Tape, type Command, type Recipe, type Recording } from '../../lab/session.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import type { Input } from '../core/input.ts';
import type { Level } from '../core/level.ts';
import type { Broken, SoloTransport } from '../core/solo.ts';
import { bodies } from '../characters/players/api.ts';
import { Anatomy } from './anatomy.ts';
import { between, replayStart } from './look.ts';
import type { FromLab, ToLab } from './worker.ts';
import { Panel } from './panel.ts';
import { picture, reports } from './report.ts';

declare const __SIM_BUILD__: string;
export let BUILD = typeof __SIM_BUILD__ === 'string' ? __SIM_BUILD__ : 'unknown';

interface View { yaw: number; pitch: number; /** A recording says where it looks. */ taped?: boolean }
export interface Running { ctx: ClientContext; modules: ClientModule[]; input: Input; view: View }

/** Everything the lab adds to the game loop. The game calls these and knows nothing else about it. */
export async function openLab(params: URLSearchParams, ui: HTMLElement) {
  // While files are being edited the number has to be asked for each time.
  if (import.meta.env.DEV) BUILD = await fetch('/lab/build').then((r) => r.text(), () => BUILD);
  const id = params.get('report');
  if (id && !/^[\w-]{4,80}$/.test(id)) throw new Error('Bad report name');
  const replay = id ? await reports.recording(id) : null;
  return new Lab(params, ui, replay);
}

export class Lab {
  readonly replay: Recording | null;
  readonly params: URLSearchParams;
  recipe!: Recipe;
  level: Level | null = null;
  game: Running | null = null;
  speed = 1;
  /** Steps to take while stopped. */
  steps = 0;
  flying = false;
  /** The screen's own count of steps since the act began. */
  tick = 0;
  shownTick = 0;
  apart: number | null = null;
  inside: Inside | null = null;
  frames: { every: number; cpu: number }[] = [];
  events: { tick: number; event: SimEvent }[] = [];
  /** Set by tools/lab/film.ts: no lab on the picture, and time stands still until the camera is running. */
  readonly filming: boolean;
  /** The step at which a film stops. */
  until = Infinity;
  /** One row for each picture shown while filming: when, step, ms since the last, main thread ms, camera (3), yaw, pitch, player hidden, lens in a wall, scene, share of the full width, ms the graphics chip needed. */
  readonly film: number[][] = [];
  get build() { return BUILD; }
  /** Looks at the bodies a few times a second while filming. */
  readonly anatomy = new Anatomy();
  private pictures = 0;
  /** Whose eyes. A recording of several players can be watched from each of them. */
  readonly as: number;
  readonly toggles = { god: false, ammo: false, freeze: false };
  private ui: HTMLElement;
  private worker!: Worker;
  private tape: Tape | null = null;
  private panel: Panel | null = null;
  private waitFor: ((m: Extract<FromLab, { type: 'report' }>) => void) | null = null;
  private wantPicture: ((picture: string | null) => void) | null = null;
  private kept: [number, number] = [0, 0];
  private fly = { at: [0, 0, 0] as [number, number, number], keys: new Set<string>() };
  private note: HTMLElement;

  constructor(params: URLSearchParams, ui: HTMLElement, replay: Recording | null) {
    this.params = params; this.ui = ui; this.replay = replay; this.filming = params.has('film');
    this.as = Math.max(0, Math.min((replay?.recipe.players.length ?? 1) - 1, Number(params.get('as')) || 0));
    this.note = document.createElement('div');
    this.note.className = 'lab-say';
    this.note.textContent = 'Loading';
    ui.append(this.note);
  }

  get campaign() { return this.replay?.recipe.campaign; }
  /** Watching a recording that has not reached its end. */
  get watching() { return !!this.tape; }
  get over() { return !!this.tape && this.tick >= this.tape.length; }

  async transport(config: SessionConfig, level: Level | null): Promise<SoloTransport> {
    const { params, replay } = this, number = (key: string) => (params.has(key) && Number.isFinite(Number(params.get(key))) ? Number(params.get(key)) : undefined);
    const weapons = params.get('weapons')?.split(',').filter((w): w is WeaponId => (WEAPONS as readonly string[]).includes(w));
    const weather = params.get('weather') as WeatherId | null;
    // Friends who only stand there, for trying alone what needs a second one. See worker.ts.
    const mates = (['aadin', 'mohit', 'dhruv'] as const).map((character, i) => ({ id: i + 1, character, name: character }));
    this.level = level;
    this.recipe = replay?.recipe ?? {
      mission: config.mission, seed: number('seed') ?? 1, players: [...config.players, ...mates.slice(0, number('friends') ?? 0)],
      ...(params.get('act') && { act: params.get('act')! }), ...(weapons?.length && { weapons }),
      ...(number('hour') !== undefined && { hour: number('hour') }), ...(number('soldiers') !== undefined && { soldiers: number('soldiers') }),
      ...(weather && WEATHERS.includes(weather) && { weather }),
    };
    // The hands and the belt on screen count the same guns as the simulation.
    if (level && this.recipe.weapons?.length) level.mission = { ...level.mission, weapons: this.recipe.weapons };
    let from = 0;
    if (replay) {
      this.tape = Tape.unpack(replay.inputs, replay.recipe.players.length);
      from = replayStart(replay.ticks, number('from'));
      this.tick = this.shownTick = from;
    }
    const worker = (this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
    let onSnapshot = (_: Snapshot) => {}, onEvents = (_: SimEvent[]) => {}, onReset = (_: Broken) => {};
    await new Promise<void>((resolve, reject) => {
      worker.onerror = (e) => { this.say(`The simulation stopped: ${e.message}`); reject(new Error(e.message)); };
      worker.onmessage = ({ data }: MessageEvent<FromLab>) => {
        if (data.type === 'listening') this.post({ type: 'start', recipe: this.recipe, replay, from, ground: level?.ground ?? null, tiles: level?.tiles ?? [], parked: level?.parked ?? null, trunks: level?.trunks ?? null, props: level?.props ?? null, cityIndex: level?.cityIndex ?? null, cuts: level?.cuts ?? [] });
        else if (data.type === 'ready') resolve();
        else if (data.type === 'failed') { console.error('Simulation failed:', data.message); this.say(`The simulation stopped: ${data.message.split('\n')[0]}`); reject(new Error(data.message)); }
        else if (data.type === 'loading') this.say(`Playing up to the moment  ${Math.round(data.done * 100)}%`);
        else if (data.type === 'inside') this.inside = data.inside;
        else if (data.type === 'report') { this.waitFor?.(data); this.waitFor = null; }
        else {
          this.shownTick = data.tick; this.apart = data.apart;
          if (data.broken) onReset(data.broken);
          onSnapshot(data.snapshot);
          for (const event of data.events) this.events.push({ tick: data.tick, event });
          if (this.events.length > 400) this.events.splice(0, this.events.length - 400);
          if (data.events.length) onEvents(data.events);
        }
      };
    });
    return {
      playerId: this.recipe.players[this.as].id, latencyMs: 0,
      send: (frame) => this.post({ type: 'input', frame, look: this.game ? [this.game.view.yaw, this.game.view.pitch] : [frame.yaw, frame.pitch] }),
      onSnapshot(listener) { onSnapshot = listener; }, onEvents(listener) { onEvents = listener; }, onReset(listener) { onReset = listener; },
      close() { worker.terminate(); },
    };
  }

  post(message: ToLab) { this.worker.postMessage(message); }
  command(command: Command) { this.post({ type: 'command', command }); }
  say(text: string, seconds = 0) {
    this.note.textContent = text;
    if (seconds) setTimeout(() => { if (this.note.textContent === text) this.note.textContent = ''; }, seconds * 1000);
  }

  // ---- Called by the game loop ----

  /** How fast time runs. The first step always happens, so that there is a picture. */
  rate() {
    if (!this.game?.ctx.snapshot) return 1;
    if (this.steps > 0) return -1;
    return this.speed;
  }
  /** Seconds of play to add for a frame that took `passed`. */
  time(passed: number) {
    const rate = this.rate();
    if (rate >= 0) return passed * rate;
    this.steps--;
    return TICK_DT;
  }
  /** The input that counts: the recorded one while watching, nothing while flying. */
  frame(frame: InputFrame): InputFrame {
    const { tape } = this;
    this.tick++;
    if (this.tick >= this.until) this.speed = 0;
    if (tape && this.tick <= tape.length) {
      const f = { ...tape.frame(this.tick - 1, this.as), seq: frame.seq };
      if (this.tick === tape.length) this.finished();
      return f;
    }
    return settle(this.flying ? { ...frame, moveX: 0, moveY: 0, buttons: 0 } : frame);
  }
  /** Before the camera: while watching it looks where the player looked. */
  look(view: View, alpha: number) {
    const { tape } = this;
    if (!tape || this.flying || !this.tick) return;
    const last = Math.min(tape.length, this.tick);
    view.taped = true;
    [view.yaw, view.pitch] = between(tape.look(Math.max(0, last - 2), this.as), tape.look(last - 1, this.as), alpha);
  }
  camera(camera: THREE.PerspectiveCamera, dt: number) {
    if (!this.flying || !this.game) return;
    const { view } = this.game, { at, keys } = this.fly, on = (k: string) => (keys.has(k) ? 1 : 0), step = dt * (keys.has('ShiftLeft') ? 40 : 9);
    const x = on('KeyD') - on('KeyA'), z = on('KeyS') - on('KeyW'), y = on('Space') - on('KeyC'), c = Math.cos(view.yaw), s = Math.sin(view.yaw), flat = Math.cos(view.pitch);
    at[0] += (x * c + z * s * flat) * step; at[1] += (y - z * Math.sin(view.pitch)) * step; at[2] += (-x * s + z * c * flat) * step;
    camera.position.fromArray(at);
    camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  }
  /** Right after drawing. */
  drawn(every: number, cpu: number) {
    if (this.wantPicture) { this.wantPicture(picture(this.game!.ctx.renderer.domElement as HTMLCanvasElement)); this.wantPicture = null; }
    this.frames.push({ every, cpu });
    if (this.frames.length > 900) this.frames.splice(0, 300);
    if (this.filming && ++this.pictures % 9 === 0) this.anatomy.look(this.game!.ctx, this.game!.modules, this.tick);
    if (this.filming) this.film.push([performance.now(), this.tick, every, cpu, ...this.witness(), ...this.sharp()]);
    this.panel?.draw();
  }
  /** Siege engines are soldiers to the simulation, so no wall stops the camera there. Rough boxes: trebuchet, ballista, ram, tower, mantlet. */
  private behindEngine(eye: number[], d: number[], far: number): boolean {
    const v = this.game!.ctx.snapshot!.soldiers, SIZE = [[1.5, 3, 2.5], [0.7, 1.4, 1], [1.2, 2.2, 2.6], [2, 7, 2.2], [1.1, 2.1, 0.3]];
    for (let i = 0; i < v.count; i++) {
      const kind = v.engine?.[i];
      if (!kind || (v.x[i] - eye[0]) ** 2 + (v.z[i] - eye[2]) ** 2 > 200) continue;
      const [w, h, l] = SIZE[kind - 1], c = Math.cos(v.yaw[i]), s = Math.sin(v.yaw[i]);
      for (let t = 0; t <= far - 0.4; t += 0.15) { const x = eye[0] + (d[0] * t) / far - v.x[i], y = eye[1] + (d[1] * t) / far - v.y[i], z = eye[2] + (d[2] * t) / far - v.z[i]; if (y > 0.3 && y < h && Math.abs(x * c - z * s) < w && Math.abs(x * s + z * c) < l) return true; }
    }
    return false;
  }
  /** How large the game draws right now, and what the graphics chip needed for one of the last pictures. */
  private sharp(): number[] {
    const { __lean: lean, __render: full } = window as { __lean?: { lean: { share: number } }; __render?: { scale: number; gpu: { total: number } } };
    return [lean?.lean.share ?? full?.scale ?? 0, full?.gpu.total ?? 0];
  }
  /** Where the lens is, and whether it can see the player. */
  private witness(): number[] {
    const { ctx } = this.game!, { x, y, z } = ctx.camera.position, me = ctx.local, world = this.level?.world, scene = ctx.film?.active ? 1 : 0;
    let hidden = 0;
    if (me && me.state.vehicle === null && !scene) {
      hidden = 1;
      // Head, chest and hip. One of them in sight is enough.
      for (const up of [1.55, 1.15, 0.8]) {
        const d = [me.position[0] - x, me.position[1] + up - y, me.position[2] - z], far = Math.hypot(...d) || 1, hit = ctx.world.raycast([x, y, z], [d[0] / far, d[1] / far, d[2] / far], far);
        if ((!hit || hit.distance > far - 0.35) && !this.behindEngine([x, y, z], d, far)) hidden = 0;
      }
    }
    return [x, y, z, me?.yaw ?? 0, me?.pitch ?? 0, hidden, world?.blocked(x, y - 0.05, z, 0.03, 0.1) ? 1 : 0, scene];
  }

  /** The game is ready. A person starts it with a click, a recording starts by itself. */
  start(game: Running) {
    this.game = game;
    this.panel = new Panel(this, this.ui);
    Object.assign(window, { __lab: this, __bodies: bodies });
    if (this.filming) { this.speed = 0; this.say(''); return; }
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      this.fly.keys.add(e.code);
      if (e.code === 'F8' && !e.repeat) { e.preventDefault(); void this.report(); }
      else if (e.code === 'KeyL' && !e.repeat) this.panel!.toggle();
      else if (e.code === 'KeyP' && !e.repeat) this.pace(this.speed ? 0 : 1);
      else if (e.code === 'Period') this.step();
    });
    window.addEventListener('keyup', (e) => this.fly.keys.delete(e.code));
    window.addEventListener('blur', () => this.fly.keys.clear());
    if (this.replay) {
      // An empty line takes away what stood there.
      this.say(otherGame(this.replay.build, BUILD) ?? '');
      return;
    }
    for (const id of this.params.get('down')?.split(',') ?? []) if (this.recipe.players.some((p) => p.id === Number(id))) this.command({ do: 'down', player: Number(id) });
    // For trying one thing in one place: `at=x,y,z` puts him there, `holds=bottle` in his hand, `man=x,y,z` somebody to throw it at.
    const what = this.params.get('holds') ?? '', place = (key: string) => { const n = this.params.get(key)?.split(',').map(Number); return n?.length === 3 && n.every(Number.isFinite) ? n as Vec3 : undefined; };
    const to = place('at'), man = place('man');
    if (to) this.command({ do: 'teleport', player: this.recipe.players[0].id, to });
    if (isJunk(what)) this.command({ do: 'holds', player: this.recipe.players[0].id, what });
    if (man) this.command({ do: 'spawn', units: ['levy'], at: man });
    if (navigator.webdriver || this.params.has('go')) { this.say(''); return; }
    this.speed = 0;
    this.say('Click to start.  L opens the lab.  F8 reports a problem.');
    const go = () => { if (!document.pointerLockElement) return; document.removeEventListener('pointerlockchange', go); this.speed = 1; this.say(''); };
    document.addEventListener('pointerlockchange', go);
  }

  // ---- What the panel and the keys do ----

  pace(speed: number) { this.speed = speed; this.panel?.refresh(); }
  step() { this.speed = 0; this.steps++; this.panel?.refresh(); }
  toggle(what: keyof Lab['toggles']) {
    if (this.watching) return;
    this.toggles[what] = !this.toggles[what];
    this.command({ do: what, on: this.toggles[what] });
  }
  setFly(on: boolean) {
    const { view, ctx } = this.game!;
    this.flying = on;
    if (on) { this.kept = [view.yaw, view.pitch]; this.fly.at = ctx.camera.position.toArray(); } else [view.yaw, view.pitch] = this.kept;
  }
  /** The point in the middle of the picture. */
  aim(): [number, number, number] | null {
    const { ctx } = this.game!, e = ctx.camera.matrixWorld.elements;
    const hit = ctx.world.raycast(ctx.camera.position.toArray(), [-e[8], -e[9], -e[10]], 400);
    if (!hit) { this.say('Nothing to stand on there.', 2); return null; }
    return [hit.point[0] + hit.normal[0] * 0.6, hit.point[1] + 0.05, hit.point[2] + hit.normal[2] * 0.6];
  }
  /** Builds the act again from nothing. The recording begins again with it. */
  again(act = this.recipe.act) {
    const { act: _, ...rest } = this.recipe;
    this.recipe = { ...rest, ...(act && { act }) };
    this.tape = null; this.tick = 0; this.events = [];
    this.toggles.god = this.toggles.ammo = this.toggles.freeze = false;
    this.post({ type: 'again', recipe: this.recipe });
    if (!this.speed) this.steps++;
    this.panel?.refresh();
  }
  next() {
    const list = this.level ? acts(this.level.mission) : [], now = this.game?.ctx.snapshot ? actOf(this.game.ctx.snapshot) : '';
    const at = list.findIndex((a) => a.id === now);
    if (at + 1 < list.length) this.again(list[at + 1].id); else this.say('This is the last act.', 2);
  }
  /** From here the person plays, with everything as it was. */
  takeOver() {
    this.tape = null;
    this.post({ type: 'live' });
    this.speed = 1;
    this.say('');
    void this.game!.input.capture();
    this.panel?.refresh();
  }
  private finished() {
    this.speed = 0;
    if (this.filming) return;
    // The last answer from the worker says whether it matched all the way.
    setTimeout(() => { this.say(this.apart === null ? 'The moment. Identical to the recording.' : `Different from the recording since ${(this.apart / 30).toFixed(0)} s.${this.replay!.build === BUILD ? '' : ' It was made on another build.'}`); this.panel?.refresh(); }, 120);
  }

  async report() {
    const { ctx } = this.game!, speed = this.speed, me = ctx.snapshot?.players[0];
    if (this.waitFor) return;
    this.speed = 0;
    const image = new Promise<string | null>((resolve) => { this.wantPicture = resolve; });
    const state = new Promise<Extract<FromLab, { type: 'report' }>>((resolve) => { this.waitFor = resolve; });
    this.post({ type: 'report', build: BUILD });
    const line = document.createElement('div'), input = document.createElement('input');
    line.className = 'lab-line';
    Object.assign(input, { type: 'text', maxLength: 300, placeholder: 'What is wrong? Enter saves.', autocomplete: 'off', spellcheck: false });
    line.append(input);
    this.ui.append(line);
    document.exitPointerLock();
    input.focus();
    // Saved before anything is typed. Closing the tab now loses nothing.
    const saved = (async () => {
      const [shot, { recording, snapshot }] = await Promise.all([image, state]), every = this.frames.slice(-600).map((f) => f.every), sorted = [...every].sort((a, b) => a - b);
      return reports.save({
        meta: { by: 'person', mission: this.recipe.mission, act: actOf(snapshot), note: '', ticks: recording.ticks, build: BUILD, at: me ? me.position.map((v) => +v.toFixed(2)) : [], tier: ctx.tier, size: `${innerWidth}x${innerHeight}`, p95: +(sorted[Math.floor(sorted.length * 0.95)] ?? 0).toFixed(1) },
        recording, picture: shot, state: { snapshot, frames: this.frames.slice(-600).map((f) => +f.every.toFixed(1)), events: this.events },
      });
    })();
    const text = await new Promise<string>((resolve) => { input.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') resolve(input.value.trim()); else if (e.key === 'Escape') resolve(''); }; });
    line.remove();
    try { const { id } = await saved; if (text) await reports.note(id, text); this.say('Saved. It is in the lab.', 3); } catch (error) { console.error(error); this.say(`Not saved: ${error instanceof Error ? error.message : error}`); }
    this.speed = speed;
    if (!this.replay && speed) void this.game!.input.capture();
  }
}
