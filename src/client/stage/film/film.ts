import * as T from 'three/webgpu';
import type { ClientContext, FilmControl } from '../../core/context.ts';
import type { SimEvent, Vec3 } from '../../../shared/types.ts';
import type { Animator } from '../../characters/players/animator.ts';
import type { Rig } from '../../characters/players/skeleton.ts';
import { smooth } from '../../characters/players/maths.ts';
import { render, type Grade } from '../../render/api.ts';
import { sound } from '../lines.ts';
import type { Touch } from './touch.ts';
import { Actor, type Performance, type Place } from './actor.ts';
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
  /** How much the operator's hands move: 0 a tripod, 1 held still, 3 hurried. */
  hand?: number;
}
export interface Line { at: number; seconds: number; text: string; speaker: string }
export interface Noise { at: number; id: string; position: Vec3 }
export interface Scene {
  place: Place;
  shots: Shot[];
  /** When the player has control, and how long the camera takes to come back to them. The way back may start earlier. */
  control: number; home: [from: number, to: number];
  /** Where the player looks when it ends. */
  facing: [yaw: number, pitch: number];
  star?: Performance;
  /** The picture's own look, on top of the mission's. It goes when the camera goes. */
  grade?: Partial<Pick<Grade, 'stops' | 'contrast' | 'saturation' | 'vignette' | 'grain' | 'warmth' | 'haze'>>;
  lines?: Line[];
  /** Where the lines come from: the phone, a doorway. */
  voice?: Vec3;
  noises?: Noise[];
  /** Things on the set. `root` stands in the scene's frame. */
  dress?(root: T.Group, ctx: ClientContext): SetPiece;
}
export interface SetPiece { update(t: number, dt: number, actor: Actor, ctx: ClientContext): void; dispose(): void }

const HOLD = 0.55, SKIP = ['Space', 'KeyE', 'Enter'];
const eye = new T.Vector3(), turn = new T.Quaternion(), homeTurn = new T.Quaternion(), look = new T.Matrix4(), UP = new T.Vector3(0, 1, 0), away = new T.Vector3(), shake = new T.Euler();
const STYLE = `
#ui.filming .hud { opacity: 0; }
#ui .hud { transition: opacity .5s; }
.film { position: absolute; inset: 0; pointer-events: none; }
.film .dark { position: absolute; inset: 0; background: #000; opacity: 0; }
.film .say { position: absolute; bottom: 11%; left: 50%; transform: translateX(-50%); max-width: 32em; text-align: center; font-size: 21px; text-shadow: 0 1px 3px rgb(0 0 0 / .85); opacity: 0; transition: opacity .15s; }
.film .say.on { opacity: 1; }
.film .skip { position: absolute; right: 36px; bottom: 30px; font-size: 16px; opacity: 0; transition: opacity .25s; text-shadow: 0 1px 3px rgb(0 0 0 / .85); }
.film .skip.on { opacity: .9; }
.film .skip i { display: block; height: 2px; margin-top: 5px; background: currentColor; transform-origin: left; transform: scaleX(0); }`;

/** Plays one scene at a time on this machine. The simulation runs on, and nothing here ever reaches it. */
export class Film implements FilmControl {
  private scene: Scene | null = null; private t = 0; private set: SetPiece | null = null;
  private readonly root = new T.Group(); private readonly actor = new Actor();
  private shot = -1; private ended = true; private startTick = -1; private heard = 0; private said = 0;
  private keys = new Set<string>(); private held = 0; private hint = 0; private black = 0; private skipping = false; private health = 100;
  private dom: { root: HTMLElement; dark: HTMLElement; say: HTMLElement; skip: HTMLElement; bar: HTMLElement } | null = null;
  private usual: Grade | null = null;
  private lens: { distance: number; range: number; spread: number } | null = null;

  init(ctx: ClientContext) {
    // No page, no scenes: tests run the rest of the stage without one.
    if (typeof document === 'undefined') return;
    ctx.film = this; this.root.name = 'Film'; ctx.scene.add(this.root);
    const make = (tag: string, name: string, parent: HTMLElement) => { const e = document.createElement(tag); e.className = name; parent.append(e); return e; };
    const style = document.createElement('style'); style.textContent = STYLE; document.head.append(style);
    const root = make('div', 'film', ctx.ui), dark = make('div', 'dark', root), say = make('div', 'say', root), skip = make('div', 'skip', root); skip.textContent = 'Hold Space'; const bar = make('i', '', skip);
    this.dom = { root, dark, say, skip, bar };
    window.addEventListener('keydown', (e) => { if (this.holds) { this.keys.add(e.code); if (!e.repeat) this.hint = 2.5; } });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code)); window.addEventListener('blur', () => this.keys.clear());
  }
  get holds() { return !!this.scene && this.t < this.scene.control; }
  get active() { return !!this.scene && !this.ended; }
  get facing() { return this.holds ? this.scene!.facing : null; }
  /** Seconds into the scene, for tests. */
  get time() { return this.t; }

  /** False when the player is in danger: then there is no scene. */
  play(scene: Scene, ctx: ClientContext): boolean {
    this.stop(ctx);
    if (danger(ctx)) return false;
    this.scene = scene; this.t = 0; this.ended = false; this.shot = -1; this.heard = this.said = 0; this.held = this.hint = 0; this.skipping = false;
    this.startTick = ctx.snapshot?.tick ?? 0; this.health = ctx.local?.state.health ?? 100;
    this.root.position.fromArray(scene.place.origin); this.root.rotation.set(0, scene.place.yaw, 0); this.root.updateMatrixWorld(true);
    this.set = scene.dress?.(this.root, ctx) ?? null;
    ctx.ui.classList.add('filming');
    return true;
  }
  stop(ctx: ClientContext) {
    if (!this.scene) return;
    this.set?.dispose(); this.set = null; this.scene = null; this.ended = true; this.root.clear(); render.lens = null; this.lens = null;
    if (this.usual) { render.grade = this.usual; this.usual = null; }
    this.keys.clear(); ctx.ui.classList.remove('filming'); this.dom?.say.classList.remove('on'); this.dom?.skip.classList.remove('on');
  }
  events(events: SimEvent[], ctx: ClientContext) {
    if (this.holds) for (const e of events) if (e.type === 'playerHurt' && e.player === ctx.transport.playerId) this.yield();
  }
  /** Danger, or a held key: straight to the player. */
  private yield() { this.skipping = true; }

  camera(dt: number, ctx: ClientContext) {
    const d = this.dom!, scene = this.scene;
    // Out of the dark again after a skip.
    this.black = Math.max(0, this.black - dt / 0.4); d.dark.style.opacity = String(this.black);
    if (!scene) return;
    // Behind the loading card the clock stands still, so the first frame waits for its audience.
    const waiting = !!ctx.ui.querySelector('.card:not(.off)') || (this.t === 0 && (ctx.snapshot?.tick ?? 0) < this.startTick + 2);
    if (!waiting) this.t += dt;
    if (this.holds) {
      const pad = navigator.getGamepads?.().find((p) => p?.mapping === 'standard'), pressed = SKIP.some((k) => this.keys.has(k)) || !!pad?.buttons[0]?.pressed;
      this.held = pressed ? this.held + dt : 0; if (pressed) this.hint = 1;
      this.hint = Math.max(0, this.hint - dt); d.skip.classList.toggle('on', this.hint > 0); d.bar.style.transform = `scaleX(${Math.min(1, this.held / HOLD)})`;
      if (this.held > HOLD || (ctx.local && ctx.local.state.health < this.health)) this.yield();
      if (this.skipping) { this.black = 1; d.dark.style.opacity = '1'; render.cut(); sound(null); this.stop(ctx); return; }
    } else { d.skip.classList.remove('on'); ctx.ui.classList.remove('filming'); }
    const t = this.t, last = Math.max(scene.home[1], scene.control);
    this.speak(scene, t);
    if (t >= last) { this.ended = true; this.stop(ctx); return; }

    // ---- the take
    let n = scene.shots.length - 1; while (n > 0 && t < scene.shots[n].at) n--;
    if (n !== this.shot) { this.shot = n; render.cut(); }
    const s = scene.shots[n], { origin, yaw } = scene.place, c = Math.cos(yaw), q = Math.sin(yaw);
    const world = (p: Vec3, out: T.Vector3) => out.set(origin[0] + p[0] * c + p[2] * q, origin[1] + p[1], origin[2] - p[0] * q + p[2] * c);
    const fov = number(s.lens, t), hand = s.hand ?? 1, wide = fov / 30, from = point(s.eye, t), to = point(s.look, t);
    // Someone is holding this camera: breath in the height, small corrections in the aim. A long lens shows more of them.
    from[0] += drift(t, 31) * 0.004 * hand; from[1] += (Math.sin(t * 1.55) * 0.0025 + drift(t * 1.3, 32) * 0.003) * hand; from[2] += drift(t, 33) * 0.004 * hand;
    world(from, eye); world(to, away);
    look.lookAt(eye, away, UP); turn.setFromRotationMatrix(look);
    homeTurn.setFromEuler(shake.set(drift(t * 1.6, 34) * 0.0042 * hand * wide, drift(t * 1.4, 35) * 0.0048 * hand * wide, drift(t * 0.9, 36) * 0.0045 * hand)); turn.multiply(homeTurn);

    // ---- and the way back to the player, without a cut
    const k = smooth(scene.home[0], scene.home[1], t), cam = ctx.camera, wanted = cam.fov;
    cam.position.lerp(eye, 1 - k); homeTurn.copy(cam.quaternion); cam.quaternion.copy(turn).slerp(homeTurn, k); cam.fov = fov + (wanted - fov) * k;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = s.focus && world(point(s.focus, t), away).distanceTo(eye);
    if (focus === undefined || k > 0.98) this.lens = null;
    else this.lens = { distance: focus, range: (s.range ?? focus * 0.12) * (1 + k * 40), spread: (s.spread ?? 2) * (1 - k * 0.7) };
    render.lens = this.lens;
    if (scene.grade) {
      const usual = (this.usual ??= render.grade), mixed: Grade = { ...usual };
      for (const [name, value] of Object.entries(scene.grade) as [keyof NonNullable<Scene['grade']>, number][]) mixed[name] = value + (usual[name] - value) * k;
      render.grade = mixed;
    }
  }
  /** After the players have been posed, before the picture is drawn. */
  update(dt: number, ctx: ClientContext) { if (this.scene) this.set?.update(this.t, dt, this.actor, ctx); }

  body(id: number, animator: Animator, rig: Rig, group: T.Group): boolean {
    if (id !== this.me) return false;
    const star = this.scene?.star, p = group.position;
    if (!star || !this.active) { this.touch?.apply(this.actor, animator, rig, [p.x, p.y, p.z]); return false; }
    this.actor.play(star, this.t, this.scene!.place, animator, rig, [p.x, p.y, p.z]);
    return this.actor.weight > 0;
  }
  me = 0;
  /** Hands on walls and railings while nothing is wrong. */
  touch: Touch | null = null;
  get pace() { return this.touch?.pace ?? 1; }

  private speak(scene: Scene, t: number) {
    const { origin, yaw } = scene.place, c = Math.cos(yaw), q = Math.sin(yaw), say = this.dom!.say, lines = scene.lines ?? [], noises = scene.noises ?? [];
    const out = (p: Vec3): Vec3 => [origin[0] + p[0] * c + p[2] * q, origin[1] + p[1], origin[2] - p[0] * q + p[2] * c];
    while (this.heard < noises.length && t >= noises[this.heard].at) { const n = noises[this.heard++]; sound({ id: n.id, position: out(n.position), scene: true }); }
    while (this.said < lines.length && t >= lines[this.said].at) { const l = lines[this.said++]; say.textContent = l.text; sound({ id: `voice/${l.speaker}/${this.said}`, position: out(scene.voice ?? [0, 1.5, 0]), scene: true, seconds: l.seconds, text: l.text }); }
    const now = lines[this.said - 1]; say.classList.toggle('on', !!now && t < now.at + now.seconds + 0.25);
  }
}

/** A scene must never cost anyone their life. */
function danger(ctx: ClientContext): boolean {
  const me = ctx.local?.state ?? ctx.snapshot?.players.find((p) => p.id === ctx.transport.playerId), s = ctx.snapshot?.soldiers;
  if (!me || !s) return false;
  if (me.stance === 'downed' || me.stance === 'dead') return true;
  for (let i = 0; i < s.count; i++) if (!s.pose?.[i] && s.anim[i] !== 0 && (s.x[i] - me.position[0]) ** 2 + (s.y[i] - me.position[1]) ** 2 * 4 + (s.z[i] - me.position[2]) ** 2 < 144) return true;
  return false;
}
