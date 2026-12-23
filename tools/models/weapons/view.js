// Weapon review sheet, drawn by the game's own renderer. Run by view.sh, which sets VIEW.
const V = VIEW;
const { ctx, THREE: T } = game;
const { renderer } = ctx;
await renderer.setAnimationLoop(null);
await new Promise((r) => setTimeout(r, 100));
const { weaponLoader, setLevel, setPart } = await import('/tools/models/weapons/armory.ts');
const { HDRLoader } = await import('/node_modules/three/examples/jsm/loaders/HDRLoader.js').then((m) => m, () => import('/node_modules/three/examples/jsm/loaders/RGBELoader.js').then((m) => ({ HDRLoader: m.RGBELoader })));
const loader = weaponLoader(renderer, '/node_modules/three/examples/jsm/libs/basis/');
const [W, H] = [V.w ?? 1200, V.h ?? 700], cols = V.cols ?? 2;
const shots = V.shots.flatMap((s) => (V.lights ?? ['sun']).map((l) => ({ light: l, ...s })));
const sheet = document.createElement('canvas');
sheet.width = W * cols; sheet.height = H * Math.ceil(shots.length / cols);
sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99';
const out = sheet.getContext('2d');
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
const LIGHT = { sun: { sun: 7, color: 0xffe9cc, dir: [-3, 5, 2.4], env: 1.0, exp: .75 }, overcast: { sun: 0, color: 0xffffff, dir: [0, 5, 0], env: 1.0, exp: 1 }, night: { sun: .5, color: 0xffb066, dir: [3, 2.4, 2], env: 1.6, exp: 1.3 } };
const envs = {}, models = {};
for (const l of new Set(shots.map((s) => s.light))) {
  const t = await new HDRLoader().loadAsync(`/refs/weapons/hdri/${l}.hdr`);
  t.mapping = T.EquirectangularReflectionMapping;
  envs[l] = t;
}
for (const id of new Set(shots.map((s) => s.id))) {
  const r = await fetch(`/assets/built/weapons/${V.tier ?? 'high'}/${id}.glb?${Date.now()}`);
  models[id] = await loader.parse(await r.arrayBuffer(), id);
}
const cam = new T.PerspectiveCamera(30, W / H, .01, 100);
for (let i = 0; i < shots.length; i++) {
  const s = shots[i], L = LIGHT[s.light], m = models[s.id], scene = new T.Scene();
  scene.environment = scene.background = envs[s.light];
  scene.backgroundBlurriness = .55;
  scene.environmentIntensity = scene.backgroundIntensity = L.env;
  renderer.toneMappingExposure = L.exp;
  if (L.sun) {
    const d = new T.DirectionalLight(L.color, L.sun);
    d.position.fromArray(L.dir);
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -.8, right: .8, top: .8, bottom: -.8, near: .1, far: 12 });
    d.shadow.bias = -.0004; d.shadow.normalBias = .0012;
    scene.add(d);
  }
  setLevel(m, s.level ?? 0);
  for (const h of s.hide ?? ['shell']) { const p = m.getObjectByName(h); if (p) p.visible = false; }
  for (const p of m.children) if ('part' in p.userData) { p.position.set(0, 0, 0); p.quaternion.identity(); }
  for (const [part, a] of Object.entries(s.parts ?? {})) setPart(m, part, a, a);
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0);
  scene.add(m);
  const box = new T.Box3().setFromObject(m, true), c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
  if (s.view === 'shoulder') { // the play camera: about a metre back, gun held at the right shoulder
    cam.fov = 60; cam.position.set(-.18, .34, .95); cam.lookAt(-.3, .02, -4);
  } else if (s.view === 'aim') {
    const e = m.getObjectByName('sight').position;
    cam.fov = s.fov ?? 42; cam.position.set(s.x ?? 0, e.y + (s.up ?? .0), e.z + (s.back ?? .42)); cam.lookAt(0, e.y, -30);
  } else {
    // az 90 is the shooter's right. at: model point, width: metres across the picture
    const az = T.MathUtils.degToRad(s.az ?? 90), el = T.MathUtils.degToRad(s.el ?? 4), at = s.at ? new T.Vector3(...s.at) : c;
    const width = s.width ?? Math.max(size.z, size.y * W / H) * 1.1;
    cam.fov = s.fov ?? 24;
    const dist = width / 2 / Math.tan(T.MathUtils.degToRad(cam.fov / 2)) / (W / H);
    cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(at);
    cam.lookAt(at);
  }
  cam.aspect = W / H; cam.updateProjectionMatrix();
  await renderer.compileAsync(scene, cam);
  renderer.render(scene, cam); renderer.render(scene, cam);
  out.drawImage(renderer.domElement, i % cols * W, Math.floor(i / cols) * H, W, H);
  scene.remove(m);
}
document.body.append(sheet);
