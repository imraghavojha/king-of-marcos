// One bot playthrough, heard. The real simulation, the mission's own test bot, the real city and the real sound engine,
// rendered to a buffer much faster than real time. Nothing here can reach the speakers.
import { devAssets } from '../../../src/client/core/assets.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { applyDamage, loadLevel } from '../../../src/client/core/level.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { Scene } from '../../../src/client/audio/engine.ts';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import type { Take } from '../../../src/client/audio/bank.ts';
import { assetsWith } from './pack.ts';
import { eyeHeight } from '../../../src/shared/movement.ts';
import type { SimEvent, Snapshot } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { Player, type Recording } from '../../../src/lab/session.ts';
import { steadyMath } from '../../../src/lab/math.ts';
import { pilot as opening } from '../../../tests/missions/opening-pilot.ts';
import { pilot as middle } from '../../../tests/missions/b-pilot.ts';
import { plans } from '../../../tests/missions/b-plans.ts';
import { navigator as paths } from '../../../tests/missions/c-path.ts';

const HZ = 30, RATE = 48000;

async function setup(id: string, seed: number, skill: number) {
  const level = await loadLevel(id, devAssets()), n = Number(id.slice(0, 2)), m = level.mission;
  // Only fetched when a late mission is played: this bot is often being worked on.
  const late = n > 10 ? (await import('../../../tests/missions/c-pilot.ts')).pilot : null!;
  const make = () => {
    const game = new Game({ mission: id, seed, players: [{ id: 0, character: CHARACTERS[0], name: '' }] }, { mission: m, tiles: level.tiles as ArrayBuffer[], ground: level.ground as ArrayBuffer, parked: level.parked ?? undefined, cityIndex: level.cityIndex ?? undefined, capacity: 3000 });
    const bot: any = n <= 5 ? opening(m, skill, seed, game.world) : n <= 10 ? middle(m, plans[n] ?? {}, skill, seed, game.world) : wrap(late(m, skill, seed, true, game.world, paths(game.world)));
    return { game, bot };
  };
  return { level, make };
}

/** The bot of missions 11 to 15 also listens to signals. */
const wrap = (b: any) => Object.assign((s: Snapshot, i: number) => b.input(s, i), { signal: b.signal });

/** First pass without sound: how long does this run last? */
function length(make: () => { game: Game; bot: any }, cap: number) {
  const { game, bot } = make();
  let { snapshot: s } = game.tick(), t = 1, retries = 0;
  for (; s.objective && t < cap * HZ && retries < 4; t++) { game.input(0, bot(s, 0)); const r = game.tick(); s = r.snapshot; for (const e of r.events) if (e.type === 'mission') { bot.signal?.(e.phase); if (e.phase === 'restore') retries++; } }
  return { ticks: t, won: !s.objective, at: s.objective?.id ?? 'complete', retries };
}

const BANDS = [[0, 300], [300, 4000], [4000, 24000]];
const known = new WeakMap<object, number[]>();
/** Loudest tenth of a second of a take, in the same three bands as the meter. */
function loudness(take: Take | AudioBuffer, b = take as AudioBuffer) {
  let v = known.get(take);
  if (v) return v;
  const x = b.getChannelData(0), best = [0, 0, 0], sum = [0, 0, 0]; let l = 0, m = 0, n = 0;
  for (let i = 0; i < x.length; i++) {
    l += (x[i] - l) * 0.0385; m += (x[i] - m) * 0.408;
    sum[0] += l * l; sum[1] += (m - l) ** 2; sum[2] += (x[i] - m) ** 2;
    if (++n === 4800 || i === x.length - 1) { for (let k = 0; k < 3; k++) { best[k] = Math.max(best[k], sum[k] / 4800); sum[k] = 0; } n = 0; }
  }
  // Two channels, as the meter adds them.
  known.set(take, (v = best.map((p) => +(10 * Math.log10(p * 2 + 1e-12)).toFixed(1))));
  return v;
}

/** What record.ts played, step by step. It looks like a game with a bot that has nothing to say. */
async function recorded(rec: Recording) {
  steadyMath();
  const level = await loadLevel(rec.recipe.mission, devAssets());
  const make = () => { const player = new Player(rec, { mission: level.mission, tiles: level.tiles as ArrayBuffer[], ground: level.ground as ArrayBuffer, parked: level.parked ?? undefined, cityIndex: level.cityIndex ?? undefined } as any); return { game: { input() {}, tick: () => player.next() } as unknown as Game, bot: (() => null) as any, player }; };
  return { level, make };
}

async function play(id: string, { seed = 1, skill = 1, cap = 720, volume = 1, tier = 'high', from = 0, audio = '', rec = null as Recording | null } = {}) {
  const { level, make } = rec ? await recorded(rec) : await setup(id, seed, skill), run = rec ? { ticks: Math.min(rec.ticks, cap * HZ), won: true, at: '', retries: 0 } : length(make, cap), seconds = run.ticks / HZ - from + 5, { game, bot } = make();
  const ac = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE), assets = assetsWith(audio);
  let r = 12345; Math.random = () => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return r / 0x7fffffff; };
  Object.assign(settings, { volume, music: 0.7, effects: 1, voices: 1, night: false, mono: false });
  let { snapshot } = game.tick(), events: SimEvent[] = [], tick = 1;
  while (tick < from * HZ) { game.input(0, bot(snapshot, 0)); const s = game.tick(); snapshot = s.snapshot; applyDamage(level.world, s.events); for (const e of s.events) if (e.type === 'mission') bot.signal?.(e.phase); tick++; }
  const camera = { position: { x: 0, y: 0, z: 0 }, matrixWorld: { elements: new Float32Array(16) } }, at: [number, number, number] = [0, 0, 0];
  const ctx = {
    tier, assets, transport: { playerId: 0 }, camera, params: new URLSearchParams(), level, world: null, snapshot, previous: snapshot, alpha: 0,
    environment: { weather: 'clear', hour: 8, day: 363, wetness: 0, snow: 0, wind: [1, 0, 0.3] }, local: { state: snapshot.players[0], position: at },
  } as unknown as ClientContext;
  const scene = new Scene(ac, ctx), any = scene as any, meter: number[][] = [], log: any[] = [], marks: any[] = [], errors = new Set<string>(), ids = new WeakMap<object, string>();
  // Measured before the samples are handed over to the mixer.
  any.bank.seen = (_: string, take: Take, b: AudioBuffer) => { loudness(take, b); };
  await scene.open(ac.destination, (m) => meter.push([...m].map((v, i) => (i < m.length - 1 ? +(10 * Math.log10(v + 1e-12)).toFixed(1) : +v.toFixed(2)))));
  let serial = 0;
  let logging = 0;
  scene.mixer.heard = (kind, name, buffer: any, when, gain, bus, flags, left) => {
    const t0 = performance.now();
    if (buffer && !ids.has(buffer)) ids.set(buffer, `${name}#${++serial}`);
    log.push([kind, +when.toFixed(3), kind === 'cut' ? ids.get(buffer!) : name, buffer ? ids.get(buffer)!.split('#')[1] : '', +(20 * Math.log10(gain + 1e-6)).toFixed(1), bus, flags, +Math.min(999, left).toFixed(2), buffer && kind !== 'cut' ? loudness(buffer) : 0, buffer ? +(buffer.seconds ?? buffer.duration).toFixed(2) : 0]);
    logging += performance.now() - t0;
  };
  const look = (s: Snapshot) => {
    const p = s.players[0], back = p.vehicle === null ? 2.6 : 6.5, cp = Math.cos(p.pitch), f = [-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp], e = camera.matrixWorld.elements;
    at[0] = p.position[0]; at[1] = p.position[1]; at[2] = p.position[2];
    e[8] = -f[0]; e[9] = -f[1]; e[10] = -f[2];
    camera.position.x = at[0] - f[0] * back; camera.position.y = at[1] + eyeHeight(p) + 0.2 - f[1] * back; camera.position.z = at[2] - f[2] * back;
  };
  const settle = async () => { for (let k = 0; k < 400; k++) { if (![...any.bank.sounds.values()].some((x: any) => x.pending) && !(any.music.next && !any.music.next.buffers)) return any.core?.arrived(); await new Promise((ok) => setTimeout(ok, 1)); } };
  let goal = '', place = '', cue = '', stage = '', spent = 0, worst = 0, frames = 0;
  const frame = async () => {
    const time = ac.currentTime;
    if (tick < run.ticks) {
      game.input(0, bot(snapshot, 0));
      const s = game.tick();
      (ctx as any).previous = snapshot; snapshot = s.snapshot; events = s.events; tick++;
      for (const e of events) if (e.type === 'mission') bot.signal?.(e.phase);
    } else events = [];
    applyDamage(level.world, events);
    (ctx as any).snapshot = snapshot; if (level.world.course && snapshot.course) { level.world.course.state = snapshot.course; level.world.course.now = snapshot.tick; } (ctx.local as any).state = snapshot.players[0];
    if (snapshot.weather) ctx.environment.weather = snapshot.weather;
    if (snapshot.hour !== undefined) ctx.environment.hour = snapshot.hour;
    ctx.environment.wetness = snapshot.weather === 'rain' || snapshot.weather === 'storm' ? 1 : 0; ctx.environment.snow = snapshot.weather === 'lightSnow' ? 0.6 : 0;
    look(snapshot);
    const now = +time.toFixed(2);
    if ((snapshot.objective?.id ?? 'complete') !== goal) marks.push([now, 'goal', (goal = snapshot.objective?.id ?? 'complete')]);
    for (const e of events) if (e.type === 'line') marks.push([now, 'line', `${e.speaker}: ${e.id}`]); else if (e.type === 'mission') marks.push([now, 'signal', e.phase]); else if (e.type === 'explosion' || e.type === 'collapse' || e.type === 'playerDowned' || (e.type as string) === 'supply') marks.push([now, e.type, (e as any).kind ?? (e as any).reward ?? '']);
    if (snapshot.players[0].reloading !== (frame as any).loading) { (frame as any).loading = snapshot.players[0].reloading; if (snapshot.players[0].reloading) marks.push([now, 'reload', snapshot.players[0].weapon]); }
    const t = performance.now(); logging = 0;
    if (events.length) scene.events(events);
    scene.update(1 / HZ);
    const d = performance.now() - t - logging; spent += d; frames++; worst = Math.max(worst, d);
    if (scene.space.place !== place) marks.push([now, 'place', (place = scene.space.place)]);
    if (((scene as any).picture?.stage ?? '') !== stage) marks.push([now, 'stage', (stage = (scene as any).picture.stage) || 'over']);
    if (scene.music.playing !== cue) marks.push([now, 'music', (cue = scene.music.playing) || 'silence']);
    // What is being held right now, once a second.
    if (frames % HZ === 0) for (const c of any.mixer.all) if (c.loop?.channel === c && (c.take ?? c.source?.buffer)) log.push(['held', now, c.loop.id, '', +(20 * Math.log10(c.level + 1e-6)).toFixed(1), c.spec.bus, c.flags, 0, loudness(c.take ?? c.source.buffer), 1]);
    if (d > 3) marks.push([now, 'slow frame', d.toFixed(1)]);
    await settle();
  };
  const total = Math.floor(seconds * HZ) - 2;
  const next = (i: number) => { if (i <= total) void ac.suspend(i / HZ).then(async () => { try { await frame(); } catch (e) { errors.add(String((e as Error).stack ?? e).slice(0, 400)); } next(i + 1); await ac.resume(); }); };
  next(1);
  await frame();
  const began = performance.now(), out = await ac.startRendering(), l = out.getChannelData(0), rr = out.getChannelData(1), pcm = new Int16Array(l.length * 2);
  let clipped = 0;
  for (let i = 0; i < l.length; i++) { if (Math.abs(l[i]) >= 1 || Math.abs(rr[i]) >= 1) clipped++; pcm[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, rr[i])) * 32767; }
  return { pcm, data: { id, seconds, ...run, wallMs: Math.round(performance.now() - began), meanMs: +(spent / frames).toFixed(3), worstMs: +worst.toFixed(1), played: scene.mixer.played, dropped: scene.mixer.dropped, clipped, errors: [...errors].slice(0, 4), bands: BANDS, meter, log, marks } };
}
const send = async (file: string, bytes: Uint8Array) => { await (window as any).__write(file, ''); for (let o = 0; o < bytes.length; o += 3e6) { const part = bytes.subarray(o, o + 3e6); let s = ''; for (let i = 0; i < part.length; i += 32768) s += String.fromCharCode(...part.subarray(i, i + 32768)); await (window as any).__write(file, btoa(s)); } };
Object.assign(window, { __play: async (id: string, file: string, options: any) => { const { pcm, data } = await play(id, options); await send(`${file}.s16`, new Uint8Array(pcm.buffer)); await send(`${file}.json`, new TextEncoder().encode(JSON.stringify(data))); const { meter, log, marks, ...rest } = data; return { ...rest, sounds: log.length, marks: marks.length }; } });
