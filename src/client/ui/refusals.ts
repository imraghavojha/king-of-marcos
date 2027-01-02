import { parseInvite } from '../core/transport.ts';

/** What a player reads when a game with friends does not open or breaks off. In the app there is no page to reload and no server, only a friend's computer. */
type Words = { said: string; hints?: string[]; again?: boolean };
const NO_ANSWER: Words = {
  said: 'Your friend’s computer does not answer.', again: true,
  hints: ['Is the game still open there, and is the address right?', 'Are you both on the same network? A guest Wi-Fi often keeps computers apart.', 'Your friend’s firewall has to let King of Marcos in.'],
};
const APP: Record<string, Words> = {
  full: { said: 'That game is full.', hints: ['Four can play together. The place of someone who drops out is kept for two minutes.'], again: true },
  'not-found': { said: 'There is no game with that code.', hints: ['Each time a game is opened it gets a new code. Ask your friend for the one on the screen now.'] },
  version: { said: 'You and your friend have different versions of the game.', hints: ['Everybody needs the same download. Whoever has the older one gets the new one from the other.'] },
  'bad-request': { said: 'You and your friend have different versions of the game.', hints: ['Everybody needs the same download.'] },
  'too-many-tries': { said: 'Too many wrong codes.', hints: ['Wait half a minute, then try once more.'], again: true },
  'room-closed': { said: 'The host closed the game.' },
  replaced: { said: 'You joined this game from another window.' },
  'server-error': { said: 'The game stopped on the host’s computer.', hints: ['The host can open it again with Continue. It goes on from the last checkpoint.'] },
  busy: { said: 'A game is already open on this computer.', hints: ['Close it first.'] },
  unreachable: NO_ANSWER,
};
const TYPED = 'kom-typed';
/** What he wrote to get in, for the page where he wrote it. */
export function retype(code: string, server: string | null) {
  const at = server ? new URL(server) : null, short = at ? `${at.host} ${code}` : code, whole = at && parseInvite(short)?.url !== at.href ? `${at.protocol === 'wss:' ? 'https' : 'http'}://${at.host}/?join=${code}` : short;
  try { sessionStorage.setItem(TYPED, whole); } catch { /* Private window: he writes it again. */ }
}
/** Once: whoever comes to the title by another way does not want to join. */
export function typed(): string | null {
  try { const was = sessionStorage.getItem(TYPED); sessionStorage.removeItem(TYPED); return was; } catch { return null; }
}
/** `playing`: he was in the game already, and it broke off. */
export function refusal(reason: string, playing = false): Words | undefined {
  if (playing && reason === 'unreachable') return { said: 'The connection to the game is gone.', hints: ['Choose Play with friends, then Rejoin or Join, to come back.'] };
  // His computer has been started again in the meantime, and the game he was in is not there any more.
  if (playing && reason === 'not-found') return { said: 'The host closed the game.', hints: ['When the host opens it again with Continue, choose Play with friends, then Join. It goes on from the last checkpoint.'] };
  return Object.hasOwn(APP, reason) ? APP[reason] : undefined;
}
