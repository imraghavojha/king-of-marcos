// Pushes the pack, the hood and the hem through a start, a run and a stop and measures where they go. Fails when they lead instead of lag, when they do not bob with
// the step, or when they never come to rest. node tools/characters/players/hang.mjs [--print] ; GAME_ROOT checks a private copy of the code.
import { createServer } from 'vite';
const root = process.env.GAME_ROOT, show = process.argv.includes('--print'), problems = [];
const server = await createServer({ configFile: false, ...(root ? { root, resolve: { preserveSymlinks: true } } : {}), server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const at = '/src/client/characters/players/', { Hang } = await server.ssrLoadModule(`${at}hang.ts`), { B } = await server.ssrLoadModule(`${at}data.ts`), { Pose } = await server.ssrLoadModule(`${at}skeleton.ts`), { rotate, clamp, qeuler } = await server.ssrLoadModule(`${at}maths.ts`), { loadRig } = await server.ssrLoadModule('/tools/characters/players/whole.ts');
  const rig = loadRig(`${root ?? '.'}/assets/built/characters/players`, []), pose = new Pose(), hang = new Hang(), out = new Float32Array(3), carried = { ahead: 0, right: 0, up: 0, phase: 0, down: [true, true], pitch: 0, roll: 0, speed: 0 };
  const rest = () => { pose.local.fill(0); for (let i = 3; i < pose.local.length; i += 4) pose.local[i] = 1; pose.root.fill(0); rig.solve(pose); }, low = (b, y) => { rotate(out, 0, pose.q, b * 4, 0, y, 0); return [0, 1, 2].map((k) => pose.p[b * 3 + k] + out[k]); };
  rest(); hang.update(1 / 60, carried, rig, pose); const pack0 = low(B.pack, -0.2), hem0 = low(B.skirtB, -0.15), front0 = low(B.skirtF, -0.15), rows = []; let v = 0;
  for (let i = 0; i < 300; i++) {
    const t = i / 60, a = clamp(((t < 0.5 || t >= 3 ? 0 : 4.4) - v) * 60, -7, 8); v += a / 60; carried.ahead = a; carried.speed = v; carried.up = v > 1 ? Math.cos(t * 1.35 * 4 * Math.PI) * 5 : 0; rest(); hang.update(1 / 60, carried, rig, pose);
    const p = low(B.pack, -0.2), h = low(B.skirtB, -0.15), g = low(B.skirtF, -0.15); rows.push({ t, back: (p[2] - pack0[2]) * 100, up: (p[1] - pack0[1]) * 100, hem: (h[2] - hem0[2]) * 100, front: (g[2] - front0[2]) * 100, pull: hang.pull }); if (show && i % 6 === 0) console.log(Object.entries(rows[i]).map(([k, x]) => `${k} ${x.toFixed(2)}`).join('  '));
  }
  // He faces -z, so behind him is +z. Centimetres.
  const during = (from, to, key) => rows.filter((r) => r.t >= from && r.t < to).map((r) => r[key]), most = (...a) => Math.max(...during(...a)), least = (...a) => Math.min(...during(...a)), want = (ok, text) => { if (!ok) problems.push(text); };
  want(most(3.3, 4.6, 'back') > 0.35, 'the pack does not swing once more after he stopped');
  want(most(0.5, 1.2, 'back') > 2 && least(0.55, 1, 'back') > 0, 'the pack does not stay behind when he starts'); want(most(0.5, 1.2, 'hem') > 2, 'the hem does not stay behind when he starts'); want(least(3, 3.7, 'front') < -2, 'the front of the hem does not swing on when he stops'); want(least(0, 5, 'hem') > -1.2 && most(0, 5, 'front') < 1.2, 'the hem swings into his body');
  want(most(2, 3, 'up') - least(2, 3, 'up') > 1.5 && most(2, 3, 'up') - least(2, 3, 'up') < 6, 'the pack does not bob with the step, or it leaps'); want(most(2, 3, 'pull') > 1.1 && least(2, 3, 'pull') < 0.9, 'the straps do not pull and give'); want(least(0, 5, 'back') > -1.6, 'the pack goes into his back');
  want(['back', 'up', 'hem'].every((k) => Math.max(...during(4.5, 5, k).map(Math.abs)) < 0.3), 'something still swings one and a half seconds after he stopped');
  // The chest turns in the world, 12 degrees to each side in a walk, 17 in a jog, 9 in a sprint (tools/characters/locomotion/upper.ts); the pack follows late.
  for (const [name, angle, strides] of [['walk', 12, 0.95], ['jog', 17, 1.35], ['sprint', 9, 1.6]]) {
    hang.reset(); Object.assign(carried, { ahead: 0, speed: 3 }); const lead = [], own = [], down = []; const heading = (b) => { rotate(out, 0, pose.q, b * 4, 0, 0, -1); return Math.atan2(-out[0], -out[2]) * 180 / Math.PI; };
    for (let i = 0; i < 480; i++) { const t = i / 120, turn = t * strides * 2 * Math.PI; rest(); qeuler(pose.local, B.chest * 4, Math.sin(turn) * angle * Math.PI / 180, 0, 0); rig.solve(pose); const bob = Math.cos(turn * 2) * 0.018; for (let b = 0; b < pose.p.length / 3; b++) pose.p[b * 3 + 1] += bob; hang.update(1 / 120, carried, rig, pose); if (t > 2) { lead.push(heading(B.chest)); own.push(heading(B.pack)); down.push(hang.sunk * 100); } }
    // How late: the shift at which the two curves agree best.
    let late = 0, best = Infinity; for (let k = 0; k < 30; k++) { let d = 0; const a = Math.max(...own), b = Math.max(...lead); for (let i = 30; i < own.length; i++) d += Math.abs(own[i] / a - lead[i - k] / b); if (d < best) { best = d; late = k / 120; } }
    const apart = Math.max(...own.map((v, i) => Math.abs(v - lead[i]))), sinks = (Math.max(...down) - Math.min(...down)) / 2; if (show) console.log(`${name}: pack ${late.toFixed(3)} s late, ${apart.toFixed(1)} degrees of its own, sinks ${sinks.toFixed(1)} cm`);
    // A weight of its own, 0.06 to 0.08 s behind the shoulders in a run: at 17 degrees and 1.35 strides a second that alone is ten degrees between the two.
    want(late >= 0.03 && late <= 0.11, `${name}: the pack follows the shoulders ${late.toFixed(3)} s late, not 0.03 to 0.11`); want(apart >= 2 && apart <= 11.5, `${name}: the pack turns ${apart.toFixed(1)} degrees of its own, not 2 to 11.5`); want(sinks >= 0.8 && sinks <= 2.4, `${name}: the pack sinks ${sinks.toFixed(1)} cm at a step, not 1 to 2`);
  }
  // Out of breath, standing: the pack rises and sinks with the shoulders, on time, and at rest it does not.
  const heaves = (much) => { hang.reset(); Object.assign(carried, { ahead: 0, right: 0, up: 0, speed: 0 }); const up = []; let low_ = 0, high_ = 0; for (let i = 0; i < 360; i++) { const breath = Math.sin(i / 60 * 0.85 * 2 * Math.PI) * much; rest(); hang.update(1 / 60, carried, rig, pose, breath); if (i < 120) continue; up.push(hang.sunk * 100); if (breath > 0.95) high_ = Math.max(high_, hang.sunk * 100); if (breath < -0.95) low_ = Math.min(low_, hang.sunk * 100); } return { way: Math.max(...up) - Math.min(...up), high_, low_ }; }, spent = heaves(1), calm = heaves(0);
  if (show) console.log(`out of breath the pack goes ${spent.way.toFixed(1)} cm up and down, at rest ${calm.way.toFixed(2)}`);
  want(spent.way > 1.6 && spent.way < 4 && spent.high_ > 0.7 && spent.low_ < -0.7, `out of breath the pack goes ${spent.way.toFixed(1)} cm up and down, not 2 to 3, or it is late`); want(calm.way < 0.05, 'at rest the pack does not hang still');
} finally { await server.close(); }
console.log(problems.length ? problems.join('\n') : 'Pack and hem hang with weight and come to rest.'); process.exit(problems.length ? 1 : 0);
