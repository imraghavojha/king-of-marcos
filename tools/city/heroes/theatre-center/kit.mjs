import { NAMES } from '../../../../content/names.ts';
// Small retained mesh builder in hero_kit axes (metres, Z up). One glTF node per breakable part.
// Run each model with tools/heavy.sh node --experimental-strip-types <folder>/model.mjs
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { Vector3, Quaternion, ShapeGeometry, ShapeUtils } from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const { PI, sin, cos, hypot, atan2, ceil, round, min, max, abs } = Math;
export const seq = (n) => Array.from({ length: n }, (_, i) => i),
  sides = [-1, 1],
  polar = (a, r) => [r * cos(a), r * sin(a)];
export const black = 'paint#302e2c',
  steel = 'steel#aaa6a0',
  bone = 'paint#e5dfcf',
  oak = 'lumber#ab764f',
  bronze = 'paint#443933',
  light = 'paint#ffe6be!0.8',
  wine = 'paint#602733',
  tile = 'tileFloor#d2c7b7';
export const turn = ([x, y, z = 0], a, [u, v, h = 0] = [0, 0]) => [
  u + cos(a) * x - sin(a) * y,
  v + sin(a) * x + cos(a) * y,
  h + z,
];
export const between = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const fontCache = {};
const vec = (p) => new Vector3(...p),
  axis = (p) => [p[0], p[2], -p[1]];
const faces = [
  [3, 2, 1, 0],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];
class Draw {
  constructor(channels, point = (p) => p) {
    this.channels = channels;
    this.point = point;
  }
  at(x, y, z = 0, a = 0) {
    return new Draw(this.channels, (p) => this.point(turn(p, a, [x, y, z])));
  }
  face(m, ...points) {
    if (!m) return;
    const [a, b, c, ...rest] = points.map((p) => vec(axis(this.point(p))));
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (!normal.lengthSq()) return;
    const g = (this.channels[m] ??= { p: [], n: [], i: [] }),
      i = g.p.length / 3;
    for (const v of [a, b, c, ...rest]) {
      g.p.push(...v);
      g.n.push(...normal);
    }
    for (let j = 2; j < points.length; j++) g.i.push(i, i + j - 1, i + j);
  }
  box(x, y, z, w, d, h, m, mask = 63) {
    if (min(w, d, h) < 0.0001) return;
    const p = [-1, 1].flatMap((k) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => [x + (i * w) / 2, y + (j * d) / 2, z + (k * h) / 2]),
    );
    faces.forEach((f, i) => {
      if (mask & (1 << i)) this.face(Array.isArray(m) ? m[i] : m, ...f.map((k) => p[k]));
    });
  }
  rod(a, b, r, m, n = 5, r2 = r, caps = true) {
    const v = vec(b).sub(vec(a)).normalize(),
      u = v
        .clone()
        .cross(abs(v.z) > 0.99 ? vec([0, 1, 0]) : vec([0, 0, 1]))
        .normalize(),
      w = v.clone().cross(u);
    const ring = (p, r) =>
      seq(n).map((i) =>
        vec(p)
          .addScaledVector(u, r * cos((2 * PI * i) / n))
          .addScaledVector(w, r * sin((2 * PI * i) / n))
          .toArray(),
      );
    const l = ring(a, r),
      t = ring(b, r2);
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n;
      this.face(m, l[i], l[j], t[j], t[i]);
    }
    if (caps) {
      this.face(m, ...l.reverse());
      this.face(m, ...t);
    }
  }
  text(label, x, y, z, width, height, m = bone, serif = false) {
    const file = serif ? 'OldStandard-Bold' : 'BebasNeue-Regular';
    const font = (fontCache[file] ??= new Font(
      JSON.parse(
        execFileSync('python3', ['letters.py', '../square-fonts/' + file + '.ttf'], {
          cwd: fileURLToPath(new URL('.', import.meta.url)),
        }),
      ),
    ));
    const g = new ShapeGeometry(font.generateShapes(label, 1), 3);
    g.computeBoundingBox();
    const b = g.boundingBox,
      c = b.getCenter(new Vector3()),
      s = b.getSize(new Vector3());
    const pos = g.getAttribute('position'),
      p = seq(pos.count).map((i) => [x - ((pos.getX(i) - c.x) * width) / s.x, y, z + ((pos.getY(i) - c.y) * height) / s.y]);
    const index = g.index.array;
    for (let i = 0; i < index.length; i += 3) this.face(m, p[index[i]], p[index[i + 1]], p[index[i + 2]]);
    g.dispose();
  }
  rail(length, height = 1.06, step = 0.25, m = black) {
    for (let z of [0.12, height]) this.box(0, 0, z, length, 0.05, 0.045, m);
    let n = ceil(length / step);
    for (let i = 0; i < n; i++)
      this.rod(
        [-length / 2 + (i * length) / n, 0, 0.06],
        [-length / 2 + (i * length) / n, 0, height],
        0.022,
        m,
        4,
        0.022,
        false,
      );
  }
  chair(x, y, z, a, m = black) {
    const q = this.at(x, y, z, a);
    q.box(0, 0, 0.45, 0.51, 0.48, 0.1, m);
    q.box(0, 0.23, 0.69, 0.52, 0.075, 0.45, m);
    for (let i of sides)
      for (let j of sides) q.rod([i * 0.215, j * 0.21, 0.01], [i * 0.18, j * 0.18, 0.45], 0.024, black, 4, 0.024, false);
  }
  // A curved shell back and separate rolled cushion keep lobby seating distinct from task chairs.
  lounge(m) {
    for (const x of sides)
      for (const y of sides) this.rod([x * 0.32, y * 0.32, 0.02], [x * 0.235, y * 0.21, 0.47], 0.024, bronze, 5, 0.036);
    this.rod([0, 0, 0.38], [0, 0, 0.56], 0.39, m, 16, 0.43);
    this.rod([0, 0, 0.56], [0, 0, 0.61], 0.43, m, 16, 0.385);
    const point = (i, r, h) => [sin((i * PI) / 20) * r, cos((i * PI) / 20) * r, h];
    for (let i = -11; i < 11; i++) {
      const h = (j) => 0.87 + 0.46 * cos((j * PI) / 23) ** 2;
      const a = point(i, 0.35, h(i)),
        b = point(i + 1, 0.35, h(i + 1));
      const c = point(i, 0.46, h(i)),
        d = point(i + 1, 0.46, h(i + 1));
      this.face(m, point(i, 0.31, 0.49), point(i + 1, 0.31, 0.49), b, a);
      this.face(m, point(i + 1, 0.42, 0.44), point(i, 0.42, 0.44), c, d);
      this.face(m, a, c, d, b);
    }
  }
  sign(name) {
    this.box(0, 0, 1.35, 1.18, 0.09, 2, 'paint#49313b');
    for (let s of sides) this.box(s * 0.64, 0, 1.19, 0.07, 0.12, 2.42, black);
    this.box(0, 0.055, 2.16, 1.08, 0.03, 0.29, bone);
    this.text(NAMES['TEXAS STATE'], 0, 0.073, 2.21, 0.91, 0.095, black, true);
    this.text('UNIVERSITY', 0, 0.073, 2.09, 0.69, 0.063, black, true);
    name.split('/').forEach((l, i) => this.text(l, 0, 0.05, 1.65 - i * 0.23, min(0.95, 0.113 * l.length), 0.17));
  }
}
export class Site {
  constructor(slug) {
    this.dir = new URL('../' + slug + '/', import.meta.url);
    this.info = JSON.parse(fs.readFileSync(new URL('hero.json', this.dir)));
    this.base = this.info.origin[1] - this.info.groundMin;
    this.panels = [];
    this.far = new Draw({});
    this.places = {};
    this.routes = [];
    this.lights = [];
    this.flags = [];
    this.shots = {};
    this.seed = 359;
  }
  random() {
    return (this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  world([x, y, z]) {
    const [u, v] = turn([x, y], this.info.yaw);
    const [X, Y, Z] = this.info.origin;
    return [X + u, Y + z, Z - v].map((n) => +n.toFixed(3));
  }
  local([x, y, z]) {
    const [X, Y, Z] = this.info.origin;
    return turn([x - X, Z - z, y - Y], -this.info.yaw);
  }
  place(name, ...p) {
    this.places[name] = this.world(p);
  }
  shot(name, eye, target, fov = 57) {
    this.shots[name] = [this.world(eye), this.world(target), fov];
  }
  route(name, ...path) {
    this.routes.push({ name, path: path.map((p) => this.world(p)) });
  }
  lamp(x, y, z, candela = 220, radius = 6, color = 0xffe8d0) {
    this.lights.push({ position: this.world([x, y, z]), candela, radius, color });
  }
  banner(x, y, z, a) {
    this.flags.push({ position: this.world([x, y, z]), yaw: this.info.yaw + a });
  }
  panel(label, p, a, size, panel, build, storey, props = {}, pitch = 0) {
    let obj = new Draw({}),
      id = this.panels.length;
    const name = label + '-' + id;
    const { supports, ...rest } = props;
    Object.assign(obj, {
      id,
      name,
      p,
      a,
      pitch,
      props: { panel, build, storey, size, ...rest, ...(supports ? { supports: supports.map((v) => v.name).join(',') } : {}) },
    });
    // Out of the turn first, then out of the tilt: a flight drawn in building axes lies on its own slab.
    const c = cos(pitch), t = sin(pitch);
    obj.global = new Draw(obj.channels, (q) => {
      const [x, y, z] = turn([q[0] - p[0], q[1] - p[1], q[2] - p[2]], -a);
      return pitch ? [x, y * c + z * t, z * c - y * t] : [x, y, z];
    });
    this.panels.push(obj);
    return obj;
  }
  wall(label, A, B, lo, hi, m, st = 0, opt = {}) {
    const { t = 0.24, kind = 'wall', build = 'concrete', hole, back = m, ...props } = opt;
    const w = hypot(B[0] - A[0], B[1] - A[1]),
      h = hi - lo,
      a = atan2(B[1] - A[1], B[0] - A[0]);
    const q = this.panel(label, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, lo + h / 2], a, [w, h, t], kind, build, st, props);
    const rect = (x, z, X, Z) => q.box((x + X) / 2, 0, (z + Z - h) / 2, X - x, t, Z - z, [m, m, back, m, m, m]);
    if (hole) {
      let [u, v, U, V] = hole;
      q.props.opening = [u, v - h / 2, U, V - h / 2];
      rect(-w / 2, 0, u, h);
      rect(U, 0, w / 2, h);
      rect(u, 0, U, v);
      rect(u, V, U, h);
    } else rect(-w / 2, 0, w / 2, h);
    q.foot = q.at(0, 0, -h / 2);
    return q;
  }
  room(label, A, B, lo, hi, m, st = 0, door = 0, opt = {}) {
    const w = typeof door === 'number' ? door : door[0],
      x = door[1] || 0;
    const q = this.wall(label, A, B, lo, hi, m, st, {
      build: 'drywall',
      kind: 'partition',
      t: 0.14,
      inside: 1,
      hole: w ? [x - w / 2, 0, x + w / 2, 2.55] : null,
      ...opt,
    });
    if (w) {
      for (let s of sides) q.foot.box(x + s * (w / 2 + 0.04), 0, 1.29, 0.08, 0.21, 2.58, bronze);
      q.foot.box(x, 0, 2.59, w + 0.16, 0.21, 0.09, bronze);
    }
    return q;
  }
  glass(q, frame = bronze, m = 'glass#617480', nx = 1, ny = 0) {
    const [x, z, X, Z] = q.props.opening,
      w = X - x,
      h = Z - z;
    const f = this.panel(
      'glazing',
      turn([(x + X) / 2, 0, (z + Z) / 2], q.a, q.p),
      q.a,
      [w, h, 0.07],
      'window',
      'glass',
      q.props.storey,
      { supports: [q] },
    );
    for (let i = 0; i <= nx + 1; i++) f.box((i / (nx + 1) - 0.5) * (w - 0.05), 0, 0, 0.05, 0.09, h, frame, 20);
    for (let i = 0; i <= ny + 1; i++) f.box(0, 0, (i / (ny + 1) - 0.5) * (h - 0.05), w, 0.09, 0.05, frame, 20);
    f.box(0, 0, 0, w - 0.07, 0.012, h - 0.07, m, 16);
    return f;
  }
  floor(label, x, y, X, Y, z, m, st = 0, opt = {}) {
    const { a = 0, t = 0.22, kind = 'floor', build = 'slab', under = 'ceilingTile#e0ded9', pitch = 0, ...props } = opt;
    const q = this.panel(
      label,
      [(x + X) / 2, (y + Y) / 2, z - (t / 2) * cos(pitch)],
      a,
      [X - x, Y - y, t],
      kind,
      build,
      st,
      props,
      pitch,
    );
    q.box(0, 0, 0, X - x, Y - y, t, [under, m, m, m, m, m]);
    q.top = q.at(0, 0, t / 2);
    return q;
  }
  ramp(label, A, B, w, m, st = 0, opt = {}) {
    let [x, y, z] = between(A, B, 0.5),
      len = hypot(...A.map((v, i) => v - B[i])),
      pitch = Math.asin((B[2] - A[2]) / len);
    // A 4 cm bearing at each end tolerates packed centre and angle rounding.
    if (abs(pitch) > 0.01) len += 0.08;
    if (abs(pitch) > (38 * PI) / 180) throw Error(label + ' too steep');
    const a = atan2(B[1] - A[1], B[0] - A[0]) - PI / 2;
    const offset = ((opt.t ?? 0.22) * sin(pitch)) / 2;
    x -= sin(a) * offset;
    y += cos(a) * offset;
    return this.floor(label, x - w / 2, y - len / 2, x + w / 2, y + len / 2, z, m, st, { kind: 'stair', a, pitch, ...opt });
  }
  poly(label, ring, z, m, st, opt = {}) {
    const { t = 0.24, kind = 'floor', under = m, ...props } = opt;
    const xs = ring.map((v) => v[0]),
      ys = ring.map((v) => v[1]),
      x = (min(...xs) + max(...xs)) / 2,
      y = (min(...ys) + max(...ys)) / 2;
    let v = ring.map(([u, w]) => [u - x, w - y]);
    if (ShapeUtils.area(v.map(([x, y]) => ({ x, y }))) < 0) v.reverse();
    const q = this.panel(label, [x, y, z - t / 2], 0, [max(...xs) - min(...xs), max(...ys) - min(...ys), t], kind, 'slab', st, {
      ...props,
      outline: v.flat(),
    });
    let hi = v.map((p) => [...p, t / 2]),
      lo = v.map((p) => [...p, -t / 2]);
    q.face(m, ...hi);
    for (let i in hi) {
      let j = (+i + 1) % v.length;
      q.face(m, lo[i], lo[j], hi[j], hi[i]);
    }
    q.face(under, ...lo.reverse());
    return q;
  }
  async save(notes = '') {
    const doc = new Document(),
      scene = doc.createScene(),
      buf = doc.createBuffer(),
      mats = {};
    function emit(q) {
      const mesh = doc.createMesh();
      for (const [key, { p, n, i, s }] of Object.entries(q.channels)) {
        // A material with ~ behind it is drawn on High only (hero.ts): stains, crumbs, what nobody misses on a slow machine.
        const high = key.endsWith('~'), name = high ? key.slice(0, -1) : key;
        const attr = (data, type) => doc.createAccessor().setBuffer(buf).setArray(data).setType(type);
        // Shade, dirt and brightness of the corners, where a part brought its own (landmark-rec/gear/stamp.mjs).
        while (s && s.length < p.length) s.push(1, -1, 1);
        const prim = (
          doc
            .createPrimitive()
            .setMaterial((mats[name] ??= doc.createMaterial(name)))
            .setAttribute('POSITION', attr(new Float32Array(p), 'VEC3'))
            .setAttribute('NORMAL', attr(new Float32Array(n), 'VEC3'))
            .setIndices(attr(new Uint32Array(i), 'SCALAR'))
        );
        if (high) prim.setExtras({ high: true });
        mesh.addPrimitive(s ? prim.setAttribute('_SHADE', attr(new Float32Array(s), 'VEC3')) : prim);
      }
      const node = doc.createNode(q.name ?? 'far').setMesh(mesh);
      if (q.props) {
        node
          .setTranslation(axis(q.p))
          .setRotation(
            new Quaternion()
              .setFromAxisAngle(vec([0, 1, 0]), q.a)
              .multiply(new Quaternion().setFromAxisAngle(vec([1, 0, 0]), q.pitch))
              .toArray(),
          )
          .setExtras(q.props);
      }
      scene.addChild(node);
    }
    this.panels.forEach(emit);
    if (Object.keys(this.far.channels).length) emit(this.far);
    const bytes = await new NodeIO().writeBinary(doc);
    const file = (f) => new URL(f, this.dir);
    fs.writeFileSync(file('new.glb'), bytes);
    fs.renameSync(file('new.glb'), file('model.glb'));
    const { lights, flags, shots, routes, places } = this;
    fs.writeFileSync(
      file('site.json'),
      JSON.stringify({ lights, flags, shots, routes, places, ...this.extra }, null, 1) + '\n',
    );
    fs.writeFileSync(
      file('PLACES.md'),
      '# ' +
        this.info.name +
        '\n\n' +
        notes +
        '\n\nWorld metres, east / up / south. Foot positions unless specified.\n\n| Place | X | Y | Z |\n|---|---:|---:|---:|\n' +
        Object.entries(places)
          .map(([n, p]) => '| ' + n + ' | ' + p.join(' | ') + ' |')
          .join('\n') +
        '\n',
    );
    console.log(this.info.slug, this.panels.length, bytes.length);
  }
}
