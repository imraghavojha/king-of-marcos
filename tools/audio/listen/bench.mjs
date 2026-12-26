// The game's own sound engine without a sound card, for tests.
import { UNITS } from '../../../src/shared/constants.ts';
import { Scene } from '../../../src/client/audio/engine.ts';
import { Mixer } from '../../../src/client/audio/mixer.ts';

/** The game's own engine without a sound card: it notes when everything would start. */
export function stage(men = 0) {
  const s = { count: men, id: new Uint16Array(men), unit: new Uint8Array(men).fill(UNITS.indexOf('levy')), anim: new Uint8Array(men), phase: new Float32Array(men), x: new Float32Array(men), y: new Float32Array(men), z: new Float32Array(men), yaw: new Float32Array(men), look: new Uint16Array(men), flags: new Uint8Array(men) };
  for (let i = 0; i < men; i++) s.id[i] = i + 1;
  const me = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], stance: 'stand', health: 100, weapon: 'pistol', vehicle: null, ammo: 9 };
  const ctx = { transport: { playerId: 0 }, tier: 'high', alpha: 0, snapshot: { tick: 0, soldiers: s, players: [me], vehicles: [] }, environment: { wetness: 0, snow: 0, weather: 'clear', wind: [0, 0, 0] }, level: null, local: null, assets: {} };
  const clock = { currentTime: 0 }, scene = new Scene(clock, ctx), heard = [], cuts = [], loops = [], spoken = [];
  let flushed = 0;
  scene.core = { rate: 48000, lost: false, say: (...a) => spoken.push(a), flush: () => flushed++ };
  Object.assign(scene.bank, { manifest: { sfx: {}, voice: {}, music: {} }, has: () => true, ready: () => true, pick: () => ({ slot: 1, seconds: 0.5, bytes: 1 }) });
  scene.mixer = new Mixer(clock, scene.bank, scene.core, 'high');
  scene.mixer.heard = (kind, id, _take, at) => { if (kind === 'play') heard.push({ id, at }); if (kind === 'cut') cuts.push(id); if (kind === 'loop') loops.push({ id, at }); };
  scene.music = { hush() {}, signal() {}, won() {}, lift() {}, goal() {}, relief() {}, listen() {}, mood: '' };
  scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
  return { scene, ctx, clock, heard, cuts, loops, spoken, s, me, flushed: () => flushed };
}
