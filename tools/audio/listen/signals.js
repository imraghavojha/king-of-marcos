// For game.mjs --script: sends mission signals through the real module and notes how loud each one arrives.
// The signals for each mission are the moments a player must not miss.
const LIST = {
  '02-toll-road': ['siren/approach', 'toll/broken'], '03-dine-in': ['supper', 'truce/broken', 'rack/fall'], '04-new-year': ['stadium/dark', 'bank/north', 'stadium/floodlights', 'stadium/salvo'],
  '07-high-water': ['dam/groan', 'dam/fall', 'wave/front'], '12-quiet-floor': ['alkek/pen', 'alkek/bell', 'stacks/domino'], '13-bus-loop': ['garage/creak', 'tower/falls', 'garage/shut'],
};
const id = game.ctx.level.mission.id, wait = (ms) => new Promise((r) => setTimeout(r, ms)), meter = new AnalyserNode(scene.ac, { fftSize: 8192 }), data = new Float32Array(8192);
scene.out.connect(meter);
const loudest = async (seconds) => { let top = 0; const end = performance.now() + seconds * 1000; while (performance.now() < end) { meter.getFloatTimeDomainData(data); let s = 0; for (const v of data) s += v * v; top = Math.max(top, s / data.length); await wait(60); } return +(10 * Math.log10(top + 1e-9)).toFixed(1); };
await wait(1500);
log.push(`before ${await loudest(1.5)} dB`);
for (const phase of LIST[id] ?? []) {
  const played = scene.mixer.played;
  scene.events([{ type: 'mission', id, phase }]);
  const level = await loudest(3.2);
  log.push(`${phase}: ${level} dB, ${scene.mixer.played - played} sounds`);
}
const line = Object.values(game.ctx.level.mission.objectives).flatMap((o) => o.start ?? []).find((a) => 'line' in a);
if (line) { const played = scene.mixer.played; scene.events([{ type: 'line', speaker: line.speaker, id: line.line }]); log.push(`line "${line.line}": ${await loudest(2.2)} dB, ${scene.mixer.played - played} sounds`); }
