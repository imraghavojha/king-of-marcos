// Draws a hero's model.glb with plain colours on the processor, to check shapes before asking for real pictures. It is not the game's look.
//   node tools/city/heroes/west-kit/look.mjs <slug[+neighbour...]> out.png "x,y,z>x,y,z[@fov]" ["plan:z[,x,y,reach]" ...] [--occupied] [--wide 900]
// Points are in the first hero's own axes. `plan:z` looks straight down on everything below z. Several views make one sheet.
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../../../../', import.meta.url), read = (p) => readFileSync(new URL(p, root));
const flags = process.argv.slice(2), wide = Number(flags.includes('--wide') ? flags.splice(flags.indexOf('--wide'), 2)[1] : 900), occupied = flags.includes('--occupied'), [slugs, out, ...views] = flags.filter((a) => a !== '--occupied');
const info = (s) => JSON.parse(read(`tools/city/heroes/${s}/hero.json`)), home = info(slugs.split('+')[0]), [ox, oy, oz] = home.origin, C = Math.cos(home.yaw), S = Math.sin(home.yaw);
const verts = []; // x y z nx ny nz r g b glow, in the first hero's axes with z up
const lin = (h) => [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const inside = (ring, x, y) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > y !== ring[j][1] > y && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) odd = !odd; return odd; };
const cuts = [];
for (const slug of slugs.split('+')) {
  const me = info(slug), c = Math.cos(me.yaw), s = Math.sin(me.yaw), [mx, my, mz] = me.origin, b = read(`tools/city/heroes/${slug}/model.glb`), len = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + len)), bin = b.subarray(28 + len);
  const same = slug === slugs.split('+')[0], place = (x, y, z, w) => { if (same) return [x, y, z]; const X = (w ? mx - ox : 0) + x * c - y * s, Z = (w ? mz - oz : 0) - x * s - y * c; return [X * C - Z * S, -(X * S + Z * C), z + (w ? my - oy : 0)]; };
  for (const cut of me.cuts ?? []) cuts.push({ ring: cut.outline.map(([x, y]) => place(x, y, 0, 1)), top: cut.top - oy });
  const arr = (i, n) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = a.componentType === 5126 ? Float32Array : Uint32Array; return new T(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + a.count * n * 4)); };
  const turn = (q, v) => { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
  const draw = (i, chain) => {
    const n = g.nodes[i]; if (n.name === 'far' || (n.extras?.set && !occupied)) return; const up = [n, ...chain], move = (v, w) => { for (const m of up) { if (w && m.scale) v = v.map((q, k) => q * m.scale[k]); if (m.rotation) v = turn(m.rotation, v); if (w && m.translation) v = v.map((q, k) => q + m.translation[k]); } return place(v[0], -v[2], v[1], w); };
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const name = g.materials[p.material].name, tint = lin((!/^glass.*@0\.9$/.test(name) && /#([0-9a-f]{6})/i.exec(name)?.[1]) || (name.startsWith('glass') ? '93a4ad' : 'b4b0a8')) /* a pane of panes.py holds its size in its colour */, glow = Number(/!([\d.]+)/.exec(name)?.[1] ?? 0), pos = arr(p.attributes.POSITION, 3), nor = arr(p.attributes.NORMAL, 3);
      for (const k of arr(p.indices, 1)) verts.push(...move([...pos.slice(k * 3, k * 3 + 3)], 1), ...move([...nor.slice(k * 3, k * 3 + 3)], 0), ...tint, name.startsWith('glass') ? -1 : glow);
    }
    for (const k of n.children ?? []) draw(k, up);
  };
  for (const i of g.scenes[0].nodes) draw(i, []);
}
{ // the land as the game has it: a grid of 2 m along the world's axes, cut at its corners only, each square split like the ground mesh
  // A staged or built city has the finished ground (roads and yards levelled); the survey alone can lie some decimetres off it.
  const made = [process.env.GAME_ROOT, '/tmp/stage', fileURLToPath(root)].filter(Boolean).map((r) => `${r.replace(/\/$/, '')}/assets/built/city/ground/height.bin`).find(existsSync);
  let t, land; const whole = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  if (made) { const b = whole(readFileSync(made)), h = new Int32Array(b, 0, 16); t = { x: h[2], z: h[3], width: h[4], height: h[5], step: h[6], scale: 0.01 }; land = new Int16Array(b, 64, t.width * t.height); } else { t = JSON.parse(read('data/geo/terrain.json')); land = new Int16Array(whole(read('data/geo/terrain.bin'))); console.log('The survey stands in for the ground: no built height.bin was found'); }
  const R = 90, near = (a) => [Math.floor((a - R) / t.step), Math.ceil((a + R) / t.step)];
  const at = (i, j) => { const X = t.x + i * t.step - ox, Z = t.z + j * t.step - oz, x = X * C - Z * S, y = -(X * S + Z * C); let z = land[j * t.width + i] * t.scale - oy; for (const k of cuts) if (inside(k.ring, x, y)) z = Math.min(z, k.top); return [x, y, z]; };
  const [i0, i1] = near(ox - t.x), [j0, j1] = near(oz - t.z);
  for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) for (const p of [[at(i, j), at(i, j + 1), at(i + 1, j)], [at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]]) { const u = p[1].map((v, k) => v - p[0][k]), v = p[2].map((v, k) => v - p[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) * Math.sign(n[2]), shade = (Math.floor(i / 2) + Math.floor(j / 2)) & 1 ? [0.11, 0.13, 0.05] : [0.13, 0.15, 0.06]; for (const q of p) verts.push(...q, ...n.map((v) => v / l), ...shade, 0); }
}
const browser = await chromium.launch({ ...(existsSync('/opt/pw-browsers/chromium') && { executablePath: '/opt/pw-browsers/chromium' }), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage(); await page.route('http://look/**', (r) => r.fulfill(r.request().url().endsWith('.bin') ? { body: Buffer.from(new Float32Array(verts).buffer) } : { contentType: 'text/html', body: '<canvas id=c></canvas>' })); await page.goto('http://look/');
const data = await page.evaluate(async ({ views, W }) => {
  const H = Math.round(W * 0.62), cols = views.length > 1 ? 2 : 1, rows = Math.ceil(views.length / cols), canvas = document.querySelector('#c'); canvas.width = W; canvas.height = H; const sheet = document.createElement('canvas'); sheet.width = W * cols; sheet.height = H * rows; const pen = sheet.getContext('2d');
  const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true }), buf = await (await fetch('/v.bin')).arrayBuffer(), count = buf.byteLength / 40;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, `#version 300 es\nprecision highp float;precision highp sampler2D;${s}`); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } for (const [i, n] of ['p', 'n', 'c'].entries()) gl.bindAttribLocation(p, i, n); gl.linkProgram(p); return p; };
  const lit = make('in vec3 p,n;in vec4 c;uniform mat4 m,l;out vec3 P,N;out vec4 K,L;void main(){P=p;N=n;K=c;L=l*vec4(p,1.);gl_Position=m*vec4(p,1.);}', 'in vec3 P,N;in vec4 K,L;uniform vec3 eye,sun;uniform float top,indoor;uniform sampler2D s;out vec4 o;void main(){if(P.z>top)discard;vec3 n=normalize(N),v=normalize(eye-P);if(dot(n,v)<0.)discard;float d=max(dot(n,sun),0.),a=0.;vec3 q=L.xyz*.5+.5;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)a+=q.z-.0012<texture(s,q.xy+vec2(i,j)/2048.).r?1.:0.;float dist=length(eye-P);vec3 lamp=vec3(1.1,.95,.8)*(.35+.65*abs(dot(n,v)))/(1.+dist*dist*.012);vec3 e=mix(vec3(1.9,1.7,1.4)*d*a/9.+mix(vec3(.30,.27,.24),vec3(.52,.6,.72),n.z*.5+.5),lamp+vec3(.12),indoor);vec3 k=K.rgb*e+K.rgb*max(K.a,0.)*2.5;if(K.a<0.)k=mix(k,vec3(.45,.6,.75),.35);o=vec4(pow(k/(k+.75)*1.35,vec3(1./2.2)),1.);}');
  const deep = make('in vec3 p,n;in vec4 c;uniform mat4 l;void main(){gl_Position=l*vec4(p,1.);}', 'out vec4 o;void main(){o=vec4(1.);}');
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); } gl.enable(gl.DEPTH_TEST);
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
  const seen = (eye, to, up) => { const f = unit(sub(to, eye)), s = unit(cross(f, up)), u = cross(s, f); return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1]; }, ortho = (r, t, n, f) => [1 / r, 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1], persp = (fov, a, n, f) => { const t = 1 / Math.tan(fov * Math.PI / 360); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, 2048, 2048); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]);
  views.forEach((q, i) => {
    const sun = unit(q.sun), l = mul(ortho(75, 75, 1, 300), seen(sun.map((v) => v * 150), [0, 0, 0], [0, 0, 1])); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(deep); gl.uniformMatrix4fv(gl.getUniformLocation(deep, 'l'), false, l); gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0.62, 0.72, 0.84, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(lit); const u = (n) => gl.getUniformLocation(lit, n), m = q.plan ? mul(ortho(q.reach * W / H, q.reach, 1, 200), seen([q.x, q.y, 100], [q.x, q.y, 0], [0, 1, 0])) : mul(persp(q.fov, W / H, 0.08, 400), seen(q.eye, q.to, [0, 0, 1]));
    gl.uniformMatrix4fv(u('m'), false, m); gl.uniformMatrix4fv(u('l'), false, l); gl.uniform3fv(u('eye'), q.plan ? [q.x, q.y, 100] : q.eye); gl.uniform3fv(u('sun'), sun); gl.uniform1f(u('top'), q.plan ? q.z : 999); gl.uniform1f(u('indoor'), q.indoor ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, count); pen.drawImage(canvas, (i % cols) * W, Math.floor(i / cols) * H); pen.font = '15px sans-serif'; pen.fillStyle = '#fff'; pen.strokeText(q.label, (i % cols) * W + 8, Math.floor(i / cols) * H + 20); pen.fillText(q.label, (i % cols) * W + 8, Math.floor(i / cols) * H + 20);
  });
  return sheet.toDataURL('image/png').split(',')[1];
}, { W: wide, views: views.map((v) => {
  // The low winter sun of a quarter past one, turned into the hero's axes.
  const w = [-0.25, 0.62, 0.82], sun = [w[0] * C - w[2] * S, -(w[0] * S + w[2] * C), w[1]];
  if (v.startsWith('plan:')) { const [z, x = 0, y = 0, reach = 34] = v.slice(5).split(',').map(Number); return { plan: true, z, x, y, reach, sun, label: v }; }
  const [a, rest] = v.replace(/!$/, '').split('>'), [b, fov = 65] = rest.split('@'); return { eye: a.split(',').map(Number), to: b.split(',').map(Number), fov: Number(fov), indoor: v.endsWith('!'), sun, label: v };
}) });
writeFileSync(out, Buffer.from(data, 'base64')); await browser.close(); console.log(out, verts.length / 30, 'triangles');
