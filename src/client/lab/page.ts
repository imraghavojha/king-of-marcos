import '../ui/style.css';
import './lab.css';
import { CAMPAIGN, loadMission } from '../../../content/missions/index.ts';
import { TITLES } from '../../../content/missions/titles.ts';
import { acts } from '../../lab/adapter.ts';
import { CHARACTERS, TIERS, WEAPONS, WEATHERS } from '../../shared/constants.ts';
import type { Mission } from '../../sim/index.ts';
import { keep, save } from '../core/save.ts';
import { pickTier, saveSettings } from '../core/settings.ts';
import { el, pick } from '../ui/dom.ts';
import { reports, type Report } from './report.ts';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const spaced = (s: string) => cap(s.replace(/([A-Z])/g, ' $1').toLowerCase());
const KEY = 'kom-lab';

interface Choice { weapons: string[]; hour: string; weather: string; soldiers: string }
const choice: Choice = (() => { const none = { weapons: [], hour: '', weather: '', soldiers: '' }; try { return { ...none, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') as Choice }; } catch { return none; } })();
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify(choice)); } catch { /* Private window. */ } };

/** The address that starts an act with the current choices. Also what a machine or a colleague can type. */
function start(mission: string, act = '') {
  const q = new URLSearchParams({ lab: '', play: '', mission, ...(act && { act }) });
  if (choice.weapons.length) q.set('weapons', choice.weapons.join());
  for (const key of ['hour', 'weather', 'soldiers'] as const) if (choice[key] !== '') q.set(key, choice[key]);
  location.search = q.toString().replace(/=(?=&|$)/g, '');
}
export const watch = (r: Report, whole = false) => { location.search = `?lab&play&mission=${r.mission}&report=${r.id}${r.as ? `&as=${r.as}` : ''}${whole ? '&from=0' : ''}`; };

export async function showLab(ui: HTMLElement) {
  const list = el('div', 'days'), places = el('div', 'acts'), options = el('div', 'options'), found = el('div', 'reports');
  ui.append(el('div', 'screen shade lab', el('div', 'side', el('h1', '', 'Lab'), list, pick('Back', () => { location.search = ''; })), places, el('div', 'side', options, found)));
  let chosen = CAMPAIGN[0];
  const loaded = new Map<string, Mission>();

  const drawActs = async () => {
    const id = chosen, mission = loaded.get(id) ?? await loadMission(id).catch((error) => { console.error(error); return null; });
    if (id !== chosen) return;
    if (!mission) { places.replaceChildren(el('p', 'bad', 'This mission does not load. See the console.')); return; }
    loaded.set(id, mission);
    places.replaceChildren(...acts(mission).map((a, i) => pick(a.title, () => start(id, i ? a.id : ''))));
  };
  const drawList = () => list.replaceChildren(...CAMPAIGN.map((id) => {
    const row = pick('', () => { chosen = id; drawList(); void drawActs(); }, id === chosen);
    row.append(el('span', '', String(Number(id.slice(0, 2)))), el('span', '', TITLES[id]?.place ?? id));
    return row;
  }));
  const row = (name: string, ...items: HTMLElement[]) => el('div', 'field', name, el('div', 'row', ...items));
  const one = (name: string, key: 'hour' | 'weather' | 'soldiers', values: [string, string][]) => row(name, ...values.map(([value, text]) => pick(text, () => { choice[key] = value; remember(); drawOptions(); }, choice[key] === value)));
  function drawOptions() {
    const arms = WEAPONS.map((w) => pick(spaced(w), () => { choice.weapons = choice.weapons.includes(w) ? choice.weapons.filter((x) => x !== w) : [...choice.weapons, w]; remember(); drawOptions(); }, choice.weapons.includes(w)));
    options.replaceChildren(
      row('Player', ...CHARACTERS.map((c) => pick(cap(c), () => { keep({ character: c }); drawOptions(); }, save.character === c))),
      row('Graphics', ...TIERS.map((t) => pick(cap(t), () => { saveSettings({ tier: t }); drawOptions(); }, pickTier() === t))),
      row('Weapons', pick('As written', () => { choice.weapons = []; remember(); drawOptions(); }, !choice.weapons.length), ...arms),
      one('Hour', 'hour', [['', 'As written'], ['6.5', 'Dawn'], ['12', 'Noon'], ['17.5', 'Dusk'], ['23', 'Night']]),
      one('Weather', 'weather', [['', 'As written'], ...WEATHERS.map((w): [string, string] => [w, spaced(w)])]),
      one('Soldiers', 'soldiers', [['', 'As written'], ['0', 'None'], ['30', '30'], ['200', '200'], ['800', '800'], ['2000', '2000']]),
    );
  }
  drawList(); drawOptions(); void drawActs();

  try {
    const all = await reports.list();
    if (!all.length) { found.replaceChildren(el('p', '', 'No reports yet. Press F8 while playing.')); return; }
    found.replaceChildren(...all.slice(0, 200).map((r) => {
      const src = reports.picture(r), image = src ? el('img') : el('i');
      if (src) Object.assign(image, { src, alt: '', loading: 'lazy' });
      const item = pick('', () => watch(r));
      item.append(image, el('span', '', r.note || r.rule || r.act, el('small', '', `${Number(r.mission.slice(0, 2))}  ${r.act}  ${clock(r.ticks)}  ${r.by}`)));
      return item;
    }));
  } catch (error) { found.replaceChildren(el('p', 'bad', 'No report server here. Start the game with npm run server or npm run dev.')); console.warn(error); }
}
export const clock = (ticks: number) => `${Math.floor(ticks / 1800)}:${String(Math.floor(ticks / 30) % 60).padStart(2, '0')}`;
