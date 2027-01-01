import type { SurfaceId, Vec3 } from './types.ts';

// The breakable city. tools/city/buildings writes it, city-load.ts reads it, and the sim and the client both
// use the result, so panel ids always agree. Orders below are part of the file format: append only.

export const CITY_VERSION = 1;
export const CITY_ROOT = 'city/buildings';
/** Buildings are stored by the 128 m square that holds their centre. */
export const CITY_TILE = 128;

export const PANEL_KINDS = ['wall', 'window', 'door', 'floor', 'roof', 'column', 'stair', 'parapet', 'partition', 'rail'] as const;
export type PanelKind = (typeof PANEL_KINDS)[number];

/** What a panel is made of from outside to inside. Decides its chunks, broken edge, sound and weight. */
export const BUILDS = [
  'studSiding', 'studBrick', 'studStone', 'studStucco', 'brick', 'limestone', 'block', 'concrete', 'tiltUp', 'metalSheet',
  'glass', 'curtainWall', 'woodDoor', 'metalDoor', 'rollDoor', 'woodFloor', 'slab', 'trussShingle', 'trussTile', 'trussMetal',
  'steelDeck', 'drywall', 'steelColumn', 'woodPost', 'railing',
] as const;
export type BuildId = (typeof BUILDS)[number];

/**
 * One breakable section. Its id is its index in CompiledBuilding.panels.
 *
 * World = center + Ry(yaw) * Rx(pitch) * local. Walls, windows, doors, partitions, rails and parapets: local x runs
 * along the wall, y is up, -z faces outdoors and half[2] is half the thickness. Floors, roofs and stairs: x and z
 * span the surface and half[1] is half the thickness. A roof has negative pitch when it falls toward local -z.
 */
export interface Panel {
  /** Extra nonstructural collision belonging to this panel. */
  furniture?: Furniture[];
  /** This panel is itself a piece of furniture. */
  furnishing?: boolean;
  /** It stands on the ground and a car knocks it over, whatever its health: a sign, a chair, a barrel. Its `mass` is all that costs. */
  tips?: true;
  kind: PanelKind;
  surface: SurfaceId;
  build: BuildId;
  center: Vec3;
  half: Vec3;
  yaw: number;
  pitch: number;
  storey: number;
  health: number;
  /** Kilograms, for falling damage and for choosing how debris moves. */
  mass: number;
  /** Panels holding this one up. Empty means it rests on the ground. */
  supports: number[];
  /** Share of `supports` that must still stand, 0 to 1. Below it the panel falls. */
  need: number;
  /**
   * Convex outline in local metres, as x,y pairs for upright panels and x,z pairs for flat ones.
   * Null means the full rectangle. Gables, hips and odd corners use it.
   */
  outline: number[] | null;
  /** Hole in local metres [x0, y0, x1, y1]. A window or door panel fills it, or it is a plain passage. */
  opening: [number, number, number, number] | null;
}

export interface Furniture {
  center: Vec3;
  half: Vec3;
  yaw: number;
  surface: SurfaceId;
  /** A rail beside a flight of stairs, found by tools/city/buildings/rails.ts. It lies in the slope: turned like a panel, by yaw and then pitch. */
  rail?: boolean;
  /** Of a rail: bars with air between them. Only its handrail stops a round. */
  open?: boolean;
  pitch?: number;
}

export interface CompiledBuilding {
  id: number;
  name: string | null;
  hero: boolean;
  enterable: boolean;
  min: Vec3;
  max: Vec3;
  panels: Panel[];
}

/** One line of index.json. `id` is the position in the array and never depends on load order. */
export interface CityEntry {
  /** Id in data/geo/buildings.json, for example "c21159". */
  source: string;
  tile: string;
  min: Vec3;
  max: Vec3;
  panels: number;
  hero: boolean;
}

/** Ground lowered under a hero building: inside the outline, in world x and z, it may not rise above `top`. */
export interface GroundCut { outline: [x: number, z: number][]; top: number; hero?: string }

export type HeroSets = Record<string, Record<string, boolean>>;
export interface CityIndex {
  version: number;
  tileSize: number;
  /** Building id in data/geo to hero folder name. */
  heroes?: Record<string, string>;
  /** Hero folder name to its named sets: runs of panel ids, as [first, count]. */
  sets?: Record<string, Record<string, [first: number, count: number][]>>;
  cuts?: GroundCut[];
  /** Hero folder name to the fingerprint of its mesh file. The hero's tile carries the same one. */
  builds?: Record<string, string>;
  buildings: CityEntry[];
}

export const isFlat = (kind: PanelKind) => kind === 'floor' || kind === 'roof' || kind === 'stair';
