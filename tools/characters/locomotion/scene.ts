// Runs in the page, for film.mjs: draws the course and the player on it with the game's own character and weapon modules, seen by the game's
// own chase camera, and packs the pictures into a film as they come.
import * as THREE from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { bodies } from '../../../src/client/characters/players/api.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { CharacterId, Vec3, WeaponId } from '../../../src/shared/types.ts';
import type { World } from '../../../src/sim/world.ts';
import { BLOCK, COURSE, CRITIC, PLANTER, SHORT, KERB, R0, R1, R2, R3, S2, SIZE, STAIRS, WALLS, Walker, type Box } from './course.ts';

export interface Options { view: string; who: CharacterId; weapon: WeaponId; gait: number; legs?: string[]; width: number; height: number; /** Every so many pictures is drawn and filmed. */ every: number }
export interface Row { t: number; leg: string; p: Vec3; v: number; yaw: number }

/** Paving of one metre, so that speed and a sliding shoe can be read off the picture. */
function paving() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.fillStyle = '#8f8b83'; g.fillRect(0, 0, 512, 512);
  let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${i % 3 ? 60 : 200},${i % 3 ? 55 : 195},${i % 3 ? 50 : 180},0.08)`; g.fillRect((i % 2) * 256, (i >> 1) * 256, 256, 256); }
  for (let i = 0; i < 9000; i++) { const k = dice() * 90 + 80; g.fillStyle = `rgba(${k},${k - 4},${k - 10},0.35)`; g.fillRect(dice() * 512, dice() * 512, 1 + dice() * 2, 1 + dice() * 2); }
  g.strokeStyle = 'rgba(45,42,38,0.75)'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 256, 256, 256); g.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Packs what is on the canvas into a film, picture by picture, and hands the pieces on. */
export async function packs(canvas: HTMLCanvasElement, o: Options, send: (piece: string) => Promise<void>) {
  const parts: Promise<void>[] = []; let n = 0, failed: unknown = null;
  const film = new VideoEncoder({ error: (e) => { failed = e; }, output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); parts.push(send(btoa(s))); } });
  const wishes = ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a'].flatMap((codec) => (['no-preference', 'prefer-software'] as const).map((hardwareAcceleration) => ({ codec, width: o.width, height: o.height, bitrate: 14e6, framerate: 60 / o.every, avc: { format: 'annexb' as const }, hardwareAcceleration })));
  let found: VideoEncoderConfig | null = null; for (const w of wishes) if (!found && (await VideoEncoder.isConfigSupported(w)).supported) found = w;
  console.log('FILM is packed with', found?.codec, found?.hardwareAcceleration); if (!found) throw new Error('This browser packs no film.'); film.configure(found);
  return {
    /** False when the film is broken. */
    add(what: string) { if (failed) return false; try { const frame = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 * o.every / 60) }); film.encode(frame, { keyFrame: n % 60 === 0 }); frame.close(); if (n++ % 120 === 0) console.log('FILM', n, what, 'waiting for the encoder:', film.encodeQueueSize, film.state); } catch (e) { failed = e; } return !failed; },
    async over() { console.log('FILM is over', n); if (!failed) await film.flush(); console.log('FILM is packed', parts.length); await Promise.all(parts); if (failed) throw failed; return n; },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function build(game: any, o: Options) {
  const { ctx } = game, m = game.modules.find((x: { name: string }) => x.name === 'characters'), run = m.update.bind(m), cam = ctx.camera as THREE.PerspectiveCamera, chase = new ChaseCamera(), eye = cam.clone();
  gait.on = o.gait >= 2;
  const at: Vec3 = [ctx.local.position[0], ctx.local.position[1] + 5, ctx.local.position[2]], stage = new THREE.Group(); stage.position.fromArray(at); ctx.scene.add(stage);
  const map = paving(); map.repeat.set((SIZE.to[0] - SIZE.from[0]) / 2, (SIZE.to[1] - SIZE.from[1]) / 2); const floor = new THREE.Mesh(new THREE.BoxGeometry(SIZE.to[0] - SIZE.from[0], 0.2, SIZE.to[1] - SIZE.from[1]), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.92 }));
  floor.position.set((SIZE.from[0] + SIZE.to[0]) / 2, -0.1, -(SIZE.from[1] + SIZE.to[1]) / 2); floor.receiveShadow = true; stage.add(floor);
  const stone = new THREE.MeshStandardNodeMaterial({ color: 0x9a948a, roughness: 0.9 }), wall = new THREE.MeshStandardNodeMaterial({ color: 0x8a6f5c, roughness: 0.95 });
  const box = (b: Box, material: THREE.Material) => { const x = new THREE.Mesh(new THREE.BoxGeometry(b[1] - b[0], b[5] - b[4], b[3] - b[2] - 0.002), material); x.position.set((b[0] + b[1]) / 2, (b[4] + b[5]) / 2, -(b[2] + b[3]) / 2); x.castShadow = x.receiveShadow = true; stage.add(x); return x; };
  for (const b of [...STAIRS, KERB, BLOCK, PLANTER]) box(b, stone); const walls = WALLS.map((b) => ({ b, mesh: box(b, wall) }));
  const s = new THREE.Shape([new THREE.Vector2(R0, 0), new THREE.Vector2(R1, 1.5), new THREE.Vector2(R2, 1.5), new THREE.Vector2(R3, 0)]), slope = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3.2, bevelEnabled: false }), stone); slope.rotation.y = Math.PI / 2; slope.position.set(24 - 1.6, 0, 0); slope.castShadow = slope.receiveShadow = true; stage.add(slope);
  const legs = o.legs?.[0] === 'short' ? SHORT : o.legs?.[0] === 'critic' ? CRITIC : o.legs?.length ? COURSE.filter((l) => o.legs!.some((n) => n.startsWith('=') ? l.name === n.slice(1) : l.name.includes(n))) : COURSE, walker = new Walker(at, o.who, o.weapon, legs), { seen } = walker;
  const animator = () => bodies.get(0)?.animator;
  if (o.gait === 3) { for (let i = 0; i < 600 && !animator(); i++) await new Promise(requestAnimationFrame); const a = animator()!, trial = await (await import('./procedural.ts')).procedural((a as unknown as { rig: import('../../../src/client/characters/players/skeleton.ts').Rig }).rig, walker, at, '/refs/study/three-procedural-locomotion/src/index.ts'); (a as unknown as { walk: unknown }).walk = trial.hook; }
  // His breath stays out of the film: he runs through it, and from behind it hangs over cap and pack.
  ctx.scene.getObjectByName('breath')?.layers.disableAll();
  // In the corridor and round its corner the lens keeps its distance, and a wall between it and him is not drawn: this film is about the body.
  const narrow = () => seen.leg.name === 'corridor' || seen.leg.name === 'corner', hides = () => { const e = cam.position, open = o.view === 'play' && narrow(); for (const { b, mesh } of walls) { let between = false; if (open) for (let k = 0; k <= 40 && !between; k++) for (const up of [0.1, 0.9, 1.7]) { const f = k / 44, x = e.x + (seen.position[0] - e.x) * f - at[0], y = e.y + (seen.position[1] + up - e.y) * f - at[1], d = at[2] - (e.z + (seen.position[2] - e.z) * f); if (x > b[0] - 0.35 && x < b[1] + 0.35 && d > b[2] - 0.35 && d < b[3] + 0.35 && y < b[5] + 0.2) { between = true; break; } } mesh.visible = !between; } };
  // The lens must see walls the way it does in the game.
  const lens = { distance: Infinity, blocked: (...a: [number, number, number, number, number]) => !narrow() && walker.world.blocked!(...a), groundHeight: walker.world.groundHeight, terrainRay: () => Infinity,
    ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number) { this.distance = Infinity; for (let t = 0.1; t < limit; t += 0.1) if ((!narrow() && walker.world.blocked!(x + dx * t, y + dy * t - 0.05, z + dz * t, 0.03, 0.1)) || walker.world.groundHeight(x + dx * t, z + dz * t, y + 1.2) > y + dy * t) { this.distance = t; break; } } } as unknown as World;
  const rows: Row[] = []; let rolling = false, chased = false, passed: object | null = null;
  /** Puts the lens where the picture is taken from. The body chooses its level of detail by it, so it has to stand there before he is drawn. */
  let low = 0; const was = new THREE.Quaternion();
  const place = () => {
    if (o.view === 'play') {
      cam.position.copy(eye.position); cam.quaternion.copy(eye.quaternion); cam.fov = eye.fov;
      // On the stairs the feet are what is judged: further back going up, higher going down, and always with his shoes in the picture.
      if (low > 0.001) { const p = seen.position, up = at[2] - p[2] < S2 - 0.6, back = up ? 1 : 0.15; was.copy(cam.quaternion); cam.position.x += Math.sin(seen.yaw) * back * low; cam.position.z += Math.cos(seen.yaw) * back * low; cam.position.y += (up ? 0.05 : 0.5) * low; cam.lookAt(p[0], p[1] + 0.8, p[2]); cam.quaternion.slerp(was, 1 - low); }
    }
    else { const p = seen.position, a = seen.yaw + ({ side: Math.PI / 2, front: Math.PI * 0.85, quarter: 0.7, low: 0.25 }[o.view] ?? 0), d = o.view === 'low' ? 2.6 : 3.6; cam.position.set(p[0] + Math.sin(a) * d, p[1] + (o.view === 'low' ? 0.5 : 1.15), p[2] + Math.cos(a) * d); cam.lookAt(p[0], p[1] + (o.view === 'low' ? 0.6 : 0.9), p[2]); cam.fov = 46; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  m.events = () => {};
  m.update = (dt: number, c: unknown) => {
    if (rolling && !walker.done) walker.step(dt);
    low += ((seen.leg.name === 'stairs' ? 1 : 0) - low) * (1 - Math.exp(-4 * dt));
    // His body asks the walls too: without those of the course no hand goes to them and no shoulder turns in the door.
    const held = { ...ctx.snapshot, players: [{ ...seen.state, yaw: seen.yaw, pitch: seen.pitch }], soldiers: { ...ctx.snapshot.soldiers, count: 0 }, vehicles: [] }, level = { ...ctx.level, world: Object.assign(Object.create(ctx.level.world), { groundHeight: walker.world.groundHeight, blocked: walker.world.blocked }) };
    passed = Object.create(c as object, { snapshot: { value: held }, previous: { value: { ...held, players: [{ ...seen.before, yaw: seen.yaw, pitch: seen.pitch }] } }, alpha: { value: seen.alpha }, local: { value: null }, level: { value: level } });
    if (seen.shot) bodies.get(0)?.animator.shot(0.012);
    chased = seen.leg.chased ?? chased; const him = bodies.get(0) as unknown as { shown: { threat?: Vec3 | null } } | undefined; if (him) him.shown.threat = chased ? [seen.position[0] + Math.sin(seen.yaw) * 9, seen.position[1] + 1.6, seen.position[2] + Math.cos(seen.yaw) * 9] : null;
    place(); run(dt, passed); chase.yaw = seen.yaw; chase.pitch = seen.pitch - 0.05; chase.update(dt, seen.state, seen.position, lens, eye);
  };
  const arms = game.modules.find((x: { name: string }) => x.name === 'combat'), shoot = arms?.update.bind(arms); if (arms) { arms.events = () => {}; arms.update = (dt: number, c: unknown) => shoot(dt, passed ?? c); }
  const draw = ctx.draw as () => void; let grab: (() => void) | null = null;
  let turn = 0;
  ctx.draw = () => {
    if (rolling && turn++ % o.every) return;
    place(); hides(); draw(); grab?.();
  };
  return {
    rows,
    /** Films from here to the end of the course, or for so many seconds. Pieces of the film go to `send`. */
    async play(send: (piece: string) => Promise<void>, seconds = 200) {
      const film = await packs(ctx.renderer.domElement, o, send);
      const until = seen.time + seconds; rolling = true;
      await new Promise<void>((done) => { grab = () => { const fine = film.add(seen.leg.name); rows.push({ t: seen.time, leg: seen.leg.name, p: [seen.position[0] - at[0], seen.position[1] - at[1], at[2] - seen.position[2]], v: Math.hypot(seen.state.velocity[0], seen.state.velocity[2]), yaw: seen.yaw }); if (walker.done || seen.time >= until || !fine) { grab = null; rolling = false; done(); } }; });
      return film.over();
    },
  };
}
