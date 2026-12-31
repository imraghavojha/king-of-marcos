// The matrix of what has been tested, by whom, on which build: node tools/verify.mjs [--check]
// Results are lines of JSON in docs/evidence/results.jsonl, newest last, never changed afterwards:
//   {"mission":"04","act":"siege","system":"physics","state":"failed","build":"1a2b3c4d5","by":"blind reviewer 2","job":"play blind","evidence":"docs/evidence/…","note":"…"}
// state: failed | developer | verified | na. job: build | compare | play blind | attack | count. Only the last three jobs and "compare" may write "verified".
// Whatever touches the files of a system after that build turns its good results into "needs revalidation". A failure stays until somebody independent has seen it gone.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const NAMES = ['Quiet Hours', 'Toll Road', 'Dine In', 'New Year', 'Still Water', 'Home Court', 'High Water', 'Command Performance', 'Top Down', 'Epiphany', 'Last Mile', 'Quiet Floor', 'Bus Loop', 'Office Hours', 'Open Gym', 'First Day'];
/** Which files belong to a system, for asking whether it has changed. */
const SYSTEMS = {
  physics: ['src/physics', 'src/sim', 'src/shared'], movement: ['src/shared/movement.ts', 'src/shared/over.ts', 'src/shared/stunts.ts', 'src/shared/gait.ts', 'src/physics', 'src/sim/world.ts'],
  driving: ['src/shared/vehicle.ts', 'src/shared/car.ts', 'src/shared/car-specs.ts', 'src/shared/boards.ts', 'src/sim/vehicles.ts', 'src/sim/cars.ts', 'src/physics', 'src/client/vehicles'],
  animation: ['src/client/characters', 'src/client/core/carry.ts'], camera: ['src/client/core/camera.ts', 'src/client/vehicles/view.ts'], aiming: ['src/client/core/aim.ts', 'src/client/core/input.ts', 'src/shared/weapons.ts', 'src/sim/combat.ts'],
  selection: ['src/sim/guns.ts', 'src/shared/pockets.ts', 'src/client/core/input.ts', 'src/client/ui'], interactions: ['src/sim/offers.ts', 'src/sim/players.ts', 'src/sim/runtime.ts', 'src/client/ui'],
  cutscenes: ['src/client/stage', 'src/sim/plays.ts'], progression: ['src/sim/acts.ts', 'src/sim/start-at.ts', 'src/sim/continuity.ts', 'src/sim/big.ts', 'src/sim/standing-room.ts', 'src/client/core/save.ts', ':(glob)src/client/core/solo*.ts', 'src/client/core/curtain.ts'],
};
const MARK = { failed: '**F**', developer: 'd', verified: '**V**', old: 'r', na: '–', none: '·' }, HAND = { developer: 1, verified: 1 };
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const results = readFileSync('docs/evidence/results.jsonl', 'utf8').split('\n').filter(Boolean).map((l, n) => { try { return JSON.parse(l); } catch { throw new Error(`results.jsonl, line ${n + 1} is no JSON`); } });
const moved = new Map();
/** Has anything of this system, or of this mission, changed since that build? */
function changed(build, system, mission) {
  const key = `${build} ${system} ${mission}`;
  if (!moved.has(key)) { let to = true; try { to = !!git('diff', '--name-only', `${build}..HEAD`, '--', ...SYSTEMS[system], `:(glob)content/missions/${mission}-*/**`); } catch { /* a build nobody has any more */ } moved.set(key, to); }
  return moved.get(key);
}
for (const [n, r] of results.entries()) {
  if (!SYSTEMS[r.system] || !/^(0[1-9]|1[0-6])$/.test(r.mission) || !(r.state in MARK) || !r.build || !r.by || !r.evidence) throw new Error(`results.jsonl, line ${n + 1}: mission, system, state, build, by and evidence are needed`);
  if (r.state === 'verified' && r.job === 'build') throw new Error(`results.jsonl, line ${n + 1}: whoever builds cannot verify`);
}
const cell = (mission, system) => {
  // The newest word on each act. The mission is as good as its worst act.
  const last = new Map();
  for (const r of results) if (r.mission === mission && r.system === system) { const was = last.get(r.act ?? 'all'); if (was?.state === 'failed' && r.state === 'developer') continue; last.set(r.act ?? 'all', r); }
  const states = [...last.values()].map((r) => (HAND[r.state] && changed(r.build, system, mission) ? 'old' : r.state));
  return ['failed', 'old', 'developer', 'verified', 'na'].find((s) => states.includes(s)) ?? 'none';
};
const head = git('rev-parse', '--short=9', 'HEAD'), systems = Object.keys(SYSTEMS), count = {};
const rows = NAMES.map((name, i) => { const m = String(i + 1).padStart(2, '0'); return `| ${m} ${name} | ${systems.map((s) => { const c = cell(m, s); count[c] = (count[c] ?? 0) + 1; return MARK[c]; }).join(' | ')} |`; });
const text = `# Verification

Made by \`node tools/verify.mjs\` from [evidence/results.jsonl](evidence/results.jsonl), for ${head}. Do not edit by hand. Rules: [ACCEPTANCE.md](ACCEPTANCE.md).

**F** failed · d developer tested · **V** independently verified · r needs revalidation (something of it has changed since) · – not applicable · \`·\` not tested. A mission is as good as its worst act.

| | ${systems.join(' | ')} |
|---|${systems.map(() => '---').join('|')}|
${rows.join('\n')}

Of 160: ${count.verified ?? 0} verified, ${count.failed ?? 0} failed, ${count.developer ?? 0} developer tested, ${count.old ?? 0} to be repeated, ${count.na ?? 0} not applicable, ${count.none ?? 0} not tested.

## Known failures
${results.filter((r) => r.state === 'failed' && !results.some((o) => o.mission === r.mission && o.system === r.system && (o.act ?? 'all') === (r.act ?? 'all') && results.indexOf(o) > results.indexOf(r) && o.state === 'verified')).map((r) => `- ${r.mission}${r.act ? ` \`${r.act}\`` : ''}, ${r.system}: ${r.note ?? ''} (${r.build}, ${r.by}; [evidence](${r.evidence.replace(/^docs\//, '')}))`).join('\n') || 'None written down.'}
`;
if (process.argv.includes('--check')) { if (readFileSync('docs/VERIFICATION.md', 'utf8').split('\n').slice(3).join('\n') !== text.split('\n').slice(3).join('\n')) { console.error('docs/VERIFICATION.md is out of date: node tools/verify.mjs'); process.exit(1); } } else writeFileSync('docs/VERIFICATION.md', text);
console.log(Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', '));
