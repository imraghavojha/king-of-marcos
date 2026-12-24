import type { ClientModule } from './context.ts';
import { wantsLean } from '../lean/wanted.ts';

// Loaded on demand so that a broken file in one folder never stops work in another.
const loaders: Record<string, () => Promise<{ create(): ClientModule }>> = {
  render: () => import('../render/index.ts'),
  terrain: () => import('../world/terrain/index.ts'),
  buildings: () => import('../world/buildings/index.ts'),
  vegetation: () => import('../world/vegetation/index.ts'),
  characters: () => import('../characters/index.ts'),
  vehicles: () => import('../vehicles/index.ts'),
  combat: () => import('../combat/index.ts'),
  stage: () => import('../stage/index.ts'),
  audio: () => import('../audio/index.ts'),
  ui: () => import('../ui/index.ts'),
};

/** The lean renderer draws the world by itself and stands in for four modules. */
const replaced = ['terrain', 'buildings', 'vegetation'];

/** `?only=render,terrain` loads just those modules, so each owner can work alone. */
export async function createModules(params: URLSearchParams): Promise<ClientModule[]> {
  const only = params.get('only')?.split(',');
  const lean = wantsLean(params), names = Object.keys(loaders).filter((name) => (!only || only.includes(name)) && !(lean && replaced.includes(name)));
  return Promise.all(names.map(async (name) => (await (lean && name === 'render' ? import('../lean/module.ts') : loaders[name]())).create()));
}
