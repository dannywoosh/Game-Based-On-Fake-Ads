// Number Tower level generator. No rendering, so Node can test it.
(function (root) {
  // Every room must be cleared. State: P power, keys held, shields held.
  // Keys and shields only last until the end of the tower. Returns the new state, or null.
  //   foe  beat it (strictly more power) and take its number
  //   + x - /   what they say; a shield cancels one - or /
  //   key opens one chest; a chest is worth its number
  const enter = (s, r) => {
    const to = (P, keys = s.keys, shield = s.shield) => ({ P, keys, shield });
    switch (r.op) {
      case 'foe': return s.P > r.v ? to(s.P + r.v) : null;
      case '+': return to(s.P + r.v);
      case 'x': return to(s.P * r.v);
      case 'key': return to(s.P, s.keys + 1);
      case 'chest': return s.keys ? to(s.P + r.v, s.keys - 1) : null;
      case 'shield': return to(s.P, s.keys, s.shield + 1);
    }
    if (s.shield) return to(s.P, s.keys, s.shield - 1);
    if (r.op === '-') return s.P > r.v ? to(s.P - r.v) : null;
    return to(Math.max(1, Math.floor(s.P / r.v)));
  };
  const fresh = P => ({ P, keys: 0, shield: 0 });
  // Best power after clearing all rooms in any order; 0 = impossible.
  function best(s, rooms) {
    if (typeof s === 'number') s = fresh(s);
    const memo = new Map();
    const go = (q, mask) => {
      if (!mask) return q.P;
      const id = mask + ',' + q.P + ',' + q.keys + ',' + q.shield;
      if (memo.has(id)) return memo.get(id);
      let top = 0;
      for (let i = 0; i < rooms.length; i++) if (mask & 1 << i) { const n = enter(q, rooms[i]); if (n) top = Math.max(top, go(n, mask & ~(1 << i))); }
      memo.set(id, top);
      return top;
    };
    return go(s, (1 << rooms.length) - 1);
  }
  const roomText = r => ({ foe: '', chest: '+', key: 'KEY', shield: 'SHIELD', '+': '+', '-': '−', x: '×', '/': '÷' })[r.op] + (r.v || '');

  function makeTowers(level, rand) {
    const int = (a, b) => Math.floor(a + rand() * (b - a + 1));
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const start = int(4, 9) + level;
    const count = Math.min(5, 3 + (level > 3) + (level > 8));
    const towers = [];
    let P = start;
    for (let t = 0; t < count; t++) {
      const final = t === count - 1, size = Math.min(6, 2 + Math.floor((level + 1) / 3) + Math.min(t, 2)), room = size - 1 - final;
      const extras = [], want = (min, chance, ...ops) => { if (level >= min && rand() < chance && extras.length + ops.length <= room) extras.push(...ops); };
      want(1, final || level > 1 ? 1 : 0, 'x');
      want(2, 0.55, 'key', 'chest');
      want(3, 0.55, '-');
      want(5, 0.5, '/');
      if (extras.includes('-') || extras.includes('/')) want(4, 0.5, 'shield');
      want(1, 0.5, '+');
      const plan = shuffle(Array.from({ length: size }, (_, i) => extras[i] || 'foe'));
      const k = plan.indexOf('key'), c = plan.indexOf('chest');
      if (k > c) [plan[k], plan[c]] = [plan[c], plan[k]];
      // Walk one valid route to pick numbers, so a solution always exists.
      let s = fresh(P);
      const rooms = [];
      for (const op of plan) {
        const p = s.P, r = { op };
        if (op === 'foe') r.v = Math.max(1, Math.min(p - 1, Math.floor(p * (level > 3 && rand() < 0.6 ? 0.1 + rand() * 0.3 : 0.55 + rand() * 0.42))));
        else if (op === 'x' || op === '/') r.v = 2;
        else if (op === 'chest') r.v = Math.max(3, Math.floor(p * (0.5 + rand() * 0.5)));
        else if (op === '+' || op === '-') r.v = Math.max(1, Math.min(p - 1, Math.max(2, Math.floor(p * (0.25 + rand() * 0.3)))));
        rooms.push(r); s = enter(s, r);
      }
      const before = P;
      P = best(before, rooms);
      if (final) {   // boss only falls to a player who picked a good order
        rooms.push({ op: 'foe', v: Math.max(1, Math.floor(P * Math.min(0.97, 0.4 + level * 0.07)) - 1), boss: true });
        P = best(before, rooms);
      }
      towers.push(shuffle(rooms.filter(r => !r.boss)).concat(rooms.filter(r => r.boss)));
    }
    return { start, towers, best: P };
  }
  const api = { makeTowers, enterRoom: enter, bestPower: best, freshPower: fresh, roomText };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
