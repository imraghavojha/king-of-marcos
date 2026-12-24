// Which room sound does each hero interior get, and do the rooms differ? Uses the real maps, the real rays and the real reverb.
import { devAssets } from '../../../src/client/core/assets.ts';
import { loadLevel } from '../../../src/client/core/level.ts';
import { OP, SIZE, dsp, small } from '../../../src/client/audio/dsp.ts';
import { ROOMS, Space, type Place } from '../../../src/client/audio/space.ts';

async function places(id: string) {
  const level = await loadLevel(id, devAssets()), { world, cityIndex: city } = level, space = new Space(), names = (b: number) => { const at = city?.buildings[b]; return at && city?.heroes?.[at.source]; }, out: string[][] = [];
  for (const [name, area] of Object.entries(level.mission.areas)) {
    const [x, y0, z] = area.center, y = world.groundHeight(x, z, y0 + 0.4), up = world.ray(x, y + 1.6, z, 0, 1, 0, 40);
    if (up < 0) continue;
    const roof = world.distance, hero = names(world.boxes[up].b);
    space.open(world, id, names);
    for (let i = 0; i < 60; i++) space.update(0.05, x, y + 1.6, z, y);
    if (space.indoors > 0.5) out.push([hero ?? 'plain', name, space.place, roof.toFixed(1), space.tone]);
  }
  return out;
}
/** Decay in three bands and the share of energy in the first 50 ms, from the answer of the game's own mixer to a single click. */
function measure() {
  const rows: any = {}, N = 128;
  for (const place of Object.keys(ROOMS) as Place[]) {
    const r = ROOMS[place], mix = dsp(48000, OP, { voices: 1, lean: new URLSearchParams(location.search).get('tier') === 'low', meter: false }, () => {}), say = (...a: number[]) => { const c = new Float64Array(SIZE); c.set(a); mix.command(c, 0); };
    const answer = new Float32Array(Math.ceil((Math.max(r.low, r.mid) + 1) * 375) * N), other = new Float32Array(N), warm = 750;
    mix.put(1, small(Float32Array.of(0, 0.02, 0, 0)), null); say(OP.set, 1, 0, 0, 0, 1, 1, 0); say(OP.room, r.low, r.mid, r.high, r.size, r.level, r.flutter);
    for (let b = 0; b < warm; b++) mix.render(other, new Float32Array(N), b * N);
    // Hardly any of the click itself, all of the room.
    say(OP.start, 0, 1, warm * N, 1, 0, 0, 0, 1, 1, 1e-4, 30000, 5e5);
    for (let b = 0; b * N < answer.length; b++) mix.render(answer.subarray(b * N, b * N + N), other, (warm + b) * N);
    const x = answer; let first = 0; while (first < x.length && Math.abs(x[first]) < 1e-4) first++;
    let l = 0, m = 0; const e: Float64Array[] = [new Float64Array(x.length), new Float64Array(x.length), new Float64Array(x.length)];
    for (let i = 0; i < x.length; i++) { l += (x[i] - l) * 0.05; m += (x[i] - m) * 0.33; e[0][i] = l * l; e[1][i] = (m - l) ** 2; e[2][i] = (x[i] - m) ** 2; }
    const rt = e.map((b) => { let s = 0; const c = new Float64Array(b.length); for (let i = b.length - 1; i >= 0; i--) c[i] = s += b[i]; const at = (db: number) => { const v = c[first] * 10 ** (-db / 10); let i = first; while (i < c.length && c[i] > v) i++; return i / 48000; }; return +((at(25) - at(5)) * 3).toFixed(2); });
    let early = 0, all = 0; for (let i = first; i < x.length; i++) { const v = x[i] ** 2; all += v; if (i < first + 2400) early += v; }
    rows[place] = { decay: rt, gapMs: +(first / 48).toFixed(1), clarity: +(10 * Math.log10(early / (all - early + 1e-9))).toFixed(1), level: ROOMS[place].level, tail: ROOMS[place].tail };
  }
  return rows;
}
Object.assign(window, { __rooms: { places, measure } });
