import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Hit } from './cues.ts';
import type { Scene } from './engine.ts';
import { FLAT, NOW, OPEN, URGENT } from './mixer.ts';
import { placeOf } from './siege.ts';
import { DETAIL } from './detail.ts';
import { mute, TOWN } from './told.ts';

/**
 * What a signal of one mission sounds like, where it happens, and what it ends. Looked up before the general table in cues.ts, because
 * two missions may use the same word for different things. `#` stands for a number in a name, `*` for whatever follows the first word.
 *
 * at: metres in the world, a prop or an area, `@piece+metres` for a piece of the moving ground, `~dog` for the nearest soldier of that kind, or one of the places that move with you: `ahead`, `above`, `below`, `behind`, `me`.
 * Null hits: meant to be seen, or to be silent. `cut` ends sounds that begin so, `hush` turns the world down for that long.
 * `bed` goes on for `for` seconds, or until an entry whose `ends` its name begins with; with `follows` it goes where the thing goes. `why`: the reason why something is silent.
 */
export interface Told { hits: Hit[] | null; at?: string | Vec3 | Record<string, string | Vec3>; cut?: string; hush?: number; bed?: Hit; for?: number; follows?: true; ends?: string; why?: string }
const DEAD = ANIMS.indexOf('death'), DOG = UNITS.indexOf('dog');
const BIG = OPEN | URGENT, HERE = FLAT | NOW;
const told = (at: Told['at'], ...hits: Hit[]): Told => ({ hits, at });

const WATER: Record<string, Record<string, Told>> = {
  ...TOWN,
  '05': {
    'turtles/up': told(undefined, ['splash.big', -16]), 'lesson/back': told(undefined, ['splash.big', -13]),
    'hall/bell': told('lobby', ['sig.bell.hall', 0, 0, BIG]), 'heron/#': told({ 0: 'heron1', 1: 'heron2', 2: 'heron3' }, ['falcon.wing', 3], ['crow', -8, 0.3, 0, 0.7]), 'steps/beside': told('steps', ['foot.wet', 20]), 'steps/stop': told('ahead', ['foot.wet', 24], ['foot.wet', 18, 0.24]),
    'booth/dark': told('shutter', ['lantern.snuff', 2]), 'booth/light': told('shutter', ['lantern.shutter', -4]), 'booth/looks': told('shutter', ['shelf.creak', -5]), 'booth/knock': told('shutter', ['knock', 2]), 'booth/gives': told('shutter', ['cloth.snap', -7], ['shelf.creak', -9]), 'booth/bolts': told('shutter', ['gear', 8]),
    'cup/pours': told('cup', ['drop.gutter', 6], ['drop.gutter', 4, 0.2], ['drop.gutter', 5, 0.35], ['drop.gutter', 4, 0.8]), 'cup/gives': told('cup', ['splash.big', -16]), 'cup/shared': told('cup', ['spoon', 5]), 'cup/drinks': mute('he drinks'), 'cup/answers': told('cup', ['drop.well', 3, 0.5]),
    'flock/hush': told('flock', ['crow', -6]), 'flock/warns': told('flock', ['crow', 4], ['crow', 3, 0.3], ['falcon.wing', 5]), 'flock/up': told('flock', ['crow', 6], ['falcon.wing', 8], ['crow', 5, 0.35], ['falcon.wing', 7, 0.2]), 'flock/fed': told('flock', ['falcon.wing', 0]),
    'line/knot': told('line', ['sig.rope.pull', -6]), 'line/taut': told('line', ['rope.strain', 2]), 'line/runs': told('line', ['rope.torn', 3], ['fly.rope', 4, 0.1]), 'line/up': told('line', ['sig.rope.pull', 0], ['splash.big', -14, 0.4]),
    'shore/alarm': told('lobby', ['bell.alarm', 4, 0, BIG]), 'boat/dead': told('key', ['engine.start', -8], ['gear', 0, 0.6]), 'hall/listen': { hits: [['crowd.gasp', -4], ['swept.water', -20, 0.5]], at: 'ballroom', hush: 2 }, 'key/taken': told('key', ['spoon', 6], ['chain', -6, 0.1]),
    // The roof, the floor, the lake. All of it round whoever stands in it.
    'glass/falls': told('above', ['sig.glass.roof', 4, 0, BIG | NOW]), 'room/slides': told('behind', ['sig.hall.tears', 5, 0, BIG | NOW], ['sig.deep.swell', 0, 0.8, OPEN]), 'room/splash': told('ahead', ['sig.water.windows', 5, 0, BIG | NOW], ['break.glass', 3, 0.2]),
    'room/roof': told('below', ['sig.water.drains', 2, 0, OPEN], ['hull.creak', 6, 0.6]), 'room/knocks/#': told('below', ['trunk.knock', 1, 0, OPEN], ['trunk.knock', 2, 0.42, OPEN], ['trunk.knock', -1, 0.84, OPEN]), 'deep/passes': told('ahead', ['sig.deep.swell', 6, 0, BIG]), 'room/leaves': told('below', ['sig.water.drains', 4, 0, OPEN], ['sig.deep.swell', 3, 0.6, OPEN], ['hull.creak', 8, 0.2]), 'room/gone': { hits: [['drop.well', 0, 2.5]], at: 'ahead', hush: 3 },
    'bell/#': told('bell#', ['sig.bell.#', 0, 0, BIG]), 'bell/hush/#': { hits: [['sig.bell.held', 4, 0, URGENT]], at: 'bell#', cut: 'sig.bell.#' }, 'bell/rings/#': told('pull#', ['sig.rope.pull', 2]), 'lake/begins': mute('the three bells announce themselves'), 'lake/listens': { hits: [['oar.far', 4]], at: 'ahead', hush: 1.5 }, 'lake/calls': told('ahead', ['trunk.knock', 4, 0, OPEN], ['trunk.knock', 4, 0.35, OPEN]), 'lake/settles': told('ahead', ['oar.far', 2]),
    'follower/lamp': told('follower', ['lantern.shutter', 2]), 'follower/out': told('follower', ['light.break', 3], ['splash.big', -10, 0.4]), 'follower/under': told('follower', ['splash.big', 0], ['sig.deep.swell', -4, 0.3, OPEN]),
    'boat/drifts': told('ahead', ['hull.creak', 6], ['drop.gutter', 6, 0.7]), 'coat/knock': told('coat', ['sig.bell.wool', 4]), 'coat/have': told('coat', ['cloth.snap', -8], ['sig.bell.wool', 0, 0.3]), 'coat/falls': told('coat', ['splash.big', 0]), 'coat/rings': told('coat', ['sig.bell.coat', 0, 0, BIG]), 'coat/given': told('ahead', ['cloth.snap', -5]), 'coat/back': told('ahead', ['cloth.snap', -5]), 'coat/taken/#': told('me', ['cloth.snap', -10, 0, HERE]), 'coat/off/#': told('me', ['cloth.snap', -10, 0, HERE]),
    'skipper/lands': told('skiff', ['tire.gravel', -5], ['foot.wet', 16, 0.5], ['foot.wet', 16, 0.75]), 'skipper/fetches': told('skiff', ['paddle', 2]), 'skipper/gone': told('skiff', ['paddle', 3], ['paddle', 1, 0.7]), 'skipper/gives': told('skiff', ['cloth.snap', -7]), 'skipper/flat': told('skiff', ['drop.gutter', 4, 0.5]),
    'turtles/down': told('ahead', ['splash.big', -14], ['splash.big', -15, 0.3], ['splash.big', -13, 0.55], ['splash.big', -6, 1]), 'lake/dark': { hits: [['sig.lamps.out', 6, 0, OPEN]], at: 'ahead', hush: 2.5 }, 'lake/lies/*': mute('he has gone under before and lies on the ground of the lake: whoever dives sees him, nothing there makes a sound'), 'sky/opens': told('below', ['sig.light.under', 4, 0, OPEN]), 'sky/closes': told('below', ['sig.light.under', -2, 0, OPEN, 0.75]),
    'hand/bell': told('ahead', ['sig.bell.hand', -12]), 'hand/rings': told('ahead', ['sig.bell.hand', 0, 0, URGENT]),
    'deep/takes': told('taken', ['sig.deep.takes', 5, 0, BIG]), 'deep/turns': told('below', ['sig.deep.swell', 0, 0, OPEN]), 'deep/loses': told('below', ['sig.deep.swell', -5, 0, OPEN, 0.8]), 'deep/bumps': told('below', ['sig.hull.bump', 7, 0, URGENT]), 'deep/hunts': mute('it makes no sound while it hunts, that is the rule of the lake'),
    'dive/down': told('me', ['splash.big', -4, 0, HERE]), 'dive/through': told('me', ['swept.water', -14, 0, HERE]), 'lesson/ring': told('ring', ['splash.big', -10]), 'lesson/over': told('ring', ['splash.big', -6], ['foot.water', 5, 0.5]), hood: told('hood', ['lantern.shutter', 3]), 'lamp/snuff': told('hood', ['lantern.snuff', 4]),
  },
  '06': {
    'student/leans': told(undefined, ['buzzer', 3, 0, BIG]), 'saint/eats': told(undefined, ['paper.flutter', -4]), 'saint/still': told(undefined, ['ball.far', -4]), 'father/goes': told(undefined, ['mail.move', 6]), 'father/turned': told(undefined, ['shield.clack', 2]), 'father/meets': { hits: null, hush: 1.5 },
    'names/on': told('floor', ['sig.pa.on', 4, 0, OPEN], ['pa.feedback', -10, 0.5, OPEN]), 'names/#': told('floor', ['sig.pa.name', 1, 0, OPEN]), 'names/right': mute('what they say is a line'), 'names/again': told('floor', ['sig.pa.name', 1, 0.2, OPEN]), 'names/true/#': mute('the names are lines'), 'names/book': told('register', ['book.fall', -6]),
    'host/early': told('yard', ['sig.horn.west', 2, 0, BIG], ['host.under', -2, 1.5, OPEN]), 'host/leaves': told('yard', ['host.under', 4, 0, OPEN], ['chant.far', 4, 0.5, OPEN]),
    'host/returns': told('yard', ['sig.horn.west', 4, 0, BIG], ['sig.horn.west', 5, 5.2, BIG], ['sig.horn.west', 6, 10.4, BIG], ['host.under', 4, 3, FLAT], ['stomp.above', 0, 12, OPEN]),
    'pen/nw': told('gateNW', ['sig.pen.opens', 5, 0, BIG]), 'pen/sw': told('gateSW', ['sig.pen.opens', 5, 0, BIG]), 'pen/ne': told('gateNE', ['sig.pen.opens', 5, 0, BIG]), 'pen/se': told('gateSE', ['sig.pen.opens', 5, 0, BIG]), 'pens/open': told('floor', ['crowd.murmur.small', 2, 0.3, OPEN]),
    'help/coach': told('gateNW', ['tell.whistle', 4, 0, OPEN], ['dog.growl', -4, 1.6]), 'help/nurse': told('gateSW', ['body.fall', 2]), 'help/janitor': told('gateSE', ['chain', 4], ['shell.brass', 8, 0.3]), 'help/student': told('floor', ['pa.feedback', 2, 0, OPEN], ['sig.pa.name', 3, 0.8, OPEN, 1.35]),
    'dogs/loose': told('northGate', ['door.blow', 6, 0, BIG], ['sig.claws', 7, 0.35, OPEN], ['dog.bark', 4, 0.5, OPEN], ['dog.bark', 3, 1.1, OPEN]), 'dogs/home': told('gateNE', ['sig.claws', 4], ['dog.growl', -8, 1.5]), 'front/locked': told('front', ['sig.door.chained', 6, 0, BIG]),
    'dock/ram': told('dock', ['ram.hit', 5, 0, OPEN], ['rubble.trickle', -4, 0.3]), 'dock/breaks': told('dock', ['ram.hit', 6, 0, OPEN], ['break.wood', 7, 0.04, OPEN], ['break.wood', 5, 0.25, OPEN]),
    'cable/near': mute('the shot is heard as a shot, and the cable as board/cable'), 'cable/far': mute('the shot is heard as a shot, and the cable as board/tears'), 'board/brake': told('above', ['sig.board.brake', 5, 0, BIG | NOW]), 'board/cable': told('above', ['sig.board.cable', 6, 0, BIG | NOW]), 'board/tears': told('above', ['sig.board.cable', 6, 0, BIG | NOW], ['tower.groan', 3, 0.35, OPEN]), 'board/falls': told('above', ['sig.board.jerk', 6, 0, BIG | NOW]), 'board/swings': told('above', ['mast.creak', 6, 0, OPEN]), 'board/runs': told('above', ['sig.board.runs', 5, 0, BIG | NOW]), 'board/hits': told('dock', ['sig.board.hits', 7, 0, BIG | NOW]),
    'board/lies': told('dock', ['mast.creak', 6, 0.6, OPEN], ['tower.groan', 2, 2.2, OPEN], ['rubble.trickle', 0, 0.2]), 'seats/shut': told('seats', ['sig.seats.shut', 6, 0, BIG]), 'seats/out': told('seats', ['sig.seats.out', 6, 0, BIG]), 'court/quiet': mute('nothing, and one hears that'),
    'strahan/dark': told('floor', ['light.clunk', 7, 0, OPEN], ['light.clunk', 6, 0.6, OPEN], ['light.clunk', 6, 1.2, OPEN], ['light.clunk', 7, 1.8, OPEN]), 'strahan/power': told('floor', ['sig.lamps.hum', 5, 0, OPEN]), 'clock/run': told('floor', ['light.clunk', 0, 0, OPEN]),
    // First the hinge, then feet, then the light. Behind each of them other people.
    'door/#': told({ 0: 'lobby', 1: 'northGate', 2: 'weights' }, ['sig.door.dark', 6, 0, BIG], ['foot.concrete', 8, 1.1, OPEN], ['foot.concrete', 8, 1.35, OPEN], ['foot.concrete', 7, 1.6, OPEN], ['fire.catch', 0, 2, OPEN]),
    'end/south': told('endSouth', ['tell.chain', 6, 0, OPEN], ['tell.chain', 5, 1.3, OPEN], ['chain', 3, 2.4, OPEN]), 'end/north': told('endNorth', ['shield.clack', 4, 0, OPEN], ['shield.clack', 5, 0.7, OPEN], ['shield.clack', 4, 1.3, OPEN], ['shield.clack', 6, 2.1, OPEN]),
    'breaker/on': told('breaker', ['sig.lamps.hum', 7, 0, BIG]), 'breaker/off': told('breaker', ['light.clunk', 6, 0, BIG]), 'buzzer/on': told('buzzer', ['buzzer', 2, 0, OPEN]), 'buzzer/zero': told('above', ['buzzer', 5, 0, BIG]), 'front/open': told('front', ['shutter', 0]), 'front/coats': told('front', ['cloth.snap', -7]),
    'laces/bow': told('gateNW', ['rope.tug', 2]), 'laces/open': told('gateNW', ['foot.wood', 14]), 'laces/falls': told('gateNW', ['body.fall', 3]), 'laces/up': mute('a foot on a rail'), 'laces/count': mute('fourteen steps are heard as steps'), 'mill/mile': told('belt', ['spoon', 8, 0, 0, 0.7]), 'mill/arrived': told('belt', ['gear', 6]), 'mill/slows': mute('the verse is a line'), 'mill/verse': mute('the verse is a line'), 'mill/empty': mute('the belt sounds as before'),
    'saint/speaks': mute('what he says is a line'), 'saint/bread': told('saint', ['cloth.snap', -9]), 'saint/bolts': told('saint', ['ball.far', 4]), 'father/writes': told('coat', ['quill', 2]), 'father/gives': told('coat', ['page', 2]), 'ring/found': told('ringBox', ['spoon', 4, 0, 0, 1.6]),
    'ball/in': told('ball', ['cloth.snap', -9, 0, 0, 1.5]), 'ball/rim': told('ball', ['ball.far', 6], ['mast.creak', 0, 0.05]), 'ball/helmet': told('ball', ['drop.helmet', 6]), 'ball/goes': mute('it is in the air'), 'ball/misses': mute('it is in the air, and lands as a ball'), 'ball/game': mute('a count'),
    'hound/hears': told('leash', ['chain', -4]), 'hound/scratches': told('leash', ['sig.claws', -8]), 'hound/free': told('leash', ['sig.claws', 2]), 'hound/up': told('leash', ['sig.claws', 0]), 'hound/growls': told('ahead', ['dog.growl', 2]),
    'horn/toot': told('horn', ['horn.pilgrims', -6, 0, 0, 0.8]), 'horn/answer': told('yard', ['horn.pilgrims', -4, 0, OPEN, 0.78], ['crowd.murmur.large', 0, 1.4, OPEN]), 'horn/hangs': told('horn', ['gear', 0]), 'horn/have': told('horn', ['gear', 2]), 'horn/have2': told('horn2', ['gear', 2]), 'horn/looks': mute('he looks'),
    'phones/lights/#': told('phones', ['film.buzz', 8]), 'phones/have': told('phones', ['pocket.phone', 4]), 'phones/covers': mute('a helmet over a light'), 'phones/answers': told('phones', ['film.take', 2]),
  },
  '07': {
    'life/ford/up#': told(undefined, ['mail.move', 4], ['splash.big', -14, 0.7]), 'life/ford/out': told(undefined, ['splash.big', -10]), 'life/ford/over': told(undefined, ['drop.shield', 3], ['blade.draw', 2, 0.5]), 'life/vest/#': told(undefined, ['cloth.snap', -5]), 'life/vests/over': told(undefined, ['blade.draw', 5], ['blade.draw', 3, 0.4]),
    'life/stuck/down': told(undefined, ['imp.mud', 6], ['imp.mud', 5, 0.2]), 'life/table/left': told(undefined, ['imp.wood', -1]), 'life/table/right': told(undefined, ['imp.wood', -1]), 'life/table/middle': told(undefined, ['imp.wood', -4], ['splash.big', -10, 0.15]), 'life/table/again': told(undefined, ['imp.wood', -3], ['imp.wood', -3, 0.5]),
    'life/leavers/away': told(undefined, ['drop.shield', 3], ['drop.weapon', 3, 0.1]), 'life/lit/#': told(undefined, ['candle', 3]), 'life/rice/#': told(undefined, ['imp.mud', 4]),
    // Each flash is conditional. Time the thunder from the actual event, never a timer started at the dam.
    'storm/strikes/0': told('behind', ['thunder.close', -7, 0.55, FLAT | NOW]),
    'storm/strikes/1': told('behind', ['thunder.close', -5, 0.35, FLAT | NOW]),
    'storm/strikes/2': told('behind', ['thunder.close', -3, 0.12, FLAT | NOW]),
    'storm/last': told('ahead', ['thunder.far', -5, 1.6, FLAT | NOW], ['strike.shout', -10, 0.5, OPEN, 0.9], ['strike.shout', -14, 1.62, OPEN, 1.08], ['strike.shout', -12, 2.91, OPEN, 0.96]),
    'storm/gutters': told('ahead', ['splash.big', -12]), 'drum/beat': mute('the drum of the mass sounds on this very tick (mass.ts)'), 'bed/crush': told('ahead', ['mass.groan', 0]), 'bed/breaks': told('ahead', ['drop.shield', 12, 0, OPEN], ['crowd.break', 3, 0.1, OPEN], ['drop.shield', 10, 0.3]), 'bed/near': told('foot', ['crowd.gasp', 0]),
    'wedge/out': told('wedge', ['sig.wedge.out', 6, 0, BIG]), 'dam/jet0': told('wedge0', ['sig.jet.bursts', 5, 0, OPEN]), 'dam/jet1': told('wedge1', ['sig.jet.bursts', 5, 0, OPEN]), 'dam/jet2': told('pin', ['sig.jet.bursts', 7, 0, OPEN], ['dam.break', -6, 0.5, OPEN]), 'dam/mended0': told('wedge0', ['sig.wedge.in', 6, 0, OPEN]), 'dam/mended1': told('wedge1', ['sig.wedge.in', 6, 0, OPEN]),
    'dam/lets': told('pin', ['torrent', 4, 0, OPEN]), 'dam/breaks': told('pin', ['dam.break', 7, 0, BIG], ['collapse.fall', 5, 0.3, OPEN], ['sig.bridge.breaks', 3, 0.1, OPEN]),
    'crew/runs': told('crown', ['sig.crew.runs', 5, 0, BIG]), 'pin/bare': told('pin', ['sig.pin.bare', 6, 0, URGENT]),
    // Out, and for a second and a half nothing happens. That has to be heard.
    'pin/out': { hits: [['sig.pin.out', 7, 0, BIG]], at: 'pin', hush: -1.5 }, 'bed/turns': told('foot', ['sig.bed.turns', 6, 0, BIG]), 'wave/birds': told('above', ['crow', 6, 0, OPEN], ['falcon.wing', 8, 0.1], ['crow', 5, 0.3, OPEN], ['crow', 4, 0.7, OPEN], ['falcon.wing', 6, 0.9]),
    'wave/front': told('behind', ['sig.wave.front', 5, 0, BIG]), 'wave/hits': told('behind', ['sig.wave.hits', 6, 0, BIG]), 'wave/takes': told('me', ['sig.wave.takes', 2, 0, HERE]), 'wave/after': mute('the river is heard as a river'),
    'mast/falls': told('ahead', ['sig.mast.falls', 6, 0, BIG]), 'bridge/struck': told('upperBridge', ['sig.bridge.struck', 6, 0, BIG]), 'bridge/breaks': told('below', ['sig.bridge.breaks', 6, 0, BIG | NOW]), 'hand/ramp': told('ahead', ['sig.hand.wrist', 6, 0, URGENT], ['hand.clasp', 4, 0.05]),
    'rope/bank': mute('a state for later missions'), 'storm/eases': mute('the rain is heard to thin'), 'moment/lookback': mute('a look back'), dam: mute('a state'),
    'life/rope': told('life/rope', ['sig.rope.pull', 0]), 'life/saw': told('wedge0', ['shelf.creak', -4]), 'life/bucket': told('life/bucket', ['splash.big', -14]), 'life/boat': told('life/boat', ['drop.gutter', 0]), 'life/stuck/free': told('life/rope', ['sig.wedge.in', -10]), 'life/table/pour': told('ahead', ['splash.big', -16]),
    'life/table/over': told('ahead', ['shelf.fall', 0]), 'life/crushed/#': told('life/boat', ['pocket.bottle', 6]), 'life/ford/over#': told('life/shield', ['drop.shield', 4]), 'life/ford/lost': mute('he sits down'),
  },
  // On a car most of it comes through the roof, close and dull. Beside it goes past.
  '11': {
    'cooler/up': told('cooler', ['car.body', 4], ['pocket.bottle', 4, 0.15], ['glass.fall', -10, 0.2]), 'engine/starts': told('me', ['engine.start', -4, 0, HERE]), 'crew/up': told('crew', ['mail.move', 20], ['mail.move', 19, 0.2], ['foot.concrete', 16, 0.1], ['foot.concrete', 16, 0.35], ['foot.concrete', 16, 0.5]),
    'crew/drives': told('crew', ['car.door', 4], ['car.door', 3, 0.35], ['gear', 5, 0.7], ['tire.skid', 6, 1, OPEN], ['engine.start', 3, 0.5]), 'crew/ducks': told('ahead', ['strike.shout', 3, 0.1]), 'crew/aims': told('ahead', ['crossbow.wind', 6, 0, URGENT]), 'crew/lifts': told('ahead', ['strike.shout', 5, 0, URGENT], ['warn.porter', 4, 0.1, URGENT]),
    'crew/hits': told('ahead', ['break.wood', 7, 0, NOW], ['splash.big', 5, 0.03], ['car.hit', 6, 0, NOW]), 'crew/misses': told('behind', ['break.wood', 2], ['splash.big', -2, 0.05], ['trunk.knock', 2, 0.4]), leap: told('me', ['kick.swing', 0, 0, HERE], ['car.body', 2, 0.35, HERE], ['car.door', -4, 0.7, HERE]), 'truck/ours': told('me', ['car.door', -2, 0, HERE], ['body.fall', 0, 0.3, HERE]),
    'riders/horn': told('behind', ['horn.orsola', 2, 0, BIG], ['horse.herd.far', 4, 1, OPEN]), 'riders/stands': told('ahead', ['horse.harness', 4], ['tell.held', 8, 0.2, URGENT]), 'riders/reaches': told('ahead', ['horse.snort', 4], ['tell.held', 8, 0.2, URGENT], ['rope.tug', 6, 0.5]),
    'riders/misses': told('behind', ['kick.swing', 4], ['horse.snort', 2, 0.3]), 'riders/falls': told('behind', ['horse.scream', 0], ['plate.fall', 4, 0.2], ['body.slam', 5, 0.25]), 'bed/lands': told('behind', ['car.body', 7, 0, URGENT], ['car.body', 5, 0.09]), 'bed/sways': told('behind', ['car.body', 2], ['grab.metal', 6, 0.15]), 'bed/steps': told('behind', ['car.body', 5, 0, URGENT], ['car.body', 3, 0.16]), 'bed/raises': told('behind', ['tell.heavy', 6, 0, URGENT]),
    'bed/falls': told('behind', ['strike.shout', 3], ['body.slam', 4, 0.45]), 'spear/breaks': told('ahead', ['break.wood', 6, 0, NOW], ['car.hit', 7, 0, NOW]), 'trunk/knock': told('ahead', ['knock', 3], ['knock', 3, 0.25], ['knock', 3, 0.5], ['knock', 5, 1.5], ['knock', 6, 1.68], ['knock', 6, 1.86]), 'trunk/opens': told('ahead', ['shelf.creak', 4], ['break.wood', -8, 0.1]),
    'guest/taken': told('ahead', ['horse.snort', 3], ['cloth.snap', 2]), 'guest/reaches': told('ahead', ['cloth.snap', 0]), 'guest/falls': told('ahead', ['body.slam', 4], ['plate.fall', 2, 0.1]), 'guest/back': told('behind', ['car.body', 0], ['knock', 2, 0.8], ['knock', 2, 1.05]), 'lift/horn': told('ahead', ['car.horn', 3, 0, OPEN]),
    'wagon/breaks': told('ahead', ['break.wood', 8, 0, NOW], ['car.hit', 5, 0, NOW], ['break.wood', 5, 0.15], ['cart.roll', -4, 0.6]), 'wall/drum': told('wall', ['drum.stroke.strong', 6, 0, BIG], ['drum.stroke.strong', 6, 1.2, BIG], ['drum.stroke.strong', 6, 2.4, BIG]), 'wall/breaks': told('wall', ['chain', 8, 0, OPEN], ['break.wood', 7, 0.1, OPEN], ['break.metal', 5, 0.05, OPEN]),
    'rival/horn': told('behind', ['car.horn', 4, 0, OPEN], ['car.horn', 4, 0.9, OPEN]), 'rival/out': told('behind', ['tire.skid', 3], ['car.crash', 2, 1.4, OPEN]), 'car/home': told('me', ['engine.tick', 6, 0.8, HERE], ['engine.tick', 5, 1.7, HERE], ['engine.tick', 4, 3.1, HERE], ['shelf.creak', -4, 2.2]),
    'truck/knock/#': mute('truck/scrapes says it'), 'truck/spills': told('behind', ['break.wood', 5, 0.7, NOW], ['splash.big', 0, 0.75]), 'truck/scrapes': told('me', ['car.hit', 5, 0, HERE], ['car.body', 4, 0.05, HERE], ['tire.skid', 1, 0.2]),
    'garage/in': told('me', ['tire.skid', 4, 0, HERE], ['gear', 2, 0.6, HERE]), 'garage/shouts': told('ahead', ['strike.shout', 5, 0, URGENT], ['mail.move', 16, 0.1]), 'garage/leap': told('me', ['gear', 5, 0, HERE], ['car.body', 2, 0.5, HERE]),
    'garage/lip': told('me', ['break.wood', 6, 0, HERE], ['kick.swing', 5, 0.1, HERE]), 'garage/lands': { hits: [['car.crash', 5, 0, HERE], ['car.body', 7, 0.05, HERE], ['tire.skid', 6, 0.3, HERE]], at: 'me', hush: -3 }, 'garage/falls': told('ahead', ['collapse.fall', 5, 1.7, OPEN], ['collapse.settle', 4, 3.6, OPEN]), 'garage/over': told('me', ['engine.tick', 5, 0.4, HERE], ['engine.tick', 4, 1.6, HERE]),
    'cask/#/gone': mute('the author wants none'), 'wagon/#/gone': mute('the author wants none'), 'gold/light': mute('the author wants none'), 'car/starter': told('me', ['engine.start', -7, 0, HERE], ['gear', -4, 0.7, HERE]),
  },
};

export const TOLD: Record<string, Record<string, Told>> = Object.fromEntries(Object.keys(WATER).map((m) => [m, { ...WATER[m], ...DETAIL[m] }]));

/** The entry for a name, and what `#` was. */
export function toldAs(mission: string, name: string): { told: Told; part: string } | undefined {
  const table = TOLD[mission.slice(0, 2)]; if (!table) return undefined;
  if (table[name]) return { told: table[name], part: '' };
  // The number may stand at the end of a word, at the end of the name, or in the middle of it.
  const n = name.match(/\d+/)?.[0], key = n && name.replace(/\d+/, '#'); if (key && table[key]) return { told: table[key], part: n };
  // `volley/line`, `cue/storm/2`, `now/dome`: whatever comes after the first words. A single word with a number after it only if it is silent.
  for (let k = name.lastIndexOf('/'); k > 0; k = name.lastIndexOf('/', k - 1)) { const as = table[name.slice(0, k) + '/*']; if (as && (!n || !as.hits || name.indexOf('/') < k)) return { told: as, part: '' }; }
  return undefined;
}
/** Where one of these happens. */
export function spot(scene: Scene, { at }: Told, part: string, name: string): Vec3 {
  const { ctx, mixer, cues } = scene, e = mixer.ear, one = at && typeof at === 'object' && !Array.isArray(at) ? (at as Record<string, string | Vec3>)[part] : (at as string | Vec3 | undefined);
  if (Array.isArray(one)) return one as Vec3;
  const key = (one as string | undefined)?.replace('#', part);
  switch (key) {
    case 'ahead': return [e.x + e.fx * 9, e.y, e.z + e.fz * 9];
    case 'behind': return [e.x - e.fx * 11, e.y, e.z - e.fz * 11];
    case 'above': return [e.x + e.fx * 5, e.y + 9, e.z + e.fz * 5];
    case 'below': return [e.x + e.fx * 3, e.y - 6, e.z + e.fz * 3];
    case 'me': return [e.x, e.y, e.z];
  }
  // A piece of the moving ground, and how far up.
  if (key?.startsWith('@')) { const [id, up] = key.slice(1).split('+'); return placeOf(scene, id, Number(up ?? 0)) ?? cues.where(name); }
  // A car, by its number: from its side, and near enough to be heard however far off it is.
  if (key?.startsWith('%')) {
    const car = ctx.snapshot?.vehicles.find((v) => v.id === Number(key.slice(1)))?.position; if (!car) return cues.where(name);
    const dx = car[0] - e.x, dz = car[2] - e.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, 18); return [e.x + (dx / d) * r, d > r ? e.y : car[1] + 1, e.z + (dz / d) * r];
  }
  // Somebody of theirs who moves about: whoever of that kind is nearest and stands.
  if (key?.startsWith('~')) {
    const s = ctx.snapshot?.soldiers, unit = UNITS.indexOf(key.slice(1) as (typeof UNITS)[number]); let who = -1, d = 80; for (let i = 0; i < (s?.count ?? 0); i++) if (s!.unit[i] === unit && s!.anim[i] !== DEAD) { const q = mixer.distance(s!.x[i], s!.y[i], s!.z[i]); if (q < d) { d = q; who = i; } }
    return who < 0 ? cues.where(name) : [s!.x[who], s!.y[who] + (unit === DOG ? 0.6 : 1.5), s!.z[who]];
  }
  if (key) {
    const props = ctx.snapshot?.props, prop = props?.find((p) => p.id === key); if (prop) return prop.position;
    const area = ctx.level?.mission.areas[key]; if (area) return area.center;
    // Two wedges and one signal: the one that has just gone, and that is the nearer one.
    let best: Vec3 | null = null, d = Infinity; for (const p of props ?? []) if (p.id.startsWith(key)) { const q = mixer.distance(...p.position) + (p.active ? 1e4 : 0); if (q < d) { d = q; best = p.position; } }
    if (best) return best;
  }
  return cues.where(name);
}
