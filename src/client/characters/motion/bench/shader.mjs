// Compiles the army's pose shader of a copy of the game in the installed browser and prints what the compiler says. Then it runs the leg part alone,
// as plain arithmetic in and out of a buffer, against legs.ts. Nothing is drawn.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/shader.mjs [root]
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = process.argv[2] ?? fileURLToPath(new URL('../../../../../', import.meta.url)), { poseShader } = await import(pathToFileURL(`${root}/src/client/characters/army/compute.ts`).href);
let play; for (const from of [`${root}/`, '/tmp/']) try { play = createRequire(from)('playwright'); await (await play.chromium.launch()).close(); break; } catch { play = null; }
if (!play) { console.log('No browser here. Nothing was compiled.'); process.exit(1); }
const browser = await play.chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] }), page = await browser.newPage();
await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<p>' })); await page.goto('https://localhost/');
const said = await page.evaluate(async (code) => {
  const adapter = await navigator.gpu?.requestAdapter(); if (!adapter) return null; const device = await adapter.requestDevice();
  const errors = async (c) => (await device.createShaderModule({ code: c }).getCompilationInfo()).messages.filter((m) => m.type === 'error').map((m) => `${m.lineNum}:${m.linePos} ${m.message}`);
  // The second one is broken on purpose: a compiler that finds nothing there would prove nothing here.
  return { shader: await errors(code), broken: await errors(code.replace('fn plant(', 'fn plan(')) };
}, poseShader);

// The leg part with bones of real poses, 48 of them: the same places as legs.ts, or it is no twin.
let twin = '';
if (poseShader.includes('fn legsPlanted(')) {
  const { samples } = await import('./twin.ts'), test = await samples(), head = poseShader.slice(0, poseShader.indexOf('@compute')), code = `${head}
@group(0) @binding(7) var<storage, read_write> io: array<vec4f>;
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id: vec3u) { skeleton = 0u; let o = id.x * 56u; for (var i = 0u; i < 28u; i++) { P[i] = io[o + i].xyz; G[i] = io[o + 28u + i]; } legsPlanted(id.x * 8u); for (var i = 0u; i < 28u; i++) { io[o + i] = vec4f(P[i], 0.0); io[o + 28u + i] = G[i]; } }`;
  const got = await page.evaluate(async ({ code, count, words, rest, io }) => {
    const device = await (await navigator.gpu.requestAdapter()).requestDevice(), buffer = (data, usage) => { const b = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(b, 0, data); return b; }, S = GPUBufferUsage.STORAGE;
    const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'main' } }), out = buffer(new Float32Array(io), S | GPUBufferUsage.COPY_SRC), back = device.createBuffer({ size: io.length * 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [[2, buffer(new Uint32Array(words), S)], [3, buffer(new Float32Array(rest), S)], [7, out]].map(([binding, b]) => ({ binding, resource: { buffer: b } })) }), e = device.createCommandEncoder(), p = e.beginComputePass(); p.setPipeline(pipeline); p.setBindGroup(0, group); p.dispatchWorkgroups(count); p.end(); e.copyBufferToBuffer(out, 0, back, 0, io.length * 4); device.queue.submit([e.finish()]); await back.mapAsync(GPUMapMode.READ); return [...new Float32Array(back.getMappedRange())];
  }, { code, count: test.count, words: [...test.words], rest: [...test.rest], io: [...test.io] });
  let far = 0, moved = 0; for (let n = 0; n < test.count; n++) for (let j = 0; j < 28; j++) { const o = (n * 56 + j) * 4, d = Math.hypot(...[0, 1, 2].map((k) => got[o + k] - test.want[o + k])); far = Math.max(far, d); moved = Math.max(moved, Math.hypot(...[0, 1, 2].map((k) => test.want[o + k] - test.io[o + k]))); }
  twin = `; ${test.count} poses in which legs.ts moves a joint by up to ${(moved * 100).toFixed(1)} cm: the shader is at most ${(far * 1000).toFixed(2)} mm away from it`; if (!(far < 0.004 && moved > 0.05)) { console.log(`NOT THE SAME${twin}`); process.exit(1); }
}
await browser.close(); if (!said) { console.log('The browser has no WebGPU here. Nothing was compiled.'); process.exit(1); }
if (!said.broken.length) { console.log('The compiler does not even find a mistake made on purpose. This shows nothing.'); process.exit(1); }
console.log(`${poseShader.length} characters, planted legs ${poseShader.includes('fn legsPlanted(')}: ${said.shader.length ? said.shader.join('\n') : 'compiles'}${twin}`); process.exit(said.shader.length ? 1 : 0);
