import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import { Button } from '../../../src/shared/types.ts';
import { host, mark } from '../06-home-court/host.ts';

// Select the actual shelf partitions from this build. Never assume a panel
// number survives another export, and never cut the supporting floor.
export function topple(c: MissionContext) {
  const { world } = host(c);
  const [x, y, z] = host(c).point('page');
  for (const j of world.around(x, z, 14)) {
    const box = world.boxes[j],
      p = box.panel;
    if (
      p.kind === 'partition' &&
      p.surface === 'wood' &&
      p.half[0] > 3 &&
      Math.abs(p.center[1] - y - 1.11) < 0.25 &&
      p.center[0] < x &&
      Math.abs(p.center[2] - z) < 6
    ) {
      c.act({ collapse: box.b, panels: [box.id] });
    }
  }
  c.act({ signal: 'stacks/domino' });
}

// Two steel wheels seize as the cart crosses the expansion joints.
// Pushing with a partner or rescuing the binder makes the load lighter.
// The brake ratchet holds the cart wherever the player lets go.
export function push(c: MissionContext) {
  const g = host(c),
    mem = g.s.counters,
    cart = g.s.props.find((p) => p.id === 'cart')!;
  const from = g.point('railNorth'),
    to = g.point('railSouth');
  const run = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const at = (mem.rolled ?? 0) / run;
  cart.position = [from[0] + at * (to[0] - from[0]), from[1], from[2] + at * (to[2] - from[2])];
  g.s.objective!.target = cart.position;
  g.s.objective!.progress = at;
  const hands = c.players.filter(
    (p) =>
      p.health &&
      (p.motion?.buttons ?? 0) & Button.use &&
      Math.hypot(p.position[0] - cart.position[0], p.position[1] - cart.position[1], p.position[2] - cart.position[2]) <
        3,
  );
  // A binder is waiting with folded felt at the second joint. Give
  // him one second with the wheels stopped, and he can catch the load.
  if (
    at >= 0.58 &&
    at < 0.69 &&
    !mem.pad &&
    c.players.some(
      (p) =>
        p.health &&
        Math.hypot(
          p.position[0] - cart.position[0],
          p.position[1] - cart.position[1],
          p.position[2] - cart.position[2],
        ) < 4,
    )
  ) {
    if (mark(c, 'pad/offer')) c.act({ signal: 'cart/offer' });
    mem.still = hands.length ? 0 : (mem.still ?? 0) + 1;
    if (mem.still >= 30) {
      mem.pad = 1;
      c.act({ signal: 'cart/blankets' });
    }
  }
  if (hands.length && !mem.wheel) {
    const running = hands.some((p) => ((p.motion?.buttons ?? 0) & Button.sprint) !== 0);
    if (running && mark(c, 'rattle')) {
      mem.alarm = 1;
      c.act({ signal: 'alkek/bell' });
      c.act({ spawn: { unit: 'hookman', at: 'hinge', fixed: true } });
    }
    mem.rolled =
      (mem.rolled ?? 0) +
      (0.56 + (mem.pad ? 0.28 : 0) + (hands.length > 1 ? 0.32 : 0) + (c.used('wax') ? 0.23 : 0) + (running ? 1.1 : 0)) /
        30;
    if (at > 0.11 && mark(c, 'cart/pass')) c.act({ signal: 'cart/pass' });
    if (at > 0.24 && mark(c, 'cart/first')) {
      c.act({ signal: 'cart/squeal' });
      if (!c.used('wick/lab')) c.act({ group: 'shelver', pose: 'join' });
    }
    if (at > 0.47 && mark(c, 'cart/jam')) {
      mem.wheel = 1;
      c.act({ signal: 'cart/wheel' });
      c.act({ goto: 'Free the caster' });
    }
    if (at > 0.7 && mem.alarm && !mem.pad && mark(c, 'cart/tilt')) c.act({ signal: 'cart/tilt' });
    if (at > 0.74 && mark(c, 'cart/last')) {
      if (mem.alarm && !mem.pad) {
        topple(c);
        // The crash exposes both ends of the aisle. Letting the binder
        // lay down the felt beforehand keeps this exit quiet.
        c.act({ spawn: { unit: 'crossbowman', at: 'bridge', fixed: true } });
        c.act({ spawn: { unit: 'hookman', at: 'end', fixed: true } });
      } else if (!mem.pad) c.act({ signal: 'cart/blankets' });
    }
    if (at >= 1) {
      c.act({ setProp: 'cart', active: false });
      c.act({ signal: 'cart/unload' });
      c.act({ goto: 'Carry the register upstairs' });
    }
  }
}

export const salvage: Objective[] = [
  {
    id: 'Get the monks out',
    kind: 'interact',
    area: 'southDoor',
    checkpoint: true,
    start: [
      { signal: 'stacks/embers' },
      { spawn: { unit: 'lantern', at: 'southDoor', group: 'binders', pose: 'work', count: 3, fixed: true } },
    ],
    finish: [{ signal: 'stacks/passing-books' }, { group: 'binders', pose: 'flee' }],
  },
  {
    id: 'Open the staff passage',
    kind: 'interact',
    area: 'staff',
    // Already working in the open cross aisle. The old approach from the
    // lever room ran straight into a shelf end a few metres from the cart.
    start: [
      { signal: 'stacks/pass-key' },
      { alert: false },
      { reward: 'heal', at: 'staff' },
      { spawn: { unit: 'lantern', at: 'bridge', fixed: true, group: 'shelver', pose: 'work' } },
    ],
    finish: [{ setProp: 'cart', active: true }],
  },
  { id: 'Wheel the books south', kind: 'script', checkpoint: true, area: 'railNorth', update: push },
  {
    id: 'Free the caster',
    kind: 'interact',
    area: 'east',
    start: [{ signal: 'cart/lever' }],
    finish: [{ signal: 'cart/freed' }],
  },
  {
    id: 'Bring the cart through',
    kind: 'script',
    area: 'bridge',
    update(c) {
      host(c).s.counters.wheel = 0;
      push(c);
    },
  },
  {
    id: 'Carry the register upstairs',
    kind: 'reach',
    area: 'gallery7',
    checkpoint: true,
    start: [{ signal: 'stacks/ledger' }, { person: 'binder', kind: 'wounded', at: 'railSouth', hideAt: 'archive' }],
    finish: [{ signal: 'stacks/ink-wet' }],
  },
  {
    id: 'Find the other copy',
    kind: 'interact',
    area: 'south7',
    start: [{ spawn: { unit: 'lantern', at: 'gallery7', group: 'scribe', pose: 'work', fixed: true } }],
    finish: [{ signal: 'stacks/tracing' }],
  },
  {
    id: 'Return by the backstair',
    kind: 'reach',
    area: 'archive',
    start: [{ signal: 'alkek/door-shuts' }, { alert: false }],
  },
];
