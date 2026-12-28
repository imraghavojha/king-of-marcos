// With friends the first snapshot comes when the card goes. Each page had fetched one person until then, and that was the one of its own save:
// the others, and for a guest often he himself, were a name and a gun in the air for five seconds and more on a busy machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// What the page builder does for the page: pictures and the like are empty here, and lists of files have nothing in them.
registerHooks({ load(url, context, next) {
  if (/\.(png|webp|jpg|wasm|css|glb|bin)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
  const file = next(url, context), text = url.includes('/src/client/') ? String(file.source ?? '') : '';
  return text.includes('import.meta.glob') ? { ...file, source: text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))') } : file;
} });
const { create, crewOf } = await import('./index.ts');

const room = (...who: string[]) => ({ playerId: 1, roster: who.map((character, id) => ({ id, character, name: character, connected: true })) });
/** Writes down what is asked for. Nothing comes, and that is the end of the start, but not before everybody has been asked for. */
function assets() { const asked = new Set<string>(), no = async (path: string) => { asked.add(path.replace(/^.*\/|\..*$/g, '')); throw new Error('no files here'); }; return { asked, ensure: async () => {}, has: () => false, json: no, buffer: no, url: (p: string) => p }; }

test('before the card goes, everybody in the room has been fetched, not only one', async (t) => {
  t.mock.method(console, 'error', () => {}); t.mock.timers.enable({ apis: ['setTimeout'] });
  const store = assets(), module = create();
  await module.init({ assets: store, tier: 'low', snapshot: null, params: new URLSearchParams(), level: { mission: { id: '02-toll-road' } }, transport: room('raghav', 'aadin', 'dhruv', 'mohit') } as never);
  for (const id of ['raghav', 'aadin', 'dhruv', 'mohit']) assert.ok(store.asked.has(id), `${id} is fetched`);
});

test('nobody twice, and alone only he himself', () => {
  assert.deepEqual(crewOf({ transport: room('mohit', 'dhruv', 'mohit'), snapshot: null } as never), ['mohit', 'dhruv']);
  assert.deepEqual(crewOf({ transport: { playerId: 0 }, snapshot: { players: [{ character: 'dhruv' }] } } as never), ['dhruv']);
});
