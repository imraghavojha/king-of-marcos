import type { ClientContext } from '../../../../src/client/core/context.ts';
import type { CityIndex } from '../../../../src/shared/city.ts';
import type { SimEvent } from '../../../../src/shared/types.ts';
export type Power = boolean | { shops?: boolean; courthouse?: boolean; street?: boolean; string?: boolean };
export interface TheSquare { power(on: Power): void; occupied(on: boolean): void; fires(): { key: string; size: number; at: [number, number, number] }[]; update(dt?: number): void; events(events: SimEvent[]): void; reset(broken?: Record<number, number[]>): void; dispose(): void }
export const SLUGS: string[];
export const OCCUPATION: Record<string, string[]>;
export function mountSquare(ctx: ClientContext, index: CityIndex, options?: { power?: Power; occupied?: boolean; slugs?: string[]; volumes?: boolean }): Promise<TheSquare>;
