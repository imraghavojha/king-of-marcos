// Asks a real mission what has become of its people: warnings, who is loaded, on stage and drawn. For when a film shows nobody.
// node tools/characters/people/inside.mjs --mission 01-quiet-hours [--act run] [--after 12] [--watch mate,neighbour] [--query tier=high]
import { writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';
const a = arguments_(), said = [];
const s = await open({ query: `play&mission=${a.mission ?? '01-quiet-hours'}${a.act ? `&act=${a.act}` : ''}&${a.query ?? 'tier=high'}`, size: '1280x720', ready: 300_000, before: async (page) => { page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) said.push(m.text().slice(0, 400)); }); } });
try {
  const { page } = s, all = []; await page.waitForFunction(() => window.__game?.ctx?.snapshot, null, { timeout: 120_000 }).catch(() => { throw new Error(`The mission never started. The page said: ${JSON.stringify([...new Set(said), ...s.errors()].slice(0, 8))}`); });
  const watch = a.watch?.split(',') ?? [];
  if (watch.length) await page.evaluate(() => {
    const { ctx, modules } = window.__game, go = () => { const p = ctx.snapshot?.people?.find((q) => q.id === window.__who)?.position; if (!p || !ctx.camera) return; const a = 0.6; ctx.camera.position.set(p[0] + Math.sin(a) * 2.6, p[1] + 1.55, p[2] + Math.cos(a) * 2.6); ctx.camera.lookAt(p[0], p[1] + 1.05, p[2]); ctx.camera.fov = 50; ctx.camera.updateProjectionMatrix(); ctx.camera.updateMatrixWorld(); }, draw = ctx.draw;
    // Before the stage decides who is near enough, and again before the picture is drawn. Films would take the camera back.
    modules.unshift({ name: 'watch', update: go }); ctx.draw = () => { go(); draw(); };
  });
  for (let i = 0; i < (watch.length || Number(a.shots ?? 3)); i++) {
    if (watch.length) await page.evaluate((id) => { window.__who = id; }, watch[i]);
    await page.waitForTimeout(Number(a.after ?? (watch.length ? 4 : 7)) * 1000);
    all.push(await page.evaluate(async () => {
      const m = await import('/src/client/stage/people.ts'), { ctx } = window.__game, g = ctx.scene.getObjectByName('People'), stage = ctx.scene.getObjectByName('Stage'), c = ctx.camera.position, near = (p) => +Math.hypot(p[0] - c.x, p[2] - c.z).toFixed(1);
      return { count: m.count(), snapshot: (ctx.snapshot?.people ?? []).map((p) => `${p.id} ${p.mode} ${near(p.position)} m`), stage: stage?.children.filter((o) => /person|runner|neigh/.test(o.name)).map((o) => `${o.name} ${near(o.position.toArray())} m ${o.constructor.name}`), group: g && { visible: g.visible, inScene: !!g.parent, matrix: g.matrixWorld.elements.slice(12, 15), meshes: g.children.filter((x) => x.visible).map((x) => `${x.name} x${x.geometry.instanceCount ?? x.count}`) }, camera: c.toArray(), tick: ctx.snapshot?.tick, objective: ctx.snapshot?.objective?.id };
    })); await page.screenshot({ path: `refs/shots/people/inside-${i}.png` });
  }
  writeFileSync('/tmp/people/inside.json', JSON.stringify({ all, said: [...new Set(said)] }, null, 1)); console.log(JSON.stringify({ all, said: [...new Set(said)].slice(0, 12) }, null, 1).slice(0, 6000));
} finally { await s.close(); }
