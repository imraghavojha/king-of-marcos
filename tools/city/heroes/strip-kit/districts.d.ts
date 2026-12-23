import type { ClientContext } from '../../../../src/client/core/context.ts';
import type { SimEvent } from '../../../../src/shared/types.ts';

export interface District {
  setPower(on: boolean): void;
  events(events: readonly SimEvent[]): void;
  reset(broken: Record<number, number[]>): void;
  dispose(): void;
}
export function install(
  ctx: ClientContext,
  city: { light(id: number, share: number): void },
  area?: '' | 'strip-' | 'lake-' | 'river-',
): Promise<District>;
