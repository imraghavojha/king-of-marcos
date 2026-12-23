const { render } = await import('/src/client/render/api.ts'), { city } = await import('/src/client/world/buildings/api.ts');
let burning = [];
window.lamps = (list) => { burning.forEach((l) => l.remove()); burning = []; window.list = list; };
window.sets = (slug, on) => { try { on ? city.showSet(slug, 'workshop') : city.hideSet(slug, 'workshop'); } catch (e) { console.log('PLAY set', String(e)); } };
// Runs in the page, for critic.mjs. Stops the game and lets it aim the camera like the art review did.
const { ctx, view, input, modules } = game, cam = ctx.camera, frame = () => new Promise((done) => requestAnimationFrame(done));
while (!ctx.snapshot || !ctx.local) await frame();
game.pause(true);
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
document.querySelectorAll('body > *:not(canvas):not(script)').forEach((el) => { if (!el.querySelector('canvas')) el.style.visibility = 'hidden'; });
ctx.params.set('drs', '0');
window.aim = async ({ id, from, to, fov = 60, scale = 1, hour, day, weather, gone = [] }) => {
  ctx.params.set('scale', String(scale));
  if (hour !== undefined) ctx.environment.hour = hour;
  if (day !== undefined) ctx.environment.day = day;
  if (weather !== undefined) ctx.environment.weather = weather;
  view.update = () => { cam.position.fromArray(from); cam.lookAt(...to); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  view.update();
  // Only the lamps near the eye, as in the game.
  burning = (window.list ?? []).map((l) => [Math.hypot(l.position[0] - from[0], (l.position[1] - from[1]) * 2, l.position[2] - from[2]), l]).sort((a, b) => a[0] - b[0]).slice(0, 24).map(([, l]) => render.lights.add({ position: l.position, color: l.color, candela: l.candela, radius: l.radius }));
  // What is behind a panel only shows once it has been shot away.
  for (const [x, y, z] of gone) {
    const near = ctx.level.world.boxes.map((b) => ({ b, d: Math.hypot(b.panel.center[0] - x, b.panel.center[1] - y, b.panel.center[2] - z) })).filter((q) => q.b.panel.kind !== 'floor').sort((p, q) => p.d - q.d)[0].b;
    const event = { type: 'panelBreak', building: near.b, panel: near.id, impulse: [4, 0, 0], point: near.panel.center, seed: 1 };
    for (const m of modules) m.events?.([event], ctx);
    console.log('PLAY broke', near.panel.kind, near.b, near.id, near.panel.center.join());
  }
  let ready = 0, frames = 0;
  while ((ready < 5 || frames < 38) && frames < 400) {
    await frame(); frames++;
    ready = modules.every((m) => (typeof m.settled === 'function' ? m.settled(ctx) : (m.settled ?? true))) ? ready + 1 : 0;
  }
  console.log('PLAY camera', id, frames, ready, ctx.renderer.info.render.drawCalls, ctx.renderer.info.render.triangles);
};
