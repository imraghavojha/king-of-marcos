// Both the renderer and the collision audit must choose the same build and apply the same room edits.
export function matchingSites(built, panels, trial = 1) {
  const sites = {};
  for (const [path, s] of Object.entries(built).sort(([a], [b]) => trial * (Number(b.includes('.live.')) - Number(a.includes('.live.'))))) if (!s.into && (s.panels === undefined || panels[s.slug] === s.panels) && !sites[s.slug]) sites[s.slug] = s;  // without `panels`: things in the open that belong to no building
  // A list with `into` has no place of its own: its rows join the rooms of a block, if that is the build they were made for.
  for (const list of Object.values(built)) for (const [slug, more] of Object.entries(list.into ?? {})) if (sites[slug]?.panels === more.panels) sites[slug] = { ...sites[slug], props: [...sites[slug].props.filter((r) => !more.without.some(([name, cell]) => r[0] === name && r[10] === cell)), ...more.props] };
  return sites;
}
