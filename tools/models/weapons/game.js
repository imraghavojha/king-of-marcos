// Puts one weapon in front of the camera in the running game, lit by the real renderer. Used by game.sh.
const { ctx, THREE: T } = game;
if (!window.gun) {
  const { weaponLoader, setLevel } = await import('/tools/models/weapons/armory.ts');
  const loader = weaponLoader(ctx.renderer, '/node_modules/three/examples/jsm/libs/basis/'), have = {};
  // Other modules may steer the test page's camera, so ours is set last, just before drawing.
  const eye = new T.Vector3(), look = new T.Vector3(), draw = ctx.draw; let lens = 24;
  ctx.draw = () => { const c = ctx.camera; c.position.copy(eye); c.fov = lens; c.near = .02; c.updateProjectionMatrix(); c.lookAt(look); c.updateMatrixWorld(true); draw(); };
  window.gun = async (id, { az = 90, el = 10, width, at, hour, weather, fov = 24, x = 1458.5, z = -240, hide = ['shell'] } = {}) => {
    if (hour !== undefined) ctx.environment.hour = hour;
    if (weather) ctx.environment.weather = weather;
    for (const m of Object.values(have)) m.visible = false;
    const m = have[id] ??= await loader.parse(await (await fetch(`/assets/built/weapons/${ctx.tier}/${id}.glb?${Date.now()}`)).arrayBuffer(), id);
    if (!m.parent) ctx.scene.add(m);
    setLevel(m, 0); m.visible = true;
    if (id === 'rounds') m.children.filter((c) => 'part' in c.userData).forEach((c, i) => { c.position.set((i % 2) * .03, 0, -Math.floor(i / 2) * .001); c.position.x += Math.floor(i / 2) * .062 - .2; });
    for (const h of hide) { const p = m.getObjectByName(h); if (p) p.visible = false; }
    m.position.set(x, ctx.world.groundHeight(x, z) + 1.4, z); m.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(m, true), size = box.getSize(new T.Vector3()), c = at ? m.localToWorld(new T.Vector3(...at)) : box.getCenter(new T.Vector3());
    const cam = ctx.camera, a = T.MathUtils.degToRad(az), e = T.MathUtils.degToRad(el);
    lens = fov;
    const dist = (width ?? size.z * 1.1) / 2 / Math.tan(T.MathUtils.degToRad(fov / 2)) / cam.aspect;
    eye.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist).add(c);
    look.copy(c);
  };
}
