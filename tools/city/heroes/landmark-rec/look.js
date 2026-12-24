// Run in the page by tools/bench/shot.mjs: holds the camera still and mounts the hall's lamps, panes and sets.
// A busy machine can take longer than the tool waits. If the page never starts, say what it shows.
for (let i = 0; i < 180 && !window.__game?.ready; i++) await new Promise((r) => setTimeout(r, 500));
if (!window.__game) throw Error('The page did not start: ' + document.body.innerText.slice(0, 300));
return (async (game) => {
const { ctx, view, input } = game;
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
try {
  const { install } = await import('/tools/city/heroes/landmark-rec/client.mjs');
  game.rec = await install(ctx);
  game.modules.push(game.rec);
} catch (error) { console.log('PLAY no companion', String(error)); }
const { city } = await import('/src/client/world/buildings/api.ts');
game.camp = async (shown) => { game.rec?.cavalry(shown); try { (shown ? city.showSet : city.hideSet).call(city, 'landmark-rec', 'cavalry'); } catch (error) { console.log('PLAY no set', String(error)); } };
await game.camp(ctx.params.get('sets') === 'cavalry');
game.take = async ([eye, to, fov]) => {
  view.update = () => {
    ctx.camera.position.fromArray(eye);
    ctx.camera.lookAt(...to);
    ctx.camera.fov = fov;
    ctx.camera.updateProjectionMatrix();
  };
};
})(window.__game);
