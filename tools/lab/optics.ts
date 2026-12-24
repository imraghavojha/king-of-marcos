// npm run lab -- optics 01 [--game 8080]   Compares the camera that the lab computes with the one in the real game, at eight moments of a game.
// Run it when the camera changes. The big moments (docs/SETPIECES.md) are judged with the computed one.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Player } from '../../src/lab/session.ts';
import { REPORTS, saveReport } from '../../server/lab.ts';
import { pairs, type Panel } from './beside.ts';
import { levelFor, simBuild } from './level.ts';
import { plan } from './plan.ts';
import { loaded, stage, until } from './stage.ts';
import { drawing, Lens, project, type Eye } from './view.ts';

export async function optics(args: string[], project_: string): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, mission = CAMPAIGN.find((id) => id.startsWith(`${(args[0] ?? '01').padStart(2, '0')}-`))!;
  const level = await levelFor(mission), build = simBuild(), p = plan(mission, level, build, { seconds: 70, act: option('act'), seed: Number(option('seed', '1')) }), ticks = Array.from({ length: 8 }, (_, i) => Math.round(p.from + 90 + ((p.to - p.from - 120) * i) / 7));
  const out = join(REPORTS, 'optics', mission), id = `optics-${mission}`;
  mkdirSync(out, { recursive: true });
  await saveReport({ meta: { id, by: 'the lab', mission, act: '', note: 'Camera check', ticks: p.recording.ticks, build, at: [] }, recording: p.recording });
  // ---- Computed ----
  const again = new Player(p.recording, level()), lens = new Lens(again.session.game.world), mine = new Map<number, { eye: Eye; svg: string }>();
  while (!again.done && again.session.tick < p.to) {
    const look = again.look(), { snapshot, events } = again.next(), eye = lens.step(snapshot, snapshot.players[0], look, events);
    if (ticks.includes(again.session.tick)) mine.set(again.session.tick, { eye, svg: drawing(again.session.game.world, snapshot, eye, [], `computed, step ${again.session.tick}`) });
  }
  // ---- Real ----
  const scene = await stage(option('port') ? `http://localhost:${option('port')}` : '', project_, false), { page } = scene, panels: [Panel, Panel][] = [];
  let worst = 0, sum = 0;
  try {
    await page.goto(`${scene.url}/?lab&play&film&mission=${mission}&report=${id}&tier=${option('tier', 'high')}&from=${Math.max(0, p.from - 240) / 30}`);
    await loaded(page);
    for (const t of ticks) {
      await until(page, t); scene.whole();
      const real = await page.evaluate(() => { const { ctx } = (window as never as { __game: { ctx: { camera: { position: { toArray(): number[] }; rotation: { x: number; y: number }; fov: number } } } }).__game, c = ctx.camera; return { at: c.position.toArray() as [number, number, number], yaw: c.rotation.y, pitch: c.rotation.x, fov: (c.fov * Math.PI) / 180 }; });
      const { eye, svg } = mine.get(t)!, far = Math.hypot(...eye.at.map((v, i) => v - real.at[i])), turn = Math.hypot(Math.atan2(Math.sin(eye.yaw - real.yaw), Math.cos(eye.yaw - real.yaw)), eye.pitch - real.pitch);
      // What counts: how far things in the picture are from where they should be, at 6, 15 and 40 m.
      let off = 0;
      for (const d of [6, 15, 40]) for (const a of [-0.3, 0, 0.3]) { const q: Vec3 = [real.at[0] - Math.sin(real.yaw + a) * d, real.at[1] + Math.sin(real.pitch) * d, real.at[2] - Math.cos(real.yaw + a) * d], [x, y] = project(eye, q), [X, Y] = project(real, q); off = Math.max(off, Math.hypot(x - X, y - Y) / 2); }
      worst = Math.max(worst, off); sum += off;
      console.log(`step ${t}  lens ${far.toFixed(2)} m apart  ${((turn * 180) / Math.PI).toFixed(1)} degrees  field of view ${((eye.fov * 180) / Math.PI).toFixed(1)} and ${((real.fov * 180) / Math.PI).toFixed(1)}  picture off by ${(off * 100).toFixed(1)}%`);
      const image = join(out, `${t}.jpg`), draft = join(out, `${t}.svg`);
      await page.screenshot({ path: image, type: 'jpeg', quality: 80 }); writeFileSync(draft, svg);
      panels.push([{ image, text: `real, step ${t}` }, { image: draft, text: `computed, picture off by ${(off * 100).toFixed(1)}%` }]);
    }
    const apart = await page.evaluate(() => (window as never as { __lab: { apart: number | null } }).__lab.apart);
    if (apart !== null) console.log(`The game itself differs since step ${apart}, so this says nothing.`);
  } finally { await scene.close(); }
  await pairs(panels, join(out, 'optics.jpg'));
  console.log(`On average ${((sum / ticks.length) * 100).toFixed(1)}% of the picture, at most ${(worst * 100).toFixed(1)}%.\n${join(out, 'optics.jpg')}`);
  // A shaken camera and a fast car may be a little off for a moment.
  return sum / ticks.length < 0.05 && worst < 0.2 ? 0 : 1;
}
