// node tools/characters/physical/check.mjs [folder]: the rules every body has to keep, on the course and through the game's own hook. Fails loudly.
import { createServer } from 'vite';
const folder = process.argv[2] ?? 'assets/built/characters/players', bad = [], need = (ok, what) => { if (!ok) bad.push(what); };
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { run, hook, CASES } = await server.ssrLoadModule('/tools/characters/physical/check.ts'), rows = [], cases = [];
  for (const [name, turn] of [['shove-back-2', 0], ['shove-back-2', 2.4], ['shove-left-3', 0], ['shove-front-1', 3.1], ['shot-legL', 0], ['shot-armR', 1.6], ['blast-6', 0], ['stairs', 0], ['aiming', 0]]) {
    const o = { folder, turn }, a = await run(name, 'b', o), b = await run(name, 'b', o), { ms, 'worst ms': w, ...first } = a.row, { ms: m, 'worst ms': x, ...second } = b.row; rows.push({ ...a.row, turn });
    need(JSON.stringify(first) === JSON.stringify(second), `${name}: twice the same shove, two different bodies`); // On stairs he lies further down or up than the game has him, and is on his way there while he gets up. Known and not solved: README.md.
    if (name !== 'stairs') need(a.row['off cm'] <= 25.5, `${name}: ${a.row['off cm']} cm from where the game has him`); if (name.startsWith('shove') || name === 'aiming') need(a.row['head low'] > 1, `${name}: goes down though the game keeps him on his feet`);
  }
  for (const name of Object.keys(CASES).filter((n) => !process.env.ONLY || n.includes(process.env.ONLY))) {
    const r = await hook(name, folder); cases.push(r); need(r['off cm'] <= 25.5, `${name}: ${r['off cm']} cm from where the game has him`); need(r['jump cm'] <= 45, `${name}: jumps ${r['jump cm']} cm in a frame at ${r.at}`);
    if (CASES[name].aiming) need(r['gun moved mm'] < 0.5 && r['gun turned'] < 0.002 && r['hand off gun mm'] < 12, `${name}: the aim is not left alone`); if (CASES[name].blow && !CASES[name].dead) need(r['busy frames'] > 10, `${name}: nothing happened`); if (!CASES[name].dead && !CASES[name].floored) need(r['quiet at the end'], `${name}: never comes to rest`);
  }
  console.table(rows); console.table(cases);
} catch (e) { bad.push(e.stack ?? String(e)); } finally { void server.close(); }
if (bad.length) { console.error(bad.join('\n')); process.exitCode = 1; }
// Closing vite sometimes never ends on a busy machine.
process.stdout.write('', () => process.exit(process.exitCode ?? 0));
