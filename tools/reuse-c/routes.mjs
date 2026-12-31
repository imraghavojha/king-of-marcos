export const routes = {
  flat: ['01-quiet-hours','home','space 0.65; wait 0.55; s+d 0.55; d 0.35; w+d 1; d 0.6; s+d 1; s 0.5 turn 65 0'],
  stair: ['12-quiet-floor','quiet','w 1.6; d 0.45; wait 0.4; rmb 0.6; q+rmb 0.4; rmb 0.3'],
  crowd: ['08-command-performance','battle','wait 0.4; w 1; d 0.6 turn 50 0; a 0.6 turn -50 0'],
  truck: ['11-last-mile','run','w 1.75; e 0.3; wait 2; w 0.8'],
  use: ['04-new-year','Below','wait 0.6; e 0.3; wait 0.2; e 0.8; wait 0.3'],
};
export function* runs(only, single) {
  for (const [name,[mission,act,order]] of Object.entries(routes)) {
    if (only === 'camera' ? name === 'use' : only && only !== name) continue;
    for (const mode of single ? [single] : name==='crowd'?['ours','controls','hybrid']:['ours',name==='use'?'ray-state':'controls']) {
      if (name==='use') { delete process.env.KOM_LENS; process.env.KOM_HAND=mode; }
      else { delete process.env.KOM_HAND; process.env.KOM_LENS=mode; }
      yield [`rc-${mode}-${name}`,['--mission',mission,'--size','704x396','--tier','low','--act',act,...(name==='use'?['--compare-hand','--at-cut']:[]),'--film-order',order]];
    }
  }
}
