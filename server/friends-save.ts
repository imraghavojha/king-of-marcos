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
  /** The version that wrote it, and the act the checkpoint is in: enough to go on when the checkpoint is of no use. */
  build?: string;
  act?: string;
}
export interface Journal { load(): Progress | null; save(progress: Progress): void }

export function journal(dir: string): Journal {
  const file = join(dir, 'friends-v1.bin'), before = join(dir, 'friends-v1.before.bin');
  let sound = false;
  const read = (path: string) => {
    const data = deserialize(readFileSync(path)) as Progress;
    if (typeof data?.mission !== 'string' || !Array.isArray(data.players) || !Array.isArray(data.told) || typeof data.campaign !== 'object' || !data.campaign)
      throw new Error('Invalid friends save');
    // The act is still known.
    if (data.checkpoint && data.checkpoint.mission !== data.mission) delete data.checkpoint;
    return data;
  };
  return {
    /** The newest that can be read. Without any there is nothing to go on with, and that must not keep them from a new game. */
    load() {
      for (const path of [file, before]) try { return read(path); } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.error(`${path} cannot be read:`, error);
      }
      return null;
    },
    save(progress) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(file + '.tmp', serialize(progress), { mode: 0o600, flush: true });
      // One that cannot be read must not push out the last that can. What this program has written itself is good.
      if (!sound) try { read(file); sound = true; } catch { /* None yet, or broken. */ }
      if (sound) renameSync(file, before);
      renameSync(file + '.tmp', file);
      sound = true;
    },
  };
}
