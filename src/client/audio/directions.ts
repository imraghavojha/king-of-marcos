import type { Snapshot, Vec3 } from '../../shared/types.ts';

// A noise the place already makes, never a line of dialogue or a combat
// warning. The moving beacon gives the current leg, not the final address.
export const directions: Record<string, Record<string, string>> = {
  '01-quiet-hours': { home: 'knock', run: 'sig.crew.runs', armed: 'spark', truck: 'engine.tick', drive: 'car.horn', overpass: 'horse.snort' },
  '02-toll-road': { line: 'car.horn', strip: 'car.horn', ines: 'knock', batteries: 'spark', fare: 'sig.car.chirp', gate: 'chain', stall: 'sig.motor.coughs', out: 'car.horn', motel: 'car.horn' },
  '03-dine-in': { among: 'chairs', kitchen: 'sig.kettle', supper: 'chairs', house: 'knock', keys: 'sig.keys.rattle', lane: 'car.door', ride: 'car.horn', wash: 'splash.big', hide: 'shelf.creak', home: 'knock' },
  '04-new-year': { Below: 'crowd.roar', 'The bowl': 'shield.clack', 'The tower': 'shelf.creak', Out: 'chain', 'The road': 'sig.crew.runs' },
  '05-still-water': { shore: 'sig.bell.hand', coats: 'sig.keys.rattle', hall: 'sig.bell.hall', lake: 'sig.bell.hand', sky: 'hull.creak', house: 'knock', reeds: 'paddle', far: 'lantern.shutter', ride: 'paddle', call: 'lantern.shutter', lamp: 'lantern.shutter' },
  '06-home-court': { yard: 'sig.feet.beat', doors: 'knock', keys: 'sig.keys.rattle', pens: 'chain', out: 'chain', missing: 'cough', ready: 'sig.board.cable', board: 'sig.board.cable', dark: 'pa.click', zero: 'pa.click', roof: 'horn.household', star: 'sig.feet.beat' },
  '07-high-water': { rain: 'drum.stroke.strong', bed: 'car.horn', dam: 'chain.sway', drum: 'drum.stroke.strong', water: 'chain', tide: 'splash.big', lake: 'paddle', horse: 'horse.neigh', drift: 'car.horn', after: 'car.horn' },
  '08-command-performance': { queue: 'crowd.gasp', wardrobe: 'cloth.snap', call: 'sig.feet.beat', play: 'drum.stroke.strong', storm: 'drum.stroke.strong', wood: 'drum.stroke.strong', battle: 'drum.stroke.strong', swords: 'blade.clash', death: 'drum.stroke.strong', herald: 'chain.sway', fall: 'cloth.snap', bridge: 'car.horn', page: 'paper.flutter' },
  '09-top-down': { roof: 'pa.feedback', knocking: 'knock', door: 'knock', down: 'sig.pipe.knock', lean: 'heave.creak.metal', cloth: 'cloth.snap', lift: 'sig.lift.gate', ward: 'cough', saws: 'sig.blade.creaks', last: 'cough', drive: 'car.horn', out: 'car.horn', look: 'car.horn' },
  '10-epiphany': { market: 'paper.flutter', reader: 'paper.flutter', place: 'chairs', shot: 'crowd.gasp', houses: 'knock', list: 'paper.flutter', two: 'knock', one: 'knock', wire: 'spark', drag: 'sig.motor.coughs', power: 'sig.motor.coughs', star: 'bell.church', court: 'chairs', names: 'paper.flutter' },
  // The garage ride is entirely on rails and has no destination to seek.
  '11-last-mile': { load: 'sig.car.chirp', chase: 'car.horn', run: 'car.horn', wagons: 'cart.pass', bed: 'car.horn', ride: 'car.horn', gold: 'car.horn', porch: 'knock' },
  '12-quiet-floor': { candles: 'lantern.shutter', quiet: 'shelf.creak', dark: 'paper.flutter', fire: 'sig.pipe.knock', door: 'knock', names: 'paper.flutter' },
  '13-bus-loop': { rain: 'film.bus.horn', queue: 'car.horn', tower: 'car.horn', out: 'knock', counted: 'paper.flutter' },
  '14-office-hours': { site: 'foot.metal', forge: 'chain', store: 'imp.glass', gun: 'gear', learned: 'lantern.shutter', last: 'knock' },
  '15-open-gym': { stable: 'horse.neigh', ready: 'tack', stampede: 'horse.neigh', ride: 'horse.snort', field: 'horse.neigh', duel: 'horse.snort', officers: 'cloth.snap', ridge: 'horse.neigh', last: 'tack' },
  '16-first-day': { wall: 'shield.clack', breach: 'chain', quad: 'fire.catch', hill: 'knock', king: 'plate.move', class: 'chairs' },
};

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Listen to the party, independent of the director's 45 s clock. A beat,
 * a moving truck or a teammate already at the door must not hide a stall. */
export class Directions {
  private tick = -1;
  private act = '';
  private since = 0;
  private count = 0;
  private leg: Vec3 | null = null;
  private best = new Map<number, number>();

  reset() {
    this.tick = -1;
    this.leg = null;
    this.best.clear();
    this.count = 0;
  }

  read(s: Snapshot, busy: boolean, next?: Vec3) {
    const { tick, objective: goal } = s;
    if (tick === this.tick) return;
    const to = next ?? goal?.target;
    if (!goal || !to || !s.players.some(p => p.health > 0)) { this.reset(); return; }
    if (tick < this.tick || goal.id !== this.act) this.reset();
    if (!this.leg) {
      this.act = goal.id;
      this.since = tick;
      this.leg = [...to];
    }
    this.tick = tick;
    // Compare against a fixed point even when the target comes to us.
    // Rebase as the route turns, without granting progress for the turn.
    const moved = distance(this.leg, to) > 4;
    for (const p of s.players) {
      if (p.health <= 0) { this.best.delete(p.id); continue; }
      const d = distance(p.position, this.leg), was = this.best.get(p.id);
      if (was !== undefined && d < was - 0.75) {
        this.since = tick;
        this.count = 0;
      }
      if (moved || was === undefined || d < was - 0.75) this.best.set(p.id, moved ? distance(p.position, to) : d);
    }
    if (moved) this.leg = [...to];
    if (busy || this.count === 2 || tick - this.since < (this.count ? 45 : 25) * 30) return;
    this.count = tick - this.since >= 45 * 30 ? 2 : 1;
    return to;
  }
}
