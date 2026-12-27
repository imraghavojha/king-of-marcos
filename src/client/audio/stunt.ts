import type { Block } from '../../shared/course.ts';
import type { PlayerState, SimEvent, SurfaceId, Vec3 } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { FLAT, NOW, OPEN } from './mixer.ts';

type Matter = 'wood' | 'metal' | 'stone';
type Kind = NonNullable<PlayerState['stunt']>['kind'];
const WOOD = new Set<SurfaceId | undefined>(['wood', 'drywall', 'carpet', 'cloth', 'foliage']), METAL = new Set<SurfaceId | undefined>(['metal', 'plate', 'mail']);
/** What most of a piece is made of. A block says it by its surface, or only by what it is drawn as. */
function matterOf(blocks?: readonly Block[]): Matter {
  const b = blocks?.find((q) => q.look !== 'none') ?? blocks?.[0];
  return b?.look === 'steel' || METAL.has(b?.surface) ? 'metal' : b?.look === 'wood' || WOOD.has(b?.surface) ? 'wood' : 'stone';
}
/** One hand after the other, and one push of the shoulders through a gap, in metres. */
const HAND = 0.42, SHOVE = 0.34;
interface Track { kind: Kind | ''; u: number; since: number; pace: number; x: number; y: number; z: number; seen: number }

/**
 * Hands and big pieces. Who hangs, climbs, squeezes through or is swept off is read from the state the picture is drawn from, for
 * yourself the predicted one, so a hand is heard in the frame it closes. What a falling building does comes as events.
 */
export class Stunts {
  private readonly scene: Scene;
  private readonly tracks = new Map<number, Track>();
  private claspedAt = -1; private wait = 0; private tick = 0;
  private readonly was: [number, number, number][] = [];
  /** Blows of the same crash that arrive together are one. */
  private boomAt = -10;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.tracks.clear(); this.was.length = 0; this.claspedAt = this.boomAt = -10; }

  events(events: SimEvent[]) {
    for (const e of events) {
      if (e.type === 'heave') this.heave(e);
      else if (e.type === 'brought') this.scene.mixer.play('leap', ...this.of(e.player), e.player === this.scene.me ? -4 : -8, e.player === this.scene.me ? FLAT : 0, 0.8);
    }
  }

  update(dt: number) {
    const { ctx, me, mixer } = this.scene;
    this.tick++;
    for (const p of ctx.snapshot?.players ?? []) {
      const own = p.id === me, state = own ? ctx.local?.state ?? p : p;
      if (state.stunt || this.tracks.has(p.id)) this.follow(state, own ? ctx.local?.position ?? p.position : p.position, own, dt);
    }
    for (const h of ctx.snapshot?.people ?? []) if (h.hang && h.grip === undefined && mixer.distance(...h.position) < 30) mixer.hold(`hang:${h.id}`, 'hang.strain', h.position[0], h.position[1] + 1.6, h.position[2], 1, OPEN, 1.12);
    if ((this.wait -= dt) > 0) return;
    this.pieces(0.1 - this.wait);
    this.wait = 0.1;
  }

  private follow(p: PlayerState, [x, y, z]: Vec3, own: boolean, dt: number) {
    const { mixer } = this.scene, f = own ? FLAT : OPEN, trim = own ? 0 : 2, s = p.stunt, now = mixer.now, kind = s?.kind ?? '';
    let t = this.tracks.get(p.id);
    if (!t) this.tracks.set(p.id, (t = { kind: '', u: s?.u ?? 0, since: now, pace: 0, x, y, z, seen: 0 }));
    const moved = Math.hypot(x - t.x, y - t.y, z - t.z), before = t.kind;
    t.pace += ((moved < 3 ? moved / Math.max(dt, 0.001) : 0) - t.pace) * Math.min(1, dt * 9);
    t.x = x; t.y = y; t.z = z;
    if (kind !== before) { t.kind = kind; t.since = now; t.u = s?.u ?? 0; this.begin(kind, before, p, x, y, z, f, trim); }
    if (!s) { this.tracks.delete(p.id); return; }
    const long = now - t.since, key = own ? 'me' : p.id, step = Math.abs(s.u - t.u);
    switch (s.kind) {
      // The longer he hangs, the more it costs him.
      case 'hang': case 'held': case 'grip':
        mixer.hold(`strain:${key}`, 'hang.strain', x, y + 1.8, z, trim - (s.kind === 'grip' ? 3 : 1) + Math.min(5, long * 0.6), f, s.kind === 'held' ? 0.94 : 1);
        if (step > HAND) { t.u = s.u; mixer.play(`climb.${this.matter(s.on, true)}`, x, y + 2, z, trim - 3, f); }
        break;
      case 'climb':
        if (step > HAND) { t.u = s.u; t.seen++; mixer.play(`climb.${this.matter(s.on, false)}`, x, y + (t.seen & 1 ? 1.7 : 0.3), z, trim + Math.min(2, t.pace - 1.6), f, t.seen & 1 ? 1.06 : 0.92); if (t.seen % 3 === 0) mixer.play('mail.move', x, y + 1, z, trim - 7, f); }
        break;
      case 'squeeze':
        if (t.pace > 0.1) mixer.hold(`squeeze:${key}`, 'squeeze', x, y + 1.2, z, trim - 5 + Math.min(5, t.pace * 6), f, 0.85 + Math.min(0.3, t.pace * 0.25));
        if (step > SHOVE) { t.u = s.u; mixer.play('gear', x, y + 1, z, trim + 1, f); }
        break;
      case 'skid': mixer.hold(`skid:${key}`, this.scene.soft(x, z) && !this.scene.course ? 'skid.soft' : 'skid.hard', x, y, z, trim - 6 + Math.min(8, t.pace), f, 0.8 + Math.min(0.5, t.pace * 0.05)); break;
      case 'borne': mixer.hold(`swept:${key}`, 'swept.water', x, y + 0.6, z, trim - 7 + Math.min(4, t.pace * 0.6), f); break;
      case 'swept': mixer.hold(`swept:${key}`, this.wet(s.on) ? 'swept.water' : 'swept.wind', x, y + 0.6, z, trim - 7 + Math.min(4, t.pace * 0.6), f); break;
    }
  }

  private begin(kind: Kind | '', before: Kind | '', p: PlayerState, x: number, y: number, z: number, f: number, trim: number) {
    const { mixer } = this.scene, play = (id: string, up: number, db = 0, rate = 1, delay = 0) => mixer.play(id, x, y + up, z, trim + db, f | NOW, rate, delay), on = p.stunt?.on ?? 0;
    switch (kind) {
      // Out of a jump or a fall he comes in hard. Along a wall he only shifts his weight.
      case 'hang': if (before === 'held') { play('hand.slip', 2); break; } play(`grab.${this.matter(on, true)}`, 2, before === 'leap' || !before ? 2 : -3); if (before !== 'climb') play('gear', 1, 2, 1, 0.05); break;
      case 'pull': case 'lift': play('haul', 1.2, kind === 'lift' ? 1 : 0, kind === 'lift' ? 0.86 : 1); break;
      case 'leap': play('leap', 1.2); break;
      case 'climb': play(`grab.${this.matter(on, false)}`, 1.8, -2); break;
      case 'squeeze': play('gear', 1.2, 4); break;
      case 'borne': if (!before) mixer.play('splash.big', x, y + 0.5, z, trim + 5, f | NOW); break;
      case 'swept': if (this.wet(on)) mixer.play('splash.big', x, y + 0.5, z, trim + 5, f | NOW); play('leap', 1, 3, 0.8); break;
      case 'rise':
        if (this.wet(on)) play('water.rise', 0.8, -4);
        else { play('gear', 0.8, -4); play(this.scene.ground(x, y, z), 0, -2, 0.91, 0.06); }
        break;
      // Two people, one handshake.
      case 'held': case 'grip': if (mixer.now - this.claspedAt > 0.3) { this.claspedAt = mixer.now; play('hand.clasp', kind === 'grip' ? 0.2 : 2.2, 3); } break;
      case '': if (before === 'skid') play('gear', 0.3, 3); else if (before === 'pull' || before === 'lift') play('gear', 0.6, 0); else if (before === 'held') play('hand.slip', 2); break;
    }
  }

  private of(player: number): Vec3 { return this.scene.ctx.snapshot?.players.find((p) => p.id === player)?.position ?? [0, 0, 0]; }
  // A sweep can be a fall, a moving scoreboard, or a crowd pushing through a stadium tunnel.
  private wet(on: number) {
    const line = this.scene.course?.def.lines?.[on];
    if (!line) return false;
    return this.scene.mission.startsWith('05') ? /^(current|ashore|washed\d+)$/.test(line.id)
      : this.scene.mission.startsWith('07') && (line.id === 'wave' || line.id === 'ashore');
  }
  /** What his hands are on: the piece the lip or line belongs to. A ladder is steel, whatever it leans on. */
  private matter(on: number, edge: boolean): Matter {
    const { course } = this.scene, def = edge ? course?.def.edges?.[on] : course?.def.lines?.[on];
    if (!def) return 'stone';
    if (/ladder|rail|pipe|mast/.test(def.id)) return 'metal';
    if (/net|rope/.test(def.id) && !edge && def.on === undefined) return 'wood';
    if (def.on === undefined) return 'stone';
    return matterOf(course!.def.pieces?.[course!.piece(def.on)]?.blocks);
  }

  /** A part of a building, a mast, a deck. Creaking is a threat, a crack is news, a hit is felt, and after a break there is only what falls. */
  private heave({ piece, what, position: [x, y, z], energy }: Extract<SimEvent, { type: 'heave' }>) {
    const { mixer, fight, course, film } = this.scene, now = mixer.now, d = mixer.distance(x, y, z), m = matterOf(course?.def.pieces?.find((p) => p.id === piece)?.blocks);
    film.startle();
    // The cable still goes first. Let the secondary cracks behind a warning yield until its last word.
    const underWords = (what === 'creak' || what === 'crack') && (this.scene.cues.speaks || now < this.scene.friends.until);
    const size = -5 + energy * 7 - (underWords ? 5 : 0);
    if (what === 'creak') { mixer.play(`heave.creak.${m}`, x, y, z, size, OPEN, 1.18 - energy * 0.36); return; }
    if (what === 'crack') { mixer.play(`heave.crack.${m}`, x, y, z, size + 1, OPEN | NOW, 1.15 - energy * 0.25); return; }
    // The three pieces of floor eight strike dry ground far below the camera.
    // The shared boom and the settling debris belong to the main slab, once, at contact.
    const landing = what === 'break' && this.scene.mission.startsWith('09-') && (piece === 'half' || piece === 'stub' || piece === 'things');
    const flags = landing ? OPEN | NOW : OPEN, delay = landing ? d / 343 : 0;
    mixer.play(`heave.${what === 'break' ? 'break' : 'hit'}.${m}`, x, y, z, size + 2, flags, 1.14 - energy * 0.24, delay);
    fight.heat = Math.min(1, fight.heat + (0.35 * energy) / (1 + d / 60));
    if (energy > 0.55 && now - this.boomAt > 0.35) {
      this.boomAt = now;
      mixer.play('heave.boom', x, y, z, (energy - 1) * 8 + (what === 'break' ? 2 : 0), flags, 1.1 - energy * 0.15, delay);
      if (d < 60) fight.roarUntil = Math.max(fight.roarUntil, now + 1 + energy * 1.6);
    }
    if (landing && piece === 'half') mixer.play('collapse.settle', x, y, z, 3, flags, 0.94, delay + 0.4);
    if (energy > 0.3 && d < 45) mixer.play('rubble.trickle', x, y - 1, z, energy * 5 - 3, 0, 1, 0.35 + energy * 0.5);
  }

  /** Between the blows a large piece groans for as long as it moves. The two that matter most are heard. */
  private pieces(dt: number) {
    const { course, mixer } = this.scene, def = course?.def.pieces;
    if (!course || !def) return;
    const e = mixer.ear;
    let first = -1, second = -1, a = 0.25, b = 0.25;
    for (let i = 0; i < def.length; i++) {
      // A tower that rolls has its own sound (siege.ts).
      if (def[i].on !== undefined || def[i].id === 'roller' || course.state.gone.includes(i) || !course.moving(i)) { delete this.was[i]; continue; }
      const { p } = course.pose(i), [lx, lz, hx, hz] = course.bounds(i), last = this.was[i];
      // The far corner moves most when it tips, so the pivot alone would say nothing.
      const { r } = course.pose(i), k = Math.min(20, Math.max(hx - lx, hz - lz)), at: [number, number, number] = [p[0] + r[3] * k, p[1] + r[4] * k, p[2] + r[5] * k];
      this.was[i] = at;
      if (!last) continue;
      const pace = Math.min(12, Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]) / Math.max(0.03, dt));
      const x = Math.max(lx, Math.min(hx, e.x)), z = Math.max(lz, Math.min(hz, e.z)), d = Math.hypot(x - e.x, z - e.z), worth = (Math.min(3, pace) * Math.min(1, k / 6)) / (1 + d / 15);
      if (worth > a) { second = first; b = a; first = i; a = worth; } else if (worth > b) { second = i; b = worth; }
    }
    for (const i of [first, second]) {
      if (i < 0) continue;
      const [lx, lz, hx, hz] = course.bounds(i), m = matterOf(def[i].blocks), worth = i === first ? a : b;
      mixer.hold(`piece:${i}`, `heave.strain.${m}`, Math.max(lx, Math.min(hx, e.x)), e.y + 1, Math.max(lz, Math.min(hz, e.z)), Math.min(4, 6 * Math.log2(worth) + 1), OPEN, 0.85 + Math.min(0.25, worth * 0.1));
    }
  }
}
