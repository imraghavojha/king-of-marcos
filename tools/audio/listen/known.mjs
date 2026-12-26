// What is known about a signal: who sends it, where it happens, whether anything is heard, and if not, why.
import fs from 'node:fs';
import { TOLD, toldAs } from '../../../src/client/audio/signals.ts';
import { stage } from './bench.mjs';
const root = new URL('../../../', import.meta.url).pathname;
/** What the authors have on their branches and `build` does not have yet: { mission: { signals: { name: description }, places: [] } }. Made by ahead.mjs. */
export const AHEAD = JSON.parse(fs.readFileSync(root + 'tools/audio/listen/ahead.json', 'utf8'));
/** Everything that sounds when a mission says this. */
export const listen = (mission, name) => {
  const o = stage(0), { scene, ctx, clock } = o, heard = [], play = scene.mixer.play.bind(scene.mixer); ctx.level = { world: {}, mission: { id: mission, areas: {}, objectives: [] } }; ctx.snapshot.props = []; scene.mission = mission; scene.music.reset ??= () => {};
  for (let i = 0; i < 3; i++) { clock.currentTime += 1 / 30; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); }
  let last = null; scene.mixer.heard = (kind, _i, _t, _a, level) => { if (kind === 'play' && last) last.level = level; };
  scene.mixer.play = (id, ...r) => { last = { id, flags: r[4] ?? 0, wait: r[6] ?? 0, level: 0 }; heard.push(last); return play(id, ...r); };
  scene.events([{ type: 'mission', id: mission, phase: name }]); return heard;
};
/** The tables of a SIGNALS.md: [mission, name, description]. Film scenes have a list of their own. */
export function signals(text = fs.readFileSync(root + 'content/missions/SIGNALS.md', 'utf8')) {
  const out = []; for (const part of text.split(/^## /m).slice(1)) for (const row of part.matchAll(/^\| ([^|]+) \| (.*) \|$/gm)) {
    // Shorthand: `life/slot/comes, /pushes` and `move/0 to 2, answer/0` go on where the first name of the row began, and `1 to 4` is every number.
    // And `bench/yes, no, none`: words behind a name with one stroke, if nothing else is called so.
    let first = ''; const short = (word) => first.split('/').length === 2 && /^[a-z]+\d?$/.test(word) && !part.includes(`\n| ${word} |`);
    for (const word of row[1].split(',').map((s) => s.trim().replace(/`/g, '').replace(/ and the same for the others$/, ''))) {
      if (!/\//.test(word) && !(first && /^[a-z]+\d?$/.test(word) && first.startsWith('life/') && first.split('/').length > 2) && !short(word)) continue;
      const head = first.slice(0, first.lastIndexOf('/')), stem = first.split('/').slice(0, 2).join('/'), last = out.at(-1)?.[1] ?? '';
      const name = short(word) ? first.split('/')[0] + '/' + word : word[0] === '/' ? (/^\/\d/.test(word) && /\/\d+$/.test(last) ? last.slice(0, last.lastIndexOf('/')) : first.split('/').length > 2 ? head : first) + word : first.startsWith('life/') && !/^life\//.test(word) && first.split('/').length > 2 && !part.includes(`\n| ${word} |`) && /^[a-z]+\d?(\/\d.*)?$/.test(word) ? stem + '/' + word : word;
      if (/^film\//.test(name)) continue; if (word[0] !== '/') first = first && name.startsWith(first.split('/').slice(0, 2).join('/')) ? first : name;
      const range = name.match(/^(.*?)(\d+) (?:to|…) (?:.*\D)?(\d+)$/); if (range) for (let k = +range[2]; k <= +range[3]; k++) out.push([part.slice(0, 2), range[1] + k, row[2]]); else out.push([part.slice(0, 2), name, row[2]]);
    }
  }
  return out;
}
/** 'heard', the reason why it is silent, or null: nobody has thought about it. */
export function answer(m, name) {
  const table = TOLD[m] ?? {}, say = (t) => t.hits || t.bed || t.hush || (t.cut && !t.why) ? 'heard' : t.why ?? null;
  // `life/<id>/used` and `house/air/n` stand for many: one of them has to be there.
  const as = new RegExp('^' + name.replace(/[.+?^$()|[\]\\]/g, '\\$&').replace(/<[^>]*>|\b[nN]\b|\*/g, '[^/]+').replace(/([a-z])(?<!give|take|ope)n$/, '$1[#\\d]+') + '$'); const one = name.replace(/<[^>]*>|\b[nN]\b|\*/g, '1').replace(/([a-z])(?<!give|take|ope)n$/, '$11');
  const own = toldAs(m, name)?.told ?? toldAs(m, one)?.told ?? table[Object.keys(table).find((k) => as.test(k)) ?? '']; if (own) return say(own);
  return [name, one].some((n) => listen(m + '-x', n).length) ? 'heard' : null;
}
