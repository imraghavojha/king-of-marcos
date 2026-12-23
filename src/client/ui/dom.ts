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
