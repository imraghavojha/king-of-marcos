import type { SimEvent, SurfaceId, UnitId, Vec3, WeaponId } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { FLAT, NOW, OPEN, URGENT, travel } from './mixer.ts';
import { ROOMS } from './space.ts';

type Tail = 'small' | 'rifle' | 'shotgun' | 'big';
/** Recording, tail, level trim, and the seconds after the shot when the action is worked by hand. */
const GUNS: Partial<Record<WeaponId, [id: string, tail: Tail, db: number, rack: number]>> = {
  pistol: ['pistol', 'small', -1, 0], revolver: ['revolver', 'small', 1, 0], pumpShotgun: ['pumpShotgun', 'shotgun', 1, 0.24],
  doubleBarrel: ['doubleBarrel', 'shotgun', 2, 0], autoShotgun: ['autoShotgun', 'shotgun', 0, 0], huntingRifle: ['huntingRifle', 'rifle', 2, 0.34],
  leverAction: ['leverAction', 'rifle', 1, 0.17], carbine: ['carbine', 'rifle', -1.5, 0], battleRifle: ['battleRifle', 'rifle', 0.5, 0],
  fiftyCal: ['fiftyCal', 'big', 3, 0.5], beltFed: ['beltFed', 'rifle', -1, 0], grenadeLauncher: ['doubleBarrel', 'small', -7, 0],
};
const SHELLS = new Set<WeaponId>(['pumpShotgun', 'autoShotgun']);
/** Guns that go on while the finger stays: what the place says to one shot of theirs would lie under the next. */
const GOES_ON = new Set<WeaponId>(['carbine', 'battleRifle', 'beltFed', 'autoShotgun']);
/** From here on a friend's gun that fires by itself is a rattle somewhere, and no longer a blow. */
const APART = 15;
/** So long after his last shot a gun still counts as firing. */
const FIRING = 0.7;
interface Burst { at: number; n: number; due: number; x: number; y: number; z: number; db: number; own: boolean }
/** Shots of one gun closer together than this are one burst. */
const TOGETHER = 0.26;
/** What a unit sounds like as it gets ready to shoot, and how loud that has to be. */
const WARNING: Partial<Record<UnitId, [id: string, db: number]>> = {
  crossbowman: ['crossbow.wind', 5], pavise: ['crossbow.wind', 5], longbowman: ['bow.draw', 7], firePot: ['warn.firePot', 3], hookman: ['warn.hookman', 3],
  netter: ['warn.netter', 3], siphoneer: ['warn.siphoneer', 3], porter: ['warn.porter', 3], looter: ['warn.looter', 4], lantern: ['lantern.shutter', 4],
  engineer: ['treb.crank', 2], sapper: ['warn.sapper', 2],
};
const BREAK: Partial<Record<SurfaceId, string>> = { glass: 'break.glass', wood: 'break.wood', drywall: 'break.drywall', stucco: 'break.drywall', metal: 'break.metal', carpet: 'break.wood' };

/** Turns what happens in the simulation into sound. */
export class Fight {
  /** Rises with every shot and blast nearby, falls over a few seconds. The score listens to it. */
  heat = 0;
  /** When the roar of the last blast nearby will have faded enough to talk. */
  roarUntil = 0;
  private readonly scene: Scene;
  private tailAt = -1; private rollAt = -1;
  private readonly bursts = new Map<number, Burst>();
  private arrows = 0; private arrowsAt = -1; private volleyAt = -10;
  private shoutAt = -20;
  private lastRing = -20;
  private splashAt = -1;
  private riverCryAt = -1;
  private deafUntil = 0;
  private readonly bases = new Map<number, number>();
  /** Broken panels gathered over one frame, so a falling wall is one event and not two hundred. */
  private broken = 0; private bx = 0; private by = 0; private bz = 0;

  constructor(scene: Scene) { this.scene = scene; }

  reset() { this.splashAt = this.riverCryAt = -1; this.shoutAt = -20; this.bursts.clear(); this.heat = 0; this.roarUntil = 0; this.arrows = 0; this.broken = 0; }
  open() { this.bases.clear(); this.scene.ctx.level?.world.boxes.forEach((box) => { if (!this.bases.has(box.b)) this.bases.set(box.b, box.base); }); }

  events(events: SimEvent[]) {
    for (const e of events) {
      switch (e.type) {
        case 'shot': this.shot(e.weapon, e.shooter, e.origin); break;
        case 'soldierDeath': this.death(e); break;
        case 'projectile': this.projectile(e.kind, e.origin, e.velocity); break;
        case 'explosion': this.explosion(e.kind, e.position, e.radius); break;
        case 'panelBreak': this.panel(e.building, e.panel, e.point); break;
        case 'collapse': this.collapse(e.building, e.panels); break;
        case 'rangedWarning': this.warning(e.unit, e.position, e.player, e.ticks); break;
        case 'playerHurt': this.hurt(e.player, e.amount); break;
        case 'playerDowned': this.downed(e.player); break;
        case 'playerRevived': this.up(e.player); break;
        case 'pickup': if (e.player === this.scene.me) this.scene.mixer.play('pickup.gun'); break;
        case 'supply': this.supply(e.player, e.reward); break;
        case 'collapseWarning': this.groan(e.position, e.panels.length); break;
      }
    }
  }

  update(dt: number) {
    this.heat *= Math.exp(-dt / 3.2);
    const { mixer } = this.scene;
    if (this.arrows && mixer.now - this.arrowsAt > 0.12) this.arrows = 0;
    for (const [who, b] of this.bursts) { if (b.n > 2 && b.due && mixer.now > b.due) this.answer(b); if (mixer.now - b.at > 2) this.bursts.delete(who); }
    if (this.broken) {
      const n = this.broken, x = this.bx / n, y = this.by / n, z = this.bz / n;
      this.broken = 0;
      if (n > 5) this.fall(x, y, z, n);
    }
  }

  private shot(weapon: WeaponId, shooter: number, [x, y, z]: Vec3) {
    this.scene.film.startle();
    const { mixer, bank, space, me, quietGuns } = this.scene, own = shooter === me, gun = GUNS[weapon];
    if (!gun) { this.swing(weapon, own, x, y, z); return; }
    const [id, tail, trim, rack] = gun, d = own ? 0 : mixer.distance(x, y, z);
    // Yours is the nearest to your ear. A friend's, five metres off, is the second loudest thing there is, and not the first.
    const db = trim - (own ? 0 : 6);
    this.heat = Math.min(1, this.heat + (own ? 0.16 : 0.09) / (1 + d / 60));
    if (quietGuns && weapon === 'pistol') {
      if (own) mixer.play('gun.suppressed.close', x, y, z, 0, FLAT); else mixer.play(d < 30 ? 'gun.suppressed.close' : 'gun.suppressed.far', x, y, z);
      return;
    }
    if (d < 90) this.scene.mass.startle(0.3);
    // One gun, one burst. A man who holds the trigger does not hit the same millisecond twice, and he and the gun give a little.
    let b = this.bursts.get(shooter); const gap = b ? mixer.now - b.at : 9;
    if (!b) this.bursts.set(shooter, (b = { at: 0, n: 0, due: 0, x, y, z, db: 0, own }));
    b.n = gap < TOGETHER ? b.n + 1 : 1; b.at = mixer.now; b.x = x; b.y = y; b.z = z; b.db = db; b.due = mixer.now + Math.max(0.13, Math.min(0.3, gap < TOGETHER ? gap * 1.6 : 0.2));
    const on = b.n > 1, late = on ? Math.random() * (own ? 0.013 : 0.03) : 0, tone = on ? 0.95 + Math.random() * 0.1 : 1;
    // The first shot of a burst is the loud one. Those after it have no edge, no two are as loud as each other, and now and then one of them stands out.
    const auto = GOES_ON.has(weapon) && bank.has(`gun.${id}.burst`), some = on ? -1.5 - Math.min(3, 0.8 * (b.n - 1)) + (Math.random() < 0.18 ? 2.5 : -Math.random() * 3) : 0;
    // One ear follows two guns, not four: yours and the nearest. Whoever fires behind those two at the same time is part of the distance.
    const behind = own ? 0 : this.nearer(shooter, d), back = behind * 5;
    if (own) mixer.play(`gun.${id}.${on && auto ? 'burst' : 'close'}`, x, y, z, db + some, FLAT, tone, late);
    else if (auto && (d > APART || behind)) {
      const far = Math.max(0, Math.min(1, (d - 45) / 60));
      if (far < 0.95) mixer.play(`gun.${id}.away`, x, y, z, db + some - back + 10 * Math.log10(1 - far), 0, tone, late);
      if (far > 0.05) mixer.play(`gun.${id}.far`, x, y, z, db + some - back + 10 * Math.log10(far), 0, tone, late);
    }
    else {
      // Three recordings at three distances, crossed over so that power stays even.
      const near = behind ? 0 : Math.max(0, Math.min(1, (26 - d) / 20)), far = Math.max(0, Math.min(1, (d - 50) / 70)), mid = Math.max(0, 1 - near - far);
      if (near > 0.05) mixer.play(`gun.${id}.${on && auto ? 'burst' : 'close'}`, x, y, z, db + some + 10 * Math.log10(near), 0, tone, late);
      if (mid > 0.05) mixer.play(`gun.${id}.mid`, x, y, z, db + some - back + 10 * Math.log10(mid), 0, tone, late);
      if (far > 0.05) mixer.play(`gun.${id}.far`, x, y, z, db + some - back + 10 * Math.log10(far), 0, tone, late);
    }
    // What the chest gets. Below 250 Hz, and only from near by. Of a burst the first, and then every third or so.
    if (behind || (on && Math.random() < 0.65)) { /* the others are enough */ }
    else if (own) mixer.play(`gun.body.${tail}`, x, y, z, some * 1.4, FLAT, tone, late); else if (d < 48) mixer.play(`gun.body.${tail}`, x, y, z, db + some - 2 - 8 * Math.max(0, (d - 20) / 28), 0, tone, late);
    // The place answers a single shot at once. In a burst it says it once, when the last one is out (answer).
    if (!on && mixer.now - this.tailAt > (own ? 0.3 : 0.45)) {
      this.tailAt = mixer.now;
      const place = own || d < 25 ? space.place : space.indoors > 0.5 ? 'street' : space.place;
      const quiet = own ? (GOES_ON.has(weapon) ? -4 : 0) : -4 - Math.min(12, d / 9);
      const room = ROOMS[place];
      mixer.play(`tail.${weapon === 'fiftyCal' ? 'big' : tail}.${room.tail}`, x, y, z, db + quiet + room.trim, FLAT, 1, own ? 0.008 : travel(d) + 0.03);
    }
    if (own || d < 7) {
      const flags = own ? FLAT : 0;
      // With the combat module running, touch.ts plays both on the frame they are drawn in.
      if (rack && !this.scene.touch.linked) mixer.play(`mech.${id}.rack`, x, y, z, 0, flags, 1, rack);
      if (!this.scene.touch.linked && weapon !== 'revolver' && weapon !== 'doubleBarrel') mixer.play(SHELLS.has(weapon) ? 'shell.shotgun' : 'shell.brass', x + 0.8, y - 1.4, z, 0, NOW, 1, rack + 0.42 + Math.random() * 0.2);
    }
  }

  /** The burst is over. Now one hears where one is: a street hands it from house to house, a field lets it go. */
  private answer(b: Burst) {
    const { mixer, space } = this.scene, d = b.own ? 0 : mixer.distance(b.x, b.y, b.z); b.due = 0;
    // Between four near walls the answer is in the shot itself. One that came after it would be a knock on a door.
    if (space.place === 'stair' || space.place === 'room') return;
    if (d > 260 || (!b.own && mixer.now < this.rollAt)) return;
    this.rollAt = mixer.now + 0.9;
    const room = ROOMS[b.own || d < 25 || space.indoors <= 0.5 ? space.place : 'street'];
    mixer.play(`roll.${room.tail}`, b.x, b.y, b.z, b.db + room.trim + Math.min(3, b.n * 0.5 - 2) - (b.own ? 0 : 5 + Math.min(13, d / 11)), FLAT, 0.96 + Math.random() * 0.08, travel(d));
  }

  /** How many others are firing right now and are nearer to you than this one. You yourself are nobody's rival: your gun is a layer of its own. */
  private nearer(shooter: number, d: number) {
    const { mixer } = this.scene; let n = 0;
    for (const [who, o] of this.bursts) if (who !== shooter && !o.own && mixer.now - o.at < FIRING && mixer.distance(o.x, o.y, o.z) < d) n++;
    return n;
  }

  private swing(weapon: WeaponId, own: boolean, x: number, y: number, z: number) {
    const { mixer } = this.scene, f = own ? FLAT : 0;
    if (weapon === 'poleaxe') mixer.play('pole.swing', x, y, z, 0, f);
    else if (weapon === 'knife') mixer.play('blade.swing', x, y, z, -2, f);
    else if (weapon === 'crossbow') mixer.play('crossbow.loose', x, y, z, 3, f);
    else if (weapon === 'firework') mixer.play('firework.rise', x, y, z, 0, f);
    else mixer.play('shove', x, y, z, -3, f);
  }

  private death(e: Extract<SimEvent, { type: 'soldierDeath' }>) {
    const { mixer, voices } = this.scene, [x, y, z] = e.position, heavy = e.unit === 'knight' || e.unit === 'boss' || e.unit === 'porter' || e.unit === 'cavalry';
    if (e.cause === 'vehicle') mixer.play('car.body', x, y, z);
    if (e.unit === 'dog') { mixer.play('dog.yelp', x, y, z); return; }
    if (e.unit === 'cavalry') mixer.play(Math.random() < 0.6 ? 'horse.scream' : 'horse.fall', x, y, z);
    if (e.cause === 'crush') mixer.play('crush', x, y, z);
    this.scene.mass.fell(x, y, z); this.scene.solo.fell(x, y, z);
    if (e.unit === 'drummer') this.scene.tide.down(x, y, z);
    // Whom they looked up to. Then even the back rows know it.
    if (e.unit === 'boss') { this.scene.mass.still(2.6, 0.5); this.scene.music.hush(5, 0.12); } else if (e.unit === 'sergeant' || e.unit === 'bearer') this.scene.mass.still(1.3, 0.35, 0.7);
    // The crest can carry a whole file away at once. Hear the nearby entries into water,
    // not a second landing on stone for every man downstream.
    const flood = this.scene.ctx.snapshot?.flood;
    if (e.cause === 'fall' && this.scene.mission.startsWith('07') && flood && flood.crest > 0 &&
        flood.frontZ > flood.startZ && this.scene.ground(x, y, z) === 'foot.water') {
      if (!this.scene.touch.grounded && mixer.now >= this.splashAt && mixer.distance(x, y, z) < 13) {
        this.splashAt = mixer.now + 0.48 + Math.random() * 0.32;
        mixer.play('splash.big', x, y, z, heavy ? -4 : -8, 0, heavy ? 0.85 : 1);
      }
      // A file swept away together used to sustain a chord of cries across the first breath of air.
      if (mixer.now >= this.riverCryAt && mixer.distance(x, y, z) < 9) {
        this.riverCryAt = mixer.now + 1.85;
        voices.pain(x, y + 1.4, z, true, e.look, e.unit);
      }
      return;
    }
    if (!this.scene.touch.grounded) mixer.play(heavy ? 'plate.fall' : 'body.fall', x, y - 0.8, z, 0, 0, 1, 0.38 + Math.random() * 0.25);
    voices.pain(x, y + 1.4, z, true, e.look, e.unit);
  }

  private projectile(kind: string, origin: Vec3, velocity: Vec3) {
    const { mixer } = this.scene, [x, y, z] = origin, now = mixer.now;
    if (kind === 'boulder') { mixer.play('treb.release', x, y, z); this.pass('boulder.pass', origin, velocity, 30, 1.2, 0); return; }
    if (kind === 'rocket') { mixer.play('firework.rise', x, y, z); return; }
    if (kind === 'grenade') this.scene.friends.thrown(origin);
    if (kind === 'grenade' || kind === 'bottle' || kind === 'brick' || kind === 'phone') { mixer.play('shove', x, y, z, -4); return; }
    if (kind === 'firePot') { mixer.play('porter.throw', x, y, z, -4); return; }
    this.arrows++;
    this.arrowsAt = now;
    if (kind === 'arrow' && this.arrows >= 5) {
      if (now - this.volleyAt < 1.2) return;
      this.volleyAt = now;
      // A whole line looses, the sky fills, and it lands around you when the arrows do.
      mixer.play('volley.loose', x, y, z, 2, OPEN);
      const { ear } = mixer, flight = Math.max(0.4, Math.hypot(ear.x - x, ear.z - z) / Math.max(12, Math.hypot(velocity[0], velocity[2])));
      const px = ear.x + (x - ear.x) * 0.12, pz = ear.z + (z - ear.z) * 0.12;
      this.scene.friends.volley(origin[0] + velocity[0] * flight, origin[2] + velocity[2] * flight, flight);
      mixer.play('volley.pass', px, ear.y + 9, pz, 2, OPEN | URGENT | NOW, 1, Math.max(0, flight - 1.3));
      mixer.play('volley.land', px, ear.y - 1, pz, 1, OPEN | NOW, 1, flight);
      return;
    }
    if (this.arrows < 5) mixer.play(kind === 'bolt' ? 'crossbow.loose' : 'bow.loose', x, y, z);
    this.pass(kind === 'bolt' ? 'bolt.pass' : 'arrow.pass', origin, velocity, 5, 0.12, 4.9);
  }

  /** Something flies by: play it where and when it comes closest to the ear. `lead` is the build-up in the recording. */
  private pass(id: string, o: Vec3, v: Vec3, reach: number, lead: number, drop: number) {
    const { mixer } = this.scene, e = mixer.ear, speed = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
    if (speed < 1) return;
    const t = ((e.x - o[0]) * v[0] + (e.y - o[1]) * v[1] + (e.z - o[2]) * v[2]) / speed;
    if (t < 0.02 || t > 6) return;
    const x = o[0] + v[0] * t, y = o[1] + v[1] * t - drop * t * t, z = o[2] + v[2] * t;
    if ((x - e.x) ** 2 + (y - e.y) ** 2 + (z - e.z) ** 2 < reach * reach) mixer.play(id, x, y, z, 0, NOW, 1, Math.max(0, t - lead));
  }

  private explosion(kind: string, [x, y, z]: Vec3, radius: number) {
    const { mixer, space } = this.scene, d = mixer.distance(x, y, z);
    this.scene.film.startle();
    this.heat = Math.min(1, this.heat + 0.5 / (1 + d / 80));
    if (kind === 'firework') { mixer.play('firework.burst', x, y, z, 2, OPEN); return; }
    const size = Math.max(-4, Math.min(3, (radius - 5) * 0.8));
    if (d < 40 && kind !== 'firePot') this.roarUntil = mixer.now + 3.6;
    if (d < 130) mixer.play(`blast.${kind}`, x, y, z, size);
    if (d > 70) mixer.play('blast.far', x, y, z, size + (d < 130 ? -4 : 2));
    if (d < 220) mixer.play(`tail.big.${ROOMS[space.place].tail}`, x, y, z, size - Math.min(16, d / 11), FLAT, 0.92, travel(d) + 0.04);
    if (kind === 'firePot') mixer.play('fire.catch', x, y, z, 0, 0, 1, 0.08);
    if (d < 14 && kind !== 'firePot') mixer.play('rubble.trickle', x, y, z, -2, 0, 1, 0.5);
    // Whoever is near it and on his feet goes down behind his arms. Cloth and gear, just after the flash, as the picture does it (motion/peril.ts).
    for (const p of this.scene.ctx.snapshot?.players ?? []) {
      const far = Math.hypot(p.position[0] - x, p.position[2] - z), own = p.id === this.scene.me; if (far > radius + 9 || p.health <= 0 || p.vehicle !== null || (p.stance !== 'stand' && p.stance !== 'crouch')) continue;
      mixer.play('duck', p.position[0], p.position[1] + 1, p.position[2], own ? -4 : 0, own ? FLAT : 0, 1, 0.12 + Math.random() * 0.05);
    }
    if (d < 6 && mixer.now - this.lastRing > 14) { this.lastRing = mixer.now; mixer.play('tinnitus', 0, 0, 0, d < 3.5 ? 0 : -6); this.deafUntil = mixer.now + 2.4; }
  }

  /** 1 normally, less for a moment after a blast at your feet. */
  get hearing() { const left = this.deafUntil - this.scene.mixer.now; return left > 0 ? 1 - 0.72 * Math.min(1, left / 1.6) : 1; }

  private panel(building: number, panel: number, [x, y, z]: Vec3) {
    const base = this.bases.get(building), box = base === undefined ? undefined : this.scene.ctx.level!.world.boxes[base + panel];
    this.scene.film.startle();
    this.broken++; this.bx += x; this.by += y; this.bz += z;
    const { mixer } = this.scene, surface = box?.panel.surface ?? 'brick', door = box?.panel.kind === 'door' && surface !== 'glass';
    if (this.broken > 4) return;
    mixer.play(door ? 'door.break' : BREAK[surface] ?? 'break.masonry', x, y, z, 0, OPEN);
    // The panes come down after they break, and not before they reach the floor.
    if (surface === 'glass' && this.broken < 3) {
      const w = this.scene.ctx.world, floor = w?.floorBelow?.(x, z, y) ?? w?.groundHeight(x, z) ?? y - 1.2, drop = Math.max(0.3, Math.min(40, y - floor));
      mixer.play('glass.fall', x, floor + 0.1, z, Math.min(3, drop * 0.5 - 2), 0, 1, Math.sqrt((2 * drop) / 9.81));
    }
  }

  private collapse(building: number, panels: number[]) {
    const base = this.bases.get(building), boxes = this.scene.ctx.level?.world.boxes;
    if (base === undefined || !boxes) return;
    for (const p of panels) { const c = boxes[base + p]?.panel.center; if (c) { this.broken++; this.bx += c[0]; this.by += c[1]; this.bz += c[2]; } }
  }

  private fall(x: number, y: number, z: number, n: number) {
    const { mixer } = this.scene, d = mixer.distance(x, y, z), size = Math.min(5, Math.log2(n / 6));
    this.heat = Math.min(1, this.heat + 0.3);
    if (n > 14) mixer.play('collapse.start', x, y, z, size - 3);
    mixer.play(d > 180 ? 'collapse.far' : 'collapse.fall', x, y, z, size - 3, 0, 1, n > 14 ? 0.35 : 0);
    if (n > 30) this.scene.after.big(x, y, z, Math.min(1, 0.2 + n / 110));
    // What settles after a small one. After a big one comes silence (after.ts).
    if (n > 14 && d < 160) { if (n <= 30) mixer.play('collapse.settle', x, y - 2, z, size - 4, 0, 1, 3.2); this.scene.cues.falling(x, y, z); }
  }

  private warning(unit: UnitId, [x, y, z]: Vec3, player: number, ticks: number) {
    const w = WARNING[unit];
    const { mixer, me } = this.scene, mine = player === me;
    if (!w) {
      // An ordinary man behind you, a third of a second before he strikes. Sharp, close, and from where he stands.
      const repeat = unit !== 'dog' && mixer.now < this.shoutAt;
      if (unit !== 'dog' && !repeat) this.shoutAt = mixer.now + 1.6 + Math.random() * 1.2;
      // The second attacker still warns from his side. Keep the attack cue when words have the foreground.
      const cloth = repeat || this.scene.cues.speaks || mixer.now < this.scene.friends.until;
      mixer.play(unit === 'dog' ? 'dog.growl' : cloth ? 'blade.swing' : 'strike.shout', x, y + 0.2, z, (mine ? 2 : -4) - (cloth ? 4 : 0), mine ? URGENT | NOW | OPEN : 0);
      return;
    }
    // Aimed at you: never lost in the noise. Aimed at a friend: an ordinary sound. The end lands on the shot.
    mixer.play(w[0], x, y, z, mine ? w[1] : 0, mine ? URGENT | NOW : 0, Math.max(0.8, Math.min(1.7, 1.75 / Math.max(0.5, ticks / 30))));
    if (mine && unit === 'longbowman') this.scene.voices.order(x, y, z);
  }

  /** Taken by walking over it: a small sound for you, a smaller one from a friend. */
  private supply(player: number, reward: 'ammo' | 'heal' | 'repair') {
    const { mixer, me, ctx } = this.scene;
    if (player === me) { mixer.play(`pickup.${reward}`); return; }
    const p = ctx.snapshot?.players.find((q) => q.id === player)?.position;
    if (p) mixer.play('gear', p[0], p[1] + 1, p[2]);
  }

  /** The structure complains for a second before it goes. */
  private groan([x, y, z]: Vec3, panels: number) { this.scene.mixer.play('collapse.start', x, y, z, Math.min(5, panels / 12), URGENT); }

  private hurt(player: number, amount: number) {
    const { mixer, me } = this.scene;
    if (player !== me) return;
    mixer.play('player.hurt', 0, 0, 0, Math.min(3, amount / 10 - 2));
    this.heat = Math.min(1, this.heat + 0.25);
  }
  private downed(player: number) {
    const { mixer, me, friends } = this.scene;
    if (player === me) mixer.play('player.down'); else friends.say('down', player);
  }
  private up(player: number) { if (player === this.scene.me) this.scene.mixer.play('player.up'); }
}
