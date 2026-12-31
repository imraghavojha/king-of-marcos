// Runs in the page before every picture (capture.mjs --place /tools/clip/proof.js --as proof-<name>): faults of known size, placed by hand at people of the stage, one after another.
// They are really drawn, so the pictures show them too. tools/clip/proof.mjs compares what the judge found with this list.
import { onStage } from '/src/client/stage/people.ts';
import { ChaseCamera } from '/src/client/core/camera.ts';
const { THREE } = window.__game; let one, two, boxes = {}, list = [], from = 12; const off = new Map();
const eye = new THREE.Vector3(), m = new THREE.MeshStandardNodeMaterial({ color: '#c33', side: THREE.DoubleSide });
/** The people stand where the script puts them, plus this much. */
function movable(s) {
  if (off.has(s)) return; const d = [0, 0, 0], copy = THREE.Matrix4.prototype.copy; off.set(s, d); s.world.copy = function (q) { copy.call(this, q); this.elements[12] += d[0]; this.elements[13] += d[1]; this.elements[14] += d[2]; return this; };
  let floor = s.floor; Object.defineProperty(s, 'floor', { get: () => (floor === null ? null : floor + d[1]), set: (v) => { floor = v; } });
}
function box(name, size, at, yaw = 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(...size), m); b.name = `proof ${name}`; b.position.set(...at); b.rotation.y = yaw; b.frustumCulled = false; window.__game.ctx.scene.add(b); boxes[name] = b; return b; }
function gone(name) { boxes[name]?.removeFromParent(); delete boxes[name]; }
function corners(s) { const rows = new Float32Array(76 * 12); s.body.put(rows, 0, s.world, [0, 0, 0]); const g = s.folk.body[1], p = g.attributes.position.array, b = g.attributes.skinIndex.array, w = g.attributes.skinWeight, out = []; for (let v = 0; v < p.length / 3; v += 1) { const q = [0, 0, 0]; let main = 0; for (let k = 0; k < 4; k++) { const f = w.getComponent(v, k); if (!f) continue; if (f > w.getComponent(v, main)) main = k; const i = b[v * 4 + k] * 12; for (let r = 0; r < 3; r++) q[r] += f * (rows[i + r * 4] * p[v * 3] + rows[i + r * 4 + 1] * p[v * 3 + 1] + rows[i + r * 4 + 2] * p[v * 3 + 2] + rows[i + r * 4 + 3]); } out.push([...q, b[v * 4 + main]]); } return out; }
const LENGTH = 24, GAP = 8;
/** [name, kind the judge should give, depth in metres or 0 when nothing should be found, begin, each picture, end] */
const wall = (deep) => { const name = `wall ${deep * 100}`, set = () => { const e = one.world.elements, l = Math.hypot(e[8], e[10]), f = [e[8] / l, e[10] / l], at = Math.min(...corners(one).map((q) => q[0] * f[0] + q[2] * f[1])) + deep - 0.1, o = e[12] * f[0] + e[14] * f[1]; boxes[name].position.set(e[12] + f[0] * (at - o), e[13] + 1.2, e[14] + f[1] * (at - o)); boxes[name].rotation.y = Math.atan2(f[0], f[1]); }; return { begin() { box(name, [2.4, 2.4, 0.2], [0, 0, 0]); set(); }, each: set, end() { gone(name); } }; };
const handAt = () => { const c = corners(one).filter((q) => q[3] >= 9 && q[3] <= 12); return [0, 1, 2].map((k) => (Math.min(...c.map((q) => q[k])) + Math.max(...c.map((q) => q[k]))) / 2); };
const CASES = [
  ['nothing placed', null, 0, {}],
  ['wall 10 cm into the back', 'body in world', 0.1, wall(0.1)], ['wall 5 cm into the back', 'body in world', 0.05, wall(0.05)], ['wall 2 cm into the back', null, 0, wall(0.02)],
  ['table through the hand', 'body in world', 0.05, { begin() { const h = handAt(); box('table', [0.7, 0.03, 0.7], h); }, end() { gone('table'); } }],
  ['floor 6 cm over the soles', 'body in world', 0.06, { begin() { const e = one.world.elements, low = Math.min(...corners(one).map((q) => q[1])); box('floor', [1.6, 0.06, 1.6], [e[12], Math.max(low, one.floor ?? -1e9) + 0.03, e[14]]); }, end() { gone('floor'); } }],
  ['two people in each other', 'body in body', 0.1, { begin() { const a = one.world.elements, b = two.world.elements, d = off.get(two); d[0] = a[12] + a[0] * 0.2 - b[12]; d[1] = a[13] - b[13]; d[2] = a[14] + a[2] * 0.2 - b[14]; }, end() { off.get(two).fill(0); } }],
  ['jump of 1.2 m', 'jump', 1.2, { begin() { off.get(one)[0] = 1.2; }, end() { off.get(one)[0] = 0; } }],
  ['slides 2 cm a picture', 'slide', 0.4, { each() { off.get(one)[0] += 0.02; }, end() { off.get(one)[0] = 0; } }],
  ['hovers 8 cm', 'feet', 0.08, { begin() { off.get(one)[1] = 0.08; }, end() { off.get(one)[1] = 0; } }],
  ['camera in a box', 'camera', 0.03, { begin(ctx) { ctx.camera.getWorldPosition(eye); box('box at the camera', [0.8, 0.8, 0.8], eye.toArray()); }, end() { gone('box at the camera'); } }],
  ['cart into a wall', 'set piece', 0.2, { begin() { const e = one.world.elements, f = [e[8], e[10]]; box('screen', [2, 1.5, 0.3], [e[12] + f[0] * 2.4, e[13] + 0.75, e[14] + f[1] * 2.4], Math.atan2(f[0], f[1])); box('cart', [0.6, 0.6, 0.6], [e[12] + f[0] * 1.5, e[13] + 0.6, e[14] + f[1] * 1.5], Math.atan2(f[0], f[1])); this.f = f; }, each() { boxes.cart.position.x += this.f[0] * 0.04; boxes.cart.position.z += this.f[1] * 0.04; }, end() { gone('screen'); gone('cart'); } }],
  ['vanishes', 'pop', 0, { begin() { this.who = window.__game.ctx.scene.getObjectByName(`stage/${one.key}`); }, each() { this.who.visible = false; }, end() { this.who.visible = true; } }],
];
// The recording stands still and the lens looks at the two from three metres, so that nothing else changes in the picture.
let held = false; { const update = ChaseCamera.prototype.update; ChaseCamera.prototype.update = function (dt, player, shown, world, camera, ...more) { const r = update.call(this, dt, player, shown, world, camera, ...more); if (held && one) { const e = one.world.elements, d = off.get(one); camera.position.set(e[12] - d[0] + e[8] * 2.4 + e[0] * 2, e[13] - d[1] + 1.5, e[14] - d[2] + e[10] * 2.4 + e[2] * 2); camera.lookAt(e[12] - d[0], e[13] - d[1] + 0.95, e[14] - d[2]); camera.updateMatrixWorld(); } return r; }; }
let at = -1, begun = 0;
export function place(ctx, n) {
  window.__lab.speed = 0; if (n < 0) return; if (!one) { ctx.camera.getWorldPosition(eye); const all = [...onStage()].filter((s) => s.folk && s.body && !/sit|chair|lie|squat|kneel/i.test(s.body.clip?.name ?? '')).sort((a, b) => eye.distanceTo(new THREE.Vector3().setFromMatrixPosition(a.world)) - eye.distanceTo(new THREE.Vector3().setFromMatrixPosition(b.world))); if (all.length < 2) return; [one, two] = all; movable(one); movable(two); held = true; at = 0; begun = n + from; window.__proof = { who: [one.key, two.key], cases: list }; list.push({ name: CASES[0][0], kind: null, deep: 0, from: n + from, to: n + from + LENGTH }); return; } if (n < begun) return;
  const now = CASES[at]; if (!now) return; if (n - begun === LENGTH) now[3].end?.(ctx); if (n - begun >= LENGTH + GAP) { at++; begun = n; const next = CASES[at]; if (!next) return; next[3].begin?.(ctx); list.push({ name: next[0], kind: next[1], deep: next[2], from: n, to: n + LENGTH }); } if (n - begun < LENGTH) CASES[at]?.[3].each?.(ctx);
}
