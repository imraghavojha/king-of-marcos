import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deserialize, serialize } from 'node:v8';
import type { Campaign } from '../content/missions/campaign.ts';
import type { SessionConfig } from '../src/shared/types.ts';
import type { Checkpoint } from '../src/sim/index.ts';

// Host disk only. The checkpoint includes typed arrays, Maps and non-finite values. Never accept one over the wire.
export interface Progress {
  mission: string;
  campaign: Campaign;
  difficulty: SessionConfig['difficulty'];
  players: SessionConfig['players'];
  seed: number;
  told: { signal: string; tick: number }[];
  checkpoint?: Checkpoint;
  finished?: boolean;
}
export interface Journal { load(): Progress | null; save(progress: Progress): void }

export function journal(dir: string): Journal {
  const file = join(dir, 'friends-v1.bin');
  return {
    load() {
      try {
        const data = deserialize(readFileSync(file)) as Progress;
        if (typeof data.mission !== 'string' || !Array.isArray(data.players) || !Array.isArray(data.told) ||
            (data.checkpoint && data.checkpoint.mission !== data.mission)) throw new Error('Invalid friends save');
        return data;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw error;
      }
    },
    save(progress) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(file + '.tmp', serialize(progress), { mode: 0o600, flush: true });
      renameSync(file + '.tmp', file);
    },
  };
}
