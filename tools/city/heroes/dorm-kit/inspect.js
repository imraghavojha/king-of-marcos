if (!game) return;
const { ctx, view, input } = game;
input.scripted = { moveX: 0, moveY: 1, yaw: 0, pitch: 0 };
await new Promise((resolve) => setTimeout(resolve, 500));
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
document.getElementById('ui').style.display = 'none';
game.pause(true);
game.previewMirrors = async (run) => {
  const { mirrors } = await import('/tools/city/heroes/dorm-kit/reflections.mjs');
  const mirror = mirrors(ctx, {
    tower: '/refs/shots/pass3/' + run + '/tower.png',
    'san-jacinto': '/refs/shots/pass3/' + run + '/san-jacinto.png',
  });
  game.modules.push({ name: 'mirrors', update: mirror.update });
};
game.take = async ([eye, target, fov]) => {
  let steady = 0;
  view.update = () => {
    ctx.camera.position.fromArray(eye);
    ctx.camera.lookAt(...target);
    ctx.camera.fov = fov;
    ctx.camera.updateProjectionMatrix();
    ctx.environment.hour = game.eventHour ?? 14;
  };
  for (let frame = 0; frame < 180 && (steady < 6 || frame < 28); frame++) {
    await new Promise(requestAnimationFrame);
    steady = game.modules.every((m) => (typeof m.settled === 'function' ? m.settled(ctx) : m.settled !== false))
      ? steady + 1
      : 0;
  }
};
