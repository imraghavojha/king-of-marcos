// The tilt is small enough for the World broad phase's 2 m margin. Translate each rigid
// panel at its centre height. Keep the evacuation spine fixed on its own foundations.
// Call with the same stage on the sim and the local prediction World.
const rest = new WeakMap();
export function leanWorld(world, id, site, amount) {
  if (!world || !site.pivot) return;
  const fixed = new Set(site.protected);
  let changed = false;
  for (const { b, id: panelId, panel } of world.boxes) {
    if (b !== id || fixed.has(panelId)) continue;
    if (!rest.has(panel)) rest.set(panel, panel.center[0]);
    const x = rest.get(panel) + Math.min(0.055, Math.max(0, amount)) * Math.max(0, panel.center[1] - site.pivot[1]);
    if (panel.center[0] !== x) {
      panel.center[0] = x;
      changed = true;
    }
  }
  if (changed) world.revision++;
}
export function stageLean(stage) {
  return Math.min(6, Math.max(0, stage + 1)) * 0.008;
}
export function applyStage(world, fx, id, site, stage) {
  const cue = site.stages[stage];
  if (!cue) throw RangeError('Unknown collapse stage');
  world.collapse(fx, id, cue.ids);
  leanWorld(world, id, site, stageLean(stage));
}
