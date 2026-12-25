// The lab's player only taps the use key. This one takes hold of the cart in `batteries` and walks it to the cars, unless somebody stands in front of him.
// NOSHOT=1: goes on pulling whatever happens.
export function hands(Game: any) {
  const input = Game.prototype.input;
  Game.prototype.input = function (id: number, f: any) {
    const s = this.s, act = this.mission.acts?.[s.step]?.id, cart = s.props.find((q: any) => q.id === 'cart/pull');
    if (act === 'batteries' && cart?.active) {
      const flat = (q: any) => Math.hypot(q.position[0] - cart.position[0], q.position[2] - cart.position[2]);
      const mine = s.players.filter((q: any) => q.health > 0 && q.vehicle === null).sort((a: any, b: any) => (b.dragging === 'cart/pull' ? 1 : 0) - (a.dragging === 'cart/pull' ? 1 : 0) || flat(a) - flat(b))[0], p = s.players.find((q: any) => q.id === id);
      if (mine?.id === id && flat(p) < 7) {
        const a = s.army, v = a.view, one = s.counters; let near = 99, pull = 99;
        for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.panic[i]) { const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]); if (d < near) near = d; }
        // One feels that it does not move any more, and after two seconds one does something about it.
        const stuck = one['tug/pull'] !== undefined && one['tug/over'] === undefined && s.time - one['tug/pull'] > 60;
        if (process.env.NOSHOT || (near > 6 && !stuck)) {
          const dx = 2409 - cart.position[0], dz = -382.8 - cart.position[2], d = Math.hypot(dx, dz) || 1, tx = cart.position[0] + (dx / d) * 2.2 - p.position[0], tz = cart.position[2] + (dz / d) * 2.2 - p.position[2];
          f = { ...f, yaw: Math.atan2(-tx, -tz), pitch: 0, moveX: 0, moveY: p.dragging ? 1 : 0, buttons: 128 };
          if (!p.dragging && flat(p) > 1.5) { f.moveY = 1; f.yaw = Math.atan2(p.position[0] - cart.position[0], p.position[2] - cart.position[2]); f.buttons = flat(p) < 2.2 ? 128 : 0; }
        }
      }
    }
    return input.call(this, id, f);
  };
}
