import type { SimEvent, Vec3 } from '../../shared/types.ts';
import type { Speech } from '../stage/lines.ts';
import type { Scene } from './engine.ts';
import { chaseCar } from '../core/chase-car.ts';
import { expireCaption } from '../core/voices.ts';
import { shouted } from '../core/turns.ts';
import { FAR, FLAT, NOW, OPEN, URGENT } from './mixer.ts';
import { spot, toldAs } from './signals.ts';
import { Directions, directions } from './directions.ts';
import { slug } from './words.ts';

/** Sound, trim, seconds to wait, flags, speed. */
export type Hit = [id: string, db?: number, wait?: number, flags?: number, rate?: number];
const DUCT = OPEN | NOW;

/** What a staged moment sounds like. The first rule that matches the signal wins. See content/missions/SIGNALS.md. */
const RULES: [RegExp, ...Hit[]][] = [
  // What men of the director are busy with (src/sim/jobs.ts), from the place where they do it: there is time to go and stop them. `stopped` and `gone` are heard as the fight, or as nothing.
  [/^goal\/burn\/work/, ['spark', 4, 0, OPEN], ['spark', 5, 0.5, OPEN], ['torch.flutter', 4, 1.1, OPEN]], [/^goal\/burn\/done/, ['fire.catch', 5, 0, OPEN]], [/^goal\/steal\/work/, ['gear', 6], ['pocket.bottle', 2, 0.4], ['coins', 0, 0.9]], [/^goal\/steal\/done/, ['cloth.snap', 0], ['coins', 3, 0.1]],
  [/^goal\/free\/work/, ['chain', 6, 0, OPEN], ['gear', 9, 0.7], ['chain', 5, 1.2, OPEN]], [/^goal\/free\/done/, ['chain', 7, 0, OPEN], ['shelf.creak', 6, 0.2], ['crowd.roar', -10, 0.7, OPEN]], [/^goal\/door\/work/, ['ram.hit', 3, 0, OPEN], ['ram.hit', 4, 2.3, OPEN], ['ram.hit', 5, 4.6, OPEN]], [/^goal\/door\/done/, ['door.break', 6, 0, OPEN]],
  // What the stage hears in its own small moments
  [/^march\/halt/, ['shield.clack', 6, 0, OPEN], ['shield.clack', 4, 0.06, OPEN], ['brace.wall', 6, 0.03, OPEN]], [/^power\/dip/, ['light.clunk', 0], ['spark', -8, 0.05]], [/^bus\/horn/, ['car.horn', 3, 0, OPEN], ['car.horn', 3, 1.3, OPEN]],
  // 1
  [/^stone\/window/, ['break.glass', 3], ['break.drywall', 2, 0.06], ['boulder.pass', -6], ['rubble.trickle', 0, 0.7]],
  [/^door$|door\/wedge|door\/brace/, ['shelf.creak', 2], ['shove', 0, 0.2]], [/door\/free/, ['break.wood', -5], ['car.door', -8, 0.1]],
  [/^neighbours\/window/, ['blade.swing', -8], ['shield.clack', -10, 0.3]],
  [/^ladder\/rail\/topple|^ladder\/fall/, ['ladder.set', 4], ['break.wood', -4, 0.7]], [/^ladder\/rail|garage\/ladders|ladder\/\d\/enable/, ['hook.bite', 3], ['ladder.set', 0, 0.2]], [/^unhook|ladder\/\d\/disable/, ['hook.bite', 0]],
  [/^car\/alarm/, ['alarm.car', 0]], [/^car\/(flash|trapped)/, ['car.hit', -8]], [/^belt\/|^car\/cut|^cutBand|^horse\/cut|^rope\/cut/, ['knife.stab', -3], ['gear', -5, 0.2]],
  [/^car\/(smoke|steam|lost)|^hood\/steam|^cooler\/frost|^vent\/rush/, ['steam', 0]],
  [/^clubhouse\/|^clinic\/|glass\/fog|glass\/print/, ['car.door', -12]],
  // 2
  [/^siren\/(stuck|approach|reverse)/, ['siren', -4]], [/^siren\/through/, ['siren', 0]], [/^glass\/pry/, ['break.metal', -8]], [/^glass\/give/, ['break.glass', 0]],
  [/^bolts\/(bonnet|pier)/, ['bolt.pass', 2], ['arrow.stone', 3, 0.05], ['ricochet', 0, 0.06]], [/^bolts\/brace/, ['crossbow.wind', 4, 0, URGENT]],
  [/^axlePin|^wheel-stop|^breakerPin|^cooler\/unpin/, ['gear', 2]], [/^ditch\/|^garage\/(flood|surge|trickle)/, ['splash.big', -6]], [/^tow\/|^winch|^garage\/(winch|cable)|^rope\/tight|^line\/slip|^boat\/knot/, ['hook.bite', -3], ['gear', -2, 0.3]],
  [/^battery\/|^engine\/choke|^motor\/(miss|choke)/, ['engine.start', -3]], [/^engine\/(catch|lights)|^motor\/start/, ['engine.start', 2]], [/^motor\/dead/, ['gear', -4]],
  [/^spears\/set|^shieldCrash|^toll\/retreat/, ['shield.clack', 4], ['brace.wall', 3, 0.1]], [/^toll\/broken|^tollCart|^cart\/splinters|^axles\/buckle|^garage\/axle/, ['break.wood', 5], ['treb.release', -4]], [/^axles\/caught|^padlock|^toll\/chain|^chain\/|^wheel\/chain|^quad\/chain/, ['chain', 2]],
  // 3
  [/^truce\/lower/, ['mech.pistol.magOut', -4], ['shield.clack', -8, 0.4]], [/^supper/, ['supper', 2, 0, OPEN]], [/^bread|^camp\/(bowls|cook)|^guards\/eat/, ['supper', -5]],
  [/^ledger\/|^stacks\/ledger|^stacks\/tracing|^alkek\/roll/, ['page', 3]], [/^guard\/open|^guard\/bolt|^kitchen\/grate|^stacks\/shutters|^garage\/ramp-lost/, ['shutter', -2]],
  [/^truce\/broken/, ['chairs', 5], ['blade.draw', 2, 0.35], ['shield.clack', 3, 0.5], ['blade.draw', 0, 0.62]], [/^booths\/tip|^paper\/rack|^cases\/spill|^lane\/crash/, ['shelf.fall', 2]],
  [/^cooler\/bang/, ['car.hit', 1]], [/^cooler\/open|^hatch\//, ['car.door', 2]], [/^sign\/blackout/, ['light.break', 3], ['light.clunk', 2, 0.1]], [/^sign\/arc|^bell$|^relay\/arc/, ['spark', 2]],
  [/^cases\/rattle|^rack\/(creak|swing)|^cart\/squeal/, ['shelf.creak', 4]], [/^pullChain|^shootLatch/, ['chain', 1]], [/^rack\/fall/, ['shelf.fall', 7], ['plate.fall', 4, 0.15], ['break.wood', 3, 0.05]], [/^lane\/(roll|cart)|^camp\/cart|^rack\/roll|^quad\/wheels|^garage\/roll/, ['cart.pass', 0]],
  // 4
  [/^stadium\/dark/, ['light.clunk', 6, 0, FLAT]], [/^shutter\/|^market\/shutters|^shutters$/, ['shutter', 2]], [/^breaker$|^switch\/clack|^banks$|^stadium\/relay|^relay\/settle/, ['light.clunk', 2]],
  [/^bank\/(west|north|south|east)/, ['floodlight', 3, 0.12, OPEN], ['crowd.gasp', -4, 0.7, DUCT]], [/^stadium\/floodlights/, ['floodlight', 6, 0.35, FLAT], ['floodlight', 3, 0.75, OPEN], ['floodlight', 4, 1.05, OPEN], ['floodlight', 6, 1.5, FLAT], ['crowd.gasp', 5, 2.0, DUCT], ['crowd.roar', 4, 3.4, DUCT]],
  [/^stadium\/panic/, ['crowd.break', 3, 0, DUCT]], [/^stadium\/(cheer|countdown)|^ring\/kneel/, ['crowd.roar', 1, 0, DUCT]], [/^stadium\/colour/, ['pa.feedback', -3, 0, DUCT], ['horn.household', 2, 0.8, DUCT]],
  [/^lists\/(break|split)|^lists$/, ['break.wood', 4], ['crowd.gasp', -2, 0.3, DUCT]], [/^lance\/sparks|^shield\/sparks|^king\/(guard|parry)/, ['blade.clash', 5]], [/^tilt\/(one|two|three|four|foul)/, ['horn.orsola', -2, 0, DUCT]],
  [/^horse\/|^horses\/|^tether\//, ['horse.neigh', 3]], [/^keys\/toss/, ['coins', 0]], [/^midnight/, ['buzzer', 2, 0, DUCT], ['crowd.roar', 3, 0.6, DUCT]], [/^touchOff|^lightFuse|^rack\/sparks|^garage\/fuse$|^powder\/hiss/, ['fuse', 3]],
  [/^stadium\/salvo/, ['firework.rise', 2], ['firework.rise', 2, 0.35], ['firework.burst', 4, 1.2, OPEN], ['firework.burst', 4, 1.8, OPEN], ['firework.burst', 5, 2.6, OPEN]],
  // 5
  [/^diver\/knock/, ['knock', 6, 0, URGENT]], [/^diver\/|^bubbles\/|^vent\/boil|^glass\/(drag|faces|reach)/, ['paddle', 0], ['splash.big', -12, 0.2]], [/^patrol\/(oars|port|wash)/, ['paddle', 3]], [/^patrol\/horn/, ['horn.household', 0]],
  [/^patrol\/volley/, ['bolt.pass', 2], ['bolt.pass', 1, 0.18], ['bolt.pass', 2, 0.31]], [/^lamp\/(shutters|out|pair|false)|^hood|^lamp\/snuff/, ['lantern.shutter', 3]], [/^watch\/(answer|dark)/, ['lantern.shutter', -4]], [/^net\//, ['net.land', 2]], [/^glass\/leak/, ['imp.glass', 6]],
  // 11
  [/^car\/door-hanging|^car\/bumper/, ['car.hit', 2]], [/^car\/cracked-glass/, ['imp.glass', 5]], [/^road\/jump/, ['car.crash', -5, 0.6]], [/^road\/stone/, ['treb.release', 2]], [/^hunt\/whistle/, ['falcon.call', 4]], [/^hunt\/ridge/, ['horn.orsola', 3]], [/^loop\/headlights|^queue\/transfer/, ['car.horn', -2]], [/bus-brakes|^bus\//, ['bus.air', 0]],
  // 12
  [/^wick\/|^alkek\/dark/, ['lantern.snuff', 2]], [/^alkek\/bell/, ['bell.alarm', 6, 0, DUCT | URGENT]], [/^alkek\/(clapper|chain)|^silence/, ['chain', 0]], [/^alkek\/pen$|^alkek\/false/, ['quill', 6, 0, URGENT]], [/^alkek\/chair/, ['chair.roll', 5, 0, URGENT]], [/^alkek\/cough/, ['cough', 5, 0, URGENT]], [/^alkek\/pen-drops/, ['pen.drop', 6, 0, URGENT]],
  [/^alkek\/(pages|door-shuts)|^stacks\/pass/, ['page', 4]], [/^stacks\/domino/, ['shelf.fall', 3], ['book.fall', 3, 0.3], ['shelf.fall', 5, 0.6], ['book.fall', 4, 0.9], ['shelf.fall', 6, 1.3]], [/^stacks\/embers/, ['fire.catch', 0]],
  // 6 to 10
  // 8. Sixty men who laugh, and everything on that stage that turns, swings and falls.
  [/^house\/laugh/, ['crowd.murmur.large', 2, 0, OPEN], ['crowd.gasp', -3, 0.15, OPEN]], [/^house\/applause/, ['crowd.roar', 0, 0.4, OPEN]], [/^play\/stops/, ['crowd.gasp', 3, 0.1, OPEN]], [/^house\/torches/, ['fire.catch', 3], ['fire.catch', 1, 0.6]], [/^moment\/lights/, ['floodlight', 2], ['floodlight', 0, 0.3]],
  [/^rig\/swung/, ['hook.bite', 0], ['cart.pass', 2, 0.2], ['shelf.creak', 5, 0.5]], [/^rig\/turned/, ['gear', 3], ['cart.pass', 1, 0.3], ['shelf.creak', 6, 0.6]], [/^weight\/call/, ['hook.bite', 2], ['shelf.creak', 5, 0.2]], [/^tie\/cut/, ['cloth.snap', 3], ['hook.bite', -2]], [/^curtain\/fall/, ['cloth.snap', 5], ['cloth.snap', 3, 0.3], ['shelf.fall', 6, 0.8]],
  [/^herald\/staff/, ['blade.swing', 3]], [/^herald\/dodge/, ['blade.swing', -3]], [/^herald\/hit/, ['plate.fall', 4, 0.1]], [/^herald\/silent/, ['plate.fall', 5], ['crowd.gasp', 2, 0.6, OPEN]], [/^booth\/dark/, ['light.clunk', 3], ['crowd.gasp', 0, 0.4, OPEN]], [/^part\/coats/, ['cloth.snap', -4]], [/^play\/beat2/, ['body.fall', -2, 0.8], ['body.fall', -3, 1.5], ['body.fall', -2, 2.2], ['body.fall', -4, 2.6]], [/^bus\/aboard/, ['car.door', -4]],
  [/^bed\/drum|^stage\/drum|^play\/drum/, ['drum.household', 3, 0, OPEN]], [/^drum\/stops|^crowd\/scatter|^square\/scatter/, ['crowd.break', 1, 0, OPEN], ['shield.clack', 3, 0.3], ['shield.clack', 1, 0.8]], [/^square\/bell/, ['bell.church', 2, 0, DUCT], ['bell.church', 2, 2.6, DUCT], ['bell.church', 2, 5.2, DUCT], ['bell.church', 2, 7.8, DUCT]],
  [/^interval\/bell/, ['coins', 0], ['bell.church', -18, 0.1]], [/^house\/restless/, ['crowd.murmur.large', -4]], [/^play\/deaths/, ['body.fall', -2], ['body.fall', -3, 0.6], ['body.fall', -2, 1.3], ['body.fall', -4, 1.7]], [/^fly\/fall/, ['cloth.snap', 2], ['shelf.fall', 4, 0.35]],
  [/^weight\/land|^rig\/weight/, ['shelf.fall', 7], ['plate.fall', 4, 0.04], ['rubble.trickle', 0, 0.5]], [/^deck\/jam/, ['break.metal', 2], ['shelf.creak', 4, 0.3]], [/^trap\//, ['shelf.fall', 1]], [/^herald\/parry/, ['blade.clash', 5]], [/^pit\/dust|^kellam\/warn/, ['rubble.trickle', 2], ['shelf.creak', 5, 0.4]],
  [/^siege\/horn/, ['horn.guild', 4, 0, OPEN]],
  [/^stone\/loose|^sling$/, ['treb.release', -2, 0, OPEN]], [/^stone\/hit/, ['blast.boulder', 0, 0, OPEN], ['light.break', -4, 0.3]], [/^kellam\/fall/, ['collapse.start', -2, 0, OPEN], ['collapse.fall', -6, 0.7, OPEN], ['collapse.settle', -3, 4, OPEN]], [/^nine\/knock/, ['knock', 5, 0, URGENT], ['knock', 5, 0.5, URGENT], ['knock', 5, 1, URGENT]],
  [/\/crack$|^lobby\/pillars/, ['break.masonry', 0], ['rubble.trickle', 2, 0.4]], [/^sling\/cut/, ['hook.bite', 3], ['break.wood', 2, 0.2]], [/^saloon\/glass/, ['supper', -2]], [/^ram\/blow/, ['ram.hit', 5], ['break.drywall', 2, 0.05], ['break.glass', -3, 0.3]], [/^ladder\/.*topple/, ['ladder.set', 4], ['splash.big', -8, 0.5]],
  [/^dam\/(groan|creak)/, ['collapse.start', 3, 0, OPEN]], [/^dam\/(leak|brace)/, ['break.wood', 0], ['splash.big', -4, 0.3]], [/^dam\/|^wave\/front/, ['dam.break', 6, 0, DUCT], ['break.wood', 6, 0.1], ['collapse.fall', 3, 0.5, OPEN]], [/^wave\/after|^court\/water/, ['splash.big', -3]],
  [/^wave\/birds/, ['crow', 6], ['crow', 4, 0.7]], [/^river\/sound/, ['splash.big', -14]], [/^storm\/gutters/, ['splash.big', -12]], [/tower.*(fall|collapse|down|lean)|collapse/, ['collapse.start', 4, 0, OPEN], ['collapse.fall', 5, 1.6, OPEN], ['collapse.settle', 2, 5.5, OPEN]],
  [/^buzzer\//, ['buzzer', 2, 0, DUCT]], [/^board\/|^seats\/drop/, ['shelf.fall', 4], ['chairs', 2, 0.1]], [/^rollcall\/start|^host\/recall/, ['horn.household', 0, 0, OPEN]], [/^column\/|^bed\/column|^host\/(enters|leaves|turn|part|crossing)/, ['shield.clack', 2]],
  [/^dock\/ram/, ['ram.hit', 3]], [/^dock\/breaks|^bridge\/planks|^gate\/burst|^gateLatch/, ['break.wood', 5]], [/^dock\/barred|^front\/open|^gate\/padlock/, ['shutter', 0]], [/^lobby\/glass/, ['break.glass', 3]], [/^dock\/light|^weights\/dark|^switch\/hum/, ['light.clunk', 0]], [/^bank\/warm/, ['floodlight', -9, 0, OPEN]],
  [/^cars\/horns/, ['car.horn', 0]], [/^stairs\/dust/, ['rubble.trickle', 0]], [/^(dock|bridge)\/cart|^cart($|\/)/, ['cart.pass', -3]],
  // 13, 14, 15
  [/^garage\/creak|^quad\/tower-lost/, ['shelf.creak', 9]], [/^tower\/(falls|bridge-down)|^quad\/tower-bridge/, ['tower.ramp', 4], ['break.wood', 5, 0.4]], [/^tower\/alongside/, ['tower.ramp', 2]], [/^garage\/picks/, ['pick', 2]], [/^garage\/shut$/, ['shutter', 6]], [/^sprinkler|^garage\/fuses-soaked/, ['steam', 2]], [/^queue\/knock/, ['knock', 0]],
  [/^quad\/bows-up/, ['bow.draw', 7, 0, URGENT]], [/^quad\/volley/, ['volley.loose', 3]], [/^wall\//, ['blast.dynamite', -2], ['collapse.fall', 0, 0.3]], [/^captains\/stand-down|^quad\/flags-turn/, ['crowd.gasp', 0]],
  [/^host\/(silence|helmets)/, ['crowd.gasp', -4]], [/^host\/one-bow|^host\/string/, ['bow.draw', 5]], [/^host\/arrow/, ['arrow.pass', 2], ['arrow.flesh', 3, 0.1]], [/^host\/charge/, ['crowd.roar', 2]], [/^hill\/fallen/, ['shield.clack', 3]], [/^hall\/(stair|lock)/, ['break.wood', 0]],
  [/^sky\/(gust|updraft|crosswind|sail|sheet)|^cloth\//, ['cloth.snap', 2]], [/^sky\/arrows-rise/, ['volley.pass', 0]], [/^class\/begins/, ['bell.school', 0, 0.6, OPEN]], [/^class\/fluorescents/, ['light.clunk', -4]], [/^class\//, ['car.door', -14]],
  // Cloth, rope and small hands-on work. Everything else in SIGNALS.md is meant to be seen, or to be silent.
  [/^stretcher\/|^sail|^flag\/|^pennant|^sheet|^cloth|blanket|^sky\/(slack|stitched|litter)|^neighbours\//, ['cloth.snap', -8]], [/^(wire|rope|roof|king\/rope|box)(\/|$)|^belt|^unbuckle|^cases$/, ['gear', -6]], [/^queue\/(past-ramp|ramp|side-ramp|chairs)|^short-ramp|^car\/seat/, ['gear', -4]], [/^sky\/closes/, ['thunder.far', 0, 0, FLAT]],
];
/** Signals that change the place for good. */
const CHANGES: Record<string, (s: Scene) => void> = {
  'stadium/floodlights': (s) => { s.around.floodlights = true; s.cues.hush(1.9); },
  'bank/westLow': (s) => s.cues.hush(0.5), 'bank/westHigh': (s) => s.cues.hush(0.5), 'bank/north': (s) => s.cues.hush(0.5), 'bank/south': (s) => s.cues.hush(0.5), 'bank/eastLow': (s) => s.cues.hush(0.5), 'bank/eastHigh': (s) => s.cues.hush(0.5),
  'sign/blackout': (s) => { s.around.neon = null; },
};

export { slug } from './words.ts';

/** The world steps back this long before the first word, so that it is heard as well. */
const AHEAD = 0.22;
const KITCHEN = 'line.mechanic.that-was-my-kitchen';
/** Decibels for a voice nobody is seen to have. */
const QUIET = -8;

/** Plays mission signals and spoken lines at the place where they happen. */
export class Cues {
  private readonly scene: Scene;
  private readonly known = new Map<string, Hit[] | null>();
  private speech: Speech[] = [];
  private lines: Extract<SimEvent, { type: 'line' }>[] = [];
  private busy = 0;
  private lastKey = '';
  private lastUrgent = false;
  private towerAt = -1;
  private speakFrom = 0; private speakUntil = 0;
  private readonly route = new Directions();
  private horn: Vec3 | 'somewhere' | null = null; private first = false; private calledUntil = 0;
  private kitchenUntil = 0;
  private hushFrom = 0; private hushUntil = 0;
  constructor(scene: Scene) { this.scene = scene; }
  /** What goes on until it is ended: saws, brushes, a wheel (`bed` in signals.ts). */
  private beds = new Map<string, { hit: Hit; at: Vec3; until: number; where?: () => Vec3 }>();
  reset() { this.lastKey = ''; this.lastUrgent = false; this.route.reset(); this.towerAt = -1; this.beds.clear(); this.speech = []; this.lines = []; this.kitchenUntil = this.busy = this.speakUntil = this.hushUntil = this.calledUntil = 0; this.horn = null; }
  /** How far everything else steps back right now, in decibels. */
  get duck() { const t = this.scene.mixer.now; return t < this.kitchenUntil || (t >= this.hushFrom && t < this.hushUntil) ? 15 : t < this.calledUntil ? 6 : t < this.scene.calls.until ? 5 : 0; }
  /** One of the special ones is being announced. */
  get calls() { return this.scene.mixer.now < this.calledUntil || this.horn !== null; }
  /** Somebody speaks, or will in a moment. The mixer makes room for the words (`speak` in dsp.ts). */
  get speaks() { const t = this.scene.mixer.now; return t >= this.speakFrom - AHEAD && t < this.speakUntil; }
  /** The place holds its breath, so what comes next is heard. */
  hush(seconds: number, wait = 0) { this.hushFrom = this.scene.mixer.now + wait; this.hushUntil = this.hushFrom + seconds; }

  /** `place` comes with signals that belong to one spot. */
  signal(name: string, place?: Vec3, events?: readonly SimEvent[]) {
    CHANGES[name]?.(this.scene);
    // The office clerk calls a ticket number a second after the bell. Don't queue
    // either sound over the party talking their way across the crane.
    if (name.startsWith('life/wait/call') && (this.speaks || this.lines.length > 0)) return;
    // Using a prop emits its ID. In the stadium 'horn' is the pickup. Only horn/call sounds it.
    // Keep positioned cavalry warnings even when somebody picks it up on the same tick.
    if (name === 'horn' && !place && this.scene.mission === '06-home-court') return;
    if (name === 'horn') { this.horn = place ?? 'somewhere'; return; }
    if (name.startsWith('special/')) { this.announce(name.slice(8), place); return; }
    // A car is about to hit somebody who has it behind him: whoever drives blows the horn, else he hears the tyres.
    if (name === 'car/warns' && place) {
      const far = (v: { position: Vec3 }) => Math.hypot(v.position[0] - place[0], v.position[2] - place[2]), by = this.scene.ctx.snapshot?.vehicles.filter((v) => far(v) < 12).sort((a, b) => far(a) - far(b))[0];
      this.ring([[by?.occupants.length ? 'car.horn' : 'tire.skid', 4, 0, URGENT]], place);
      return;
    }
    if (this.told(name, place, events)) return;
    const hits = this.find(name);
    if (hits) this.ring(hits, place ?? this.where(name));
  }

  /** What this mission means by it (signals.ts). */
  private told(name: string, place?: Vec3, events?: readonly SimEvent[]) {
    const { scene } = this, as = toldAs(scene.mission, name);
    if (!as) return false;
    const { told, part } = as, fill = (id: string) => id.replace('#', part);
    if (told.cut) scene.mixer.cut(fill(told.cut), 0.12);
    if (told.ends) for (const [key] of this.beds) if (key.startsWith(told.ends)) this.beds.delete(key);
    if (told.bed) this.beds.set(name, { hit: told.bed, at: place ?? spot(scene, told, part, name), until: scene.mixer.now + (told.for ?? 10), where: told.follows && !place ? () => spot(scene, told, part, name) : undefined });
    // Below zero: first the sound itself, then nothing for that long.
    if (told.hush) { if (told.hush > 0) this.hush(told.hush); else this.hush(-told.hush, 1.3); }
    if (told.hits) {
      // His stick guides the player every 17 ticks. Vary the pressure, never the beat or its position.
      const trim = name === 'fire/taps' ? ((scene.ctx.snapshot?.tick ?? 0) % 7) * 0.25 : 0;
      // The first volley has a spoken order. Keep the shield sounds and use the generic yell
      // only when the order is absent (including later volleys, missing takes and muted dialogue).
      const order = name.startsWith('volley/') && scene.mixer.trim.line > 0 &&
        events?.some(e => e.type === 'line' && e.speaker === 'sergeant' && scene.bank.has('line.sergeant.' + slug(e.id)));
      const hits = order ? told.hits.filter(([id]) => id !== 'strike.shout') : told.hits;
      this.ring(hits.map(([id, db = 0, ...rest]) => [fill(id), db - trim, ...rest]), place ?? spot(scene, told, part, name));
    }
    return true;
  }

  /** Special enemies on their way. One clear call from the right direction, and everything else steps back to let it through. */
  private announce(id: string, place?: Vec3) {
    const { mixer, bank } = this.scene, clip = `special.${id}`;
    if (!bank.has(clip)) return;
    if (place) mixer.play(clip, place[0], place[1] + 1.6, place[2], 0, URGENT | NOW); else mixer.play(clip, 0, 0, 0, -10, FLAT);
    this.calledUntil = mixer.now + 1.7;
  }

  /** Riders in two and a half seconds. The stage may know where the horn is; without a place it comes from nowhere in particular, never from a wrong side. */
  private blow() {
    const { mixer } = this.scene, at = this.horn;
    if (!at) return;
    this.horn = null;
    this.calledUntil = mixer.now + 1.4;
    if (at === 'somewhere') mixer.play('horn.orsola', 0, 0, 0, -9, FLAT); else mixer.play(this.first ? 'horn.household' : 'horn.orsola', at[0], at[1] + 1.6, at[2], 3, OPEN | URGENT | NOW);
    this.first = false;
  }
  /** The same table for something whose place is already known. */
  at(name: string, position: Vec3) {
    // The first horn of the war. The simulation's own signal for it, sent in the same moment, must not blow a second one.
    if (name === 'horn/first') { this.horn = position; this.first = true; return; }
    if (this.told(name, position)) return;
    const hits = this.find(name); if (hits) this.ring(hits, position);
  }
  private find(name: string) {
    // Reaching the crown may clear three storeys together. The physical panels
    // still land independently, but they share one long collapse and settling tail.
    if (name.startsWith('kellam/fall/')) {
      const now = this.scene.mixer.now;
      if (now - this.towerAt < 0.85) return null;
      this.towerAt = now;
    }
    let hits = this.known.get(name);
    if (hits === undefined) { const rule = RULES.find(([test]) => test.test(name)); this.known.set(name, (hits = rule ? (rule.slice(1) as Hit[]) : null)); }
    return hits;
  }
  ring(hits: Hit[], [x, y, z]: Vec3) { for (const [id, db = 0, wait = 0, flags = 0, rate = 1] of hits) this.scene.mixer.play(id, x, y, z, db, flags, rate, wait); }

  /** Where a signal happens: its prop, an area with the same name, the current goal, or beside the player. */
  /** Where a signal happens that did not say so. */
  where(name: string): Vec3 {
    const { ctx, mixer } = this.scene, mission = ctx.level?.mission, props = ctx.snapshot?.props, head = name.split('/')[0];
    // `life/beds/please` belongs to `life/beds`, and not to whatever else begins with `life/`.
    for (let k = name; k; k = k.slice(0, Math.max(0, k.lastIndexOf('/')))) {
      const prop = props?.find((p) => p.id === k) ?? (k === 'life' ? undefined : props?.find((p) => p.id.startsWith(k + '/'))); if (prop) return prop.position;
    }
    const area = mission?.areas[name.split('/').at(-1)!] ?? mission?.areas[head];
    if (area) return area.center;
    const e = mixer.ear, goal = ctx.snapshot?.objective?.target;
    if (goal) { const d = mixer.distance(...goal), k = Math.min(1, 28 / Math.max(1, d)); return [e.x + (goal[0] - e.x) * k, e.y + (goal[1] + 1 - e.y) * k, e.z + (goal[2] - e.z) * k]; }
    return [e.x + e.fx * 8, e.y, e.z + e.fz * 8];
  }

  /** Dust and grit after a large fall, and a friend who saw it coming. */
  falling(x: number, y: number, z: number) {
    if (this.scene.mixer.distance(x, y, z) < 45) this.scene.friends.say('collapse');
  }

  /** The stage knows exactly who speaks and where. Null means everyone stops, after a checkpoint. */
  staged(line: Speech | null) { if (line) this.speech.push(line); else this.reset(); }
  /** Whoever dies says no more, and the next one need not wait for the rest of it. */
  silenced(line: Speech) {
    const { mixer } = this.scene;
    mixer.cut(`line.${line.speaker}.${slug(line.id)}`, 0.07);
    if (this.said === line.id) this.busy = this.speakUntil = mixer.now;
  }
  private said = '';
  line(e: Extract<SimEvent, { type: 'line' }>) { this.lines.push(e); }

  /** A lone player speaks for themselves. In company prefer the nearest standing friend. */
  private friend() {
    const { mixer, ctx, me } = this.scene, far = (p: { health: number; position: Vec3 }) => mixer.distance(...p.position) + (p.health > 0 ? 0 : 1e4);
    const players = ctx.snapshot?.players;
    if (players?.length === 1) return players[0];
    return players?.filter((p) => p.id !== me).sort((a, b) => far(a) - far(b))[0];
  }

  update() {
    this.blow();
    for (const [name, b] of this.beds) if (this.scene.mixer.now > b.until) this.beds.delete(name); else { if (b.where) b.at = b.where(); this.scene.mixer.hold('bed:' + name, b.hit[0], b.at[0], b.at[1], b.at[2], b.hit[1] ?? 0, b.hit[3] ?? 0, b.hit[4] ?? 1); }
    const { mixer, ctx, bank } = this.scene;
    const s = ctx.snapshot;
    if (s) {
      const bonnet = this.scene.mission === '11-last-mile' && s.objective?.id === 'chase' && ctx.level?.mission.areas.bonnet?.center;
      const car = bonnet ? chaseCar(s, bonnet) : undefined;
      // Home has no fixed destination. The same neighbour who waits
      // for us and waves from the gallery is the one we hear.
      let next = car?.position;
      if (this.scene.mission === '01-quiet-hours') {
        if (s.objective?.id === 'home') {
          const guide = s.players.length > 1 ? 'runner0' : 'mate';
          next = s.people?.find(p => p.id === guide && p.health !== 0)?.position;
        } else if (s.objective?.id === 'overpass') next = ctx.level?.mission.areas.lantern?.center;
      }
      const target = this.route.read(s, !!ctx.film?.active || this.speaks || this.calls || this.lines.length > 0, next);
      const sound = target && directions[this.scene.mission]?.[s.objective!.id];
      if (target && sound) {
        // Keep the bearing and elevation on long streets, as in where().
        // The mixer still places a wall or water between us and the source.
        const e = mixer.ear, k = Math.min(1, 18 / Math.max(1, mixer.distance(...target)));
        mixer.play(sound, e.x + (target[0] - e.x) * k, e.y + (target[1] - e.y) * k, e.z + (target[2] - e.z) * k, 2, URGENT | NOW);
      }
    }
    for (const e of this.lines) {
      const at = this.speech.find((s) => s.id === e.id && s.speaker === e.speaker);
      // `player` is whichever friend is nearest. `phone` is the friend who is not here: at your ear, wherever you go.
      const speaker = e.speaker === 'player' ? this.friend() : ctx.snapshot?.players.find((p) => p.character === e.speaker), own = speaker?.id === this.scene.me || e.speaker === 'phone';
      const key = `line.${e.speaker === 'player' ? speaker?.character : e.speaker}.${slug(e.id)}`;
      if (!bank.has(key)) continue;
      // A number may already be ringing out, or waiting to start after the bell.
      if (this.scene.mission === '14-office-hours' && e.speaker !== 'usher') mixer.cut('line.usher.number-', 0.07);
      const [x, y, z] = (e.speaker !== 'player' && at?.position) || speaker?.position || [mixer.ear.x + mixer.ear.fx * 3, mixer.ear.y, mixer.ear.z + mixer.ear.fz * 3];
      // Whose turn it is has been settled in core/turns.ts. Only somebody who shouts comes into another's sentence. The mixer waits for a line that is still being decoded.
      // What the other side says to itself further off is theirs: dull, and more of the room than of the man. You may guess at it.
      // The student calls across the burning ring and the friend warns about the breakers.
      // Both address us even if the guards have not yet noticed the players.
      // The rooftop lookout also has to carry over the warning horn and the first impact,
      // even though the soldiers below have not spotted the party yet.
      const guide = e.must || key === 'line.raghav.they-re-not-aiming-at-us-they-hit-the-flag' ||
        key === 'line.student.up-here-up-come-on' || key === 'line.dhruv.lights-they-found-the-breakers';
      const theirs = guide || speaker || own || !at?.position || !this.scene.host.secret || mixer.distance(x, y, z) < 7 ? 0 : FAR;
      // Let the attack of a blast pass, but don't hold a shouted direction through
      // the entire rumble. A later shout still waits for whoever is already speaking.
      const urgent = shouted(e.id), tail = Math.min(urgent ? 0.35 : 2.6, this.scene.fight.roarUntil - mixer.now);
      // It may cut ordinary talk, never another order or a friend's warning, and never the mechanic's last word.
      if (urgent && !this.lastUrgent && this.lastKey && this.lastKey !== KITCHEN && this.busy > mixer.now) {
        mixer.cut(this.lastKey, .055);
        this.busy = this.speakUntil = mixer.now;
      }
      // Behind another order it would come after the danger. A line somebody cannot go on without is late rather than lost, as in core/turns.ts.
      if (urgent && !e.must && this.busy - mixer.now > 1.1 && this.speakFrom < mixer.now) { expireCaption(e); continue; }
      if (urgent) this.scene.friends.yield();
      const wait = Math.max(AHEAD, this.scene.friends.until - mixer.now, this.busy - mixer.now, tail), length = bank.seconds(key);
      this.lastKey = key;
      this.lastUrgent = urgent;
      // Beside men who must not hear it a friend speaks to you and not to the street: near he is clear because it is quiet, ten metres off he is hardly there. The others do not shout either.
      const low = guide || e.speaker === 'phone' || !this.scene.host.secret || urgent ? 0 : speaker ? -13 - (own ? 0 : Math.min(9, 14 * Math.log10(Math.max(1, mixer.distance(x, y, z) / 2)))) : -8;
      mixer.play(key, x, y, z, Math.min(low, at?.quiet ? QUIET : 0), own ? FLAT : theirs ? NOW | FAR : URGENT | NOW, 1, wait);
      this.busy = Math.max(this.busy, mixer.now + wait + length + 0.15);
      if (mixer.now > this.speakUntil) this.speakFrom = mixer.now + wait;
      // Leave the mechanic two seconds after the last syllable. A restore clears the pause.
      if (key === KITCHEN) {
        this.kitchenUntil = mixer.now + wait + length + 2;
        this.busy = Math.max(this.busy, this.kitchenUntil);
      }
      this.speakUntil = this.busy;
      this.said = e.id;
    }
    this.lines.length = 0;
    this.speech.length = 0;
  }
}
