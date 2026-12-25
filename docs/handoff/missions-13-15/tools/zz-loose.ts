// node tools/zz-loose.ts [x,z,grip ...]: where the loose things on the siege tower are, tick by tick, after it begins to tip. In the tower's metres.
const R = '../'; const { Course } = await import(R + 'src/shared/course.ts'); const { course: def } = await import(R + 'content/missions/13-bus-loop/bridge.ts');
const d = structuredClone(def) as any; if (process.argv[2]) d.pieces[1].loose = process.argv.slice(2).map((a) => { const [x, z, grip] = a.split(',').map(Number); return { model: 'barrel', at: [x, 11.95, z], half: [0.3, 0.45, 0.3], grip }; });
const c = new Course(d); c.state.starts[1] = 1; c.state.thens[1] = 100;
for (const s of [0, 1, 2, 2.7, 3, 3.2, 3.4, 3.6, 3.8, 4, 4.8, 6, 7]) { c.now = 100 + s * 30; console.log(s.toFixed(1).padStart(4), c.loose(1).map((l: any) => (l.off ? 'gone' : `${l.at[0].toFixed(1)},${l.at[2].toFixed(1)}`).padEnd(12)).join(' ')); }
