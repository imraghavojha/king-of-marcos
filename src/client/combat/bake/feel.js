// shot.mjs --eval. Every gun against advancing men, through the real game loop, exactly 60 pictures a second.
// The page's clock is ours: each picture is 1/60 s after the last, and we wait for the simulation's answer before the next one.
if (!game) return;
const { ctx, input, view, modules } = game, { renderer, params } = ctx, combat = modules.find((m) => m.name === 'combat');
// `carbine.hip.low.cut`: words after the gun. hip, low (crouched), walk, empty (fires until nothing is left), swap (changes to
// the pistol, or from it to the carbine, instead of loading), late (waits a second longer before the first shot), cut (breaks the reload off with another gun and comes back).
const wanted = (params.get('guns') ?? 'pistol').split(','), all = params.get('weapons').split(','), units = params.get('units')?.split(',') ?? null;
const seconds = Number(params.get('seconds') ?? 3.2), near = Number(params.get('near') ?? 10), W = Number(params.get('w') ?? 960), H = Math.round(W * 9 / 16);
/** `count`: no pictures, only the question whether anything had to be made on the GPU while playing. */
const counting = params.has('count');
const hip = params.has('hip'), still = params.has('still');
/** `lob`: something thrown, once, aimed so many radians above the men. They stand still for it. */
const lob = params.has('lob') ? Number(params.get('lob')) : null;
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
const upload = renderer.backend.createTexture.bind(renderer.backend);
renderer.backend.createTexture = (t, o) => { if (where !== 'start') stacks.add(`uploaded ${t.name || t.constructor.name} ${String(t.image?.src ?? t.source?.data?.constructor?.name).slice(-90)}`); return upload(t, o); };
const create = renderer.backend.createRenderPipeline.bind(renderer.backend);
renderer.backend.createRenderPipeline = (o, ...more) => { if (where !== 'start') { const up = []; for (let p = o.object; p; p = p.parent) up.push(p.name || p.type); stacks.add(`drawn ${o.material.name || o.material.type} on ${up.join(' in ')}`); } return create(o, ...more); };
if (device) for (const name of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createShaderModule', 'createTexture']) {
  const old = device[name].bind(device);
  device[name] = (d) => { if (name === 'createTexture' && where !== 'start') console.log('PLAY texture ' + where + ' ' + JSON.stringify({ label: d.label, size: d.size, format: d.format, usage: d.usage })); made.push(`${name.slice(6)} ${where} ${d.label ?? ''}${d.size ? ' ' + [d.size.width ?? d.size[0], d.size.height ?? d.size[1]].join('x') : ''}`); if (where !== 'start') stacks.add(`${name.slice(6)} ${d.label ?? ''} < ` + new Error().stack.split('\n').filter((l) => d.label || l.includes('/src/') || /three/.test(l)).slice(0, 4).map((l) => l.trim().replace(/^at |https?:\/\/[^/]*|\?[^:]*/g, '')).join(' < ')); return old(d); };
}

let drew = 0, waited = 0;
const frame = async (show = true) => {
  // Too soon after the last picture the browser hands out an empty canvas.
  if (show && !counting) for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
  now += 1000 / 60; drew = 0;
  const draw = ctx.draw;
  if (show) ctx.draw = () => { drew++; draw(); };
  if (!show) ctx.draw = () => {};
  renderer._animation?.updateFrame?.(1 / 60);
  tick(now);
  ctx.draw = draw;
  const answered = () => !sent || ctx.snapshot?.players[0].ackSeq >= sent;
  for (let i = 0; i < 3000 && !answered(); i++) await (i < 60 ? rest() : new Promise((r) => setTimeout(r, 2)));
  if (!answered()) throw Error('The simulation stopped answering at ' + where);
};
let saving = Promise.resolve();
let blank = 0;
const keep = async (gun, i, mark) => {
  // A canvas for each picture: it is encoded later, when the next one has long been drawn.
  const canvas = new OffscreenCanvas(W, H), pen = canvas.getContext('2d');
  pen.drawImage(renderer.domElement, 0, 0, W, H);
  for (let k = 0; k < 5 && !pen.getImageData(W >> 1, H >> 1, 1, 1).data[3]; k++) { blank++; await new Promise(requestAnimationFrame); ctx.draw(); pen.drawImage(renderer.domElement, 0, 0, W, H); }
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
// The title card of a real game waits for this too.
for (let i = 0; i < 600 && modules.some((m) => (typeof m.settled === 'function' ? m.settled(ctx) : m.settled) === false); i++) { await frame(); await device?.queue.onSubmittedWorkDone(); if (i === 599) console.log('PLAY never settled: ' + modules.filter((m) => (typeof m.settled === 'function' ? m.settled(ctx) : m.settled) === false).map((m) => m.name)); }
const start = [...ctx.level.mission.start], recipe = { mission: params.get('mission'), seed: 5, players: [{ id: 0, character: params.get('character') ?? 'raghav', name: '' }], weapons: all, soldiers: units ? 0 : Number(params.get('soldiers') ?? 10), ...(params.has('hour') && { hour: Number(params.get('hour')) }), ...(params.has('weather') && { weather: params.get('weather') }) };
const at = params.get('at')?.split(',').map(Number) ?? [start[0], start[1], start[2] - Number(params.get('ahead') ?? 38)];
if (params.has('on')) {
  // The nearest open ground of that kind: under the player and under the men.
  const is = (x, z) => ctx.world.raycast([x, ctx.world.groundHeight(x, z) + 1, z], [0, -1, 0], 3)?.surface === params.get('on');
  search: for (let r = 6; r < 260; r += 6) for (let a = 0; a < 6.28; a += 6 / r) {
    const x = start[0] + Math.cos(a) * r, z = start[2] + Math.sin(a) * r, y = ctx.world.groundHeight(x, z);
    let good = Math.abs(ctx.world.groundHeight(x, z - near) - y) < 1.5;
    for (let d = -4; d <= near + 8 && good; d += 3) for (const s of [-3, 0, 3]) good &&= is(x + s, z - d) && !ctx.level.world.blocked(x + s, ctx.world.groundHeight(x + s, z - d) + .4, z - d, .4, 1.4);
    if (good) { at.splice(0, 3, x, y, z); console.log(`PLAY ground ${params.get('on')} ${at.map((v) => v.toFixed(1))}`); break search; }
  }
}
// `roof`: the nearest floor inside a building with a ceiling 2.4 to 5 m above him and above the men, and nothing between them.
if (params.has('roof')) {
  const ray = (x, y, z, up, far) => ctx.world.raycast([x, y, z], [0, up, 0], far), room = (x, z, top) => {
    const floor = ray(x, top, z, -1, 4); if (!floor || floor.building < 0 || floor.normal[1] < .7) return null;
    const y = floor.point[1], lid = ray(x, y + 1, z, 1, 5); return lid && lid.building >= 0 && lid.distance > 1.4 ? y : null;
  };
  let found = null;
  search: for (let r = 4; r < 240; r += 3) for (let a = 0; a < 6.28; a += 3 / r) for (const h of [2, 5.5, 9]) {
    const x = start[0] + Math.cos(a) * r, z = start[2] + Math.sin(a) * r, y = room(x, z, start[1] + h); if (y === null) continue;
    let good = true;
    for (let d = -2.6; d <= near + 2 && good; d += .8) good = Math.abs((room(x, z - d, y + 1.6) ?? 1e9) - y) < .2 && [-.7, 0, .7].every((s) => !ctx.level.world.blocked(x + s, y + .3, z - d, .35, 1.4));
    if (good) { found = [x, y + .05, z]; break search; }
  }
  if (!found) { console.log('PLAY no room here'); return; }
  at.splice(0, 3, ...found); console.log(`PLAY room at ${found.map((v) => v.toFixed(1))}`);
}
// `wall=brick`: the nearest wall of that build, from eight metres in front of it, shot at until it is gone.
let target = null;
if (params.has('wall')) {
  const world = ctx.level.world, away = Number(params.get('away') ?? 7), kinds = params.get('wall') === 'glass' ? ['window'] : ['wall', 'door'];
  const list = world.boxes.map((b, i) => ({ b, i, d: Math.hypot(b.panel.center[0] - start[0], b.panel.center[2] - start[2]) })).filter(({ b, i }) => b.panel.build === params.get('wall') && kinds.includes(b.panel.kind) && b.panel.storey === 0 && b.panel.half[0] > .6 && world.hp[i] > 0).sort((a, c) => a.d - c.d);
  for (const { b, i } of list) {
    const c = b.panel.center, out = [-Math.sin(b.panel.yaw), -Math.cos(b.panel.yaw)], x = c[0] + out[0] * away, z = c[2] + out[1] * away, y = ctx.world.groundHeight(x, z);
    if (Math.abs(y - c[1]) > 2.6 || world.blocked(x, y + .3, z, .4, 1.5)) continue;
    const l = Math.hypot(away, c[1] - y - 1.5), hit = ctx.world.raycast([x, y + 1.5, z], [-out[0] * away / l, (c[1] - y - 1.5) / l, -out[1] * away / l], away + 2);
    if (hit?.building !== b.b || hit.panel !== b.id) continue;
    target = { i, c }; at.splice(0, 3, x, y, z); console.log(`PLAY wall ${params.get('wall')} building ${b.b} panel ${b.id} health ${b.panel.health} at ${c.map((v) => v.toFixed(1))}`); break;
  }
  if (!target) { console.log(`PLAY no ${params.get('wall')} of ${list.length} can be reached`); return; }
}
const report = [];
/** Pictures since the scene was set up again. Something that always comes at the same count has nothing to do with the shot. */
let since = 0;
{ const old = combat.update.bind(combat); combat.update = (...a) => { since++; return old(...a); }; }
// Who throws up clouds larger than half a metre: one line for each caller and gun, with where and how large the first one was.
{
  const told = new Set(), tell = (what, size, pos) => {
    if (!(size > .5)) return;
    const from = (new Error().stack ?? '').split('\n').slice(3, 6).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/(src\/client\/)?/, '').replace(/\?[^:)]*/, '')).join(' < '), key = where + what + from;
    if (told.has(key)) return;
    told.add(key); const p = pos?.toArray ? pos.toArray() : [...(pos ?? [])], me = ctx.local.position;
    console.log(`PLAY cloud ${where} picture ${since} after the restart ${what} ${size.toFixed(1)} m, from the player ${p.map((v, i) => (v - me[i]).toFixed(1))} by ${from}`);
  };
  const spy = (o, name, what, size, pos) => { if (!o?.[name]) { console.log('PLAY cloud: nothing to watch at ' + what); return; } const old = o[name]; o[name] = function (...a) { try { tell(what, size(a), pos(a)); } catch { /* a diagnosis must not stop a film */ } return old.apply(this, a); }; };
  spy(combat.fx.haze, 'puff', 'haze', (a) => a[2] + (a[6] ?? 1) * .5, (a) => a[0]);
  spy(combat.fx.particles, 'emit', 'sprite', (a) => a[3], (a) => a[1]);
  const city = modules.find((m) => m.name === 'buildings'); if (city?.debris) spy(city.debris, 'puff', 'rubble', (a) => a[1], (a) => a[0]);
  spy(combat.fx.plumes, 'spawn', 'plume', (a) => a[1], (a) => a[0]); spy(combat.fx.bursts, 'spawn', 'burst', (a) => a[2], (a) => a[1]);
  // These two live in classes of other modules that they do not hand out: their classes are watched instead.
  const { Puffs } = await import('/src/client/vehicles/puffs.ts'), { Particles: Plants } = await import('/src/client/world/vegetation/particles.ts');
  spy(Puffs.prototype, 'add', 'vehicle smoke', (a) => a[0].size + a[0].grow, (a) => a[0].at); spy(Plants.prototype, 'soft', 'plant dust', (a) => a[1], (a) => a[0]);
}
{ const old = combat.events.bind(combat); combat.events = (batch, c) => { if (where.startsWith('load')) for (const e of batch) if (e.type === 'explosion') console.log('PLAY before ' + JSON.stringify([e.kind, e.radius, e.position.map((v) => +v.toFixed(1))])); old(batch, c); }; }
for (const name of wanted) {
  const [gun, ...words] = name.split('.'), is = (word) => words.includes(word);
  where = `load ${gun}`;
  worker.postMessage({ type: 'again', recipe });
  await frame(false); since = 0;
  for (const what of params.has('reload') ? ['god'] : ['god', 'ammo']) worker.postMessage({ type: 'command', command: { do: what, on: true } });
  worker.postMessage({ type: 'command', command: { do: 'teleport', player: 0, to: at } });
  if (units) worker.postMessage({ type: 'command', command: { do: 'spawn', units, at: [at[0], at[1], at[2] - near - 1] } });
  if (lob !== null) worker.postMessage({ type: 'command', command: { do: 'freeze', on: true } });
  input.scripted.moveY = is('walk') ? .6 : 0; input.clear(); input.select(all.indexOf(gun)); view.yaw = 0; view.pitch = 0;
  for (let i = 0; i < 30; i++) { await frame(i > 26); }
  if (!hip && !is('hip')) input.press(2);
  if (is('low')) input.press(16);
  if (target) { const dx = target.c[0] - at[0], dz = target.c[2] - at[2]; view.yaw = Math.atan2(-dx, -dz); view.pitch = Math.atan2(target.c[1] - at[1] - 1.55, Math.hypot(dx, dz)); for (let i = 0; i < 90; i++) await frame(i % 4 === 0); }
  for (let i = 0; i < 900 && !target; i++) {
    const m = aim(14), close = m && m.d <= near + 1.5;
    await frame(close || i % 30 === 0);
    if (close && i > 24) break;
  }
  // `late`: a second longer until the first shot, to tell what the shot does from what the restart does.
  for (let i = 0; i < (is('late') ? 74 : 14); i++) { if (!target) aim(14); await frame(); }
  const events = [], old = combat.events.bind(combat);
  let marks = ''; const died = [];
  combat.events = (batch, c) => { for (const e of batch) if (e.type === 'soldierDeath') died.push(e.soldier), marks += 'D'; else if (['shot', 'soldierHit', 'soldierDeath', 'explosion', 'panelBreak'].includes(e.type)) { if (e.type === 'panelBreak') marks += 'B'; else marks += e.type === 'soldierHit' ? { none: 'h', pierce: 'p', deflect: 'x' }[e.armor] : e.type[0] === 's' && e.type !== 'shot' ? 'D' : e.type[0]; } old(batch, c); };
  where = gun; const from = made.length;
  let shots = 0, blown = null, reloadAt = -1, cutAt = -1;
  const { soldierPose } = await import('/src/client/characters/index.ts'), heads = () => { const b = ctx.snapshot.soldiers, m = new Map(); for (let k = 0; k < b.count; k++) { const h = soldierPose(ctx, b.id[k])?.head; if (h) m.set(b.id[k], [...h]); } return m; };
  const trace = [];
  if (lob !== null) view.pitch += lob;
  for (let i = 0; i < seconds * 60; i++) {
    marks = ''; died.length = 0; const before = blown ? null : heads();
    if (!still && lob === null && !target) aim();
    if (i === 12 && !params.has('fake') && !params.has('reload')) input.press(1);
    // `reload`: three shots, then the magazine is changed. `reload=empty`: the gun is emptied first.
    if (params.has('reload')) {
      if (i === 6) input.press(1);
      const spent = params.get('reload') === 'empty' || is('empty') ? ctx.local.state.ammo === 0 : i === 24;
      if (spent && input.isHeld(1)) { input.release(1); }
      if (!input.isHeld(1) && i > 24 && where === gun) { where = gun + ' reload'; reloadAt = i + 18; cutAt = is('cut') ? reloadAt + Number(params.get('cut') ?? 48) : -1; }
      if (i === reloadAt) { if (is('swap')) input.select(all.indexOf(gun === 'pistol' ? 'carbine' : 'pistol')); else input.press(32); marks += 'r'; }
      if (i === cutAt) { input.select(all.indexOf(gun === 'pistol' ? 'carbine' : 'pistol')); marks += 'c'; }
      if (i === cutAt + 40 && cutAt > 0) { input.select(all.indexOf(gun)); marks += 'b'; }
      if (i === reloadAt + 4) input.release(32);
    }
    if (i === (lob === null ? Math.round((seconds - .9) * 60) : 16)) input.release(1);
    // `fake=propane`: looks only, for what a player cannot set off alone. Everybody hears of it, but nobody is hurt.
    // `twice`: a second one .7 s later, two metres beside it.
    if (params.has('fake') && (i === 12 || i === 54 && params.has('twice'))) {
      const d = near + 2, side = i === 12 ? -1 : 1, x = ctx.local.position[0] - Math.sin(view.yaw) * d + Math.cos(view.yaw) * side, z = ctx.local.position[2] - Math.cos(view.yaw) * d - Math.sin(view.yaw) * side, e = { type: 'explosion', position: [x, ctx.world.groundHeight(x, z) + .4, z], radius: { propane: 6, firePot: 4, boulder: 4, grenade: 5 }[params.get('fake')] ?? 4, kind: params.get('fake'), seed: .37 };
      for (const m of modules) m.events?.([e], ctx);
      view.shake(Math.max(0, .9 - d / (e.radius * 5))); marks += 'e';
    }
    await frame();
    if (marks.includes('s')) { shots++; events.push(i); }
    // How many pictures pass until those who die of it have visibly moved (3 cm).
    if (marks.includes('e') && !blown) blown = { at: i, from: before, dead: new Set(died), moved: {} };
    if (blown && i <= blown.at + 20) { const now = heads(); for (const id of blown.dead) { const a = blown.from.get(id), b = now.get(id); if (a && b && blown.moved[id] === undefined && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > .03) blown.moved[id] = i - blown.at; } }
    trace.push([drew, ctx.snapshot.tick, +ctx.alpha.toFixed(2), +(ctx.camera.position.x * 1000 % 1000).toFixed(1)].join('/'));
    if (!counting) await keep(name, i, marks);
    if (i % 8 === 7) { await saving; await device?.queue.onSubmittedWorkDone(); }
  }
  combat.events = old; input.release(3 | 16); await saving;
  if (trace.some((t) => t[0] !== '1')) console.log(`PLAY undrawn ${gun} ${trace.filter((t) => t[0] !== '1').length} of ${trace.length}: ${trace.slice(0, 14).join('  ')}`);
  if (blown) console.log('PLAY blown ' + JSON.stringify({ dead: blown.dead.size, picturesUntilMoved: Object.values(blown.moved) }));
  report.push({ gun: name, shots, first: events[0], made: made.length - from });
  console.log('PLAY gun ' + JSON.stringify({ gun: name, blank, shots, at: events.slice(0, 12), made: made.length - from, exposure: window.__render?.frame.exposure.value, alive: alive().length }));
}
if (counting) {
  // Everything a fight can throw at the screen, once, in front of the player.
  where = 'everything';
  const [x, y, z] = ctx.local.position, at = (i) => [x + (i % 7 - 3) * 1.3, y + 1, z - 8 - Math.floor(i / 7)], look = { seed: 7 };
  const surfaces = ['asphalt', 'concrete', 'limestone', 'brick', 'stucco', 'drywall', 'wood', 'metal', 'glass', 'plate', 'mail', 'flesh', 'cloth', 'grass', 'dirt', 'mud', 'water', 'snow', 'tile', 'carpet', 'foliage'];
  for (const [i, surface] of surfaces.entries()) { combat.handle({ type: 'impact', position: at(i), normal: [0, 0, 1], surface, energy: 90, seed: 11 * i }); combat.fx.breakPanel(at(i), [0, 1, -3], surface, 13 * i); await frame(); }
  for (const [i, kind] of ['grenade', 'dynamite', 'propane', 'firePot', 'boulder', 'firework'].entries()) { combat.handle({ type: 'explosion', position: at(i), radius: 5, kind, seed: 17 * i + 1 }); for (let k = 0; k < 6; k++) await frame(); }
  for (const [i, kind] of ['arrow', 'bolt', 'grenade', 'boulder', 'firePot'].entries()) { combat.handle({ type: 'projectile', id: 9000 + i, kind, origin: at(i), velocity: [0, 4, -6] }); await frame(); }
  for (let k = 0; k < 30; k++) await frame();
  const late = made.filter((m) => !/^\w+ (start|load) /.test(m) && !/^\w+ (start|load)/.test(m));
  console.log(`PLAY hitches ${late.length} ${JSON.stringify([...new Set(late)].slice(0, 12))}`);
}
console.log('PLAY made ' + JSON.stringify([...new Set(made.filter((m) => !/^Texture load|^Texture start/.test(m)))].slice(0, 80)));
for (const s of stacks) console.log('PLAY late ' + s);
