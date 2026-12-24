// For game.mjs --script: a fight in the yard, with the pictures as judge. Every hit that is drawn must be heard, in the same frame.
const { ctx, view } = game, wait = (ms) => new Promise((r) => setTimeout(r, ms)), counts = {}, moments = game.modules.find((m) => m.name === 'combat').fx.moments;
moments.add((m) => { counts[m] = (counts[m] ?? 0) + 1; });
const played = {}; scene.mixer.heard = (kind, id) => { if (kind === 'play') played[id.split('.').slice(0, 2).join('.')] = (played[id.split('.').slice(0, 2).join('.')] ?? 0) + 1; };
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })), canvas = document.querySelector('#game'), end = performance.now() + 38000; let n = 0;
while (performance.now() < end) {
  const s = ctx.snapshot?.soldiers, me = ctx.local?.position; let best = 1e9, who = -1;
  if (s && me) for (let i = 0; i < s.count; i++) if (s.anim[i] !== 21) { const d = (s.x[i] - me[0]) ** 2 + (s.z[i] - me[2]) ** 2; if (d < best) { best = d; who = i; } }
  if (who >= 0) { const d = Math.sqrt(best); view.yaw = Math.atan2(me[0] - s.x[who], me[2] - s.z[who]); view.pitch = Math.atan2(s.y[who] + 1.25 - (me[1] + 1.6), d); }
  if (++n % 45 === 0) { key('Digit' + (1 + (n / 45) % 3), true); await wait(40); key('Digit' + (1 + (n / 45) % 3), false); }
  if (best < 2500) { canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); await wait(70); window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); }
  await wait(110);
}
log.push('linked ' + scene.touch.linked + ' grounded ' + scene.touch.grounded, 'drawn ' + JSON.stringify(counts), 'hits drawn and heard ' + scene.touch.matched + ', drawn and only then heard ' + scene.touch.missed, 'played ' + JSON.stringify(played));
