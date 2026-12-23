if (!game) return;
// shot.mjs --query 'play&mission=11-last-mile&debug=bodies&tier=low' --eval tests/missions/c-eye.js
const {ctx, input, view} = game;
const id = ctx.level.mission.id;
const at = ctx.level.mission.areas;
const until = async test => {
  const start = performance.now();
  while (!test() && performance.now()-start < 9000) await new Promise(requestAnimationFrame);
};
await until(() => ctx.local);
const move = (target, speed, pitch) => {
  const [x,,z] = at[target].center, [a,,b] = ctx.local.position;
  view.yaw = Math.atan2(a-x,b-z);
  view.pitch = pitch;
  input.scripted = {moveX:0,moveY:speed,yaw:0,pitch:0};
};
const advance = async n => {
  const tick = ctx.snapshot.tick;
  await until(() => ctx.snapshot.tick >= tick+n);
};
if (id.startsWith('11')) {
  move('keys',1,-.15);
  await advance(15);
  input.press(128);
  await advance(3);
  input.release(128);
  view.yaw = ctx.level.mission.yaw;
  await advance(60);
} else {
  const points = {'12':'seal','13':'porch','14':'trail','15':'booth'};
  move(points[id.slice(0,2)],1,id.startsWith('15')?.12:0);
  await advance(74);
}
input.scripted.moveY=0;
console.log('PLAY', id, JSON.stringify({at:ctx.local.position, objective:ctx.snapshot.objective, vehicle:ctx.local.state.vehicle, weather:ctx.snapshot.weather}));
