import type { TierName } from '../../shared/types.ts';
import type { AssetStore } from '../core/context.ts';
import { settings } from '../core/settings.ts';
import { Bank } from './bank.ts';

/**
 * The main theme behind the menu. Call it from a click, because browsers allow no sound before one.
 * Returns a function that fades it out and lets go of everything.
 */
export async function playTitle(assets: AssetStore, tier: TierName): Promise<() => void> {
  const ac = new AudioContext({ sampleRate: 48000 }), out = new GainNode(ac, { gain: 0 }), bank = new Bank(ac, assets, tier);
  out.connect(ac.destination);
  let over = false;
  const manifest = await assets.json<Bank['manifest']>('audio/sounds.json'), sections = manifest.music?.theme ?? [];
  bank.manifest = manifest;
  const level = () => { if (!over) out.gain.setTargetAtTime(0.8 * settings.volume ** 1.6 * settings.music ** 1.6, ac.currentTime, 0.3); };
  const follow = async (index: number, at: number) => {
    if (over || !sections.length) return;
    const stems = await bank.stems('theme', index);
    if (over) return;
    const start = Math.max(at, ac.currentTime + 0.05);
    for (const buffer of Object.values(stems)) { const s = new AudioBufferSourceNode(ac, { buffer }); s.connect(out); s.start(start); }
    const end = start + sections[index].len;
    setTimeout(() => void follow((index + 1) % sections.length, end), Math.max(0, (end - ac.currentTime - 3) * 1000));
  };
  level();
  const timer = setInterval(level, 250);
  void follow(0, 0);
  return () => { if (over) return; over = true; clearInterval(timer); out.gain.setTargetAtTime(0, ac.currentTime, 0.25); setTimeout(() => void ac.close(), 1500); };
}
