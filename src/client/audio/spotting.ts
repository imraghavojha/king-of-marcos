/** Edits belong to mission events. Never schedule them by replay time.
 * A missing entry leaves the previous orchestration alone. An empty cue
 * gives the scene the whole room. big/over releases it to the director.
 * The low bank folds lead into bed and power into pulse. */
export interface Spot {
  cue: string;
  bed: number;
  pulse: number;
  lead: number;
  power: number;
}
const play = (cue: string, bed: number, pulse: number, lead: number, power: number): Spot => ({ cue, bed, pulse, lead, power });
const cut = play('', -60, -60, -60, -60);
const spots: Record<string, Record<string, Spot>> = {
  '01': {
    'moment/horn': cut, 'big/corner': cut,
    'big/front': play('stair', 0, -60, -60, -60),
    'big/slab': play('stair', 0, -60, -60, -2),
    'big/lot': play('stair', -4, 0, -4, -7),
    'big/wing': cut, 'big/quiet': cut,
  },
  '04': {
    'big/midnight': cut,
    'big/mast': play('away', 0, -60, -60, -2),
    'big/tips': cut,
    'big/thousands': play('awayEnd', -3, 0, 0, 0),
    'big/tunnel': play('awayEnd', -7, -2, -4, -60),
    'big/look back': cut,
  },
  '06': {
    'big/brake': cut,
    'big/snaps': play('homeSide', -3, 0, -60, -60),
    'big/drops': play('homeSide', 0, 0, 0, -8),
    'big/runs': play('homeSide', 0, 0, 0, 0),
    'board/hits': cut, 'big/shuts': cut, 'big/quiet': cut,
  },
  '07': {
    'big/pin': cut, 'big/gives': cut,
    'dam/breaks': play('backwash', 0, -5, -60, -60),
    'big/run': play('backwash', 0, 0, -5, -3),
    'big/swept': play('backwash', -5, -60, 0, -60),
    'big/bridge': cut, 'big/lookback': cut,
  },
  '10': {
    'trial/name': cut,
    'big/light': play('candle', -60, -60, -5, -60),
    'big/whistle': cut,
    'big/falls': play('list', 0, -60, -60, -3),
    'big/bridge': play('list', -3, -60, 0, -7),
    'big/sinks': play('list', -3, -3, 0, -8),
    'big/planks': play('list', -3, -60, -60, -60),
    'big/down': cut,
  },
  '02': {
    'big/groans': cut,
    'big/gives': play('trestle', 0, -2, -60, -60),
    'big/trestle': play('trestle', -3, 0, 0, -60),
    'big/hangs': play('trestle', -5, -60, -6, -60),
    'big/abyss': cut,
    'big/climb': play('handhold', 0, 0, -2, -60),
    'big/truck': play('handhold', -60, -4, -6, -3),
    'big/hand': play('handhold', -60, -60, -60, 0),
    'big/falls': cut, 'tower0/falls': cut, 'big/look': cut,
  },
  '03': {
    'supper/laid': cut, 'big/seat': cut, 'big/count': cut, 'big/knock': cut, 'big/terms': cut,
    'sign/lean': play('spoon', 0, -60, -2, -60),
    'big/roof': cut, 'big/through': cut, 'big/down': cut, 'big/look back': cut,
  },
  '05': {
    'big/listen': cut,
    'big/gives': play('airPocket', -3, -60, 0, -60),
    'big/slides': play('airPocket', -2, -3, -5, -60),
    'big/flood': play('airPocket', 0, -60, -5, -3),
    'big/out': play('airPocket', -60, -60, -5, -5),
    'big/below': cut, 'big/sinks': cut,
  },
  '08': {
    'big/king': cut, 'big/second': cut,
    'big/fall': play('stageFall', 0, -60, -60, -4),
    'big/cut': cut,
    'big/rise': play('understudy', -3, 0, 0, -60),
    'big/theirs': cut, 'big/mast': play('mastFall', 0, -5, -60, 0), 'big/grid': cut,
  },
  '09': {
    'nine/quiet': cut, 'big/splits': cut,
    'big/slides': play('eightBelow', -2, 0, -2, -4),
    'big/hangs and falls': cut,
  },
  '11': {
    'big/higher': play('kerb', 0, 0, -60, -3),
    'big/light': play('kerb', -4, -60, -60, -6),
    'big/leap': play('flight', 0, -60, 0, -60),
    'big/behind': cut, 'big/falls': cut, 'tower0/falls': cut, 'big/look': cut,
  },
  '12': {
    'big/nods': cut, 'big/beam': cut,
    'big/spark': play('keepPlace', -60, -60, -4, -60),
    'big/banner': play('keepPlace', -5, -60, -6, -60),
    'big/smoke': cut,
    'big/rows': play('keepPlace', -4, -60, -60, -60),
    'big/cane': cut, 'big/sheet': cut, 'big/bell': cut, 'big/pages': cut,
  },
  '13': {
    'big/street': cut, 'big/comes': cut,
    'big/rams': play('nearEnd', 0, -60, -60, -60),
    'big/across': play('nearEnd', -2, 0, -2, -3),
    'big/taut': play('nearEnd', -3, -60, -60, -60),
    'big/tips': play('trade', -2, 0, 0, -3),
    'big/falls': cut, 'big/look back': cut,
  },
  '14': {
    'big/hook': cut,
    'big/out': play('cables', -3, -60, -60, -60),
    'big/round': play('cables', -3, -60, -60, -2),
    'big/rope': play('cables', -9, -60, -60, -4),
    'big/street': play('cables', -6, -3, 0, -60),
    'big/in': cut, 'big/quiet': cut, 'big/rule': cut, 'big/end': cut,
  },
  '15': {
    'big/saddles': cut,
    'big/go': play('outGlass', 0, 0, -3, -60),
    'big/corner': play('outGlass', -2, 0, 0, -2),
    'big/wall': play('outGlass', 0, -2, -60, -2),
    'big/pool': play('outGlass', 0, -60, -60, -60),
    'big/sun': play('sunRun', 0, -60, 0, -60),
    'big/grass': play('sunRun', -3, 0, 0, -60),
    'big/free': cut,
  },
  '16': {
    'big/light': cut, 'big/goes': cut, 'big/silence': cut,
    'big/meet': play('breach', 0, -3, -60, -60),
    'big/crush': play('breach', 0, 0, -3, 0),
    'big/hand': cut,
    'big/hold': play('stand', 0, 0, 0, -3),
    'big/turns': play('turns', 0, 0, 0, 0),
    'tower0/falls': cut, 'big/look': cut,
  },
};

/** The burning mast has a piece of its own since 2027. A pack from before plays the one it shared with the other fall of 8. */
const before: Record<string, Spot> = { mastFall: play('stageFall', 0, -5, -60, 0) };
type Score = Record<string, readonly unknown[]> | undefined;

export function spotFor(mission: string, signal: string, music?: Score): Spot | null | undefined {
  const scene = spots[mission.slice(0, 2)];
  if (!scene) return;
  if (signal === 'big/over' || (mission.startsWith('14') && signal === 'big/loud')) return null;
  if (!Object.hasOwn(scene, signal)) return undefined;
  const spot = scene[signal];
  return music && !music[spot.cue]?.length ? before[spot.cue] ?? spot : spot;
}

export function scoreInstalled(mission: string, music: Score): boolean {
  const scene = spots[mission.slice(0, 2)];
  return !!scene && !!music && Object.values(scene).every(({ cue }) => !cue || !!(music[cue] ?? music[before[cue]?.cue])?.length);
}
