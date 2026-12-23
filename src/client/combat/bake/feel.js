// shot.mjs --eval. Every gun against advancing men, through the real game loop, exactly 60 pictures a second.
// The page's clock is ours: each picture is 1/60 s after the last, and we wait for the simulation's answer before the next one.
if (!game) return;
const { ctx, input, view, modules } = game, { renderer, params } = ctx, combat = modules.find((m) => m.name === 'combat');
const wanted = (params.get('guns') ?? 'pistol').split(','), all = params.get('weapons').split(','), units = params.get('units')?.split(',') ?? null;
const seconds = Number(params.get('seconds') ?? 3.2), near = Number(params.get('near') ?? 10), W = Number(params.get('w') ?? 960), H = Math.round(W * 9 / 16);
const hip = params.has('hip'), still = params.has('still');
const tick = renderer.getAnimationLoop();
await renderer.setAnimationLoop(null);
let now = performance.now(), sent = 0, worker = null;
performance.now = () => now;
const post = Worker.prototype.postMessage;
Worker.prototype.postMessage = function (m, ...rest) { if (m?.type === 'input') { worker = this; sent = m.frame.seq; } return post.call(this, m, ...rest); };
const rest = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });

// Anything created on the GPU from here on is a hitch in somebody's game.
const made = [], stacks = new Set(), device = renderer.backend.device;
let where = 'start';
if (device) for (const name of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createShaderModule', 'createTexture']) {
  const old = device[name].bind(device);
  device[name] = (d) => { made.push(`${name.slice(6)} ${where} ${d.label ?? ''}${d.size ? ' ' + [d.size.width ?? d.size[0], d.size.height ?? d.size[1]].join('x') : ''}`); if (where !== 'start') stacks.add(`${name.slice(6)} ${d.label ?? ''} < ` + new Error().stack.split('\n').filter((l) => l.includes('/src/')).slice(0, 4).map((l) => l.trim().replace(/^at |https?:\/\/[^/]*|\?[^:]*/g, '')).join(' < ')); return old(d); };
}

const frame = async (show = true) => {
  now += 1000 / 60;
  const draw = ctx.draw;
  if (!show) ctx.draw = () => {};
  renderer._animation?.updateFrame?.(1 / 60);
  tick(now);
  ctx.draw = draw;
  const answered = () => !sent || ctx.snapshot?.players[0].ackSeq >= sent;
  for (let i = 0; i < 3000 && !answered(); i++) await (i < 60 ? rest() : new Promise((r) => setTimeout(r, 2)));
  if (!answered()) throw Error('The simulation stopped answering at ' + where);
};
const canvas = new OffscreenCanvas(W, H), pen = canvas.getContext('2d');
let saving = Promise.resolve();
const keep = (gun, i, mark) => {
  pen.drawImage(renderer.domElement, 0, 0, W, H);
  const picture = canvas.convertToBlob({ type: 'image/jpeg', quality: .92 });
  saving = saving.then(async () => {
    const bytes = new Uint8Array(await (await picture).arrayBuffer());
    let text = '';
    for (let k = 0; k < bytes.length; k += 8192) text += String.fromCharCode(...bytes.subarray(k, k + 8192));
    console.log(`PLAY frame ${gun} ${i} ${mark || '-'} ${btoa(text)}`);
  });
};
const alive = () => {
  const b = ctx.snapshot.soldiers, [x, , z] = ctx.local.position, out = [];
  for (let i = 0; i < b.count; i++) if (b.anim[i] !== 21) out.push({ i, d: Math.hypot(b.x[i] - x, b.z[i] - z), x: b.x[i], y: b.y[i], z: b.z[i] });
  return out.sort((a, c) => a.d - c.d);
};
/** Turns like a hand, not like a machine: quickly at first, then settling. */
const aim = (rate = 9) => {
  const cam = ctx.camera.position, facing = (m) => Math.cos(Math.atan2(-(m.x - cam.x), -(m.z - cam.z)) - view.yaw);
  const m = alive().filter((s) => s.d > 1.5).sort((a, c) => a.d * (3 - 2 * facing(a)) - c.d * (3 - 2 * facing(c)))[0];
  if (!m) return null;
  const dx = m.x - cam.x, dz = m.z - cam.z, yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(m.y + 1.18 - cam.y, Math.hypot(dx, dz)), k = 1 - Math.exp(-rate / 60);
  view.yaw += Math.atan2(Math.sin(yaw - view.yaw), Math.cos(yaw - view.yaw)) * k;
  view.pitch += (pitch - view.pitch) * k;
  return m;
};
input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
for (let i = 0; i < 20; i++) await frame();
const start = [...ctx.level.mission.start], recipe = { mission: params.get('mission'), seed: 5, players: [{ id: 0, character: params.get('character') ?? 'raghav', name: '' }], weapons: all, soldiers: units ? 0 : Number(params.get('soldiers') ?? 10), ...(params.has('hour') && { hour: Number(params.get('hour')) }), ...(params.has('weather') && { weather: params.get('weather') }) };
const at = params.get('at')?.split(',').map(Number) ?? [start[0], start[1], start[2] - Number(params.get('ahead') ?? 38)];
const report = [];
for (const gun of wanted) {
  where = `load ${gun}`;
  worker.postMessage({ type: 'again', recipe });
  await frame(false);
  for (const what of ['god', 'ammo']) worker.postMessage({ type: 'command', command: { do: what, on: true } });
  worker.postMessage({ type: 'command', command: { do: 'teleport', player: 0, to: at } });
  if (units) worker.postMessage({ type: 'command', command: { do: 'spawn', units, at: [at[0], at[1], at[2] - near - 1] } });
  input.clear(); input.select(all.indexOf(gun)); view.yaw = 0; view.pitch = 0;
  for (let i = 0; i < 30; i++) { await frame(i > 26); }
  if (!hip) input.press(2);
  for (let i = 0; i < 900; i++) {
    const m = aim(14), close = m && m.d <= near + 1.5;
    await frame(close || i % 30 === 0);
    if (close && i > 24) break;
  }
  for (let i = 0; i < 14; i++) { aim(14); await frame(); }
  const events = [], old = combat.events.bind(combat);
  let marks = '';
  combat.events = (batch, c) => { for (const e of batch) if (['shot', 'soldierHit', 'soldierDeath', 'explosion'].includes(e.type)) { marks += e.type === 'soldierHit' ? { none: 'h', pierce: 'p', deflect: 'x' }[e.armor] : e.type[0] === 's' && e.type !== 'shot' ? 'D' : e.type[0]; } old(batch, c); };
  where = gun; const from = made.length;
  let shots = 0;
  for (let i = 0; i < seconds * 60; i++) {
    marks = '';
    if (!still) aim();
    if (i === 12) input.press(1);
    if (i === Math.round((seconds - .9) * 60)) input.release(1);
    await frame();
    if (marks.includes('s')) { shots++; events.push(i); }
    keep(gun, i, marks);
    if (i % 8 === 7) { await saving; await device?.queue.onSubmittedWorkDone(); }
  }
  combat.events = old; input.release(3); await saving;
  report.push({ gun, shots, first: events[0], made: made.length - from });
  console.log('PLAY gun ' + JSON.stringify({ gun, shots, at: events.slice(0, 12), made: made.length - from, exposure: window.__render?.frame.exposure.value, alive: alive().length }));
}
console.log('PLAY made ' + JSON.stringify([...new Set(made.filter((m) => !/^Texture load|^Texture start/.test(m)))].slice(0, 80)));
for (const s of stacks) console.log('PLAY late ' + s);
