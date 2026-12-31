// This is a work list. Deliberately do not discard things that look like
// fabric: a banner can have an iron foot, and a cart can carry blankets.
const yielding =
  /flag|banner|shawl|cord|thread|rope|curtain|velvet|webbing|leash|wire|hanging|cloth|reed|weed|kite|sheet|streamer|coat|shirt|foliage|straw|smoke|fume|valance/i;
const high =
  /cart|wagon|wain|tent|trolley|horse|mare|ox$|desk|table|crate|barrel|generator|counter|cannon|rack|chair|trestle|cage|stool|skiff|bench|shed|pallet|shelf|post|chest|wall|gate|door|locker|basket|keg|pole|stockade/i;
export function category(row) {
  if (row.kind === 'bare') return 'No stage mesh found';
  if (row.source === 'horse') return 'Horse';
  if (yielding.test(row.model)) return 'Check flexible material';
  if (high.test(row.model)) return 'Furniture, cover or equipment';
  return 'Other mesh';
}
export function priority(row) {
  const type = category(row);
  const impact = Math.min(2, row.size[1]) * Math.min(4, Math.max(row.size[0], row.size[2]));
  return (
    (type === 'Horse' ? 40 : type === 'Furniture, cover or equipment' ? 20 : type === 'Check flexible material' ? 0 : 10) +
    (row.kind === 'partial' ? 0 : 8) +
    impact
  );
}
export function key(row) {
  return [row.kind, row.source, row.model ?? '', row.key].join('|');
}
export function regressions(list, known) {
  const allowed = new Set(known);
  return list.filter((row) => !allowed.has(key(row)));
}
