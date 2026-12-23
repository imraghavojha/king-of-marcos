if(!game) return;
await (await import('/src/client/combat/bake/strip-scene.js')).run(game);
