import type { TierName } from '../../shared/types.ts';

/** One asset: shard index, offset, stored bytes, and the unpacked size when it is gzipped. */
export interface FileEntry { s: number; o: number; n: number; z?: number; heightDelta?: true; stride?: 4 | 32 }
/** One downloadable file. Its name is the start of the SHA-256 of its content. */
export interface ShardEntry { id: string; size: number }
export interface Manifest {
  format: 1;
  /** Set in the folder download. The files are already on this disk, so nothing is copied into the browser. A single-tier folder fixes the quality. The desktop app includes all three. */
  local?: TierName | 'all';
  /** Changes when anything in the game changes. */
  build: string;
  files: Record<string, FileEntry>;
  shards: ShardEntry[];
  packs: { name: string; tier: TierName | 'all'; shards: number[] }[];
  /** The page's own files, kept for playing offline. */
  shell: { path: string; hash: string }[];
}

export const MANIFEST_URL = '/packs/manifest.json';
export const shardUrl = (id: string) => `/packs/${id}.pack`;

/** The part of the download a mission belongs to. Hour and weather of a walk about town make no difference. */
export const placeOf = (mission: string) => (mission.startsWith('explore:') ? 'explore-' + mission.slice(8).split(',')[0] : mission);

/** Foreground work on an empty install. The offline build also uses this
 * list to report the transfer before the title can yield to the player. */
export function firstPacks(mission: string, character: string, preview: boolean, lean = false) {
  // `place-` names what already lies in other packs, see tools/pack/places.ts.
  // At home on the first morning everybody wears what they slept in.
  const place = placeOf(mission), body = ['characters', 'player-' + character, ...(mission === '01-quiet-hours' ? ['player-home-' + character] : [])];
  // The lean renderer brings its own walls, ground and sky, and asks for none of the full one's pictures.
  if (lean) return ['lean', `lean-${place}`, `place-${place}`, 'height', 'vehicles', 'vegetation', ...body, 'equipped', 'audio'];
  // Mission 1 begins without a wait, so its own pack comes first and whole.
  const packs = [...(mission === '01-quiet-hours' ? [`area-${place}`] : []), `place-${place}`, 'height', 'vehicles', 'ground', ...(preview ? ['preview'] : ['ground-detail','wall-detail']),
    'vegetation', ...body, 'equipped', 'audio'];
  if (mission === '01-quiet-hours') packs.push('skyline-east', 'east');
  return packs;
}

export function localTier(local: Manifest['local'], selected: TierName): TierName {
  return local && local !== 'all' ? local : selected;
}

/** Shards a tier needs from one pack, or from all of them. */
export function shardsFor(manifest: Manifest, tier: TierName, pack?: string): number[] {
  const out = new Set<number>();
  for (const p of manifest.packs) if ((p.tier === 'all' || p.tier === tier) && (pack === undefined || p.name === pack)) for (const s of p.shards) out.add(s);
  return [...out];
}

export async function sha256(data: BufferSource): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(digest.subarray(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}
