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
  /** A small sign for the air that is left under water. Without it the picture and the heart say so. */
  breathSign: boolean;
}

const KEY = 'kom-settings';
const defaults: Settings = { tier: null, volume: 0.7, music: 0.7, effects: 1, voices: 1, night: false, mono: false, sensitivity: 1, aimSensitivity: 0.7, invertY: false, fov: 56, shake: 1, motionBlur: true, breathSign: false };
const LIMITS: Record<string, [number, number]> = { sensitivity: [0.02, 10], aimSensitivity: [0.02, 10], fov: [40, 100] };

function load(): Settings {
  try { return sound(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return { ...defaults }; }
}
/** A volume that is not a number stops the sound, and an angle that is none the picture. Whatever is broken is as on the first day. */
export function sound(raw: Partial<Record<keyof Settings, unknown>> | null): Settings {
  const out: Record<string, unknown> = { ...defaults };
  for (const [key, usual] of Object.entries(defaults)) {
    const value = raw?.[key as keyof Settings];
    if (key === 'tier') { if (TIERS.includes(value as TierName)) out.tier = value; }
    else if (typeof value !== typeof usual) continue;
    else if (typeof value !== 'number') out[key] = value;
    else if (Number.isFinite(value)) { const [least, most] = LIMITS[key] ?? [0, 1]; out[key] = Math.min(most, Math.max(least, value)); }
  }
  return out as unknown as Settings;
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
