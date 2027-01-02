import { CODE_ALPHABET, CODE_LENGTH, normalizeCode } from '../core/net-protocol.ts';
import { parseInvite } from '../core/transport.ts';
import { el, pick } from './dom.ts';

/** How many letters stand in a line. Up and down in the menu go by it (menu.ts). */
export const ACROSS = 8;
/**
 * Where a friend's code goes: typed, pasted, or letter by letter with the pad. The letters are there only while a pad is used (pads.ts), and only those that occur in a code.
 * `enter` says what is wrong with it, or nothing.
 */
export function codeField(enter: (text: string) => string | void) {
  const input = el('input'), bad = el('p', 'said bad'), say = (text: string, calm = false) => { bad.classList.toggle('bad', !calm); if (bad.textContent !== text) bad.textContent = text; };
  bad.role = 'alert';
  Object.assign(input, { type: 'text', maxLength: 200, spellcheck: false, autocomplete: 'off' });
  const go = () => { const code = parseInvite(input.value)?.code, wrong = code && [...code].some((c) => !CODE_ALPHABET.includes(c)) ? 'No code has a 0, 1, I, L or O in it.' : enter(input.value); if (wrong) say(wrong); }, join = pick('Join', go);
  input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  input.addEventListener('input', () => say(''));
  const write = (text: string) => { input.value = text; input.dispatchEvent(new Event('input')); };
  const paste = navigator.clipboard?.readText ? pick('Paste', () => {
    void navigator.clipboard.readText().then((text) => { if (text.trim()) { write(text.trim()); join.focus(); } }, () => { say(`Press ${/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl '}V.`); input.focus(); });
  }) : null;
  const letter = (text: string, run: () => void) => { const b = el('button', 'letter', text); b.type = 'button'; b.onclick = run; return b; };
  const back = letter('⌫', () => write(input.value.slice(0, -1)));
  back.ariaLabel = 'Delete';
  const letters = el('div', 'letters', ...[...CODE_ALPHABET].map((c) => letter(c, () => {
    if (normalizeCode(input.value).length < CODE_LENGTH) write(input.value + c);
    // The last one is in: the next press joins.
    if (normalizeCode(input.value).length === CODE_LENGTH) join.focus();
  })), back);
  letters.style.setProperty('--across', String(ACROSS));
  return { input, join, say, node: el('div', 'code', el('label', '', '5-character code or invite link', input), paste, letters, bad) };
}
