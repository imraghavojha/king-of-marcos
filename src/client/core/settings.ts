import { TIERS } from '../../shared/constants.ts';
import type { TierName } from '../../shared/types.ts';

export interface Settings {
  /** Null until the player chooses. The game picks one from the hardware. */
  tier: TierName | null;
  volume: number;
  music: number;
  effects: number;
  voices: number;
  /** Narrows the gap between quiet and loud. */
  night: boolean;
  mono: boolean;
  sensitivity: number;
  aimSensitivity: number;
  invertY: boolean;
  /** Vertical field of view in degrees. */
  fov: number;
  shake: number;
  motionBlur: boolean;
  /** In a great moment the view leans softly towards what is happening, while the hand rests. */
  leadView: boolean;
  /** A small sign for the air that is left under water. Without it the picture and the heart say so. */
  breathSign: boolean;
}

const KEY = 'kom-settings';
const defaults: Settings = { tier: null, volume: 0.7, music: 0.7, effects: 1, voices: 1, night: false, mono: false, sensitivity: 1, aimSensitivity: 0.7, invertY: false, fov: 56, shake: 1, motionBlur: true, leadView: true, breathSign: false };

function load(): Settings {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...defaults }; }
}

export const settings = load();

export function saveSettings(change: Partial<Settings>) {
  Object.assign(settings, change);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Private window: keep them for this visit. */ }
}

/** What the player chose, or a careful guess from the hardware. */
export function pickTier(asked: string | null = null): TierName {
  const choice = (asked ?? settings.tier) as TierName;
  if (TIERS.includes(choice)) return choice;
  const cores = navigator.hardwareConcurrency ?? 4;
  return cores >= 10 ? 'high' : cores > 8 ? 'medium' : 'low';
}
