// Passed to the project's muted screenshot harness. Geometric stand-ins for collision checks.
const { Game } = await import('/src/sim/index.ts');
const { arena, config, wall, building } = await import('/tests/sim/arenas.ts');
const { THREE: T, ctx } = game;
const sim = new Game(config(), {
  mission: arena({
    setup: [
      { spawn: { unit: 'manAtArms', count: 13, at: [0, 0, -12], yaw: Math.PI } },
      { spawn: { unit: 'spearman', count: 5, at: [-3, 0, -16], yaw: Math.PI } },
      { spawn: { unit: 'censer', contingent: 'pilgrims', at: [-2, 0, -11], yaw: Math.PI } },
      { spawn: { unit: 'pavise', contingent: 'redBoar', at: [-4, 0, -9], yaw: Math.PI } },
      { spawn: { unit: 'falconer', contingent: 'orsola', at: [-3, 0, -21], yaw: Math.PI } },
    ],
  }),
  buildings: [building(wall([2, 1.5, -6], [1.8, 1.5, 0.1]))],
});
for (let i = 0; i < 78; i++) sim.tick();
const a = sim.s.army.view;
const mesh = (geometry, x, y, z, color) => {
  const m = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }));
  m.position.set(x, y, z);
  ctx.scene.add(m);
  return m;
};
ctx.scene.background = new T.Color(0x98b2ce);
ctx.scene.add(new T.HemisphereLight(0xffffff, 0x775544, 1.8));
const light = new T.DirectionalLight(0xffeed6, 2);
light.position.set(8, 9, -3);
ctx.scene.add(light);
mesh(new T.BoxGeometry(90, 0.2, 90), 0, -0.1, 0, 0x84684d);
mesh(new T.BoxGeometry(3.6, 3, 0.2), 2, 1.5, -6, 0x9e7254);
for (let i = 0; i < a.count; i++) {
  const x = a.x[i],
    y = a.y[i],
    z = a.z[i];
  if (sim.world.blocked(x, y, z, 0.25, 1.6)) throw Error('Actor clipped through wall');
  mesh(new T.CapsuleGeometry(0.27, 0.94), x, y + 0.8, z, 0x4a3841);
  mesh(new T.SphereGeometry(0.19), x, y + 1.66, z, 0x6b747a);
  if (a.shield[i]) mesh(new T.BoxGeometry(0.74, 1.18, 0.15), x, y + 1, z + 0.31, 0x802022);
}
if (!sim.s.smoke.length || !sim.s.birds.length) throw Error('Missing specialist effects');
for (const cloud of sim.s.smoke) {
  const m = mesh(new T.SphereGeometry(cloud.radius), ...cloud.position, 0xaaa9a6);
  m.material.transparent = true;
  m.material.opacity = 0.55;
}
for (const bird of sim.s.birds) mesh(new T.SphereGeometry(0.24), ...bird.position, 0x202224);
ctx.camera.position.set(-0.57, 1.62, 0.2);
ctx.camera.lookAt(0, 1.14, -8);
