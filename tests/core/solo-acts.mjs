// node --experimental-strip-types --no-warnings tests/core/solo-acts.mjs 01 02
// Browser storage and worker lifecycle, separate from the real menu test in
// solo-exit.mjs. Use one small batch at a time on the shared graphics queue.
import assert from 'node:assert/strict';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { open } from '../../tools/bench/page.mjs';

const missions = process.argv.slice(2).map(n => CAMPAIGN[Number(n)-1]);
assert.ok(missions.length && missions.every(Boolean),'choose one or more mission numbers');
const session = await open({query:'mission='+missions[0]+'&tier=low&drs=0',size:'640x360',ready:180000});
try {
  const {page} = session;
  // Seed the act on new games only. Inspect the worker before the next
  // step, including acts that jump immediately on their first step.
  await page.route(url => url.pathname.endsWith('/solo-worker.ts') && url.searchParams.has('check'), async route => {
    const response = await route.fetch();
    let body = await response.text();
    body = 'import {startAt as beginAct} from "/src/sim/start-at.ts";\n'+body
      .replace('let game = await make();',line => line+'\nif(data.save==="new") beginAct(game,self.name);')
      .replace('game = on.game;',line => line+'\nif(!on.whole) throw Error("fell back to act entry");')
      .replace('if (!sim) return;',line => line+`
        if (data.type === 'inspect') {
          const s = sim.s, p = s.players[0];
          postMessage({type:'inspected', act:s.objective?.id, tick:s.time, at:p.position, hp:p.health,
            ammo:p.ammo, weapon:p.weapon, guns:s.kit[0].guns, vehicle:p.vehicle, used:s.used,
            retry:sim.savedCheckpoint()?.state.step});
          return;
        }`);
    assert.ok(body.includes('beginAct(game') && body.includes('fell back to act entry') && body.includes('inspected'));
    await route.fulfill({response,body});
  });
  let count = 0;
  for (const mission of missions) {
    const ids = await page.evaluate(async mission => {
      const {ctx} = window.__game;
      const {loadLevel} = await import('/src/client/core/level.ts');
      const level = ctx.level.mission.id === mission ? ctx.level : await loadLevel(mission,ctx.assets);
      const {ground,tiles,parked,trunks,props,cityIndex,cuts} = level;
      if (!ground || !tiles.length || !parked || !trunks || !props) throw Error('incomplete map');
      const config = {mission,seed:27,players:[{id:0,name:'',character:'raghav'}]};
      window.trip = (name,save) => new Promise((resolve,reject) => {
        const worker = new Worker('/src/client/core/solo-worker.ts?worker_file&type=module&check=1',{ type:'module',name });
        const timer = setTimeout(()=>end('worker timed out'),45000);
        const end = message => {
          clearTimeout(timer);
          worker.terminate();
          if (message) reject(Error(name+' '+save+' '+message)); else resolve(state);
        };
        let state, saved = false;
        worker.onerror = event => end(event.message);
        worker.onmessage = ({data}) => {
          if (data.type==='listening') worker.postMessage({type:'start',config,save,ground,tiles,parked,trunks,props,cityIndex,cuts});
          if (data.type==='failed' || data.type==='save-error') end(data.message || data.type);
          if (data.type==='ready') worker.postMessage({type:'inspect'});
          if (data.type==='inspected') {
            state = data;
            if (save==='new') worker.postMessage({type:'save'}); else end();
          }
          if (data.type==='saved') saved = true;
          if (data.type==='flushed') end(saved ? undefined : 'did not write a save');
        };
      });
      return level.mission.acts.map(a=>a.id);
    },mission);
    for (const act of ids) {
      const before = await page.evaluate(act=>window.trip(act,'new'),act);
      assert.equal(before.act,act);
      const after = await page.evaluate(act=>window.trip(act,'resume'),act);
      assert.deepEqual(after,before);
      console.log('Restored',mission,act,after.tick);
      count++;
    }
    await page.evaluate(()=>{delete window.trip;});
  }
  console.log('Restored',count,'act entries in new workers',session.errors());
  assert.deepEqual(session.errors(),[]);
} finally { await session.close(); }
