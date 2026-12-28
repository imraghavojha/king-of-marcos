import { HOUSES } from '../../shared/look.ts';
import type { SimEvent, SurfaceId, Vec3, WeaponId } from '../../shared/types.ts';
import type { FallSound } from '../characters/army/land.ts';
import type { Moment } from '../combat/signatures.ts';
import type { Scene } from './engine.ts';
import { FLAT, NOW, OPEN, URGENT } from './mixer.ts';

type E<K extends SimEvent['type']> = Extract<SimEvent, { type: K }>;
const TRIBE: Record<string, string> = { pilgrims: 'pilgrims', redBoar: 'boar', orsola: 'orsola', guild: 'guild', lantern: 'lantern', household: 'household' }, TRIBES = HOUSES.map((h) => TRIBE[h.contingent]);
const SOFT = new Set(['foot.grass', 'foot.dirt', 'foot.mud', 'foot.snow', 'foot.carpet', 'foot.water']);
const SHELL = new Set<WeaponId>(['pumpShotgun', 'autoShotgun', 'doubleBarrel']), HAND = new Set<WeaponId>(['pumpShotgun', 'huntingRifle', 'leverAction', 'fiftyCal']);
/** How much there is to lift. Everything else is a long gun on a sling. */
const LIGHT = new Set<WeaponId>(['pistol', 'revolver', 'grenade', 'dynamite', 'propane', 'firework']), THROWN = new Set<WeaponId>(['knife', 'poleaxe', 'grenade', 'dynamite', 'propane', 'firework']), HEAVY = new Set<WeaponId>(['fiftyCal', 'beltFed', 'grenadeLauncher']);

/**
 * Everything that touches something. What a shot hit is told by one rule, the same one the picture follows: a wet slap means it
 * went in, a ringing bell means it did not. Weapons speak on the frames their hands are drawn in.
 */
export class Touch {
  /** The combat module tells when a case lands and a round goes home. Until then body.ts and fight.ts guess from the clock. */
  linked = false;
  /** Bodies report when they reach the ground. */
  grounded = false;
  private readonly scene: Scene;
  private mineUntil = 0; private rungAt = -9;
  private shell = false;
  private readonly pellets = new Map<number, number>();
  private readonly rang = new Map<number, number>();
  /** Hits sounded in this frame, to check them against the hits that were drawn. */
  private readonly sounded: number[] = []; private readonly drawn: [Moment, number, number, number, number][] = [];
  /** Drawn hits that had no sound of their own. A test reads it. */
  missed = 0; matched = 0;
  private readonly falling = new Set<number>(); private readonly dragged = new Map<number, number>(); private readonly howling = new Map<number, number>();
  private readonly at = new Map<number, [number, number]>();
  private heardAt = 0; private heels = 0;

  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.mineUntil = 0; this.rungAt = -9; this.shell = false; this.pellets.clear(); this.rang.clear(); this.falling.clear(); this.dragged.clear(); this.howling.clear(); this.at.clear(); this.drawn.length = this.sounded.length = 0; }

  events(events: SimEvent[]) {
    const { mixer, me } = this.scene;
    this.sounded.length = 0;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      switch (e.type) {
        case 'shot':
          this.mineUntil = e.shooter === me ? mixer.now + 0.12 : 0;
          this.shell = e.shooter === me && SHELL.has(e.weapon);
          if (this.pellets.size) this.pellets.clear();
          break;
        case 'impact': {
          const n = events[i + 1], c = n?.type === 'soldierHit' && n.position[0] === e.position[0] && n.position[1] === e.position[1] && n.position[2] === e.position[2] ? n : undefined;
          this.impact(e.surface, e.position, e.energy, c);
          if (c) i++;
          break;
        }
        case 'soldierHit': this.flesh(e); break;
        case 'kick': this.kick(e); break;
        case 'tumble': this.tumble(e); break;
        case 'drag': this.drag(e); break;
        case 'chargeShot': this.charge(e); break;
        case 'pocket': if (e.player === me) mixer.play(`pocket.${e.what}`, 0, 0, 0, 0, FLAT); break;
        case 'clatter': this.clatter(e); break;
        case 'ring': mixer.play('phone.ring', e.position[0], e.position[1] + 0.2, e.position[2], 0, OPEN | URGENT | NOW); break;
        case 'heard': this.heard(e); break;
        case 'jam': mixer.play('throw.brick', ...e.position, -6); this.howling.set(e.vehicle, mixer.now + e.ticks / 30); break;
        case 'loaded': mixer.play('tank.clank', e.position[0], e.position[1], e.position[2], 0, OPEN); break;
        case 'crash': this.crash(e); break;
        case 'hook': this.hook(e); break;
        case 'tug': mixer.play('rope.tug', ...this.of(e.player), 0, e.player === me ? FLAT : 0); break;
        case 'unhook': this.unhook(e); break;
        case 'felled': mixer.play('body.slam', ...this.of(e.player), 0, e.player === me ? FLAT : 0); if (e.player === me) mixer.play('player.hurt', 0, 0, 0, 1); break;
        case 'faint': mixer.play(e.on ? 'faint.on' : 'faint.off', e.position[0], e.position[1] + 0.6, e.position[2], 2, OPEN); break;
        case 'explosion': if (e.kind !== 'firework') this.scene.mass.startle(1); break;
      }
    }
    // What was drawn as a hit must be heard as one. This only speaks when the rule above and the picture disagree.
    for (const [moment, x, y, z, strength] of this.drawn) {
      let found = false;
      for (let k = 0; k < this.sounded.length && !found; k += 3) found = (this.sounded[k] - x) ** 2 + (this.sounded[k + 1] - y) ** 2 + (this.sounded[k + 2] - z) ** 2 < 0.2;
      if (found) { this.matched++; continue; }
      this.missed++;
      this.ring(moment === 'steel' ? (strength > 0.8 ? 'hit.clang' : 'imp.metal') : moment === 'shield' ? 'hit.shield' : 'hit.flesh', x, y, z);
    }
    this.drawn.length = 0;
  }

  /** `mine`: your own bullet answers at once and at any range. Physics would let you wait for it. */
  private ring(id: string, x: number, y: number, z: number, db = 0) {
    const { mixer } = this.scene, mine = mixer.now < this.mineUntil, gap = mixer.now - this.rungAt;
    this.sounded.push(x, y, z);
    // The first answer is the news. Ten a second at that level are a riveter, so the ones that follow at once are only just there.
    const again = gap < 0.12 ? -10 : gap < 0.5 ? -6 : 0;
    if (mine) this.rungAt = mixer.now;
    mixer.play(id, x, y, z, (mine ? db + again : db - 11) - Math.random() * 2, mine ? OPEN | NOW : 0);
  }

  private impact(surface: SurfaceId, [x, y, z]: Vec3, energy: number, man?: E<'soldierHit'>) {
    const { mixer } = this.scene;
    if (surface === 'plate' || surface === 'mail') {
      if (man?.armor === 'pierce') { this.ring(surface === 'plate' ? 'hit.punch' : 'hit.mail', x, y, z); this.scene.voices.pain(x, y, z); return; }
      // Ten pellets on one breastplate are one bell.
      const who = man?.soldier ?? -1, last = this.rang.get(who) ?? -1;
      this.sounded.push(x, y, z);
      if (mixer.now - last < 0.05) return;
      this.rang.set(who, mixer.now);
      if (this.rang.size > 64) this.rang.clear();
      this.sounded.length -= 3;
      this.ring('hit.clang', x, y, z);
      if (Math.random() < 0.35) mixer.play('ricochet', x, y, z, 0, 0, 1, 0.02);
      return;
    }
    if (man) { this.flesh(man); return; }
    if (surface === 'wood' && this.shielded(x, y, z)) { this.ring('hit.shield', x, y, z); return; }
    if (surface === 'flesh') { this.ring('hit.flesh', x, y, z); return; }
    const db = Math.max(-6, Math.min(3, (energy - 80) / 30));
    this.sounded.push(x, y, z);
    mixer.play(`imp.${surface}`, x, y, z, db);
    if ((surface === 'metal' || surface === 'limestone' || surface === 'concrete' || surface === 'asphalt') && Math.random() < 0.16) mixer.play('ricochet', x, y, z, 0, 0, 1, 0.01);
  }
  private flesh(e: E<'soldierHit'>) {
    const [x, y, z] = e.position;
    if (e.armor === 'deflect') { this.ring('hit.clang', x, y, z); return; }
    // One contact per target. Keep its attack on the picture, and use the
    // second pellet for the lower thud just behind the crack of the gun.
    const { mixer } = this.scene;
    if (this.shell && mixer.now < this.mineUntil && e.part !== 'head') {
      const count = this.pellets.get(e.soldier) ?? 0;
      this.pellets.set(e.soldier, count + 1);
      if (count > 0) {
        this.sounded.push(x, y, z);
        if (count === 1) mixer.play('hit.flesh', x, y, z, -6, OPEN | NOW, 0.78, 0.025);
        return;
      }
    }
    this.ring(e.part === 'head' ? 'hit.head' : 'hit.flesh', x, y, z);
    this.scene.voices.pain(x, y, z);
  }
  /** Wood in mid-air beside a man is his shield. */
  private shielded(x: number, y: number, z: number) {
    const s = this.scene.ctx.snapshot?.soldiers;
    if (s) for (let i = 0; i < s.count; i++) if ((s.x[i] - x) ** 2 + (s.z[i] - z) ** 2 < 1.4 && y > s.y[i] - 0.2 && y < s.y[i] + 2.3) return true;
    return false;
  }

  /** From combat, in the frame it is drawn. */
  /** The heaviest pieces of a building that comes down, up to five in one picture (world/buildings/debris.ts). A kilogram that falls slowly is nothing, a block is as loud as a blow. */
  readonly knock = (what: 'wood' | 'stone' | 'brick' | 'plaster' | 'glass' | 'metal', at: Vec3, kilograms: number, speed: number) => {
    const db = Math.min(6, 9 * Math.log10(Math.max(0.01, (kilograms * speed) / 120))), t = this.scene.mixer.now;
    if (db < -16 || (t - (this.rubble[what] ?? -1) < 0.05 && db < 2)) return;
    this.rubble[what] = t; this.scene.mixer.play(`fall.${what}`, at[0], at[1], at[2], db, db > 0 ? OPEN : 0, kilograms > 60 ? 0.85 : 1);
  };
  private readonly rubble: Record<string, number> = {};

  readonly moment = (moment: Moment, p: readonly [number, number, number], strength: number, weapon?: WeaponId) => { this.told(moment, p, strength, weapon); this.scene.core.flush(); };
  private told(moment: Moment, p: readonly [number, number, number], strength: number, weapon?: WeaponId) {
    const { mixer, ground, ctx } = this.scene, [x, y, z] = p;
    if (moment === 'steel' || moment === 'flesh' || moment === 'shield') { this.drawn.push([moment, x, y, z, strength]); return; }
    if (moment === 'case') {
      const soft = SOFT.has(ground(x, y, z));
      mixer.play(weapon && SHELL.has(weapon) ? 'shell.shotgun' : 'shell.brass', x, y, z, 4 + 14 * Math.log10(Math.max(0.12, strength)) - (soft ? 11 : 0), NOW, soft ? 0.8 : 1);
      return;
    }
    // An empty magazine on the ground, and a wall that says how much it still has in it. Neither belongs to anybody.
    if (moment === 'magazine') { mixer.play(SOFT.has(ground(x, y, z)) ? 'mag.soft' : 'mag.hard', x, y, z, 14 * Math.log10(Math.max(0.15, strength))); return; }
    if (moment === 'wall') {
      mixer.play('wall.crack', x, y, z, strength > 0.9 ? 3 : 0, OPEN); if (strength > 0.5) mixer.play('wall.skin', x, y, z, 0, 0, 1, 0.05); if (strength > 0.9) mixer.play('wall.leans', x, y, z, 2, OPEN, 1, 0.35);
      return;
    }
    if (moment === 'cough') { mixer.play('cough', x, y, z, 7, OPEN, 0.86 + (strength % 7) * 0.05); return; }
    if (moment === 'lost') {
      // "What was that?", "I will go and see": what they say when they have heard something and see nobody.
      const who = `${TRIBES[(strength >> 10) & 15]}.heard`, ids = Object.entries(this.scene.bank.manifest.voice ?? {}).filter(([, v]) => v.group === who);
      if (ids.length) mixer.play(ids[Math.floor(Math.random() * ids.length)][0], x, y, z, 4, OPEN, 1);
      return;
    }
    if (!weapon) return;
    const at = ctx.local?.position, own = !!at && (at[0] - x) ** 2 + (at[2] - z) ** 2 < 2.6, f = own ? FLAT : 0, gun = weapon === 'revolver' || weapon === 'grenadeLauncher' ? 'doubleBarrel' : weapon;
    if (moment === 'dry') { if (!THROWN.has(weapon)) mixer.play(weapon === 'crossbow' ? 'mech.pistol.dry' : `mech.${gun}.dry`, x, y, z, 5, f | NOW); return; }
    if (moment === 'draw') { if (weapon !== 'knife' && weapon !== 'poleaxe') mixer.play(LIGHT.has(weapon) ? 'draw.light' : HEAVY.has(weapon) ? 'draw.heavy' : 'draw.long', x, y, z, 0, f); return; }
    if (weapon === 'crossbow') { if (moment === 'open') mixer.play('crossbow.wind', x, y, z, 0, f, 1.4); return; }
    if (moment === 'cycle') { if (HAND.has(weapon)) mixer.play(`mech.${gun}.rack`, x, y, z, 0, f); return; }
    if (moment === 'insert') mixer.play(`mech.${gun}.magIn`, x, y, z, 0, f);
    else if (moment === 'chamber') { if (weapon !== 'revolver') mixer.play(`mech.${gun}.rack`, x, y, z, 0, f); else mixer.play('mech.pistol.magIn', x, y, z, -4, f, 1.2); }
    else mixer.play(`mech.${gun}.magOut`, x, y, z, 0, f) || mixer.play(`mech.${gun}.rack`, x, y, z, -4, f, 1.1);
  }

  /** From the soldiers: a helmet, a shield, a weapon or a man reaches the ground. */
  readonly landed = (what: FallSound, x: number, y: number, z: number, speed: number) => { this.fell(what, x, y, z, speed); this.scene.core.flush(); };
  private fell(what: FallSound, x: number, y: number, z: number, speed: number) {
    const { mixer, ground } = this.scene, db = Math.max(-10, Math.min(3, (speed - 4) * 1.4));
    if (what === 'splash') { mixer.play('splash.big', x, y, z, db - 4); return; }
    const floor = ground(x, y, z), soft = SOFT.has(floor);
    if (what === 'body') { this.body(floor, x, y, z, speed > 7.5, db, 0); return; }
    mixer.play(`drop.${what}`, x, y, z, db - (soft ? 7 : 0), 0, soft ? 0.86 : floor === 'foot.wood' ? 0.93 : 1);
  }

  private body(floor: string, x: number, y: number, z: number, heavy: boolean, db: number, flags: number) {
    const { mixer } = this.scene, soft = SOFT.has(floor), near = mixer.distance(x, y, z) < 12;
    mixer.play(heavy ? 'body.slam' : 'body.fall', x, y, z, db - (soft ? 5 : near ? 1.5 : 0), flags, soft ? 0.88 : 1);
    // Clothes and weight first, then the loose surface under the sliding shoulder.
    if (near && floor !== 'foot.concrete' && this.scene.ctx.tier !== 'low' && mixer.din < 0.7)
      mixer.play(floor, x, y, z, db - (soft ? 2 : 6), flags, heavy ? 0.67 : 0.76, 0.018);
  }

  private of(player: number): Vec3 { return this.scene.ctx.snapshot?.players.find((p) => p.id === player)?.position ?? [0, 0, 0]; }
  private tribe(soldier: number): string | null {
    const s = this.scene.ctx.snapshot?.soldiers;
    if (s) for (let i = 0; i < s.count; i++) if (s.id[i] === soldier) return TRIBES[(s.look[i] >> 10) & 15];
    return null;
  }

  private kick({ player, position: [x, y, z], edge }: E<'kick'>) {
    const { mixer, me, voices } = this.scene;
    mixer.play('kick', x, y + 1, z, player === me ? 3 : 0, OPEN | NOW);
    const id = voices.pick('any.pain');
    if (id && !edge) mixer.play(id, x, y + 1.4, z, 0, OPEN, 1, 0.07);
  }
  private tumble({ soldier, what, position: [x, y, z], velocity }: E<'tumble'>) {
    const { mixer } = this.scene, speed = Math.hypot(...velocity);
    if (what === 'struck') { mixer.play('body.fall', x, y + 1, z, 2); mixer.play('drop.shield', x, y + 1, z, -3, 0, 1.1, 0.03); }
    // The wall or the window speaks for itself. This is the man in it.
    else if (what === 'through') mixer.play('kick', x, y + 1, z, 0, OPEN);
    else if (what === 'over') { this.falling.add(soldier); mixer.play('kick.fall', x, y + 1, z, 3, OPEN); } else {
      if (this.falling.delete(soldier) && !this.falling.size) mixer.cut('kick.fall', 0.03);
      const drop = -velocity[1];
      this.body(this.scene.ground(x, y, z), x, y, z, drop > 8 || speed > 10, Math.min(5, drop * 0.4 - 1), OPEN);
      if (drop > 8) mixer.play('drop.weapon', x, y, z, 0, 0, 1, 0.12);
    }
  }
  private drag({ player, on }: E<'drag'>) {
    const { mixer } = this.scene;
    if (on) { this.dragged.set(player, 0); mixer.play('haul', ...this.of(player), player === this.scene.me ? 0 : -2, player === this.scene.me ? FLAT : 0, 0.92); mixer.play('gear', ...this.of(player), 6); } else { this.dragged.delete(player); mixer.play('faint.on', ...this.of(player), -4); }
  }
  /** The pot in his hand breaks, or the charge lights. What it does then is the explosion's business. */
  private charge({ unit, position: [x, y, z], by }: E<'chargeShot'>) {
    const { mixer, me } = this.scene, db = by === me ? 3 : -2;
    this.sounded.push(x, y, z);
    if (unit === 'sapper' || unit === 'engineer') { mixer.play('hit.shield', x, y, z, db, OPEN | NOW); mixer.play('fuse', x, y, z, db + 4, OPEN | NOW, 1.8); return; }
    mixer.play('throw.bottle', x, y, z, db, OPEN | NOW, 0.8);
    mixer.play('fire.catch', x, y, z, db + 3, OPEN | NOW, 1, 0.03);
  }
  private clatter({ kind, position: [x, y, z], soldier }: E<'clatter'>) {
    const { mixer } = this.scene;
    mixer.play(kind === 'bottle' ? 'throw.bottle' : 'throw.brick', x, y, z, 2, OPEN);
    if (soldier !== undefined) mixer.play(kind === 'brick' ? 'hit.head' : 'hit.flesh', x, y, z, 0, OPEN);
  }
  /** Did you hear that? One asks, and if somebody goes to look he says so. */
  private heard({ soldier, position: [x, y, z], goes, ticks }: E<'heard'>) {
    const { mixer, bank } = this.scene, now = mixer.now, who = this.tribe(soldier);
    if (!who || who === 'lantern' || (now < this.heardAt && !goes)) return;
    this.heardAt = now + 2.4;
    const id = `calm:${who}.heard.${goes ? 2 : Math.floor(Math.random() * 2)}0`;
    if (bank.has(id)) mixer.play(id, x, y + 1.6, z, 5, OPEN, 1, goes ? ticks / 30 + 0.9 : ticks / 30);
  }
  private crash({ vehicle, position: [x, y, z], speed, load }: E<'crash'>) {
    const { mixer, garage } = this.scene;
    this.howling.delete(vehicle);
    garage.struck(vehicle);
    mixer.play('car.crash', x, y + 0.8, z, Math.min(5, speed / 3 - 2), OPEN);
    for (let i = 0; i < Math.min(3, load); i++) mixer.play('tank.clank', x, y + 1, z, 2, OPEN, 1, 0.09 + i * 0.13);
  }
  private hook({ player }: E<'hook'>) {
    const { mixer, me } = this.scene, [x, y, z] = this.of(player);
    mixer.play('hook.caught', x, y + 1, z, player === me ? 2 : 0, player === me ? FLAT : OPEN);
    if (player === me) mixer.play('player.hurt', 0, 0, 0, 0, 0, 1, 0.1);
  }
  private unhook({ player, how, position: [x, y, z] }: E<'unhook'>) {
    const { mixer, me } = this.scene, f = player === me ? FLAT : OPEN;
    if (how === 'over') return;
    mixer.play(how === 'torn' ? 'rope.torn' : 'rope.cut', x, y + 1, z, how === 'hit' ? -5 : 0, f);
    if (how === 'freed') mixer.play('gear', x, y + 1, z, 5, f);
  }

  /** What goes on for as long as it goes on: bodies on the ground, a rope that pulls, a pedal that is stuck. */
  update(dt: number) {
    const { ctx, mixer, me } = this.scene, now = mixer.now;
    for (const p of ctx.snapshot?.players ?? []) {
      const hooked = p.hooked !== undefined, pulls = p.dragging !== undefined;
      if (!hooked && !pulls) { this.at.delete(p.id); continue; }
      const [x, y, z] = p.position, last = this.at.get(p.id), pace = last ? Math.hypot(x - last[0], z - last[1]) / Math.max(0.001, dt) : 0;
      this.at.set(p.id, [x, z]);
      const own = p.id === me, slow = (this.dragged.get(p.id) ?? 0) * 0.85 + Math.min(4, pace) * 0.15;
      this.dragged.set(p.id, slow);
      if (slow > 0.15) mixer.hold(own ? 'drag:me' : `drag:${p.id}`, 'drag.loop', x, y + 0.2, z, Math.min(3, slow * 2 - 3), own ? FLAT : 0, 0.85 + slow * 0.08);
      // His heels catch on something every metre or so.
      if (pulls && (this.heels += pace * dt) > 1.1) { this.heels = Math.random() * 0.5 - 0.25; mixer.play(this.scene.ground(x, y, z), x, y, z, -4, own ? FLAT : 0, 0.8); mixer.play('gear', x, y + 0.4, z, -2, own ? FLAT : 0, 0.9); }
      if (hooked) mixer.hold(own ? 'rope:me' : `rope:${p.id}`, 'rope.strain', x, y + 0.8, z, 0, own ? FLAT : 0);
    }
    for (const [id, until] of this.howling) {
      const v = ctx.snapshot?.vehicles.find((q) => q.id === id);
      if (!v || now > until || !v.health) { this.howling.delete(id); continue; }
      this.scene.garage.howl(v);
    }
  }
}
