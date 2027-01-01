// Short, reproducible logic fixtures. Supply the journey, combat results and elapsed
// time, as the logic audits do. Leave the actual mission's actions and conditions in
// charge of the world. Never use startAt or settle to produce a reference state.
import type { Vec3 } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import { actTick, enterAct } from '../../src/sim/acts.ts';
import { walk } from '../../content/missions/05-still-water/places.ts';
import { waitsFor } from '../../src/lab/adapter.ts';
import { beginPieces } from '../../src/sim/heave.ts';
import { exit } from '../../src/sim/vehicles.ts';

interface Finish {
  at?: string | Vec3;
  use?: string;
  past?: string;
  values?: Record<string, number>;
  car?: string;
}

// Named by the act being completed, not the one under test. These are inputs
// for the comparison, never a list of allowed destinations.
const route: Record<string, Record<string, Finish>> = {
  '01': {
    home: { at: 'hedge', values: { 'home/left': 2 } },
    run: { at: 'hall' },
    armed: { use: 'leads', at: 'hood' },
    truck: { use: 'cables', at: 'hood' },
    drive: { at: 'deck', car: 'truck' },
  },
  '02': {
    line: { at: 'west' },
    strip: { at: 'bar', use: 'bar', past: 'freed harold/out' },
    ines: { at: 'bar', past: 'ines/open ines/home' },
    batteries: { past: 'ready' },
    fare: { past: 'fare/over' },
    gate: { past: 'gate/down' },
    stall: { past: 'stall/over' },
    out: { at: 'court' },
  },
  '03': {
    among: { at: 'hall' },
    kitchen: { past: 'rude' },
    supper: { past: 'truce/end risen' },
    house: { past: 'cook/out' },
    keys: { past: 'keys/have party/gone' },
    lane: { past: 'van/go' },
    ride: { past: 'wash/near' },
    wash: { past: 'wash/clear' },
    hide: { past: 'hide/over' },
  },
  '04': {
    Below: { use: 'bars', past: 'gate broken' },
    'The bowl': { past: 'burns midnight' },
    'The tower': { past: 'leaving' },
    Out: { at: 'southOut', past: 'outsideSince' },
  },
  '05': {
    shore: { at: 'hotel' },
    coats: { use: 'door', past: 'door/open' },
    hall: { at: 'slip', use: 'stone' },
    lake: { use: 'bell0 bell1 bell2', past: 'still/0 still/1 still/2' },
    sky: { past: 'turned' },
    house: { past: 'house/current', at: walk(1).at },
    reeds: { at: 'landing' },
    far: { past: 'say/cable' },
    ride: { past: 'cable/home' },
    call: { past: 'call/home' },
  },
  '06': {
    yard: { past: 'horn/blown', use: 'horn' },
    doors: { at: 'floor' },
    keys: { past: 'keys/have' },
    pens: { use: 'cell/NW cell/SW cell/NE cell/SE' },
    out: { past: 'out/opens', use: 'gateBar' },
    missing: { past: 'one/runs' },
    ready: { past: 'ready/all' },
    board: { past: 'board/lies' },
    dark: { use: 'buzzer' },
    zero: { past: 'zero/click' },
    roof: { use: 'splice' },
  },
  '07': {
    rain: { at: 'edge' },
    bed: { at: 'crown' },
    dam: { past: 'dam/loose', use: 'wedge0 wedge1 wedge2' },
    drum: { use: 'bigDrum', past: 'drum/done' },
    water: { past: 'dam/breaks wave/over' },
    tide: { past: 'lake/boat' },
    lake: { past: 'lake/step', use: 'save/table save/rice save/post' },
    horse: { past: 'lake/bus', use: 'save/roof save/drum save/horse' },
    drift: { past: 'lake/over' },
  },
  '08': {
    queue: { at: 'theatre' },
    wardrobe: { at: 'dockWest', use: 'coat/coats', past: 'cast/coats', values: { 'wears/0': 1 } },
    call: { at: 'apron', past: 'call/done' },
    play: { past: 'off/0 off/1 off/2 off/3' },
    storm: { past: 'storm/done' },
    wood: { past: 'wood/done' },
    battle: { past: 'battle/done' },
    swords: { past: 'swords/done' },
    herald: { values: { 'boss/herald/end': 0 } },
    bridge: { at: 'busStop', past: 'bus/wait' },
  },
  '09': {
    roof: { use: 'radio mast answer', past: 'radio/answered' },
    knocking: { at: 'door', past: 'door/heard' },
    door: { past: 'guard/found' },
    down: { at: 'leans' },
    cloth: { past: 'stairs/gone' },
    lift: { past: 'lift/down' },
    ward: { past: 'ward/moved', use: 'lamp' },
    saws: { past: 'two/seen two/stands' },
    last: { past: 'last/home' },
    // Walk away from the van into the car park. Getting clear can
    // finish out before the next movement command.
    drive: { at: 'clear', past: 'drive/left' },
    out: { at: 'clear', past: 'outside out/clear' },
  },
  '10': {
    market: { past: 'heard/rope' },
    place: { at: [-184, -25, 705] },
    shot: { use: 'awning', values: { how: 1 } },
    houses: { at: [-154.9, -21.49, 661.5], past: 'hers/lit' },
    list: { past: 'free/0' },
    two: { past: 'free/1' },
    one: { past: 'free/2' },
    wire: { values: { wires: 1680 } },
    drag: { use: 'generator' },
    power: { past: 'pull', values: { pulls: 3 } },
    star: { past: 'mo/done' },
    court: { past: 'opened', values: {captain: 5} },
  },
  '11': {
    load: { at: 'bonnet', use: 'cooler bonnet', past: 'engine stolen' },
    chase: { at: 'garage' },
    run: { at: 'before', car: 'truck', past: 'lid' },
    wagons: { past: 'camp/open' },
    bed: { car: 'guest', past: 'hers/in' },
    ride: { car: 'guest', past: 'hers/yours' },
    gold: { at: 'porch', car: 'guest' },
  },
  '12': {
    candles: { at: 'lobby' },
    quiet: { at: 'fifthSouth' },
    dark: { use: 'list', past: 'list' },
    door: { at: 'bench', use: 'exit', past: 'within pushed door/open outside' },
  },
  '13': {
    rain: { at: 'bus' },
    queue: { past: 'in/ballroom in/jackson in/deck' },
    out: { at: 'drive', car: 'coach' },
  },
  '14': {
    forge: { past: 'boiler/burst' },
    store: { past: 'store/gone' },
    gun: { past: 'gun/hits' },
    learned: { at: 'inside' },
  },
  '15': {
    stable: { at: 'courts' },
    ready: { use: 'saddles' },
    stampede: { past: 'herd/go' },
    ride: { at: 'centre' },
    field: { at: 'centre', past: 'pass/over' },
    duel: { past: 'duel/won' },
    officers: { past: 'banner/down' },
    ridge: { at: 'ridge' },
  },
  '16': {
    wall: { past: 'last', at: 'rampart' },
    breach: { at: 'field1' },
    quad: { past: 'stockade', at: 'behind' },
    hill: { at: 'westDoor' },
    king: { past: 'sky2' },
  },
};

export function through(g: Game, entry: (assisted: string[]) => void) {
  const acts = g.mission.acts!, plan = route[g.mission.id.slice(0, 2)], assisted: string[] = [];
  for (const [i, act] of acts.entries()) {
    const { s, runtime: c } = g, p = s.players[0];
    if (s.step !== i) throw Error('wrong act ' + c.id);
    entry([...assisted]);
    // The game's beats get the first step, and see the same initial state as a player.
    s.time++;
    actTick(g);
    if (s.step !== i) {
      if (s.step === i + 1) continue;
      assisted.push(act.id);
      enterAct(g, i+1, true);
      continue;
    }
    if (i === acts.length - 1) break;
    const f = plan[act.id] ?? {};
    const to = f.at ? g.point(f.at) : waitsFor(g)?.at ?? s.objective?.target;
    const car = f.car === 'guest' ? s.vehicles[s.counters['her/car']] : f.car && c.vehicle(f.car);
    if (p.vehicle !== null && (!car || car.id !== p.vehicle)) exit(g, p);
    if (to) {
      p.position = [...to];
      // As in tests/missions/tower.ts, supplying an entire staircase in one
      // step must not be seen as a free fall from the storey above it.
      if (plan === route['09']) delete s.counters['air/' + p.id];
    }
    if (car) {
      car.speed = 0;
      car.position = [...p.position];
      if (!car.occupants.includes(p.id)) car.occupants.push(p.id);
      p.vehicle = car.id;
      if (plan === route['11']) Object.assign(s.counters, { her: 1, 'her/car': car.id });
    }
    for (const id of f.use?.split(' ') ?? []) {
      const k = s.props.findIndex(q => q.id === id);
      if (k >= 0) c.activate(k);
    }
    for (const key of f.past?.split(' ') ?? []) s.counters[key] = s.time;
    Object.assign(s.counters, f.values);
    if (act.big && s.acts.big) {
      for (const step of act.big.steps) if (!step.onlyDrawn) c.run(step.actions);
      Object.assign(s.acts.big, { step: act.big.steps.length - 1, over: true });
    }
    s.time += 30 * 180;
    // The course takes the pickup in the garage. Without this step the
    // vehicle is still tagged as scenery when the guest needs the trunk.
    if (g.world.course?.def.pieces?.some(piece => piece.vehicle)) beginPieces(g);
    // Some acts move on by a signal, others by done. An unmodelled gate
    // is never evidence that an entry can be recovered.
    actTick(g);
    if (s.step !== i+1) {
      assisted.push(act.id);
      enterAct(g, i+1, true);
    }
  }
}
