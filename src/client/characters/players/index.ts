import * as THREE from 'three/webgpu';
import { Button, type CharacterId, type PlayerState, type SimEvent, type Vec3 } from '../../../shared/types.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { Animator, type GunMotion, type Shown } from './animator.ts';
import { loadPerson, loadShared, type Person, type Shared } from './data.ts';
import { personMaterials, type PersonMaterials } from './material.ts';
import { clamp, ease, wrap } from './maths.ts';
import { DirectSkeleton, Rig } from './skeleton.ts';

const direction = new THREE.Vector3(), eye = new THREE.Vector3(), turn = new THREE.Quaternion();
/** Metres at which each level of detail takes over, for a 60 degree lens. */
const REACH = { low: [-1, 7, 24], medium: [4, 14, 40], high: [7, 20, 55] } as const;

/** Which pieces of gear are on: the campaign hands them out as it goes. ?gear=0..4 overrides it. */
const GEAR: Record<string, number> = { body: 0, holster: 1, pack: 2, rig: 5, extras: 9 };
function gearLevel(ctx: ClientContext): number { const asked = ctx.params.get('gear'); if (asked !== null) return [0, 1, 2, 5, 9][Number(asked)] ?? 9; const id = ctx.level?.mission.id ?? '', n = parseInt(id, 10); return Number.isNaN(n) ? 2 : n; }

/** One player on screen. */
class Body {
  readonly group = new THREE.Group(); readonly mount = new THREE.Object3D(); readonly animator: Animator;
  readonly shown: Shown; readonly character: CharacterId;
  private skeleton = new DirectSkeleton(); private meshes: THREE.SkinnedMesh[] = []; private shapes: THREE.BufferGeometry[][] = []; private level = -1; private materials: PersonMaterials; private rig: Rig;
  private gun: THREE.Object3D | undefined; private search = 0; private gunMotion: GunMotion = { position: new Float32Array(3), quaternion: Float32Array.of(0, 0, 0, 1) };
  private buttons = 0; private wounds = 0; private health = 100; private id: number;

  constructor(id: number, state: PlayerState, person: Person, shared: Shared, rig: Rig, ctx: ClientContext) {
    this.id = id; this.rig = rig; this.character = state.character; this.animator = new Animator(rig); this.materials = personMaterials(shared, person, ctx.tier);
    this.shown = { state, position: [...state.position], yaw: state.yaw, pitch: state.pitch, zoom: 0, shoulder: 1, seat: null };
    this.group.name = `player:${id}`; this.mount.name = `weaponMount:${id}`;
    const level = gearLevel(ctx), groups = person.groups.map((name, i) => [name, i] as const).filter(([name]) => (GEAR[name] ?? 0) <= level).map(([, i]) => i);
    for (const kind of person.kinds) {
      const levels = [0, 1, 2, 3].map((l) => {
        const parts = groups.map((g) => kind.levels[g][l]), index = new Uint32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { index.set(p, at); at += p.length; }
        const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(kind.geometry.attributes)) g.setAttribute(name, a); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7); return g;
      });
      const mesh = new THREE.SkinnedMesh(levels[0], this.materials[kind.name]); mesh.bindMode = THREE.DetachedBindMode; mesh.bind(this.skeleton, new THREE.Matrix4()); mesh.boundingSphere = levels[0].boundingSphere!.clone();
      mesh.castShadow = kind.name !== 'glass'; mesh.receiveShadow = true; mesh.name = `player ${kind.name}`; if (kind.name === 'glass') mesh.renderOrder = 10; this.meshes.push(mesh); this.shapes.push(levels); this.group.add(mesh);
    }
    ctx.scene.add(this.group, this.mount);
  }

  event(e: SimEvent) {
    const a = this.animator;
    if (e.type === 'shot' && e.shooter === this.id) { if (e.weapon === 'knife') a.play('slash'); else if (e.weapon === 'poleaxe') a.play('poleChop'); else if (e.weapon === 'grenade' || e.weapon === 'dynamite' || e.weapon === 'propane' || e.weapon === 'firework') a.play('throw'); else a.shot(WEAPON_STATS[e.weapon].recoil[0][1]); }
    else if (e.type === 'playerHurt' && e.player === this.id) { const p = this.shown.position; a.hit(Math.atan2(-(e.from[0] - p[0]), -(e.from[2] - p[2])), e.amount); }
  }

  update(dt: number, ctx: ClientContext) {
    const s = this.shown, p = s.state, a = this.animator;
    const pressed = (p.motion?.buttons ?? 0) & ~this.buttons; this.buttons = p.motion?.buttons ?? 0;
    if (pressed & Button.melee && p.stance === 'stand' && p.weapon !== 'knife' && p.weapon !== 'poleaxe') a.play(Math.random() < 0.5 ? 'kick' : 'shove'); if (pressed & Button.throwItem && p.stance !== 'downed') a.play('throw');
    if ((this.search -= dt) <= 0) { this.gun = ctx.scene.getObjectByName(`weapon:${this.id}`); this.search = 0.5; }
    if (this.gun) { this.gun.position.toArray(this.gunMotion.position); this.gun.quaternion.toArray(this.gunMotion.quaternion); }
    a.update(dt, s, ctx.level?.world ?? null, this.gun ? this.gunMotion : null);
    this.group.position.fromArray(s.position); this.group.rotation.y = a.yaw; this.mount.position.fromArray(a.mountPosition); this.mount.quaternion.fromArray(a.mountQuaternion);
    this.rig.write(a.pose, this.skeleton.boneMatrices!);
    if (p.health < this.health) this.wounds = Math.min(1, this.wounds + (this.health - p.health) / 130); else this.wounds = ease(this.wounds, clamp(1 - p.health / 100) * 0.6, 0.02, dt); this.health = p.health;
    const m = this.materials.state; m.blood.value = this.wounds * 0.55; m.bends.fromArray(a.bends);
    const away = ctx.camera.getWorldPosition(eye).distanceTo(direction.set(s.position[0], s.position[1] + 1.3, s.position[2])), own = ctx.local?.state === p; m.fade.value = own ? clamp((away - 0.34) / 0.5, 0.12, 1) : 1;
    const seen = away * Math.tan((ctx.camera.fov * Math.PI) / 360) / 0.577, r = REACH[ctx.tier], level = seen < r[0] ? 0 : seen < r[1] ? 1 : seen < r[2] ? 2 : 3;
    if (level !== this.level) { this.level = level; this.meshes.forEach((mesh, i) => { mesh.geometry = this.shapes[i][level]; mesh.visible = (mesh.geometry.index?.count ?? 0) > 0; }); }
  }
  dispose(ctx: ClientContext) { ctx.scene.remove(this.group, this.mount); }
}

export function create(): ClientModule & { bodies: Map<number, Body> } {
  const bodies = new Map<number, Body>(), people = new Map<CharacterId, Promise<Person>>(), waiting = new Set<number>(), seen = new Set<number>(); let shared: Shared, rig: Rig, ready = false;
  const person = (ctx: ClientContext, id: CharacterId) => { let p = people.get(id); if (!p) people.set(id, p = loadPerson(ctx.assets, id).catch(() => loadPerson(ctx.assets, 'raghav'))); return p; };
  const want = async (ctx: ClientContext, p: PlayerState) => { waiting.add(p.id); try { const who = await person(ctx, p.character); bodies.set(p.id, new Body(p.id, p, who, shared, rig, ctx)); } catch (error) { console.error(error); } waiting.delete(p.id); };
  return {
    name: 'players', bodies,
    async init(ctx) {
      try { shared = await loadShared(ctx.assets); rig = new Rig(shared.motion); await person(ctx, 'raghav'); ready = true; } catch (error) { console.error('Player characters are missing. Run tools/characters/players/build.sh.', error); }
    },
    events(events) { for (const e of events) for (const body of bodies.values()) body.event(e); },
    update(dt, ctx) {
      const now = ctx.snapshot; if (!ready || !now) return; seen.clear();
      for (const p of now.players) {
        const mine = ctx.local && p.id === ctx.transport.playerId, body = bodies.get(p.id); seen.add(p.id);
        if (!body) { if (!waiting.has(p.id)) void want(ctx, p); continue; }
        const s = body.shown;
        if (mine) {
          const l = ctx.local!; s.state = l.state; for (let i = 0; i < 3; i++) s.position[i] = l.position[i]; s.zoom = l.zoom; s.shoulder = l.shoulder;
          // The aim point only moves with the simulation's steps, so its distance is kept and the camera's own angles, which are smooth, give the direction.
          ctx.camera.getWorldPosition(eye); const reach = Math.max(2.5, eye.distanceTo(direction.fromArray(l.aim))); direction.set(0, 0, -1).applyQuaternion(turn.setFromEuler(EULER.set(l.pitch, l.yaw, 0, 'YXZ'))).multiplyScalar(reach).add(eye);
          const x = direction.x - s.position[0], y = direction.y - (s.position[1] + 1.45), z = direction.z - s.position[2]; s.yaw = Math.atan2(-x, -z); s.pitch = Math.atan2(y, Math.hypot(x, z));
        } else {
          const old = ctx.previous?.players.find((q) => q.id === p.id) ?? p, t = ctx.alpha; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = old.position[i] + (p.position[i] - old.position[i]) * t; s.yaw = old.yaw + wrap(p.yaw - old.yaw) * t; s.pitch = old.pitch + (p.pitch - old.pitch) * t; s.zoom = ease(s.zoom, p.aiming ? 1 : 0, 14, dt);
        }
        body.update(dt, ctx);
      }
      for (const [id, body] of bodies) if (!seen.has(id)) { body.dispose(ctx); bodies.delete(id); }
    },
    reset() { for (const body of bodies.values()) body.animator.reset(); },
  };
}
const EULER = new THREE.Euler();
export type { Vec3 };
