// The balls that tell the lens how far he reaches (players/outline.ts) against his real clothes and pack, in the poses of play, from all sides.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { outline } from '../../src/client/characters/players/outline.ts';
import { Worn } from '../../src/client/characters/players/wear.ts';
import { POSES, loadBody, loadRig, play, skin } from '../../tools/characters/wear/fit.ts';

const FOLDER = 'assets/built/characters/players', FOUR = ['raghav', 'aadin', 'dhruv', 'mohit'], GROUPS = ['body', 'hat', 'pack', 'holster', 'rig', 'extras'], missing = FOUR.filter((who) => !existsSync(`${FOLDER}/${who}.json`));
test('no part of him stands out past the balls by more than the lens leaves free, and they do not reach far past him', { skip: missing.length ? `not built here: ${missing.join(', ')}` : false }, () => {
  const rig = loadRig(FOLDER), out: number[] = [], still = new THREE.Matrix4(), faults: string[] = [], slack: number[] = [], ways: number[][] = []; for (let k = 0; k < 12; k++) for (const up of [-0.5, 0, 0.4]) { const a = (k * Math.PI) / 6; ways.push([Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)]); }
  for (const who of FOUR) {
    const body = loadBody(FOLDER, who), cloth = body.kinds.find((k) => k.name === 'cloth')!, g = cloth.geometry.attributes, ids = [...new Set(GROUPS.flatMap((n) => { const l = cloth.levels[body.groups.indexOf(n)]?.[3]; return l ? [...l] : []; }))], pick = (v: ArrayLike<number>, n: number) => ids.flatMap((i) => Array.from({ length: n }, (_, k) => v[i * n + k])), P = pick(g.position.array, 3), J = pick(g.skinIndex.array, 4), S = pick(g.skinWeight.array, 4);
    for (const pose of ['stand', 'aim', 'pistol', 'walk', 'run', 'sprint', 'crouch']) play(rig, POSES[pose], new Worn(), (bones, a) => {
      const w = skin(P, J, S, bones); outline(a.pose, still, [0, 0, 0], out);
      for (const d of ways) { let he = 9, balls = 9; for (let i = 0; i < w.length; i += 3) he = Math.min(he, w[i] * d[0] + w[i + 1] * d[1] + w[i + 2] * d[2]); for (let i = 0; i < out.length; i += 4) balls = Math.min(balls, out[i] * d[0] + out[i + 1] * d[1] + out[i + 2] * d[2] - out[i + 3]); slack.push(he - balls); if (he - balls < -0.05) faults.push(`${who} ${pose} from ${d.map((v) => v.toFixed(1))}: ${((balls - he) * 100).toFixed(0)} cm`); }
    }, 1);
  }
  slack.sort((a, b) => a - b); assert.ok(faults.length < slack.length * 0.01, `${faults.length} of ${slack.length}: ${faults.slice(0, 12).join('; ')}`); assert.ok(slack[0] > -0.1, `${slack[0]}`); assert.ok(slack[Math.floor(slack.length / 2)] < 0.09, `half the time ${slack[Math.floor(slack.length / 2)]} m too far`);
});
