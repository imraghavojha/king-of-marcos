// Capture the actual four-player campaign with the same input bots as the mission tests.
// Game.tick lends its output for one tick only. Copy only the visible part of each array.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { INDEX_PATH, tilePath, cutGround } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { PARKED_PATH } from '../../src/shared/parked.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { pilot as opening } from '../../tests/missions/opening-pilot.ts';
import { pilot as middle } from '../../tests/missions/b-pilot.ts';
import { plans } from '../../tests/missions/b-plans.ts';
import { pilot as end } from '../../tests/missions/c-pilot.ts';
import { navigator } from '../../tests/missions/c-path.ts';
import { arguments_ } from '../bench/page.mjs';

const args = arguments_(), out = args.out ?? 'refs/perf/clips';
mkdirSync(out, { recursive: true });
const root = (args.assets ?? 'assets/built') + '/';
const bytes = path => new Uint8Array(readFileSync(root + path)).buffer;
const height = bytes(GROUND_PATH), index = JSON.parse(readFileSync(root + INDEX_PATH));
const parked = JSON.parse(readFileSync(root + PARKED_PATH));
const skill = Number(args.skill ?? 1), seed = Number(args.seed ?? 1), players = CHARACTERS.slice(0, Number(args.players ?? 4)).map((character, id) => ({ character, id, name: character }));
const length = Math.ceil(Number(args.frames ?? 120) / 2);
function weight(e) {
  switch (e.type) {
    case 'collapse': return e.panels.length * 5;
    case 'panelBreak': return 5;
    case 'explosion': return 12;
    case 'impact': case 'shot': case 'blood': case 'kill': return 1;
    default: return 0;
  }
}
for (const id of CAMPAIGN) {
  const n = Number(id.slice(0, 2));
  if (args.missions && !args.missions.split(',').map(Number).includes(n)) continue;
  const mission = await missionFor(id), tiles = missionTiles(index, mission).map(t => bytes(tilePath(t)));
  const ground = loadHeight(height);
  cutGround(ground, index.cuts);
  const game = new Game({ mission: id, seed, players }, { mission, ground, tiles, cityIndex: index, parked });
  const bot = n <= 5 ? { input: opening(mission, skill, seed, game.world) }
    : n <= 10 ? { input: middle(mission, plans[n] ?? {}, skill, seed, game.world) }
    : end(mission, skill, seed, true, game.world, navigator(game.world));
  const clips = {}, recent = [], ticks = [];
  let crowd = -1, effects = -1, restores = 0, last, since = 0, done = false;
  for (let i = 0; i < 49500 && restores < 3; i++) {
    const before = performance.now();
    const { snapshot: s, events } = game.tick();
    const ms = performance.now() - before;
    ticks.push(ms);
    if (s.objective?.id !== last) { since = i; last = s.objective?.id; }
    if (i - since > 7200) break;
    const soldiers = { count: s.soldiers.count };
    for (const [k, v] of Object.entries(s.soldiers)) if (ArrayBuffer.isView(v)) soldiers[k] = Array.from(v.subarray(0, soldiers.count));
    const frame = structuredClone({ snapshot: { ...s, soldiers }, events, ms });
    for (const clip of Object.values(clips)) if (clip.length < length) clip.push(frame);
    recent.push(frame);
    if (recent.length > Math.min(12, length)) recent.shift();
    if (!i) clips.start = [frame];
    if (soldiers.count > crowd) { crowd = soldiers.count; clips.crowd = recent.slice(); }
    const score = recent.reduce((v, f) => v + f.events.reduce((w, e) => w + weight(e), 0), 0);
    if (score > effects) { effects = score; clips.effects = recent.slice(); }
    if (!s.objective) { done = true; break; }
    if (i) for (const event of events) if (event.type === 'mission') {
      bot.signal?.(event.phase);
      if (event.phase === 'restore') restores++;
    }
    for (let p = 0; p < players.length; p++) game.input(p, bot.input(s, p));
  }
  console.log(id, ticks.length, done ? 'complete' : last, 'peak', crowd, 'effects', effects);
  writeFileSync(out + '/' + id + '.json', JSON.stringify({ id, seed, skill, players: players.length, done, last, crowd, effects, clips, ticks }));
}
