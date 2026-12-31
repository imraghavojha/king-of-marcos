// What a building looks like, beside its panels. The city compiler writes it into the client part of a tile.

/** Layer, colour, dirt. */
export type Skin = [layer: number, color: string, dirt: number];

/** Append only: the order is stored. */
export const OPENINGS = [
  'none', 'sash', 'pair', 'picture', 'slider', 'storefront', 'arched', 'ribbon', 'small',
  'panelDoor', 'glassDoor', 'metalDoor', 'garageDoor', 'rollDoor', 'patioDoor',
] as const;
export type Opening = (typeof OPENINGS)[number];

export const PARTS = [
  'gutter', 'downspout', 'condenser', 'windowUnit', 'meter', 'lamp', 'pipe', 'turbine', 'chimney', 'rooftopUnit', 'dish',
  'awning', 'cornice', 'pilaster', 'steps', 'sign', 'shutters', 'hatch', 'band', 'rafterTails', 'bracket', 'poleSign', 'lattice', 'netting',
  'blocked', 'louvre', 'conduit', 'gasMeters', 'splitUnit', 'ghost', 'mural', 'patch', 'stain', 'hood', 'bars', 'fence', 'yard', 'strings',
] as const;
export type PartKind = (typeof PARTS)[number];

/** Kind, panel, position in the panel's space, three sizes whose meaning depends on the kind, skin, text or -1. */
export type Part = [kind: number, panel: number, x: number, y: number, z: number, a: number, b: number, c: number, skin: number, text: number];

/** Skins every generated building has, in this order. */
export const SKINS = ['wall', 'accent', 'trim', 'roof', 'frame', 'door', 'base', 'inside', 'floor', 'ceiling'] as const;
export type SkinId = (typeof SKINS)[number];
export const skinOf = (id: SkinId) => SKINS.indexOf(id);

export const PanelFlag = { front: 1, indoors: 2, party: 4, eave: 8 } as const;

export interface BuildingLook {
  family: string;
  seed: number;
  skins: Skin[];
  parts: Part[];
  texts: string[];
  /** Set on hero buildings: the mesh file that replaces generated geometry. */
  hero?: string;
  /** World position of that mesh's origin. */
  origin?: [number, number, number];
  /** Fingerprint of that mesh file, so a check can tell when picture and walls are from different builds. */
  build?: string;
}
export interface TileLooks {
  looks: BuildingLook[];
  /** Four bytes for each panel of the tile, in order: outer skin, inner skin, opening style, flags. */
  panels: Uint8Array;
}

export function writeLooks({ looks, panels }: TileLooks): Uint8Array {
  const text = new TextEncoder().encode(JSON.stringify(looks)), out = new Uint8Array(4 + text.length + panels.length);
  new DataView(out.buffer).setUint32(0, text.length, true);
  out.set(text, 4);
  out.set(panels, 4 + text.length);
  return out;
}
export function readLooks(extra: Uint8Array): TileLooks {
  const length = new DataView(extra.buffer, extra.byteOffset, 4).getUint32(0, true);
  // Browsers reject shared views in TextDecoder. Copy only the UTF-8 header, never the panel table.
  return { looks: JSON.parse(new TextDecoder().decode(extra.slice(4, 4 + length))) as BuildingLook[], panels: extra.subarray(4 + length) };
}
