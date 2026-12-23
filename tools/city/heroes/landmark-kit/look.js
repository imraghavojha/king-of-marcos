if (!game) return;
const { ctx, view, input } = game;
input.scripted = { moveX: 0, moveY: 1, yaw: 0, pitch: 0 };
await new Promise((resolve) => setTimeout(resolve, 420));
input.scripted.moveY = 0;
game.take = ([eye, to, fov]) => {
  view.update = () => {
    ctx.camera.position.fromArray(eye);
    ctx.camera.lookAt(...to);
    ctx.camera.fov = fov;
    ctx.camera.updateProjectionMatrix();
  };
};
if (ctx.params.has('lamps')) {
  const { install } = await import('/tools/city/heroes/landmark-kit/client.mjs');
  game.modules.push(install(ctx));
}
