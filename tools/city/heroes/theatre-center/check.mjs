// Run after hero.ts build. Test the actual quantized tile with terrain, not just the source model.
import fs from 'node:fs';
import { applyStage } from '../jc-kellam/lean.mjs';
import { World } from '../../../../src/sim/world.ts';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { HeightField } from '../../../../src/shared/height.ts';
import { stepMovement, newMotion } from '../../../../src/shared/movement.ts';
const terrain = new HeightField(fs.readFileSync('assets/built/city/ground/height.bin').buffer);
for (const slug of process.argv.slice(2)) {
  const dir = 'tools/city/heroes/' + slug + '/',
    site = JSON.parse(fs.readFileSync(dir + 'site.json'));
  const raw = fs.readFileSync('assets/built/city/buildings/heroes/' + slug + '.panels');
  const [b] = loadCityTile(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)).buildings;
  const world = new World([b], terrain);
  let errors = 0,
    samples = 0;
  function check({ name, path }, walk) {
    let p = { position: [...path[0]], motion: newMotion(), velocity: [0, 0, 0], stance: 'stand', vehicle: null };
    for (let i = 1; i < path.length; i++) {
      let a = path[i - 1],
        c = path[i],
        steps = Math.ceil(Math.hypot(...c.map((v, j) => v - a[j])) / 0.12);
      for (let j = 0; j <= steps; j++) {
        const [x, y, z] = a.map((v, k) => v + ((c[k] - v) * j) / steps),
          g = world.groundHeight(x, z, y + 0.39);
        samples++;
        if (Math.abs(g - y) > 0.38 || world.blocked(x, g, z, 0.33, 1.74)) {
          console.log(
            slug,
            name,
            'soldier stopped',
            [x, y, z, g].map((n) => n.toFixed(2)),
            world
              .nearby(x, z)
              .filter((k) => {
                const b = world.boxes[k].panel;
                return world.active(k) && Math.hypot(b.center[0] - x, b.center[2] - z) < 3 && Math.abs(b.center[1] - y) < 2;
              })
              .slice(0, 8),
          );
          errors++;
          return;
        }
      }
      if (walk)
        for (let t = 0; t < steps * 3 + 20; t++) {
          let dx = c[0] - p.position[0],
            dz = c[2] - p.position[2];
          if (Math.hypot(dx, dz) < 0.2 && Math.abs(c[1] - p.position[1]) < 0.4) break;
          if (t === steps * 3 + 19) {
            console.log(slug, name, 'player stopped', p.position, 'before', c);
            errors++;
            return;
          }
          p = stepMovement(
            p,
            { yaw: Math.atan2(-dx, -dz), pitch: 0, moveX: 0, moveY: 1, seq: t, buttons: 0, weaponSlot: 0 },
            world,
          );
        }
    }
  }
  for (const [name, [x, y, z]] of Object.entries(site.places)) {
    if (world.blocked(x, y, z, 0.33, 1.74) || Math.abs(world.groundHeight(x, z, y + 0.4) - y) > 0.39)
      throw Error('Inaccessible mark ' + name);
  }
  site.routes.forEach((r) => check(r, true));
  if (slug === 'theatre-center') {
    const seats = JSON.parse(fs.readFileSync(dir + 'seats.json'));
    if (seats.length !== 90 || new Set(seats.map((s) => s.at.join(','))).size !== 90) throw Error('Invalid seating chart');
    for (const {
      label,
      at: [x, y, z],
    } of seats) {
      const h = world.groundHeight(x, z, y + 0.39);
      if (Math.abs(h - y) > 0.05 || world.blocked(x, h, z, 0.33, 1.74)) throw Error('Obstructed seat ' + label);
    }
    console.log('All 90 seat marks verified');
  }
  if (site.traps) {
    const fx = { random: () => 0.5, events: [], crush() {} };
    for (const panel of site.traps) {
      const [x, y, z] = b.panels[panel].center;
      const before = world.groundHeight(x, z, y + 1);
      world.collapse(fx, b.id, [panel]);
      const after = world.groundHeight(x, z, y + 1);
      if (before - after < 1.5 || world.blocked(x, after, z, 0.33, 1.74)) throw Error('Trap failed ' + panel);
    }
    for (const { bar, flat } of site.fly) {
      if (!world.hp[bar] || !world.hp[flat]) throw Error('Unrelated fly cue released scenery');
      world.collapse(fx, b.id, [bar]);
      if (world.hp[flat]) throw Error('Flat stayed up ' + flat);
    }
    console.log('Both trap openings and all three fly releases verified');
  }
  if (site.stages) {
    const fx = { random: () => 0.5, events: [], crush() {} };
    const stages = [];
    for (const { name, ids } of site.stages) {
      const pre = world.hp.slice(0, b.panels.length);
      applyStage(world, fx, b.id, site, stages.length);
      const gone = Array.from(pre.keys()).filter((i) => pre[i] && !world.hp[i]);
      console.log(name, gone.length, 'removed', world.hp.slice(0, b.panels.length).filter((v) => v > 0).length, 'standing');
      stages.push({ name, ids, fallen: gone });
      if (name !== 'final') {
        for (const i of gone) if (b.panels[i].storey < 5 || site.protected.includes(i)) throw Error('premature collapse ' + i);
        site.routes.filter((r) => r.name.startsWith('Core')).forEach((r) => check(r, true));
      } else if (world.boxes.some((_, i) => world.active(i))) throw Error('final failed');
    }
    fs.writeFileSync(dir + 'collapse.json', JSON.stringify(stages, null, 1) + '\n');
  }
  console.log(slug, samples, 'samples', errors, 'failures');
  if (errors) process.exitCode = 1;
}
