// Number Tower level generator. No rendering, so Node can test it.
(function (root) {
  // Every room must be cleared. Fights need strictly more power than the enemy.
  const enter = (P, r) => {
    if (r.op === 'foe') return P > r.v ? P + r.v : 0;
    if (r.op === '+') return P + r.v;
    if (r.op === 'x') return P * r.v;
    if (r.op === '-') return P > r.v ? P - r.v : 0;
    return Math.max(1, Math.floor(P / r.v));
  };
  // Best power after clearing all rooms in any order; 0 = impossible.
  function best(P, rooms) {
    if (!rooms.length) return P;
    let top = 0;
    rooms.forEach((r, i) => {
      const q = enter(P, r);
      if (q > 0) top = Math.max(top, best(q, rooms.filter((_, j) => j !== i)));
    });
    return top;
  }
  const roomText = r => r.op === 'foe' ? String(r.v) : ({ '+': '+', '-': '−', x: '×', '/': '÷' })[r.op] + r.v;

  function makeTowers(level, rand) {
    const int = (a, b) => Math.floor(a + rand() * (b - a + 1));
    const start = int(4, 9) + level;
    const count = 2 + (level > 2) + (level > 6);
    const towers = [];
    let P = start;
    for (let t = 0; t < count; t++) {
      const final = t === count - 1, size = Math.min(5, 2 + Math.floor(level / 3) + t);
      const extras = [];
      if (level > 1 || final) extras.push('x');
      if (level > 2 && rand() < 0.6) extras.push('-');
      if (level > 4 && rand() < 0.6) extras.push('/');
      if (rand() < 0.5) extras.push('+');
      const plan = Array.from({ length: size }, (_, i) => i < Math.min(extras.length, size - 1 - final) ? extras[i] : 'foe');
      for (let i = plan.length - 1; i > 0; i--) { const j = int(0, i); [plan[i], plan[j]] = [plan[j], plan[i]]; }
      // Walk one valid route to pick numbers, so a solution always exists.
      let p = P;
      const rooms = [];
      for (const op of plan) {
        const v = op === 'foe' ? Math.max(1, Math.floor(p * (0.55 + rand() * 0.42)) - (p < 4 ? 1 : 0)) :
          op === 'x' ? 2 : op === '/' ? 2 : Math.max(2, Math.floor(p * (0.25 + rand() * 0.3)));
        const r = { op, v: Math.min(v, op === 'x' || op === '/' ? v : Math.max(1, p - 1)) };
        rooms.push(r); p = enter(p, r);
      }
      const before = P;
      P = best(before, rooms);
      if (final) {   // boss only falls to a player who picked a good order
        const boss = { op: 'foe', v: Math.max(1, Math.floor(P * Math.min(0.97, 0.4 + level * 0.07)) - 1), boss: true };
        rooms.push(boss); P = best(before, rooms);
      }
      const bossRoom = rooms.filter(r => r.boss), rest = rooms.filter(r => !r.boss);
      for (let i = rest.length - 1; i > 0; i--) { const j = int(0, i); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      towers.push(rest.concat(bossRoom));
    }
    return { start, towers, best: P };
  }
  const api = { makeTowers, enterRoom: enter, bestPower: best, roomText };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
