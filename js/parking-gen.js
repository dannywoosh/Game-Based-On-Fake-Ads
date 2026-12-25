// Parking Panic: lots and rules. No rendering, so Node can test it.
(function (root) {
  const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];     // facing: down, right, up, left
  // a car: head cell (x, y), length, dir; the body trails behind the head
  const cells = c => Array.from({ length: c.len }, (_, i) => [c.x - DIRS[c.dir][0] * i, c.y - DIRS[c.dir][1] * i]);
  // Drive forward: how many free cells, and what is in the way (null = open road).
  function look(lot, car) {
    const [dx, dy] = DIRS[car.dir];
    let x = car.x + dx, y = car.y + dy, free = 0;
    for (; x >= 0 && y >= 0 && x < lot.w && y < lot.h; x += dx, y += dy, free++) {
      const hit = lot.cars.find(c => !c.gone && c !== car && cells(c).some(q => q[0] === x && q[1] === y)) || lot.trees.find(t => t.x === x && t.y === y);
      if (hit) return { free, hit };
    }
    return { free, hit: null };
  }
  // Everyone who must leave before this car can, itself included.
  function mustLeave(lot, car, seen = new Set()) {
    if (seen.has(car)) return seen;
    seen.add(car);
    const [dx, dy] = DIRS[car.dir];
    for (let x = car.x + dx, y = car.y + dy; x >= 0 && y >= 0 && x < lot.w && y < lot.h; x += dx, y += dy) {
      const c = lot.cars.find(c => !c.gone && cells(c).some(q => q[0] === x && q[1] === y));
      if (c) mustLeave(lot, c, seen);
    }
    return seen;
  }
  function makeLot(level, rand) {
    const int = (a, b) => Math.floor(a + rand() * (b - a + 1));
    const lot = { w: 5 + Math.min(3, Math.floor(level / 3)), h: 6 + Math.min(4, Math.floor(level / 2)), cars: [], trees: [], grannies: Math.min(2, level > 6 ? 2 : level > 1 ? 1 : 0) };
    const want = Math.min(Math.floor(lot.w * lot.h / 2.9), 6 + Math.floor(level * 1.6));
    for (let i = 0; i < Math.min(4, Math.floor(level / 2)); i++) lot.trees.push({ x: int(1, lot.w - 2), y: int(1, lot.h - 2), tree: true });
    // Built backwards: each new car can leave past everyone already parked,
    // so taking them out newest first always works.
    for (let miss = 0; lot.cars.length < want && miss < 60;) {
      let pick = null, top = -1;
      for (let k = 0; k < 14; k++) {
        const c = { x: int(0, lot.w - 1), y: int(0, lot.h - 1), dir: int(0, 3), len: rand() < 0.72 ? 2 : 3, gone: false };
        const body = cells(c);
        if (body.some(([x, y]) => x < 0 || y < 0 || x >= lot.w || y >= lot.h || lot.trees.some(t => t.x === x && t.y === y) || lot.cars.some(o => cells(o).some(q => q[0] === x && q[1] === y)))) continue;
        if (look(lot, c).hit) continue;
        lot.cars.push(c); const jam = lot.cars.filter(o => look(lot, o).hit === c).length + rand() * 0.6; lot.cars.pop();
        if (jam > top) { top = jam; pick = c; }
      }
      if (pick) lot.cars.push(pick); else miss++;
    }
    lot.order = lot.cars.map((_, i) => i).reverse();
    // A bomb car: gets out within a number of taps, or everybody does.
    if (level > 2) {
      const best = lot.cars.map(c => [mustLeave(lot, c).size, c]).sort((a, b) => b[0] - a[0])[0];
      if (best[0] > 2) { best[1].bomb = best[0] + Math.max(1, 5 - Math.floor(level / 4)); }
    }
    return lot;
  }
  const api = { makeLot, lookAhead: look, mustLeave, carCells: cells, CAR_DIRS: DIRS };
  if (typeof module !== 'undefined') module.exports = api; else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
