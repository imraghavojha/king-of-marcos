import { cleanHabits } from '../src/shared/habits.ts';
import { cleanCampaign } from '../content/missions/campaign.ts';
import { readExplore } from '../content/missions/explore.ts';
import { CHARACTERS } from '../src/shared/constants.ts';
import { CODE_LENGTH, normalizeCode, type ClientText } from '../src/client/core/net-protocol.ts';
import type { CharacterId } from '../src/shared/types.ts';

/** Largest message a client may send. A full input packet is about 100 bytes. */
export const MAX_MESSAGE = 1024;

export class RateLimit {
  private level: number;
  private last: number;
  private perSecond: number;
  private burst: number;
  constructor(perSecond: number, burst: number, now: number) { this.perSecond = perSecond; this.burst = burst; this.level = burst; this.last = now; }
  take(now: number, cost = 1) {
    this.level = Math.min(this.burst, this.level + ((now - this.last) / 1000) * this.perSecond);
    this.last = now;
    if (this.level < cost) return false;
    this.level -= cost;
    return true;
  }
  full(now: number) { return this.level + ((now - this.last) / 1000) * this.perSecond >= this.burst; }
}

/** Letters, digits, spaces and a little punctuation, so a name is safe in HTML, logs and speech bubbles. */
export function cleanName(name: unknown): string {
  if (typeof name !== 'string') return '';
  return [...name.slice(0, 200).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim();
}

const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;

/** Returns a message with exactly the known fields, or null. */
export function parseText(raw: string): ClientText | null {
  if (raw.length > MAX_MESSAGE) return null;
  let m: any;
  try { m = JSON.parse(raw); } catch { return null; }
  if (typeof m !== 'object' || m === null || Array.isArray(m)) return null;
  if (m.t === 'ready' && typeof m.ready === 'boolean') return { t: 'ready', ready: m.ready };
  if (m.t === 'choose' && CHARACTERS.includes(m.character)) return { t: 'choose', character: m.character };
  if (m.t === 'begin') return { t: 'begin' };
  if (m.t === 'loaded' && Number.isInteger(m.epoch) && m.epoch >= 0 && m.epoch <= 255) return { t: 'loaded', epoch: m.epoch };
  if (m.t === 'film' && typeof m.on === 'boolean' && Number.isInteger(m.epoch) && m.epoch >= 0 && m.epoch <= 255) return { t: 'film', on: m.on, epoch: m.epoch };
  if (m.t === 'leave') return { t: 'leave' };
  if (m.t === 'skipped') return { t: 'skipped' };
  if (m.t === 'mission') return isMissionId(m.id) ? { t: 'mission', id: m.id } : null;
  if (m.t !== 'hello' || !text(m.protocol, 40) || !['create', 'join', 'resume'].includes(m.action)) return null;
  const code = text(m.code, 20) ? normalizeCode(m.code) : undefined;
  if (m.action !== 'create' && code?.length !== CODE_LENGTH) return null;
  if (m.action === 'resume' && !(text(m.token, 64) && m.token.length >= 20)) return null;
  if (m.mission !== undefined && !isMissionId(m.mission)) return null;
  return {
    t: 'hello', ...(m.syncStart === true && { syncStart: true }), ...(m.lobby === true && m.action === 'create' && { lobby: true, ...(m.continueGame === true && { continueGame: true }) }), protocol: m.protocol, build: text(m.build, 40) ? m.build : undefined, action: m.action, code, token: text(m.token, 64) ? m.token : undefined, name: cleanName(m.name),
    character: CHARACTERS.includes(m.character) ? (m.character as CharacterId) : undefined, mission: m.mission,
    difficulty: ['easy', 'regular', 'hard'].includes(m.difficulty) ? m.difficulty : undefined, habits: cleanHabits(m.habits),
    campaign: m.campaign === undefined ? undefined : cleanCampaign(m.campaign),
  };
}
export const isMissionId = (v: unknown): v is string => typeof v === 'string' && (/^[a-z0-9][a-z0-9-]{0,39}$/.test(v) || readExplore(v) !== null);
