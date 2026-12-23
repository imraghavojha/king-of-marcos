// shot.mjs --query "only=combat&range=inspect&pause&light=day" --eval this. Fires and reloads each detailed weapon, films it
// and reports the travel of every moving part and socket. Throws if one that should move stays still, or a level is missing.
const { ctx, THREE: T } = game, combat = game.modules.find((m) => m.name === 'combat'), { renderer, scene, camera } = ctx, { range } = combat;
const { WEAPON_STATS } = await import('/src/shared/weapons.ts');
const ALL = { pistol: ['slide', 'magazinePart', 'sight', 'magazine'], pumpShotgun: ['pump', 'bolt', 'shell', 'left'], huntingRifle: ['bolt'], knife: [],
  carbine: ['bolt', 'magazinePart', 'magazine'], revolver: ['cylinder'], leverAction: ['lever', 'bolt', 'shell'], doubleBarrel: ['break', 'left', 'muzzle'], battleRifle: ['bolt', 'magazinePart'], autoShotgun: ['bolt', 'shell'],
  fiftyCal: ['bolt', 'magazinePart'], beltFed: ['bolt', 'magazinePart', 'belt'], grenadeLauncher: ['break', 'left', 'muzzle'], crossbow: ['bolt'], poleaxe: [], grenade: [], dynamite: [], propane: [], firework: [] };
const only = ctx.params.get('guns')?.split(','), MUST = Object.fromEntries(Object.entries(ALL).filter(([id]) => !only || only.includes(id)));
await renderer.setAnimationLoop(null);
await new Promise((r) => setTimeout(r, 100));
const W = 480, H = 270, COLS = 6;
renderer.setSize(W, H, false);
const ids = Object.keys(MUST), sheet = document.createElement('canvas'), report = {}, bad = [];
sheet.width = W * COLS; sheet.height = H * ids.length;
sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99';
const out = sheet.getContext('2d'), box = new T.Box3(), at = new T.Vector3(), size = new T.Vector3();
camera.aspect = W / H;
ids.forEach((id, row) => {
  Object.assign(range.player, { weapon: id, ammo: 0, reserve: 90, reloading: false });
  combat.update(0, ctx);
  const rig = combat.rigs.get(0), model = rig.models[id], rest = {}, far = {};
  if (!model.getObjectByName('body')?.children[0]?.isLOD && !['propane', 'dynamite'].includes(id)) bad.push(`${id} still has its simple mesh`);
  for (const s of ['right', 'muzzle', 'port', 'sight', 'magazine', ...(['knife', 'grenade', 'dynamite'].includes(id) ? [] : ['left'])]) if (!model.getObjectByName(s)) bad.push(`${id} has no ${s}`);
  const local = (o) => model.worldToLocal(o.localToWorld(new T.Vector3(.01, .05, -.3)));
  const watch = ['slide', 'bolt', 'pump', 'lever', 'break', 'cylinder', 'belt', 'magazinePart', 'shell', 'left', 'sight', 'magazine', 'muzzle', 'port'].filter((n) => model.getObjectByName(n));
  model.updateWorldMatrix(true, true);
  for (const n of watch) { rest[n] = local(model.getObjectByName(n)); far[n] = 0; }
  box.setFromObject(model, true); box.getCenter(at); box.getSize(size);
  camera.position.copy(at).add(new T.Vector3(.8, .28, .55).multiplyScalar(Math.max(size.z * 1.35, .5))); camera.lookAt(at); camera.updateProjectionMatrix();
  range.fire();
  const reload = WEAPON_STATS[id].reload.reduce((n, s) => n + s.ticks, 0), frames = 30 + reload + 6, keep = [0, 2, 9, 30 + reload * .3, 30 + reload * .6, 30 + reload * .92].map(Math.round);
  for (let i = 0; i < frames; i++) {
    range.player.reloading = i >= 30 && i < 30 + reload;
    combat.update(1 / 30, ctx);
    model.updateWorldMatrix(true, true);
    for (const n of watch) far[n] = Math.max(far[n], local(model.getObjectByName(n)).distanceTo(rest[n]));
    if (keep.includes(i)) { renderer.render(scene, camera); out.drawImage(renderer.domElement, keep.indexOf(i) * W, row * H, W, H); }
  }
  report[id] = Object.fromEntries(Object.entries(far).map(([k, v]) => [k, +v.toFixed(3)]));
  for (const n of MUST[id]) if (!(far[n] > .01)) bad.push(`${id} ${n} does not move`);
});
document.body.append(sheet);
console.log('PLAY ' + JSON.stringify(report));
if (bad.length) throw new Error(bad.join('; '));
