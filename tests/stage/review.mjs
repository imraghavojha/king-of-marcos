import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync, readdirSync } from 'node:fs';
const root = process.env.STAGE_DIR ?? 'refs/shots/stage/pass3/checks';
mkdirSync(root, { recursive: true });
const cases = {
  '01': [
    ['through', 'Get out', ['start'], ['wall'], 1.37],
    ['after', 'Get out', ['start'], ['wall'], 2.3],
  ],
  '02': [
    ['headlights', 'Get the driver out', ['glass', 6, 0, 0.3], ['glass', -1, 1.28, -4.5], 3],
    ['escape', 'Wave the ambulance through', ['open', -0.4, 0, -1], ['nurse', 0, 1.2], 27],
    ['clear', 'Wave the ambulance through', ['open', -7, 0, -1], ['open', 0, 1], 31],
  ],
  '03': [
    [
      'counting',
      'Stay for supper',
      ['booth', 0.4, 0, -0.1],
      ['throne', 0, 1.21],
      13.22,
      { phase: 'supper', active: ['bread'] },
    ],
    ['loading', 'Cover the loading door', ['roof'], ['back', 0, 1], 6],
    ['ledger', 'Stay for supper', ['booth'], ['throne', 0, 1.17], 8, { phase: 'supper', active: ['bread'] }],
    ['parcel', 'Stay for supper', ['booth'], ['throne', 0, 1], 29, { phase: 'supper', aim: true }],
  ],
  '04': [
    ['terms', 'Enter the ring', ['dais', 1.5, 0, -2.42], ['dais', 0, 1.04], 2, { hour: 23.93 }],
    ['first-bank', 'Watch the west stand', ['bank'], ['west', -32, 6], 5, { hour: 23.93 }],
    ['west', 'Watch the west stand', ['bank'], ['west', -32, 6], 9, { hour: 23.93 }],
    ['bleachers', 'Watch the west stand', ['west', -8], ['west', -32, 6], 8, { hour: 23.93 }],
    ['flag', 'Keep the flag upright', ['dais', 1, 0, 1], ['dais', 0, 1], 10, { hour: 23.93 }],
    ['midnight', 'complete', ['plunger', -2, -0.68, 1], ['rack', 12, 10], 1.44, { hour: 0, cues: ['stadium/salvo'] }],
  ],
  '05': [
    ['bubble', 'Follow the bubbles', ['reeds'], ['ropeLine'], 3, { boat: true, pitch: -0.16 }],
    ['vent', 'Wait for the last bubbles', ['vent'], ['thread'], 9, { boat: true, pitch: -0.16 }],
    ['swimmer', 'Let the shadow pass', ['reeds'], ['shallows'], 3, { boat: true, pitch: -0.21 }],
    ['helm', 'Drift past the patrol', ['shallows'], ['patrol'], 3, { boat: true, pitch: -0.16 }],
    ['sky', 'Look through the glass', ['reflection'], ['branch'], 3, { boat: true, pitch: -0.21 }],
  ],
  '06': [
    ['soup', 'Watch the roll call', ['court', 3.47, 0, 0.18], ['court', 0, 1], 21],
    ['count', 'Watch the roll call', ['aisleNE'], ['court', 0, 1], 24],
    ['priest', 'Watch the roll call', ['scorer', -3.58, 0, -0.82], ['scorer', 0, 1.13], 25],
    ['lift', 'Carry him to the lockers', ['footSW'], ['lockers', 0, 1], 1, { carry: true }],
    ['shoulder', 'Carry him to the lockers', ['court', 3.47, 0, 0.18], ['court', 0, 1], 1, { carry: true }],
    ['carry', 'Carry him to the lockers', ['court', 5, 0, -0.88], ['court', 0, 0.25], 1, { carry: true }],
    ['sling', 'Carry him to the lockers', ['footSW', -2, 0, 1], ['court', 0, 1], 1, { carry: true }],
  ],
  '07': [
    ['birds', 'Get off the riverbed', ['crib3'], ['bedBend', 0, 7], 2.2],
    ['mud', 'Walk the riverbed', ['plate'], ['crib2'], 17],
  ],
  '08': [
    ['laugh', 'Watch the play', ['lectern', -2.5, 0, 1.56], ['house', 0, 1], 38.4, { phase: 'play' }],
    ['verseWide', 'Watch the play', ['balcony'], ['trapEast', 0, 1], 31.5, { phase: 'play' }],
    ['truck', 'Watch the play', ['house', -0.5, 0, -2], ['lectern', 0, 0.91], 15, { phase: 'play' }],
    ['verse', 'Watch the play', ['house', 0.1, 0, -2.65], ['lectern', 0, 0.97], 32, { phase: 'play' }],
    ['last-page', 'Read the last page', ['lectern', 1.4, 0, 1.4], ['lectern', 0, 0.9], 4],
    ['coats', 'Cut the actors loose', ['dressingB', 0.44, 0, 0.45], ['dressingB', -1.32, 1.26, 0.86], 3],
    ['bound', 'Cut the actors loose', ['dressingB', 0.08, 0, 0.97], ['dressingB', -1.24, 1.38, 0.81], 3, { aim: true }],
    ['rail', 'Hold the dressing rooms', ['dressingB', 1.61, 0, 0.12], ['dressingB', -1.51, 1.33, 0.83], 5],
    ['balcony', 'Watch the play', ['balcony'], ['lectern', 0, 0.95], 33, { phase: 'play' }],
  ],
  '09': [
    ['desk', 'Wait for his keys', ['nineWest'], ['nineWest', 1.56, 1.32, -0.42], 4.35],
    ['offer', 'Wait for his keys', ['nineWest', -0.47, 0, -0.14], ['nineWest', 1.53, 1.33, -0.47], 9],
    ['unlock', 'Wait for his keys', ['nineWest'], ['nineWest', 1.45, 1.15, -0.45], 14],
    ['thermos', 'Wait for his keys', ['nineWest', 2, 0, -0.8], ['nineWest', 0, 1.14], 5],
    ['pour', 'Wait for his keys', ['nineWest', 2.6, 0, -1.6], ['nineWest', 0, 1.33], 4.2],
    ['keyring', 'Wait for his keys', ['nineWest', 1.76, 0, -1.47], ['nineWest', -0.44, 1.14], 14],
    ['tower', 'Get out from under it', ['clear'], ['banquet'], 0],
    ['ruins', 'Look back', ['clear'], ['lobbyStair', 0, 4], 4, { drop: true }],
    ['paper', 'Look back', ['steps', -3, 0, 3], ['lobbyStair', 0, 3], 11, { drop: true }],
  ],
  10: [
    ['panes', 'Read the charges', ['street'], ['saloon', 0, 2], 4],
    ['relit', 'complete', ['street'], ['saloon', 0, 2], 4, { freed: true }],
    ['hush', 'Hear the trial', ['witness', 4.2, 0.25, -1.3], ['bench', 0, 1.32], 13, { phase: 'trial' }],
    ['roof', 'Hear the trial', ['roofView'], ['bench', 0, 1.35], 18, { phase: 'trial' }],
    ['trial', 'Hear the trial', ['witness', 4.8, 0.25, 0.58], ['bench', -0.86, 1.28], 18, { phase: 'trial' }],
    ['dock', 'Hear the trial', ['witness', 5.24, 0.25, 3], ['witness', -0.21, 1.29], 20, { phase: 'trial' }],
    ['bulb', 'Let the snow settle', ['pubBack', 0, 0, -2], ['pubBack', 0, 1.2], 18],
  ],
  12: [
    ['bell', 'Cut the bell rope', ['bell', 1, 0, 3.55], ['bell', 0, 1.54], 0.34, { active: ['silence'] }],
    ['clapper', 'Cut the bell rope', ['bell', -1.53, 0, -3.33], ['bell', 0, 1.84], 1.12, { active: ['silence'] }],
    ['copyists', 'Slip past the bell', ['carrel', 1.87, 0, -0.9], ['carrel', 4.49, 1.18, 1.27], 1],
    ['sleep', 'Slip past the bell', ['carrel', -3, 0, -60], ['carrel', -6.78, 0.53, -59.65], 1],
  ],
  15: [
    [
      'answer',
      'Lower your weapon',
      ['crown', -2.4, 0, -0.45],
      ['crown', 0, 1.24],
      1.7,
      { phase: 'king/guard', lowered: true },
    ],
    [
      'cleat',
      'Hold the rope',
      ['standard', -0.93, 0, 0.51],
      ['crown', 0, 1.34],
      3,
      { phase: 'king/passage', progress: 0.53, active: ['rope/handhold'] },
    ],
    ['king', 'Lower your weapon', ['crown', -3, 0, 1], ['crown', 0, 1.39], 1, { phase: 'king/guard', king: true }],
    [
      'crossing',
      'Hold the rope',
      ['crown', -2, 0, 1],
      ['crown', 2, 1.28, -0.3],
      3,
      { phase: 'king/passage', progress: 0.83, active: ['rope/handhold'] },
    ],
  ],
};
for (const n of process.argv.slice(2)) {
  const mission = readdirSync('content/missions').find((name) => name.startsWith(n + '-'));
  const selection = process.env.STAGE_SHOTS?.split(',');
  const shots = cases[n]
    .filter(([name]) => !selection || selection.includes(name))
    .map(([name, id, at, to, seconds, opts], i) => ({
      out: root + '/' + name + '.png',
      eval: 'window.beat(' + JSON.stringify({ id, at, to, seconds, ...opts }) + ')',
      wait: i === 0 ? 3000 : 1700,
    }));
  if (!shots.length) continue;
  const path = root + '/' + n + '-' + process.pid + '.json';
  writeFileSync(path, JSON.stringify(shots));
  console.log(mission);
  const run = spawnSync(
    process.execPath,
    [
      'tools/bench/shot.mjs',
      '--query',
      'play&mission=' + mission + '&tier=low&only=render,terrain,buildings,characters,vehicles,stage',
      '--size',
      '1088x612',
      '--eval',
      'tests/stage/eye.js',
      '--shots',
      path,
    ],
    { stdio: 'inherit' },
  );
  if (run.status) process.exitCode = 1;
}
