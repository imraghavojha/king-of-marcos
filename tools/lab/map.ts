import type { World } from '../../src/sim/world.ts';
import type { Result } from './play.ts';

const COLOURS: Record<string, string> = { wanderer: '#8cd7ff', jumper: '#b7e08a', runner: '#ffd27a', sitter: '#d9b3ff', control: '#ffffff' };
const safe = (s: string) => s.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);

export interface Mark { n: number | string; at: [number, number]; text?: string }

/** The place from above: walls, where everybody went, and a number for each failure. */
export function map(world: World, tracks: { who: string; track: [number, number][] }[], marks: Mark[], around?: [number, number, number]): string {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x: number, z: number, r: number) => { x0 = Math.min(x0, x - r); z0 = Math.min(z0, z - r); x1 = Math.max(x1, x + r); z1 = Math.max(z1, z + r); };
  if (around) add(around[0], around[1], around[2]);
  else { for (const { track } of tracks) for (const [x, z] of track) add(x, z, 12); for (const m of marks) add(...m.at, 12); }
  if (!Number.isFinite(x0)) return '';
  const wide = Math.max(x1 - x0, ((z1 - z0) * 16) / 9), high = (wide * 9) / 16, X = (x0 + x1 - wide) / 2, Z = (z0 + z1 - high) / 2, px = wide / 960;
  const walls: string[] = [];
  for (const b of world.boxes) {
    const { panel: p, c, s } = b, [x, , z] = p.center;
    if (x < X || x > X + wide || z < Z || z > Z + high || (p.kind !== 'wall' && p.kind !== 'partition') || p.half[0] < px * 0.7) continue;
    const dx = p.half[0] * c, dz = -p.half[0] * s;
    walls.push(`M${(x - dx).toFixed(1)} ${(z - dz).toFixed(1)}L${(x + dx).toFixed(1)} ${(z + dz).toFixed(1)}`);
  }
  const line = ({ who, track }: { who: string; track: [number, number][] }) => {
    // Breaks where somebody was put back to a checkpoint.
    const d = track.map(([x, z], i) => `${i && Math.hypot(x - track[i - 1][0], z - track[i - 1][1]) < 25 ? 'L' : 'M'}${x} ${z}`).join('');
    return `<path d="${d}" stroke="${COLOURS[who] ?? '#fff'}" opacity=".55"/>`;
  };
  const dot = ({ n, at: [x, z], text }: Mark) => `<circle cx="${x}" cy="${z}" r="${9 * px}" fill="#c4452d"/><text x="${x}" y="${z + 4.2 * px}" text-anchor="middle">${safe(String(n))}</text>${text ? `<text x="${x + 14 * px}" y="${z + 4.2 * px}">${safe(text)}</text>` : ''}`;
  const names = [...new Set(tracks.map((t) => t.who))].map((who, i) => `<text x="${X + 16 * px}" y="${Z + (26 + i * 18) * px}" fill="${COLOURS[who] ?? '#fff'}">${who}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X} ${Z} ${wide} ${high}" width="960" height="540"><rect x="${X}" y="${Z}" width="${wide}" height="${high}" fill="#0e1012"/><path d="${walls.join('')}" stroke="#5a5f66" stroke-width="${1.1 * px}" fill="none"/><g fill="none" stroke-width="${1.5 * px}">${tracks.map(line).join('')}</g><g font-family="sans-serif" font-weight="600" font-size="${12 * px}" fill="#fff">${marks.map(dot).join('')}${names}</g></svg>`;
}
