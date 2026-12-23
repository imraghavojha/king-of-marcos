import * as THREE from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { environment, markStatic, moving, nits, particleLight, render, sceneColor, sceneDistance, softEdge, surface, surfaceNoise } from './api.ts';
import { tsl, type Node } from './tsl.ts';
import { frame } from './uniforms.ts';

const { Fn, vec2, vec3, float, positionWorld, positionLocal, positionPrevious, positionView, mix, smoothstep, uv, instanceIndex, hash, normalWorldGeometry, screenUV, bumpMap } = tsl;

/** A made-up street for testing light and weather. Not part of the game. */
export async function build(ctx: ClientContext, view: string): Promise<void> {
  const { scene, camera } = ctx, still = new THREE.Group();
  const seeded = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const plane = (n: number): Node => surfaceNoise(positionWorld.xz.mul(n));
  const wallUv = (): Node => mix(vec2(positionWorld.x.add(positionWorld.z), positionWorld.y), positionWorld.xz, smoothstep(0.6, 0.8, normalWorldGeometry.y.abs()));

  const make = (color: Node, rough: Node | number, options: Parameters<typeof surface>[1] = {}, bump?: Node): THREE.MeshStandardNodeMaterial => {
    const m = new THREE.MeshStandardNodeMaterial();
    m.colorNode = color; m.roughnessNode = float(rough) as never;
    if (bump) m.normalNode = bumpMap(bump, 1) as never;
    return surface(m, options);
  };
  const asphaltHeight = plane(1.7).b.mul(0.6).add(plane(0.11).g.mul(0.4));
  const asphalt = make(Fn(() => {
    const p = positionWorld, grain = plane(3.1).b, worn = plane(0.07).r;
    const base = mix(vec3(0.042, 0.042, 0.044), vec3(0.1, 0.098, 0.094), worn.mul(0.7).add(grain.mul(0.45)).clamp());
    const line = smoothstep(0.07, 0.05, p.x.abs().sub(0.12).abs()).mul(smoothstep(0.3, 0.55, plane(0.8).g.add(0.15)));
    const crack = smoothstep(0.1, 0.02, plane(0.19).a);
    return mix(mix(base, vec3(0.6, 0.42, 0.07), line), base.mul(0.45), crack);
  })(), plane(2.3).b.mul(0.25).add(0.72), { porosity: 0.85, height: asphaltHeight }, asphaltHeight.mul(0.012));
  const slab = plane(0.9).b.mul(0.7).add(0.15);
  const concrete = make(Fn(() => {
    const seam = smoothstep(0.012, 0.022, positionWorld.z.div(1.5).fract().sub(0.5).abs().sub(0.5).abs());
    return vec3(0.36, 0.345, 0.315).mul(plane(0.23).r.mul(0.5).add(0.62)).mul(plane(1.9).b.mul(0.3).add(0.85)).mul(seam.mul(0.55).add(0.45));
  })(), 0.86, { porosity: 0.75, height: slab }, slab.mul(0.006));
  const brick = (tone: Node, scale = 1): THREE.MeshStandardNodeMaterial => {
    const cell = (): { edge: Node; id: Node } => {
      const at = wallUv().mul(vec2(4.6, 13.3).mul(scale)).toVar(), row = at.y.floor();
      const p = vec2(at.x.add(row.mul(0.5)), at.y), f = p.fract();
      return { edge: smoothstep(0.0, 0.06, f.x.min(f.x.oneMinus()).mul(2.4)).mul(smoothstep(0, 0.16, f.y.min(f.y.oneMinus()).mul(2))), id: p.floor().dot(vec2(12.9898, 78.233)).sin().mul(43758.5453).fract() };
    };
    const lift = Fn(() => cell().edge)();
    return make(Fn(() => {
      const { edge, id } = cell(), stain = surfaceNoise(wallUv().mul(0.21)).r;
      return mix(vec3(0.33, 0.31, 0.28), tone.mul(id.mul(0.55).add(0.68)), edge).mul(stain.mul(0.6).add(0.62));
    })(), 0.88, { porosity: 0.8, height: lift }, lift.mul(0.01));
  };
  const plaster = (tone: Node): THREE.MeshStandardNodeMaterial => make(tone.mul(surfaceNoise(wallUv().mul(0.17)).r.mul(0.4).add(0.76)).mul(surfaceNoise(wallUv().mul(1.3)).b.mul(0.16).add(0.92)), 0.9, { porosity: 0.6 }, surfaceNoise(wallUv().mul(1.1)).b.mul(0.004));
  const grassTone = make(mix(vec3(0.075, 0.078, 0.03), vec3(0.19, 0.155, 0.075), plane(0.31).r.mul(0.8).add(plane(4).b.mul(0.4)).clamp()), 0.95, { porosity: 1, height: plane(1.2).b }, plane(1.2).b.mul(0.05));
  const mud = make(mix(vec3(0.075, 0.052, 0.034), vec3(0.17, 0.125, 0.085), plane(0.35).g.mul(0.7).add(plane(2.2).b.mul(0.4)).clamp()), 0.9, { porosity: 1, height: plane(0.35).g }, plane(0.35).g.mul(0.14).add(plane(1.7).b.mul(0.02)));
  const metal = make(vec3(0.62, 0.63, 0.65), plane(3).b.mul(0.2).add(0.24), { porosity: 0 }); (metal as Node).metalnessNode = float(1).mul((metal as Node).metalnessNode.div(1).max(0)).max(0.96);
  const glass = new THREE.MeshStandardNodeMaterial({ color: 0x0a0d10, roughness: 0.06, metalness: 0 });

  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, to: THREE.Object3D = still): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; to.add(mesh);
    return mesh;
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(11, 260, 60, 600).rotateX(-Math.PI / 2), asphalt), g = ground.geometry.attributes.position;
  for (let i = 0; i < g.count; i++) { const x = g.getX(i), z = g.getZ(i); g.setY(i, -0.0032 * x * x + 0.035 * Math.sin(z * 0.31) * Math.sin(x * 0.7 + z * 0.12)); }
  ground.geometry.computeVertexNormals(); still.add(ground);
  for (const side of [-1, 1]) { box(4.5, 0.32, 260, side * 7.75, -0.01, 0, concrete); }
  const field = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 140, 140).rotateX(-Math.PI / 2), mud), f = field.geometry.attributes.position;
  for (let i = 0; i < f.count; i++) { const x = f.getX(i), z = f.getZ(i); f.setY(i, -0.3 + 0.22 * Math.sin(x * 0.21) * Math.sin(z * 0.17 + 1) + 0.1 * Math.sin(x * 0.63 + z * 0.4)); }
  field.geometry.computeVertexNormals(); field.position.set(222, 0, -40); still.add(field);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(260, 400).rotateX(-Math.PI / 2), grassTone); lawn.position.set(-140, -0.06, 0); still.add(lawn);

  const tones = [vec3(0.32, 0.115, 0.07), vec3(0.42, 0.36, 0.27), vec3(0.26, 0.1, 0.075), vec3(0.5, 0.45, 0.37), vec3(0.2, 0.135, 0.1)];
  const walls = [brick(tones[0]), plaster(tones[1]), brick(tones[2]), plaster(tones[3]), brick(tones[4], 0.9)];
  const lit = new THREE.MeshStandardNodeMaterial({ color: 0x0a0d10, roughness: 0.08 });
  const night = smoothstep(0.08, -0.06, environment.solarDirection.y);
  lit.emissiveNode = nits(0xffc98a, night.mul(110).mul(surfaceNoise(positionWorld.xy.mul(0.6)).g.mul(0.7).add(0.5)));
  for (const side of [-1, 1]) for (let i = 0, z = -112; z < 60; i++) {
    const wide = 9 + Math.floor(seeded() * 8), tall = 5.5 + Math.floor(seeded() * 4) * 3.4, x = side * 16, wall = walls[Math.floor(seeded() * walls.length)];
    const gap = side === 1 && z > -30 && z < 14;
    if (!gap) {
      box(12, tall, wide - 0.05, x, tall / 2, z + wide / 2, wall); box(12.4, 0.35, wide + 0.1, x, tall + 0.05, z + wide / 2, concrete);
      for (let level = 0; level * 3.4 + 3 < tall; level++) for (let c = 1.6; c < wide - 1.2; c += 2.6) {
        const shop = level === 0;
        box(0.12, shop ? 2.3 : 1.7, shop ? 2.1 : 1.15, x - side * 5.98, level * 3.4 + (shop ? 1.55 : 2), z + c, seeded() > 0.55 ? lit : glass);
        box(0.3, 0.14, shop ? 2.3 : 1.4, x - side * 6.02, level * 3.4 + (shop ? 0.34 : 1.08), z + c, concrete);
        box(0.22, 0.18, shop ? 2.3 : 1.4, x - side * 6.02, level * 3.4 + (shop ? 2.78 : 2.94), z + c, concrete);
      }
      if (seeded() > 0.4) box(2.4, 0.12, wide * 0.8, x - side * 7.2, 3.05, z + wide / 2, metal);
    }
    z += wide;
  }

  // A room with an open front on the west side of the gap, to look out of and into.
  const room = new THREE.Group(); room.position.set(16, 0, -8); still.add(room);
  const paint = plaster(vec3(0.55, 0.5, 0.42)), wood = make(mix(vec3(0.16, 0.085, 0.04), vec3(0.3, 0.17, 0.085), surfaceNoise(positionWorld.xz.mul(vec2(0.25, 2.4))).g), 0.62, { sheltered: true });
  box(10, 0.2, 14, 0, 0.12, 0, wood, room); box(10.4, 0.3, 14.4, 0, 3.9, 0, concrete, room); box(0.3, 3.8, 14, 5, 2, 0, paint, room);
  for (const z of [-7, 7]) box(10, 3.8, 0.3, 0, 2, z, paint, room);
  for (const z of [-6, -2, 2, 6]) box(0.5, 3.8, 0.5, -4.9, 2, z, concrete, room);
  for (let i = 0; i < 5; i++) { box(1.2, 0.08, 1.2, -1 + (i % 2) * 3, 0.95, -5 + i * 2.4, wood, room); box(0.12, 0.8, 0.12, -1 + (i % 2) * 3, 0.55, -5 + i * 2.4, metal, room); }
  render.lights.add({ position: [17, 3.3, -11], color: 0xffbd7a, candela: 260, radius: 10, room: new THREE.Box3(new THREE.Vector3(10.6, 0, -15), new THREE.Vector3(21, 3.8, -1)) });
  render.lights.add({ position: [17, 3.3, -5], color: 0xffbd7a, candela: 260, radius: 10, room: new THREE.Box3(new THREE.Vector3(10.6, 0, -15), new THREE.Vector3(21, 3.8, -1)) });

  // Street lights that only matter after dark, one neon sign and two fires.
  const globe = new THREE.MeshStandardNodeMaterial({ color: 0x222222 }); globe.emissiveNode = nits(0xffb469, night.mul(9000));
  for (let z = -100; z <= 50; z += 25) for (const side of [-1, 1]) {
    box(0.14, 6.6, 0.14, side * 6.2, 3.3, z, metal); box(1.5, 0.1, 0.1, side * 5.5, 6.5, z, metal); box(0.5, 0.1, 0.26, side * 4.9, 6.42, z, globe);
    lamps.push(render.lights.add({ position: [side * 4.9, 6.3, z], color: 0xffad5e, candela: 0, radius: 21, direction: [0, -1, 0], angle: 1.25, softness: 0.7 }));
  }
  const neon = new THREE.MeshStandardNodeMaterial({ color: 0x100404 }); neon.emissiveNode = nits(0xff1c30, night.mul(3200).add(260)); box(0.1, 0.12, 4, -9.86, 4.3, -20, neon); box(0.1, 1, 0.12, -9.86, 3.7, -18, neon);
  lamps.push(render.lights.add({ position: [-9.3, 4, -20], color: 0xff2338, candela: 0, radius: 13 }));
  const fires = [[27, 0.3, -46], [44, 0.3, -70], [3.5, 0.3, -52]] as const;
  for (const [x, y, z] of fires) render.lights.add({ position: [x, y + 1.3, z], color: 0xff8a3c, candela: 1500, radius: 24, flicker: 0.45 });

  // Trees: trunk, crossed boughs and leaf cards.
  const leaf = make(mix(vec3(0.045, 0.07, 0.018), vec3(0.13, 0.15, 0.045), hash(instanceIndex)), 0.8, { porosity: 0.3, puddles: 0 });
  leaf.side = THREE.DoubleSide; (leaf as Node).maskNode = uv().sub(0.5).length().add(surfaceNoise(uv().mul(0.23).add(hash(instanceIndex))).g.mul(0.5)).lessThan(0.62);
  const bark = make(vec3(0.115, 0.085, 0.06).mul(surfaceNoise(wallUv().mul(vec2(2, 0.3))).g.mul(0.9).add(0.5)), 0.95, {}, surfaceNoise(wallUv().mul(vec2(2, 0.3))).g.mul(0.03));
  const spots = [[-9, -34], [9, -62], [-9, 8], [25, -22], [32, 6], [60, -20], [9.2, 24], [-9, -78], [48, 14], [75, -60]], cards = 420;
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.62), leaf, spots.length * cards), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  spots.forEach(([x, z], t) => {
    const tall = 3.2 + seeded() * 1.6, trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.26, tall, 9), bark);
    trunk.position.set(x, tall / 2, z); trunk.castShadow = true; still.add(trunk);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 2.6, 6), bark), a = i * 1.05; b.position.set(x + Math.cos(a) * 0.8, tall + 0.7, z + Math.sin(a) * 0.8); b.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); b.castShadow = true; still.add(b); }
    for (let i = 0; i < cards; i++) {
      const a = seeded() * 6.283, y = seeded() * 2 - 1, r = 2.5 * Math.cbrt(seeded()), s = Math.sqrt(1 - y * y);
      m4.compose(new THREE.Vector3(x + Math.cos(a) * s * r, tall + 1.7 + y * r * 0.72, z + Math.sin(a) * s * r), q.setFromEuler(e.set(seeded() * 6, seeded() * 6, seeded() * 6)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.7 + seeded() * 0.8));
      leaves.setMatrixAt(t * cards + i, m4);
    }
  });
  leaves.castShadow = true; leaves.frustumCulled = false; still.add(leaves);
  scene.add(still); markStatic(still);

  // Water with depth, shore and reflection.
  const water = new THREE.MeshStandardNodeMaterial({ roughness: 0.04, transparent: true }), wet = water as Node; water.depthWrite = false;
  const wave = (n: number, s: number): Node => surfaceNoise(positionWorld.xz.mul(n).add(environment.time.mul(s)));
  wet.normalNode = bumpMap(wave(0.31, 0.012).g.mul(0.05).add(wave(0.9, -0.02).g.mul(0.02)), 1);
  const deep = sceneDistance().add(positionView.z).max(0);
  wet.colorNode = vec3(0.012, 0.022, 0.018); wet.opacityNode = float(1);
  wet.emissiveNode = sceneColor(screenUV.add(wave(0.7, 0.02).rg.sub(0.5).mul(0.02))).mul(vec3(0.55, 0.32, 0.4).mul(deep).negate().exp());
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(38, 30).rotateX(-Math.PI / 2), water); pond.position.set(58, -0.33, -38); scene.add(pond);

  // People-sized boxes that march, so motion and shadows can be judged.
  const count = 640, cloth = new THREE.MeshStandardNodeMaterial();
  const pick = hash(instanceIndex.add(11)), part = positionLocal.y;
  cloth.colorNode = mix(mix(vec3(0.3, 0.018, 0.014), vec3(0.32, 0.3, 0.26), pick.greaterThan(0.45)), vec3(0.13, 0.13, 0.135), part.greaterThan(1.42)) as never;
  cloth.roughnessNode = mix(0.85, 0.35, part.greaterThan(1.42)) as never; cloth.metalnessNode = part.greaterThan(1.42).select(0.9, 0) as never;
  surface(cloth, { porosity: 1, puddles: 0, dirt: smoothstep(1.1, 0, part).mul(0.75).add(0.12), blood: pick.greaterThan(0.8).select(0.4, 0) });
  const phase = hash(instanceIndex).mul(6.28), walk = (time: Node, p: Node): Node => {
    const swing = time.mul(5).add(phase).sin();
    return p.add(vec3(0, swing.abs().mul(0.05), 0)).add(vec3(swing.mul(0.03), 0, time.mul(1.4).add(phase.mul(3)).mod(60)));
  };
  const body = new THREE.CapsuleGeometry(0.24, 0.95, 5, 10).translate(0, 0.72, 0), head = new THREE.SphereGeometry(0.15, 10, 8).translate(0, 1.6, 0);
  const man = new THREE.BufferGeometry(), sources = [body.toNonIndexed(), head.toNonIndexed()];
  for (const [key, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) man.setAttribute(key, new THREE.BufferAttribute(new Float32Array(sources.flatMap((s) => [...s.attributes[key].array])), n));
  (cloth as Node).positionNode = moving(walk(environment.time, positionLocal), walk(environment.timePrevious, positionPrevious));
  const men = new THREE.InstancedMesh(man, cloth, count);
  for (let i = 0; i < count; i++) { const far = i > 120; m4.makeRotationY(0); m4.setPosition(far ? 18 + seeded() * 60 : (seeded() - 0.5) * 9, far ? -0.3 : 0, far ? -150 + seeded() * 60 : -96 + seeded() * 30); men.setMatrixAt(i, m4); }
  men.castShadow = true; men.frustumCulled = false; scene.add(men);

  // Smoke columns from the fires.
  const puffs = 90, smoke = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), s = smoke as Node, id = hash(instanceIndex.add(3));
  const life = environment.time.mul(0.055).add(id).fract(), which = instanceIndex.mod(3), rise = life.mul(24).add(0.8);
  const from = which.equal(0).select(vec3(...fires[0]), which.equal(1).select(vec3(...fires[1]), vec3(...fires[2])));
  s.positionNode = from.add(vec3(rise.mul(0.42).add(id.mul(9).sin().mul(life).mul(2)), rise, id.mul(31).cos().mul(life).mul(2.4))); s.scaleNode = life.mul(8).add(1.3); s.rotationNode = id.mul(6.28).add(life);
  const veil = smoothstep(0.5, 0.12, uv().sub(0.5).length().add(surfaceNoise(uv().mul(0.14).add(id)).r.sub(0.5).mul(0.42)));
  s.colorNode = particleLight(mix(vec3(0.05, 0.045, 0.042), vec3(0.24, 0.23, 0.22), life), { thickness: 0.7 });
  s.opacityNode = veil.mul(life.oneMinus().pow(1.4)).mul(smoothstep(0, 0.06, life)).mul(0.62).mul(softEdge(0.9));
  const column = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), smoke); (column as Node).count = puffs; column.frustumCulled = false; column.renderOrder = 20; scene.add(column);

  // Marks to look at.
  for (let i = 0; i < 40; i++) render.decals.add({ kind: 'bullet', position: [-9.95, 0.8 + seeded() * 2, -6 + seeded() * 8], normal: [1, 0, 0], size: 0.05 + seeded() * 0.06, seed: i * 3.7 });
  for (let i = 0; i < 9; i++) render.decals.add({ kind: 'blood', position: [(seeded() - 0.5) * 7, 0, 2 + seeded() * 14], normal: [0, 1, 0], size: 0.5 + seeded() * 1.1, seed: i * 9.1, amount: 0.8 });
  render.decals.add({ kind: 'bloodPool', position: [1.2, 0, 7], normal: [0, 1, 0], size: 1.5, seed: 4 }); render.decals.add({ kind: 'scorch', position: [-2.4, 0, 9.5], normal: [0, 1, 0], size: 4.2, seed: 8 });
  render.decals.add({ kind: 'blood', position: [-9.95, 1.5, -2.6], normal: [1, 0, 0], size: 1.2, seed: 77 }); render.decals.add({ kind: 'soot', position: [-9.95, 2.6, 0.2], normal: [1, 0, 0], size: 2.4, seed: 5 }); render.decals.add({ kind: 'mud', position: [2.6, 0, 11], normal: [0, 1, 0], size: 2, seed: 3 });

  const VIEWS: Record<string, [number[], number[], number]> = {
    street: [[1.6, 1.75, 34], [-0.6, 2.4, -20], 62], war: [[84, 1.85, -74], [40, 3.2, -52], 60], room: [[20, 1.75, -4], [6, 1.6, -13], 68], wall: [[-4.4, 1.6, 2], [-9.8, 1.7, -4], 55], pond: [[42, 2.1, -18], [66, 0.2, -46], 60], up: [[2, 1.7, 30], [-2, 12, -10], 75], ground: [[1.5, 1.2, 12], [1, 0, 6], 55],
  };
  const look = (name: string): void => {
    const [at, to, fov] = VIEWS[name] ?? VIEWS.street;
    camera.position.fromArray(at); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(to[0], to[1], to[2]);
  };
  look(view);
  Object.assign((window as unknown as { __render: object }).__render, { look });
  render.addPass({ name: 'Stage lamps', stage: 'beforeOpaque', render() { const on = THREE.MathUtils.smoothstep(-environment.solarDirection.value.y, -0.08, 0.06); lamps.forEach((l, i) => { l.candela = on * (i === lamps.length - 1 ? 420 : 2400); }); } });
  void frame;
}
const lamps: ReturnType<typeof render.lights.add>[] = [];
