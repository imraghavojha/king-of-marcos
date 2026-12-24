// Scratch: the palisade as the game has it, and the ground around it.
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../lab/level.ts';
const o = (await levelFor('16-first-day'))() as any;
const g = new Game({ mission: '16-first-day', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, o), w = g.world as any;
const { heroId, setPanels } = await import('../../src/shared/city-load.ts');
const id = heroId(o.cityIndex, 'quad-grounds'), base = w.panelBase(id);
console.log('building', id, 'base', base);
for (const p of setPanels(o.cityIndex, 'quad-grounds', 'wall')) { const { panel } = w.boxes[base + p]; console.log(p, panel.kind, panel.surface, panel.center.map((n: number) => +n.toFixed(2)).join(), 'half', panel.half.map((n: number) => +n.toFixed(2)).join(), 'yaw', panel.yaw.toFixed(2), 'pitch', (panel.pitch ?? 0).toFixed(2)); }
for (let x = -332; x <= -276; x += 4) console.log(x, [24, 28, 32, 36, 40, 44, 48, 52, 56, 60].map((z) => w.groundHeight(x, z, -2).toFixed(1)).join(' '));
