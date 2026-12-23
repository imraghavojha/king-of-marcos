import type { ClientContext, ClientModule } from '../../../../src/client/core/context.ts';
export function install(ctx: ClientContext): ClientModule & { power(on: boolean): void; dispose(): void };
