import { part } from '../../core/held.ts';
import { dressedShadow, releaseShadow, type OutfitPart } from './depth.ts';
import * as THREE from 'three/webgpu';
import { save } from '../../core/save.ts';
import { Button, type CharacterId, type PlayerState, type SimEvent, type Vec3 } from '../../../shared/types.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { clings, drawnAt, drives, low, moves, phaseOf, STOOD, toLocal, turnedWish, walls, type Course, seated as sitsIn } from './aboard.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';
import { isLean } from '../../lean/wanted.ts';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { SPECS, type Seat } from '../../vehicles/specs.ts';
import { vehicles } from '../../vehicles/api.ts';
import { canUseWeaponInSeat } from '../../../shared/boards.ts';
import { Animator, SEATED, type GunMotion, type Shown } from './animator.ts';
import { bodies, wardrobe, type Look } from './api.ts';
import { Breath } from './breath.ts';
import { FACE, FACES, loadPerson, loadShared, type Person, type Shared } from './data.ts';
import { personMaterials, type PersonMaterials } from './material.ts';
import { reachable, uses } from '../../core/uses.ts';
import { clamp, ease, smooth, wrap } from './maths.ts';
import { outline } from './outline.ts';
import { DirectSkeleton, Rig, type Pose } from './skeleton.ts';
import { Held, heldMesh } from './held.ts';
import { Speech } from './speech.ts';
import { REACHES } from '../motion/ward.ts';
import { disturb, prepareFooting, wade } from './footing.ts';
import { Boarding, HORSE } from './boarding.ts';
import { Unpack } from './unpack.ts';
import { Hang } from './hang.ts';
import { Hook, wanted } from '../physical/hook.ts';
import { Mien, NEAR, type Sight, type Toil } from './mien.ts';
import { Outfits, Worn, type Piece } from './wear.ts';
import { CLOSE, YIELDS } from '../motion/shock.ts';
import { surroundings } from '../motion/reaction.ts';
import { heatOf, heavesOf, type Alarm } from './alarm.ts';
import { embersOf, type Embers } from './embers.ts';
import { frame } from '../../render/uniforms.ts';
import { render } from '../../render/api.ts';
import { Gone, hides, linked, Self, skin } from '../../core/near.ts';
import { coming, fading, lineLost } from '../../core/absent.ts';
import type { NetTransport } from '../../core/transport.ts';
import { B } from './data.ts';
import { toWorld } from '../../../shared/course.ts';
import type { World } from '../../../sim/world.ts';

/** Metres over his feet under which he kneels down to a thing: bent as far as his back goes, his hands come to 0.75. */ const KNEELS = 0.72;
/** The floor of the pickup's bed between its sides, the cab and the tailgate, as the boxes in vehicles/specs.ts have it: from and to on the right, from and to at the back. Every other floor is open. */
const BOARDS = [-0.85, 0.85, 0.86, 2.75] as const, OPEN = [-Infinity, Infinity, -Infinity, Infinity] as const;
const direction = new THREE.Vector3(), eye = new THREE.Vector3(), from = new THREE.Vector3(), turn = new THREE.Quaternion(), other = new THREE.Quaternion(), shift = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
/** Metres at which each level of detail takes over, for a 60 degree lens. */
const REACH = { low: [-1, 7, 24], medium: [4, 14, 40], high: [7, 20, 55] } as const;

/** Saddle, stirrups and reins, from the ground under the horse. */

/** Which pieces of gear are on: the campaign hands them out as it goes. ?gear=0..4 overrides it. */
const GEAR: Record<string, number> = { body: 0, shoes: 0, hat: 0, face: 0, hair: 0, hairfar: 0, holster: 1, pack: 2, rig: 5, extras: 9 };
function gearLevel(ctx: ClientContext): number { const asked = ctx.params.get('gear'); if (asked !== null) return [0, 1, 2, 5, 9][Number(asked)] ?? 9; const id = ctx.level?.mission.id ?? '', n = parseInt(id, 10); return Number.isNaN(n) ? 2 : n; }

/** Where hits land on clothes: a place on the resting body and the way it faces. */
const SPOTS: [number, number, number, number, number, number][] = [
  [-0.11, 1.33, -0.13, -0.3, 0, -1], [0.11, 1.28, -0.13, 0.3, 0, -1], [0.02, 1.1, -0.13, 0, 0, -1], [-0.21, 1.4, -0.03, -1, 0.3, -0.2], [0.21, 1.4, -0.03, 1, 0.3, -0.2], [-0.3, 1.3, -0.05, -1, 0, -0.4], [0.3, 1.3, -0.05, 1, 0, -0.4], [-0.38, 1.19, 0.02, -1, 0, 0.6], [0.38, 1.19, 0.02, 1, 0, 0.6],
  [-0.13, 0.78, -0.09, -0.2, 0, -1], [0.13, 0.76, -0.09, 0.2, 0, -1], [-0.155, 0.5, -0.09, -0.2, 0, -1], [0.155, 0.5, -0.09, 0.2, 0, -1], [0.18, 0.31, -0.08, 0.6, 0, -0.8], [0.08, 1.3, 0.13, 0.2, 0, 1], [-0.1, 1.15, 0.12, -0.2, 0, 1], [0.13, 0.7, 0.1, 0.2, 0, 1],
];
/** The places a hit from that side can tear. What comes from behind goes into the pack when he carries one: the bag has no skin to show. */
export const struck = (x: number, z: number, packed: boolean) => SPOTS.filter((s) => s[3] * x + s[5] * z > 0.25 && !(packed && s[1] > 1 && s[2] > 0.1));

/**
 * Is the lens inside the player's own body, or so near that one would see his skull from within? Metres from it to the middle of his chest and of his head. The
 * lens keeps its distance (NEAREST in core/camera.ts), so this is for the rare picture in which it cannot. Then he goes wholly: half of him was a screen of grain.
 */
export const inside = (chest: number, head: number) => chest < 0.36 || head < 0.27;

const full = (g: THREE.BufferGeometry): boolean => (g.index?.count ?? 0) > 0;

/** One player on screen. */
export class Body {
  /** Eyes, effort and breath. */
  readonly mien = new Mien(); private blew = false; private sights: Sight[] = []; private scan = Math.random() * 0.3; private readonly toil: Toil = { speed: 0, heavy: 0, down: false, aims: false, speaks: false, dead: false, blind: false };
  /** True on the frame a breath leaves, faster after running. The mouth's world position goes to `out`. */
  exhales(dt: number, out: THREE.Vector3): boolean { void dt; const blows = this.mien.out > 0.25, first = blows && !this.blew; this.blew = blows; if (!first) return false; const p = this.animator.pose; out.set(p.p[15], p.p[16], p.p[17]).add(eye.set(0, -0.025, -0.125).applyQuaternion(turn.set(p.q[20], p.q[21], p.q[22], p.q[23]))).applyMatrix4(this.group.matrixWorld); return true; }
  readonly group = new THREE.Group(); readonly mount = new THREE.Object3D(); readonly animator: Animator;
  readonly shown: Shown & { /** -1 breathed in, 1 breathed out. */ breath?: number }; readonly character: CharacterId;
  private depth?: ReturnType<typeof dressedShadow>;
  private skeleton = new DirectSkeleton(); private meshes: THREE.SkinnedMesh[] = []; private shapes: THREE.BufferGeometry[][] = []; private level = -1; private materials: PersonMaterials; private rig: Rig;
  private gun: THREE.Object3D | undefined; private search = 0; private gunMotion: GunMotion = { position: new Float32Array(3), quaternion: Float32Array.of(0, 0, 0, 1) };
  /** Pack, straps, hood, hem and holster: late, because they have weight. */
  private readonly supporting = [true, true];
  readonly boarding = new Boarding(); /** The pose he was drawn in last. */ posed?: Pose;
  readonly hang = new Hang(); private folds = [0, 0, 0, 0, 0]; private strapped = 0; private next = 0;
  /** Marks a hit on the side it came from. Clothes stay torn until the mission is over; a new mission starts in clean ones. */
  private mark(yaw: number, amount: number) {
    const a = yaw - this.animator.yaw, x = -Math.sin(a), z = -Math.cos(a), open = struck(x, z, this.strapped > 0), spot = open[(Math.random() * open.length) | 0] ?? SPOTS[0], all = this.materials.state.wounds, near = all.find((w) => w.w > 0 && Math.hypot(w.x - spot[0], w.y - spot[1], w.z - spot[2]) < 0.05), w = near ?? all[this.next++ % all.length];
    w.set(spot[0], spot[1], spot[2], Math.min(1, (near ? w.w : 0.28) + amount / 45));
  } private face = this.mien.face; private speech: Speech | null = null;
  private armed = false; private held = new Held(); private buttons = 0; private wounds = 0; private health = 100; private id: number;

  constructor(id: number, state: PlayerState, person: Person, shared: Shared, rig: Rig, ctx: ClientContext) {
    this.id = id; this.rig = rig; this.flesh = new Hook(id, rig); this.character = state.character; this.animator = new Animator(rig); this.materials = personMaterials(shared, person, ctx.tier);
    this.shown = { state, position: [...state.position], yaw: state.yaw, pitch: state.pitch, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false };
    this.group.name = `player:${id}`; this.group.userData.beam = () => this.animator.stunts.beam; this.mount.name = `weaponMount:${id}`;
    this.mount.userData.line = this.animator.mover?.line;
    this.dress(person, wardrobe.look, ctx);
    ctx.scene.add(this.group, this.mount);
  }

  /** What pushes and hits do to him as a body, with ?body=2. See ../physical/README.md. */
  readonly flesh: Hook;
  look: Look = 'street';
  inClass = false;
  /** What he has put on over his own clothes: a Brother's coat, a life jacket, a costume. */
  readonly worn = new Worn(); foreseen = 0;
  private readonly unpack = new Unpack();
  /** What this mission may put on him is built while the title is up. */
  foresee(pieces: readonly Piece[], person: Person) { for (const piece of pieces) { const mesh = this.worn.foresee(piece, this.skeleton, this.materials.cloth, person); if (mesh) render.prepare(mesh); } }
  wear(piece: Piece | null, person: Person, ctx: ClientContext) { this.worn.take(piece); this.dress(person, this.look, ctx); }
  /** Puts clothes on: takes the old body off the stage and builds the new one on the same bones. */
  dress(person: Person, look: Look, ctx: ClientContext) {
    this.look = look; for (const mesh of this.meshes) this.group.remove(mesh); for (const levels of this.shapes) for (const g of levels) g.dispose(); this.meshes = []; this.shapes = []; this.level = -1;
    const level = look === 'home' || this.inClass ? 0 : gearLevel(ctx); this.strapped = level >= GEAR.pack && !this.worn.hides('pack') ? 1 : 0; const groups = person.groups.map((name, i) => [name, i] as const).filter(([name]) => name !== 'under' && (GEAR[name] ?? 0) <= level && !this.worn.hides(name)).map(([, i]) => i);
    const parts: OutfitPart[] = [];
    for (const kind of person.kinds) {
      const levels = [0, 1, 2, 3].map((l) => {
        const parts = groups.map((g) => (person.groups[g] === 'body' ? this.worn.trim(kind, kind.levels[g][l]) : kind.levels[g][l])), index = new Uint32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { index.set(p, at); at += p.length; }
        const g = new THREE.BufferGeometry(); g.morphAttributes = kind.geometry.morphAttributes; g.morphTargetsRelative = true; for (const [name, a] of Object.entries(kind.geometry.attributes)) g.setAttribute(name, a); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7); return g;
      });
      // Brows have no triangles far away, and what a costume covers has none at all. Nobody gets to see an empty mesh, not even the renderer when it warms up.
      const first = levels.find(full); if (!first) { for (const g of levels) g.dispose(); continue; }
      const mesh = new THREE.SkinnedMesh(first, this.materials[kind.name]); mesh.bindMode = THREE.DetachedBindMode; mesh.bind(this.skeleton, new THREE.Matrix4()); mesh.boundingSphere = first.boundingSphere!.clone();
      mesh.updateMorphTargets(); const count = kind.geometry.morphAttributes.position?.length ?? 0; if (count) mesh.morphTargetInfluences = kind.name === 'cloth' ? this.folds : this.face;
      mesh.castShadow = kind.name !== 'glass' && kind.name !== 'brow'; mesh.receiveShadow = true; mesh.name = `player ${kind.name}`; if (kind.name === 'glass') mesh.renderOrder = 10; this.meshes.push(mesh); this.shapes.push(levels); this.group.add(mesh);
      if (mesh.castShadow) parts.push({ mesh, shape: levels[2], hair: kind.name === 'hair', soles: look === 'home' && kind.name === 'limb' ? levels[0].index : null });
    }
    const outfit = this.worn.put(this.group, this.skeleton, this.materials.cloth, person);
    if (outfit) parts.push(outfit);
    releaseShadow(this.depth);
    this.depth = isLean(ctx) ? undefined : dressedShadow(parts, this.skeleton);
    if (this.depth) this.group.add(this.depth);
    const m = this.materials.state, night = look === 'home' ? 1 : 0; m.tired.value = night ? 0.95 : 0.25; m.stubble.value = night ? 1 : 0.8; if (night) this.mud = 0; this.animator.tired = night; this.mien.stern = (person.mood ?? 1) >= 2;
  }
  /** Says a line with his lips. The sound comes from elsewhere. */
  say(text: string, seconds: number) { this.speech = new Speech(text, seconds); }

  hush() { this.speech = null; }
  get speaks() { return this.speech !== null; }
  /** How hard he works, for face and breath. */
  private works(a: Animator): Toil {
    const t = this.toil, p = this.shown.state, uses = !!((p.motion?.buttons ?? 0) & Button.use); t.speed = p.vehicle === null && !p.floored ? Math.hypot(p.velocity[0], p.velocity[2]) : 0; t.dead = p.stance === 'dead'; t.down = p.stance === 'downed'; t.aims = p.aiming; t.speaks = this.speech !== null; t.blind = !!p.blindTicks || !!p.netTicks;
    t.heavy = t.dead ? 0 : Math.max(a.effort * 0.9, p.stunt && p.stunt.kind !== 'rise' || p.hooked !== undefined ? a.stunts.effort : 0, p.dragging !== undefined ? 0.8 : 0, p.carrying ? 0.55 : 0, p.netTicks ? 0.7 : 0, p.stance === 'mantle' ? 0.85 : 0, p.play?.kind === 'hold' ? 0.9 : 0, uses && (p.use === 'pull' || p.use === 'jam' || p.use === 'free') ? 0.8 : 0); return t;
  }
  /** What there is to look at from here: whoever is dangerous and close, a friend who speaks, something to pick up, somebody who needs him. */
  private around(now: NonNullable<ClientContext['snapshot']>, bodies: Map<number, Body>) {
    const out = this.sights, [x, , z] = this.shown.position; out.length = 0; const put = (kind: Sight['kind'], id: number, a: number, b: number, c: number) => { out.push({ kind, id, x: a, y: b, z: c }); };
    const e = now.soldiers; let near = 34, who = -1; for (let i = 0; i < e.count; i++) { if (e.anim[i] === DEATH) continue; const d = Math.hypot(e.x[i] - x, e.z[i] - z); if (d < near) { near = d; who = i; } } if (who >= 0) put('danger', e.id[who], e.x[who], e.y[who] + 1.6, e.z[who]);
    for (const [id, other] of bodies) { if (other === this || other.shown.state.stance === 'dead') continue; const o = other.shown.position, d = Math.hypot(o[0] - x, o[2] - z), y = o[1] + other.animator.pose.p[16] + 0.06; if (d < 10 && other.speaks) put('speaks', id, o[0], y, o[2]); else if (d < 7 && other.shown.state.stance === 'downed') put('reach', 100 + id, o[0], y, o[2]); else if (d < 6) put('friend', id, o[0], y, o[2]); }
    now.pickups?.forEach((p, i) => { if (Math.hypot(p.position[0] - x, p.position[2] - z) < 3.2) put('reach', 200 + i, p.position[0], p.position[1] + 0.1, p.position[2]); }); for (const p of now.phones ?? []) if (Math.hypot(p.position[0] - x, p.position[2] - z) < 9) put('reach', 1000 + p.id, p.position[0], p.position[1], p.position[2]);
  }
  /** Those who move are followed between two looks round. */
  private follow(now: NonNullable<ClientContext['snapshot']>, bodies: Map<number, Body>) { const e = now.soldiers; for (const s of this.sights) { if (s.kind === 'danger') { for (let i = 0; i < e.count; i++) if (e.id[i] === s.id) { s.x = e.x[i]; s.y = e.y[i] + 1.6; s.z = e.z[i]; break; } } else if (s.kind !== 'reach') { const o = bodies.get(s.id); if (o) { s.x = o.shown.position[0]; s.y = o.shown.position[1] + o.animator.pose.p[16] + 0.06; s.z = o.shown.position[2]; } } } }

  private readonly embers: Embers = { way: [0, 0, 1], glow: [0, 0, 0], dark: 0 }; private glows = Math.random() * 0.1;
  /** Ten times a second: does a fire stand behind him, seen from the lens. In between it fades, so that nobody sees it switch. */
  private shape(dt: number, ctx: ClientContext) {
    if (isLean(ctx)) return; const e = this.embers, m = this.materials.state, world = ctx.level?.world, s = this.shown.position;
    if ((this.glows -= dt) <= 0) { this.glows = 0.1; const chest: Vec3 = [s[0], s[1] + 1.15, s[2]]; embersOf(render.lights.all, chest, ctx.camera.getWorldPosition(eye).toArray(), Number(frame.exposure.value), (l) => !!world?.covered(l.position.x, l.position.y, l.position.z, chest[0], chest[1], chest[2]), e); }
    const w = m.way.value, k = ease(0, 1, 6, dt); direction.set(w.x, w.y, w.z).lerp(from.fromArray(e.way), k).normalize(); w.set(direction.x, direction.y, direction.z, w.w + (e.dark - w.w) * k); m.glow.value.lerp(from.fromArray(e.glow), k);
  }
  private readonly alarm: Alarm = { heat: 0, fire: [0, 0, 0], quake: 0, chase: null }; private feels = Math.random() * 0.1;
  /** Ten times a second: is it hot here, does the ground shake, does something come down. */
  private fears(dt: number, ctx: ClientContext) {
    const s = this.shown, on = ctx.film?.active || s.seat ? undefined : this.alarm; s.alarm = on; if (!on || (this.feels -= dt) > 0) return; this.feels = 0.1;
    heatOf(render.lights.all, s.position, on); const course = ctx.level?.world.course, gaze = course?.state.gaze;
    heavesOf(course, (s.state.clock ?? course?.now ?? 1) - 1 + (this.id === ctx.local?.state.id ? phaseOf(ctx) : ctx.alpha), s.position, on, (i, tick) => { const pose = course!.poseAt(i, tick); return gaze?.on !== undefined && course!.piece(gaze.on) === i ? toWorld(pose, gaze.at) : [pose.p[0], pose.p[1], pose.p[2]]; }, (i) => surroundings(ctx).announced(i) || (this.bed >= 0 && drives(course!, i) === this.bed));
  }
  /** Who strikes at him, and how far the blow has come: motion/ward.ts ducks under it. */
  private wards(ctx: ClientContext) {
    const s = this.shown, p = s.state, a = this.animator, e = ctx.snapshot?.soldiers, [x, y, z] = s.position; if (!e || !a.stands || (p.stance !== 'stand' && p.stance !== 'crouch') || p.floored || p.stunt || s.seat || p.netTicks || ctx.film?.active) return;
    for (let i = 0; i < e.count; i++) { const k = e.anim[i]; if (!BLOWS.includes(k)) continue; const dx = e.x[i] - x, dz = e.z[i] - z, far = Math.hypot(dx, dz); if (far < REACHES && Math.abs(e.y[i] - y) < 1.2) { if (a.blows.comes(e.id[i], e.phase[i])) { this.crowd(e, x, z, a); this.within(() => a.struck(Math.atan2(-dx, -dz) - this.heads, k === ABOVE)); } a.peril.ward.sees(far, wrap(Math.atan2(-dx, -dz) - a.yaw), e.phase[i], k === ABOVE); } }
  }
  private turned = 0; private turnedTo = 0;
  /** He has his hands on something: he comes round to it, with both of them his gun is on his back, and to what is low he kneels down, as to a friend. */
  turnsTo(u: Shown['uses'], dt: number) {
    const s = this.shown, [x, y, z] = s.position; s.uses = u;
    if (u) { const n = u.at.length, mid = [0, 1, 2].map((k) => u.at.reduce((sum, at) => sum + at[k], 0) / n); if (u.mouth) this.turnedTo = s.yaw; else if (Math.hypot(mid[0] - x, mid[2] - z) > 0.15) this.turnedTo = Math.atan2(x - mid[0], z - mid[2]); if (n > 1) s.lowered = true; if (mid[1] - y < KNEELS) s.helping = s.state.stance === 'stand'; }
    this.turned = clamp(this.turned + (u ? dt / 0.25 : -dt / 0.35)); if (this.turned > 0) s.yaw += wrap(this.turnedTo - s.yaw) * smooth(0, 1, this.turned);
  }
  /** What his gun gives way to besides walls: cars that are not parked, and friends who are not on the ground. */
  private readonly beside: Vec3[] = [];
  private close(ctx: ClientContext, bodies: Map<number, Body>) { const s = this.shown, [x, , z] = s.position, b = this.beside; b.length = 0; for (const o of bodies.values()) { const p = o.shown.position, k = o.shown.state; if (o !== this && k.vehicle === null && !k.floored && k.stance !== 'dead' && k.stance !== 'downed' && Math.hypot(p[0] - x, p[2] - z) < 2) b.push(p); } s.beside = b; s.cars = ctx.snapshot?.vehicles; this.animator.clear.off = ctx.params?.get('clear') === '0'; }
  /** Who stands near him, for where he can step to. */
  private crowd(e: NonNullable<ClientContext['snapshot']>['soldiers'], x: number, z: number, a: Animator) { const men = a.yielded.men; men.length = 0; for (let i = 0; i < e.count; i++) if (e.anim[i] !== DEATH && Math.hypot(e.x[i] - x, e.z[i] - z) < 2.2) men.push(e.x[i] - x, e.z[i] - z); }
  /** Somebody stands on top of him: he makes room, with the shoulder and with half a step. Only the picture of him does; where he is for the game stays as it is, and his feet follow by themselves. With ?body=2 the physical body does it instead. */
  private readonly aside = [0, 0];
  private room(dt: number, ctx: ClientContext, bodies: Map<number, Body>) {
    const s = this.shown, p = s.state, [x, y, z] = s.position, a = this.animator, world = ctx.level?.world; let ox = 0, oz = 0;
    const from = (X: number, Y: number, Z: number) => { const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz); if (d > CLOSE[0] || d < 0.02 || Math.abs(Y - y) > 1.2) return; const k = Math.min(1, (CLOSE[0] - d) / (CLOSE[0] - CLOSE[1])) / d; ox += dx * k; oz += dz * k; };
    if (!wanted(ctx) && (p.stance === 'stand' || p.stance === 'crouch') && a.stands && !p.floored && !p.stunt && !s.seat && p.hooked === undefined && p.dragging === undefined && p.draggedBy == null && !p.play && !ctx.film?.active) {
      const e = ctx.snapshot?.soldiers; if (e) for (let i = 0; i < e.count; i++) if (e.anim[i] !== DEATH) from(e.x[i], e.y[i], e.z[i]); for (const b of bodies.values()) if (b !== this && (b.shown.state.stance === 'stand' || b.shown.state.stance === 'crouch')) from(b.shown.state.position[0], b.shown.state.position[1], b.shown.state.position[2]);
    }
    const all = Math.hypot(ox, oz), much = Math.min(1, all); a.shock.press(much, all > 0.01 ? wrap(Math.atan2(ox, oz) - a.yaw) : 0); let far = YIELDS * much * (1 - 0.65 * s.zoom) / Math.max(all, 1e-6);
    if (much > 0.05 && world && (world.blocked(x + ox * far, y + 0.05, z + oz * far, 0.3, 1.6) || Math.abs(world.groundHeight(x + ox * far, z + oz * far, y + 0.4) - y) > 0.35)) far = 0;
    const q = this.aside; q[0] += (ox * far - q[0]) * (1 - Math.exp(-7 * dt)); q[1] += (oz * far - q[1]) * (1 - Math.exp(-7 * dt)); if (!s.seat) { s.position[0] += q[0]; s.position[2] += q[1]; }
  }
  event(e: SimEvent) {
    if (!this.animator.mover || e.type !== 'body' || e.what === 'fall') this.flesh.event(e);
    const a = this.animator; if (e.type === 'line' && e.speaker === this.character) this.say(e.id, Math.min(7, 0.4 + e.id.split(/\s+/).length * 0.33));
    if (e.type === 'shot' && e.shooter === this.id) this.keeps = false;
    if (e.type === 'shot' && e.shooter === this.id) { if (e.weapon === 'knife') a.play('slash'); else if (e.weapon === 'poleaxe') a.play('poleChop'); else if (e.weapon === 'grenade' && this.shown.state.vehicle === null) { /* His arm is back already, and comes forward as the key's throw ends, below. */ } else if (e.weapon === 'grenade' || e.weapon === 'dynamite' || e.weapon === 'propane' || e.weapon === 'firework') a.play('throw'); else a.shot(WEAPON_STATS[e.weapon].recoil[0][1]); }
    else if (e.type === 'tug' && e.player === this.id) a.tug();
    // Every push he stands is seen on him, whatever it came from: a blast's in his hips as well.
    else if (e.type === 'body' && e.player && e.who === this.id && (e.what === 'stagger' || e.what === 'shove')) { if (e.cause === 'blast') a.reaction.contact(e.push, a.yaw); a.sway.pushed(e.push, a.yaw); }
    // A fall belongs to flesh.event above, starting with the braced pose.
    else if (e.type === 'shot') a.waits.hears(...this.told(e.origin)); else if (e.type === 'explosion') { const at = this.told(e.position); a.waits.hears(...at); this.within(() => a.blast(...at, e.radius)); }
    else if (e.type === 'playerHurt' && e.player === this.id) { const p = this.shown.position, yaw = Math.atan2(-(e.from[0] - p[0]), -(e.from[2] - p[2])); a.hit(yaw - this.heads, e.amount); this.mark(yaw, e.amount); /* One he did not see coming takes the step when it lands. */ if (Math.hypot(e.from[0] - p[0], e.from[2] - p[2]) < REACHES) this.within(() => a.struck(yaw - this.heads, true)); }
  }

  private lastRemoteTime = NaN;
  update(dt: number, ctx: ClientContext, bodies: Map<number, Body>) {
    const s = this.shown, p = s.state, a = this.animator;
    const t = this.id !== ctx.transport.playerId && 'blend' in ctx.transport && ctx.snapshot
      ? ctx.snapshot.tick + ctx.alpha : NaN;
    const frozen = t === this.lastRemoteTime && a.mover?.active && !ctx.film?.active;
    this.lastRemoteTime = t;
    if (frozen) dt = 0;
    const pressed = (p.motion?.buttons ?? 0) & ~this.buttons; this.buttons = p.motion?.buttons ?? 0;
    // Empty hands are called a knife in his state. They strike with either key, and that is seen.
    const bare = !!p.unarmed && !p.holding && p.hooked === undefined;
    if ((pressed & Button.melee || (bare && pressed & Button.fire)) && p.stance === 'stand' && (bare || (p.weapon !== 'knife' && p.weapon !== 'poleaxe'))) a.play((p.motion?.buttons ?? 0) & Button.sprint ? 'kick' : 'shove'); if (pressed & Button.throwItem && p.vehicle !== null && !p.holding) a.play('throw');
    // The thing in his hand flies when he lets go of the key, not when he presses it.
    if (this.armed && !p.arming && !p.holding && p.stance !== 'downed') a.toss(); this.armed = !!p.arming;
    if ((this.search -= dt) <= 0) { this.gun = ctx.scene.getObjectByName(`weapon:${this.id}`); this.search = 0.5; }
    if (this.gun) {
      this.gunMotion.stroke = a.mover && !p.reloading ? this.gun.userData.stroke?.(p.weapon,dt) : undefined;
      this.gun.position.toArray(this.gunMotion.position); this.gun.quaternion.toArray(this.gunMotion.quaternion); this.gunMotion.body = this.gun.userData.body; this.gunMotion.load = this.gun.userData.load;
    }
    if (a.mover) {
      const line = a.mover.line, soldiers = ctx.snapshot?.soldiers;
      line.near = false;
      if (soldiers && !p.aiming && !p.unarmed && !s.lowered) {
        const [x,y,z] = s.position, dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw);
        for (let i=0;i<soldiers.count;i++) {
          const rx=soldiers.x[i]-x, rz=soldiers.z[i]-z;
          if (rx*rx+rz*rz>225 || rx*dx+rz*dz<=0 || soldiers.anim[i]===DEATH) continue;
          if (rx*rx+rz*rz+(soldiers.y[i]-y)**2<=225) { line.near=true; break; }
        }
      }
    }
    a.scripted = !!ctx.film?.active;
    this.flesh.before(ctx, a, s);
    s.simple = ctx.tier === 'low';
    this.boarding.before(ctx, s, this.group, a.pose);
    let seated = this.ride(ctx); { const e = this.seat.elements; if (seated && s.seat!.pose === 'sit') a.ride.sits(dt, [e[12], e[13], e[14]], [e[0], e[1], e[2]], [e[8], e[9], e[10]], this.id, this.carGoes); else if (!s.seat && !a.deck.on) a.ride.forget(); } /* On a horse the gun on his back is seen as it is on foot; in a car it would stick in the seat. */ this.mount.userData.armed = s.seat !== null && s.seat.gunner && (a.armed || s.seat.pose === 'ride');
    const toil = this.works(a); this.mien.breathe(dt, toil); s.breath = this.mien.breath; this.fears(dt, ctx); this.wards(ctx); if (ctx.tier === 'low') this.animator.clear.off = true; else this.close(ctx, bodies); if (!a.mover) this.room(dt, ctx, bodies);
    // Sample before changing to the deck's local coordinates. A voluntary
    // jump frees the feet, but the face still needs protection.
    const free = !s.seat && !p.floored && !s.recovering && !p.swimming && !p.stunt && p.hooked === undefined &&
      (p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'air');
    a.reaction.step(free ? surroundings(ctx) : undefined, s.position, a.yaw, this.id, dt,
      Math.max(s.zoom, p.aiming || p.reloading || a.firing ? 1 : 0), p.stance !== 'air', p.stance === 'air');
    s.climbTick = p.stunt?.kind === 'climb' && ctx.level?.world.course ? drawnAt(ctx, ctx.level.world.course) : undefined;
    if (this.stands(dt, ctx)) { this.onDeck(() => a.update(dt, s, null, this.gun ? this.gunMotion : null), ctx.level?.world); /* From here on he is drawn like one who sits: with the vehicle, whichever way it tips. */ this.seat.copy(this.frame).multiply(shift.makeTranslation(this.place.x, this.place.y, this.place.z)).multiply(shift.makeRotationY(a.yaw - this.heads)).multiply(shift.makeTranslation(SEATED[0], SEATED[1], SEATED[2])); seated = true; s.seat ??= STOOD; } else a.update(dt, s, ctx.level?.world ?? null, this.gun ? this.gunMotion : null); this.hang.update(dt, a.carried, this.rig, a.pose, -this.mien.breath * this.mien.spent);
    if (this.strapped) this.unpack.step(dt, p, this.rig, a.pose);
    this.mount.userData.empty = this.inClass || this.boarding.handless || !!p.unarmed || this.unpack.out || p.pack?.opened !== undefined;
    this.mount.userData.socket = a.socket;
    this.mount.position.fromArray(a.mountPosition); this.mount.quaternion.fromArray(a.mountQuaternion);
    if (seated) { this.group.matrix.copy(this.seat).multiply(shift.makeTranslation(-SEATED[0], -SEATED[1], -SEATED[2])); this.group.matrix.decompose(this.group.position, this.group.quaternion, this.group.scale); this.mount.position.applyMatrix4(this.group.matrix); this.mount.quaternion.premultiply(this.group.quaternion); }
    else { this.group.position.fromArray(s.position); this.group.quaternion.setFromAxisAngle(UP, a.yaw); }
    // Low can submit a frame later. Publish this placement together with
    // its skin palette, particularly on the first frame after respawn.
    if (a.mover?.active) this.group.updateWorldMatrix(true, false);
    if (a.deck.on) { const { x, y, z, w } = this.group.quaternion; a.laid = Float32Array.of(x, y, z, w); }
    this.flesh.draws(dt, ctx, a, s, this.mount, this.group);
    if (ctx.local && this.id === ctx.transport.playerId) this.tells(ctx.local, a);
    if (a.water.splash && !ctx.film?.active) {
      disturb(ctx, [s.position[0], a.water.at, s.position[2]], a.water.splash, true);
    } else if (a.drop.impact > 5 && !ctx.film?.active) {
      this.group.updateMatrixWorld();
      const foot = direction.fromArray(a.pose.p, B.footR * 3).applyMatrix4(this.group.matrixWorld);
      disturb(ctx, [foot.x, foot.y - 0.0723, foot.z], a.drop.impact);
    }
    if (ctx.level?.mission.id === '05-still-water') {
      // Use the actual supporting shoe, even on the moving roof where there is
      // no dry footstep sound. The next ring begins only after the shoe lifts.
      for (const i of [0, 1] as const) {
        const lands = a.going.down[i] && !this.supporting[i];
        this.supporting[i] = a.going.down[i];
        if (!lands || p.swimming || p.stunt || p.vehicle !== null || p.stance !== 'stand' || ctx.film?.active) continue;
        this.group.updateMatrixWorld();
        const foot = direction.fromArray(a.pose.p, (i ? B.footR : B.footL) * 3).applyMatrix4(this.group.matrixWorld);
        const level = ctx.level.world.waterHeight(foot.x, foot.z), depth = level - foot.y + 0.0723;
        if (depth > 0.015 && depth < 1.1) wade(ctx, [foot.x, level + 0.018, foot.z], Math.hypot(a.going.vx, a.going.vz));
      }
    }
    const riding = this.boarding.show(dt, s, this.rig, a.pose, this.group, this.mount);
    this.held.update(this.unpack.out || p.holding === 'tray' ? null : p.holding ?? (p.arming ? 'grenade' : null), a, this.rig, this.group);
    const filmed = ctx.film?.body(this.id, a, this.rig, this.group) ?? false;
    if (filmed !== this.filmed) { this.filmed = filmed; this.mount.userData.hidden = filmed; for (const mesh of this.meshes) mesh.frustumCulled = !filmed; }
    if (this.speech && !this.speech.update(dt, a.face)) this.speech = null;
    // Near enough to see it, and nobody else has his face: a film scene moves eyes and mouth itself.
    if (!a.mover?.active && !filmed && ctx.snapshot && ctx.camera.getWorldPosition(eye).distanceTo(this.group.position) < NEAR) {
      this.mien.toil(dt, toil, a.face); if ((this.scan -= dt) <= 0) { this.scan = 0.3; this.around(ctx.snapshot, bodies); } else this.follow(ctx.snapshot, bodies);
      const g = this.group; { const d = this.sights.find((x) => x.kind === 'danger'); this.shown.threat = d ? [d.x, d.y, d.z] : null; } this.mien.look(dt, toil, this.sights, this.rig, a.pose, (x, y, z, out) => { direction.set(x, y, z).sub(g.position).applyQuaternion(turn.copy(g.quaternion).conjugate()).toArray(out); });
    } else this.mien.plain(a.face);
    const f = this.face; this.materials.state.mouth.value = smooth(0.04, 0.22, f[FACE.jaw]! + f[FACE.shout]! + f[FACE.part]! * 0.35 + f[FACE.effort]! * 0.5);
    this.posed = filmed ? a.pose : riding; this.rig.write(this.posed, this.skeleton.boneMatrices!);
    if (p.health < this.health) this.wounds = Math.min(1, this.wounds + (this.health - p.health) / 130); else this.wounds = ease(this.wounds, clamp(1 - p.health / 100) * 0.6, 0.02, dt); this.health = p.health;
    this.soil(dt, ctx, p, a); this.shape(dt, ctx);
    const m = this.materials.state; m.blood.value = this.wounds * 0.55; m.bends.fromArray(a.bends); for (let i = 0; i < 3; i++) this.folds[i] = a.folds[i]; this.folds[3] = a.folds[3]; this.folds[4] = this.strapped * (0.5 + this.hang.pull * 0.5);
    const away = ctx.camera.getWorldPosition(eye).distanceTo(direction.set(s.position[0], s.position[1] + 1.3, s.position[2])), own = ctx.local?.state === p; m.fade.value = 1 - this.leaves(dt, ctx, own, filmed, away, eye.distanceTo(direction.set(a.pose.p[15], a.pose.p[16] + 0.06, a.pose.p[17]).applyQuaternion(this.group.quaternion).add(this.group.position)));
    m.melts.value = own && !filmed && !ctx.film?.active && ctx.local?.atHim ? 1 : 0;
    // A friend who goes because he stands before the lens takes his gun with him.
    if (!own) this.mount.visible = m.fade.value >= 0.5;
    // And so does he himself, or it would hang before the lens alone. At his shoulder, aiming, it stays.
    else { const stowed = m.fade.value < 0.5 && !p.aiming && !filmed; if (stowed !== this.stowed) this.mount.visible = !(this.stowed = stowed); }
    const seen = away * Math.tan((ctx.camera.fov * Math.PI) / 360) / 0.577, r = REACH[ctx.tier], base = ctx.tier === 'low' ? 1 : 0;
    // The body this player looks at all game has one level and keeps it. Others change a little later than they came, or they would flicker at the border.
    let level = 0; while (level < 3 && seen >= r[level] * (this.level > level ? 0.88 : 1)) level++; if (own || (seen < 7 && ctx.tier === 'high')) level = base;
    // The finest clothes are for the body one looks at all game, for films and for a friend who stands so near that he fills the picture. Four of them side by side cost 7 ms with it, 5.5 without.
    // Photographed at one and the same instant from 2.2 m, half a percent to two of a man's picture change by a shade, and he walks when it happens. Stripes and zips are on both, see `trims` in pack.mjs.
    const spare = !filmed && (isLean(ctx) || (level === 0 && !own && seen >= (this.spare ? 1.9 : 2.1))) ? 1 : 0;
    this.worn.update(dt, a, this.rig.rest, this.skeleton.boneMatrices!, this.group, Math.min(3, level + spare), s.seat === null && !p.swimming && (!p.stunt || p.stunt.kind === 'skid'), filmed);
    if (level !== this.level || spare !== this.spare) { this.level = level; this.spare = spare; this.meshes.forEach((mesh, i) => { const g = this.shapes[i][/cloth|limb/.test(mesh.name) ? Math.min(3, level + spare) : level]; mesh.visible = full(g); if (mesh.visible) mesh.geometry = g; }); }
  }
  /** Tells the lens where hips and head were drawn, seen from where he stands for the game, and whether he is on the ground. Under a blow and among men he is drawn up to 0.4 m beside that (see `yielded`): told from his drawn feet the lens made room for a head that was not there. */
  private tells(me: NonNullable<ClientContext['local']>, a: Animator): void {
    const d = (me.down ??= { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false }), c = Math.cos(a.yaw), s = Math.sin(a.yaw), { p } = a.pose; d.falls = this.flesh.falls; d.floor = a.floor; this.group.updateMatrix(); const at = this.shown.position, on = this.shown.seat === null && me.state.vehicle === null ? me.position : at; outline(a.pose, this.group.matrix, on, (d.outer ??= []));
    for (const [to, b] of [[d.hips, B.pelvis * 3], [d.head, B.head * 3]] as const) { to[0] = at[0] - on[0] + p[b] * c + p[b + 2] * s; to[1] = at[1] - on[1] + p[b + 1]; to[2] = at[2] - on[2] + p[b + 2] * c - p[b] * s; }
  }
  private readonly gone = new Gone<string>(); private readonly self = new Self(); private stowed = false;
  /** His line is gone, or he is. 1 there, 0 gone. Nobody lies about frozen meanwhile. True: that is all. */
  private goes = 1;
  private gripped = 0; private keeps = false;
  /**
   * Whoever had both hands on a rail or a lip and is thrown off it has his gun at the hip, and it stays there while he flies, lies, gets up and climbs: his hands are what he needs then.
   * He has it out again as soon as he wants it, and by himself eight seconds after he is up.
   */
  atHip(p: PlayerState, dt: number): boolean {
    const lies = !!p.floored || p.stance === 'dive';
    if (p.stunt && p.stunt.kind !== 'rise' && p.stunt.kind !== 'skid') this.gripped = 0.8; else if (!lies) this.gripped -= dt;
    if (lies && this.gripped > 0) { this.keeps = true; this.gripped = 8; }
    if (this.gripped <= 0 || p.aiming || p.reloading || p.health <= 0 || p.vehicle !== null) this.keeps = false;
    return this.keeps;
  }
  vanish(dt: number): boolean { this.goes = fading(this.goes, dt); const { fade } = this.materials.state; fade.value = Math.min(fade.value, this.goes); if (this.goes < 0.5) this.mount.visible = false; return !this.goes; }
  /** Seen again, by and by and not in one picture. */
  stays(dt: number) { if (this.goes === 1) return; this.goes = coming(this.goes, dt); const { fade } = this.materials.state; fade.value = Math.min(fade.value, this.goes); this.mount.visible = fade.value >= 0.5; }
  /** Only his line is gone. His body waits out of sight, and when he is back he comes out of nothing as he went into it. */
  waits() { this.group.visible = this.mount.visible = false; }
  returns() { this.group.visible = true; this.fresh(); }
  /** Nothing of what he did before goes on. */
  fresh() { this.boarding.reset(); this.animator.reset(); this.flesh.rest(); this.hang.reset(); this.mien.reset(); this.hush(); }
  /** 0 there, 1 gone, and 0.15 s between them: the player himself when the lens is inside him, a friend while the lens touches him. Not in a film. */
  private leaves(dt: number, ctx: ClientContext, own: boolean, filmed: boolean, chest: number, head: number): number {
    if (filmed || ctx.film?.active || !ctx.local) { this.gone.clear(); this.self.clear(); return 0; } const s = this.shown, me = ctx.local, lens = ctx.camera.position;
    if (own) return me.gone = this.self.ask(chest, head, skin([lens.x, lens.y, lens.z], s.seat === null && me.state.vehicle === null ? me.position : s.position, me.down?.outer), me.state.aiming, dt, me.atHim); if (s.state.vehicle !== null || me.state.vehicle !== null || me.state.stance === 'downed') return this.gone.ask('friend', 9, dt);
    if (linked(s.state, me.state)) return this.gone.ask('friend', inside(chest, head) ? 0 : 9, dt);
    const tall = s.state.stance === 'crouch' ? 1.25 : s.state.stance === 'downed' ? 0.6 : 1.85, up = Math.max(lens.y - s.position[1] - tall, s.position[1] - lens.y, 0), far = Math.hypot(Math.max(0, Math.hypot(lens.x - s.position[0], lens.z - s.position[2]) - 0.26), up);
    return this.gone.ask('friend', this.gone.soon('friend', far, dt), dt, 1, !!me.atHim && hides([lens.x, lens.y, lens.z], me.position, s.position, tall));
  }
  /** Dirt comes from the ground he slides, dives, crawls and is dragged over, faster where it is wet, and goes in water and rain. */
  private mud = 0;
  /** How high the water in his clothes stands over his feet, and how much of it has not run out yet. */
  private drenched: [high: number, much: number] = [0, 0];
  private soil(dt: number, ctx: ClientContext, p: PlayerState, a: Animator) {
    const kind = p.stunt?.kind, down = p.stance === 'slide' || p.stance === 'dive' || p.stance === 'downed' || kind === 'grip' || p.floored || p.draggedBy !== undefined, pace = Math.hypot(p.velocity[0], p.velocity[2]), wet = ctx.environment.wetness ?? 0;
    const gain = down ? (0.012 + pace * 0.014) * (1 + wet * 3) : kind === 'climb' || kind === 'squeeze' || kind === 'pull' ? 0.03 : p.hooked !== undefined ? 0.02 : pace > 4 ? 0.0012 * (1 + wet * 3) : 0, wash = p.swimming || kind === 'swept' ? 0.25 : wet > 0.4 ? 0.006 : 0.0008;
    this.mud = clamp(this.mud + (gain * (1 - this.mud) - wash * this.mud) * dt); void a; const m = this.materials.state; m.dirt.value = this.look === 'home' ? this.mud * 0.3 : 0.10 + this.mud * 0.34;
    const lake = ctx.level?.world.waterHeight(p.position[0], p.position[2]) ?? -Infinity, deep = lake - p.position[1], w = this.drenched;
    if (p.vehicle === null && deep > 0.05 && (p.swimming || p.under || deep < 2.2)) { const to = p.under || kind === 'swept' ? 3 : deep; if (to > w[0] || w[1] < 0.3) w[0] = to; w[1] = Math.min(1, w[1] + dt * 2.5); } else w[1] = Math.max(0, w[1] - dt / 140);
    m.soaked.value.set(this.group.position.y + w[0], w[1]);
  }
  /** The small renderer spends its corners on scenes. In play clothes are a level coarser. */
  private spare = 0; private filmed = false; private seat = new THREE.Matrix4(); private offset = new THREE.Matrix4(); private frame = new THREE.Matrix4(); private aboard: number | null = null;
  /** Where he stands on what drives, in its own frame; how that lies in the world; radians it is turned; and which piece of the course it is, -1 a vehicle or nothing. */
  private readonly place = new THREE.Vector3(); private heads = 0; private bed = -1; /** He holds on to it, low. */ private clung = false;
  /** The last two of his ticks on this bed, and the clock of the later one. */
  private readonly trod = [new THREE.Vector3(), new THREE.Vector3()]; private trodAt = -1;
  /** Where he is on the bed comes from whole ticks of his own clock, as the walls know him. The clock of the picture runs ahead whenever the simulation answers late: at ten metres a second that is a third of a metre, and once he was in the tailgate, once under the bed. */
  private tread(c: Course, p: PlayerState, position: Vec3, was: number, alpha: number, dt: number) {
    const [old, last] = this.trod, clock = p.clock ?? c.now, on = toLocal(c.poseAt(this.bed, clock), p.position), n = clock - this.trodAt;
    if (was !== this.bed || n < 0 || n > 6) old.copy(last.fromArray(on)); else { if (n > 0) old.copy(last); last.fromArray(on); if (n > 1) old.lerp(last, 1 - 1 / n); } this.trodAt = clock;
    from.lerpVectors(old, last, alpha); /* The game puts him to his hold from one tick to the next. */ if (this.clung && was === this.bed) this.place.lerp(from, 1 - Math.exp(-9 * Math.min(0.1, dt))); else this.place.copy(from);
    from.copy(this.place).applyMatrix4(this.frame).toArray(position);
  }
  /** Is he on his feet on a piece of the course that drives? In a jump it stays his floor. */
  private boards(dt: number, ctx: ClientContext): boolean {
    const s = this.shown, p = s.state, c = ctx.level?.world.course, was = this.bed; this.bed = -1; const holds = c?.def.pieces && p.vehicle === null ? clings(c, p) : -1; this.clung = holds >= 0;
    if (!c?.def.pieces || p.vehicle !== null || p.stunt && !this.clung || p.swimming || p.hooked !== undefined || p.draggedBy !== undefined || p.floored || ctx.film?.active || !this.clung && (p.stance !== 'stand' && p.stance !== 'crouch' && p.stance !== 'air')) return false;
    const now = drawnAt(ctx, c), clock = p.clock ?? c.now, [x, y, z] = p.position; /* His own place at his own tick: close to the tailgate a picture ahead of it has no bed under him any more, and he fell out of the frame for that picture. */ if (this.clung) this.bed = holds; else if (p.stance === 'air') {
      // A jump keeps the deck frame. In free fall a tilting board must not keep turning his hips.
      if (p.velocity[1] < 0 && !p.motion?.leap && p.motion?.action !== 'gap') return false;
      this.bed = was;
    } else if (c.top(x, z, y + 0.35, clock) > y - 0.35) { const i = c.found; this.bed = drives(c, i); if (this.bed < 0) this.bed = moves(c, i, p.position, clock); }
    if (this.bed < 0) return false; const pose = c.poseAt(this.bed, now), { r, p: at } = pose, step = Math.ceil(now), then = c.poseAt(this.bed, step).p, late = c.poseAt(this.bed, step - 1).p, l = toLocal(c.poseAt(this.bed, clock), p.position); if (p.stance === 'air' && Math.hypot(l[0], l[2]) > 4) { this.bed = -1; return false; }
    this.carGoes = [(then[0] - late[0]) * 30, (then[1] - late[1]) * 30, (then[2] - late[2]) * 30]; this.frame.set(r[0], r[3], r[6], at[0], r[1], r[4], r[7], at[1], r[2], r[5], r[8], at[2], 0, 0, 0, 1);
    this.tread(c, p, s.position, was, this.id === ctx.local?.state.id ? phaseOf(ctx) : ctx.alpha, dt);
    // The lens uses his place on the course. Only his body rides the springs.
    const truck = ctx.snapshot?.vehicles[0];
    if (ctx.level?.mission?.id === '11-last-mile' && truck?.held === this.bed && truck.kind === 'pickup') {
      const car = vehicles.car(truck.id);
      if (car) this.frame.elements[13] += car.body.elements[13] - car.position.y;
    }
    walls(c, this.bed, this.place, this.animator.deck.walls); return true;
  }
  /** Is he standing on something that drives? Then what it does goes into his legs, see motion/deck.ts. The way he faces is told in the world, but while he is worked out in the frame of the floor. */
  private onBed = false; /** Metres a second of what he rides on, as the simulation has it. */ private carGoes: readonly number[] = [0, 0, 0];
  private stands(dt: number, ctx: ClientContext) {
    const a = this.animator, { deck } = a, s = this.shown, seat = s.seat?.pose === 'stand'; if (!seat && (s.seat || !this.boards(dt, ctx))) { if (deck.on) { deck.forget(); a.ride.forget(); a.crosses(); } this.heads = 0; return false; }
    const e = this.frame.elements, turned = Math.atan2(e[8], e[10]); if (!deck.on) {
      // Change basis from his upright heading to the same heading on the deck.
      if (!seat && e[5] < .999999) {
        turn.setFromRotationMatrix(this.frame).multiply(other.setFromAxisAngle(UP, a.yaw - turned));
        turn.invert().multiply(other.setFromAxisAngle(UP, a.yaw));
        a.crosses(Float32Array.of(turn.x, turn.y, turn.z, turn.w));
      } else a.crosses();
    } else a.yaw = wrap(a.yaw - this.heads + turned); /* He turns with the floor. */ this.heads = turned;
    // A walk along the bed is his own doing: only what the floor does counts.
    if (seat) { from.copy(this.place).applyMatrix4(this.frame).toArray(s.position); const w = this.onBed ? BOARDS : OPEN; for (let i = 0; i < 4; i++) deck.walls[i] = w[i]; }
    const at = seat ? s.position : [e[12], e[13], e[14]], X = [e[0], e[1], e[2]], Y = [e[4], e[5], e[6]], Z = [e[8], e[9], e[10]], { half } = a.ride, x = this.place.x; deck.step(dt, at, X, Y, Z, a.yaw - turned); half[0] = seat && this.onBed && x > 0 ? 0 : -Infinity; half[1] = seat && this.onBed && x < 0 ? 0 : Infinity;
    a.ride.step(dt, deck, at, X, Z, [x, this.place.y, this.place.z], a.yaw - turned, this.id, -s.shoulder, s.zoom, this.carGoes, s.state.aiming);
    const truck = ctx.snapshot?.vehicles[0];
    if (!seat && !this.clung && ctx.level?.mission?.id === '11-last-mile' && truck?.held === this.bed && truck.kind === 'pickup') {
      const age = vehicles.car(truck.id)?.cabAge ?? Infinity;
      if (age < 0.4) a.ride.drop = Math.max(a.ride.drop, 0.112 * Math.sin(Math.PI * Math.sqrt(age / 0.4)));
    }
    return true;
  }
  /** Something that asks which way he faces, on a floor that drives: he is told it in the frame of the floor meanwhile. */
  private within(work: () => void) { const a = this.animator; a.yaw -= this.heads; try { work(); } finally { a.yaw = wrap(a.yaw + this.heads); } }
  /** A place in the world as he knows it: on a floor that drives, in its frame. */
  private told(p: Vec3): Vec3 { return this.animator.deck.on ? (from.fromArray(p).applyMatrix4(shift.copy(this.frame).invert()).toArray() as Vec3) : p; }
  /** The floor stands still for him while he is worked out: his place, where he looks, where he wants to go and what he looks at are told in its frame. The world gets its own back. */
  private onDeck(work: () => void, world?: World) {
    const s = this.shown, { position, yaw, pitch, threat, friend, other: at, state, alarm } = s, back = shift.copy(this.frame).invert(), here = (p: Vec3 | null | undefined): Vec3 | null => (p ? (from.fromArray(p).applyMatrix4(back).toArray() as Vec3) : null), t = here(threat), f = here(friend), o = here(at), burns = alarm && { ...alarm, fire: here(alarm.fire)!, chase: here(alarm.chase) };
    // Only the pose turns. The camera, stick and simulation keep their own yaw.
    const { brace, facing } = this.animator.reaction, look = yaw + wrap(facing - yaw) * brace;
    direction.set(-Math.sin(look) * Math.cos(pitch), Math.sin(pitch), -Math.cos(look) * Math.cos(pitch)).transformDirection(back); s.yaw = Math.atan2(-direction.x, -direction.z); s.pitch = Math.asin(clamp(direction.y, -1, 1)); s.position = this.place.toArray() as Vec3; s.threat = t; s.friend = f; s.other = o; s.alarm = burns; const held = s.uses; if (held) s.uses = { ...held, at: held.at.map((q) => here(q)!), round: direction.fromArray(held.round).transformDirection(back).toArray() as Vec3 };
    // Seated he has the speed of the vehicle, and that is not his. On a piece of the course he has his own, and it turns with the floor.
    const c = Math.cos(this.heads), n = Math.sin(this.heads), v = state.velocity, seat = !!s.seat; s.state = this.clung && !seat ? low(state) : { ...state, velocity: seat ? [0, 0, 0] : [v[0] * c - v[2] * n, v[1], v[0] * n + v[2] * c], motion: state.motion && { ...state.motion, wish: seat ? undefined : turnedWish(state.motion.wish, c, n) } } as PlayerState;
    /* His gun gives way there as well: the friends in his frame, the walls where the floor is at this tick. */ const { beside } = s, on = world?.course; if (!this.animator.clear.off && this.bed >= 0 && world && on) { const { r, p } = on.poseAt(this.bed, on.now); this.animator.clear.floor = { world, e: [r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, p[0], p[1], p[2], 1] }; if (beside) s.beside = beside.map((q) => here(q)!); }
    /* Under a blow he steps aside there too. */ try { this.within(work); this.place.x = s.position[0]; this.place.z = s.position[2]; } finally { s.beside = beside; this.animator.clear.floor = null; s.position = position; s.yaw = yaw; s.pitch = pitch; s.threat = threat; s.friend = friend; s.other = at; s.state = state; s.alarm = alarm; s.uses = held; }
  }
  /** The seat he has in a car that is a piece of the course. -1: he is on the list of the car, or in none. */ sitsAt = -1;
  /** Finds the seat and works out where hands, feet and aim are from it. */
  private ride(ctx: ClientContext): boolean {
    const s = this.shown, id = s.state.vehicle, now = id === null ? undefined : ctx.snapshot?.vehicles.find((v) => v.id === id); if (id === null || !now) { s.seat = null; this.aboard = null; return false; }
    const old = ctx.previous?.vehicles.find((v) => v.id === id) ?? now, seats: Seat[] = now.kind === 'horse' ? HORSE : SPECS[now.kind].seats, index = this.sitsAt >= 0 ? this.sitsAt : Math.max(0, now.occupants.indexOf(this.id)), seat = seats[Math.min(index, seats.length - 1)];
    // The vehicles module moves its cars after us, so last frame's seat is carried over to where the car is now.
    const known = this.aboard === id && vehicles.seat(id, index, this.offset); shift.copy(this.offset).invert();
    if (known) this.offset.premultiply(this.frame.invert()); else this.offset.makeTranslation(seat.hip[0], seat.hip[1], seat.hip[2]);
    this.aboard = id; this.carGoes = now.velocity; from.fromArray(old.position).lerp(eye.fromArray(now.position), ctx.alpha); turn.fromArray(old.rotation).slerp(other.fromArray(now.rotation), ctx.alpha); this.frame.compose(from, turn, ONE); this.seat.multiplyMatrices(this.frame, this.offset);
    const near = (p: readonly number[]): Vec3 => [p[0] - seat.hip[0] + SEATED[0], p[1] - seat.hip[1] + SEATED[1], p[2] - seat.hip[2] + SEATED[2]], hands: [Vec3, Vec3] = [near(seat.hands[0]), near(seat.hands[1])];
    if (known && index === 0 && vehicles.grips(id, eye, from)) { eye.applyMatrix4(shift); from.applyMatrix4(shift); hands[0] = [eye.x + SEATED[0], eye.y + SEATED[1], eye.z + SEATED[2]]; hands[1] = [from.x + SEATED[0], from.y + SEATED[1], from.z + SEATED[2]]; }
    s.seat = { hands, feet: [near(seat.feet[0]), near(seat.feet[1])], pose: seat.pose, drives: index === 0, gunner: !now.settles && canUseWeaponInSeat(this.id, now), window: seat.pose === 'sit' && seat.door ? Math.sign(seat.hip[0]) : 0, recline: seat.lean, ...(seat.pose === 'sit' && now.kind !== 'horse' && { room: SPECS[now.kind].size[1] - ROOF - seat.hip[1] }) };
    if (seat.pose === 'stand') { this.onBed = now.kind === 'pickup'; this.animator.ride.rails = this.onBed ? null : seat.hands.map(([x, y, z]) => [x, y - seat.feet[0][1], z]); this.seat.decompose(from, other, eye); s.position = [from.x, from.y - (seat.hip[1] - seat.feet[0][1]), from.z]; this.place.fromArray(seat.hip).setY(seat.feet[0][1]); return false; }
    // The aim, seen from the seat.
    direction.set(-Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(s.yaw) * Math.cos(s.pitch));
    // What lies under the cross is known here: his gun points there from where he holds it. By the angle alone it pointed past the cross at everything near.
    const aim = ctx.local?.state.id === this.id && s.seat.gunner ? ctx.local.aim : undefined; if (aim) { from.fromArray(aim).sub(eye.set(0, SHOULDERS, 0).lerp(other_.fromArray(this.animator.mountPosition).sub(HIPS), this.animator.saddle.up).applyMatrix4(this.seat)); if (from.lengthSq() > 0.6 && from.dot(direction) > 0.5 * from.length()) direction.copy(from).normalize(); }
    direction.applyQuaternion(other.setFromRotationMatrix(this.seat).invert()); s.yaw = Math.atan2(-direction.x, -direction.z); s.pitch = Math.asin(clamp(direction.y, -1, 1)); return true;
  }
  dispose(ctx: ClientContext) {
    ctx.scene.remove(this.group, this.mount);
    this.flesh.rest();
    this.held.dispose(this.group);
    this.worn.leave(this.group);
    releaseShadow(this.depth);
    for (const levels of this.shapes) for (const geometry of levels) geometry.dispose();
    this.skeleton.dispose();
    // Textures belong to the cached person and the shared wardrobe.
    const { cloth, skin, limb, hair, brow, glass } = this.materials;
    for (const material of [cloth, skin, limb, hair, brow, glass]) material.dispose();
  }
}

/** Metres from his hips up to the middle of his shoulders. */
const SHOULDERS = 0.5;
const HIPS = new THREE.Vector3(...SEATED), other_ = new THREE.Vector3();

export function create(): ClientModule & { bodies: Map<number, Body> } {
  const people = new Map<string, Promise<Person>>(), closet = new Map<string, Person>(), waiting = new Set<number>(), seen = new Set<number>(); const breath = new Breath(), outfits = new Outfits(), heads: Vec3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; let look = 0, danger = 99; let shared: Shared, rig: Rig, ready = false;
  const person = (ctx: ClientContext, id: CharacterId, look: Look = wardrobe.look) => { const key = `${id} ${look}`; let p = people.get(key); if (!p) people.set(key, p = loadPerson(ctx.assets, id, look).catch((error) => { console.error(error); return loadPerson(ctx.assets, look === 'home' ? id : 'raghav'); }).then((who) => { closet.set(key, who); return who; })); /* Kept, it would stay away for the whole mission. */ p.catch(() => setTimeout(() => people.delete(key), 3000)); return p; };
  const want = async (ctx: ClientContext, p: PlayerState) => { waiting.add(p.id); try { const look = wardrobe.look, who = await person(ctx, p.character, look); const body = new Body(p.id, p, who, shared, rig, ctx); body.look = look; bodies.set(p.id, body); waiting.delete(p.id); } catch (error) { console.error(error); /* Nobody stays invisible because one file did not come. */ setTimeout(() => waiting.delete(p.id), 4000); } };
  const resting = new Resting();
  return {
    name: 'players', bodies,
    async init(ctx) {
      prepareFooting(ctx);
      render.prepare(heldMesh('brick'), heldMesh('bottle'), heldMesh('phone'));
      wardrobe.wear(ctx.level?.mission.id === '01-quiet-hours' ? 'home' : 'street', true); // mission 1 as he got up, also after a skipped scene or a checkpoint
      try {
        await ctx.assets.ensure('characters');
        // Everybody who plays, before the card goes. With friends the first snapshot comes at the very moment it does, and whoever was fetched only then was a name and a gun in the air for seconds.
        const crew = Promise.allSettled(crewOf(ctx).map((id) => person(ctx, id)));
        shared = await loadShared(ctx.assets, ctx.tier === 'low'); rig = new Rig(shared.motion, shared.grips); await crew; if (ctx.level?.mission.id === '01-quiet-hours') void person(ctx, crewOf(ctx)[0], wardrobe.look === 'home' ? 'street' : 'home'); breath.init(ctx); outfits.init(ctx); ready = true; } catch (error) { console.error('Player characters are missing. Run tools/characters/players/build.sh.', error); }
    },
    events(events, ctx) { for (const e of events) if (e.type === 'touch') uses.touch(e.player, e.at, ctx.level?.mission.props?.[e.prop]?.id); for (const e of events) for (const body of bodies.values()) part('player event ' + e.type, () => body.event(e)); },
    update(dt, ctx) {
      const now = ctx.snapshot; if (!ready || !now) return; seen.clear(); outfits.follow(ctx);
      // Every few frames is often enough to know whether anyone dangerous is about.
      // Somebody who comes later is on the list while his own machine loads, long before he stands here.
      if (look <= 1) for (const id of crewOf(ctx)) if (!people.has(`${id} ${wardrobe.look}`)) person(ctx, id).catch(() => {});
      if (--look <= 0) { look = 12; danger = 99; const e = now.soldiers, m = now.players[0]; for (let i = 0; i < e.count; i++) { if (e.anim[i] === DEATH || !m) continue; const d = Math.hypot(e.x[i] - m.position[0], e.z[i] - m.position[2]); if (d < danger) danger = d; } }
      // In the last cut they are students again. Keep their clothes and shoes, leave the gear behind.
      const inClass = ctx.level?.mission.id === '16-first-day' && (now.objective?.id === 'class' || (!now.objective && !!now.weaponsLowered));
      uses.step(dt, now, (p) => (ctx.local && p.id === ctx.transport.playerId ? ctx.local.state : p), (a, b) => reachable(ctx.level?.world, a, b), (i) => !!ctx.level?.mission.props?.[i]?.heavy);
      for (const p of now.players) part('player', () => {
        const mine = ctx.local && p.id === ctx.transport.playerId, body = currentBody(ctx, p) ?? resting.back(ctx, p); seen.add(p.id);
        if (!body) { if (!waiting.has(p.id)) void want(ctx, p); return; }
        const s = body.shown;
        if (mine) {
          const l = ctx.local!; s.state = l.state; for (let i = 0; i < 3; i++) s.position[i] = l.position[i]; s.zoom = l.zoom; s.shoulder = l.shoulder;
          // The aim point only moves with the simulation's steps, so its distance is kept and the camera's own angles, which are smooth, give the direction.
          ctx.camera.getWorldPosition(eye); const reach = Math.max(2.5, eye.distanceTo(direction.fromArray(l.aim))); direction.set(0, 0, -1).applyQuaternion(turn.setFromEuler(EULER.set(l.pitch, l.yaw, 0, 'YXZ'))).multiplyScalar(reach).add(eye);
          const x = direction.x - s.position[0], y = direction.y - (s.position[1] + 1.45), z = direction.z - s.position[2]; s.yaw = Math.atan2(-x, -z); s.pitch = Math.atan2(y, Math.hypot(x, z));
          // During a scene the camera is somewhere else.
          if (ctx.film?.active) { s.yaw = l.yaw; s.pitch = l.pitch; }
        } else {
          const old = ctx.previous?.players.find((q) => q.id === p.id && q.character === p.character) ?? p, t = ctx.alpha; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = old.position[i] + (p.position[i] - old.position[i]) * t; s.yaw = old.yaw + wrap(p.yaw - old.yaw) * t; s.pitch = old.pitch + (p.pitch - old.pitch) * t; s.zoom = ease(s.zoom, p.aiming ? 1 : 0, 14, dt);
        }
        const sits = sitsIn(ctx.level?.world.course, s.state, now.vehicles); body.sitsAt = sits ? sits.index : -1; if (sits) s.state = { ...s.state, vehicle: sits.id, stunt: undefined };
        s.lowered = p.pack?.opened !== undefined || p.holding === 'tray' || !!now.weaponsLowered || !!p.unarmed || body.atHip(p, dt); s.safe = danger > 26; s.cold = ctx.environment.hour < 9.5 || ctx.environment.hour > 18.5 || ctx.environment.snow > 0.1 || ctx.environment.weather === 'lightSnow'; s.friend = null; let near = 4.2;
        for (const [id, other] of bodies) { if (id === p.id || other.shown.state.stance === 'dead') continue; const o = other.shown.position, far = Math.hypot(o[0] - s.position[0], o[2] - s.position[2]); if (far < near) { near = far; const e = other.animator.pose.p; s.friend = heads[p.id & 3]; s.friend[0] = o[0]; s.friend[1] = o[1] + e[16] + 0.05; s.friend[2] = o[2]; const k = other.animator.gesture?.kind; s.watched = k === 'look' || k === 'nod'; } }
        const below = p.stunt?.kind === 'grip' && p.stunt.with !== undefined ? now.players.find((q) => q.id === p.stunt!.with)?.stunt : undefined; s.lifting = below?.kind === 'lift' ? clamp((below.t + ctx.alpha) / below.n) : 0;
        // Who is at the other end of the rope, or of the collar.
        s.other = null; if (p.hooked !== undefined) { const e = now.soldiers; for (let i = 0; i < e.count; i++) if (e.id[i] === p.hooked) { s.other = [e.x[i], e.y[i], e.z[i]]; break; } } else { const id = p.draggedBy ?? p.dragging; if (id !== undefined) s.other = typeof id === 'number' ? bodies.get(id)?.shown.position ?? null : now.people?.find((q) => q.id === id)?.position ?? null; }
        s.helping = p.stance === 'stand' && !!((p.motion?.buttons ?? 0) & Button.use) && now.players.some((q) => q.id !== p.id && q.stance === 'downed' && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < 2.2);
        body.turnsTo(uses.of(p.id), dt);
        if (body.inClass !== inClass) {
          const clothes = closet.get(`${body.character} ${body.look}`);
          if (clothes) { body.inClass = inClass; body.dress(clothes, body.look, ctx); }
        }
        if (body.look !== wardrobe.look) { const key = `${body.character} ${wardrobe.look}`, clothes = closet.get(key); if (!clothes) person(ctx, body.character).catch(() => {}); else if (wardrobe.hurry || !inView(ctx, body)) body.dress(clothes, wardrobe.look, ctx); }
        if (outfits.arrived.length > body.foreseen) { const own = closet.get(`${body.character} ${body.look}`); if (own) { body.foresee(outfits.arrived, own); body.foreseen = outfits.arrived.length; } }
        const over = outfits.of(p.id); if (!uses.holding.has(p.id) && over?.name !== (body.worn.what ?? undefined)) { const own = closet.get(`${body.character} ${body.look}`); if (own) body.wear(over, own, ctx); }
        body.update(dt, ctx, bodies); body.animator.own?.palm(s, uses.palms, uses.mouths); if (!inClass && p.stance !== 'dead' && !p.swimming && !(mine && ctx.film?.holds)) breath.add(dt, body, ctx); // in a close-up his own breath would hide his face
      });
      breath.update(dt);
      for (const [id, body] of bodies) if (seen.has(id)) body.stays(dt); else if (body.vanish(dt)) { bodies.delete(id); resting.add(ctx, id, body); }
      resting.leave(ctx);
    },
    reset() { for (const body of bodies.values()) body.fresh(); },
  };
}
/** Whose bodies are needed here: with friends whoever is on the list of the room, alone he himself. */
export function crewOf(ctx: ClientContext): CharacterId[] {
  const { roster } = (ctx.transport ?? {}) as Partial<NetTransport>;
  return roster?.length ? [...new Set(roster.map((r) => r.character))] : [ctx.snapshot?.players[0]?.character ?? save.character];
}
/** Sheet metal and headliner. */
const ROOF = 0.05;
const frustum = new THREE.Frustum(), lens = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.2);
function inView(ctx: ClientContext, body: Body): boolean { const p = body.shown.position; ball.center.set(p[0], p[1] + 0.9, p[2]); return frustum.setFromProjectionMatrix(lens.multiplyMatrices(ctx.camera.projectionMatrix, ctx.camera.matrixWorldInverse)).intersectsSphere(ball); }
const EULER = new THREE.Euler(), DEATH = ANIMS.indexOf('death'), ABOVE = ANIMS.indexOf('attackHigh'), BLOWS = [ABOVE, ANIMS.indexOf('attackLow'), ANIMS.indexOf('thrust')];
export type { Vec3 };

/** The bodies of friends whose line is gone, until it is back or they have left for good. */
export class Resting {
  private readonly bodies = new Map<number, Body>();
  private lost(ctx: ClientContext, id: number) { return !!ctx.snapshot && lineLost(id, ctx.snapshot, (ctx.transport as Partial<NetTransport>).roster); }
  add(ctx: ClientContext, id: number, body: Body) { if (!this.lost(ctx, id)) { body.dispose(ctx); return; } body.waits(); this.bodies.set(id, body); }
  back(ctx: ClientContext, p: Pick<PlayerState, 'id' | 'character'>): Body | undefined {
    const body = this.bodies.get(p.id); if (!body) return undefined;
    this.bodies.delete(p.id);
    if (body.character !== p.character) { body.dispose(ctx); return undefined; }
    body.returns(); bodies.set(p.id, body); return body;
  }
  /** The list says "connected" before the snapshot has him, and there may be no firm ground beside anybody yet. Only who is no longer on it has left. */
  leave(ctx: ClientContext) { const { roster } = ctx.transport as Partial<NetTransport>; for (const [id, body] of this.bodies) if (!roster?.some((r) => r.id === id)) { body.dispose(ctx); this.bodies.delete(id); } }
}

export function currentBody(ctx: ClientContext, p: Pick<PlayerState, 'id' | 'character'>): Body | undefined {
  const body = bodies.get(p.id);
  // A leave and join can share one server tick. There need not be an empty frame.
  if (body && body.character !== p.character) {
    body.dispose(ctx);
    bodies.delete(p.id);
    return undefined;
  }
  return body;
}
