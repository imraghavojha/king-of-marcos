// Runs in the page before every picture (tools/clip/faults.sh): the faults the owner's rules name, built into people, soldiers, horses and the player's own weapon, and between them the same figures left alone or only touching.
// Everything is really drawn. tools/clip/faults.mjs says which of them the judge found, how deep, and which clean scene it called a fault. The two that change a shape (faults-shape.js) are built into the copy itself.
import { onStage } from '/src/client/stage/people.ts';
import { ChaseCamera } from '/src/client/core/camera.ts';
const { THREE } = window.__game, eye = new THREE.Vector3(), m = new THREE.MeshStandardNodeMaterial({ color: '#c33', side: THREE.DoubleSide }), off = new Map(), arms = new Map(), boxes = {}, list = [], V = (a) => new THREE.Vector3(...a);
let cast = null, focus = null, at = -1, begun = 0; const LENGTH = 15, GAP = 8;
const box = (name, size, p, yaw) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...size), m); b.name = `fault ${name}`; b.position.set(...p); b.rotation.y = yaw; b.frustumCulled = false; window.__game.ctx.scene.add(b); boxes[name] = b; }, gone = () => { for (const k of Object.keys(boxes)) { boxes[k].removeFromParent(); delete boxes[k]; } };

// ---- People of the stage: their place, and one arm ----
function person(s) {
  const d = [0, 0, 0], copy = THREE.Matrix4.prototype.copy, put = s.body.put; off.set(s, d); s.world.copy = function (q) { copy.call(this, q); this.elements[12] += d[0]; this.elements[13] += d[1]; this.elements[14] += d[2]; return this; };
  let floor = s.floor; Object.defineProperty(s, 'floor', { get: () => (floor === null ? null : floor + d[1]), set: (v) => { floor = v; } });
  s.body.put = function (rows, o, world, origin) { put.call(this, rows, o, world, origin); const to = arms.get(s); if (to) reach(rows, o, this.motion, to, origin); };
  const e = () => s.world.elements; return { sort: 'person', name: s.key, s, d, get at() { return [e()[12], e()[13], e()[14]]; }, get front() { const l = Math.hypot(e()[8], e()[10]); return [e()[8] / l, e()[10] / l]; }, corners: () => corners(s) };
}
/** Turns the right arm in shoulder and elbow until the wrist is where it should be, like an arm would: nothing is stretched. */
function reach(rows, o, motion, to, origin) {
  const { rest, parent } = motion, joint = (b) => { const i = o + b * 12, r = [rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2]]; return new THREE.Vector3(...[0, 1, 2].map((k) => rows[i + k * 4] * r[0] + rows[i + k * 4 + 1] * r[1] + rows[i + k * 4 + 2] * r[2] + rows[i + k * 4 + 3])); }, below = (b, q) => { for (let i = q, n = 0; i >= 0 && n < 40; i = parent[i], n++) if (i === b) return true; return false; };
  const turn = (b, q, pivot) => { const M = new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z)), T = new THREE.Matrix4(); for (let j = 0; j < 76; j++) if (parent[j] !== undefined && below(b, j)) { const i = o + j * 12; T.set(...rows.slice(i, i + 12), 0, 0, 0, 1).premultiply(M); const e = T.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[i + r * 4 + c] = e[c * 4 + r]; } };
  const goal = to(joint).sub(new THREE.Vector3(0, 0, 0)), S = joint(14), E = joint(15), W = joint(16), a = S.distanceTo(E), b = E.distanceTo(W), d = Math.min(a + b - 0.002, S.distanceTo(goal)), q = new THREE.Quaternion();
  // First the elbow is bent as far as the way is short, then the whole arm is turned to the spot.
  const now = S.clone().sub(E).angleTo(W.clone().sub(E)), want = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b)))), hinge = S.clone().sub(E).cross(W.clone().sub(E)).normalize(); turn(15, q.setFromAxisAngle(hinge, want - now), E); turn(14, q.setFromUnitVectors(joint(16).sub(S).normalize(), goal.clone().sub(S).normalize()), S);
}
function corners(s) { const rows = new Float32Array(76 * 12); s.body.put(rows, 0, s.world, [0, 0, 0]); const g = s.folk.body[1], p = g.attributes.position.array, b = g.attributes.skinIndex.array, w = g.attributes.skinWeight, out = []; for (let v = 0; v < p.length / 3; v++) { const q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const f = w.getComponent(v, k); if (!f) continue; const i = b[v * 4 + k] * 12; for (let r = 0; r < 3; r++) q[r] += f * (rows[i + r * 4] * p[v * 3] + rows[i + r * 4 + 1] * p[v * 3 + 1] + rows[i + r * 4 + 2] * p[v * 3 + 2] + rows[i + r * 4 + 3]); } out.push(q); } return out; }

// ---- Soldiers and horses: their place ----
let wrapped = false;
function soldier(man) {
  if (!wrapped) { wrapped = true; const P = Object.getPrototypeOf(man), sample = P.sample; P.sample = function (...a) { const d = off.get(this); if (d) for (let k = 0; k < 3; k++) this.position[k] -= d[k]; sample.apply(this, a); if (d) for (let k = 0; k < 3; k++) { this.position[k] += d[k]; this.last[k] += d[k]; } }; }
  const d = [0, 0, 0]; off.set(man, d); return { sort: 'soldier', name: `${man.flags & 8 ? 'horse' : 'soldier'} ${man.id}`, also: `soldier ${man.id}`, man, d, get at() { return [...man.position]; }, get front() { return [Math.sin(man.yaw), Math.cos(man.yaw)]; } };
}

// ---- What is done ----
const side = (a) => [a.front[1], -a.front[0]], put = (a, b, way, ahead = 0) => { const s = side(a), f = a.front, p = a.at, q = b.at; b.d[0] += p[0] + s[0] * way + f[0] * ahead - q[0]; b.d[1] += p[1] - q[1]; b.d[2] += p[2] + s[1] * way + f[1] * ahead - q[2]; };
/** A wall behind him, `deep` metres of him are in it. Its thickness: 60 cm. */
const wall = (a, deep) => { const f = a.front, p = a.at, o = p[0] * f[0] + p[2] * f[1], back = a.corners ? Math.min(...a.corners().map((q) => q[0] * f[0] + q[2] * f[1])) : o - 0.17, to = back + deep - 0.3 - o; box('wall', [2.4, 2.4, 0.6], [p[0] + f[0] * to, p[1] + 1.2, p[2] + f[1] * to], Math.atan2(f[0], f[1])); };
/** [what, kind the judge should give or null, how deep it is placed in cm (0: by the shape), who, begin] */
function cases({ people: [a, b], men: [c, d], riders: [e, g], player: p }) {
  const l = [], add = (name, kind, deep, who, begin, look = who[0]) => { if (who.every(Boolean)) l.push({ name, kind, deep, who, begin, look }); };
  add('clean: he stands', null, 0, [a]); add('a hand in his own hip', 'own body', 8, [a], () => arms.set(a.s, (j) => j(24).add(new THREE.Vector3(0, 0.03, 0)))); add('clean: a hand laid on his thigh', null, 0, [a], () => arms.set(a.s, (j) => { const h = j(24), out = h.clone().sub(j(20)).setY(0).normalize(); return h.addScaledVector(out, 0.13).add(new THREE.Vector3(0, -0.02, 0)); }));
  add('half in a wall', 'body in world', 15, [a], () => wall(a, 0.15)); add('clean: 1 cm in front of the wall', null, 0, [a], () => wall(a, -0.01)); add('feet 10 cm in the floor', 'body in world', 10, [a], () => { a.d[1] = -0.1; }); add('two people in one place', 'body in body', 0, [a, b], () => put(a, b, 0)); add('clean: two people side by side, 80 cm', null, 0, [a, b], () => put(a, b, 0.8));
  add('clean: a soldier stands', null, 0, [c]); add('a soldier half in a wall', 'body in world', 17, [c], () => wall(c, 0.17)); add('a soldier, feet 10 cm in the floor', 'body in world', 10, [c], () => { c.d[1] = -0.1; }); add('two soldiers in one place', 'body in body', 0, [c, d], () => put(c, d, 0)); add('clean: two soldiers side by side, 1 m', null, 0, [c, d], () => put(c, d, 1));
  add('clean: a horse and its rider', null, 0, [e]); add('a horse in a horse, 30 cm beside it', 'body in body', 25, [e, g], () => put(e, g, 0.3)); add('clean: two horses side by side, 1.8 m', null, 0, [e, g], () => put(e, g, 1.8));
  add('clean: the player holds his weapon', null, 0, [p]); add('his rifle through his chest', 'own body', 10, [p], () => { p.moved = true; }); return l;
}

function player() {
  const c = window.__game.modules.find((x) => x.name === 'characters'), s = window.__game.ctx.snapshot.players.find((x) => x.id === window.__game.ctx.playerId) ?? window.__game.ctx.snapshot.players[0], mount = window.__game.ctx.scene.getObjectByName(`weaponMount:${s.id}`), group = window.__game.ctx.scene.getObjectByName(`player:${s.id}`); if (!mount || !group?.visible || s.unarmed || !s.weapon) return null;
  const a = { sort: 'player', name: 'player', moved: false, get at() { return group.position.toArray(); }, get front() { const e = group.matrixWorld.elements, l = Math.hypot(e[8], e[10]); return [e[8] / l, e[10] / l]; } }, update = mount.updateMatrixWorld;
  // The middle of the weapon goes to the middle of the chest, lying across it from front to back as it points.
  mount.updateMatrixWorld = function (force) { if (!a.moved) return update.call(this, force); const { x, y, z } = this.position, b = new THREE.Box3().setFromObject(this); b.getCenter(eye); const g = group.position; this.position.set(x + g.x - eye.x, y + g.y + 1.25 - eye.y, z + g.z - eye.z); update.call(this, true); this.position.set(x, y, z); }; return a;
}
// The lens looks at whoever it is about from in front, half from the side.
{ const update = ChaseCamera.prototype.update; ChaseCamera.prototype.update = function (dt, p, shown, world, camera, ...more) { const r = update.call(this, dt, p, shown, world, camera, ...more); if (focus) { const k = /horse/.test(focus.name) ? 2 : 1, [x, y, z] = focus.home ?? focus.at, f = focus.front, s = side(focus); camera.position.set(x + (f[0] * 2.3 + s[0] * 1.6) * k, y + 1.4 * k, z + (f[1] * 2.3 + s[1] * 1.6) * k); camera.lookAt(x, y + 0.95 * k, z); camera.updateMatrixWorld(); } return r; }; }
let plan = [];
export function place(ctx, n) {
  window.__lab.speed = 0; if (n < 4) return;
  if (!cast) {
    ctx.camera.getWorldPosition(eye); const far = (p) => eye.distanceTo(V(p)), army = window.__game.modules.find((x) => x.name === 'characters')?.army, all = (army?.men ?? []).filter((x) => x && x.alive && x.unit !== 10 && far(x.position) < 60).sort((p, q) => far(p.position) - far(q.position)), rides = (x) => !!(x.flags & 8);
    const people = [...onStage()].filter((s) => s.folk && s.body && !/sit|chair|lie|squat|kneel|hold/i.test(s.body.clip?.name ?? '')).sort((p, q) => far([p.world.elements[12], p.world.elements[13], p.world.elements[14]]) - far([q.world.elements[12], q.world.elements[13], q.world.elements[14]]));
    cast = { people: people.length > 1 ? people.slice(0, 2).map(person) : [], men: all.filter((x) => !rides(x)).slice(0, 2).map(soldier), riders: all.filter(rides).slice(0, 2).map(soldier), player: player() }; if (cast.men.length < 2) cast.men.length = 0; plan = cases(cast); window.__proof = { faults: list, everybody: true }; at = 0; begun = n; start(n); return;
  }
  if (at >= plan.length) return; if (n - begun === LENGTH) { gone(); arms.clear(); for (const d of off.values()) d.fill(0); if (cast.player) cast.player.moved = false; } if (n - begun >= LENGTH + GAP) { at++; begun = n; if (at < plan.length) start(n); }
}
function start(n) { const c = plan[at]; c.look.home = null; c.look.home = [...c.look.at]; focus = c.look; c.begin?.(); list.push({ name: c.name, kind: c.kind, deep: c.deep / 100, who: c.who.flatMap((w) => [w.name, w.also]).filter(Boolean), from: n, to: n + LENGTH }); window.__proof.done = at + 1 === plan.length; }
