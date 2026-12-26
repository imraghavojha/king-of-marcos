// Reuse the stage's mission scripts, speaker locations and cutscene tracks without building meshes.
import { Timeline } from '../../../src/client/stage/score.ts';
import { common } from '../../../src/client/stage/common.ts';
import { locate } from '../../../src/client/stage/lines.ts';
import { loadScore } from '../../../src/client/stage/missions.ts';
import { SCENES, ENDS } from '../../../src/client/stage/film/index.ts';
import type { Scene as Reel } from '../../../src/client/stage/film/film.ts';
import type { Place } from '../../../src/client/stage/film/actor.ts';
import type { Scene } from '../../../src/client/audio/engine.ts';
import type { SimEvent, Vec3 } from '../../../src/shared/types.ts';

export async function soundtrack(scene: Scene) {
  const { ctx } = scene, mission = ctx.level!.mission, timeline = new Timeline(), score = await loadScore(mission.id);
  const state = { active: false, holds: false };
  Object.assign(ctx, { film: state });
  let reel: Reel | undefined, place: Place, start = 0, noise = 0, line = 0;
  return (events: SimEvent[], now: number, view?: number[]) => {
    const s = ctx.snapshot!, f = timeline.read(mission, s, events);
    if (events.some(e => e.type === 'line')) {
      common(f, ctx.previous, ctx.alpha);
      score?.(f);
      for (const e of events) if (e.type === 'line') scene.cues.staged(locate(e, f));
    }
    for (const e of events) {
      if (e.type === 'playerHurt' && e.player === scene.me && state.holds && reel?.black === undefined) { scene.film.hear(null); reel = undefined; }
      if (e.type !== 'mission' || e.id !== mission.id) continue;
      if (e.phase === 'restore') reel = undefined;
      const next = e.phase.startsWith('film/') ? SCENES[e.phase.slice(5)] : e.phase === 'complete' && !reel ? ENDS[e.id] : undefined;
      if (!next) continue;
      reel = next;
      place = typeof next.place === 'function' ? next.place(ctx) : next.place;
      start = now; noise = line = 0;
    }
    const t = now - start;
    if (reel && t >= (reel.black === undefined ? Math.max(reel.home[1], reel.control) : reel.black + 2.4)) reel = undefined;
    state.active = view ? !!view[7] : !!reel;
    state.holds = state.active && !!reel && t < reel.control;
    if (!reel || !state.active) return;
    const { origin, yaw } = place, c = Math.cos(yaw), q = Math.sin(yaw), noises = reel.noises ?? [], lines = reel.lines ?? [];
    const world = ([x, y, z]: Vec3): Vec3 => [origin[0] + x * c + z * q, origin[1] + y, origin[2] - x * q + z * c];
    while (noise < noises.length && t >= noises[noise].at) {
      const n = noises[noise++];
      scene.film.hear({ id: n.id, position: world(n.position), scene: true });
    }
    while (line < lines.length && t >= lines[line].at) {
      const l = lines[line++];
      scene.film.hear({ id: 'voice/' + l.speaker + '/' + line, position: world(reel.voice ?? [0, 1.5, 0]), scene: true, seconds: l.seconds, text: l.text });
    }
  };
}
