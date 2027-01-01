// Are the soldiers there, and what do they cost? Run after every change of src/client/characters/army/compute.ts: the graphics chip may refuse a shader that every test on the processor accepts, and then draws nobody.
// node tools/characters/there.mjs --out folder [--missions 1,10,16] [--tiers high,medium,low]      One picture each, and the share of it that is soldiers: the same instant is drawn with them and without them.
// node tools/characters/there.mjs --out folder --missions 9 --acts 9:roof --at 119.9,-35.4,110.8 [--sec 8] [--turn 2] [--back 6] [--up 3]   The same, with the lens on one place at one second of the act: for the same look at two states. It does not judge: in rain the share of soldiers comes out far too small.
// node tools/characters/there.mjs --cost count-02-toll-road --from 440 --to 600 [--tiers high,medium] [--rounds 3]     Plays a recording of reports/ and gives medians: the pose pass on the chip, the army on the processor.
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { arguments_, open, takeTurn } from '../bench/page.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = arguments_(), out = args.out, tiers = (args.tiers ?? (args.cost ? 'high,medium' : 'high,medium,low')).split(','), all = readdirSync(join(root, 'content/missions')).filter((n) => /^\d\d-/.test(n)).sort();
/** An act with soldiers in the open near its entrance. */ const ACTS = { ...(args.acts ? Object.fromEntries(args.acts.split(',').map((a) => a.split(':'))) : {}) };
/** Less than this of the picture is nobody: a man on his feet 5 m away fills two or three hundredths, snow and signs on the screen up to one. */ const LEAST = 0.015;
const say = (v) => v === null ? 'none' : v.toFixed(3), median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
let bad = false; if (out) mkdirSync(out, { recursive: true }); const end = await takeTurn(args.cost ? 'timing' : 'picture');
try { if (args.cost) await cost(); else for (const n of (args.missions ?? '1,10,16').split(',')) for (const tier of tiers) await there(all[+n - 1], tier).catch((e) => { bad = true; console.log(`${n} ${tier}: FAILED ${String(e).slice(0, 300)}`); }); } finally { await end(); }
process.stdout.write('', () => process.exit(bad ? 1 : 0));

async function there(mission, tier) {
  const act = ACTS[+mission.slice(0, 2)], { page, close, errors } = await open({ query: `lab&play&film&mission=${mission}${act ? `&act=${act}` : ''}&tier=${tier}`, size: '1280x720', held: true });
  try {
    await page.waitForFunction(() => window.__lab && window.__game?.ctx.snapshot, null, { timeout: 150_000 });
    // An opening film has the lens: it is skipped as a player would.
    await page.evaluate(async () => { const lab = window.__lab; lab.until = 60; lab.speed = 1; for (let i = 0; i < 400 && lab.tick < 60; i++) await new Promise((d) => setTimeout(d, 60)); lab.until = Infinity; lab.speed = 1; });
    for (let i = 0; i < 12 && await page.evaluate(() => !!window.__game.ctx.film?.active); i++) { await page.keyboard.down('Space'); await page.waitForTimeout(1800); await page.keyboard.up('Space'); await page.waitForTimeout(700); }
    const place = args.at && { at: args.at.split(',').map(Number), sec: +(args.sec ?? 8), turn: +(args.turn ?? 0), back: +(args.back ?? 6), up: +(args.up ?? 3) }, found = await page.evaluate(async (place) => {
      const lab = window.__lab, { ctx, view } = window.__game, raf = () => new Promise((d) => setTimeout(d, 60)), t = place ? Math.max(lab.tick + 1, place.sec * 30 - 120) : lab.tick + 45; lab.until = t; lab.speed = 1; for (let i = 0; i < 400 && lab.tick < t; i++) await raf(); if (ctx.film?.active) return { count: 0, film: true };
      if (place) { const a = place.turn * Math.PI / 4, [x, y, z] = place.at; window.__at = { from: [x, y + 1, z], to: [x + Math.sin(a) * place.back, y + place.up, z + Math.cos(a) * place.back] }; window.__id = -1; }
      // Somebody alive on his feet, nearest to the players: that is what they are about to see. The lens stands before him where nothing is in between.
      const s = ctx.snapshot, v = s.soldiers, p = s.players[0].position, w = ctx.world, list = Array.from({ length: v.count }, (_, i) => i).filter((i) => !v.engine?.[i] && !(v.flags[i] & 8) && (v.pose?.[i] ?? 0) < 5).sort((a, b) => Math.hypot(v.x[a] - p[0], v.y[a] - p[1], v.z[a] - p[2]) - Math.hypot(v.x[b] - p[0], v.y[b] - p[1], v.z[b] - p[2]));
      if (!place) for (const i of list.slice(0, 60)) for (let k = 0; k < 8; k++) for (const away of [5, 3]) { const a = v.yaw[i] + k * Math.PI / 4, d = [-Math.sin(a), 0.08, -Math.cos(a)], from = [v.x[i], v.y[i] + 1.3, v.z[i]]; const l = Math.hypot(...d), t = w.raycast(from, d.map((n) => n / l), away + 0.5); if (t && t.distance < away + 0.3) continue; window.__at = { from, to: from.map((n, j) => n + d[j] / l * away) }; window.__id = v.id[i]; k = 9; list.length = 0; break; }
      if (!window.__at) return { count: v.count };
      const was = view.update; view.update = function (...a) { const r = was.apply(this, a), c = ctx.camera; window.__drawn = (window.__drawn ?? 0) + 1; const v = ctx.snapshot.soldiers, i = v.count ? Array.from(v.id).indexOf(window.__id) : -1, at = window.__at; if (i >= 0) { const now = [v.x[i], v.y[i] + 1.3, v.z[i]]; at.to = at.to.map((n, j) => n + now[j] - at.from[j]); at.from = now; } c.position.set(...at.to); c.lookAt(...at.from); c.fov = 55; c.updateProjectionMatrix(); c.updateMatrixWorld(); return r; }; // Four seconds of play with the lens there: the eye gets used to the light, cloth hangs, feet are down.
      const then = lab.tick + 120; lab.until = then; lab.speed = 1; for (let i = 0; i < 400 && lab.tick < then; i++) await raf(); const w2 = ctx.snapshot.soldiers, at = window.__at.from; let near = -1, best = Infinity; for (let i = 0; i < w2.count; i++) { const d = Math.hypot(w2.x[i] - at[0], w2.z[i] - at[2]); if (d < best) { best = d; near = i; } } return { count: v.count, id: window.__id, act: ctx.snapshot.objective?.id, near: near < 0 ? '' : `nearest man ${best.toFixed(1)} m from there, at ${[w2.x[near], w2.y[near], w2.z[near]].map((n) => n.toFixed(1)).join(',')}` };
    }, place);
    if (found.id === undefined) { bad = true; console.log(`${mission} ${tier}: ${found.film ? 'a film does not end' : `no soldier to look at, ${found.count} in the game`}. Name an act: --acts ${+mission.slice(0, 2)}:name`); return; }
    // Pictures are counted, not milliseconds: on a busy Mac a second may pass without one, and then both states would be the same picture.
    const drawn = (n) => page.evaluate(async (n) => { const to = (window.__drawn ?? 0) + n; for (let i = 0; i < 600 && window.__drawn < to; i++) await new Promise((d) => setTimeout(d, 50)); if (window.__drawn < to) throw new Error('no new picture within 30 s'); }, n);
    await drawn(20); const shot = () => page.screenshot({ type: 'png' }), name = `${mission.slice(0, 2)}-${tier}`, withThem = await shot(); if (out) await page.screenshot({ type: 'jpeg', quality: 88, path: join(out, `${name}.jpg`) });
    // The same instant without them, and once more without them: what moves by itself (rain, leaves) is not a soldier.
    await page.evaluate(() => { const v = window.__game.ctx.snapshot.soldiers; window.__n = v.count; v.count = 0; }); await drawn(20); const without = await shot(); await drawn(10); const again = await shot();
    const share = await page.evaluate(async (pictures) => { const read = async (b) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = new OffscreenCanvas(320, 180), g = c.getContext('2d'); g.drawImage(i, 0, 0, 320, 180); return g.getImageData(0, 0, 320, 180).data; }, [a, b, c] = await Promise.all(pictures.map(read)); let n = 0; for (let i = 0; i < a.length; i += 4) { const d = (p, q) => Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); if (d(a, b) > 24 && d(b, c) < 12) n++; } return n / (a.length / 4); }, [withThem, without, again].map((b) => b.toString('base64')));
    const wrong = errors().filter((e) => !/favicon|404/.test(e)), ok = (place || share > LEAST) && !wrong.length; bad ||= !ok; console.log(`${!ok ? 'EMPTY ' : place ? 'taken ' : 'there '} ${mission} ${tier}: ${(share * 100).toFixed(1)} % of the picture is soldiers, ${found.count} in the game, act ${found.act}${place ? `, ${found.near}` : ''}${wrong.length ? `\n   ${wrong.slice(0, 2).join('\n   ').slice(0, 500)}` : ''}`);
  } finally { await close(); }
}

async function cost() {
  const file = join(root, 'reports', args.cost, 'recording.json'); if (!existsSync(file)) throw new Error(`no recording ${file}`); const tape = JSON.parse(readFileSync(file, 'utf8')), from = +(args.from ?? 0), to = +(args.to ?? tape.ticks);
  for (const tier of tiers) { const rounds = []; for (let n = 0; n < +(args.rounds ?? 3); n++) {
    const { page, close, errors } = await open({ query: `lab&play&film&mission=${tape.recipe.mission}&report=${args.cost}&tier=${tier}&res=1280x720&drs=0&from=${Math.max(0, from - 60) / 30}`, size: '1280x720', flags: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgpu-developer-features'], held: true, kind: 'timing' });
    try {
      await page.waitForFunction(() => window.__lab && window.__game?.ctx.snapshot, null, { timeout: 150_000 });
      const r = await page.evaluate(async ({ from, to }) => {
        const lab = window.__lab, game = window.__game, { army } = game.modules.find((m) => m.name === 'characters'), gpu = window.__render?.gpu, cpu = [], frames = [], c = army.crowd; const { PoseTimer } = await import('/src/client/characters/army/drill.ts');
        const device = game.ctx.renderer.backend.device, timed = device?.features.has('timestamp-query') && c; if (timed) { c.timer = new PoseTimer(device); c.timer.stats = gpu; } const names = new Set(gpu.timings.keys());
        const was = army.update.bind(army); let on = false, last = 0; army.update = (...a) => { const t = performance.now(); was(...a); const now = performance.now(); if (on) { cpu.push(now - t); frames.push(now - last); } last = now; };
        lab.until = from; lab.speed = 1; const wait = async (t) => { for (let i = 0; i < 3000 && lab.tick < t; i++) await new Promise((d) => setTimeout(d, 10)); }; await wait(from); gpu.timings.clear(); gpu.profiling = true; on = true; lab.until = to; lab.speed = 1; await wait(to); on = false; gpu.profiling = false; await new Promise((d) => setTimeout(d, 300));
        void names; return { cpu, frames, gpu: Object.fromEntries([...gpu.timings]), tick: lab.tick, bodies: army.bodies?.most };
      }, { from, to }); const wrong = errors(); if (wrong.length) { bad = true; console.log(wrong.slice(0, 2).join('\n').slice(0, 600)); }
      const pose = Object.entries(r.gpu).filter(([k]) => /pose|army/i.test(k)); rounds.push({ cpu: median(r.cpu), cpu95: [...r.cpu].sort((a, b) => a - b)[Math.floor(r.cpu.length * 0.95)], pose: pose.map(([k, l]) => [k, median(l), l.length]), all: median(r.gpu.frame ?? []), n: r.cpu.length });
    } finally { await close(); }
  }
    const names = [...new Set(rounds.flatMap((r) => r.pose.map(([k]) => k)))], of = (f) => rounds.map(f).filter((v) => v !== null && v !== undefined); console.log(`${tier}: army on the processor ${say(median(of((r) => r.cpu)))} ms (95 % under ${say(median(of((r) => r.cpu95)))}); ${names.map((k) => `${k} on the chip ${say(median(of((r) => r.pose.find(([n]) => n === k)?.[1])))} ms`).join(', ') || 'no time of the pose pass'}; whole picture on the chip ${say(median(of((r) => r.all)))} ms. Rounds: ${rounds.map((r) => `${say(r.cpu)}/${say(r.pose[0]?.[1] ?? null)} (${r.n})`).join(', ')}`);
  }
}
