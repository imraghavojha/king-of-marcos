/** How far a cloud has worn away: holes open at once, and after two thirds of its life one sees through all of it. */
export const worn=(t:number)=>Math.max(0,1-Math.min(1,t/.72)**1.4*.8)*Math.max(0,Math.min(1,(1-t)*4));

/** The dust of a fallen house: up in half a second, there for as long again as it takes to look, then slowly gone. */
export const settling=(t:number)=>Math.min(1,t*14)*(t<.45?1:Math.max(0,1-((t-.45)/.55)**1.3));

/** The share of its strength a wall has lost at which one sees it: first cracks, then its skin comes off, then it hardly stands. */
export const STAGES=[.28,.55,.8] as const;
export const stageOf=(lost:number)=>STAGES.reduce((n,s)=>n+(lost>=s?1:0),0);
