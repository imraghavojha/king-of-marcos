// Run in the page by tools/bench/shot.mjs: holds the camera still and mounts the hall's lamps, panes and sets.
if (!game) return;
const { ctx, view, input } = game;
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
try {
  const { install } = await import('/tools/city/heroes/landmark-rec/client.mjs');
  game.rec = await install(ctx);
  game.modules.push(game.rec);
  game.rec.cavalry(ctx.params.get('sets') === 'cavalry');
} catch (error) { console.log('PLAY no companion', String(error)); }
const { city } = await import('/src/client/world/buildings/api.ts');
try { (ctx.params.get('sets') === 'cavalry' ? city.showSet : city.hideSet).call(city, 'landmark-rec', 'cavalry'); } catch (error) { console.log('PLAY no set', String(error)); }
game.take = async ([eye, to, fov]) => {
  view.update = () => {
    ctx.camera.position.fromArray(eye);
    ctx.camera.lookAt(...to);
    ctx.camera.fov = fov;
    ctx.camera.updateProjectionMatrix();
  };
};
