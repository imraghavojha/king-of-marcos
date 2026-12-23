const { ctx, view, input, modules } = game;
const { render } = await import('/src/client/render/api.ts');
const city = modules.find((m) => m.name === 'buildings');
const area = ctx.params.get('district');
const slopes = {
  strip: [21.4, 'rain', 1, -2.347],
  lake: [7.48, 'fog', 0.42, 0.73],
  sewell: [15.5, 'storm', 1, -2.49],
};
const [hour, weather, wetness, yaw] = slopes[area];
Object.assign(ctx.environment, { hour, weather, wetness });
render.snapWeather();
const { install } = await import('/tools/city/heroes/strip-kit/districts.js');
const district = await install(ctx, city, (area === 'sewell' ? 'river' : area) + '-');
window.power = [district.setPower];
modules.push(district);
const cam = ctx.camera;
window.eye = (x, y, z, tx, ty, tz, fov = 62) => {
  input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
  view.update = () => {
    cam.position.set(x, y, z);
    cam.lookAt(tx, ty, tz);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  };
};
window.walk = (moveY = 1, moveX = 0) => (input.scripted = { moveX, moveY, yaw: 0, pitch: 0 });
view.yaw = yaw;
view.pitch = -0.06;
walk(0);
