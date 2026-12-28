// One bot playthrough, heard. The real simulation, the mission's own test bot, the real city and the real sound engine,
// rendered to a buffer much faster than real time. Nothing here can reach the speakers.
import { clock, type Timing } from './clock.ts';
import { devAssets } from '../../../src/client/core/assets.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { applyDamage, loadLevel, type Level } from '../../../src/client/core/level.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { Turns } from '../../../src/client/core/turns.ts';
import { Scene } from '../../../src/client/audio/engine.ts';
import { CHARACTERS, TICK_DT } from '../../../src/shared/constants.ts';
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

// Keep the audio replay on the same collision map as the lab worker. loadLevel has already cut the ground.
function simulation({ mission, tiles, ground, parked, trunks, props, cityIndex }: Level) {
  return { mission, tiles, ground: ground ?? undefined, parked: parked ?? undefined, trunks: trunks ?? undefined, props: props ?? undefined, cityIndex: cityIndex ?? undefined };
}

async function setup(id: string, seed: number, skill: number) {
  const level = await loadLevel(id, devAssets()), n = Number(id.slice(0, 2)), m = level.mission;
  // Only fetched when a late mission is played: this bot is often being worked on.
  const late = n > 10 ? (await import('../../../tests/missions/c-pilot.ts')).pilot : null!;
  const make = () => {
    const game = new Game({ mission: id, seed, players: [{ id: 0, character: CHARACTERS[0], name: '' }] }, { ...simulation(level), capacity: 3000 });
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
  const level = await loadLevel(rec.recipe.mission, devAssets(), rec.recipe.campaign);
  const make = () => { const player = new Player(rec, simulation(level)); return { game: { input() {}, tick: () => player.next() } as unknown as Game, bot: (() => null) as any, player }; };
  return { level, make };
}

async function play(id: string, { seed = 1, skill = 1, cap = 720, volume = 1, tier = 'high', from = 0, audio = '', timing = null as Timing | null, rec = null as Recording | null } = {}) {
  const timeline = timing && clock(timing), lead = timeline?.lead ?? 0;
  const { level, make } = rec ? await recorded(rec) : await setup(id, seed, skill), run = rec ? { ticks: timing?.to ?? Math.min(rec.ticks, cap * HZ), won: null, at: '', retries: 0 } : length(make, cap), seconds = timing?.seconds ?? (run.ticks / HZ - from + 5), session = make(), { game, bot } = session;
  const player = 'player' in session ? session.player as Player : null;
  const ac = new OfflineAudioContext(2, Math.round((lead + seconds) * RATE), RATE), assets = assetsWith(audio);
  let r = 12345; Math.random = () => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return r / 0x7fffffff; };
  Object.assign(settings, { volume, music: 0.7, effects: 1, voices: 1, night: false, mono: false });
  let { snapshot, events } = game.tick(), tick = 1;
  // The live client sends the same speaking turn to the stage and the mixer, even on a frame with no new events.
  const turns = new Turns(), acts = new Set(level.mission.acts?.map(a => a.id));

  if (timeline) {
    while (tick < timeline.frames[0].tick) {
      applyDamage(level.world, events);
      turns.pass(events, snapshot.tick * TICK_DT, level.mission.id, acts);
      ({ snapshot, events } = game.tick()); tick++;
    }
  }
  while (tick < from * HZ) { game.input(0, bot(snapshot, 0)); const s = game.tick(); snapshot = s.snapshot; applyDamage(level.world, s.events); for (const e of s.events) if (e.type === 'mission') bot.signal?.(e.phase); tick++; }
  const initial = events;
  const camera = { position: { x: 0, y: 0, z: 0 }, matrixWorld: { elements: new Float32Array(16) } }, at: [number, number, number] = [0, 0, 0];
  const ctx = {
    tier, assets, transport: { playerId: rec?.recipe.players[0].id ?? 0 }, camera, params: new URLSearchParams(), level, world: null, snapshot, previous: snapshot, alpha: 0,
    environment: { weather: 'clear', hour: 8, day: 363, wetness: 0, snow: 0, wind: [1, 0, 0.3] }, local: { state: snapshot.players[0], position: at },
  } as unknown as ClientContext;
  const scene = new Scene(ac, ctx), any = scene as any, meter: number[][] = [], log: any[] = [], marks: any[] = [], errors = new Set<string>(), ids = new WeakMap<object, string>();
  // Measured before the samples are handed over to the mixer.
  any.bank.seen = (_: string, take: Take, b: AudioBuffer) => { loudness(take, b); };
  await scene.open(ac.destination, (m) => meter.push([...m].map((v, i) => (i < m.length - 1 ? +(10 * Math.log10(v + 1e-12)).toFixed(1) : +v.toFixed(2)))));
  const stageSound = timeline && await (await import('./stage.ts')).soundtrack(scene);
  let serial = 0;
  let logging = 0;
  scene.mixer.heard = (kind, name, buffer: any, when, gain, bus, flags, left) => {
    const t0 = performance.now();
    if (buffer && !ids.has(buffer)) ids.set(buffer, `${name}#${++serial}`);
    log.push([kind, +when.toFixed(3), kind === 'cut' ? ids.get(buffer!) : name, buffer ? ids.get(buffer)!.split('#')[1] : '', +(20 * Math.log10(gain + 1e-6)).toFixed(1), bus, flags, +Math.min(999, left).toFixed(2), buffer && kind !== 'cut' ? loudness(buffer) : 0, buffer ? +(buffer.seconds ?? buffer.duration).toFixed(2) : 0]);
    logging += performance.now() - t0;
  };
  const look = (s: Snapshot, view?: number[]) => {
    const [yaw, pitch] = view ? [view[5], view[6]] : player?.look(tick - 1) ?? [s.players[0].yaw, s.players[0].pitch];
    const p = s.players[0], back = p.vehicle === null ? 2.6 : 6.5, cp = Math.cos(pitch), f = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp], e = camera.matrixWorld.elements;
    at[0] = p.position[0]; at[1] = p.position[1]; at[2] = p.position[2];
    e[8] = -f[0]; e[9] = -f[1]; e[10] = -f[2];
    if (view) { camera.position.x = view[2]; camera.position.y = view[3]; camera.position.z = view[4]; return; }
    camera.position.x = at[0] - f[0] * back; camera.position.y = at[1] + eyeHeight(p) + 0.2 - f[1] * back; camera.position.z = at[2] - f[2] * back;
  };
  const settle = async () => { for (let k = 0; k < 400; k++) { if (![...any.bank.sounds.values()].some((x: any) => x.pending) && !(any.music.next && !any.music.next.buffers)) return any.core?.arrived(); await new Promise((ok) => setTimeout(ok, 1)); } };
  let goal = '', place = '', cue = '', stage = '', spent = 0, worst = 0, frames = 0;
  const frame = async (index: number) => {
    const time = ac.currentTime;
    const item = timeline?.frames[index];
    if (item) {
      events = index ? [] : [...initial];
      while (tick < item.tick) {
        const s = game.tick();
        (ctx as any).previous = snapshot; snapshot = s.snapshot; tick++;
        events.push(...s.events);
      }
    } else if (tick < run.ticks) {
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
    look(snapshot, item?.view);
    if (timeline) events = turns.pass(events, snapshot.tick * TICK_DT, level.mission.id, acts);
    const now = +time.toFixed(2);
    if ((snapshot.objective?.id ?? 'complete') !== goal) marks.push([now, 'goal', (goal = snapshot.objective?.id ?? 'complete')]);
    for (const e of events) if (e.type === 'line') marks.push([now, 'line', `${e.speaker}: ${e.id}`]); else if (e.type === 'mission') marks.push([now, 'signal', e.phase]); else if (e.type === 'explosion' || e.type === 'collapse' || e.type === 'playerDowned' || (e.type as string) === 'supply') marks.push([now, e.type, (e as any).kind ?? (e as any).reward ?? '']);
    if (snapshot.players[0].reloading !== (frame as any).loading) { (frame as any).loading = snapshot.players[0].reloading; if (snapshot.players[0].reloading) marks.push([now, 'reload', snapshot.players[0].weapon]); }
    const t = performance.now(); logging = 0;
    if (events.length) scene.events(events);
    stageSound?.(events, time, item?.view);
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
  const total = timeline ? timeline.frames.length - 1 : Math.floor(seconds * HZ) - 2;
  const next = (i: number) => { if (i <= total) void ac.suspend(timeline?.frames[i].at ?? i / HZ).then(async () => { try { await frame(i); } catch (e) { errors.add(String((e as Error).stack ?? e).slice(0, 400)); } next(i + 1); await ac.resume(); }); };
  next(1);
  await frame(0);
  const began = performance.now(), out = await ac.startRendering(), offset = Math.round(lead * RATE), l = out.getChannelData(0).subarray(offset), rr = out.getChannelData(1).subarray(offset), pcm = new Int16Array(l.length * 2);
  let clipped = 0, peak = 0;
  for (let i = 0; i < l.length; i++) { peak = Math.max(peak, Math.abs(l[i]), Math.abs(rr[i])); if (Math.abs(l[i]) >= 1 || Math.abs(rr[i]) >= 1) clipped++; pcm[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, rr[i])) * 32767; }
  if (timeline) {
    while (tick < run.ticks) { game.tick(); tick++; }
    for (const m of marks) m[0] = +(m[0] - lead).toFixed(3);
    for (const entry of log) entry[1] = +(entry[1] - lead).toFixed(3);
  }
  return { pcm, data: { id, seconds, ...run, lead, through: tick, apart: player?.apart, build: rec?.build, seed: rec?.recipe.seed, wallMs: Math.round(performance.now() - began), meanMs: +(spent / frames).toFixed(3), worstMs: +worst.toFixed(1), played: scene.mixer.played, dropped: scene.mixer.dropped, peak, clipped, errors: [...errors].slice(0, 4), bands: BANDS, meter, log, marks } };
}
const send = async (file: string, bytes: Uint8Array) => { await (window as any).__write(file, ''); for (let o = 0; o < bytes.length; o += 3e6) { const part = bytes.subarray(o, o + 3e6); let s = ''; for (let i = 0; i < part.length; i += 32768) s += String.fromCharCode(...part.subarray(i, i + 32768)); await (window as any).__write(file, btoa(s)); } };
Object.assign(window, { __play: async (id: string, file: string, options: any) => { const { pcm, data } = await play(id, options); await send(`${file}.s16`, new Uint8Array(pcm.buffer)); await send(`${file}.json`, new TextEncoder().encode(JSON.stringify(data))); const { meter, log, marks, ...rest } = data; return { ...rest, sounds: log.length, marks: marks.length }; } });
