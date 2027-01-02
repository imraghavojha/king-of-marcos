type Child = Node | string | null;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter((c) => c !== null));
  return node;
}
export function pick(text: string, run: () => void, on?: boolean) {
  const button = el('button', on ? 'pick on' : 'pick', text);
  button.type = 'button';
  if (on !== undefined) button.setAttribute('aria-pressed', String(on));
  button.onclick = run;
  return button;
}

/** How many times larger than in a window of 720 lines everything is drawn that stands on the picture (style.css, `zoom`): who sits further away from a larger screen reads it as well. Places are pixels of the window, so they are divided by it. */
export const grown = { by: 1 };
if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.documentElement?.style) {
  const grow = () => { grown.by = Math.max(1, Math.min(innerHeight / 720, innerWidth / 960)); document.documentElement.style.setProperty('--u', grown.by.toFixed(3)); };
  grow(); window.addEventListener('resize', grow);
}

/** The menu that is open now, if there is one. While it is, keys and pad belong to it alone. */
export const opened = () => [...document.querySelectorAll<HTMLElement>('#ui .screen:not([hidden]):not(.off)')].at(-1);
/** Not hidden, and not in a part of the page that is not drawn. */
export const drawn = (n: HTMLElement) => n.getClientRects().length > 0;

/** The line that is lit when a page opens: where he writes, or what is chosen there, or the first one. `was`: the line he left this page by. */
export function light(screen: HTMLElement, was?: string) {
  const lines = [...screen.querySelectorAll<HTMLElement>('input, .pick, .letter')].filter((n) => !n.hidden);
  const to = (was && lines.find((n) => n.textContent === was)) || lines.find((n) => n.matches('#ui.pad .letter')) || lines.find((n) => n instanceof HTMLInputElement && n.type === 'text') || lines.find((n) => n.classList.contains('on')) || lines[0];
  to?.focus({ preventScroll: true }); to?.scrollIntoView({ block: 'nearest' });
}
/** The pages of one screen. Whoever goes back comes back to the line he left by, whoever goes on finds what is chosen there. */
export function pages(screen: HTMLElement) {
  const way: { page: string; by?: string }[] = [];
  let shown: Node | null = null;
  // Keys, pad and Escape press the same buttons, so every way out of a page comes by here.
  screen.addEventListener('click', (e) => {
    const line = (e.target as Element).closest?.('.pick');
    if (line && way.length && shown?.contains(line)) way.at(-1)!.by = line.textContent ?? undefined;
  }, true);
  return (page: string, node: Node) => {
    const back = way.findIndex((w) => w.page === page);
    if (back < 0) way.push({ page }); else way.length = back + 1;
    screen.replaceChildren(shown = node);
    light(screen, back < 0 ? undefined : way[back].by);
  };
}

/**
 * A list out of which one is chosen: the dates, the parts of town. The line he is on is the one that is chosen (menu.ts moves through it), so what starts is always what he sees.
 * Whoever takes it with a key or the pad goes on to `onward`, the line that starts it.
 */
export function dates(rows: readonly { id: string; words: readonly string[] }[], chosen: string, choose: (id: string) => void, onward: () => HTMLElement | null) {
  const list = el('div', 'days dates');
  for (const { id, words } of rows) {
    const row = pick('', () => {}, id === chosen);
    row.onclick = (e) => {
      if (row.classList.contains('on')) { if (!e.detail) onward()?.focus(); return; }
      for (const other of list.children) { other.classList.toggle('on', other === row); other.setAttribute('aria-pressed', String(other === row)); }
      choose(id);
    };
    row.append(...words.map((w) => el('span', '', w)));
    list.append(row);
  }
  return list;
}

/** What fades by itself when the menu is left: the music. */
export const leaving = new Set<() => void>();
let gone = false;
/** From the menu into the game. The picture and the music go first, as everywhere else (core/curtain.ts). */
export function go(query: Record<string, string>) {
  if (gone) return;
  gone = true;
  for (const stop of leaving) stop();
  leaving.clear();
  const cloth = el('div');
  cloth.style.cssText = 'position:fixed;inset:0;z-index:9;background:#0b0c0e';
  document.querySelector('#ui')?.append(cloth);
  cloth.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'forwards' });
  // Whoever comes back with the browser's own key finds the menu and not the dark.
  window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }, { once: true });
  setTimeout(() => { location.search = new URLSearchParams(query).toString(); }, 420);
}
