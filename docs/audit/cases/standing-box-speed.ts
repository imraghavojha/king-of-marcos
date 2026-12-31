// A round body beside a standing kinematic box, far from the origin: one step of no time, as Space.fresh() makes it, and one of a tick.
// node --experimental-strip-types --no-warnings docs/audit/cases/standing-box-speed.ts [time of the small step, 1e-7 as in space.ts]

const m: any = await import('../../../src/physics/rapier.ts'); const RAPIER = m.RAPIER ?? m.default;
for (const base of [0, 100, 470]) {
  let worst = 0, sent = 0, far = 0;
  for (let k = 0; k < 200; k++) {
    const w = new RAPIER.World({ x: 0, y: 0, z: 0 }), x = base + k * 0.0137, z = base / 4 + k * 0.0071, yaw = k * 0.05, q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
    const box = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 0, z).setRotation(q));
    w.createCollider(RAPIER.ColliderDesc.cuboid(1.15, 0.5, 1.9).setTranslation(0.3, 0.9, 0.2).setFriction(0), box);
    const s = Math.sin(yaw), c = Math.cos(yaw), u = 0.3 + 1.15 + 0.245, v = 0.2;
    const man = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x + u * c + v * s, 0.9, z - u * s + v * c).lockRotations().setAdditionalMass(80));
    w.createCollider(RAPIER.ColliderDesc.ball(0.25).setDensity(0).setFriction(0).setRestitution(0), man);
    w.timestep = 1 / 30; w.step(); man.setLinvel({ x: 0, y: 0, z: 0 }, true);
    w.timestep = +(process.argv[2] ?? 1e-7); w.step();
    const b = box.linvel(), a = man.linvel(); worst = Math.max(worst, Math.hypot(b.x, b.y, b.z)); sent = Math.max(sent, Math.hypot(a.x, a.y, a.z));
    const t = man.translation(); w.timestep = 1 / 30; w.step(); const n = man.translation(); far = Math.max(far, Math.hypot(n.x - t.x, n.z - t.z)); w.free();
  }
  console.log(`at ${base} m from the origin: the standing box has up to ${worst.toFixed(1)} m/s, the man beside it is given ${sent.toFixed(1)} m/s and goes ${far.toFixed(2)} m in the next tick`);
}
