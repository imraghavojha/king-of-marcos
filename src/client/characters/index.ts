import type { ClientModule } from '../core/context.ts';

export function create(): ClientModule {
  return { name: 'characters', init() {} };
}
