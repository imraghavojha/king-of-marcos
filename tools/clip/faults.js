// Runs in the page before every picture (tools/clip/faults.sh): the faults the owner's rules name, built into people, soldiers, horses and the player's own weapon, and between them the same figures left alone or only touching.
// Everything is really drawn. tools/clip/faults.mjs says which of them the judge found, how deep, and which clean scene it called a fault. The two that change a shape (faults-shape.js) are built into the copy itself.
import { onStage } from '/src/client/stage/people.ts';
import { ChaseCamera } from '/src/client/core/camera.ts';
import { stageHorse } from '/src/client/characters/army/mounts.ts';
const { THREE } = window.__game, eye = new THREE.Vector3(), m = new THREE.MeshStandardNodeMaterial({ color: '#c33', side: THREE.DoubleSide }), off = new Map(), arms = new Map(), legs = new Map(), torn = new Set(), boxes = {}, list = [], V = (a) => new THREE.Vector3(...a);
let cast = null, focus = null, at = -1, begun = 0; const LENGTH = 15, GAP = 8;
const box = (name, size, p, yaw) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...size), m); b.name = `fault ${name}`; b.position.set(...p); b.rotation.y = yaw; b.frustumCulled = false; window.__game.ctx.scene.add(b); boxes[name] = b; }, gone = () => { for (const k of Object.keys(boxes)) { boxes[k].removeFromParent(); delete boxes[k]; } };

// ---- People of the stage: their place, and one arm ----
function person(s) {
  const d = [0, 0, 0], copy = THREE.Matrix4.prototype.copy, put = s.body.put; off.set(s, d); s.world.copy = function (q) { copy.call(this, q); this.elements[12] += d[0]; this.elements[13] += d[1]; this.elements[14] += d[2]; return this; };
  let floor = s.floor; Object.defineProperty(s, 'floor', { get: () => (floor === null ? null : floor + d[1]), set: (v) => { floor = v; } });
  s.body.put = function (rows, o, world, origin) { put.call(this, rows, o, world, origin); const to = arms.get(s); if (to) reach(rows, o, this.motion, to, origin); for (const [k, way] of legs.get(s) ?? []) step(rows, o, this.motion, k, way(), [e()[8], e()[10]]); if (torn.has(s)) for (const b of [22, 23]) { rows[o + b * 12 + 3] += 0.35; rows[o + b * 12 + 11] += 0.35; } };
  const e = () => s.world.elements; return { sort: 'person', name: s.key, s, d, get at() { return [e()[12], e()[13], e()[14]]; }, get front() { const l = Math.hypot(e()[8], e()[10]); return [e()[8] / l, e()[10] / l]; }, corners: () => corners(s) };
}
/** One shoe goes `way` metres forward and up and stays level, the leg follows from the hip: 20 is the left leg, 24 the right. */
function step(rows, o, motion, hip, [ahead, up], f) {
  const l = Math.hypot(...f), feet = [hip + 2, hip + 3].map((b) => [b, rows.slice(o + b * 12, o + b * 12 + 12)]), by = [f[0] / l * ahead, up, f[1] / l * ahead]; if (!ahead && !up) return;
  reach(rows, o, motion, (j) => j(hip + 2).add(new THREE.Vector3(...by)), null, hip); for (const [b, was] of feet) for (let r = 0; r < 3; r++) { was[r * 4 + 3] += by[r]; rows.set(was, o + b * 12); }
}
/** Turns the right arm in shoulder and elbow until the wrist is where it should be, like an arm would: nothing is stretched. `first`: the joint it hangs from, for a leg the hip. */
function reach(rows, o, motion, to, origin, first = 14) {
  const { rest, parent } = motion, joint = (b) => { const i = o + b * 12, r = [rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2]]; return new THREE.Vector3(...[0, 1, 2].map((k) => rows[i + k * 4] * r[0] + rows[i + k * 4 + 1] * r[1] + rows[i + k * 4 + 2] * r[2] + rows[i + k * 4 + 3])); }, below = (b, q) => { for (let i = q, n = 0; i >= 0 && n < 40; i = parent[i], n++) if (i === b) return true; return false; };
  const turn = (b, q, pivot) => { const M = new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z)), T = new THREE.Matrix4(); for (let j = 0; j < 76; j++) if (parent[j] !== undefined && below(b, j)) { const i = o + j * 12; T.set(...rows.slice(i, i + 12), 0, 0, 0, 1).premultiply(M); const e = T.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[i + r * 4 + c] = e[c * 4 + r]; } };
  const goal = to(joint).sub(new THREE.Vector3(0, 0, 0)), S = joint(first), E = joint(first + 1), W = joint(first + 2), a = S.distanceTo(E), b = E.distanceTo(W), d = Math.min(a + b - 0.002, S.distanceTo(goal)), q = new THREE.Quaternion();
  // First the elbow is bent as far as the way is short, then the whole arm is turned to the spot.
  const now = S.clone().sub(E).angleTo(W.clone().sub(E)), want = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b)))), hinge = S.clone().sub(E).cross(W.clone().sub(E)).normalize(); turn(first + 1, q.setFromAxisAngle(hinge, want - now), E); turn(first, q.setFromUnitVectors(joint(first + 2).sub(S).normalize(), goal.clone().sub(S).normalize()), S);
}
function corners(s) { const rows = new Float32Array(76 * 12); s.body.put(rows, 0, s.world, [0, 0, 0]); const g = s.folk.body[1], p = g.attributes.position.array, b = g.attributes.skinIndex.array, w = g.attributes.skinWeight, out = []; for (let v = 0; v < p.length / 3; v++) { const q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const f = w.getComponent(v, k); if (!f) continue; const i = b[v * 4 + k] * 12; for (let r = 0; r < 3; r++) q[r] += f * (rows[i + r * 4] * p[v * 3] + rows[i + r * 4 + 1] * p[v * 3 + 1] + rows[i + r * 4 + 2] * p[v * 3 + 2] + rows[i + r * 4 + 3]); } out.push(q); } return out; }

// ---- Soldiers and horses: their place ----
let wrapped = false;
function soldier(man) {
  if (!wrapped) { wrapped = true; const P = Object.getPrototypeOf(man), sample = P.sample; P.sample = function (...a) { const d = off.get(this); if (d) for (let k = 0; k < 3; k++) this.position[k] -= d[k]; sample.apply(this, a); if (d) for (let k = 0; k < 3; k++) { this.position[k] += d[k]; this.last[k] += d[k]; } }; }
  const d = [0, 0, 0]; off.set(man, d); return { sort: 'soldier', name: `soldier ${man.id}`, man, d, get at() { return [...man.position]; }, get front() { return [-Math.sin(man.yaw), -Math.cos(man.yaw)]; } };
}
/** A horse of our own on free ground before the player, as the herds are drawn. */
const horses = new Map(); let ground = null;
const horse = (id) => ({ sort: 'horse', name: 'horse', get at() { return ground.at; }, get front() { return ground.side; }, out(way) { const [x, y, z] = ground.at, f = ground.side; horses.set(id, { position: [x + f[1] * way, y, z - f[0] * way], yaw: Math.atan2(-f[0], -f[1]), speed: 0, graze: 0, barding: 'none' }); } });

// ---- What is done ----
const side = (a) => [a.front[1], -a.front[0]], put = (a, b, way, ahead = 0) => { const s = side(a), f = a.front, p = a.at, q = b.at; b.d[0] += p[0] + s[0] * way + f[0] * ahead - q[0]; b.d[1] += p[1] - q[1]; b.d[2] += p[2] + s[1] * way + f[1] * ahead - q[2]; };
/** A wall behind him, `deep` metres of him are in it. Its thickness: 60 cm. */
const wall = (a, deep) => { const f = a.front, p = a.at, o = p[0] * f[0] + p[2] * f[1], back = a.corners ? Math.min(...a.corners().map((q) => q[0] * f[0] + q[2] * f[1])) : o - 0.17, to = back + deep - 0.3 - o; box('wall', [2.4, 2.4, 0.6], [p[0] + f[0] * to, p[1] + 1.2, p[2] + f[1] * to], Math.atan2(f[0], f[1])); };
/** [what, kind the judge should give or null, how deep it is placed in cm (0: by the shape), who, begin] */
function cases({ people: [a, b], men: [c, d], horses: [e, g], player: p }) {
  const l = [], add = (name, kind, deep, who, begin, look = who[0]) => { if (who.every(Boolean)) l.push({ name, kind, deep, who, begin, look }); };
  add('clean: he stands', null, 0, [a]); add('a hand in his own hip', 'own body', 8, [a], () => arms.set(a.s, (j) => j(24).add(new THREE.Vector3(0, 0.03, 0)))); add('clean: a hand beside his thigh', null, 0, [a], () => arms.set(a.s, (j) => { const h = j(24), out = h.clone().sub(j(20)).setY(0).normalize(); return h.addScaledVector(out, 0.17).add(new THREE.Vector3(0, -0.02, 0)); }));
  add('half in a wall', 'body in world', 15, [a], () => wall(a, 0.15)); add('clean: 1 cm in front of the wall', null, 0, [a], () => wall(a, -0.01)); add('feet 10 cm in the floor', 'body in world', 10, [a], () => { a.d[1] = -0.1; }); add('a foot half a metre beside its shin', 'stretched', 40, [a], () => torn.add(a.s)); add('two people in one place', 'body in body', 0, [a, b], () => put(a, b, 0));
  // Time stands still, only the shoe moves: 15 cm forward and back again at 0.6 m a second.
  const scuff = () => 0.02 * Math.max(0, Math.min(since, 15 - since)); add('one shoe dragged flat over the ground, the other stands', 'slide', 28, [a], () => legs.set(a.s, [[20, () => [scuff(), 0]]])); add('clean: the same shoe swung 1.5 cm over the ground', null, 0, [a], () => legs.set(a.s, [[20, () => [scuff(), 0.015]]]));
  add('both shoes slide under him', 'slide', 28, [a], () => legs.set(a.s, [[20, () => [scuff(), 0]], [24, () => [scuff(), 0]]])); add('the shoe he stands on slides, the other is in the air', 'slide', 28, [a], () => legs.set(a.s, [[20, () => [scuff(), 0]], [24, () => [0, 0.12]]]));
  add('clean: two people side by side, 80 cm', null, 0, [a, b], () => put(a, b, 0.8));
  add('clean: a soldier stands', null, 0, [c]); add('a soldier half in a wall', 'body in world', 17, [c], () => wall(c, 0.17)); add('a soldier, feet 10 cm in the floor', 'body in world', 10, [c], () => { c.d[1] = -0.1; }); add('two soldiers in one place', 'body in body', 0, [c, d], () => put(c, d, 0)); add('clean: two soldiers side by side, 1 m', null, 0, [c, d], () => put(c, d, 1));
  add('clean: a horse stands', null, 0, [e], () => e.out(0)); add('a horse in a horse, 30 cm beside it', 'body in body', 0, [e, g], () => { e.out(0); g.out(0.3); }); add('clean: two horses side by side, 1.5 m', null, 0, [e, g], () => { e.out(0); g.out(1.5); });
  add('clean: the player holds his weapon', null, 0, [p]); add('his weapon through his chest', 'own body', 10, [p], () => { p.moved = true; }); return l;
}

function player() {
  const c = window.__game.modules.find((x) => x.name === 'characters'), s = window.__game.ctx.snapshot.players.find((x) => x.id === window.__game.ctx.playerId) ?? window.__game.ctx.snapshot.players[0], gun = window.__game.ctx.scene.getObjectByName(`weapon:${s.id}`), group = window.__game.ctx.scene.getObjectByName(`player:${s.id}`); if (!gun || !group?.visible || s.unarmed || !s.weapon) return null;
  const a = { sort: 'player', name: 'player', moved: false, get at() { return group.position.toArray(); }, get front() { const e = group.matrixWorld.elements, l = Math.hypot(e[8], e[10]); return [-e[8] / l, -e[10] / l]; } }, update = gun.updateMatrixWorld;
  // The middle of the weapon goes to the middle of the chest, lying across it from front to back as it points.
  gun.updateMatrixWorld = function (force) { update.call(this, force); if (!a.moved) return; const g = group.position; new THREE.Box3().setFromObject(this).getCenter(eye); const by = new THREE.Matrix4().makeTranslation(g.x - eye.x, g.y + 1.25 - eye.y, g.z - eye.z); this.traverse((x) => x.matrixWorld.premultiply(by)); }; return a;
}
// The lens looks at whoever it is about from in front, half from the side. Where somebody else stands before it, it goes to the other side; behind him only for the player, nothing is built there for him.
function free(a) { const [x, , z] = a.at, f = a.front, s = side(a), others = [...[...onStage()].filter((o) => o !== a.s && o.world).map((o) => [o.world.elements[12], o.world.elements[14]]), ...(window.__game.modules.find((o) => o.name === 'characters')?.army?.men ?? []).filter((o) => o && o !== a.man && o.position).map((o) => [o.position[0], o.position[2]])], room = ([h, w]) => { let least = 9; for (const [p, q] of others) for (const t of [0.35, 0.6, 0.8, 1, 1.2]) least = Math.min(least, Math.hypot(p - x - (f[0] * h + s[0] * w) * t, q - z - (f[1] * h + s[1] * w) * t)); return least; }; const ways = [[2.3, 1.6], [2.3, -1.6], ...(a.sort === 'player' ? [[-2.3, 1.6], [-2.3, -1.6], [0, 2.8], [0, -2.8]] : [])]; return ways.find((w) => room(w) > 0.8) ?? ways.sort((p, q) => room(q) - room(p))[0]; }
{ const update = ChaseCamera.prototype.update; ChaseCamera.prototype.update = function (dt, p, shown, world, camera, ...more) { const r = update.call(this, dt, p, shown, world, camera, ...more); if (focus) { const k = focus.sort === 'horse' ? 1.6 : 1, [x, y, z] = focus.home ?? focus.at, f = focus.front, s = side(focus), [ahead, way] = (focus.lens ??= free(focus)); camera.position.set(x + (f[0] * ahead + s[0] * way) * k, y + 1.4 * k, z + (f[1] * ahead + s[1] * way) * k); camera.lookAt(x, y + 0.95 * k, z); camera.updateMatrixWorld(); } return r; }; }
let plan = [], since = 0;
export function place(ctx, n) {
  since = n - begun;
  window.__lab.speed = 0; for (const [id, h] of horses) stageHorse(ctx, id, h); if (n < 4) return;
  if (!cast) {
    ctx.camera.getWorldPosition(eye); const far = (p) => eye.distanceTo(V(p)), army = window.__game.modules.find((x) => x.name === 'characters')?.army, view = ctx.snapshot.soldiers, pose = new Map(); for (let i = 0; i < (view?.count ?? 0); i++) pose.set(view.id[i], view.pose?.[i]);
    // Men who stand: `anim` 0 idle, 3 brace, 4 shield wall, of the poses those that are on two feet (judge-one.mjs, SEATED and SLEEPS).
    const all = (army?.men ?? []).filter((x) => x && x.alive && x.unit !== 10 && !(x.flags & 8) && [0, 3, 4].includes(x.anim) && ![1, 2, 6, 8, 10, 11, 12, 13, 17, 18, 19].includes(pose.get(x.id)) && far(x.position) < 60).sort((p, q) => far(p.position) - far(q.position));
    const people = [...onStage()].filter((s) => s.folk && s.body && !/sit|chair|lie|squat|kneel|kerb|hold|work/i.test(s.body.clip?.name ?? '') && !window.__game.ctx.scene.getObjectByName(`stage/arm/${s.key.split('/').pop()}`)).sort((p, q) => far([p.world.elements[12], p.world.elements[13], p.world.elements[14]]) - far([q.world.elements[12], q.world.elements[13], q.world.elements[14]]));
    cast = { people: people.length > 1 ? people.slice(0, 2).map(person) : [], men: all.slice(0, 2).map(soldier), horses: [horse(900), horse(901)], player: player() };
    const me = window.__game.ctx.scene.getObjectByName(`player:${ctx.snapshot.players[0].id}`), e = me.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; ground = { at: [e[12] - e[8] / l * 5, e[13], e[14] - e[10] / l * 5], side: [-e[10] / l, e[8] / l] }; if (cast.men.length < 2) cast.men.length = 0; plan = cases(cast); window.__proof = { faults: list, everybody: true }; at = 0; begun = n; start(n); return;
  }
  if (at >= plan.length) return; if (n - begun === LENGTH) { gone(); arms.clear(); legs.clear(); torn.clear(); for (const id of horses.keys()) stageHorse(ctx, id, null); horses.clear(); for (const d of off.values()) d.fill(0); if (cast.player) cast.player.moved = false; } if (n - begun >= LENGTH + GAP) { at++; begun = n; if (at < plan.length) start(n); }
}
function start(n) { const c = plan[at]; c.look.home = null; c.look.home = [...c.look.at]; focus = c.look; c.begin?.(); list.push({ name: c.name, kind: c.kind, deep: c.deep / 100, who: c.who.map((w) => w.name), at: c.look.home, from: n, to: n + LENGTH }); window.__proof.done = at + 1 === plan.length; }
