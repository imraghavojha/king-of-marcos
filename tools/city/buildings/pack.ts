import { BUILDS, CITY_VERSION, PANEL_KINDS, type CompiledBuilding } from '../../../src/shared/city.ts';
import { BUILDING_WORDS, HEADER_WORDS, FURNITURE_WORDS, OPEN, PANEL_BYTES, RAIL, RAIL_TILT, TILE_MAGIC } from '../../../src/shared/city-load.ts';
import { SURFACES } from '../../../src/shared/constants.ts';

/** About a millimetre. Rounded floats zip to half the size, and the loader needs no change. */
const round = (n: number) => Math.round(n * 1024) / 1024 || (n > 0 ? 1 / 1024 : n < 0 ? -1 / 1024 : 0);
const align = (n: number) => Math.ceil(n / 4) * 4;

/** Throws on anything the loader or the sim could not handle, so a bad building never reaches the game. */
export function checkBuilding(b: CompiledBuilding): void {
  const fail = (i: number, why: string) => { throw new Error(`Building ${b.id} (${b.name ?? 'unnamed'}) panel ${i}: ${why}`); };
  if (!b.panels.length || b.panels.length > 65535) fail(-1, `${b.panels.length} panels`);
  // 0 unseen, 1 on the current path, 2 known to reach the ground.
  const state = new Uint8Array(b.panels.length);
  const visit = (i: number): void => {
    if (state[i] === 2) return;
    if (state[i] === 1) fail(i, 'supports form a loop');
    state[i] = 1;
    for (const s of b.panels[i].supports) {
      if (!Number.isInteger(s) || s < 0 || s >= b.panels.length || s === i) fail(i, `bad support ${s}`);
      visit(s);
    }
    state[i] = 2;
  };
  b.panels.forEach((p, i) => {
    if (![...p.center, ...p.half, p.yaw, p.pitch, ...(p.outline ?? []), ...(p.opening ?? [])].every(Number.isFinite)) fail(i, 'not finite');
    if (p.half.some((h) => h <= 0)) fail(i, 'has no size');
    if (p.supports.length > 255) fail(i, `${p.supports.length} supports`);
    if (p.outline && (p.outline.length < 6 || p.outline.length > 254 || p.outline.length % 2)) fail(i, 'bad outline');
    if (!PANEL_KINDS.includes(p.kind) || !BUILDS.includes(p.build) || !SURFACES.includes(p.surface)) fail(i, 'unknown kind, build or surface');
    visit(i);
  });
}

export function packTile(buildings: CompiledBuilding[], extra: Uint8Array = new Uint8Array()): ArrayBuffer {
  buildings.forEach(checkBuilding);
  const names = buildings.map((b) => new TextEncoder().encode(b.name ?? ''));
  const supports: number[] = [], floats: number[] = [];
  const panelCount = buildings.reduce((n, b) => n + b.panels.length, 0);
  const starts = buildings.flatMap((b) => b.panels.map((p) => {
    const start = [supports.length, floats.length];
    supports.push(...p.supports);
    floats.push(...[...(p.outline ?? []), ...(p.opening ?? [])].map(round));
    return start;
  }));
  const table = HEADER_WORDS * 4;
  const panelsAt = table + buildings.length * BUILDING_WORDS * 4;
  const supportsAt = panelsAt + panelCount * PANEL_BYTES;
  const floatsAt = supportsAt + align(supports.length * 2);
  const namesAt = floatsAt + floats.length * 4;
  const extraAt = align(namesAt + names.reduce((n, x) => n + x.length, 0));
  const furnitureAt = align(extraAt + extra.length);
  const count = buildings.reduce((sum,b) => sum + b.panels.reduce((n,p) => n + (p.furniture?.length ?? 0) + Number(!!p.furnishing),0),0);
  const total = furnitureAt + count * FURNITURE_WORDS * 4;

  const data = new ArrayBuffer(total);
  const u8 = new Uint8Array(data), u16 = new Uint16Array(data), u32 = new Uint32Array(data), f32 = new Float32Array(data);
  u32.set([TILE_MAGIC, total, CITY_VERSION, buildings.length, panelCount, supports.length, floats.length, extraAt, extra.length]);
  new Uint16Array(data, supportsAt, supports.length).set(supports);
  new Float32Array(data, floatsAt, floats.length).set(floats);
  u8.set(extra, extraAt);
  if (count) u32.set([furnitureAt,count],9);
  let fixture = furnitureAt / 4;

  let panel = 0, nameAt = namesAt;
  buildings.forEach((b, i) => {
    const w = (table >> 2) + i * BUILDING_WORDS;
    u32.set([b.id, Number(b.hero) | Number(b.enterable) << 1, panel, b.panels.length], w);
    f32.set([...b.min, ...b.max], w + 4);
    u32.set([nameAt, names[i].length], w + 10);
    u8.set(names[i], nameAt);
    nameAt += names[i].length;
    for (const p of b.panels) {
      const at = panelsAt + panel * PANEL_BYTES, word = at >> 2;
      u8.set([PANEL_KINDS.indexOf(p.kind), SURFACES.indexOf(p.surface), BUILDS.indexOf(p.build), Math.min(p.storey, 255)], at);
      f32.set([...[...p.center, ...p.half].map(round), ...[p.yaw, p.pitch].map((a) => Math.round(a * 65536) / 65536)], word + 1);
      u16.set([Math.min(Math.round(p.health), 65535), Math.min(Math.round(p.mass), 65535)], (at >> 1) + 18);
      u8.set([Math.round(p.need * 255), p.supports.length, p.outline?.length ?? 0, p.opening ? 1 : 0], at + 40);
      u32.set(starts[panel], word + 11);
      if (p.furnishing) {
        u32.set([panel, 256],fixture);
        fixture += FURNITURE_WORDS;
      }
      for (const box of p.furniture ?? []) {
        if (!SURFACES.includes(box.surface) || ![...box.center,...box.half,box.yaw,box.pitch??0].every(Number.isFinite) || box.half.some(n=>n<=0)) throw Error('Invalid furniture hull');
        u32.set([panel,SURFACES.indexOf(box.surface) | (box.rail ? RAIL | (box.open ? OPEN : 0) | (Math.round((box.pitch ?? 0) * RAIL_TILT) & 0xffff) << 16 : 0)],fixture);
        f32.set([...box.center.map(round),...box.half.map(round),box.yaw],fixture+2);
        fixture += FURNITURE_WORDS;
      }
      panel++;
    }
  });
  return data;
}
