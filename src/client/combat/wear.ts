/** How far a cloud has worn away: holes open at once, and after two thirds of its life one sees through all of it. */
export const worn=(t:number)=>Math.max(0,1-Math.min(1,t/.72)**1.4*.8)*Math.max(0,Math.min(1,(1-t)*4));

/** The dust of a fallen house: up in half a second, there for as long again as it takes to look, then slowly gone. */
export const settling=(t:number)=>Math.min(1,t*24)*(t<.45?1:Math.max(0,1-((t-.45)/.55)**1.3));

/** The share of its strength a wall has lost at which one sees it: first cracks, then its skin comes off, then it hardly stands. */
export const STAGES=[.28,.55,.8] as const;
export const stageOf=(lost:number)=>STAGES.reduce((n,s)=>n+(lost>=s?1:0),0);

const ease=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k);};
/**
 * The air over a fallen house, by the seconds since it struck (pall.ts). It stands up from the ground in a second and a half, hides
 * everything for about three, and then sinks: first the broken edge of the roof comes out of it, then the heap, last the street.
 */
export const pall={
  lasts:10.5,
  /** Share of its full height. */
  high:(s:number)=>(.32+.68*ease(s/1.5))*(1-.93*ease((s-4)/6.2)),
  /** How thick it is, 0 to 1. */
  thick:(s:number)=>Math.min(1,Math.max(0,s)*4)*(s<3.6?1:Math.max(0,1-(s-3.6)/6.9)**1.7),
};
