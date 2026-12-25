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

  const BOSSES = ['boss', 'dragon', 'golem', 'demon'];

  function makeTrack(level, rand) {
    const int = (a, b) => Math.floor(a + rand() * (b - a + 1));
    const pick = a => a[int(0, a.length - 1)];
    const items = [];
    const hard = Math.min(0.72, 0.4 + level * 0.03);
    let exp = START, w = 0, d = 26, last = '';     // exp: army of a player who picks well
    const gate = (op, v) => ({ op, v, bumps: 0, maxBumps: Math.max(4, Math.ceil(exp * 0.4)), need: Math.max(0.6, exp * 0.14) });
    const rows = 5 + Math.min(6, Math.ceil(level / 2)), mid = level > 1 ? Math.floor(rows / 2) : -1;
    // each obstacle shows up a level or so after the previous one
    const foes = ['horde', 'horde', 'barrel', 'spikes', 'saw', 'boulders', 'cannon', 'horde'].slice(0, 3 + Math.min(5, level - 1));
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
      items.push({ type: 'gates', d, pair, slide: level > 2 && i > 0 && rand() < 0.35 ? 0.7 + rand() * 0.5 : 0 });
      exp = Math.max(...pair.map(g => applyGate(exp, g)));

      // something to collect between the gate and the trouble
      if (rand() < 0.5) { const n = Math.min(14, 3 + Math.ceil(exp * 0.12)); items.push({ type: 'recruits', d: d + 9, n, x: pick([-2.3, 0, 2.3]) }); exp += Math.ceil(n * 0.6); }
      else items.push({ type: 'coins', d: d + 6, x: pick([-2.4, 0, 2.4]), bend: pick([-1, 0, 1]) });
      d += 24;

      const dps = exp * WEAPONS[w];
      if (i === mid) {
        items.push({ type: 'boss', mini: true, kind: BOSSES[(level + 1) % 4], d: d + 6, hp: Math.max(25, Math.round(dps * 3.6 * hard)), men: Math.ceil(exp * 0.35) + 4 });
        exp = Math.ceil(exp * 1.2); d += 26; last = 'boss';
        continue;
      }
      let foe = i === 0 && level === 1 ? 'horde' : i === 0 && level > 1 && level < 7 ? foes[Math.min(foes.length - 1, level + 1)] : pick(foes);
      if (foe === last && foe !== 'horde') foe = 'horde';
      last = foe;
      if (foe === 'horde') {
        items.push({ type: 'horde', d, n: Math.max(6, Math.round(dps * 1.5 * hard)), x: int(-1, 1) });
        exp = Math.ceil(exp * 0.93);
      } else if (foe === 'barrel') {
        const x = pick([-2, 2]);
        const loot = w < 3 && rand() < 0.65 ? 'gun' : 'men';
        items.push({ type: 'barrel', d, x, hp: Math.max(8, Math.round(dps * 1.2)), loot, men: Math.ceil(exp * 0.4) + 3 });
        items.push({ type: 'horde', d: d + 1, n: Math.max(4, Math.round(dps * 0.55 * hard)), x: -x, narrow: true });
        if (loot === 'gun') w++; else exp = Math.ceil(exp * 1.3);
      } else if (foe === 'saw') items.push({ type: 'saw', d, speed: 1.1 + rand() * 0.8 + Math.min(0.6, level * 0.03), phase: rand() * 6 });
      else if (foe === 'spikes') { items.push({ type: 'spikes', d, phase: rand() * 6 }); if (level > 5) items.push({ type: 'spikes', d: d + 9, phase: rand() * 6 }); d += level > 5 ? 7 : 0; }
      else if (foe === 'boulders') {
        const x = pick([-2.4, 2.4]);
        items.push({ type: 'boulders', d, rocks: [[x, 0], [-x, 13], ...(level > 6 ? [[x, 26]] : [])] }); d += 8;
        exp = Math.ceil(exp * 0.92);
      } else {
        const x = pick([-2.6, 2.6]);
        items.push({ type: 'cannon', d, x, hp: Math.max(8, Math.round(dps * 0.9)), prize: 15 });
        if (level > 6) items.push({ type: 'cannon', d: d + 5, x: -x, hp: Math.max(8, Math.round(dps * 0.5)), prize: 15 });
        exp = Math.ceil(exp * 0.93);
      }
      d += 22;
      exp = Math.min(exp, 640);   // armies cap at 999, so enemies must level off too
    }
    items.push({ type: 'boss', kind: BOSSES[(level - 1) % 4], d: d + 6, hp: Math.max(60, Math.round(exp * WEAPONS[w] * 6.2 * hard)) });
    return { items, bossAt: d + 6, exp, weapon: w };
  }

  const api = { makeTrack, applyGate, gateText, bumpGate, WEAPONS, START };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
