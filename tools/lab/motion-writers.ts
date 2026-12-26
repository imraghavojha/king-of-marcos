// Instrument only this process, before importing the simulation. No proxy on the typed arrays,
// and no stack sampling on later ticks. Save the actual assignment and the axis it changed.
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'rolldown/utils';
import type { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';

type By = { horizontal?: string; vertical?: string };
let people = new WeakMap<object, By>(), slots: By[] = [], axes = new Map<object, number>();
export const actors = new Map<string, string>();
export function reset(g: Game) {
  const v = g.s.army.view;
  axes = new Map([[v.x, 0], [v.y, 1], [v.z, 2]]);
  actors.clear(); people = new WeakMap(); slots = [];
}
export function writers(slot?: number, at?: Vec3) { return slot !== undefined ? slots[slot] : at ? people.get(at) : undefined; }
function mark(array: number[], i: number, before: number, value: number, by: string) {
  if (before !== array[i]) {
    const axis = axes.get(array);
    let out: By;
    if (axis !== undefined) out = slots[i] ??= {};
    else { out = people.get(array) ?? {}; people.set(array, out); }
    if ((axis ?? i) === 1) out.vertical = by;
    else out.horizontal = by;
  }
  return value;
}
function put(old: Vec3, at: Vec3, by: string) {
  if (at && typeof at === 'object' && at !== old) {
    const rec = people.get(at) ?? {};
    if (!old || at[0] !== old[0] || at[2] !== old[2]) rec.horizontal = by;
    if (!old || at[1] !== old[1]) rec.vertical = by;
    people.set(at, rec);
  }
  return at;
}
function posed(key: string, by: string) { actors.set(key, by); return key; }
Object.assign(globalThis, { __movementMark: mark, __movementPut: put, __movementActor: posed });

type Node = { type: string; start: number; end: number; left?: Node; callee?: Node; arguments?: Node[]; id?: { name?: string } };
export function instrument(path: string, code: string) {
  if (!/(?:\.position|\.[xyz]\[|\bpos\[|\.actor\()/.test(code)) return code;
  const lines = code.split('\n'), starts = [0];
  for (const l of lines) starts.push(starts.at(-1)! + l.length + 1);
  const changes: [number, string][] = [], text = (n: Node) => code.slice(n.start, n.end);
  function wrap(n: Node, before: string, after: string) { changes.push([n.start, before], [n.end, after]); }
  function walk(n: Node, fn = '') {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'FunctionDeclaration' || n.type === 'VariableDeclarator' && /=>/.test(text(n).slice(0, 100))) fn = n.id?.name ?? fn;
    const actor = n.type === 'CallExpression' && n.callee && text(n.callee).endsWith('.actor') && n.arguments?.[0];
    if ((n.type === 'AssignmentExpression' && fn !== 'onGrid') || actor) {
      const lhs = n.left && text(n.left);
      let lo = 0, hi = starts.length;
      while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (starts[mid] <= n.start) lo = mid; else hi = mid; }
      const label = /placed:/.test(lines[lo] + (lines[lo - 1]?.trim().startsWith('//') ? lines[lo - 1] : '')) ? 'placed' :
        actor ? 'posed' : /\btread\(/.test(text(n)) ? 'tread' : fn || 'write';
      const at = JSON.stringify(path + ':' + (lo + 1) + ' ' + label);
      if (actor && actor.type !== 'SpreadElement') wrap(actor, 'globalThis.__movementActor(', ',' + at + ')');
      if (lhs) {
        // Read only simple paths with pure indices. Never repeat a call, increment or arbitrary expression.
        const array = lhs.match(/^((?:\w+\.)+(?:[xyz]|position)|pos)\[([\w.]+)\]$/);
        if (array) wrap(n, 'globalThis.__movementMark(' + array[1] + ',' + array[2] + ',' + lhs + ',(', '),' + at + ')');
        else if (/^(?:\w+\.)+position$/.test(lhs)) wrap(n, 'globalThis.__movementPut(' + lhs + ',(', '),' + at + ')');
        else if (lhs.startsWith('[')) {
          const targets = [...lhs.matchAll(/((?:\w+\.)+(?:x|y|z|position)|pos)\[([\w.]+)\]/g)];
          // A single assignment may write all three axes. The original RHS and destructuring run once.
          if (targets.length) wrap(n, targets.map(x => 'globalThis.__movementMark(' + x[1] + ',' + x[2] + ',' + x[0] + ',(').join(''),
            ('),' + at + ')').repeat(targets.length));
        }
      }
    }
    for (const value of Object.values(n)) {
      if (Array.isArray(value)) for (const v of value) walk(v, fn);
      else if (value && typeof value === 'object') walk(value as Node, fn);
    }
  }
  walk(parseSync(path, code).program as unknown as Node);
  for (const [i, add] of changes.sort((a, b) => b[0] - a[0])) code = code.slice(0, i) + add + code.slice(i);
  return code;
}
export function watch() {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  return registerHooks({ load(url, context, next) {
    const loaded = next(url, context);
    if (!url.startsWith('file:') || !url.endsWith('.ts')) return loaded;
    const path = fileURLToPath(url).slice(root.length);
    if (!/^(?:src\/(?:sim|shared|client\/stage)|content\/missions)\//.test(path) || !loaded.source) return loaded;
    return { ...loaded, source: instrument(path, String(loaded.source)) };
  } });
}
