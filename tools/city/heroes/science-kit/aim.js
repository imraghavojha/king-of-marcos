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
