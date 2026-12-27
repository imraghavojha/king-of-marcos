/** How far a cloud has worn away: holes open at once, and after two thirds of its life one sees through all of it. */
export const worn=(t:number)=>Math.max(0,1-Math.min(1,t/.72)**1.4*.8)*Math.max(0,Math.min(1,(1-t)*4));

/** The dust of a fallen house: up in half a second, there for as long again as it takes to look, then slowly gone. */
export const settling=(t:number)=>Math.min(1,t*24)*(t<.45?1:Math.max(0,1-((t-.45)/.55)**1.3));

/** The share of its strength a wall has lost at which one sees it: first cracks, then its skin comes off, then it hardly stands. */
export const STAGES=[.28,.55,.8] as const;
export const stageOf=(lost:number)=>STAGES.reduce((n,s)=>n+(lost>=s?1:0),0);

const ease=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k);};
/**
 * The air over a fallen house, by the seconds since it struck (pall.ts). Up in half a second, everything hidden for one, then it tears
 * open: first round the broken edge above, then before the heap. From 1.5 s on one sees where to go, and after five there is only a haze.
 */
export const pall={
  lasts:10.5,
  /** Share of its full height. */
  high:(s:number)=>.32+.68*ease(s/1.3),
  /** How thick a billow is, 0 to 1. */
  thick:(s:number)=>Math.min(1,Math.max(0,s)*4)*(s<1.6?1:Math.max(0,1-(s-1.6)/8.9)**2.2),
  /** How far it has torn open, 0 to 1. */
  open:(s:number)=>ease((s-.9)/2.6),
  /** The dust between the billows, as long as nothing may be seen through them. */
  fill:(s:number)=>ease((s-.3)/.3)*(1-ease((s-1)/.7)),
};
/** Light lost per metre in the middle of a billow. */
export const BILLOW=1.5;
/** How thick it is on average in a place: `inside` 1 in the middle of the dome, 0 at its edge, `up` its height there as a share. */
export const mean=(inside:number,up:number,s:number)=>inside<=-.3?0:Math.max(ease((Math.min(.42,inside*1.6)-pall.open(s)*(.55+.75*Math.min(1,up*1.6))+.35)/1.05),pall.fill(s)*Math.min(1,Math.max(0,inside*3))*.2,.035*Math.min(1,Math.max(0,inside*2)));
