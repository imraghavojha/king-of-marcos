import type { ClientContext } from '../../../../src/client/core/context.ts';
import type { SimEvent } from '../../../../src/shared/types.ts';
export interface Venue {
  power(on: boolean): void;
  floodlights(on: boolean): void;
  /** Share of full power for each of the four masts, north-west, south-west, north-east, south-east. */
  levels?(list: number[]): void;
  house?(list: number[]): void;
  score(home: number, away: number, time: string, title?: string): void;
  update(dt: number): void;
  events(list: SimEvent[]): void;
  dispose(): void;
}
export function mountVenue(ctx: ClientContext, slug: string, buildingId: number, set?: boolean): Promise<Venue | null>;
