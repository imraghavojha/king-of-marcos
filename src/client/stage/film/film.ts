import * as T from 'three/webgpu';
import type { ClientContext, FilmControl } from '../../core/context.ts';
import type { SimEvent, Vec3 } from '../../../shared/types.ts';
import { ANIMS } from '../../../shared/constants.ts';
import type { Animator } from '../../characters/players/animator.ts';
import type { Rig } from '../../characters/players/skeleton.ts';
import { smooth } from '../../characters/players/maths.ts';
import { bodies } from '../../characters/players/api.ts';
import { render, type Grade } from '../../render/api.ts';
import { facing } from '../../core/curtain.ts';
import { clear } from './clearance.ts';
import { clearHeading } from './heading.ts';
import { sound } from '../lines.ts';
import type { Frame } from '../score.ts';
import type { Touch } from './touch.ts';
import type { Gaze } from './gaze.ts';
import type { Walks } from './walk.ts';
import { Actor, type Performance, type Place } from './actor.ts';
import { riding, type Riding } from './compose.ts';
import { drift, number, point, type Key } from './tracks.ts';

/** One take. Times count from the start of the scene, so that a take can start in the middle of an action. */
export interface Shot {
  at: number;
  eye: Key<Vec3>[];
  look: Key<Vec3>[];
  /** Height of the picture in degrees. 50 mm is 27, 85 mm is 16, 35 mm is 38. */
  lens: Key<number>[];
  /** What is sharp. Left out, everything is. `range` and `spread` as in render.lens. */
  focus?: Key<Vec3>[]; range?: number; spread?: number;
  /** The camera tilts to its side, in degrees: 90 lies on its right ear. */
  roll?: Key<number>[];
  /** How much the operator's hands move: 0 a tripod, 1 held still, 3 hurried. */
  hand?: number;
  /** This take happens somewhere else than the scene, for example at the player's head. Asked when the take starts. */
  place?: (ctx: ClientContext, head: Vec3, riding?: Riding | null) => Place;
  /** The look of this take alone, over the scene's: a brighter face, thinner mist. */
  grade?: Look;
}
/** `fill` is the soft light beside the lens that keeps near things readable during play (about 0.35 to 0.65). In a scene it flattens faces, so scenes have 0.15 unless they say otherwise. */
export type Look = Partial<Pick<Grade, 'stops' | 'contrast' | 'saturation' | 'vignette' | 'grain' | 'warmth' | 'haze'>> & { fill?: number };
export interface Line { at: number; seconds: number; text: string; speaker: string }
export interface Noise { at: number; id: string; position: Vec3 }
export interface Scene {
  /** A function is asked when the scene starts, for scenes that happen wherever the player is. `origin` and `yaw` are read every frame, so a place made of getters can ride on a bus. */
  place: Place | ((ctx: ClientContext) => Place);
  shots: Shot[];
  /** When the player has control, and how long the camera takes to come back to them. The way back may start earlier. */
  control: number; home: [from: number, to: number];
  /** Where the player looks when it ends. */
  facing: [yaw: number, pitch: number];
  /** Seconds in which the picture leaves the player's own camera, so that it begins without a cut. */
  leave?: number;
  /** The mission ends with this scene. The picture goes dark at `black`, in the middle of a movement, and stays dark. */
  black?: number;
  /** The scene explicitly rides with the vehicle. */
  aboard?: boolean;
  /** This ending starts while the mission is live. An early skip must still show the action until it finishes. */
  resumeOnSkip?: boolean;
  /** Cut on the same frame that the simulation changes the set, even if the picture clock ran ahead. */
  cutOn?: { signal: string; at: number; follow?: boolean };
  /** Name of the mission, small, for three seconds after the player has control. */
  name?: string;
  /** Large, over the picture. */
  title?: { at: number; until: number; text: string };
  star?: Performance;
  /** Shared blocking for a scene where the whole crew is in the shot. */
  cast?(position: Vec3): { show: Performance; place: Place } | undefined;
  /** The picture is what the player sees, so their own body is not in it. */
  unseen?: boolean;
  /** The picture's own look, on top of the mission's. It goes when the camera goes. */
  grade?: Look;
  /** Seconds in which that look still goes after the player has control. Without it the picture grows brighter in the very moment of the hand-over, and says that the film is over. */
  linger?: number;
  lines?: Line[];
  /** Where the lines come from: the phone, a doorway. */
  voice?: Vec3;
  noises?: Noise[];
  /** Things on the set. `root` stands in the scene's frame. Built once while the mission loads and then kept hidden, so nothing is made during play. */
  dress?(root: T.Group, ctx: ClientContext): SetPiece;
}
/** Lights, smoke and everything else that counts while it exists belong in `begin`, and go again in `end`. A scene can play more than once. */
export interface SetPiece {
  /** What `end` leaves visible stays on the set until the mission starts again. */
  stays?: boolean;
  /** People and props the staging already knows, as notes in this frame's score. */
  staged?(f: Frame, t: number): void;
  begin?(ctx: ClientContext): void; update?(t: number, dt: number, actor: Actor, ctx: ClientContext): void; end?(): void }

/** How much of a scene's look is left when the player has control, if it lingers. */
const LEFT = 0.6;
const HOLD = 0.45, SKIP = ['Space', 'KeyE', 'Enter'];
// Release and completion are observed on different frames. Leave room
// for one late frame (the game caps the camera step at 100 ms).
const HANDOFF = 0.4;
const tinted = (usual: Grade, tint: Partial<Grade>, much: number): Grade => {
  const mixed: Grade = { ...usual }; for (const [name, value] of Object.entries(tint) as [keyof Omit<Look, 'fill'>, number][]) mixed[name] = usual[name] + (value - usual[name]) * much;
  return mixed;
};
const eye = new T.Vector3(), turn = new T.Quaternion(), homeTurn = new T.Quaternion(), look = new T.Matrix4(), UP = new T.Vector3(0, 1, 0), away = new T.Vector3(), shake = new T.Euler();
const STYLE = `
#ui.filming .hud, #ui.over .hud { opacity: 0; }
#ui.filming .hud, #ui.over .hud { transition: none; }
#ui .hud { transition: opacity .5s; }
.film { position: absolute; inset: 0; pointer-events: none; }
.film .dark { position: absolute; inset: 0; background: #000; opacity: 0; }
.film .veil { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 42%, #fffdf6 0%, #f3ede0 45%, #cfc9bd 100%); mix-blend-mode: screen; opacity: 0; }
.film .say { position: absolute; bottom: 13%; left: 50%; transform: translateX(-50%); width: max-content; max-width: min(34em, 86%); text-align: center; text-wrap: balance; zoom: var(--u, 1); font-size: 21px; text-shadow: var(--edge); opacity: 0; transition: opacity .2s; }
.film .say.on { opacity: 1; }
.film .skip { position: absolute; right: 36px; bottom: 30px; zoom: var(--u, 1); font-size: 16px; opacity: 0; transition: opacity .25s; text-shadow: var(--edge); }
.film .skip.on { opacity: .9; }
.film .name { position: absolute; left: 44px; bottom: 40px; zoom: var(--u, 1); font-size: 19px; font-weight: 600; letter-spacing: .02em; opacity: 0; transition: opacity 1s; text-shadow: var(--edge); }
.film .name.on { opacity: .92; }
#ui:has(.goal.on) .film .name { opacity: 0; transition: none; }
.film .title { position: absolute; left: 0; right: 0; top: 27%; text-align: center; font-size: clamp(34px, 6.4vw, 104px); font-weight: 300; letter-spacing: .34em; text-indent: .34em; color: #f4ede0; text-shadow: 0 0 34px rgb(20 8 2 / .55); opacity: 0; }
.film .skip i { display: block; height: 2px; margin-top: 5px; background: currentColor; transform-origin: left; transform: scaleX(0); }`;

/** Friends who begin together do so within half a second, each behind his own card. Whoever comes later than that joins the others. */
const LATE = 0.5;
/** Plays one scene at a time on this machine. The simulation runs on, and nothing here ever reaches it. */
export class Film implements FilmControl {
  private heading: [number, number] = [0, 0];
  /** Whether the lens glides into the first take, and how it comes back: decided once, when it sets out. */
  private leaves: boolean | null = null; private comes: 'slides' | 'cuts' | 'there' | null = null;
  private stalled = 0;
  private progressTick = -1;
  private cueWait = 0;
  private cut = false;
  /** One discontinuity, consumed once by the stage after the camera moves. */
  takeCut() { const changed = this.cut; this.cut = false; return changed; }
  private scene: Scene | null = null; private t = 0; private set: SetPiece | null = null; private stand: T.Group | null = null;
  private readonly sets = new Map<Scene, { root: T.Group; set: SetPiece }>();
  private readonly root = new T.Group(); private readonly actor = new Actor();
  /** Joined late: the tick at which it began for the others. */
  private since: number | null = null;
  private shot = -1; private ended = true; private startTick = -1; private heard = 0; private said = 0;
  /** A menu lay over it a frame ago, and the pad's button is still down from there. */
  private under = false; private kept = false;
  private keys = new Set<string>(); private held = 0; private hint = 0; private black = 0; private skipping = false; private health = 100;
  private dom: { root: HTMLElement; dark: HTMLElement; veil: HTMLElement; say: HTMLElement; skip: HTMLElement; hold: HTMLElement; bar: HTMLElement; name: HTMLElement; title: HTMLElement } | null = null;
  private usual: Grade | null = null; private place: Place = { origin: [0, 0, 0], yaw: 0 }; private named = 0;
  /** A look that is still going: what it was, and `mine` to notice when the mission has put another one in its place. */
  private after: { tint: Partial<Grade>; usual: Grade; mine: Grade; t: number; seconds: number } | null = null;
  /** An ending has been seen: the picture stays dark until the next mission. */
  private dark = false;
  private lens: { distance: number; range: number; spread: number } | null = null;

  init(ctx: ClientContext) {
    // No page, no scenes: tests run the rest of the stage without one.
    if (typeof document === 'undefined') return;
    this.now = ctx; ctx.film = this; this.root.name = 'Film'; ctx.scene.add(this.root);
    const make = (tag: string, name: string, parent: HTMLElement) => { const e = document.createElement(tag); e.className = name; parent.append(e); return e; };
    const style = document.createElement('style'); style.textContent = STYLE; document.head.append(style);
    const root = make('div', 'film', ctx.ui), veil = make('div', 'veil', root), dark = make('div', 'dark', root), say = make('div', 'say', root), skip = make('div', 'skip', root), hold = make('span', '', skip), bar = make('i', '', skip), name = make('div', 'name', root), title = make('div', 'title', root);
    this.dom = { root, dark, veil, say, skip, hold, bar, name, title };
    // The held skip must not become a jump or a use on the first free step.
    window.addEventListener('keydown', (e) => {
      // A card or a menu in front of it has the keys. And who is still holding the one he pressed there has not asked for anything here.
      if (!this.holds || this.covered) return;
      if (!e.repeat) { this.keys.add(e.code); this.hint = 2.5; }
      if (SKIP.includes(e.code)) { e.preventDefault?.(); e.stopImmediatePropagation?.(); }
    }, true);
    window.addEventListener('keyup', (e) => this.keys.delete(e.code)); window.addEventListener('blur', () => this.keys.clear());
  }
  get holds() { return !!this.scene && this.t < this.scene.control; }
  get active() { return !!this.scene && !this.ended; }
  /** This scene is itself the end of a mission. */
  get closes() { return this.active && this.scene!.black !== undefined; }
  private get covered() { return !!this.now?.ui.querySelector('.screen:not([hidden]):not(.off)'); }
  get names() { return this.named > 0; }
  get facing() { return this.holds ? this.heading : null; }
  /** Seconds into the scene, for tests. */
  get time() { return this.t; }

  /** While the mission loads. The renderer's parade finds the hidden things and writes their shaders behind the title card. */
  build(scene: Scene, ctx: ClientContext) {
    if (!scene.dress || this.sets.has(scene)) return;
    const root = new T.Group(); root.visible = false; this.root.add(root); this.sets.set(scene, { root, set: scene.dress(root, ctx) });
  }
  /** The set stands in the scene's frame, also when that frame drives. */
  private carry() { if (this.stand) { const { origin, yaw } = this.place; this.stand.position.set(origin[0], origin[1], origin[2]); this.stand.rotation.set(0, yaw, 0); this.stand.updateMatrixWorld(true); } }
  /** False when the player is in danger: then there is no scene. `since`: it runs since that tick on the screens of the others, and he joins it where they are. False too when it is over by then. */
  play(scene: Scene, ctx: ClientContext, since?: number): boolean {
    const late = since === undefined ? 0 : ((ctx.snapshot?.tick ?? 0) - since) / 30;
    if (late >= scene.control || danger(ctx, scene)) return false;
    this.stop(ctx); this.settle(); this.gaze?.reset(); this.walks?.reset();
    this.heading = [...scene.facing];
    if (ctx.world && ctx.local && ctx.local.state.vehicle == null && scene.black === undefined) {
      const yaw = scene.facing[0], goal = facing(ctx.local.position, ctx.snapshot?.objective?.target, ctx.world, yaw) ?? yaw;
      // Respect an authored turn to a guide, door or set piece off the direct route.
      this.heading[0] = clearHeading(ctx.world, ctx.local.position, Math.cos(goal - yaw) > 0.94 ? goal : yaw, ctx.local.shoulder);
    }
    this.cut = true;
    this.cueWait = this.stalled = 0;
    this.progressTick = ctx.snapshot?.tick ?? -1;
    this.place = typeof scene.place === 'function' ? scene.place(ctx) : scene.place;
    this.scene = scene; this.close = false; this.t = 0; this.named = 0; this.ended = false; this.leaves = this.comes = null; this.shot = -1; this.heard = this.said = 0; this.held = 0; this.hint = 2.5; this.skipping = false;
    this.startTick = ctx.snapshot?.tick ?? 0;
    this.since = late > LATE ? since! : null; if (this.since !== null) this.join(scene, late);
    if (ctx.local) { const [x, y, z] = ctx.local.position; if (Math.hypot(this.head[0] - x, this.head[1] - y - 1.6, this.head[2] - z) > 2) this.head = [x, y + 1.66, z]; } this.health = ctx.local?.state.health ?? 100;
    this.build(scene, ctx); const built = this.sets.get(scene); this.set = built?.set ?? null; this.stand = built?.root ?? null;
    if (this.stand) this.stand.visible = true; this.carry(); this.set?.begin?.(ctx);
    ctx.ui.classList.add('filming');
    return true;
  }
  /** In the middle of it. What was heard before is over, what somebody is just saying can still be read. */
  private join(scene: Scene, t: number) {
    this.t = t;
    const noises = scene.noises ?? [], lines = scene.lines ?? [];
    while (this.heard < noises.length && noises[this.heard].at < t) this.heard++;
    while (this.said < lines.length && lines[this.said].at < t) this.dom!.say.textContent = lines[this.said++].text;
  }
  stop(ctx: ClientContext) {
    if (!this.scene) return;
    sound(this.ended ? { id: 'film/end', position: [0, 0, 0], scene: true } : null);
    this.set?.end?.(); if (this.stand) this.stand.visible = !!this.set?.stays; this.set = this.stand = null; this.scene = null; this.ended = true; render.lens = null; this.lens = null;
    if (this.usual) { render.grade = this.usual; this.usual = null; }
    render.fill = null;
    this.keys.clear(); ctx.ui.classList.remove('filming'); this.dom?.say.classList.remove('on'); this.dom?.skip.classList.remove('on'); if (this.dom) this.dom.title.style.opacity = '0';
  }
  /** The lingering look at an end, at once. */
  private settle() { const a = this.after; this.after = null; if (a && render.grade === a.mine) render.grade = a.usual; }
  private fade(dt: number) {
    const a = this.after; if (!a) return; a.t += dt;
    if (render.grade !== a.mine) { this.after = null; return; }
    if (a.t >= a.seconds || this.walks?.busy) { this.settle(); return; }
    render.grade = a.mine = tinted(a.usual, a.tint, LEFT * (1 - smooth(0, a.seconds, a.t)));
  }
  /** The mission starts again, or goes back to a checkpoint: out of the dark. */
  reset(ctx: ClientContext) { this.stop(ctx); this.settle(); for (const { root } of this.sets.values()) root.visible = false; this.dark = false; this.black = this.named = 0; this.cut = true; ctx.ui.classList.remove('over'); }
  events(events: SimEvent[], ctx: ClientContext) {
    if (this.holds && ctx.snapshot?.objective && events.some(e => e.type === 'playerHurt' || e.type === 'playerDowned')) this.yield();
  }
  /** The name comes when the player can already walk. */
  private call(scene: Scene) { if (scene.name && this.named === 0 && this.dom) { this.dom.name.textContent = scene.name; this.named = 3.6; } }
  /** Danger, or a held key: straight to the player. */
  private yield() { this.skipping = true; }
  /** No safe place in this shot. Cover the bad frame before it is drawn. */
  cutAway(ctx: ClientContext) {
    if (!this.scene) return;
    this.dark = this.scene.black !== undefined && !ctx.snapshot?.objective;
    this.cut = true;
    this.black = 1;
    if (this.dom) this.dom.dark.style.opacity = '1';
    render.cut();
    this.stop(ctx);
  }

  camera(dt: number, ctx: ClientContext) {
    this.now = ctx;
    const d = this.dom!, scene = this.scene;
    // Out of the dark again after a skip.
    if (!this.dark) this.black = Math.max(0, this.black - dt / 0.4); d.dark.style.opacity = String(this.black);
    // Nothing of the game shows over a dark ending, whoever else turns `filming` off.
    ctx.ui.classList.toggle('over', this.dark);
    d.veil.style.opacity = scene ? '0' : (this.walks?.veil ?? 0).toFixed(3);
    if (this.named > 0) this.named -= dt; d.name.classList.toggle('on', this.named > 0);
    if (!scene) { this.fade(dt); if (this.dark) return; this.gaze?.apply(ctx); this.walks?.apply(ctx, this.head); return; }
    // Behind the loading card the clock stands still, so the first frame waits for its audience.
    const waiting = !!ctx.ui.querySelector('.card:not(.off)') || (this.t === 0 && (ctx.snapshot?.tick ?? 0) < this.startTick + 2);
    const tick = ctx.snapshot?.tick;
    // Rendering can continue during a paused simulation. Interpolate between
    // snapshots for at most a tenth of a second. End menus own no live clock.
    this.stalled = tick === this.progressTick ? this.stalled + dt : 0;
    this.progressTick = tick ?? -1;
    // For the others it goes on meanwhile.
    if (waiting && this.since !== null && tick !== undefined) this.join(scene, (tick - this.since) / 30);
    if (!waiting && (scene.black !== undefined || this.stalled <= 0.1)) this.t += dt;
    if (!waiting && scene.cutOn && ctx.snapshot) {
      const { signal, at } = scene.cutOn;
      // Hold the last frame of the first shot if the simulation is behind. Never show a frame of the old set from the new camera.
      const cue = ctx.snapshot.told?.find((e) => e.id === signal);
      if (!cue) {
        if (this.t >= at - 0.001 && this.stalled <= 0.1) this.cueWait += dt;
        this.t = Math.min(this.t, at - 0.001);
        // A missed event must not hold the camera forever or reveal the
        // replacement set early. Go back to play, never invent the signal.
        if (this.cueWait >= 6) this.yield();
      }
      // A moving subject on the stage uses snapshot time, even if the host stalls.
      else this.t = scene.cutOn.follow ? at + Math.max(0, ctx.snapshot.tick - cue.at) / 30 : Math.max(at, this.t);
    }
    if (this.holds) {
      const pad = navigator.getGamepads?.().find((p) => p?.mapping === 'standard'), down = !!pad?.buttons[0]?.pressed, covered = this.covered;
      if (covered) this.keys.clear();
      this.kept = down && (this.kept || covered || this.under); this.under = covered;
      const pressed = SKIP.some((k) => this.keys.has(k)) || (down && !this.kept);
      this.held = pressed ? this.held + dt : 0; if (pressed) this.hint = 1;
      this.hint = Math.max(0, this.hint - dt); d.hold.textContent = ctx.usingPad || ctx.ui.classList.contains('pad') ? 'Hold A' : 'Hold Space'; d.skip.classList.toggle('on', this.hint > 0); d.bar.style.transform = `scaleX(${Math.min(1, this.held / HOLD)})`;
      if (this.held >= HOLD || danger(ctx, scene) || (scene.black === undefined && ctx.local && ctx.local.state.health < this.health)) this.yield();
      if (this.skipping) { this.call(scene); this.cutAway(ctx); return; }
    } else { d.skip.classList.remove('on'); ctx.ui.classList.remove('filming'); this.call(scene); }
    const t = this.t, last = scene.black !== undefined ? scene.black + 2.4 : this.comes === 'cuts' ? scene.control : Math.max(Math.min(scene.home[1], scene.control + HANDOFF), scene.control);
    // A final act can still be finishing the event that is on screen.
    // Fade on the authored cue. Only completion can keep the screen dark.
    const objective = ctx.snapshot?.objective;
    const finishing = scene.black !== undefined && !!objective && ctx.level?.mission.acts?.at(-1)?.id === objective.id;
    if (scene.black !== undefined && t > scene.black && (!objective || finishing)) {
      this.dark = !objective;
      this.black = Math.min(1, (t - scene.black) / 0.7);
      d.dark.style.opacity = String(this.black);
    }
    if (scene.title) { const { at, until, text } = scene.title; d.title.textContent = text; d.title.style.opacity = String(smooth(at, at + 1.6, t) * smooth(until, until - 0.9, t)); }
    this.speak(scene, t);
    // 02 and 09 finish 0.3–0.6 s after their last shot. Allow one
    // second for the completion tick. Skip and danger still release now.
    if (t >= last && (!finishing || t >= last + 1)) {
      const usual = this.usual, { fill: _, ...tint } = { ...scene.grade, ...scene.shots.at(-1)!.grade }, seconds = scene.black === undefined ? scene.linger : undefined;
      if (this.comes === 'cuts' || (scene.black === undefined && scene.home[0] > t)) { this.cut = true; render.cut(); }
      this.ended = true; this.stop(ctx);
      if (seconds && usual) this.after = { tint, usual, mine: render.grade = tinted(usual, tint, LEFT), t: 0, seconds };
      return;
    }

    // ---- the take
    let n = scene.shots.length - 1; while (n > 0 && t < scene.shots[n].at) n--;
    if (n !== this.shot) { this.cut = true; this.shot = n; render.cut(); this.spot = scene.shots[n].place?.(ctx, [...this.head], this.riding) ?? null; }
    const s = scene.shots[n], { origin, yaw } = this.spot ?? this.place, c = Math.cos(yaw), q = Math.sin(yaw);
    const world = (p: Vec3, out: T.Vector3) => out.set(origin[0] + p[0] * c + p[2] * q, origin[1] + p[1], origin[2] - p[0] * q + p[2] * c);
    const fov = number(s.lens, t), hand = s.hand ?? 1, wide = fov / 30, from = point(s.eye, t), to = point(s.look, t);
    // Someone is holding this camera: breath in the height, small corrections in the aim. A long lens shows more of them.
    from[0] += drift(t, 31) * 0.004 * hand; from[1] += (Math.sin(t * 1.55) * 0.0025 + drift(t * 1.3, 32) * 0.003) * hand; from[2] += drift(t, 33) * 0.004 * hand;
    world(from, eye); world(to, away);
    look.lookAt(eye, away, UP); turn.setFromRotationMatrix(look);
    homeTurn.setFromEuler(shake.set(drift(t * 1.6, 34) * 0.0042 * hand * wide, drift(t * 1.4, 35) * 0.0048 * hand * wide, drift(t * 0.9, 36) * 0.0045 * hand - (s.roll ? (number(s.roll, t) * Math.PI) / 180 : 0))); turn.multiply(homeTurn);

    // ---- and the way back to the player, without a cut
    // The lens slides there and back only where the way is clear. Where it is not, the take stands until its end, and then the picture cuts.
    const cam = ctx.camera, wanted = cam.fov, here: Vec3 = [eye.x, eye.y, eye.z], there: Vec3 = [cam.position.x, cam.position.y, cam.position.z];
    if (scene.leave && this.leaves === null) this.leaves = !ctx.world || clear(ctx, there, here, scene.leave);
    if (this.leaves && scene.leave && t < scene.leave && ctx.world && !clear(ctx, there, here, scene.leave, true)) { this.leaves = false; this.cut = true; render.cut(); }
    const homing = scene.black === undefined && t >= scene.home[0];
    if (homing && this.comes === null) this.comes = !ctx.world || clear(ctx, here, there, last - t) ? 'slides' : 'cuts';
    // Somebody has stepped into the way: the rest of it at once.
    if (homing && this.comes === 'slides' && ctx.world && !clear(ctx, here, there, last - t, true)) { this.comes = 'there'; this.cut = true; render.cut(); }
    const k = Math.max(scene.black !== undefined || this.comes === 'cuts' ? 0 : this.comes === 'there' ? 1 : smooth(scene.home[0], last, t), scene.leave && this.leaves ? 1 - smooth(0, scene.leave, t) : 0);
    cam.position.lerp(eye, 1 - k); homeTurn.copy(cam.quaternion); cam.quaternion.copy(turn).slerp(homeTurn, k); cam.fov = fov + (wanted - fov) * k;
    // The gameplay lens may clip almost a metre to see past door frames.
    // That would cut away a close subject such as the cup on the roof.
    // The chase camera supplies its own near plane again on every frame.
    cam.near = Math.min(cam.near, 0.08) + Math.max(0, cam.near - 0.08) * smooth(0.85, 1, k);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.close = k < 0.02 && Math.hypot(cam.position.x - this.head[0], cam.position.y - this.head[1], cam.position.z - this.head[2]) < 1.1;
    const focus = s.focus && world(point(s.focus, t), away).distanceTo(eye);
    if (focus === undefined || k > 0.98) this.lens = null;
    else this.lens = { distance: focus, range: (s.range ?? focus * 0.12) * (1 + k * 40), spread: (s.spread ?? 2) * (1 - k * 0.7) };
    render.lens = this.lens;
    const { fill = 0.15, ...tint } = { ...scene.grade, ...s.grade }; render.fill = k > 0.97 ? null : fill + (0.5 - fill) * k;
    if (scene.grade || this.usual || s.grade) {
      render.grade = tinted((this.usual ??= render.grade), tint, scene.linger ? Math.max(1 - k, LEFT) : 1 - k);
    }
  }
  /** After the players have been posed, before the picture is drawn. */
  update(dt: number, ctx: ClientContext) { if (this.scene) { this.carry(); this.set?.update?.(this.t, dt, this.actor, ctx); } }

  /** Before the notes of this frame are drawn. */
  staged(f: Frame) { if (this.touch) this.touch.asked = this.walks?.holds ?? null; if (this.scene) this.set?.staged?.(f, this.t); }
  body(id: number, animator: Animator, rig: Rig, group: T.Group): boolean {
    if (this.scene?.cast && this.active) {
      const player = this.now?.snapshot?.players.find((p) => p.id === id);
      const part = player && this.scene.cast(player.position);
      if (part) {
        const { x, y, z } = group.position;
        this.actor.play(part.show, this.t, part.place, animator, rig, [x, y, z]);
        return this.actor.weight > 0;
      }
    }
    if (id !== this.me) return false;
    { group.updateWorldMatrix(true, false); const h = animator.pose.p; away.set(h[15], h[16] + 0.06, h[17]).applyMatrix4(group.matrixWorld); this.head = [away.x, away.y, away.z]; this.riding = this.now ? riding(this.now, this.head) : null; }
    // Seen through his own eyes: his hands would stand right in front of the lens.
    const own = !!this.scene?.unseen && this.active; if (own || this.hidden) group.visible = !own; this.hidden = own; if (own) return true;
    const star = this.scene?.star, p = group.position;
    if (!star || !this.active) { this.touch?.apply(this.actor, animator, rig, [p.x, p.y, p.z]); return this.active && this.close; }
    this.actor.play(star, this.t, this.place, animator, rig, [p.x, p.y, p.z]);
    return this.actor.weight > 0;
  }
  me = 0; private hidden = false;
  /** A close-up of this player. The game would make a body so near the lens see-through. */
  private close = false;
  /** This player's head in the world, from the last frame. */
  private head: Vec3 = [0, 0, 0]; /** And in the car he sits in. */ private riding: Riding | null = null; private now: ClientContext | null = null; private spot: Place | null = null;
  /** Hands on walls and railings while nothing is wrong. */
  touch: Touch | null = null;
  /** The lens of somebody who stands still and looks. */
  gaze: Gaze | null = null;
  walks: Walks | null = null;
  get pace() { return this.walks?.pace ?? 1; }

  private speak(scene: Scene, t: number) {
    const { origin, yaw } = this.place, c = Math.cos(yaw), q = Math.sin(yaw), say = this.dom!.say, lines = scene.lines ?? [], noises = scene.noises ?? [];
    const out = (p: Vec3): Vec3 => [origin[0] + p[0] * c + p[2] * q, origin[1] + p[1], origin[2] - p[0] * q + p[2] * c];
    while (this.heard < noises.length && t >= noises[this.heard].at) { const n = noises[this.heard++]; sound({ id: n.id, position: out(n.position), scene: true }); }
    while (this.said < lines.length && t >= lines[this.said].at) { const l = lines[this.said++]; say.textContent = l.text; if (l.speaker === 'player') (bodies.get(this.me) as { say?(text: string, seconds: number): void } | undefined)?.say?.(l.text, l.seconds); sound({ id: `voice/${l.speaker}/${this.said}`, position: out(scene.voice ?? [0, 1.5, 0]), scene: true, seconds: l.seconds, text: l.text }); }
    const now = lines[this.said - 1]; say.classList.toggle('on', !!now && t < now.at + now.seconds + 0.25);
  }
}

/** Dead, or on the way out. Somebody who is only knocked down gets up again while the scene still plays. */
const HARMLESS = new Set([ANIMS.indexOf('idle'), ANIMS.indexOf('death'), ANIMS.indexOf('flee')]);
/** A scene must never cost anyone their life. */
function danger(ctx: ClientContext, scene: Scene): boolean {
  const snapshot = ctx.snapshot;
  // A finished mission has no remaining fight. A live ending can still
  // endanger someone, just like an opening.
  if (!snapshot || (scene.black !== undefined && !snapshot.objective)) return false;
  const s = snapshot.soldiers;
  for (const p of snapshot.players) {
    if (p.health <= 0 || p.stance === 'downed' || p.stance === 'dead' || p.draggedBy !== undefined) return true;
    if (p.vehicle != null && !scene.aboard) return true;
    for (let i = 0; i < s.count; i++) {
      if (s.pose?.[i] || HARMLESS.has(s.anim[i])) continue;
      if ((s.x[i] - p.position[0]) ** 2 + (s.y[i] - p.position[1]) ** 2 * 4 + (s.z[i] - p.position[2]) ** 2 < 144) return true;
    }
  }
  return false;
}
