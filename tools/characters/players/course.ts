// Runs in the page, for course.mjs: a small training course of stairs, a ramp and boxes for one player, moved by the game's own
// movement code, drawn by the game's own character module and seen by its own chase camera.
import * as THREE from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { Button as K, type CharacterId, type PlayerState, type Vec3, type WeaponId } from '../../../src/shared/types.ts';

type Step = [at: number, buttons: number, right: number, forward: number, turn?: number, tilt?: number];
type Place = 'flat' | 'stairs' | 'ramp' | 'boxes';
export const SCENES: Record<string, { place?: Place; weapon?: WeaponId; length: number; steps: Step[] }> = {
  run: { length: 4.6, steps: [[0, 0, 0, 0], [0.5, 0, 0, 1], [2.3, 0, 0, 0], [3, 0, 0, 1], [3.8, 0, 0, 0]] },
  sprintTurn: { length: 5.6, steps: [[0, 0, 0, 0], [0.3, K.sprint, 0, 1], [1.2, K.sprint, 0, 1, 1.9], [2.5, K.sprint, 0, 1, -1.9], [4, K.sprint, 0, 1], [4.6, 0, 0, 0]] },
  strafe: { length: 5, steps: [[0, 0, 1, 0], [1.2, 0, -1, 0], [2.3, 0, 1, 1], [3.2, 0, -1, -1], [4.2, 0, 0, 0]] },
  flick: { length: 3.6, steps: [[0, 0, 0, 0], [0.5, 0, 0, 0, 18], [0.65, 0, 0, 0], [1.8, 0, 0, 0, -9], [2, 0, 0, 0]] },
  crouch: { length: 4.4, steps: [[0, 0, 0, 0], [0.4, K.crouch, 0, 0], [1, K.crouch, 0, 1], [2.2, K.crouch, 1, 0], [3, K.crouch, 0, 0], [3.6, 0, 0, 0]] },
  slide: { length: 3, steps: [[0, K.sprint, 0, 1], [0.9, K.sprint | K.crouch, 0, 1], [1, K.sprint, 0, 1], [2.3, 0, 0, 0]] },
  stairs: { place: 'stairs', length: 4.8, steps: [[0, 0, 0, 1], [4, 0, 0, 0]] }, stairsWalk: { place: 'stairs', length: 5, steps: [[0, K.aim, 0, 1], [2.6, 0, 0, 0], [3.4, 0, 0, 1]] },
  slope: { place: 'ramp', length: 5, steps: [[0, 0, 0, 1], [1.6, 0, 0, 0], [2.4, 0, 0, 1], [4.4, 0, 0, 0]] },
  vault: { place: 'boxes', length: 4.4, steps: [[0, 0, 0, 1], [0.86, K.jump, 0, 1], [0.95, 0, 0, 1], [2.3, K.jump, 0, 1], [2.4, 0, 0, 1], [3.4, 0, 0, 1], [3.9, 0, 0, 0]] },
  jump: { length: 3, steps: [[0, 0, 0, 0], [0.4, K.jump, 0, 0], [0.5, 0, 0, 0], [1.4, 0, 0, 1], [1.7, K.jump, 0, 1], [1.8, 0, 0, 1], [2.5, 0, 0, 0]] },
};
const deep = (z: number) => -z - 3;
const HEIGHT: Record<Place, (x: number, z: number, max: number) => number> = {
  flat: () => 0,
  stairs: (_x, z) => { const d = deep(z); return d < 0 ? 0 : d < 3.36 ? 0.17 * Math.ceil((d + 1e-6) / 0.28) : d < 6 ? 2.04 : d < 9.36 ? 2.04 - 0.17 * Math.ceil((d - 6 + 1e-6) / 0.28) : 0; },
  ramp: (_x, z) => { const d = deep(z); return d < 0 ? 0 : d < 8 ? d / 4 : d < 11 ? 2 : d < 19 ? 2 - (d - 11) / 4 : 0; },
  boxes: (_x, z, max) => { const d = deep(z); return d > 1.6 && d < 1.95 && max > 0.95 ? 0.95 : d > 8 && d < 11 && max > 1.6 ? 1.6 : 0; },
};

export interface Course { play(name: string): Promise<string[]> }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function build(game: any, options: { view: string; who: CharacterId; weapon: WeaponId; every: number }): Promise<Course> {
  const { ctx } = game, m = game.modules.find((x: { name: string }) => x.name === 'characters'), run = m.update.bind(m), start = [...ctx.local.position] as Vec3, chase = new ChaseCamera(), cam = ctx.camera as THREE.PerspectiveCamera;
  const stone = new THREE.MeshStandardNodeMaterial({ color: 0x8d8a83, roughness: 0.9 }), sets: Partial<Record<Place, THREE.Group>> = {}, box = (g: THREE.Group, w: number, h: number, near: number, far: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, far - near), stone); o.position.set(0, h / 2, -3 - (near + far) / 2); o.castShadow = o.receiveShadow = true; g.add(o); };
  for (const p of ['stairs', 'ramp', 'boxes'] as Place[]) {
    const g = sets[p] = new THREE.Group(); g.position.fromArray(start); g.visible = false; ctx.scene.add(g);
    if (p === 'stairs') { for (let i = 0; i < 12; i++) { box(g, 3, 0.17 * (i + 1), i * 0.28, (i + 1) * 0.28); box(g, 3, 2.04 - 0.17 * (i + 1), 6 + i * 0.28, 6 + (i + 1) * 0.28 - 0.001); } box(g, 3, 2.04, 3.36, 6); }
    if (p === 'ramp') { const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(8, 2), new THREE.Vector2(11, 2), new THREE.Vector2(19, 0)]), o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }), stone); o.rotation.y = Math.PI / 2; o.position.set(-1.5, 0, -3); o.castShadow = o.receiveShadow = true; g.add(o); }
    if (p === 'boxes') { box(g, 3, 0.95, 1.6, 1.95); box(g, 3, 1.6, 8, 11); }
  }
  let seen: object | null = null, place: Place = 'flat', steps: Step[] = [], clock = 0, tick = 0, yaw = 0, pitch = 0, before: Vec3 = [...start], shown: Vec3 = [...start], old: PlayerState, now: PlayerState;
  const world: MovementWorld = { groundHeight: (x, z, max = Infinity) => start[1] + HEIGHT[place](x - start[0], z - start[2], max - start[1]) };
  const fresh = (weapon: WeaponId): PlayerState => ({ id: 1, character: options.who, position: [...start], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon, ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() });
  now = old = fresh(options.weapon);
  const step = () => steps.filter((s) => s[0] <= clock).pop() ?? [0, 0, 0, 0] as Step;
  m.events = () => {};
  m.update = (dt: number, c: unknown) => {
    clock += dt; const s = step(); yaw += (s[4] ?? 0) * dt; pitch += (s[5] ?? 0) * dt;
    while (tick < clock * 30) { tick++; old = now; before = [...now.position]; now = stepMovement(now, { seq: tick, moveX: s[2], moveY: s[3], yaw, pitch, buttons: s[1], weaponSlot: 0 }, world); }
    const k = Math.max(0, Math.min(1, 1 - (tick - clock * 30))); shown = before.map((v, i) => v + (now.position[i] - v) * k) as Vec3;
    // The character module draws whoever the snapshot holds. Only this module sees the course; the rest of the game goes on as it is.
    const held = { ...ctx.snapshot, players: [{ ...now, yaw, pitch }], soldiers: { ...ctx.snapshot.soldiers, count: 0 }, vehicles: [] }, level = { ...ctx.level, world: Object.assign(Object.create(ctx.level.world), { groundHeight: world.groundHeight }) };
    const player = Object.create(c as object, { snapshot: { value: held }, previous: { value: { ...held, players: [{ ...old, yaw, pitch }] } }, alpha: { value: k }, local: { value: null }, level: { value: level } }); aim(); run(dt, player); seen = player;
    chase.yaw = yaw; chase.pitch = pitch - 0.08; chase.update(dt, now, shown, null, eye);
  };
  // The gun is drawn by the combat module, which must see the same player.
  const arms = game.modules.find((x: { name: string }) => x.name === 'combat'), shoot = arms?.update.bind(arms); if (arms) { arms.events = () => {}; arms.update = (dt: number, c: unknown) => shoot(dt, seen ?? c); }
  const eye = cam.clone(), draw = ctx.draw as () => void; let grab: (() => void) | null = null;
  /** Puts the lens where the picture is taken from. A body chooses its level of detail by the camera, so this comes before it moves, too. */
  const aim = () => {
    if (options.view === 'play') { cam.position.copy(eye.position); cam.quaternion.copy(eye.quaternion); cam.fov = eye.fov; }
    else { const a = yaw + ({ side: Math.PI / 2, front: Math.PI * 0.85, quarter: 0.7 }[options.view] ?? 0), d = 3.4; cam.position.set(shown[0] + Math.sin(a) * d, shown[1] + 1.15, shown[2] + Math.cos(a) * d); cam.lookAt(shown[0], shown[1] + 0.9, shown[2]); cam.fov = 46; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  ctx.draw = () => { aim(); draw(); grab?.(); };
  return {
    async play(name) {
      const scene = SCENES[name]; for (const p of Object.keys(sets) as Place[]) sets[p]!.visible = p === (scene.place ?? 'flat'); place = scene.place ?? 'flat'; ctx.render?.shadows?.changed?.();
      now = old = fresh(scene.weapon ?? options.weapon); before = [...start]; shown = [...start]; clock = tick = 0; yaw = 0; pitch = 0; steps = scene.steps; m.reset?.();
      const canvas = ctx.renderer.domElement as HTMLCanvasElement, small = new OffscreenCanvas(canvas.clientWidth, canvas.clientHeight), c2 = small.getContext('2d')!, shots: Promise<Blob>[] = []; let n = 0;
      await new Promise<void>((done) => { grab = () => { if (n++ % options.every === 0) { c2.drawImage(canvas, 0, 0, small.width, small.height); shots.push(small.convertToBlob({ type: 'image/jpeg', quality: 0.88 })); } if (clock >= scene.length) { grab = null; done(); } }; });
      return Promise.all(shots.map(async (b) => { const u = new Uint8Array(await (await b).arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); return btoa(s); }));
    },
  };
}
