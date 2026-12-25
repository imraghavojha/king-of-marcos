// The player from tests/missions/m1 as a pair of hands on the real input of the real game. Bundled by pilot.mjs, put into the page by play-through.mjs.
import type { ClientContext, ClientModule } from '../../src/client/core/context.ts';
import type { Input } from '../../src/client/core/input.ts';
import { brain, people } from '../../tests/missions/m1/brain.ts';
import { navigator } from '../../tests/missions/c-path.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';

interface Game { ctx: ClientContext; modules: ClientModule[]; input: Input; view: { yaw: number; pitch: number } }
const wrap = (x: number): number => Math.atan2(Math.sin(x), Math.cos(x));
const DEATH = ANIMS.indexOf('death');
/** Hands for any other mission: to the goal on foot, and at whoever comes close on the way. They need not win, only show what a player sees. */
function plain(w: World): (snap: Snapshot, i: number, t: number) => InputFrame {
  const nav = navigator(w), spot: Vec3 = [0, 0, 0]; let seq = 0, hung = 0;
  return (snap, i, t) => {
    const p = snap.players[i], at = p.position, f: InputFrame = { seq: ++seq, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: t % 240 < 200 ? 1 : 0 }, s = snap.soldiers; if (p.stance === 'dead') return f; if (p.stance === 'downed') { f.buttons = B.use; return f; }
    let best = 40, j = -1; for (let k = 0; k < s.count; k++) { if (s.anim[k] === DEATH || s.pose?.[k]) continue; const d = Math.hypot(s.x[k] - at[0], s.y[k] - at[1], s.z[k] - at[2]); if (d < best && !w.covered(at[0], at[1] + 1.5, at[2], s.x[k], s.y[k] + 1.2, s.z[k])) { best = d; j = k; } }
    if (j >= 0 && p.ammo + p.reserve > 0 && t % 300 < 220) { f.yaw = Math.atan2(at[0] - s.x[j], at[2] - s.z[j]) + Math.sin(t / 9) * 0.03; f.pitch = Math.atan2(s.y[j] + 1.2 - at[1] - 1.55, Math.max(1, best)); f.buttons |= B.aim; if (t % 14 < 2) f.buttons |= B.fire; if (best < 7) f.moveY = -1; return f; }
    const to = snap.objective?.target; if (!to || Math.hypot(to[0] - at[0], to[2] - at[2]) < 1.5) { if (t % 40 < 2) f.buttons |= B.use; f.yaw = p.yaw + 0.02; return f; }
    const q = p.vehicle === null ? nav(at, to, 'plain', i) : to; f.yaw = Math.atan2(at[0] - q[0], at[2] - q[2]); f.moveY = 1; f.buttons |= B.sprint; if (Math.hypot(at[0] - spot[0], at[2] - spot[2]) > 0.7) { spot[0] = at[0]; spot[2] = at[2]; hung = 0; } else if (++hung > 20) { if (t % 9 < 2) f.buttons |= B.jump; if (t % 20 < 2) f.buttons |= B.use; if (hung > 90) f.moveX = hung % 120 < 60 ? 1 : -1; } return f;
  };
}
function start(who = 'good'): { log: string[]; state(): object } {
  const { ctx, modules, input, view } = (window as unknown as { __game: Game }).__game, level = ctx.level!, M = level.mission as never, log: string[] = [], think = level.mission.id === '01-quiet-hours' ? brain(M, level.world, people(M)[who], who) : plain(level.world), hands = (input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }); let tick = -1, f = { moveX: 0, moveY: 0, yaw: view.yaw, pitch: 0, buttons: 0, weaponSlot: 0 }, goal = '', begun = false;
  const thought: [from: number, ms: number][] = []; Object.assign(window, { __thought: thought });
  modules.push({ name: 'pilot', events(events) { for (const e of events) if (e.type === 'playerDowned' || e.type === 'mission' && /restore|complete|retry/.test(e.phase)) log.push(`${tick} ${e.type} ${'phase' in e ? e.phase : ''}`); }, update(dt) {
    const s = ctx.snapshot; if (!s) return;
    if (s.tick !== tick) {
      tick = s.tick; const now = s.objective?.id ?? 'complete'; if (now !== goal) { goal = now; log.push(`${tick} == ${goal} at ${s.players[0].position.map(Math.round)} ${Math.round(performance.now())}`); }
      // While a scene plays nobody has their hands on the keys, and the head has not begun to think.
      const scene = ctx.film?.holds ?? false; if (!scene) begun = true; const from = performance.now(); f = s.objective && begun && !scene ? think(s, 0, tick) : { ...f, moveX: 0, moveY: 0, buttons: 0 }; const took = performance.now() - from; /* What finding the way costs is not the game's. */ if (took > 2) thought.push([Math.round(from), took]); input.clear(); input.select(f.weaponSlot); input.press(f.buttons);
    }
    // A wrist, not a turret. The legs go where the path leads even while the head is still turning.
    const busy = f.buttons & 3, k = 1 - Math.exp(-dt * (busy ? 16 : 5)), e = wrap(f.yaw - view.yaw), driving = s.players[0].vehicle !== null; hands.yaw = e * k; hands.pitch = ((busy ? f.pitch : f.pitch - 0.05) - view.pitch) * k;
    hands.moveX = driving ? f.moveX : f.moveX * Math.cos(e) - f.moveY * Math.sin(e); hands.moveY = driving ? f.moveY : f.moveY * Math.cos(e) + f.moveX * Math.sin(e);
  } });
  return { log, state: () => { const p = ctx.snapshot!.players[0]; return { t: Math.round(tick / 30), goal, at: p.position.map(Math.round), hp: Math.round(p.health), men: ctx.snapshot!.soldiers.count, film: ctx.film?.holds ?? false, drives: p.vehicle !== null }; } };
}
Object.assign(window, { __pilot: { start } });
