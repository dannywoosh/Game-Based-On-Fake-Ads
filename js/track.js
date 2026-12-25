// Gate Rush level generator and rules. No rendering, so Node can test it.
(function (root) {
  const WEAPONS = [1, 1.5, 2.2, 3.2];   // damage per soldier per second
  const START = 10, CAP = 999;

  const applyGate = (n, g) => {
    if (g.op === '+') return Math.min(CAP, n + g.v);
    if (g.op === '-') return Math.max(0, n - g.v);
    if (g.op === 'x') return Math.min(CAP, n * g.v);
    return Math.max(1, Math.ceil(n / g.v));
  };
  const gateText = g => ({ '+': '+', '-': '−', x: '×', '/': '÷' })[g.op] + g.v;
  // Bullets push a plus gate up, and drag a minus gate through zero into plus.
  const bumpGate = g => {
    if (g.bumps >= g.maxBumps) return false;
    if (g.op === '+') g.v++;
    else if (g.op === '-') { g.v--; if (g.v <= 0) { g.op = '+'; g.v = 1; } }
    else return false;
    g.bumps++;
    return true;
  };

  function makeTrack(level, rand) {
    const int = (a, b) => Math.floor(a + rand() * (b - a + 1));
    const pick = a => a[int(0, a.length - 1)];
    const items = [];
    const hard = Math.min(0.85, 0.4 + level * 0.035);
    let exp = START, w = 0, d = 26;     // exp: army of a player who picks well
    const gate = (op, v) => ({ op, v, bumps: 0, maxBumps: Math.max(4, Math.ceil(exp * 0.4)), need: Math.max(0.6, exp * 0.14) });
    const rows = 4 + Math.min(5, Math.ceil(level / 2));
    for (let i = 0; i < rows; i++) {
      const add = int(Math.ceil(exp * 0.35), Math.ceil(exp * 0.7)) + 2;
      const sub = int(Math.ceil(exp * 0.2), Math.ceil(exp * 0.5));
      const kind = i === 0 ? 'easy' : pick(level < 2 ? ['easy', 'maths'] : ['easy', 'maths', 'trap', 'doom']);
      let pair;
      if (kind === 'easy') pair = [gate('+', add), gate('-', sub)];
      else if (kind === 'maths') pair = [gate('x', 2), gate('+', Math.max(3, Math.round(exp * pick([0.6, 1.35]))))];
      else if (kind === 'trap') pair = [gate('x', 2), gate('/', 2)];
      else pair = [gate('-', Math.ceil(sub / 2)), gate('/', 3)];
      if (rand() < 0.5) pair.reverse();
      items.push({ type: 'gates', d, pair });
      exp = Math.max(...pair.map(g => applyGate(exp, g)));
      d += 21;

      const dps = exp * WEAPONS[w];
      const foe = level === 1 && i === 0 ? 'horde' : pick(level < 2 ? ['horde', 'barrel'] : ['horde', 'horde', 'barrel', 'saw']);
      if (foe === 'horde') {
        items.push({ type: 'horde', d, n: Math.max(6, Math.round(dps * 1.5 * hard)), x: int(-1, 1) });
        exp = Math.ceil(exp * 0.93);
      } else if (foe === 'barrel') {
        const x = pick([-2, 2]);
        const loot = w < 3 && rand() < 0.65 ? 'gun' : 'men';
        items.push({ type: 'barrel', d, x, hp: Math.max(8, Math.round(dps * 1.2)), loot, men: Math.ceil(exp * 0.4) + 3 });
        items.push({ type: 'horde', d: d + 1, n: Math.max(4, Math.round(dps * 0.55 * hard)), x: -x, narrow: true });
        if (loot === 'gun') w++; else exp = Math.ceil(exp * 1.3);
      } else items.push({ type: 'saw', d, speed: 1.1 + rand() * 0.8 + level * 0.03, phase: rand() * 6 });
      d += 22;
    }
    return { items, bossAt: d + 4, bossHp: Math.max(60, Math.round(exp * WEAPONS[w] * 6.5 * hard)), exp, weapon: w };
  }

  const api = { makeTrack, applyGate, gateText, bumpGate, WEAPONS, START };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
