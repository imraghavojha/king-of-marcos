// Runs in the page, for faces.mjs: stands the four in the dark beside one lamp and puts the lens half a metre from a face.
import * as THREE from 'three/webgpu';
import { render } from '../../../src/client/render/api.ts';
import { bodies, wardrobe, type Look } from '../../../src/client/characters/players/api.ts';
import { B, FACE } from '../../../src/client/characters/players/data.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// Per view: the lens (metres right of, above and in front of the eyes), what it looks at, degrees; then the lamp in the same terms, its colour and strength, and a weak second light.
type Light = [x: number, y: number, z: number, color: number, candela: number];
const VIEWS: Record<string, { eye: Vec3; at: Vec3; lens: number; lamp: Light; fill?: Light }> = {
  lamp: { eye: [0.12, 0, 0.62], at: [0, -0.03, 0], lens: 28, lamp: [-0.7, 0.05, 0.45, 0xffb877, 5], fill: [1.2, 0.6, 0.2, 0x7f9fd0, 1] },
  window: { eye: [-0.2, -0.02, 0.6], at: [0, -0.03, 0], lens: 28, lamp: [1.1, 0.5, 0.5, 0x9db8e8, 7], fill: [-1.2, 0.1, -0.6, 0xffa860, 2.2] },
  eyes: { eye: [0.03, 0, 0.32], at: [0.012, 0, 0], lens: 24, lamp: [-0.55, 0.12, 0.45, 0xffb877, 3.6], fill: [1.2, 0.6, 0.2, 0x7f9fd0, 1] },
  mouth: { eye: [0.06, -0.05, 0.36], at: [0, -0.07, 0.02], lens: 24, lamp: [-0.55, 0.12, 0.45, 0xffb877, 3.6], fill: [1.2, 0.6, 0.2, 0x7f9fd0, 1] },
  profile: { eye: [0.6, 0, 0.12], at: [0, -0.02, -0.06], lens: 32, lamp: [-0.35, 0.25, 0.75, 0xffb877, 5], fill: [0.4, 0.5, -0.9, 0x7f9fd0, 3] },
  top: { eye: [0.15, 0.42, 0.42], at: [0, 0.06, -0.06], lens: 30, lamp: [-0.7, 0.5, 0.45, 0xffb877, 6], fill: [1.2, 0.6, 0.2, 0x7f9fd0, 2] },
  collar: { eye: [0.10, 0.02, 0.60], at: [0, -0.17, 0], lens: 30, lamp: [-0.7, 0.15, 0.55, 0xffb877, 5], fill: [1.2, 0.6, 0.2, 0x7f9fd0, 1.5] },
  back: { eye: [0.2, 0.05, -0.8], at: [0, -0.03, -0.09], lens: 32, lamp: [-0.7, 0.3, -0.4, 0xffb877, 5], fill: [1.2, 0.6, -0.4, 0x7f9fd0, 2] },
  body: { eye: [0.3, -0.35, 2.3], at: [0, -0.78, 0], lens: 46, lamp: [-1.2, 0.2, 1, 0xffb877, 16], fill: [1.6, 0.6, 0.6, 0x7f9fd0, 7] },
  /** As the game sees him: 2.8 m behind. For the change of levels. */
  game: { eye: [0.35, 0.1, -2.8], at: [0, -0.72, 0], lens: 44, lamp: [-1.6, 0.6, -2, 0xfff0dd, 30], fill: [1.8, 0.8, -1.2, 0xbfd0f0, 14] },
  /** The same place by the light of the hour alone, and with a torch in the hand of whoever follows him. */
  plain: { eye: [0.35, 0.1, -2.8], at: [0, -0.72, 0], lens: 44, lamp: [0, 0, -2, 0xffffff, 0] },
  torch: { eye: [0.35, 0.1, -2.8], at: [0, -0.72, 0], lens: 44, lamp: [0.75, -0.25, -2.6, 0xfff1dc, 45] },
  behind: { eye: [0.5, -0.3, -2.3], at: [0, -0.78, 0], lens: 46, lamp: [-1.2, 0.2, -1, 0xffb877, 16], fill: [1.6, 0.6, -0.6, 0x7f9fd0, 7] },
  chest: { eye: [0.25, -0.2, 0.95], at: [0, -0.33, 0], lens: 34, lamp: [-0.8, 0.1, 0.7, 0xffb877, 8], fill: [1.2, 0.5, 0.4, 0x7f9fd0, 3] },
  arm: { eye: [0.55, -0.45, 0.55], at: [0.2, -0.6, 0.05], lens: 34, lamp: [0.9, 0.1, 0.8, 0xffb877, 8], fill: [-0.6, 0.6, 0.6, 0x7f9fd0, 3] },
  feet: { eye: [0.3, -1.0, 0.9], at: [0, -1.55, 0], lens: 34, lamp: [-0.7, -0.9, 0.7, 0xffb877, 8], fill: [0.9, -0.6, 0.6, 0x7f9fd0, 3] },
};

/** Which way the head looks: the lens and the lamps go round with it, or a glance aside would spoil the picture. */
function facing(a: { pose: { q: Float32Array } }): number { const o = B.head * 4, [x, y, z, w] = a.pose.q.subarray(o, o + 4); return Math.atan2(-2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) * -1; }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function stand(game: any, options: { who: string[]; look: string; mood: string; dark?: string; /** The wall stands before them, for pictures from behind. */ behind?: boolean; /** A roof over each of them, for pictures in the shade. */ roof?: boolean }) {
  const { ctx } = game, m = game.modules.find((x: { name: string }) => x.name === 'characters'), run = m.update.bind(m), start = [...ctx.local.position] as Vec3, cam = ctx.camera as THREE.PerspectiveCamera;
  const wall = new THREE.MeshStandardNodeMaterial({ color: 0x3a3c40, roughness: 0.95 });
  m.events = () => {}; wardrobe.wear(options.look as Look, true);
  m.update = (dt: number, c: object) => {
    const base = ctx.snapshot, one = { id: 0, position: start, velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 0, reserve: 0, reloading: false, aiming: false, vehicle: null, ackSeq: 0, unarmed: true, look: options.look };
    const players = options.who.map((character, i) => ({ ...one, id: i + 1, character, position: [start[0] + i * 4, start[1], start[2]] })), held = { ...base, players, weaponsLowered: true, soldiers: { ...base.soldiers, count: 0 } };
    run(dt, Object.create(c, { snapshot: { value: held }, previous: { value: held }, local: { value: null } }));
  };
  for (let i = 0; i < 300 && !options.who.every((_, k) => ctx.scene.getObjectByName(`player:${k + 1}`)); i++) await new Promise((r) => setTimeout(r, 100));
  options.who.forEach((_, i) => { const back = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 0.1), wall); back.position.set(start[0] + i * 4, start[1] + 1.5, start[2] + (options.behind ? -1.6 : 1.3)); ctx.scene.add(back); });
  if (options.roof) options.who.forEach((_, i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.1, 7), wall); o.position.set(start[0] + i * 4, start[1] + 3, start[2] + 1.5); o.castShadow = true; ctx.scene.add(o); });
  const lamp = render.lights.add({ position: start, candela: 0, radius: 6, shadow: true }), fill = render.lights.add({ position: start, candela: 0, radius: 6 });
  // `dark`: kinds of mesh that cast no shadow, to find out what does.
  if (options.dark) ctx.scene.traverse((o: THREE.Object3D) => { if (options.dark!.split(',').some((k) => o.name === `player ${k}`)) o.castShadow = false; });
  let view = 'lamp', index = 0, grab: (() => void) | null = null; const draw = ctx.draw as () => void, p = new THREE.Vector3(), q = new THREE.Vector3();
  const moods = options.mood.split(',').filter(Boolean).map((x) => x.split(':'));
  const aim = () => {
    const v = VIEWS[view], b = bodies.get(index + 1), x = start[0] + index * 4, h = b ? b.animator.pose.p[B.eyeL * 3 + 1] : 1.65, z = b ? b.animator.pose.p[B.eyeL * 3 + 2] : -0.13, turned = b ? facing(b.animator) : 0, c = Math.cos(turned), s = Math.sin(turned), set = (o: THREE.Vector3, a: Vec3) => o.set(x + a[0] * c - a[2] * s, start[1] + h + a[1], start[2] + z - a[2] * c - a[0] * s);
    set(p, v.eye); set(q, v.at); cam.position.copy(p); cam.lookAt(q); cam.fov = v.lens; cam.near = 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    lamp.set({ position: set(p, v.lamp.slice(0, 3) as Vec3).toArray() as Vec3, color: v.lamp[3], candela: v.lamp[4] }); const f = v.fill; fill.set({ position: f ? set(p, f.slice(0, 3) as Vec3).toArray() as Vec3 : start, color: f?.[3] ?? 0, candela: f?.[4] ?? 0 });
    return b;
  };
  // The bodies choose their level of detail by the camera, so it has to be in place before they move, too.
  const move = m.update; m.update = (dt: number, c: object) => { aim(); move(dt, c); };
  ctx.draw = () => {
    const b = aim();
    if (b) b.animator.gesture = null; if (b) for (const [k, a] of moods) b.animator.face[FACE[k as keyof typeof FACE]] = Number(a);
    draw(); grab?.();
  };
  const real = () => performance.now(); for (let calm = 0, last = real(), until = last + 45000; calm < 15 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
  const show = async (who: string, name: string) => { index = options.who.indexOf(who); view = name; render.cut(); await new Promise((r) => setTimeout(r, 900)); };
  /** Pictures of somebody saying a line, 30 a second. Time is stepped by hand, so a busy machine gives the same film. */
  const act = async (who: string, name: string, line: string, seconds: number): Promise<string[]> => {
    await show(who, name); const clock = performance.now.bind(performance), canvas = ctx.renderer.domElement as HTMLCanvasElement, small = new OffscreenCanvas(canvas.clientWidth, canvas.clientHeight), c = small.getContext('2d')!, shots: Promise<Blob>[] = []; let fake = clock(), n = 0;
    performance.now = () => fake; bodies.get(index + 1)?.say(line, Math.max(1, seconds - 1.6));
    await new Promise<void>((done) => { grab = () => { fake += 1000 / 60; if (n++ % 2 === 0) { c.drawImage(canvas, 0, 0, small.width, small.height); shots.push(small.convertToBlob({ type: 'image/jpeg', quality: 0.9 })); } if (n >= seconds * 60) { grab = null; done(); } }; });
    performance.now = () => Math.max(fake, clock());
    return Promise.all(shots.map(async (b) => { const u = new Uint8Array(await (await b).arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); return btoa(s); }));
  };
  /** Hangs the meshes of one level on the body that stands before the lens. The body itself changes nothing, because it only acts when its own choice changes. */
  const level = async (l: number) => { const b = bodies.get(index + 1) as unknown as { meshes: THREE.Mesh[]; shapes: THREE.BufferGeometry[][] }; b.meshes.forEach((mesh, i) => { mesh.geometry = b.shapes[i][l]; mesh.visible = (mesh.geometry.index?.count ?? 0) > 0; }); for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame); };
  return Object.assign(show, { act, level, views: VIEWS });
}
