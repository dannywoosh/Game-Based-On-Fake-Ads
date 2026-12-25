// Invents Pull the Pin rooms, keeps the ones that prove winnable and tricky,
// and writes js/pins-rooms.js. Usage: node tools/make-rooms.js [seconds] [rooms]
const fs = require('fs'), path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const OUT = path.join(__dirname, '../js/pins-rooms.js');
const SECONDS = +process.argv[2] || 50, WANT = +process.argv[3] || 34;

if (isMainThread) {
  const found = new Map(), N = require('os').availableParallelism();
  let live = N, tried = 0;
  for (let i = 0; i < N; i++) {
    const w = new Worker(__filename, { workerData: { seed: i + 1, until: Date.now() + SECONDS * 1000 } });
    w.on('message', m => { if (m.tried) tried += m.tried; else if (!found.has(m.sig)) found.set(m.sig, m); });
    w.on('error', e => { console.error(e); process.exit(1); });
    w.on('exit', () => { if (!--live) finish(); });
  }
  function finish() {
    // Take turns between room shapes and ingredients so neighbours differ.
    const groups = {};
    for (const m of found.values()) (groups[m.sig.split(':')[0] + (/bomb/.test(m.sig) ? 'B' : '')] ||= []).push(m);
    const pick = [], lists = Object.values(groups);
    lists.forEach(l => l.sort((a, b) => a.rate - b.rate));
    while (pick.length < WANT && lists.some(l => l.length)) for (const l of lists) if (l.length && pick.length < WANT) pick.push(l.shift());
    pick.sort((a, b) => a.hard - b.hard);
    console.log(`tried ${tried}, kept ${found.size}, wrote ${pick.length}`); pick.forEach(m => console.log(m.hard.toFixed(2), m.sig));
    if (pick.length < WANT) process.exitCode = 1;
    const text = pick.map(m => '  ' + JSON.stringify(m.room)).join(',\n');
    fs.writeFileSync(OUT, `// Written by tools/make-rooms.js. Same format as the rooms in pins-sim.js.\n(function (root) {\n  const rooms = [\n${text},\n  ];\n  if (typeof module !== 'undefined') module.exports = rooms;\n  else (root.G = root.G || {}).PIN_EXTRA = rooms;\n})(typeof window === 'undefined' ? globalThis : window);\n`);
  }
} else {
  const { rng } = require('../js/pins-sim.js');
  const { solve } = require('../tests/pin-solver.js');
  const rand = rng(workerData.seed * 9973), int = (a, b) => Math.floor(a + rand() * (b - a + 1)), pick = a => a[int(0, a.length - 1)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const blank = () => ({ tip: '', walls: [], pins: [], fill: [], king: [0, 0.6], mobs: [], crumble: [], bombs: [] });
  // put an ingredient in the box above a pin
  const put = (R, what, x1, y1, x2, y2) => {
    const x = (x1 + x2) / 2;
    if (what === 'goblin') R.mobs.push([x, y1 + 0.45]);
    else if (what === 'ogre') R.mobs.push([x, y1 + 0.55, 'ogre']);
    else if (what === 'bomb') R.bombs.push([x, y1 + 0.35]);
    else if (what) R.fill.push([what, x1, y1, x2, y2]);
  };
  const SHAPES = {
    // tall shaft over a slide that empties into a side room
    slide() {
      const R = blank(), n = int(2, 3), layers = shuffle(['gold', ...Array.from({ length: n - 1 }, () => pick(['lava', 'water', 'goblin', 'bomb', 'gold']))]);
      const room = pick(['goblin', 'ogre', 'lava', 'water', null]), h = n === 2 ? 2.4 : 1.8;
      R.walls = [[-2.8, 0, -2.8, 10.8], [0.2, 0, 0.2, 3.1], [-2.8, 0, 3.6, 0], [3.6, 0, 3.6, 5], [0.2, 5, 0.2, 10.8], [0.2, 5, 3.6, 5]];
      R.pins = [[0.2, 3.2, -3, 4.2]];
      layers.forEach((w, i) => { const y = 5.3 + i * h; R.pins.push(i % 2 ? [0.2, y, -3, y] : [-2.8, y, 0.4, y]); put(R, w, -2.4, y + 0.4, -0.2, y + h - 0.5); });
      put(R, room, 0.8, 0.4, 3, 1.2); R.king = [-1.3, 0.6];
      return [R, layers.join() + '|' + room];
    },
    // columns over a sloping floor, king behind a gate
    chutes() {
      const R = blank(), cols = shuffle(['gold', 'lava', pick(['water', 'bomb', 'water', 'gold'])]), top = rand() < 0.45 ? pick(['water', 'goblin', 'bomb']) : null, col = int(0, 2);
      const mob = pick(['goblin', 'goblin', 'ogre', null]), brick = rand() < 0.35;
      R.walls = [[-3.7, 0, -3.7, 3.4], [-3.7, 0, -1.6, 0], [-1.6, 0, 3.7, 0.9], [3.7, 0.9, 3.7, 9.6], [-3.7, 3.4, -1, 3.4], [-1, 3.4, -1, 9.6], [0.55, 4.2, 0.55, 9.6], [2.15, 4.2, 2.15, 9.6]];
      R.pins = [[0.55, 4.6, -1.2, 4.6], [2.15, 5.4, 0.55, 5.4], [2.15, 4.6, 3.9, 4.6]];
      if (brick) R.crumble.push([-1.3, 0.2, -1.3, 3.3]); else R.pins.push([-1.3, 4.2, -1.3, -0.1]);
      const X = [[-0.65, 0.2], [0.9, 1.8], [2.5, 3.35]];
      cols.forEach((w, i) => put(R, w, X[i][0], R.pins[i][1] + 0.4, X[i][1], top && i === col ? 6.6 : w === 'lava' ? 7 : 8.4));
      if (top) { const p = R.pins[col], y = 7.4; R.pins.push([p[0], y, p[2], y]); put(R, top, X[col][0], y + 0.4, X[col][1], 9.2); }
      put(R, mob, 0.6, 0.8, 1.4, 1.2); R.king = [-2.7, 0.6];
      return [R, cols.join() + '|' + top + col + '|' + mob + (brick ? '|brick' : '')];
    },
    // king's room and a neighbour's room, each under its own stack
    rooms() {
      const R = blank(), a = shuffle(['gold', pick(['lava', 'water', 'goblin', 'bomb'])]), b = shuffle([pick(['lava', 'bomb', 'gold']), pick(['water', 'gold', 'lava', 'bomb'])]);
      const mob = pick(['goblin', 'ogre']), brick = rand() < 0.4;
      R.walls = [[-3.7, 0, -1, 0], [-1, 0, 3.7, 0.7], [-3.7, 0, -3.7, 9.6], [3.7, 0.7, 3.7, 9.6], [-1.2, 3.2, -1.2, 9.6], [1, 3.2, 1, 9.6], [-1.2, 3.2, 1, 3.2]];
      R.pins = [[-1.2, 4, -3.9, 4], [1, 4, 3.9, 4], [-1.2, 6.8, -3.9, 6.8], [1, 6.8, 3.9, 6.8]];
      if (brick) R.crumble.push([-0.3, 0.2, -0.3, 3.1]); else R.pins.push([-0.3, 3.2, -0.3, -0.1]);
      a.forEach((w, i) => put(R, w, -3.3, [4.4, 7.2][i], -1.6, [6.2, 9.2][i])); b.forEach((w, i) => put(R, w, 1.4, [4.4, 7.2][i], 3.3, [6.2, 9.2][i]));
      put(R, mob, 1.6, 0.9, 2.8, 1.2); R.king = [-2.6, 0.6];
      return [R, a.join() + '/' + b.join() + '|' + mob + (brick ? '|brick' : '')];
    },
    // one straight shaft, everything lands on the king
    stack() {
      const R = blank(), n = int(3, 4), layers = shuffle(['gold', 'lava', ...Array.from({ length: n - 2 }, () => pick(['water', 'water', 'gold', 'bomb', 'goblin']))]);
      R.walls = [[-1.7, 0, -1.7, 10.8], [1.7, 0, 1.7, 10.8], [-1.7, 0, 1.7, 0]];
      const h = 7.8 / n;
      layers.forEach((w, i) => { const y = 2.7 + i * h; R.pins.push(i % 2 ? [1.7, y, -1.9, y] : [-1.7, y, 1.9, y]); put(R, w, -1.3, y + 0.4, 1.3, y + Math.min(h - 0.4, w === 'lava' ? 1.4 : 2)); });
      return [R, layers.join()];
    },
  };
  const tipFor = R => {
    if (R.crumble.length) return 'Those bricks look loud. Something should hit them.';
    if (R.mobs.some(m => m[2])) return 'Ogres laugh at lava. They do not laugh at bombs.';
    if (R.bombs.length) return 'Water ruins a bomb. Lava does the opposite.';
    if (R.mobs.length > 1) return 'Two goblins. One you. Bad odds for them.';
    if (R.mobs.length) return 'Someone in here is not on the guest list.';
    return pick(['Gold is worth more when it is not on fire.', 'Read the whole room before you touch anything.', 'Order matters. It always matters.']);
  };
  const seen = new Set(), names = Object.keys(SHAPES);
  let tried = 0;
  while (Date.now() < workerData.until) {
    const shape = pick(names), [room, what] = SHAPES[shape](), sig = shape + ':' + what;
    if (seen.has(sig)) continue; seen.add(sig);
    // an ogre needs a bomb; bricks need one too
    if ((room.mobs.some(m => m[2]) || room.crumble.length) && !room.bombs.length) continue;
    tried++;
    const r = solve(room), rate = r.wins.length / (r.wins.length + r.lost);
    if (!r.ok || rate > 0.4 || !r.wins.some(w => w.length >= Math.min(3, room.pins.length))) continue;
    if (!r.wins.every(w => w.length >= 2)) continue;
    room.tip = tipFor(room);
    for (const k of ['crumble', 'bombs']) if (!room[k].length) delete room[k];
    parentPort.postMessage({ sig, room, rate, hard: room.pins.length + (1 - rate) + (room.bombs ? 0.6 : 0) });
  }
  parentPort.postMessage({ tried });
}
