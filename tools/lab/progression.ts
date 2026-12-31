// tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/progression.ts [01 02 ...] [--four]
// Diagnostics only. A blocked route may need a vehicle, ladder, event or moving floor.
// A conditional step may take as long as its player likes. Neither is by itself a failed mission.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { goOn, startAt, resumeWhole } from '../../src/sim/start-at.ts';
import { levelFor } from './level.ts';

const ids = process.argv.slice(2).filter(s => !s.startsWith('--'));
const crew = process.argv.includes('--four') ? 4 : 1;
let count = 0, restored = 0, continued = 0, errors = 0;
function path(g: Game, goal: Vec3 | null) {
  if (!goal) return 'no beacon';
  if (!goal.every(Number.isFinite)) throw Error('non-finite target');
  const land = g.land, to = land.near(goal, 5);
  if (to < 0) return 'no floor within 5 m of beacon';
  for (const p of g.s.players) {
    const from = land.near(p.position, 4);
    if (from < 0) continue;
    land.spread(from, Infinity, to);
    if (land.cost(to) >= 0) return '';
  }
  return 'no direct foot route';
}

// Start both orders from the same save. Try unrepeatable switches with actual activation
// side effects. A required switch which the other order has turned off warrants a look.
function orders(g: Game) {
  const switches = g.s.props.flatMap((p,i) => p.active && !g.mission.props![i].repeat ? [i] : []);
  if (switches.length < 2) return [];
  const save = g.save();
  function run(order: number[]) {
    g.restore(save);
    for (const i of order) g.runtime.activate(i);
    return new Set(g.s.used);
  }
  const forward = run(switches), back = run(switches.reverse());
  g.restore(save);
  return [...new Set([...forward, ...back])].filter(k => forward.has(k) !== back.has(k));
}

for (const mission of CAMPAIGN.filter(m => !ids.length || ids.some(id => m === id || m.startsWith(id + '-')))) {
  const options = (await levelFor(mission))();
  const players = CHARACTERS.slice(0,crew).map((character,id) => ({id, character, name: ''}));
  const g = new Game({mission, players, seed: 27}, options), base = g.save();
  for (const act of g.mission.acts!) {
    count++;
    const flags: string[] = [];
    try {
      g.restore(base);
      startAt(g,act.id);
      const saved = g.save();
      resumeWhole(g,saved);
      if (g.s.objective?.id !== act.id || g.s.time !== saved.state.time || g.s.players.length !== crew ||
          g.s.players.some((p,i) => p.position.some((x,k) => !Number.isFinite(x) || x !== saved.state.players[i].position[k]))) {
        throw Error('resume changed act, clock, crew or position');
      }
      restored++;
      const {target, goal} = g.s.objective;
      if (!goal) flags.push('no authored goal');
      const route = path(g,target);
      if (route) flags.push(route);
      for (const p of g.s.players) {
        if (p.vehicle !== null || p.stunt) continue;
        const [x,y,z] = p.position;
        if (Math.abs(g.world.groundHeight(x,z,y+0.45)-y) > 0.45) flags.push('unsupported start ' + p.id);
        if (g.world.walk(p).blocked?.(x,y,z,0.29,1.68)) flags.push('blocked start ' + p.id);
      }
      for (const [i,step] of (act.big?.steps ?? []).entries()) {
        if (i && !step.atMost && (step.when || step.place || step.faces || act.big!.steps[i-1].play))
          flags.push('conditional wait for ' + step.id);
      }
      for (const match of String(act.done).matchAll(/\.used\(['"]([^'"]+)['"]\)/g)) {
        if (!g.s.props.some(p => p.id === match[1])) flags.push('unknown prop ' + match[1]);
      }
      const different = orders(g);
      if (different.length) flags.push('switch order affects ' + different.join(','));
      g.tick();
      if (g.s.objective?.id !== act.id) flags.push('leaves on first tick');
      // Run the worker's continuation path after an actual step. Never
      // accept the fallback that starts over at the right act by name.
      const point = g.save();
      const on = await goOn(g, async () => { throw Error('load required fallback'); }, { point, retry: saved, act: act.id });
      if (!on.whole || g.s.time !== point.state.time || g.s.step !== point.state.step ||
          g.s.players.some((p,i) => p.ammo !== point.state.players[i].ammo || p.position.some((x,k) => x !== point.state.players[i].position[k])))
        throw Error('quit state changed on continuation');
      g.restore();
      if (g.s.step !== saved.state.step || g.s.time !== saved.state.time) throw Error('lost safe retry on continuation');
      continued++;
    } catch (e) { errors++; flags.push('ERROR ' + String(e)); }
    console.log(mission + '/' + act.id, flags.join(' | ') || 'no flags');
  }
  g.world.rest();
}
console.log({count, crew, restored, continued, errors});
if (!count || errors) process.exitCode = 1;
