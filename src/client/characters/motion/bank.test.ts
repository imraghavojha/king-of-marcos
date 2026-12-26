import test from 'node:test';
import assert from 'node:assert/strict';
import { Bank } from './bank.ts';
import { leans } from './bend.ts';

test('brace on a sustained descent and let a kerb pass underneath', () => {
  const b = new Bank();
  b.step(1/60,-0.7,4,0,1);
  assert.equal(b.tip,0);
  for(let i=0;i<60;i++) b.step(1/60,-0.52,4,0,1);
  assert.ok(b.tip>0.2 && b.sink>0.07);
  for(let i=0;i<60;i++) b.step(1/60,0,4,0,1);
  assert.ok(b.tip<0.001 && b.sink<0.001);
  for(let i=0;i<60;i++) b.step(1/60,0.64,4,0,1);
  assert.ok(b.tip < -0.1);
});

test('at a sprint load the outside leg and limit the lean in both directions', () => {
  const b = new Bank(), angle = leans(14,5.8);
  assert.equal(leans(-14,5.8),-angle);
  assert.ok(angle>0.21 && angle<0.25);
  for(let i=0;i<30;i++) b.step(1/60,0,5.8,angle,1);
  assert.ok(b.sink>0.035 && b.sink<0.06);
  b.reset();
  for(let i=0;i<30;i++) b.step(1/60,0,5.8,angle,0);
  assert.equal(b.sink,0);
});
