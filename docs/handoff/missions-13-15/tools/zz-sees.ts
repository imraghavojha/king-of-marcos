// EYES='x,y,z;x,y,z' LAMPS='x,y,z;...' node tools/zz-sees.ts <mission> <act>: from which spots (feet) each lamp can be seen, metres or a dot; and the floor under each lamp. The same test of sight as the stranger's.
const R = '../'; const [mission, act] = [process.argv[2], process.argv[3]]; const list = (s = '') => s.split(';').filter(Boolean).map((p) => p.split(',').map(Number));
await import(R + 'tools/lab/gait.ts');
const { levelFor } = await import(R + 'tools/lab/level.ts'); const { Session } = await import(R + 'src/lab/session.ts'); const { Body } = await import(R + 'tools/lab/players.ts');
const s: any = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act } as any, (await levelFor(mission))()), w = s.game.world, body = new Body(w, 1), eyes = list(process.env.EYES), lamps = list(process.env.LAMPS);
s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]);
for (const l of lamps) console.log(`${l.join()} floor ${w.groundHeight(l[0], l[2], l[1] + 0.3).toFixed(2)}${w.blocked(l[0], w.groundHeight(l[0], l[2], l[1] + 0.3), l[2], 0.15, 1.7) ? ' IN A WALL' : ''} | ` + eyes.map((q) => body.sees(q, l[0], l[1] + 0.2, l[2]) ? Math.hypot(l[0] - q[0], l[1] - q[1], l[2] - q[2]).toFixed(0) : '.').join(' '));
process.stdout.write('', () => process.exit(0));
