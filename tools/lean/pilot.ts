// The player from tests/missions/m1 as a pair of hands on the real input of the real game. Bundled by pilot.mjs, put into the page by play-through.mjs.
import type { ClientContext, ClientModule } from '../../src/client/core/context.ts';
import type { Input } from '../../src/client/core/input.ts';
import { brain, people } from '../../tests/missions/m1/brain.ts';

interface Game { ctx: ClientContext; modules: ClientModule[]; input: Input; view: { yaw: number; pitch: number } }
const wrap = (x: number): number => Math.atan2(Math.sin(x), Math.cos(x));
function start(who = 'good'): { log: string[]; state(): object } {
  const { ctx, modules, input, view } = (window as unknown as { __game: Game }).__game, level = ctx.level!, M = level.mission as never, log: string[] = [], think = brain(M, level.world, people(M)[who], who), hands = (input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }); let tick = -1, f = { moveX: 0, moveY: 0, yaw: view.yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, goal = '', begun = false;
  modules.push({ name: 'pilot', events(events) { for (const e of events) if (e.type === 'playerDowned' || e.type === 'mission' && /restore|complete|retry/.test(e.phase)) log.push(`${tick} ${e.type} ${'phase' in e ? e.phase : ''}`); }, update(dt) {
    const s = ctx.snapshot; if (!s) return;
    if (s.tick !== tick) {
      tick = s.tick; const now = s.objective?.id ?? 'complete'; if (now !== goal) { goal = now; log.push(`${tick} == ${goal} at ${s.players[0].position.map(Math.round)} ${Math.round(performance.now())}`); }
      // While a scene plays nobody has their hands on the keys, and the head has not begun to think.
      const scene = ctx.film?.holds ?? false; if (!scene) begun = true; f = s.objective && begun && !scene ? think(s, 0, tick) : { ...f, moveX: 0, moveY: 0, buttons: 0 }; input.clear(); input.select(f.weaponSlot); input.press(f.buttons);
    }
    // A wrist, not a turret. The legs go where the path leads even while the head is still turning.
    const busy = f.buttons & 3, k = 1 - Math.exp(-dt * (busy ? 16 : 5)), e = wrap(f.yaw - view.yaw), driving = s.players[0].vehicle !== null; hands.yaw = e * k; hands.pitch = ((busy ? f.pitch : f.pitch - 0.05) - view.pitch) * k;
    hands.moveX = driving ? f.moveX : f.moveX * Math.cos(e) - f.moveY * Math.sin(e); hands.moveY = driving ? f.moveY : f.moveY * Math.cos(e) + f.moveX * Math.sin(e);
  } });
  return { log, state: () => { const p = ctx.snapshot!.players[0]; return { t: Math.round(tick / 30), goal, at: p.position.map(Math.round), hp: Math.round(p.health), men: ctx.snapshot!.soldiers.count, film: ctx.film?.holds ?? false, drives: p.vehicle !== null }; } };
}
Object.assign(window, { __pilot: { start } });
