// For game.mjs --script: plays the opening scene through the real stage and writes down what the ear is given, and when.
const stage = game.modules.find((m) => m.name === 'stage'), film = game.ctx.film, wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(1500);
stage.film('wake');
for (let i = 0; i < 100 && !film.active; i++) await wait(50);
const from = scene.ac.currentTime - (film.time ?? 0);
scene.mixer.heard = (kind, id, buffer, at) => { if (kind !== 'cut' || id) log.push(`${(at - from).toFixed(2)} ${kind} ${id}`); };
const cut = scene.mixer.cut.bind(scene.mixer); scene.mixer.cut = (prefix, fade) => { log.push(`${(scene.ac.currentTime - from).toFixed(2)} stop ${prefix}*`); cut(prefix, fade); };
let still = false; const end = performance.now() + 19000;
while (performance.now() < end) { if (scene.film.still !== still) { still = scene.film.still; log.push(`${(scene.ac.currentTime - from).toFixed(2)} silence ${still ? 'begins' : 'ends'}, music "${scene.music.playing}"`); } await wait(30); }
scene.mixer.heard = null;
