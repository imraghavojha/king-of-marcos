import { el, pick } from './dom.ts';

/** CREDITS.md as somebody reads it who plays: no addresses, no paths of our own files, one line for each thing. */
export function readable(text: string): { head: boolean; text: string }[] {
  const out: { head: boolean; text: string }[] = [];
  const rows = text.split('\n');
  for (const [i, raw] of rows.entries()) {
    let line = raw.trim();
    // A title of the file, the rule of a table and the names of its columns.
    if (!line || line.startsWith('# ') || /^\|[-| :]+\|$/.test(line) || /^\|[-| :]+\|$/.test(rows[i + 1]?.trim() ?? '')) continue;
    const head = /^#{2,}\s/.test(line), row = line.startsWith('|');
    line = line.replace(/^(#+|[-*])\s+/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
    if (row) line = line.split('|').map((s) => s.trim()).filter(Boolean).join(' · ').replace(/,? (?:(?:changed |written again )?(?:by|in|at)) `[^`]*`/g, '');
    else line = line.split(/(?<=\.)\s+/).filter((s) => !s.includes('`')).join(' ');
    line = line.replace(/`|\*\*/g, '').trim();
    if (line) out.push({ head, text: line });
  }
  // A heading with nothing left under it.
  return out.filter((l, i) => !l.head || (out[i + 1] && !out[i + 1].head));
}

export function credits(back: () => void): HTMLElement {
  const list = el('div', 'credits'), page = el('div', 'menu', list, pick('Back', back));
  // Not one of the lines: up and down, the stick and the wheel move it while the light stays on Back (menu.ts, pads.ts). It fades at the end at which there is more.
  const more = () => { list.classList.toggle('above', list.scrollTop > 4); list.classList.toggle('below', list.scrollTop + list.clientHeight < list.scrollHeight - 4); };
  list.tabIndex = -1; list.addEventListener('scroll', more, { passive: true });
  void Promise.all([import('../../../CREDITS.md?raw'), import('../../../tools/audio/CREDITS.md?raw')]).then((files) => {
    for (const file of files) for (const line of readable(file.default)) list.append(el(line.head ? 'h2' : 'p', '', line.text));
    more();
  }, () => { list.textContent = 'The credits are in the file CREDITS beside the game.'; });
  return page;
}
