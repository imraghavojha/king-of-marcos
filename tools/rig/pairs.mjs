// Local study only. Write pointers, never copy, export or upload reference images or sound.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomInt } from 'node:crypto';
const [root, films, out, other] = process.argv.slice(2);
if (!out) throw Error('pairs.mjs <repository with refs> <film folder> <private output> [other build folder]');
const v = resolve(root, 'refs/video'),
  ours = resolve(films);
const movie = (folder, name) => join(folder, name + '.mp4');
const cards = [],
  answers = [];
const ref = (name, t, game, s, d, task) => cards.push({ left: [movie(ours, name), t], right: [movie(v, game), s], d, task });
// Windows previously timed by the local locomotion study and physical strips.
ref('street', 4.72, 'locomotion/gta5-moves', 192, 4.2, 'Sprint');
ref('danger', 5.8, 'locomotion/rdr2-run', 28, 3, 'Running rhythm');
ref('danger', 1.65, 'locomotion/tlou2-reel', 152.25, 1.7, 'Jog');
ref('street', 8.4, 'locomotion/tlou2-reel', 138.55, 2, 'Braking');
ref('street', 10.6, 'locomotion/tlou2-reel', 144.65, 2, 'Change of direction');
ref('corridor', 5.2, 'locomotion/rdr2-run', 19, 3.7, 'Pace past close objects');
ref('stairs', 1.35, 'physical/QjGc2XBIEgQ', 39, 2.4, 'Stair contact');
ref('cars', 7.12, 'physical/QjGc2XBIEgQ', 181, 2.5, 'Contact with a car');
ref('yard', 10.55, 'physical/IeFRc3jQ1qU', 99.5, 1.8, 'Shoulder and wall');
ref('crowd', 1.35, 'physical/IeFRc3jQ1qU', 80.2, 1.8, 'Balance after a push');
if (!other)
  for (const [left, right] of [
    ['street', 'corridor'],
    ['exit', 'danger'],
    ['cars', 'stairs'],
    ['yard', 'indoors'],
    ['crowd', 'corridor'],
  ])
    cards.push({ left: [movie(ours, left), 0], right: [movie(ours, right), 0], d: 60, task: 'Context calibration only' });
if (other)
  for (const name of ['street', 'corridor', 'exit', 'cars', 'crowd', 'yard', 'stairs', 'indoors']) {
    const right = movie(resolve(other), name);
    if (existsSync(right)) cards.push({ left: [movie(ours, name), 0], right: [right, 0], d: 60, task: 'Full run' });
  }
for (let i = cards.length - 1; i > 0; i--) {
  const j = randomInt(i + 1);
  [cards[i], cards[j]] = [cards[j], cards[i]];
}
cards.sort((a, b) => Number(b.d === 60) - Number(a.d === 60));
const deck = cards.map(({ left, right, d, task }, i) => {
  const sides = randomInt(2) ? [left, right] : [right, left];
  answers.push({ pair: i + 1, task, sides });
  return {
    d,
    sides: sides.map(([path, time]) => {
      if (!existsSync(path)) throw Error('Missing local film ' + path);
      return [pathToFileURL(path).href, time];
    }),
  };
});
mkdirSync(out, { recursive: true });
const template = readFileSync(new URL('./blind.html', import.meta.url), 'utf8');
writeFileSync(join(out, 'review.html'), template.replace('/*deck*/[]', JSON.stringify(deck).replaceAll('<', '\\u003c')));
writeFileSync(join(out, 'keep-from-reviewer.json'), JSON.stringify(answers, null, 2));
console.log(deck.length + ' pairs. Local playback only.');
