import assert from 'node:assert/strict';
import test from 'node:test';
import { Blocking } from '../../../src/client/stage/film/blocking.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../../sim/arenas.ts';
import type { Frame, Note } from '../../../src/client/stage/score.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

function setup() {
  const g = new Game(config(), { mission: arena(), buildings: [building(wall([2,1,0],[0.1,1,4]))] });
  const { snapshot } = g.tick();
  const frame = (notes: Note[]) => ({ eye: [0,1,4], s: snapshot, notes }) as Frame;
  return { g, frame, blocking: new Blocking() };
}
const extra = (key: string, position: Vec3): Note => ({ key, position, model: 'actor', yaw: 0, pose: 'wait' });

test('the same Rapier wall and bodies as play, with a prop and a stable mark across the handoff', () => {
  const {g, frame, blocking} = setup();
  const original: Vec3 = [2,0.15,0];
  const a = extra('one',original), b = extra('two',[0,0,0]), c = extra('three',[0,0,0]);
  const bag = { ...extra('one/bag',[2,1.15,0]), model:'light' } as Note;
  assert.ok(blocking.apply(frame([a,b,c,bag]),g.world,()=>true,true,true));
  assert.deepEqual(original,[2,0.15,0]);
  assert.equal(a.position[1],0);
  assert.ok(Math.abs(a.position[0]-2) > 0.39);
  assert.ok(Math.hypot(...b.position) > 0.6);
  assert.ok(Math.hypot(b.position[0]-c.position[0],b.position[2]-c.position[2]) > 0.6);
  assert.equal(bag.position[0],a.position[0]);
  assert.ok(Math.abs(bag.position[1]-1) < 0.0001);
  const fresh = extra('one',original);
  blocking.apply(frame([fresh]),g.world,()=>true,false,false);
  assert.deepEqual(fresh.position,a.position);
  g.world.rest();
});

test('no room to stand requests a cut, an explicitly carried performance keeps its support', () => {
  const { g, frame, blocking } = setup();
  g.world.walk = () => ({ blocked: () => true }) as never;
  const a = extra('one',[0,0,0]);
  assert.equal(blocking.apply(frame([a]),g.world,()=>true,true,true),false);
  a.carrier = 0;
  assert.ok(blocking.apply(frame([a]),g.world,()=>true,true,true));
  assert.deepEqual(a.position,[0,0,0]);
  g.world.rest();
});

test('a clear destination across a solid wall does not move a visible actor through it', () => {
  const { g, frame, blocking } = setup();
  const one = extra('one',[1.45,0,0]);
  const first = frame([one]);
  first.t = 1;
  assert.ok(blocking.apply(first,g.world,()=>true,true,true));
  const following = extra('one',[2.55,0,0]);
  const next = frame([following]);
  next.t = 1.1;
  assert.ok(blocking.apply(next,g.world,()=>true,true,false));
  assert.deepEqual(following.position,one.position);
  assert.equal(following.pose,'wait');
  g.world.rest();
});

test('a kneeling performer cannot take a neighbour’s mark mid-shot, whichever is drawn first', () => {
  for (const reverse of [false,true]) {
    const { g, frame, blocking } = setup();
    const take = (t: number, x: number) => {
      const one = extra('runner',[x,0,1]), two = extra('stationary',[0,0,1]);
      one.pose = 'hide';
      one.fall = 0;
      const f = frame(reverse ? [two,one] : [one,two]);
      f.t = t;
      assert.ok(blocking.apply(f,g.world,()=>true,true,t===1));
      assert.deepEqual(two.position,[0,0,1]);
      assert.ok(one.position[0] >= 0.62);
      assert.equal(one.pose,'hide');
      return one.position;
    };
    const before = take(1,0.68);
    assert.deepEqual(take(1.033,0.57),before);
    assert.deepEqual(take(1.066,0.7),[0.7,0,1]);
    g.world.rest();
  }
});
