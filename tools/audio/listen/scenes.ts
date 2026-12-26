// Runs the game's own sound engine offline with scripted soldiers and events. Nothing here can reach the speakers.
import { assetsWith } from './pack.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { Scene } from '../../../src/client/audio/engine.ts';
import { wake } from '../../../src/client/stage/film/scenes/wake.ts';
import { title } from '../../../src/client/stage/film/scenes/overpass.ts';
import { below, caught } from '../../../src/client/stage/film/scenes/gladiator.ts';
import { pen } from '../../../src/client/stage/film/scenes/quiet-floor.ts';
import { point } from '../../../src/client/stage/film/tracks.ts';
import type { Place } from '../../../src/client/audio/space.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import type { SimEvent, SurfaceId, UnitId, Vec3, WeaponId } from '../../../src/shared/types.ts';

const A = (a: (typeof ANIMS)[number]) => ANIMS.indexOf(a), U = (u: UnitId) => UNITS.indexOf(u);
const HOUSE = { pilgrims: 0, redBoar: 3, orsola: 6, guild: 9, lantern: 12, household: 15 };
type Side = keyof typeof HOUSE;
interface Man { unit: number; anim: number; x: number; y: number; z: number; vx: number; vz: number; look: number; id: number; pose: number }

class Stage {
  men: Man[] = []; events: SimEvent[] = []; t = 0; tick = 0; health = 100; ammo = 15; weapon: WeaponId = 'pistol'; reloading = false; at: Vec3 = [0, 0, 0]; speed = 0; heading = 0;
  keepCamera = false;
  scene!: Scene; serial = 1; place: Place = 'street'; indoors = 0; surface: SurfaceId | '' = ''; vehicles: any[] = []; friends: any[] = []; smoke: any[] = [];
  friend(id: number, character: string, x: number, z: number) { const p = { id, character, position: [x, 0, z], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 20, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0 }; this.friends.push(p); return p as any; }
  add(unit: UnitId, side: Side, x: number, z: number, anim: (typeof ANIMS)[number] = 'idle', vx = 0, vz = 0, y = 0, pose = 0) { const m = { unit: U(unit), anim: A(anim), x, y, z, vx, vz, look: (HOUSE[side] << 10) | Math.floor(Math.random() * 1023), id: this.serial++, pose }; this.men.push(m); return m; }
  shoot(weapon: WeaponId = this.weapon) { this.weapon = weapon; this.ammo--; this.events.push({ type: 'shot', shooter: 0, weapon, origin: [...this.at], direction: [0, 0, -1], seed: 1 }); }
  hit(surface: SurfaceId, position: Vec3, energy = 90) { this.events.push({ type: 'impact', position, normal: [0, 1, 0], surface, energy, seed: 1 }); }
  kill(m: Man | undefined) { if (!m) return; m.anim = A('death'); this.events.push({ type: 'soldierHit', soldier: m.id, position: [m.x, m.y + 1.3, m.z], impulse: [0, 0, 0], part: 'torso', armor: Math.random() < 0.3 ? 'pierce' : 'none' }, { type: 'soldierDeath', soldier: m.id, unit: UNITS[m.unit], look: m.look, position: [m.x, m.y + 1, m.z], yaw: 0, impulse: [0, 0, 0], cause: 'bullet' }); }
  nearest() { return this.men.filter((m) => m.anim !== A('death')).sort((a, b) => a.x ** 2 + a.z ** 2 - b.x ** 2 - b.z ** 2)[0]; }
  signal(phase: string) { this.events.push({ type: 'mission', id: this.scene.mission, phase }); }
}
interface Script { seconds: number; mission: string; weather?: any; hour?: number; place: Place; indoors: number; music?: boolean; surface?: SurfaceId; lines?: readonly (readonly [string, string, number?])[]; start?(s: Stage): void; step(s: Stage, dt: number, every: (seconds: number, offset?: number) => boolean): void }
const at = (s: Stage, time: number) => s.t >= time && s.t - 1 / 30 < time;
const rush = (s: Stage, n: number, x: number, z: number, wide: number, side: Side, units: UnitId[]) => { for (let i = 0; i < n; i++) { const m = s.add(units[i % units.length], side, x + (Math.random() - 0.5) * wide, z - Math.random() * wide * 0.4, 'run'); const d = Math.hypot(m.x, m.z), v = 3 + Math.random(); m.vx = (-m.x / d) * v; m.vz = (-m.z / d) * v; } };
const meet = (s: Stage, stop = 2.2) => { for (const m of s.men) if (m.anim === A('run') && Math.hypot(m.x - s.at[0], m.z - s.at[2]) < stop) { m.vx = m.vz = 0; m.anim = A('attackHigh'); } };

function film(skipAt: number): Script['step'] {
  const START = 0.5, { origin, yaw } = wake.place, c = Math.cos(yaw), q = Math.sin(yaw), world = (p: Vec3): Vec3 => [origin[0] + p[0] * c + p[2] * q, origin[1] + p[1], origin[2] - p[0] * q + p[2] * c];
  let noise = 0, line = 0, over = false;
  return (s) => {
    const t = s.t - START, scene = s.scene, ctx = scene.ctx as any;
    if (t < 0) { noise = line = 0; over = false; return; }
    ctx.film ??= {}; Object.assign(ctx.film, { active: !over && t < Math.max(wake.home[1], wake.control), holds: !over && t < wake.control });
    if (!over && t >= skipAt) { over = true; scene.film.hear(null); }
    if (over) return;
    for (const n = wake.noises!; noise < n.length && t >= n[noise].at; noise++) scene.film.hear({ id: n[noise].id, position: world(n[noise].position), scene: true });
    for (const l = wake.lines!; line < l.length && t >= l[line].at; line++) scene.film.hear({ id: `voice/${l[line].speaker}/${line + 1}`, position: origin, scene: true, seconds: l[line].seconds, text: l[line].text });
    const shot = [...wake.shots].reverse().find((k) => t >= k.at)!, eye = world(point(shot.eye, t)), to = world(point(shot.look, t)), d = Math.hypot(to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]), m = ctx.camera.matrixWorld.elements;
    Object.assign(ctx.camera.position, { x: eye[0], y: eye[1], z: eye[2] }); m[8] = (eye[0] - to[0]) / d; m[9] = (eye[1] - to[1]) / d; m[10] = (eye[2] - to[2]) / d; s.keepCamera = true;
    if (t < wake.control) { s.at[0] = eye[0]; s.at[1] = eye[1] - 1.5; s.at[2] = eye[2]; }
    s.speed = t > wake.control + 1.6 && t < wake.control + 3 ? 1.6 : 0;
  };
}
/** A scene whose sounds are recordings: only its clock and its sounds are needed, no camera. */
function reel(of: { noises?: { at: number; id: string; position: Vec3 }[] }): Script['step'] {
  let n = 0;
  return (s) => { const t = s.t - 0.5, all = of.noises!; if (t < 0) { n = 0; return; } ((s.scene.ctx as any).film ??= {}).active = true; for (; n < all.length && t >= all[n].at; n++) s.scene.film.hear({ id: all[n].id, position: all[n].position, scene: true }); };
}
const SAID = [...['kill', 'door', 'burn', 'free', 'cut', 'steal', 'hold', 'leave'].map((g) => `encounter/shields/${g}`), ...['roof', 'blast', 'far', 'still', 'run', 'officer', 'wheels', 'indoors'].map((h) => `answer/${h}/seen`), 'answer/far/over', 'band/shields/form', 'band/shields/close', 'band/shields/volley', 'band/shields/charge', 'band/shields/broken'];
function said(s: Stage) { const n = Math.floor(s.t / 4); if (SAID[n] && at(s, n * 4 + 1)) s.events.push({ type: 'mission', id: s.scene.mission, phase: SAID[n], at: [30, 0, s.at[2] - 40] }); }
export const SCENES: Record<string, Script> = {
  contact: { seconds: 36, mission: 'yard', place: 'street', surface: 'concrete', indoors: 0, hour: 21, step(s) {
    const n = Math.floor(s.t / 6), t = s.t % 6;
    s.surface = (['concrete', 'wood', 'metal', 'grass', 'snow', 'tile'] as const)[n];
    s.speed = t < 1.4 ? 1.6 : t < 2.7 ? 3.5 : t < 3.8 ? 6 : 0;
    if (at(s, n * 6 + 4.4)) s.scene.touch.landed('body', 1, 0, s.at[2] - 1, n % 2 ? 8 : 5);
  } },
  kitchen: { seconds: 13, mission: '01-quiet-hours', place: 'street', indoors: 0, hour: 21, weather: 'rain', step(s) {
    if (at(s, 3.2)) s.events.push({ type: 'line', speaker: 'mechanic', id: 'That was my kitchen.' });
  } },
  stairwell: { seconds: 26, mission: '01-quiet-hours', place: 'stair', indoors: 1, hour: 6, step(s, _dt, every) {
    if (at(s, 1.5)) rush(s, 5, 2, -9, 4, 'pilgrims', ['levy', 'levy', 'penitent']);
    if (at(s, 13)) rush(s, 5, -2, -9, 4, 'redBoar', ['manAtArms', 'levy']);
    s.speed = s.t < 2 || (s.t > 10.5 && s.t < 12.5) ? 2.4 : 0; meet(s);
    if (s.t > 3 && s.t < 9.6 && every(0.62)) { s.shoot('pistol'); if (Math.random() < 0.6) s.kill(s.nearest()); else s.hit('concrete', [1, 1, -5]); }
    if (at(s, 9.9)) s.reloading = true; if (at(s, 11.3)) { s.reloading = false; s.ammo = 15; }
    if (s.t > 14.2 && s.t < 22 && every(0.8)) { s.shoot('pistol'); if (Math.random() < 0.55) s.kill(s.nearest()); else s.hit(Math.random() < 0.5 ? 'metal' : 'stucco', [-1, 1, -4]); }
    if (at(s, 16.4)) { s.events.push({ type: 'playerHurt', player: 0, from: [0, 1, -2], amount: 30 }); s.health = 40; }
  } },
  charge: { seconds: 44, mission: 'yard', place: 'open', indoors: 0, start(s) { rush(s, 220, 0, -150, 90, 'pilgrims', ['levy', 'levy', 'spearman', 'manAtArms']); rush(s, 60, 60, -150, 50, 'household', ['manAtArms', 'knight']); s.add('drummer', 'pilgrims', -10, -120, 'walk', 0, 1.2); s.add('hornblower', 'household', 30, -90, 'idle'); }, step(s, _dt, every) {
    meet(s, 3);
    const horn = s.men.find((m) => m.unit === U('hornblower'))!; if (at(s, 2)) horn.anim = A('cheer'); if (at(s, 3.8)) horn.anim = A('idle');
    if (at(s, 9)) for (let i = 0; i < 24; i++) s.events.push({ type: 'projectile', kind: 'arrow', id: i, origin: [i * 2 - 24, 2, -110], velocity: [0, 22, 32] });
    if (at(s, 7.6)) s.events.push({ type: 'rangedWarning', soldier: 1, player: 0, unit: 'longbowman', position: [5, 1.4, -110], ticks: 42 });
    if (s.t > 13 && s.t < 40 && (s.t % 5) < 3.2 && every(0.0834)) { s.shoot('carbine'); if (Math.random() < 0.35) s.kill(s.nearest()); else if (Math.random() < 0.4) s.hit('dirt', [2, 0, -20]); }
    if (at(s, 20) || at(s, 30.2)) { s.events.push({ type: 'explosion', position: [4, 0, -17], radius: 6, kind: 'grenade', seed: 1 }); for (let i = 0; i < 8; i++) s.kill(s.nearest()); }
    if (at(s, 38)) for (const m of s.men) if (m.anim !== A('death')) { m.anim = A('flee'); m.vx = m.x * 0.05; m.vz = -4.5; }
  } },
  cavalry: { seconds: 20, mission: 'yard', place: 'street', indoors: 0, start(s) { for (let i = 0; i < 14; i++) s.add('cavalry', 'orsola', 5 + (i % 3) * 2, -130 - i * 3, 'mountedCharge', 0, 12.5); s.add('dog', 'orsola', 3, -120, 'run', 0, 12); }, step(s, _dt, every) {
    if (s.t > 7 && s.t < 14 && every(1.15)) { s.shoot('huntingRifle'); if (Math.random() < 0.7) s.kill(s.nearest()); }
  } },
  collapse: { seconds: 22, mission: 'yard', place: 'street', indoors: 0, step(s) {
    if (at(s, 1.5)) s.events.push({ type: 'explosion', position: [6, 1, -26], radius: 8, kind: 'dynamite', seed: 1 });
    if (at(s, 1.6)) for (let i = 0; i < 9; i++) s.events.push({ type: 'panelBreak', building: 0, panel: i, impulse: [0, 0, 0], point: [6 + i, 2, -28], seed: 1 });
    if (at(s, 3.4)) for (let i = 0; i < 90; i++) s.events.push({ type: 'panelBreak', building: 0, panel: i, impulse: [0, 0, 0], point: [i / 6, 1 + i / 12, -30], seed: 1 });
    if (at(s, 9)) for (let i = 0; i < 20; i++) s.events.push({ type: 'panelBreak', building: 0, panel: i, impulse: [0, 0, 0], point: [-4 + i / 3, 5, -32], seed: 1 });
  } },
  // One gun, one shot and then a burst, from 5, 20, 60, 140 and 300 m. With your eyes shut you know which is which.
  distance: { seconds: 22, mission: 'yard', place: 'street', indoors: 0, step(s, _dt, every) {
    const k = Math.floor(s.t / 4.2), t = s.t % 4.2, d = [5, 20, 60, 140, 300][k]; if (!d) return;
    const shot = () => s.events.push({ type: 'shot', shooter: 9, weapon: 'battleRifle', origin: [d * 0.5, 1.5, -d * 0.87], direction: [0, 0, 1], seed: 1 });
    if (t >= 0.5 && t < 0.5 + 1 / 30) shot(); if (t > 1.9 && t < 2.75 && every(0.1)) shot();
  } },
  // One horse: past you at a walk, a trot and a canter, on the road and then on grass. At 25 s one comes from behind, and is there at 31. Then five of them.
  ride: { seconds: 46, mission: 'yard', place: 'street', indoors: 0, surface: 'asphalt', step(s) {
    ([[0.5, 1.5, -5, 4], [6, 3.6, -9, 5], [11, 7, -16, 5]] as const).forEach(([t, v, x, z]) => { if (at(s, t)) { s.men = []; s.add('cavalry', 'orsola', x, -z, v < 2 ? 'walk' : 'mountedCharge', v, 0); } });
    if (at(s, 16)) { s.surface = 'grass'; s.men = []; s.add('cavalry', 'orsola', -24, -6, 'mountedCharge', 7, 0); }
    if (at(s, 24)) { s.surface = 'asphalt'; s.men = []; s.add('cavalry', 'orsola', 2, 72, 'mountedCharge', -0.2, -10.4); }
    if (at(s, 34)) { s.men = []; for (let i = 0; i < 9; i++) s.add('cavalry', 'orsola', -4 + (i % 3) * 3, -95 - i * 5, 'mountedCharge', 0, 12); }
  } },
  // A wing of the house comes down 30 m away, with people around. Nobody fights. Then nothing for a minute and a half but what is left of it.
  aftermath: { seconds: 104, mission: 'yard', place: 'street', indoors: 0, hour: 9, start(s) { for (let i = 0; i < 7; i++) s.add('levy', 'pilgrims', -10 + i * 4, -18 - (i % 3) * 4, 'idle', 0, 0, 0, 8); }, step(s) {
    if (at(s, 4)) { s.events.push({ type: 'mission', id: s.scene.mission, phase: 'big/warning', at: [3, 0, -30] }); s.events.push({ type: 'collapseWarning', building: 0, position: [3, 6, -30], panels: Array.from({ length: 40 }, (_, i) => i) } as any); }
    if (at(s, 6)) { s.events.push({ type: 'mission', id: s.scene.mission, phase: 'big/wing', at: [3, 0, -30] }); for (let i = 0; i < 120; i++) s.events.push({ type: 'panelBreak', building: 0, panel: i, impulse: [0, 0, 0], point: [i / 8 - 4, 1 + i / 12, -30], seed: 1 }); }
    if (at(s, 9)) s.events.push({ type: 'mission', id: s.scene.mission, phase: 'big/over', at: [3, 0, -30] });
  } },
  // A field with a hundred and forty men on it, thirty metres and more away, a few shots, some who fall, and from 8 s on a block of twenty-four that marches at you from 85 m.
  field: { seconds: 46, mission: 'yard', place: 'open', indoors: 0, start(s) { for (let i = 0; i < 140; i++) { const a = (Math.random() - 0.5) * 1.9, d = 26 + 40 * Math.random(); (s.add(i % 3 ? 'levy' : 'manAtArms', 'redBoar', Math.sin(a) * d, -Math.cos(a) * d, 'idle') as any).k = i; } }, step(s, _dt, every) {
    if (at(s, 8)) for (let i = 0; i < 24; i++) s.add('spearman', 'household', 14 + (i % 6) * 1.1, -84 - Math.floor(i / 6) * 1.4, 'walk', 0, 1.7);
    for (const m of s.men) { const k = (m as any).k; if (k === undefined || m.anim === A('death')) continue; const q = (s.t * 30 + k * 13) % 260; m.anim = q < 34 ? A('cheer') : q < 110 ? A('walk') : q < 140 && k % 5 === 0 ? A('attackHigh') : A('idle'); m.vz = q >= 34 && q < 110 ? 0.3 : 0; }
    if (every(4.7, 5)) { s.shoot('huntingRifle'); s.kill(s.nearest()); } for (let f = 1; f < 4; f++) if (every(2.6 + f * 1.3, f)) s.events.push({ type: 'shot', shooter: f, weapon: (['pumpShotgun', 'battleRifle', 'pistol'] as const)[f - 1], origin: [f * 28 - 40, 1.5, -30 - f * 25], direction: [0, 0, -1], seed: 1 });
  } },
  library: { seconds: 52, mission: '12-quiet-floor', place: 'library', indoors: 1, hour: 22.4, music: true, lines: [['mohit', 'he s stopped writing', 2], ['aadin', 'something s tapping', 5], ['scribe', 'you could have asked we would have made you a copy', 14], ['mohit', 'no candles up here at all', 1.6]], start(s) { s.add('lantern', 'lantern', 9, -7); for (let i = 0; i < 8; i++) s.add('lantern', 'lantern', -14 + i, -16, 'idle', 0, 0, 0, 4); }, step(s) {
    s.speed = s.t < 18 || (s.t > 26 && s.t < 50) ? 1.3 : 0;
    if (at(s, 12)) s.signal('alkek/pages'); if (at(s, 20)) s.signal('alkek/pen'); if (at(s, 24)) s.signal('alkek/chair'); if (at(s, 31)) { s.shoot('pistol'); s.kill(s.men[0]); } if (at(s, 39)) s.signal('alkek/cough'); if (at(s, 46)) s.signal('alkek/pen-drops');
  } },
  quiet: { seconds: 45, mission: 'yard', place: 'street', indoors: 0, music: true, hour: 9, step(s) { s.speed = s.t % 20 < 14 ? 2.2 : 0; } },
  fight: { seconds: 60, mission: 'yard', place: 'street', indoors: 0, music: true, step(s, _dt, every) {
    meet(s); s.speed = s.t % 7 < 2.5 ? 5 : 0;
    if (every(6)) rush(s, 22, (Math.random() - 0.5) * 40, -38, 24, s.t < 40 ? 'redBoar' : 'household', ['levy', 'manAtArms', 'spearman', 'knight']);
    const gun = (['carbine', 'pumpShotgun', 'huntingRifle', 'battleRifle'] as const)[Math.floor(s.t / 14) % 4], pace = { carbine: 0.09, pumpShotgun: 0.85, huntingRifle: 1, battleRifle: 0.2 }[gun];
    if (s.t > 5 && s.t % 4.4 < 2.9 && every(pace)) { s.shoot(gun); if (Math.random() < (pace > 0.5 ? 0.8 : 0.3)) s.kill(s.nearest()); else s.hit((['brick', 'asphalt', 'wood', 'plate', 'glass'] as const)[Math.floor(Math.random() * 5)], [4, 1, -14]); }
    s.reloading = s.t % 4.4 > 3; s.ammo = 20;
    if (every(17, 9)) s.events.push({ type: 'explosion', position: [-7, 0, -16], radius: 6, kind: 'grenade', seed: 1 });
    if (every(5, 2)) s.events.push({ type: 'rangedWarning', soldier: 1, player: 0, unit: 'crossbowman', position: [18, 1, 14], ticks: 44 });
    if (every(5, 3.5)) s.events.push({ type: 'projectile', kind: 'bolt', id: 1, origin: [18, 1.4, 14], velocity: [-42, 0, -33] });
  } },
  // Can you tell who is coming with your eyes closed? Seven seconds each: pilgrims, boar, orsola, guild, lantern, household.
  contingents: { seconds: 43, mission: 'yard', place: 'street', indoors: 0, step(s, _dt, every) {
    if (!every(7) && s.tick++) return;
    const k = Math.min(5, Math.floor(s.t / 7)), side = (['pilgrims', 'redBoar', 'orsola', 'guild', 'lantern', 'household'] as const)[k], units = ([['levy', 'penitent'], ['manAtArms', 'crossbowman'], ['cavalry', 'dog'], ['sapper', 'engineer'], ['lantern'], ['knight', 'manAtArms']] as UnitId[][])[k];
    s.men = [];
    for (let i = 0; i < 16; i++) s.add(units[i % units.length], side, -16 + (i % 4) * 1.5, -9 - Math.floor(i / 4) * 1.6, units[0] === 'cavalry' ? 'mountedCharge' : 'run', 4.4);
    s.add('drummer', side, -10, -16, 'walk', 2); if (side !== 'lantern') { const h = s.add('sergeant', side, -6, -10, 'run', 4); h.pose = 0; }
  } },
  // Two hundred pilgrims at 13 to 40 m. They wait, find their chant, lose a man at 22 s, begin again, lose another at 44 s, and break at 50 s.
  mass: { seconds: 62, mission: 'yard', place: 'street', indoors: 0, step(s) {
    if (s.t < 0.02) { s.men = []; for (let i = 0; i < 200; i++) { const a = (Math.random() - 0.5) * 1.7, d = 13 + 27 * Math.random() ** 1.4, m = s.add(i % 7 ? 'levy' : 'manAtArms', 'pilgrims', Math.sin(a) * d, -Math.cos(a) * d, 'idle'); (m as any).k = i; } }
    for (const m of s.men) { if (m.anim === A('death') || m.anim === A('flee')) continue; const q = (s.t * 30 + (m as any).k * 13) % 210, sway = Math.sin((s.t * 30 + (m as any).k * 7) * 0.045); m.anim = q < 42 && (m as any).k % 3 !== 1 ? A('cheer') : Math.abs(sway) > 0.6 ? A('walk') : A('idle'); m.vx = Math.abs(sway) > 0.6 ? Math.sign(sway) * 0.7 : 0; }
    for (const t of [22, 44]) if (at(s, t)) { s.shoot('huntingRifle'); s.kill(s.nearest()); }
    if (at(s, 50)) { s.events.push({ type: 'explosion', position: [2, 0, -18], radius: 6, kind: 'dynamite', seed: 1 }); for (let i = 0; i < 9; i++) s.kill(s.nearest()); for (const m of s.men) if (m.anim !== A('death')) { m.anim = A('flee'); const d = Math.hypot(m.x, m.z); m.vx = (m.x / d) * 4.6; m.vz = (m.z / d) * 4.6; } }
  } },
  // Three hundred men from 14 to 150 m and a drummer among them. They mutter, the drum has them, a shot at 20 s, they press at 26, the drummer falls at 34, all of them run at 46.
  ranks: { seconds: 58, mission: 'yard', place: 'open', indoors: 0, step(s) {
    if (s.t < 0.02) { s.men = []; for (let i = 0; i < 300; i++) { const a = (Math.random() - 0.5) * 1.3, d = 14 + 136 * Math.random() ** 1.2; (s.add(i % 4 ? 'levy' : 'spearman', 'redBoar', Math.sin(a) * d, -Math.cos(a) * d, 'idle') as any).k = i; } }
    if (at(s, 6)) (s.add('drummer', 'redBoar', 4, -30, 'walk') as any).k = 2;
    if (at(s, 20)) { s.shoot('huntingRifle'); s.kill(s.nearest()); }
    if (at(s, 34)) { s.shoot('huntingRifle'); s.kill(s.men.find((m) => m.unit === UNITS.indexOf('drummer'))!); }
    for (const m of s.men) { const k = (m as any).k; if (m.anim === A('death') || k === undefined) continue; const press = s.t > 26 && s.t < 34; m.anim = s.t > 46 ? A('flee') : press && k % 3 ? A('run') : (s.t * 30 + k * 13) % 210 < 26 && k % 3 !== 1 ? A('cheer') : k % 4 ? A('idle') : A('walk'); if (s.t > 46) { const d = Math.hypot(m.x, m.z) || 1; m.vx = (m.x / d) * 4.6; m.vz = (m.z / d) * 4.6; } }
  } },
  // From 190 m up to the first row of the same three hundred, at 5 m a second. The far layer hands over to the near one, and nothing may jump.
  approach: { seconds: 40, mission: 'yard', place: 'open', indoors: 0, step(s) {
    if (s.t < 0.02) { s.men = []; for (let i = 0; i < 300; i++) (s.add('levy', 'redBoar', (Math.random() - 0.5) * 50, -190 - 45 * Math.random(), 'idle') as any).k = i; }
    for (const m of s.men) { const k = (m as any).k; m.anim = (s.t * 30 + k * 13) % 210 < 20 ? A('cheer') : k % 3 ? A('idle') : A('walk'); m.vz = s.t < 35.5 ? 5 : 0; }
  } },
  // Two rounds of the director, 48 s each: build, peak at 18, fade at 27, rest at 36. Listen to `arc:music` as well.
  arc: { seconds: 98, mission: '08-short-game', place: 'street', indoors: 0, music: true, start(s) { s.signal('director/build'); }, step(s, _dt, every) {
    const t = s.t % 48, hot = t > 16 && t < 27;
    if (at(s, 18) || at(s, 66)) s.signal('director/peak'); if (at(s, 27) || at(s, 75)) s.signal('director/fade'); if (at(s, 36) || at(s, 84)) s.signal('director/rest'); if (at(s, 48)) s.signal('director/build');
    if (every(hot ? 3 : 7) && t < 27) rush(s, hot ? 14 : 7, 0, -34, 24, 'redBoar', ['levy', 'manAtArms', 'spearman']);
    if (t > 27 && every(0.7)) s.men = s.men.filter((m) => m.anim !== A('death')).slice(0, -2);
    if (t > 5 && t < 32 && s.t % 4 < (hot ? 2.8 : 1) && every(0.13)) { s.shoot('carbine'); if (Math.random() < 0.3) s.kill(s.nearest()); }
  } },
  // One of everything you can touch, two seconds apart: flesh, head, held plate, pierced plate, mail, shield, then kicks, falls, throws, the phone, rope and car.
  touches: { seconds: 60, mission: 'yard', place: 'street', indoors: 0, start(s) { s.add('knight', 'household', 0, -9); s.add('levy', 'redBoar', 3, -9); }, step(s) {
    const p: Vec3 = [0, 1.3, s.at[2] - 9], hit = (surface: SurfaceId | null, armor: any, part: any = 'torso') => { s.shoot('pistol'); if (surface) s.hit(surface, [...p]); if (armor) s.events.push({ type: 'soldierHit', soldier: 1, position: [...p], impulse: [0, 0, 0], part, armor }); }, e = (x: any) => s.events.push(x), v: Vec3 = [0, 0, 0];
    const list: (() => void)[] = [() => hit(null, 'none'), () => hit(null, 'none', 'head'), () => hit('plate', 'deflect'), () => hit('plate', 'pierce'), () => hit('mail', 'pierce'), () => hit('wood', null), () => e({ type: 'kick', player: 0, soldier: 1, position: p, direction: [0, 0, -1], push: 8, edge: false }), () => e({ type: 'tumble', soldier: 1, what: 'struck', position: p, velocity: [0, 0, -6], by: 1 }),
      () => e({ type: 'tumble', soldier: 1, what: 'over', position: p, velocity: [0, 1, -6], by: 1 }), () => e({ type: 'tumble', soldier: 1, what: 'landed', position: p, velocity: [0, -12, -2], by: 1 }), () => e({ type: 'chargeShot', soldier: 1, unit: 'firePot', position: p, by: 0 }), () => e({ type: 'pocket', player: 0, what: 'bottle' }), () => e({ type: 'clatter', kind: 'bottle', position: p, reach: 14 }), () => e({ type: 'heard', soldier: 2, position: [3, 0, p[2]], goes: false, ticks: 10 }), () => e({ type: 'heard', soldier: 2, position: [3, 0, p[2]], goes: true, ticks: 10 }), () => e({ type: 'clatter', kind: 'brick', position: p, reach: 9, soldier: 1 }),
      () => e({ type: 'ring', id: 1, position: p, ticks: 150, reach: 22 }), () => {}, () => {}, () => e({ type: 'loaded', vehicle: 1, position: p }), () => e({ type: 'crash', vehicle: 1, position: p, speed: 12, load: 2 }), () => e({ type: 'hook', player: 0, soldier: 2, position: v, ticks: 180 }), () => e({ type: 'tug', player: 0, left: 3 }), () => e({ type: 'unhook', player: 0, soldier: 2, how: 'torn', position: v }), () => e({ type: 'felled', player: 0, from: p, who: 'x' }), () => e({ type: 'faint', who: 'x', position: p, on: true }), () => e({ type: 'faint', who: 'x', position: p, on: false }), () => e({ type: 'rangedWarning', soldier: 2, player: 0, unit: 'levy', position: [3, 1.4, 6], ticks: 11 })];
    list.forEach((f, i) => { if (at(s, 1.5 + i * 2)) f(); });
  } },
  // Every special unit alone, 3.5 seconds each, in the order of the list. Then the four attacks you must hear coming.
  warnings: { seconds: 66, mission: 'yard', place: 'street', indoors: 0, step(s, _dt, every) {
    const list: [UnitId, (typeof ANIMS)[number]][] = [['siphoneer', 'walk'], ['porter', 'walk'], ['censer', 'walk'], ['hookman', 'walk'], ['netter', 'idle'], ['sapper', 'idle'], ['lantern', 'walk'], ['surgeon', 'idle'], ['looter', 'walk'], ['falconer', 'idle'], ['pavise', 'walk'], ['climber', 'climb'], ['duelist', 'idle'], ['hornblower', 'cheer']];
    const k = Math.floor(s.t / 3.5);
    if (every(3.5) || s.t < 0.02) { s.men = []; if (k < list.length) s.add(list[k][0], list[k][0] === 'lantern' ? 'lantern' : 'redBoar', 7, -7, list[k][1], list[k][1] === 'walk' ? -1.2 : 0); }
    if (k === 13 && s.t > 13 * 3.5 + 1.8 && s.men[0]) s.men[0].anim = A('idle');
    (['crossbowman', 'longbowman', 'firePot', 'netter'] as const).forEach((unit, i) => { if (at(s, 50 + i * 4)) s.events.push({ type: 'rangedWarning', soldier: 1, player: 0, unit, position: [-14, 1.4, 16], ticks: 45 }); });
  } },
  // Special enemies announced in the middle of a fight, 60 m away, left and right in turn, then behind. Then the horn with no place.
  specials: { seconds: 50, mission: 'yard', place: 'street', indoors: 0, music: true, step(s, dt, every) {
    SCENES.fight.step(s, dt, every);
    ['horn', 'dogs', 'falcon', 'drum', 'bell', 'fuse'].forEach((id, i) => { if (at(s, 6 + i * 6)) s.events.push({ type: 'mission', id: s.scene.mission, phase: `special/${id}`, at: [i % 2 ? 60 : -60, 0, s.at[2]] }); });
    if (at(s, 43)) s.signal('horn');
  } },
  // The same six in a quiet street.
  announced: { seconds: 40, mission: 'yard', place: 'street', indoors: 0, step(s) {
    ['horn', 'dogs', 'falcon', 'drum', 'bell', 'fuse'].forEach((id, i) => { if (at(s, 2 + i * 6)) s.events.push({ type: 'mission', id: s.scene.mission, phase: `special/${id}`, at: [i % 2 ? 60 : -60, 0, s.at[2]] }); });
  } },
  mob: { seconds: 26, mission: 'yard', place: 'street', indoors: 0, music: true, step(s, dt, every) { SCENES.fight.step(s, dt, every); ([[8, 40, 0], [14, -40, 0], [20, 0, 40]] as const).forEach(([t, x, z]) => { if (at(s, t)) s.events.push({ type: 'mission', id: s.scene.mission, phase: 'special/mob', at: [x, 0, s.at[2] + z] }); }); } },
  // The opening scene from its own file: cues, camera and all. Then the player stands, and takes a few steps. `skip` holds the key at 6.8 s.
  wake: { seconds: 24, mission: '01-quiet-hours', place: 'room', indoors: 1, hour: 6.7, music: true, step: film(Infinity) },
  skip: { seconds: 12, mission: '01-quiet-hours', place: 'room', indoors: 1, hour: 6.7, music: true, step: film(6.8) },
  title: { seconds: 24, mission: '01-quiet-hours', place: 'open', indoors: 0, hour: 17, step: reel(title) },
  caught: { seconds: 9, mission: '03-the-square', place: 'open', indoors: 0, hour: 20, step: reel(caught) },
  below: { seconds: 14, mission: '04-new-year', place: 'garage', indoors: 1, hour: 20, step: reel(below) },
  pen: { seconds: 8, mission: '12-quiet-floor', place: 'library', indoors: 1, hour: 20, step: reel(pen) },
  // Twelve thousand on the stands, and you behind the boards from 5 s to 14 s.
  tunnel: { seconds: 22, mission: '04-new-year', place: 'stadium', indoors: 0, hour: 21, start(s) { for (let i = 0; i < 500; i++) s.add('levy', 'pilgrims', (i % 25) * 3 - 36, -34 - Math.floor(i / 25) * 1.5, 'cheer').pose = 6; Object.assign(s.scene.ctx.level!.mission.areas, { tunnelStart: { center: [0, 0, 8] }, tunnelMouth: { center: [0, 0, -8] } }); }, step(s) { for (const [t, phase] of [[5, 'film/tunnel'], [14, 'mouth/opens']] as const) if (at(s, t)) s.events.push({ type: 'mission', id: s.scene.mission, phase }); } },
  // What a big fight really holds: 300 men in front, riders, a truck, rain, fires, three friends who shoot as well, and the score.
  battle: { seconds: 40, mission: '10-epiphany', weather: 'rain', place: 'street', indoors: 0, music: true, start(s) {
    for (let i = 0; i < 290; i++) { const a = (Math.random() - 0.5) * 2.2, d = 9 + 45 * Math.random() ** 1.3; (s.add((['levy', 'spearman', 'manAtArms', 'levy', 'crossbowman', 'knight'] as const)[i % 6], i % 3 ? 'redBoar' : 'household', Math.sin(a) * d, -Math.cos(a) * d, 'idle') as any).k = i; }
    s.add('drummer', 'redBoar', -9, -24); s.add('sergeant', 'household', 6, -20, 'cheer'); for (let i = 0; i < 8; i++) s.add('cavalry', 'orsola', 40 + i * 2, -60 - i * 3, 'mountedCharge', -6, 6);
    s.vehicles.push({ id: 1, kind: 'pickup', position: [5, 0, 4], rotation: [0, 0, 0, 1], velocity: [0, 0, -6], steer: 0.2, wheelSpin: 0, health: 100, occupants: [1] });
  }, step(s, _dt, every) {
    s.speed = s.t % 6 < 2 ? 3 : 0;
    for (const m of s.men) { const k = (m as any).k; if (k === undefined || m.anim === A('death')) continue; const q = (s.t * 30 + k * 13) % 240; m.anim = q < 40 ? A('cheer') : q < 120 ? A('walk') : q < 150 && k % 5 === 0 ? A('attackHigh') : A('idle'); m.vz = q >= 40 && q < 120 ? 0.5 : 0; }
    if (s.t > 3 && s.t % 5 < 3.4 && every(0.1)) { s.shoot('carbine'); if (Math.random() < 0.25) s.kill(s.nearest()); else s.hit((['brick', 'plate', 'wood', 'asphalt'] as const)[Math.floor(Math.random() * 4)], [2, 1, s.at[2] - 14]); }
    for (let f = 1; f < 4; f++) if (every(0.35 + f * 0.17)) s.events.push({ type: 'shot', shooter: f, weapon: (['pumpShotgun', 'battleRifle', 'pistol'] as const)[f - 1], origin: [f * 5 - 9, 1.5, s.at[2] - 3], direction: [0, 0, -1], seed: 1 });
    if (every(9, 5)) s.events.push({ type: 'explosion', position: [-6, 0, s.at[2] - 18], radius: 6, kind: 'grenade', seed: 1 });
    if (every(11, 7)) for (let i = 0; i < 18; i++) s.events.push({ type: 'projectile', kind: 'arrow', id: i, origin: [i * 2 - 18, 2, s.at[2] - 60], velocity: [0, 16, 24] });
    if (every(13, 9)) for (let i = 0; i < 12; i++) s.events.push({ type: 'panelBreak', building: 0, panel: i, impulse: [0, 0, 0], point: [8 + i, 2, s.at[2] - 12], seed: 1 });
    s.reloading = s.t % 5 > 3.6; s.ammo = 20;
  } },
  // What the friends call out, each for its own reason: a man at your back, a grenade, arrows, riders, bowmen on a roof, one of them down and helped up, no rounds left.
  friends: { seconds: 48, mission: 'yard', place: 'street', indoors: 0, hour: 15, start(s) { s.friend(1, 'aadin', 3, -4); s.friend(2, 'mohit', -5, -5); }, step(s) {
    const [a, m] = s.friends, gone = () => { s.men = []; };
    if (at(s, 1.5)) s.add('manAtArms', 'redBoar', 1, 9, 'run', 0, -1.2); if (at(s, 4.5)) gone();
    if (at(s, 7)) s.events.push({ type: 'projectile', kind: 'grenade', id: 1, origin: [-5, 1.4, -5], velocity: [3, 7, -9] }); if (at(s, 8.8)) s.events.push({ type: 'explosion', position: [1, 0, -15], radius: 6, kind: 'grenade', seed: 1 });
    if (at(s, 13)) for (let i = 0; i < 18; i++) s.events.push({ type: 'projectile', kind: 'arrow', id: i, origin: [i * 2 - 18, 2, -56], velocity: [0, 14, 24] });
    if (at(s, 19)) for (let i = 0; i < 6; i++) s.add('cavalry', 'orsola', -6 + (i % 3) * 5, -62 - i * 4, 'mountedCharge', 0, 11); if (at(s, 25)) gone();
    if (at(s, 27)) for (let i = 0; i < 3; i++) s.add('longbowman', 'household', -4 + i * 3, -22, 'attackHigh', 0, 0, 8); if (at(s, 29)) gone();
    if (at(s, 32)) { a.stance = 'downed'; a.health = 0; s.events.push({ type: 'playerDowned', player: 1 }); } if (at(s, 36.5)) { m.position = [2, 0, -4]; m.use = 'help'; } if (at(s, 40)) { a.stance = 'stand'; a.health = 60; m.use = null; }
    if (at(s, 43)) { m.ammo = m.reserve = 0; }
  } },
  // New tonight. Mission 1, the way round by the outside: those who are left lose heart (1 s), a rider with a torch goes by (6 s). Then a pot of smoke beside you (17 s).
  evening: { seconds: 26, mission: '01-quiet-hours', place: 'street', indoors: 0, hour: 21, surface: 'asphalt', step(s) {
    if (at(s, 1)) s.signal('flow/breaks');
    if (at(s, 6)) { s.add('cavalry', 'orsola', -34, -8, 'mountedCharge', 10.5, 0); } if (at(s, 6.1)) s.signal('flow/rider'); if (at(s, 13)) s.men = [];
    if (s.t > 16) s.smoke = [{ soldier: 9, position: [3, 0.5, -4], radius: 3, ticks: Math.max(1, 240 - Math.round((s.t - 16) * 30)) }];
  } },
  // Everything the army can tell you, 50 m away, one after the other: the goals, the answers, and the band. `callsfight`: the same in a fight. `callshot`: as loud as they are in a fight, without the fight, to measure them.
  calls: { seconds: 100, mission: 'yard', place: 'street', indoors: 0, step: said },
  callshot: { seconds: 100, mission: 'yard', place: 'street', indoors: 0, step(s) { s.scene.fight.heat = 0.8; said(s); } },
  callsfight: { seconds: 100, mission: 'yard', place: 'street', indoors: 0, music: true, start(s) { SCENES.battle.start!(s); s.scene.music.mood = 'peak'; }, step(s, dt, every) { SCENES.battle.step(s, dt, every); said(s); } },
  // The worst case asked for: sixty shots and blasts a second, for the load test.
  storm: { seconds: 20, mission: 'yard', place: 'street', indoors: 0, music: true, start(s) { rush(s, 400, 0, -60, 80, 'household', ['levy', 'manAtArms', 'knight', 'cavalry']); }, step(s) {
    meet(s);
    for (let i = 0; i < 2; i++) { const a = Math.random() * 6.3, r = 4 + Math.random() * 90, p: Vec3 = [Math.cos(a) * r, 1.5, Math.sin(a) * r], n = Math.random(); if (n < 0.12) s.events.push({ type: 'explosion', position: p, radius: 6, kind: 'grenade', seed: 1 }); else s.events.push({ type: 'shot', shooter: n < 0.4 ? 0 : 5, weapon: (['carbine', 'battleRifle', 'pumpShotgun', 'beltFed'] as const)[i * 2 + (n > 0.6 ? 1 : 0)], origin: p, direction: [0, 0, 1], seed: 1 }); s.hit((['plate', 'flesh', 'brick', 'asphalt'] as const)[Math.floor(Math.random() * 4)], p); }
    if (Math.random() < 0.3) s.kill(s.nearest());
  } },
};

const LINES = [['dhruv', 'that truck s got keys in it'], ['herald', 'and here they fell'], ['aadin', 'don t touch it'], ['driver', 'south bridge i ve got the bus'], ['dhruv', 'now give it everything'], ['aadin', 'they re coming out'], ['driver', 'four get in get in'], ['aadin', 'that s wet on this side'], ['dhruv', 'stay on the carpet'], ['aadin', 'i can hold the hose']] as const;
const asked = new URLSearchParams(location.search);
async function render(name: string, only: 'all' | 'fx' | 'music' = 'all', volume = 1, most = Infinity) {
  if (asked.has('seed')) { let q = Number(asked.get('seed')) + 1; Math.random = () => ((q = (q * 48271) % 2147483647) - 1) / 2147483646; }
  const script = SCENES[name], seconds = Math.min(script.seconds, most), ac = new OfflineAudioContext(2, seconds * 48000, 48000), stage = new Stage();
  let seed = 12345; Math.random = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  Object.assign(settings, { volume, music: only === 'fx' ? 0 : 0.7, effects: only === 'music' ? 0 : 1, voices: only === 'music' ? 0 : 1 });
  const position = { x: 0, y: 1.9, z: 3 }, matrix = new Float32Array(16); matrix[10] = 1; matrix[5] = 1; matrix[0] = 1;
  const N = 4000, view: any = { count: 0, id: new Uint16Array(N), unit: new Uint8Array(N), anim: new Uint8Array(N), phase: new Float32Array(N), x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), yaw: new Float32Array(N), look: new Uint16Array(N), flags: new Uint8Array(N), pose: new Uint8Array(N) };
  const me: any = { id: 0, character: 'raghav', position: stage.at, velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 15, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0 };
  const snapshot: any = { tick: 0, players: [me], soldiers: view, vehicles: stage.vehicles, objective: null };
  const ctx = { tier: asked.get('tier') ?? 'high', assets: assetsWith(asked.get('pack') ?? ''), transport: { playerId: 0 }, camera: { position, matrixWorld: { elements: matrix } }, params: new URLSearchParams(), snapshot, previous: snapshot, alpha: 0, world: null,
    environment: { weather: script.weather ?? 'clear', hour: script.hour ?? 9, day: 363, wetness: 0, snow: 0, wind: [1, 0, 0.3] }, level: { mission: { id: script.mission, objectives: [], areas: {}, weapons: ['carbine', 'pumpShotgun', 'huntingRifle', 'battleRifle'] }, world: { boxes: [], ground: null } }, local: { state: me, position: stage.at } } as unknown as ClientContext;
  const scene = (stage.scene = new Scene(ac, ctx)), any = scene as any;
  // Seconds of sound decoded, by kind, before and during the scene.
  const decoded: Record<string, number[]> = {}; let running = 0;
  if (asked.has('decoded')) { any.bank.seen = (id: string, take: any) => { const k = id.split('.')[0]; (decoded[k] ??= [0, 0])[running] += take.seconds; }; const stems = any.bank.stems.bind(any.bank); any.bank.stems = async (c: string, i: number) => { const b = await stems(c, i); for (const s of Object.values(b) as AudioBuffer[]) (decoded.MUSIC ??= [0, 0])[running] += s.duration * s.numberOfChannels; return b; }; }
  // ?talk: somebody speaks every four seconds, in turn beside you, across the street and far off. speech.py says whether it can be understood.
  const talk = asked.has('talk'), meter: number[][] = [], spoken: any[] = [];
  await scene.open(ac.destination, talk ? (m) => meter.push([...m].map((v, k) => (k < m.length - 1 ? +(10 * Math.log10(v + 1e-12)).toFixed(1) : +v.toFixed(2)))) : undefined);
  Object.assign(scene.space, { place: script.place, indoors: script.indoors, width: script.indoors ? 6 : 25 });
  if (!script.music) scene.music.update = () => {};
  if (script.surface) { stage.surface = script.surface; (ctx.level!.world as any).ground = { surfaceAt: () => stage.surface, waterLevel: () => NaN, terrainHeight: () => 0 }; }
  script.start?.(stage);
  let busy = 0, peak = 0, sum = 0, live = 0; const log: string[] = [], dt = 1 / 30, frames = Math.floor(seconds * 30) - 1, places: string[] = [], states: any[] = [], heard: string[] = [];
  // `skip` and `keep` leave out, or let through, whatever name they fit: that is how one finds out who makes a noise. `seed`: the same dice each time.
  const skip = asked.get('skip') && new RegExp(asked.get('skip')!), keep = asked.get('keep') && new RegExp(asked.get('keep')!), play = scene.mixer.play.bind(scene.mixer);
  if (skip || keep) scene.mixer.play = (id, ...rest) => ((skip && skip.test(id)) || (keep && !keep.test(id)) ? 0 : play(id, ...rest));
  if (asked.has('log') || name === 'touches' || name === 'mass' || name === 'ranks' || name === 'aftermath' || name === 'ride' || name === 'distance' || name === 'friends' || name === 'evening' || name.startsWith('calls')) scene.mixer.heard = (kind, id, _b, when, level) => { if (kind === 'play' || kind === 'loop' || (kind === 'cut' && id.startsWith('mass'))) heard.push(`${when.toFixed(2)} ${kind === 'cut' ? 'stop ' : ''}${id} ${(20 * Math.log10(level + 1e-6)).toFixed(0)}`); };
  if (talk) scene.mixer.heard = (kind, id, _b, when) => { if (kind === 'play' || (kind === 'cut' && id.startsWith('line'))) spoken.push([kind, +when.toFixed(3), id]); };
  const settle = async () => { for (let k = 0; k < 200; k++) { const waiting = [...any.bank.sounds.values()].some((x: any) => x.pending) || (any.music.next && !any.music.next.buffers); if (!waiting) return any.core?.arrived(); await new Promise((r) => setTimeout(r, 1)); } };
  const frame = async (i: number) => {
    stage.t = i * dt; snapshot.tick = i;
    const every = (s: number, o = 0) => Math.floor((stage.t - o) / s + 1e-6) !== Math.floor((stage.t - dt - o) / s + 1e-6) && stage.t >= o - 1e-6;
    script.step(stage, dt, every);
    // The player walks on the spot of a treadmill: position moves and the world moves with it.
    stage.at[2] -= stage.speed * dt; if (!stage.keepCamera) position.z = stage.at[2] + 3;
    for (const m of stage.men) { m.x += m.vx * dt; m.z += m.vz * dt - (stage.speed * dt); }
    snapshot.players = stage.friends.length ? [me, ...stage.friends] : snapshot.players; snapshot.smoke = stage.smoke;
    me.health = stage.health; me.weapon = stage.weapon; me.ammo = stage.ammo; me.reloading = stage.reloading; me.velocity[2] = -stage.speed;
    view.count = Math.min(N, stage.men.length);
    for (let k = 0; k < view.count; k++) { const m = stage.men[k]; view.id[k] = m.id; view.unit[k] = m.unit; view.anim[k] = m.anim; view.x[k] = m.x; view.y[k] = m.y; view.z[k] = m.z; view.look[k] = m.look; view.pose[k] = m.pose; }
    if (talk && every(4, 1.51)) { const n = Math.floor(stage.t / 4), list: readonly (readonly [string, string, number?])[] = script.lines ?? LINES, [speaker, text, near] = list[n % list.length], far = near ?? [2.5, 14, 45][n % 3]; scene.cues.staged({ id: text, speaker, position: [far * 0.6, 1.6, stage.at[2] - far * 0.8] } as any); stage.events.push({ type: 'line', speaker, id: text }); }
    const from = performance.now();
    if (stage.events.length) { scene.events(stage.events); stage.events = []; }
    scene.update(dt);
    const spent = performance.now() - from; busy += spent; sum++; peak = Math.max(peak, scene.mixer.active); live += scene.mixer.active;
    if (['mass', 'ranks', 'approach'].includes(name) && i % 15 === 0) states.push([+stage.t.toFixed(1), scene.mass.size, +scene.mass.heat.toFixed(2), +scene.mass.chanting.toFixed(2), scene.mass.broken, Math.round(scene.tide.size), [...scene.tide.mood].map((v) => +v.toFixed(2)).join(' '), scene.tide.beating]);
    if (any.music.playing && places.at(-1)?.split(' ')[1] !== any.music.playing) places.push(`${stage.t.toFixed(1)} ${any.music.playing}`);
    await settle();
  };
  for (let i = 1; i <= frames; i++) void ac.suspend(i * dt).then(async () => { try { await frame(i); } catch (e) { log.push(String((e as Error).stack ?? e)); } await ac.resume(); });
  await frame(0); running = 1;
  await (window as any).__mark?.('begin');
  const from = performance.now(), result = await ac.startRendering(), wall = performance.now() - from;
  await (window as any).__mark?.('end');
  const l = result.getChannelData(0), r = result.getChannelData(1), pcm = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i++) { pcm[i * 2] = l[i]; pcm[i * 2 + 1] = r[i]; }
  return { pcm, info: { seconds, wallMs: Math.round(wall), logicMs: +(busy / sum).toFixed(3), channels: peak, played: scene.mixer.played, dropped: scene.mixer.dropped, live: +(live / sum).toFixed(1), decodedMB: Math.round(scene.bank.decodedBytes / 1e6), music: places, states, heard, decoded, ...(talk ? { talk: { id: name, meter, log: spoken } } : {}), errors: [...new Set(log)].slice(0, 5) } };
}
Object.assign(window, { __scenes: { names: Object.keys(SCENES), render, async save(name: string, only: any, volume: number, file: string) { const { pcm, info } = await render(name, only, volume); await (window as any).__write(file, ''); const bytes = new Uint8Array(pcm.buffer); for (let o = 0; o < bytes.length; o += 3e6) { let s = ''; const part = bytes.subarray(o, o + 3e6); for (let i = 0; i < part.length; i += 32768) s += String.fromCharCode(...part.subarray(i, i + 32768)); await (window as any).__write(file, btoa(s)); } return info; } } });
