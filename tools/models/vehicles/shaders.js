// Counts what every vehicle material passes from vertices to pixels, compiled the way the scene pass compiles it. WebGPU allows 16.
// node tools/bench/shot.mjs --query "only=render,terrain,vehicles&play&mission=02-toll-road&cars=break&at=1500,900&tier=low" --eval tools/models/vehicles/shaders.js
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); while (!game.ctx.snapshot) await wait(100);
const { ctx } = game, vehicles = game.modules.find((m) => m.name === 'vehicles'), car = () => [...vehicles.cars.values()][0], hold = game.modules[0], update = hold.update;
hold.update = (dt, c) => { const p = car()?.position; if (p) { c.camera.position.set(p.x + 9, p.y + 3, p.z - 9); c.camera.lookAt(p.x + 8, p.y + 1, p.z + 12); c.camera.updateMatrixWorld(); } return update.call(hold, dt, c); };
await wait(1500);
for (const c of vehicles.cars.values()) { // shots and arrows into every car, so that the marks are drawn too
  const o = [c.position.x - 6, c.position.y + 1, c.position.z], events = [];
  for (let i = 0; i < 6; i++) { const d = [6, -0.35 + i * 0.05, (i - 3) * 0.3], l = Math.hypot(...d); events.push({ type: 'shot', shooter: 0, weapon: 'pistol', origin: o, direction: d.map((x) => x / l), seed: i }, { type: 'projectile', kind: 'arrow', id: i, origin: o, velocity: d.map((x) => x / l * 45) }); }
  vehicles.events(events, ctx);
}
await wait(2500);
const { renderer, scene, camera } = ctx, screen = window.__render?.screen, seen = new Map(), gpu = renderer.backend.isWebGPUBackend;
const meshes = []; for (const name of ['Vehicles', 'Parked cars']) scene.getObjectByName(name).traverse((o) => { if (o.isMesh) meshes.push(o); });
for (const mesh of meshes) {
  const key = mesh.material.uuid; if (seen.has(key) || !mesh.visible) continue;
  const clear = mesh.material.transparent; if (gpu && screen) { renderer.setMRT(clear ? null : screen.outputs); renderer.setRenderTarget(clear ? screen.lit : screen.opaque); }
  const { vertexShader } = await renderer.debug.getShaderAsync(scene, camera, mesh); renderer.setMRT(null); renderer.setRenderTarget(null);
  const count = gpu ? (/struct VaryingsStruct \{([^}]*)\}/.exec(vertexShader)?.[1].match(/@location/g) ?? []).length : (vertexShader.match(/^\s*(flat |smooth )?\s*out /gm) ?? []).length;
  seen.set(key, `${mesh.name.replace(/ \d+$/, '')}: ${mesh.material.name || mesh.name} ${count}`);
}
const unique = [...new Map([...seen.values()].map((s) => [s.split(': ')[1], s])).values()];
console.log('PLAY ' + (gpu ? 'webgpu ' : 'webgl2 ') + ctx.tier + ' | ' + unique.map((s) => s.split(': ')[1]).join(' | ')); hold.update = update;
