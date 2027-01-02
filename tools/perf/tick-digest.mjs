import { createHash } from 'node:crypto';
import { DefaultSerializer } from 'node:v8';

// V8's normal serialize() can encode an integer in an array as a double in
// one process and a small integer in the other. Feed every number as f64.
// Keep Map/Set order, array holes, explicit undefined, references and typed bytes.
export function digest(state, events) {
  const out = new DefaultSerializer(), seen = new Map();
  function add(v) {
    if (typeof v === 'number') { out.writeUint32(0); out.writeDouble(v); return; }
    if (v === null || typeof v !== 'object') { out.writeUint32(1); out.writeValue(v); return; }
    const id = seen.get(v);
    if (id !== undefined) { out.writeUint32(2); out.writeUint32(id); return; }
    seen.set(v, seen.size);
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) {
      out.writeUint32(3); out.writeValue(v);
    } else if (v instanceof Map) {
      out.writeUint32(4); out.writeUint32(v.size);
      for (const [key, value] of v) { add(key); add(value); }
    } else if (v instanceof Set) {
      out.writeUint32(5); out.writeUint32(v.size);
      for (const value of v) add(value);
    } else {
      out.writeUint32(Array.isArray(v) ? 6 : 7);
      if (Array.isArray(v)) out.writeUint32(v.length);
      const keys = Object.keys(v);
      out.writeUint32(keys.length);
      for (const k of keys) { out.writeValue(k); add(v[k]); }
    }
  }
  add(state); add(events);
  return createHash('sha256').update(out.releaseBuffer()).digest('hex');
}
