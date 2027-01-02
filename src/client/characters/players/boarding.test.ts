import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
import { vehicles } from '../../vehicles/api.ts';
import { Group, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { SPECS } from '../../vehicles/specs.ts';
import { BESIDE, doorsOf, sits } from '../../../shared/boards.ts';
import { outline } from '../../../shared/vehicle.ts';
import { B } from './data.ts';
import { Pose } from './skeleton.ts';
import { Boarding, Climb, Doorway, HORSE } from './boarding.ts';

for (const car of [SPECS.sedan,SPECS.pickup,SPECS.suburban]) test(`from the boot to the driver's seat of a ${car.size[0]} m car`, () => {
  const r = new Doorway(), [width,,length] = car.size, s = car.seats[0], at = new Vector3(-0.55,0.92,length/2+0.4);
  assert.ok(r.plan(at,s,width,length,false));
  const v = new Vector3();
  assert.ok(r.at(0,v).distanceTo(at)<1e-5);
  for(let i=0;i<=100;i++) {
    const d = i/100;
    r.at(d,v);
    if (d*r.length < r.approach) assert.ok(v.z >= length/2+0.3 || v.x <= -width/2-0.3);
    else assert.ok(Math.abs(v.z-s.hip[2]) < 0.15);
  }
  assert.ok(v.distanceTo(new Vector3(...s.hip))<1e-5);
  assert.equal(r.plan(new Vector3(width/2+0.5,0.9,0),s,width,length,false),false);
});

test('a boat seat is reached from the deck, never through the hull from underwater', () => {
  const r = new Doorway(), boat = SPECS.glassBoat, seat = boat.seats[0];
  assert.ok(r.plan(new Vector3(0,1.34,0),seat,3,9.8,true));
  assert.equal(r.plan(new Vector3(0,0.2,0),seat,3,9.8,true),false);
  assert.equal(r.plan(new Vector3(2,1.3,0),seat,3,9.8,true),false);
});

test('rising at the wheel stays over the same deck planks', () => {
  const r = new Doorway(), seat = SPECS.glassBoat.seats[0], at = new Vector3(-0.55, 1.37, -2.55);
  assert.ok(r.plan(at, seat, 3, 9.8, true));
  const hip = new Vector3(...seat.hip), last = hip.clone();
  for (let i = 1; i <= 10; i++) {
    r.at(1 - i / 10, hip);
    assert.ok(hip.distanceTo(last) <= 0.3);
    assert.ok(Math.hypot(hip.x - at.x, hip.z - at.z) < 0.01);
    last.copy(hip);
  }
});

test('from the passenger side he goes in at that door and across, never over the roof', () => {
  const r = new Doorway(), { seats, size } = SPECS.sedan, at = new Vector3(size[0]/2+0.5, 0.92, seats[0].hip[2]), v = new Vector3(), last = at.clone();
  assert.equal(r.plan(at, seats[0], size[0], size[2], false), false);
  assert.ok(r.plan(at, seats[0], size[0], size[2], false, 1));
  for (let i = 0; i <= 60; i++) { r.at(i/60, v); assert.ok(v.y < 1 && v.distanceTo(last) < 0.12); last.copy(v); }
  assert.ok(v.distanceTo(new Vector3(...seats[0].hip)) < 1e-5);
});

for (const side of [-1, 1]) test(`into the saddle from ${side < 0 ? 'the left' : 'the right'} and down again without a leap`, () => {
  const c = new Climb(), at = new Vector3(side*1.1, 0.92, 0.7), v = new Vector3(), last = at.clone();
  assert.ok(c.plan(at, HORSE[0], true));
  for (let i = 0; i <= 49; i++) {
    c.at(i/49, v); assert.ok(v.distanceTo(last) < 0.13, `${i}: ${v.distanceTo(last)}`); last.copy(v);
    // His hips are above the back before they are over it.
    if (Math.abs(v.x) < 0.25) assert.ok(v.y > 1.4, `${i}: ${v.y} at ${v.x}`);
  }
  assert.ok(v.distanceTo(new Vector3(...HORSE[0].hip)) < 1e-5);
});

test('every seat without a door is reached from beside it', () => {
  for (const { seats, size } of Object.values(SPECS)) for (const seat of seats) if (!seat.door) {
    const c = new Climb(), v = new Vector3(), at = new Vector3((Math.sign(seat.hip[0]) || -1)*(size[0]/2+0.6), 0.92, seat.hip[2]);
    if (!c.plan(at, seat, false)) continue;
    assert.ok(c.at(0, v).distanceTo(at) < 1e-5 && c.at(1, v).distanceTo(c.to) < 1e-5);
  }
});

test('a rider turning past the opposite heading on dismount keeps turning the same way', () => {
  const board=new Boarding(), group=new Group(), mount=new Group(), pose=new Pose();
  const horse={ id:3,kind:'horse',position:[0,0,0],velocity:[0,0,0],rotation:[0,0,0,1],occupants:[0] };
  const ctx={snapshot:{vehicles:[horse]},alpha:1};
  const s={state:{id:0,vehicle:3 as number|null,position:[-.8,0,0],stance:'stand'}};
  // Only the group transform is being measured. No IK or mesh is needed.
  const rig={solve(){},reach(){}};
  group.position.set(0,1.5,0);
  board.before(ctx as never,s as never,group,pose);
  s.state.vehicle=null;
  board.before(ctx as never,s as never,group,pose);
  const previous=group.quaternion.clone();
  let peak=0;
  for(let i=0;i<42;i++) {
    group.position.set(-.8,0,0);
    group.rotation.set(0,Math.PI-.36+.03*i,0);
    board.show(1/60,s as never,rig as never,pose,group,mount);
    peak=Math.max(peak,previous.angleTo(group.quaternion));
    previous.copy(group.quaternion);
  }
  assert.ok(peak<.3,`turned ${peak*180/Math.PI} degrees in one picture`);
});

test('a foot over the saddle keeps room for the shin when a vault interrupts the dismount', () => {
  const board=new Boarding(), group=new Group(), mount=new Group(), pose=new Pose();
  const horse={ id:3,kind:'horse',position:[0,0,0],velocity:[0,0,0],rotation:[0,0,0,1],occupants:[0] };
  const ctx={snapshot:{vehicles:[horse]},alpha:1};
  const s={state:{id:0,vehicle:3 as number|null,position:[-.8,0,0],stance:'stand'}};
  let nearest=Infinity, above=-Infinity;
  const rig={
    solve(draw:Pose) {
      for (const j of [20,24]) {
        draw.p.set([j===20?-.1:.1,0,0],j*3);
        draw.p.set([j===20?-.28:.28,-.62,.02],(j+2)*3);
      }
    },
    reach(draw:Pose,leg:number,_k:number,_f:number,_kind:string,_side:string,x:number,y:number,z:number) {
      const j=leg*3;
      nearest=Math.min(nearest,Math.hypot(x-draw.p[j],y-draw.p[j+1],z-draw.p[j+2]));
      above=Math.max(above,y-draw.p[j+1]);
    },
  };
  rig.solve(pose);
  group.position.set(0,1.5,0);
  board.before(ctx as never,s as never,group,pose);
  s.state.vehicle=null;
  board.before(ctx as never,s as never,group,pose);
  for (let i=0;i<40;i++) {
    group.position.set(-.8,1+Math.min(1.2,i*.035),0);
    group.rotation.set(0,Math.PI,0);
    board.show(1/60,s as never,rig as never,pose,group,mount);
  }
  assert.ok(nearest>.32 && above<-.13,`leg folded to ${nearest}, ankle relative to hip ${above}`);
});

test('the first step out starts from the driver leaning forward to reach the wheel', () => {
  const car = SPECS.sedan, r = new Doorway(), seat = car.seats[0];
  const outside = new Vector3(-1.5,.92,0);
  assert.ok(r.plan(outside,seat,car.size[0],car.size[2],false));
  const hip = new Vector3(...seat.hip).add(new Vector3(0,-.03,-.24));
  r.fromSeat(hip);
  const v = new Vector3();
  assert.ok(r.at(1,v).distanceTo(hip)<1e-5);
  assert.ok(r.at(1-1/30,v).distanceTo(hip)<.03);
  assert.ok(r.at(0,v).distanceTo(outside)<1e-5);
});

test('the ankle stays over the sill as the driver sits down', () => {
  const board = new Boarding(), group = new Group(), mount = new Group(), pose = new Pose();
  const car = { id:93, kind:'sedan', spec:SPECS.sedan, occupants:[0], velocity:[0,0,0],
    body:new Matrix4(), speed:0, has:()=>true, part:()=>-1 };
  const ctx = { snapshot:{ vehicles:[car] }, alpha:1 };
  const s = { state:{ id:0, vehicle:null as number|null, position:[-1.48,0,0], stance:'stand' }, simple:true };
  let least = Infinity, samples = 0;
  const rig = {
    // The shin is still extending while the hips lower through the door.
    solve(draw:Pose) { for (const j of [22,26]) draw.p.set([0,-.75,0],3*j); },
    reach(_draw:Pose,_leg:number,_k:number,_f:number,_kind:string,_side:string,_x:number,y:number) {
      least = Math.min(least,y+group.position.y);
      samples++;
    },
    place() {},
  };
  vehicles.cars.set(car.id,car as never);
  try {
    group.position.set(-1.48,.92,0);
    board.before(ctx as never,s as never,group,pose);
    s.state.vehicle = car.id;
    board.before(ctx as never,s as never,group,pose);
    for (let i=0;i<26;i++) {
      group.position.fromArray(car.spec.seats[0].hip);
      board.show(1/60,s as never,rig as never,pose,group,mount);
    }
    assert.ok(samples>20 && least>.07, `${samples} targets, lowest ankle ${least}`);
  } finally { vehicles.cars.delete(car.id); }
});

test('running round the boot leaves the full time to get through the door', () => {
  const car = SPECS.sedan, seat = car.seats[0];
  const close = new Doorway(), far = new Doorway();
  const [width,,length] = car.size;
  assert.ok(close.plan(new Vector3(-1.5,.92,0),seat,width,length,false));
  assert.ok(far.plan(new Vector3(-.55,.92,length/2+.4),seat,width,length,false));
  assert.ok(far.walk > close.walk + .4);
  for (let i=0; i<=24; i++) {
    const hip = (r:Doorway) => r.at(r.progress(r.walk+.42*i/24,r.walk+.42),new Vector3());
    assert.ok(hip(close).distanceTo(hip(far))<1e-5);
  }
});

test('from a few metres away he runs up to a seat without a door and climbs there, he does not fly into it', () => {
  for (const [kind, slot, at] of [['pickup', 2, [-2.6, 0.92, -1.5]], ['pickup', 2, [0.4, 0.92, 4.6]], ['horse', 0, [-3.2, 0.92, 1.6]], ['horse', 0, [2.4, 0.92, -1.9]]] as const) {
    const board = new Boarding(), group = new Group(), mount = new Group(), pose = new Pose();
    const spec = kind === 'horse' ? { seats: HORSE } : SPECS[kind];
    const seat = spec.seats[Math.min(slot, spec.seats.length-1)], occupants = [7, 8, 9].slice(0, slot);
    const car = { id: 94, kind, spec, occupants, position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], body: new Matrix4(), speed: 0, has: () => false, part: () => -1 };
    const ctx = { snapshot: { vehicles: [car] }, alpha: 1 };
    const s = { state: { id: 0, vehicle: null as number | null, position: [at[0], 0, at[2]], stance: 'stand' }, simple: true };
    const rig = { solve(draw: Pose) { for (const j of [22, 26]) draw.p.set([j === 22 ? -.1 : .1, -.84, 0], 3*j); }, reach() {}, place() {} };
    if (kind !== 'horse') vehicles.cars.set(car.id, car as never);
    try {
      for (const j of [22, 26]) pose.p.set([j === 22 ? -.1 : .1, -.84, 0], 3*j);
      group.position.fromArray(at);
      board.before(ctx as never, s as never, group, pose);
      s.state.vehicle = car.id; occupants.push(0);
      board.before(ctx as never, s as never, group, pose);
      const last = new Vector3().fromArray(at), goal = new Vector3().fromArray(seat.hip);
      if (seat.pose === 'stand') goal.y += .92;
      let ground = 0, steps = 0;
      for (let i = 0; i < 180; i++) {
        // The seat is where the animator has put him already.
        group.position.copy(goal); group.quaternion.identity(); group.updateMatrix();
        board.show(1/60, s as never, rig as never, pose, group, mount);
        if (board['elapsed'] < 0) break;
        const v = group.position.distanceTo(last)*60;
        if (group.position.y < .95) { ground += Math.hypot(group.position.x-last.x, group.position.z-last.z); assert.ok(v < 6.2, `${kind}: ${v.toFixed(1)} m/s along the ground`); }
        else assert.ok(Math.hypot(group.position.x-goal.x, group.position.z-goal.z) < 1.9, `${kind}: up in the air ${group.position.toArray().map(n => n.toFixed(2))}, far from the seat`);
        last.copy(group.position); steps++;
      }
      assert.ok(steps > 30 && ground > 1.2 && last.distanceTo(goal) < .25, `${kind}: ${steps} pictures, ${ground.toFixed(2)} m on the ground, ends ${last.distanceTo(goal).toFixed(2)} m from the seat`);
    } finally { vehicles.cars.delete(car.id); }
  }
});

for (const leaves of [false, true]) for (const [i, seat] of SPECS.bus.seats.entries()) test(`${leaves ? 'out of' : 'into'} a bus by its door, seat ${i}`, () => {
  // He flew from the kerb to the wheel in 0.7 s, through the wall and the first row of windows.
  const r = new Doorway(), [width] = SPECS.bus.size, door = i > 1 ? 0.86 : -4.82, at = new Vector3(width/2 + 0.58, 0.92, door + 0.4), v = new Vector3();
  assert.ok(r.aboard(at, seat, door, width, leaves));
  const last = r.at(0, v).clone();
  assert.ok(v.distanceTo(at) < 1e-5);
  for (let k = 1; k <= 200; k++) {
    r.at(k/200, v);
    assert.ok(v.distanceTo(last) < 0.045, `${k}: ${v.distanceTo(last)}`); last.copy(v);
    // Between the posts of the door while he is in its plane, and never lower than the floor allows.
    if (Math.abs(v.x - width/2) < 0.2) assert.ok(Math.abs(v.z - door) < 0.3, `through the wall at ${v.z - door}`);
    if (v.x < 0.6 && k*r.length/200 < r.approach) assert.ok(v.y > 1.4, `${k}: hips at ${v.y} over the floor of the bus`);
  }
  assert.ok(Math.hypot(v.x - seat.hip[0], v.z - seat.hip[2]) < 1e-5);
  // The picture is as long as the game waits for him at the wheel.
  if (!i && !leaves) assert.ok(Math.abs(r.walk + 0.45 - sits('bus')/30) < 0.12, `${r.walk + 0.45}`);
});

test('no door swings through whoever stands at his place beside it', async () => {
  // It opened through his hip, and shut through his back when he had got out.
  await MeshoptDecoder.ready;
  const dir = new URL('../../../../assets/built/vehicles/', import.meta.url), index = JSON.parse(readFileSync(new URL('models.json', dir), 'utf8')), scale = index.scale/32767;
  for (const kind of ['pickup','sedan','suburban'] as const) {
    const model = index.models[kind], file = new Uint8Array(readFileSync(new URL(kind+'.bin', dir))), v = new Uint8Array(model.vertices*20);
    MeshoptDecoder.decodeVertexBuffer(v, model.vertices, 20, file.subarray(0, model.split));
    const data = new DataView(v.buffer);
    SPECS[kind].seats.forEach((seat, n) => {
      if (!seat.door) return;
      const part = model.parts.findIndex((p: { name: string }) => p.name === seat.door), [hx,,hz] = model.parts[part].pivot as number[], far: number[] = [];
      for (let i = 0; i < model.vertices; i++) if (data.getInt16(i*20+6, true) === part) far.push(Math.hypot(...[0,4].map((o,k) => data.getInt16(i*20+o, true)*scale - [hx,hz][k])));
      // A few of its points belong to the frame.
      const long = far.sort((a,b) => a-b)[Math.floor(far.length*0.98)];
      assert.ok(long > 0.8 && long < 1.45, `${kind} ${seat.door}: ${long} m long`);
      const [side, fore] = doorsOf(kind, n)[0], x = outline[kind].wide+BESIDE-Math.abs(hx), z = -fore-hz;
      assert.equal(side, Math.sign(seat.hip[0]));
      for (let a = 0; a <= 1.05; a += 0.05) {
        const [tx,tz] = [Math.sin(a)*long, Math.cos(a)*long], k = Math.min(1, Math.max(0, (x*tx+z*tz)/(long*long)));
        assert.ok(Math.hypot(x-tx*k, z-tz*k) > 0.235, `${kind} ${seat.door} at ${a.toFixed(2)}: ${Math.hypot(x-tx*k, z-tz*k)} m from him`);
      }
    });
  }
});

test('out of a car at speed: the door moves with the key, he sits behind it while it opens, and goes from the seat into his fall without a leap', () => {
  const board = new Boarding(), group = new Group(), mount = new Group(), pose = new Pose(), opened: string[] = [], dt = 1/60;
  const car = { id:94, kind:'sedan', spec:SPECS.sedan, occupants:[0], velocity:[0,0,-14], body:new Matrix4(), speed:14, has:()=>true, part:()=>0, opens:(name:string)=>void opened.push(name) };
  const ctx = { snapshot:{ vehicles:[car] }, alpha:1 }, seat = new Vector3(...SPECS.sedan.seats[0].hip);
  const s = { state:{ id:0, vehicle:car.id as number|null, position:[0,0,0], stance:'driving', leaves:undefined as true|undefined, floored:undefined as number|undefined }, simple:true };
  const rig = { solve(draw:Pose) { draw.p.set(draw.root); }, reach() {} }, hips = new Vector3(), last = seat.clone(), inverse = new Matrix4(), fall = new Vector3();
  pose.root.set([0,.5,0]); rig.solve(pose);
  vehicles.cars.set(car.id,car as never);
  const picture = (i:number, body:Vector3) => {
    car.body.makeTranslation(0,0,-14*dt*i); board.before(ctx as never,s as never,group,pose);
    group.position.copy(body).sub(new Vector3(0,.5,0)); const drawn = board.show(dt,s as never,rig as never,pose,group,mount);
    hips.fromArray(drawn.p).applyMatrix4(group.matrix.compose(group.position,group.quaternion,group.scale));
    return hips.applyMatrix4(inverse.copy(car.body).invert());
  };
  try {
    let i = 0; const seated = () => seat.clone().add(new Vector3(0,0,-14*dt*i));
    for (; i<4; i++) picture(i,seated());
    s.state.leaves = true;
    for (; i<20; i++) { assert.ok(picture(i,seated()).distanceTo(seat) < .05, `picture ${i}: ${hips.toArray()}`); assert.deepEqual(opened,['doorFL']); }
    s.state.leaves = undefined; s.state.vehicle = null; s.state.stance = 'dive'; s.state.floored = 30;
    last.copy(hips); let most = 0;
    for (let n=0; n<30; n++, i++) {
      // Beside the car, slower than it, and down.
      fall.set(-1.5,Math.max(.25,.9-.03*n),.4-14*dt*20-10*dt*n); picture(i,fall); most = Math.max(most,hips.distanceTo(last)); last.copy(hips);
      assert.equal(board.handless, n<17, `picture ${n}`);
      if (n<3) assert.ok(hips.x > -.8, 'he is still in the door');
    }
    assert.ok(most < .2, `${most} m in one picture`); assert.ok(hips.applyMatrix4(car.body).distanceTo(fall) < .001);
  } finally { vehicles.cars.delete(car.id); }
});

for (const [side, what] of [[-1, 'his own door'], [1, 'the door on the other side']] as const) for (const speed of [0, 5.3]) test(`out by ${what} at ${speed} m/s, with a post beside it, he goes through the door and never up through the roof`, () => {
  const climbs = (post: boolean) => {
  const board = new Boarding(), group = new Group(), mount = new Group(), pose = new Pose();
  const car = { id:95, kind:'sedan', spec:SPECS.sedan, model:{ parts:[] }, occupants:[], velocity:[0,0,-speed], body:new Matrix4(), speed, has:()=>true, part:()=>-1, opens() {}, passes() {} };
  // What is a hand's breadth from his shoulder there was "a wall in the way", and a wall in the way meant: over the top.
  const world = { blocked:(x:number)=>post && x*side > SPECS.sedan.size[0]/2+.3 }, ctx = { snapshot:{ vehicles:[car] }, alpha:1, level:{ world } };
  const s = { state:{ id:0, vehicle:95 as number|null, position:[side*(outline.sedan.wide+BESIDE),0,.375], stance:'stand' }, simple:true }, rig = { solve(draw:Pose) { draw.p.set(draw.root); }, reach() {}, place() {} }, hips = new Vector3();
  pose.root.set([0,.92,0]); rig.solve(pose); vehicles.cars.set(car.id,car as never);
  try {
    group.position.fromArray(SPECS.sedan.seats[0].hip).sub(new Vector3(0,.92,0)); board.before(ctx as never,s as never,group,pose);
    s.state.vehicle = null; board.before(ctx as never,s as never,group,pose);
    let highest = 0, most = 0, bare = 0; const last = new Vector3(...SPECS.sedan.seats[0].hip);
    for (let i=0; i<60; i++) { group.position.fromArray(s.state.position); const drawn = board.show(1/60,s as never,rig as never,pose,group,mount); hips.fromArray(drawn.p).applyQuaternion(group.quaternion).add(group.position); if (Math.abs(hips.x) < .8) highest = Math.max(highest,hips.y); most = Math.max(most,hips.distanceTo(last)); last.copy(hips); bare += +board.handless; }
    // His gun is not seen before his hands are there, and no longer than that.
    assert.ok(bare > 8 && bare < (side < 0 ? 24 : 34), `${bare} pictures without it`);
    return [highest, most];
  } finally { vehicles.cars.delete(car.id); }
  };
  // The roof is 1.45 m up and the top of his head 0.85 m above his hips, less what he bends over: 0.25 m.
  const [free] = climbs(false), [high, most] = climbs(true);
  assert.ok(high < .8 && Math.abs(high-free) < .001 && most < .2, `hips ${high.toFixed(2)} m up inside, ${free.toFixed(2)} without the post, ${most.toFixed(2)} m in one picture`);
});

for (const kind of ['bus','sedan','golfCart'] as const) test(`out of a ${kind} his rifle stays at his wrist as he is drawn, and does not wait for him where he will stand`, () => {
  const board = new Boarding(), group = new Group(), mount = new Group(), pose = new Pose(), spec = SPECS[kind], [side,fore] = doorsOf(kind,0)[0];
  const car = { id:96, kind, spec, model:{ parts:[] }, occupants:[], velocity:[0,0,0], body:new Matrix4(), speed:0, has:()=>true, part:()=>-1, opens() {}, passes() {} }, ctx = { snapshot:{ vehicles:[car] }, alpha:1 };
  const s = { state:{ id:0, vehicle:96 as number|null, position:[side*(outline[kind].wide+BESIDE),0,-fore], stance:'stand' }, simple:true }, rig = { solve(draw:Pose) { draw.p.set(pose.root); }, reach() {}, place() {} }, hips = new Vector3(), at = new Vector3(), wrist = new Float64Array(3);
  pose.root.set([0,.92,0]); rig.solve(pose); vehicles.cars.set(car.id,car as never);
  try {
    group.position.fromArray(spec.seats[0].hip).sub(new Vector3(0,.92,0)); board.before(ctx as never,s as never,group,pose);
    s.state.vehicle = null; let seen = 0, most = 0;
    for (let i=0; i<150; i++) {
      // What the animator gives in every picture: the gun in front of his hips, where he stands for the game.
      board.before(ctx as never,s as never,group,pose); group.position.fromArray(s.state.position); group.quaternion.identity(); wrist.set([s.state.position[0]+.1,1.2,s.state.position[2]-.35]);
      mount.position.fromArray(wrist); mount.quaternion.identity(); mount.userData.socket = { weapon:'carbine', grip:[0,0,0], wrist };
      const drawn = board.show(1/60,s as never,rig as never,pose,group,mount); hips.fromArray(drawn.p).applyQuaternion(group.quaternion).add(group.position); at.fromArray(wrist);
      assert.ok(at.distanceTo(mount.position) < 1e-4, `picture ${i}: the wrist ${at.distanceTo(mount.position).toFixed(2)} m from its gun`);
      if (!board.handless) { seen++; most = Math.max(most,Math.abs(at.distanceTo(hips)-Math.hypot(.1,.28,.35))); }
    }
    assert.ok(seen > 60 && most < .12, `up to ${most.toFixed(2)} m from where his hands are`);
  } finally { vehicles.cars.delete(car.id); }
});

for (const kind of ['horse','dirtBike'] as const) test(`thrown off a ${kind}: in the picture after the saddle he is still in it, and he turns into his fall as he flies`, () => {
  const board = new Boarding(), group = new Group(), mount = new Group(), sits = new Pose(), lies = new Pose(), dt = 1/60, v = 10, body = new Matrix4();
  const beast = { id:95, kind, occupants:[0], velocity:[0,0,-v], position:[0,0,0], rotation:[0,0,0,1] }, ctx = { snapshot:{ vehicles:[beast] }, alpha:1 };
  const s = { state:{ id:0, vehicle:95 as number|null, position:[0,0,0], velocity:[0,0,-v], stance:'driving', floored:undefined as number|undefined }, simple:true };
  const rig = { solve(draw:Pose) { draw.p.set(draw.root); }, reach() {} }, hips = new Vector3(), last = new Vector3(), old = new Quaternion(), yaw = new Quaternion();
  const saddle = kind === 'horse' ? 1.5 : .97; sits.root.set([0,saddle,0]); lies.root.set([0,.92,0]); rig.solve(sits); rig.solve(lies);
  // Lying his back is turned over, and he looks the way he flies and not the way he rode.
  new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-1.4).toArray(lies.local,B.spine1*4);
  let most = 0, turns = 0, first = 9; const spine = new Quaternion(), before = new Quaternion();
  for (let i=0; i<50; i++) {
    const off = i-20, pose = off < 0 ? sits : lies; beast.position[2] = -v*dt*Math.min(i,20);
    if (!off) { s.state.vehicle = null; s.state.floored = 30; s.state.stance = 'dive'; beast.occupants = []; }
    board.before(ctx as never,s as never,group,off <= 0 ? sits : lies);
    // Where the game has him: from a hand's breadth beside the saddle on, for it does not know where the picture had his hips.
    group.position.set(off < 0 ? 0 : .15,off < 0 ? 0 : saddle-.92+.1+1.2*dt*off,-v*dt*i+(off < 0 ? 0 : .2)); group.quaternion.copy(yaw.setFromAxisAngle(new Vector3(0,1,0),off < 0 ? 0 : 1.2)); group.updateMatrix();
    const drawn = board.show(dt,s as never,rig as never,pose,group,mount); group.updateMatrix(); hips.fromArray(drawn.p).applyMatrix4(body.copy(group.matrix)); spine.fromArray(drawn.local,B.spine1*4);
    if (i) { most = Math.max(most,Math.abs(hips.distanceTo(last)-v*dt)); turns = Math.max(turns,group.quaternion.angleTo(old),spine.angleTo(before)); } if (!off) first = Math.max(group.quaternion.angleTo(old),spine.angleTo(before));
    last.copy(hips); old.copy(group.quaternion); before.copy(spine);
  }
  assert.ok(first < .1, `turned by ${first.toFixed(2)} in the first picture`); assert.ok(most < .06, `${most.toFixed(3)} m more or less than he flies in one picture`); assert.ok(turns < .2, `turns by ${turns.toFixed(2)} in one picture`);
  assert.ok(hips.distanceTo(new Vector3(.15,saddle+.1+1.2*dt*29,-v*dt*49+.2)) < .001, 'and then he is where the game has him');
});

for (const [what,lower,rolls] of [['stands',0,0],['stands 15 cm higher than he does',.15,0],['stands 30 cm higher than he does',.3,0],['rolls on at 3 m/s',0,-3],['rolls back at 3 m/s',0,3]] as const) test(`out of a car that ${what}: his feet are under him before the picture in which he simply stands there`, () => {
  const board = new Boarding(), group = new Group(), mount = new Group(), pose = new Pose();
  const car = { id:98, kind:'pickup', spec:SPECS.pickup, model:{ parts:[] }, occupants:[], velocity:[0,0,rolls], body:new Matrix4().makeTranslation(0,lower,0), speed:-rolls, has:()=>true, part:()=>-1, opens() {}, passes() {} }, ctx = { snapshot:{ vehicles:[car] }, alpha:1 };
  const s = { state:{ id:0, vehicle:98 as number|null, position:[-(outline.pickup.wide+BESIDE),0,.2], stance:'stand' }, simple:true }, ANKLE = .09, shoes = [new Vector3(),new Vector3()], own = [new Vector3(),new Vector3()]; let told = 0;
  // His shoes as the animator has them, on the ground under his hips, and where he is told to put them.
  const rig = { solve(draw:Pose) { draw.p.set(pose.root); for (const [j,x] of [[B.footL,-.12],[B.footR,.12]]) draw.p.set([x,ANKLE,0],3*j); }, place() {},
    reach(_d:Pose,_a:number,_b:number,foot:number,_kind:string,_side:string,x:number,y:number,z:number) { const n = foot === B.footL ? 0 : 1; told++; shoes[n].set(x,y,z).applyQuaternion(group.quaternion).add(group.position); own[n].set(n ? .12 : -.12,ANKLE,0).applyQuaternion(group.quaternion).add(group.position); } };
  pose.root.set([0,.92,0]); rig.solve(pose); vehicles.cars.set(car.id,car as never);
  try {
    group.position.fromArray(SPECS.pickup.seats[0].hip).add(new Vector3(0,lower-.92,0)); board.before(ctx as never,s as never,group,pose);
    s.state.vehicle = null; board.before(ctx as never,s as never,group,pose);
    const last = [new Vector3(),new Vector3()]; let snaps = 0, far = 9, n = 0;
    for (let i=0; i<90; i++) {
      // He brakes on the first metre, it does not.
      const t = i/60; car.body.makeTranslation(0,lower,rolls*t); s.state.position[2] = .2+rolls*(t < .3 ? t-t*t/.6 : .15);
      group.position.fromArray(s.state.position); group.quaternion.identity(); told = 0; board.show(1/60,s as never,rig as never,pose,group,mount);
      if (told < 2) { if (n > 5) break; continue; }
      if (n++) for (const k of [0,1]) snaps = Math.max(snaps,shoes[k].distanceTo(last[k]));
      far = Math.max(...shoes.map((v,k)=>v.distanceTo(own[k]))); shoes.forEach((v,k)=>last[k].copy(v));
    }
    assert.ok(n > 15 && far < .12, `${n} pictures, in the last one his shoes are ${far.toFixed(2)} m from where he stands`);
    assert.ok(snaps < .3, `${snaps.toFixed(2)} m in one picture`);
  } finally { vehicles.cars.delete(car.id); }
});
