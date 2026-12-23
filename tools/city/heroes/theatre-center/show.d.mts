import type { ClientContext, ClientModule } from '../../../../src/client/core/context.ts';
import type { SimEvent, Snapshot } from '../../../../src/shared/types.ts';

export type CampusPlace = 'theatre-center' | 'jc-kellam' | 'dorm-tower' | 'dorm-jackson' | 'dorm-san-jacinto';
export interface CampusSet extends ClientModule {
  tick(dt: number, snapshot?: Snapshot | null): void;
  events(events: SimEvent[]): void;
  reset(broken: Record<number, number[]>): void;
  power(value: boolean): void;
  occupied(value: boolean): void;
  revolve(radiansPerSecond: number): void;
  warn(stage: number): void;
  lean(amount: number): void;
  dispose(): void;
}
export function install(
  ctx: ClientContext,
  slug: CampusPlace,
  buildings?: { light(id: number, share: number): void },
): Promise<CampusSet>;
