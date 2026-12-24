import type { Material } from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import type { PanelSpec } from './chunks.ts';

/** The army's five contingents and the king's household. Decides banner colours and charges. Append only. */
export const CONTINGENTS = ['pilgrims', 'redBoar', 'orsola', 'guild', 'lantern', 'household'] as const;
export type Contingent = (typeof CONTINGENTS)[number];
/** 0 untouched or freed, 1 passed through, 2 held, 3 fortified. */
export type Occupation = 0 | 1 | 2 | 3;
export interface Zone { center: Vec3 | [x: number, z: number]; radius: number; level: Occupation; contingent: Contingent }

/** What the buildings module does for others. Calls made before it has loaded are kept and applied then. */
export interface CityHost {
  set(slug: string, set: string, shown: boolean): void;
  zones(zones: readonly Zone[]): void;
  light(building: string | number, share: number): void;
  moving: Material;
  rubble(specs: PanelSpec[], seed: number, push: Vec3): void;
}

class CityApi {
  private host: CityHost | null = null;
  private readonly early: ((host: CityHost) => void)[] = [];
  private readonly list = new Map<string, Zone>();
  attach(host: CityHost) { this.host = host; for (const call of this.early.splice(0)) call(host); }
  private run(call: (host: CityHost) => void) { if (this.host) call(this.host); else this.early.push(call); }

  /** The walls' own material, for pieces of building that move. The mesh needs the fields of mesh.ts and a `slot`. */
  moving(use: (material: Material) => void) { this.run((h) => use(h.moving)); }
  /** Breaks what is described into loose pieces that fall and stay. */
  rubble(specs: PanelSpec[], seed: number, push: Vec3) { this.run((h) => h.rubble(specs, seed, push)); }

  /** Shows or hides one of a hero's named sets, in the picture and in this machine's own collision. */
  showSet(slug: string, set: string) { this.run((h) => h.set(slug, set, true)); }
  hideSet(slug: string, set: string) { this.run((h) => h.set(slug, set, false)); }
  swapSet(slug: string, from: string, to: string) { this.run((h) => { h.set(slug, from, false); h.set(slug, to, true); }); }

  /** Dresses every ordinary building in a circle. The same name again replaces it; level 0 cleans it up. */
  occupy(name: string, zone: Zone) { this.list.set(name, zone); const zones = [...this.list.values()]; this.run((h) => h.zones(zones)); }
  /** Share of rooms with a light on, 0 to 1. Takes a hero's folder name or a numeric building id. */
  light(building: string | number, share: number) { this.run((h) => h.light(building, share)); }
}
export const city = new CityApi();
