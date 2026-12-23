// Run as --eval in tools/bench/shot.mjs on a fresh mission with parked cars.
// Probe the renderer only. No commands go to the room or the simulation.
const { ctx, modules } = game;
const vehicles = modules.find(m => m.name === 'vehicles');
const { parkedForMission } = await import('/src/shared/parked.ts');
const { parked, mission } = ctx.level;
const expected = parkedForMission(parked, mission);
const actual = parked.cars.flatMap((_, i) => vehicles.spot(i)?.hosted ? [i] : []);
if (JSON.stringify(expected) !== JSON.stringify(actual)) throw Error('Vehicle rows differ from the mission roster');
const id = expected.find(i => vehicles.spot(i).mood === 0);
if (id === undefined) throw Error('Choose a mission with intact parked cars');
for (let i = 0; i < 200 && !ctx.snapshot; i++) await new Promise(resolve => setTimeout(resolve, 50));
if (!ctx.snapshot) throw Error('No simulation snapshot');
const spot = vehicles.spot(id), home = spot.home;
const change = { id, x: home.x + 1, y: home.y + .1, z: home.z - 1, yaw: home.yaw + .38, health: 37, burn: 0 };
const send = list => vehicles.update(.016, { ...ctx, alpha: 1, snapshot: { ...ctx.snapshot, parked: list } });
const check = (pose, health) => {
  const matrix = spot.body.elements;
  if (spot.health !== health || Math.abs(spot.at.yaw - pose.yaw) > .001 ||
      Math.hypot(matrix[12] - pose.x, matrix[13] - pose.y, matrix[14] - pose.z) > .001) {
    throw Error('Wrong parked pose or health for row ' + id);
  }
};
try {
  send([change]);
  check(change, 37);
  send([]);
  check(home, 100);
  send([{ ...change, health: 0 }]);
  send(undefined);
  check(home, 100);
  if (spot.slide || spot.fire || spot.burn) throw Error('Stale parked state after reset');
  console.log('PLAY verified parked roster, motion and restore', mission.id, expected.length, ctx.tier);
} finally {
  vehicles.update(.016, ctx);
}
