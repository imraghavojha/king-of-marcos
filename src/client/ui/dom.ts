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
