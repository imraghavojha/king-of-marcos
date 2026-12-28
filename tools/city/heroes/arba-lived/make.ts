// What makes three flats of Arba lived in that a player runs through in the first minutes of mission 1, and that had a kitchen, a sofa and
// sixty square metres of bare floor. Only pieces of the library in ../arba-props, no new shapes and no new bodies: everything hangs on a wall,
// stands against one, or is flat enough to step over, so nobody's way changes. The rows join the lists of the blocks (`into`, read by
// ../arba-props/client.mjs): the same draws, the same rooms, and what hangs on a wall goes with it.
//   node --experimental-strip-types tools/city/heroes/arba-lived/make.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { loadCityTile, tilePath } from '../../../../src/shared/city-load.ts';

const root = new URL('../../../../', import.meta.url), tile = loadCityTile(Uint8Array.from(readFileSync(new URL('assets/built/' + tilePath('27_-3'), root))).buffer);
const library = JSON.parse(readFileSync(new URL('../arba-props/library.json', import.meta.url), 'utf8')).models;
const UP = 0, DOWN = Math.PI, RIGHT = -Math.PI / 2, LEFT = Math.PI / 2;
type Tone = [number, number, number];
const DARK: Tone = [0.24, 0.25, 0.22], WINE: Tone = [0.42, 0.17, 0.19], NAVY: Tone = [0.17, 0.22, 0.31], SAND: Tone = [0.55, 0.48, 0.36];
interface More { h?: number; rx?: number; ry?: number; size?: number; tone?: Tone; depth?: 0 | 1 | 2 }
interface Style { art: [string, string, string, string, string]; books: string[]; coats: Tone[]; tree: boolean; rug: boolean; shoes: string[] }

/** A row of books that is as wide as the shelf stays in the middle of it. */
const loose = (name: string, i: number) => name === 'books_a' ? 0 : name === 'books_b' ? 0.06 * (i % 2 ? 1 : -1) : [0, -0.12, 0.14, 0.05][i % 4];

/** Hands that put things into one room of a block. x along the block, y across it, metres, y from `shift`; `turn` as in ../arba/home.py. */
function room(slug: string, building: string, cell: string, shift = 0) {
  const site = JSON.parse(readFileSync(new URL(`../${slug}/props.live.json`, import.meta.url), 'utf8')), panels = tile.buildings.find((b) => b.name === building)!.panels;
  const [ox, , oz] = site.origin, c = Math.cos(site.yaw), s = Math.sin(site.yaw), floor = site.rooms[cell].floor, rows: unknown[][] = [];
  if (panels.length !== site.panels) throw Error(`${slug}: ${panels.length} panels, the list has ${site.panels}`);
  const world = (x: number, y: number) => [ox + x * c - (y + shift) * s, oz - x * s - (y + shift) * c] as const;
  const row = (name: string, x: number, y: number, h: number, turn: number, panel: number, m: More) => {
    if (!library[name]) throw Error('not in the library: ' + name);
    const [wx, wz] = world(x, y), r = (v: number) => Math.round(v * 1000) / 1000;
    rows.push([name, r(wx), r(floor + h), r(wz), r(turn + site.yaw), m.rx ?? 0, m.ry ?? 0, m.size ?? 1, m.tone ?? 0, panel, cell, m.depth ?? 1]);
  };
  const under = (x: number, z: number, y: number, kinds: string[], normal?: number) => {
    let best = -1, least = 0.4;
    panels.forEach((p, i) => {
      if (!kinds.includes(p.kind)) return;
      const dx = x - p.center[0], dz = z - p.center[2], k = Math.cos(p.yaw), q = Math.sin(p.yaw), along = dx * k - dz * q, across = dx * q + dz * k;
      if (normal === undefined) {
        const d = Math.abs(p.center[1] + p.half[1] - y);
        if (Math.abs(along) <= p.half[0] + 0.02 && Math.abs(across) <= p.half[2] + 0.02 && d < least) [best, least] = [i, d];
      } else if (Math.abs(along) <= p.half[0] + 0.02 && Math.abs(y - p.center[1]) <= p.half[1] + 0.05 && Math.abs(Math.sin(p.yaw - normal)) < 0.05 && Math.abs(across) < least) [best, least] = [i, Math.abs(across)];
    });
    if (best < 0) throw Error(`${slug} ${cell}: nothing holds what is put at ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`);
    return best;
  };
  /** On the floor, or `h` over it on a piece of furniture. */
  const put = (name: string, x: number, y: number, turn: number, m: More = {}) => {
    const [wx, wz] = world(x, y);
    row(name, x, y, m.h ?? 0.004, turn, under(wx, wz, floor, ['floor']), m);
  };
  /** On the wall behind it: it slides to the face of the plaster. x, y: roughly where. */
  const wall = (name: string, x: number, y: number, turn: number, h: number, m: More = {}) => {
    const nx = -Math.sin(turn), ny = Math.cos(turn), [wx, wz] = world(x, y);
    const p = under(wx, wz, floor + 1.4, ['wall', 'partition'], turn + site.yaw), q = panels[p], [cx, cy] = [(q.center[0] - ox) * c - (q.center[2] - oz) * s, -((q.center[0] - ox) * s + (q.center[2] - oz) * c) - shift];
    const reach = q.half[2] + 0.012, gx = Math.abs(nx) > 0.5 ? cx + nx * reach : x, gy = Math.abs(ny) > 0.5 ? cy + ny * reach : y;
    row(name, gx, gy, h, turn, p, m);
    return [gx, gy] as const;
  };
  return { slug, panels: site.panels as number, rows, put, wall };
}

function flat(slug: string, building: string, cell: string, door: number, style: Style, shift = 0) {
  const { panels, rows, put, wall } = room(slug, building, cell, shift), late = door > -4;
  // The faces of the walls to the corridor and to the bedroom, on both sides.
  const [tv] = wall('tv_wall', -17.95, -6.95, RIGHT, 1.05, { depth: 0 }), E = ({ arba: -11.95, 'arba-three': -12.28, 'arba-four': -12.34 } as Record<string, number>)[slug], D = tv, B = D - 0.16, S = -8.4;

  // The bat stood on its end in the middle of the floor (`without`). It lies by the wall.
  if (slug === 'arba-three' && !late) put('baseball_bat', D + 0.12, -5.95, RIGHT + 1.45, { h: 0.035, rx: -1.5 });

  // Where they sit: a rug, the television on the wall, what is left of last night on the table and the floor.
  if (style.rug) put('rug', -15.35, -6.35, LEFT + 0.05);
  wall('bulb_string', D, -6.9, RIGHT, 2.62); wall('bulb_string', D, -2.6, RIGHT, 2.62);
  for (const x of [-16.6, -14.6]) wall('bulb_string', x, S, UP, 2.62);
  wall('bulb_string', E, -7.2, LEFT, 2.62); wall('bulb_string', E, -2.6, LEFT, 2.62);
  const top = 0.393;
  put('pizza_box', -15.25, -7.15, 0.25, { h: top }); put('can_1', -14.98, -6.8, 1, { h: top, depth: 2 }); put('can_0', -15.5, -6.78, 2, { h: top, depth: 2 });
  put('bowl_popcorn', -15.88, -7.18, 0, { h: top, depth: 2 }); put('remote', -15.52, -7.1, 0.7, { h: top, depth: 2 }); put('gamepad', -15.2, -6.85, 2.6, { h: top, depth: 2 });
  put('gamepad', -16.05, -6.1, 0.5, { h: 0.014, depth: 2 }); put('can_3', -14.5, -6.25, 0, { h: 0.045, rx: Math.PI / 2, depth: 2 }); put('book_open', -16.4, -6.45, 0.8, { h: 0.008, depth: 2 });
  put('floor_lamp', -14.25, -8.12, 0.15, { depth: 0 });
  wall(style.art[0], -16.5, S, UP, 1.32); wall(style.art[1], -14.35, S, UP, 1.5); wall('photos_wall', E - 1.05, S, UP, 1.74);

  // The corner by the window side of the door: the tree is still up.
  if (style.tree) { put('tree_small', E - 0.5, S + 0.5, 0.4, { depth: 0 }); put('gift_a', E - 0.95, S + 0.28, 0.3); put('gift_c', E - 0.28, S + 1.08, 1.8); }
  else { put('pachira_aquatica_01', E - 0.5, S + 0.5, 0.4, { depth: 0 }); put('parcel_big', E - 1.05, S + 0.3, 0.2); }

  // Beside the door: coats, shoes, the year on the wall.
  const rack = door - 1.42;
  wall('hook_board', E, rack, LEFT, 0);
  (['coat_hung', 'hoodie_hung', 'coat_hung'] as const).forEach((n, i) => wall(n, E, rack - 0.36 + i * 0.36, LEFT, 0, { tone: style.coats[i], depth: 0 }));
  const [rx, ry] = wall('shoe_rack', E, rack, LEFT, 0, { depth: 0 });
  style.shoes.forEach((n, i) => put(n, rx - 0.02, ry - 0.24 + (i % 3) * 0.24, LEFT + 0.06 * (i - 1), { h: i < 3 ? 0.49 : 0.31, depth: i < 3 ? 1 : 2 }));
  wall('switch', E, door + 0.78, LEFT, 0); if (!late) wall('calendar', E, door + 1.12, LEFT, 1.42);

  // The long wall from the door to the kitchen: books, a board with who washes up when, pictures.
  const [bx, by] = wall('shelf_books', E, late ? -1.6 : -2.75, LEFT, 0, { depth: 0 });
  style.books.forEach((n, i) => put(n, bx - 0.04, by + loose(n, i), LEFT, { h: [0.07, 0.44, 0.8, 1.16, 1.5][i], depth: 1 }));
  put('boombox', bx - 0.14, by, LEFT, { h: 1.8, size: 0.8 });
  if (!late) wall('whiteboard', E, -1.45, LEFT, 0.1);
  put('basket_full', E - 0.42, -0.14, DOWN); put('trashbag', E - 1.25, -0.42, 0.7); put('bin_kitchen', E - 1.72, -0.12, DOWN);

  // The wall to the bedroom.
  if (!late) wall(style.art[2], D, -3.38, RIGHT, 1.3); wall(style.art[3], D, late ? -2.3 : -2.75, RIGHT, 1.38);
  const [ax, ay] = wall('shelf_books', D, -1.55, RIGHT, 0, { depth: 0 });
  [...style.books].reverse().forEach((n, i) => put(n, ax + 0.04, ay + loose(n, i + 2), RIGHT, { h: [0.07, 0.44, 0.8, 1.16, 1.5][i] }));

  // The kitchen in use.
  put('rug_round', -15, -2.75, 0.3, { size: 0.6 });
  put('brass_pan_01', -15.05, -0.42, 0.4, { h: 0.93, tone: [0.35, 0.35, 0.36] }); put('mug', -14.42, -0.42, 1, { h: 0.92, tone: [0.7, 0.28, 0.23], depth: 2 }); put('mug', -14.62, -0.5, 2.4, { h: 0.92, tone: [0.3, 0.42, 0.5], depth: 2 });
  put('cereal_2', -15.95, -0.24, DOWN + 0.2, { h: 2.228 }); put('cereal_0', -15.7, -0.22, DOWN - 0.1, { h: 2.228 }); put('cardboard_box_01', -14.7, -0.32, 1.45, { h: 2.228, size: 0.62 });
  // Laundry on its way, and what lies where it was dropped. Nothing higher than a shoe where people run.
  put('towel_dropped', E - 1.7, -1.35, 0.4, { size: 0.8, tone: [0.5, 0.56, 0.6] }); put('sneakers_b', E - 1.0, door - 1.1, 2.2); put('shirt_dropped', D + 0.75, -5.75, 0.6, { tone: [0.55, 0.3, 0.27] });

  // Through the inner door: somebody else sleeps here on a mattress.
  put('mattress_flat', B - 3.05, -7.2, 0.06, { tone: [0.8, 0.78, 0.74] }); put('duvet_ground', B - 3.05, -7.0, LEFT + 0.2, { h: 0.2, size: 0.78, tone: [0.33, 0.42, 0.52] }); put('pillow_full', B - 3.05, -7.95, 0.1, { h: 0.24 });
  wall(style.art[4], B, late ? -2.3 : -2.9, LEFT, 1.3); wall('poster_space', B, -6.4, LEFT, 1.25); wall('dartboard', B, -1.6, LEFT, 1.45);
  if (slug === 'arba-three' && !late) { wall('curtain_rod', -24, -2.06, RIGHT, 0); for (const d of [-0.44, 0.52]) wall('curtain_side', -24, -2.06 - d, RIGHT, 0, { depth: 0, tone: NAVY }); }
  put('clothes_a', B - 0.75, -1.2, 1.1); put('sneakers_c', B - 2.2, -6.0, 0.7); put('books_pile', B - 2.3, -7.6, 0.4, { depth: 2 });
  return { slug, panels, rows };
}

const all: { slug: string; panels: number; rows: unknown[][] }[] = [
  flat('arba-three', 'Arba Building 3', 'v0.w0', -4.9, { art: ['poster_river', 'poster_concert', 'poster_space', 'poster_film', 'poster_circuit'], books: ['books_a', 'books_b', 'books_c', 'books_a', 'books_c'], coats: [DARK, WINE, NAVY], tree: true, rug: true, shoes: ['sneakers_b', 'boots', 'sneakers_c', 'sneakers_a', 'sneakers_c'] }),
  flat('arba', 'Arba Building 2', 'v2.w0', -5.45, { art: ['poster_film', 'poster_plants', 'poster_concert', 'poster_space', 'poster_lift'], books: ['books_b', 'books_a', 'books_c', 'books_b', 'books_c'], coats: [SAND, NAVY, DARK], tree: false, rug: true, shoes: ['boots', 'sneakers_c', 'sneakers_b', 'sneakers_c', 'sneakers_a'] }),
  // The same flat on the other side of the wall behind the kitchen; its door is nearer to the stove.
  flat('arba', 'Arba Building 2', 'v2.w1', -3.05, { art: ['poster_space', 'poster_river', 'poster_film', 'poster_concert', 'poster_circuit'], books: ['books_c', 'books_b', 'books_a', 'books_c', 'books_b'], coats: [NAVY, SAND, WINE], tree: true, rug: false, shoes: ['sneakers_a', 'sneakers_b', 'boots', 'sneakers_c', 'sneakers_b'] }, 8.5),
  // Across the corridor from the hole they climb through, and the two they pass on the way to the clubhouse.
  flat('arba-three', 'Arba Building 3', 'v0.w1', 5.05 - 8.5, { art: ['poster_plants', 'poster_film', 'poster_concert', 'poster_space', 'poster_concert'], books: ['books_a', 'books_c', 'books_b', 'books_c', 'books_a'], coats: [WINE, DARK, SAND], tree: false, rug: true, shoes: ['sneakers_c', 'boots', 'sneakers_a', 'sneakers_b', 'sneakers_c'] }, 8.5),
  flat('arba-four', 'Arba Building 4', 'v0.w0', -4.65, { art: ['poster_concert', 'poster_circuit', 'poster_film', 'poster_river', 'poster_plants'], books: ['books_c', 'books_a', 'books_b', 'books_c', 'books_a'], coats: [NAVY, DARK, WINE], tree: true, rug: false, shoes: ['boots', 'sneakers_a', 'sneakers_c', 'sneakers_b', 'sneakers_c'] }),
  flat('arba-four', 'Arba Building 4', 'v0.w1', 5.25 - 8.5, { art: ['poster_river', 'poster_plants', 'poster_space', 'poster_concert', 'poster_film'], books: ['books_b', 'books_c', 'books_a', 'books_b', 'books_c'], coats: [SAND, WINE, NAVY], tree: false, rug: true, shoes: ['sneakers_b', 'sneakers_c', 'boots', 'sneakers_a', 'sneakers_b'] }, 8.5),
];
/** Rows of the block that go: name and room. */
const without: Record<string, [string, string][]> = { 'arba-three': [['baseball_bat', 'v0.w0']], arba: [['photos_wall', 'home bed 1']] };
// The room everybody wakes in had bare walls over the bed. Lights, and a shirt that missed the basket.
const waking = room('arba', 'Arba Building 2', 'home bed 1');
waking.wall('bulb_string', -11.45, -17.1, DOWN, 2.62); waking.wall('bulb_string', -10.35, -18.4, LEFT, 2.62);
waking.put('shirt_dropped', -11.35, -19.75, 0.9, { tone: SAND }); waking.put('sneakers_c', -12.0, -18.55, 2.5);
// The string of photos hung over the frame of the door: the first thing one sees on the way out.
waking.rows.push(['photos_wall', 3517.643, -23.64, -292.894, 0.7984, 0, 0, 0.9, 0, 2790, 'home bed 1', 1]);
all.push(waking);
const into: Record<string, { panels: number; props: unknown[][] }> = {};
for (const { slug, panels, rows } of all) (into[slug] ??= { panels, props: [] }).props.push(...rows);
const text = `{ "slug": "arba-lived", "into": {\n${Object.entries(into).map(([k, v]) => `"${k}": { "panels": ${v.panels}, "without": ${JSON.stringify(without[k] ?? [])}, "props": [\n${v.props.map((r) => JSON.stringify(r)).join(',\n')}\n] }`).join(',\n')}\n} }\n`;
writeFileSync(new URL('props.live.json', import.meta.url), text);
for (const [k, v] of Object.entries(into)) console.log(k, v.props.length, 'pieces', Math.round(v.props.reduce((n, r) => n + library[r[0] as string].lods[0][3] / 3, 0)), 'triangles');
