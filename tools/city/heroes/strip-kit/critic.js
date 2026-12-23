const { ctx, view, input, modules } = game,
  cam = ctx.camera;
const tick = () => new Promise((resolve) => requestAnimationFrame(resolve));
while (!ctx.snapshot || !ctx.local) await tick();
game.pause(true);
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
document.querySelectorAll('body > *:not(canvas):not(script)').forEach((el) => {
  if (!el.querySelector('canvas')) el.style.visibility = 'hidden';
});
const { install } = await import('/tools/city/heroes/strip-kit/districts.js');
const city = modules.find((m) => m.name === 'buildings');
let district = await install(ctx, city, 'strip-'),
  current = 'street',
  boat;
window.aim = async ([id, eye, target, fov, mode]) => {
  // Preserve the original recorded internal scale even under GPU contention.
  ctx.params.set('drs', '0');
  ctx.params.set('scale', id === 'I05' ? '0.65' : '1');
  if (current !== mode) {
    district?.dispose();
    if (mode === 'old') {
      const { spring } = await import('/refs/shots/lake/old/seam.js');
      const { default: site } = await import('/tools/city/heroes/lake-landing/site.json');
      district = {
        dispose: spring(
          ctx,
          Object.entries(site.places)
            .filter(([key]) => key.startsWith('Vent '))
            .map(([, v]) => v),
        ),
      };
    } else district = await install(ctx, city, 'lake-');
    current = mode;
  }
  if (id.startsWith('B01') && !boat)
    boat = await (await import('/tools/city/heroes/strip-kit/boat.js')).boat(game);
  if (boat) boat.visible = id.startsWith('B01');
  view.update = () => {
    cam.position.fromArray(eye);
    cam.lookAt(...target);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  };
  view.update();
  let ready = 0,
    frames = 0;
  while ((ready < 5 || frames < 38) && frames < 360) {
    await tick();
    frames++;
    ready = modules.every((m) => (typeof m.settled === 'function' ? m.settled(ctx) : (m.settled ?? true)))
      ? ready + 1
      : 0;
  }
  console.log('PLAY camera', id, frames, ready);
};
