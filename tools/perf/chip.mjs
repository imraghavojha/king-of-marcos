// What a graphics chip can do, in plain WebGL2, without the game: the numbers a budget is built from.
// node chip.mjs            Prints milliseconds per case, median, with the chip kept busy.
import { chromium } from 'playwright-core';
const linux = process.platform === 'linux';
const browser = await chromium.launch({ ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal'])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => console.log(m.text())); page.on('pageerror', (e) => console.log(String(e)));
await page.evaluate(async () => {
  const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720; document.body.append(canvas);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }), Q = gl.getExtension('EXT_disjoint_timer_query_webgl2'), MD = gl.getExtension('WEBGL_multi_draw');
  gl.getExtension('EXT_color_buffer_float');
  const shader = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;\n${source}`); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const program = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; };
  const noise = (n, k = 4) => { const a = new Uint8Array(n * k); let x = 7; for (let i = 0; i < a.length; i++) a[i] = (x = (x * 1103515245 + 12345) & 0x7fffffff) >> 16; return a; };
  const array = (size, layers) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, gl.RGBA8, size, size, layers); for (let i = 0; i < layers; i++) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, noise(size * size)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; };
  const target = (w, h, format = gl.RGBA8, depth = true) => { const f = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return { f, t, w, h }; };
  const maps = array(512, 32), sun = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, sun); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  const full = 'out vec2 uv; void main(){ uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0.5, 1.); }';
  // The compact material: one colour array, one detail array, one shadow lookup, light and fog from the vertices.
  const lit = (taps, extra) => `in vec2 uv; uniform sampler2DArray maps; uniform sampler2DShadow sun; out vec4 o; void main(){ vec4 a = texture(maps, vec3(uv * 3., 3.)); ${extra ? 'vec4 b = texture(maps, vec3(uv * 3., 9.)); vec3 n = normalize(vec3(b.xy * 2. - 1., 1.)); float d = max(dot(n, vec3(.4,.5,.7)), 0.); float g = pow(max(dot(n, vec3(.1,.2,.95)), 0.), 40. * b.z);' : 'float d = .7, g = 0.;'} float s = 0.; for (int i = 0; i < ${taps}; i++) s += texture(sun, vec3(uv + float(i) * .0004, .5)); s /= float(${taps}); vec3 c = a.rgb * (vec3(.2,.25,.3) + d * s * vec3(1.,.9,.7)) + g * s; c = mix(c, vec3(.6,.65,.7), clamp(uv.y * .5, 0., 1.)); c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); o = vec4(sqrt(c), 1.); }`;
  const cheap = program(full, lit(1, false)), normal = program(full, lit(1, true)), soft = program(full, lit(4, true));
  const flat = program(full, 'in vec2 uv; out vec4 o; void main(){ o = vec4(uv, 0., 1.); }');
  const copy = program(full, 'in vec2 uv; uniform sampler2D t; out vec4 o; void main(){ o = texture(t, uv); }');
  const cas = program(full, `in vec2 uv; uniform sampler2D t; out vec4 o; void main(){ vec2 p = 1. / vec2(textureSize(t, 0)); vec3 c = texture(t, uv).rgb, n = texture(t, uv + vec2(0., -p.y)).rgb, s = texture(t, uv + vec2(0., p.y)).rgb, e = texture(t, uv + vec2(p.x, 0.)).rgb, w = texture(t, uv - vec2(p.x, 0.)).rgb; vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w))); vec3 a = sqrt(clamp(min(lo, 1. - hi) / max(hi, .001), 0., 1.)) * -.16; o = vec4(clamp((c + (n + s + e + w) * a) / (1. + 4. * a), 0., 1.), 1.); }`);
  // EASU-like: twelve fetches along the local edge.
  const edge = program(full, `in vec2 uv; uniform sampler2D t; out vec4 o; float l(vec3 c){ return dot(c, vec3(.3,.6,.1)); } void main(){ vec2 z = vec2(textureSize(t, 0)), p = uv * z - .5, i = floor(p), f = p - i; vec3 sum = vec3(0.); float k = 0.; vec2 d = vec2(l(texelFetch(t, ivec2(i) + ivec2(1,0), 0).rgb) - l(texelFetch(t, ivec2(i), 0).rgb), l(texelFetch(t, ivec2(i) + ivec2(0,1), 0).rgb) - l(texelFetch(t, ivec2(i), 0).rgb)); d = normalize(d + 1e-4); for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { if ((x == -1 || x == 2) && (y == -1 || y == 2)) continue; vec2 q = vec2(x, y) - f; q = vec2(dot(q, d) * 1.2, dot(q, vec2(-d.y, d.x)) * .8); float r = min(dot(q, q), 4.), w = (r * .4 - 1.) * (r * .25 - 1.); w = w * w * (1. - r * .1); sum += texelFetch(t, ivec2(i) + ivec2(x, y), 0).rgb * w; k += w; } o = vec4(sum / k, 1.); }`);
  // Meshes: a grid of small triangles, 24 bytes a vertex, like a town with one material.
  const grid = (n) => { const v = new Float32Array((n + 1) ** 2 * 6), ix = new Uint32Array(n * n * 6); let k = 0; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { v.set([x / n * 2 - 1, y / n * 2 - 1, .5, x / n, y / n, 1], k); k += 6; } k = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * (n + 1) + x; ix.set([a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1], k); k += 6; } const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); return { vao, count: ix.length }; };
  const mesh = program('layout(location=0) in vec3 p; layout(location=1) in vec3 q; uniform mat4 m; uniform vec4 at; out vec2 uv; void main(){ uv = q.xy; vec3 n = normalize(vec3(q.xy, 1.)); uv.x += max(dot(n, vec3(.3,.8,.4)), 0.) * .01; gl_Position = m * vec4(p.xy * at.z + at.xy, p.z, 1.); }', lit(1, false));
  const bones = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, bones); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 256, 1024); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const skin = (n) => program(`layout(location=0) in vec3 p; layout(location=1) in vec3 q; uniform sampler2D bones; out vec2 uv; mat4 bone(int i, int f){ return mat4(texelFetch(bones, ivec2(i * 3, f), 0), texelFetch(bones, ivec2(i * 3 + 1, f), 0), texelFetch(bones, ivec2(i * 3 + 2, f), 0), vec4(0,0,0,1)); } void main(){ int f = gl_InstanceID * 7 % 1000; vec4 v = vec4(0.); for (int b = 0; b < ${n}; b++) v += (vec4(p, 1.) * bone((gl_VertexID + b) % 60, f)) * .25; uv = q.xy; vec2 at = vec2(gl_InstanceID % 25, gl_InstanceID / 25) * .08 - 1.; gl_Position = vec4(p.xy * .03 + at + v.xy * 1e-5, .5, 1.); }`, lit(1, false));
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const bind = (p) => { gl.useProgram(p); for (const [n, u, t, k] of [['maps', 0, maps, gl.TEXTURE_2D_ARRAY], ['sun', 1, sun, gl.TEXTURE_2D], ['bones', 3, bones, gl.TEXTURE_2D]]) { const l = gl.getUniformLocation(p, n); if (l) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(k, t); gl.uniform1i(l, u); } } const m = gl.getUniformLocation(p, 'm'); if (m) gl.uniformMatrix4fv(m, false, identity); return p; };
  const into = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t?.f ?? null); gl.viewport(0, 0, t?.w ?? canvas.width, t?.h ?? canvas.height); };
  const quad = gl.createVertexArray();
  const cover = (p, t, times = 1) => { into(t); bind(p); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad); for (let i = 0; i < times; i++) gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const from = (p, s, t) => { into(t); gl.useProgram(p); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform1i(gl.getUniformLocation(p, 't'), 2); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const a540 = target(960, 540), a360 = target(640, 360), a450 = target(800, 450), hdr = target(960, 540, gl.R11F_G11F_B10F), half = target(960, 540, gl.RGBA16F), out = target(1280, 720, gl.RGBA8, false), big = target(1600, 900, gl.RGBA8, false);
  const g100 = grid(224), g500 = grid(500), g10 = grid(22), man = grid(16), low = grid(9);
  const draw = (g, n = 1) => { into(a540); bind(mesh); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(g.vao); const at = gl.getUniformLocation(mesh, 'at'); for (let i = 0; i < n; i++) { gl.uniform4f(at, (i % 32) / 16 - 1, (i >> 5) / 16 - 1, n > 1 ? .03 : 1, 0); gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0); } };
  const s4 = skin(4), s1 = skin(1);
  const crowd = (p, g, n) => { into(a540); bind(p); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0, n); };
  const dynamic = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dynamic); gl.bufferData(gl.ARRAY_BUFFER, 1 << 22, gl.DYNAMIC_DRAW); const bytes = new Uint8Array(1 << 20);
  const cases = {
    'clear 540p': () => { into(a540); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
    'flat fill 540p': () => cover(flat, a540), 'flat fill 540p rgba16f': () => cover(flat, half), 'flat fill 540p r11g11b10f': () => cover(flat, hdr),
    'cheap material 540p x1': () => cover(cheap, a540), 'cheap material 540p x2.0 overdraw': () => cover(cheap, a540, 2),
    'normal+gloss material 540p': () => cover(normal, a540), 'normal+gloss 4 shadow taps 540p': () => cover(soft, a540), 'normal+gloss material 360p': () => cover(normal, a360), 'normal+gloss material 450p': () => cover(normal, a450),
    'copy 540p to 720p': () => from(copy, a540, out), 'sharpen 540p to 720p': () => from(cas, a540, out), 'sharpen 540p to 900p': () => from(cas, a540, big), 'edge upscale 540p to 720p': () => from(edge, a540, out),
    'triangles 100k in 1 draw': () => draw(g100), 'triangles 500k in 1 draw': () => draw(g500), 'triangles 97k in 100 draws': () => draw(g10, 100), 'triangles 290k in 300 draws': () => draw(g10, 300), 'triangles 484k in 500 draws': () => draw(g10, 500),
    'soldiers 300 x 512 tris, 4 bones': () => crowd(s4, man, 300), 'soldiers 300 x 512 tris, 1 bone': () => crowd(s1, man, 300), 'soldiers 600 x 162 tris, 1 bone': () => crowd(s1, low, 600),
    'upload 1 MB': () => { gl.bindBuffer(gl.ARRAY_BUFFER, dynamic); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bytes); into(a360); gl.clear(gl.COLOR_BUFFER_BIT); },
  };
  const wait = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  console.log(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL), 'multi draw', !!MD);
  for (const [name, run] of Object.entries(cases)) {
    run(); gl.finish();
    const times = [], cpu = [];
    // Eight copies per query keep the clock up and the timer honest.
    for (let i = 0; i < 14; i++) {
      const q = gl.createQuery(); gl.beginQuery(Q.TIME_ELAPSED_EXT, q);
      const t = performance.now(); for (let k = 0; k < 8; k++) run(); cpu.push((performance.now() - t) / 8);
      gl.endQuery(Q.TIME_ELAPSED_EXT); gl.flush();
      const stop = performance.now() + 3000; while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && performance.now() < stop) await wait();
      times.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 8e6);
    }
    const mid = (l) => l.slice(4).sort((a, b) => a - b)[5];
    console.log(name.padEnd(38), mid(times).toFixed(2).padStart(7), 'ms gpu', mid(cpu).toFixed(2).padStart(6), 'ms main');
  }
});
await browser.close();
