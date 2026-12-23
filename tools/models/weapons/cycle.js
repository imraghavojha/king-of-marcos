// Check the automatic event source without depending on any scene owner.
const combat=game.modules.find(m=>m.name==='combat');
const {SURFACES}=await import('/src/shared/constants.ts');
const seen=new Set(),saved=combat.handle;
combat.handle=function(event) {
  if(event.type==='impact') seen.add(event.surface);
  saved.call(this,event);
};
for(let i=0;i<36;i++) combat.range.fire();
combat.handle=saved;
const missed=SURFACES.filter(s=>!seen.has(s));
if(missed.length) throw Error('Range missed '+missed.join(', '));
