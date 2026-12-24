import type { ClientContext } from '../../../../src/client/core/context.ts';
import type { CityIndex } from '../../../../src/shared/city.ts';
import type { SimEvent } from '../../../../src/shared/types.ts';
export interface BusLoop {
  update(dt: number): void;
  events(events: SimEvent[]): void;
  change(on: boolean): void;
  /** Everything broken is whole again. */
  mend(): void;
  dispose(): void;
}
export function mountBusLoop(ctx: ClientContext, index: CityIndex): Promise<BusLoop>;
