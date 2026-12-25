// Draw to Save: physics and scenes. No rendering, so Node can test it.
(function (root) {
  const DT = 1 / 120, WALL = 0.12, INK = 0.1, GAP = 0.16, SURVIVE = 7;
  // World is x -4.5..4.5, y 0..11, like the pin rooms.
  // segs: solid ground. bees: [x, y, how many]. rocks: [x, second they drop].
  // spikes / lava: [x1, x2, y] kill the king below y. ink: longest line allowed.
  const SCENES = [
    { tip: 'Draw a line. Any line. Bees hate lines.', segs: [[-4, 2, 4, 2]], king: [0, 2.6], bees: [[-3, 8, 5]], ink: 8 },
    { tip: 'Now he is on a shelf. Do not ask why.', segs: [[-1.7, 4, 1.7, 4]], king: [0, 4.6], bees: [[3, 8.5, 6]], spikes: [[-4.4, 4.4, 0.6]], ink: 8 },
    { tip: 'Bridges are lines too.', segs: [[-4.2, 4, -1.1, 4], [1.1, 4, 4.2, 4]], king: [0, 8.5], bees: [], spikes: [[-4.4, 4.4, 0.8]], ink: 6 },
    { tip: 'Rocks. From the sky. Obviously.', segs: [[-4, 2, 4, 2]], king: [0, 2.6], bees: [], rocks: [[0, 0.4], [0.3, 1.6], [-0.3, 2.8], [0, 4]], ink: 8 },
    { tip: 'Two hives. Same king.', segs: [[-4, 3, 4, 3]], king: [0.8, 3.6], bees: [[-3.2, 8, 5], [3.2, 7, 5]], ink: 8.5 },
    { tip: 'He is going to slide. He always slides.', segs: [[-4, 6, 1.6, 3.2]], king: [-2.6, 6.2], bees: [], spikes: [[-4.4, 4.4, 0.8]], ink: 5 },
    { tip: 'Half a house is better than none.', segs: [[-3, 2, 3, 2], [-3, 2, -3, 5], [-3, 5, 0.4, 5]], king: [-1.7, 2.6], bees: [[3, 8, 8]], ink: 5 },
    { tip: 'The ditch is not protection.', segs: [[-4, 5, -1.4, 2], [-1.4, 2, 1.4, 2], [1.4, 2, 4, 5]], king: [0, 2.6], bees: [[0, 9, 8]], ink: 7.5 },
    { tip: 'Rocks and bees. Bad day.', segs: [[-4, 2, 4, 2]], king: [-0.8, 2.6], bees: [[3, 7, 6]], rocks: [[-0.8, 1], [-0.5, 3]], ink: 8.5 },
    { tip: 'The rock wants to meet him.', segs: [[-4.2, 6.6, 0.4, 3], [0.4, 3, 4.2, 3]], king: [2.5, 3.6], bees: [], rocks: [[-3.2, 0.3], [-3, 1.8], [-3.3, 3.3]], ink: 6 },
    { tip: 'Bees can fly under things. Rude.', segs: [[-1.6, 5.5, 1.6, 5.5]], king: [0, 6.1], bees: [[-3, 2, 5], [3, 2, 5]], lava: [[-4.4, 4.4, 0.8]], ink: 8 },
    { tip: 'Wider gap. Same amount of king.', segs: [[-4.2, 3, -1.7, 3], [1.7, 4, 4.2, 4]], king: [0, 8.5], bees: [], lava: [[-4.4, 4.4, 1]], ink: 7.5 },
    { tip: 'Two doors, one line.', segs: [[-2.2, 2, 2.2, 2], [-1.5, 4.4, 1.5, 4.4]], king: [0, 2.6], bees: [[-3.4, 7, 6], [3.4, 7, 6]], ink: 9 },
    { tip: 'Stairs. He cannot use them.', segs: [[-4, 6, -1.6, 6], [-1.6, 6, -1.6, 4], [-1.6, 4, 0.9, 4], [0.9, 4, 0.9, 2], [0.9, 2, 4, 2]], king: [-0.3, 4.6], bees: [[3, 9, 8]], ink: 7 },
    { tip: 'Rocks, in bulk.', segs: [[-2.4, 3, 2.4, 3]], king: [0, 3.6], bees: [], spikes: [[-4.4, 4.4, 0.6]], rocks: [[0, 0.3], [-0.6, 1], [0.6, 1.7], [0, 2.4], [-0.4, 3.2], [0.4, 4]], ink: 8 },
    { tip: 'All of the bees.', segs: [[-4, 2, 4, 2]], king: [0, 2.6], bees: [[-3.2, 8, 6], [0, 9.5, 6], [3.2, 8, 6]], ink: 8 },
  ];
  // One scene, then two, then three per level; afterwards they repeat mirrored with more bees.
  const count = level => level === 1 ? 1 : level < 5 ? 2 : 3;
  function drawLevel(level) {
    let start = 0;
    for (let l = 1; l < level; l++) start += count(l);
    return Array.from({ length: count(level) }, (_, i) => ({ scene: (start + i) % SCENES.length, lap: Math.floor((start + i) / SCENES.length) }));
  }

  class DrawSim {
    constructor(scene, lap = 0) {
      const d = this.def = SCENES[scene], extra = Math.min(3, lap);
      this.segs = d.segs; this.spikes = d.spikes || []; this.lava = d.lava || []; this.ink = d.ink; this.tip = d.tip;
      this.king = { x: d.king[0], y: d.king[1], px: d.king[0], py: d.king[1], r: 0.45, alive: true };
      this.line = []; this.bees = []; this.events = []; this.time = 0; this.result = null; this.reason = ''; this.started = false;
      this.rocks = (d.rocks || []).map(([x, t]) => ({ x, y: 11.4, px: x, py: 11.4, r: 0.38, t, live: false }));
      this.seed = scene * 7919 + 17;
      for (const [x, y, n] of d.bees) for (let i = 0; i < n + extra; i++) this.bees.push({ x: x + (this.rand() - 0.5) * 0.8, y: y + (this.rand() - 0.5) * 0.8, vx: 0, vy: 0, r: 0.16, turn: this.rand() * 6 });
    }
    rand() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

    // Can the pen go from a to b without touching ground or king?
    canDraw(a, b) {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06));
      for (let i = 0; i <= n; i++) {
        const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n;
        if (Math.hypot(x - this.king.x, y - this.king.y) < this.king.r + INK) return false;
        for (const s of this.segs) if (this.near(s, x, y)[2] < WALL + INK) return false;
      }
      return true;
    }
    near(s, x, y) {
      const dx = s[2] - s[0], dy = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1)));
      const cx = s[0] + dx * t, cy = s[1] + dy * t;
      return [cx, cy, Math.hypot(x - cx, y - cy)];
    }

    // Turn the drawing into one solid piece and let go.
    start(stroke) {
      const pts = [];
      if (stroke.length) {
        pts.push(stroke[0]);
        for (const q of stroke) for (;;) {
          const l = pts[pts.length - 1], d = Math.hypot(q[0] - l[0], q[1] - l[1]);
          if (d < GAP) break;
          pts.push([l[0] + (q[0] - l[0]) / d * GAP, l[1] + (q[1] - l[1]) / d * GAP]);
        }
      }
      const cx = pts.reduce((n, q) => n + q[0], 0) / (pts.length || 1), cy = pts.reduce((n, q) => n + q[1], 0) / (pts.length || 1);
      this.line = pts.map(([x, y]) => ({ x, y, px: x, py: y, r: INK, ox: x - cx, oy: y - cy }));
      this.started = true;
    }

    fall(o) {
      let vx = (o.x - o.px) * 0.998, vy = (o.y - o.py) * 0.998 - 16 * DT * DT;
      const v = Math.hypot(vx, vy); if (v > 0.09) { vx *= 0.09 / v; vy *= 0.09 / v; }
      o.px = o.x; o.py = o.y; o.x += vx; o.y += vy;
    }
    ground(o, grip) {
      for (const s of this.segs) {
        const [cx, cy, d] = this.near(s, o.x, o.y), min = o.r + WALL;
        if (d >= min || d < 1e-6) continue;
        const nx = (o.x - cx) / d, ny = (o.y - cy) / d;
        o.x += nx * (min - d); o.y += ny * (min - d);
        if (grip) { const slip = (o.x - o.px) * -ny + (o.y - o.py) * nx; o.px += -ny * slip * grip; o.py += nx * slip * grip; }
      }
    }
    // push two circles apart; `share` is how much of it b takes
    apart(a, b, share) {
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d >= min || d < 1e-6) return false;
      const k = (min - d) / d;
      a.x += dx * k * (1 - share); a.y += dy * k * (1 - share); b.x -= dx * k * share; b.y -= dy * k * share;
      return true;
    }
    stiffen() {
      const L = this.line, n = L.length; if (n < 2) return;
      let cx = 0, cy = 0, a = 0, b = 0;
      for (const q of L) { cx += q.x; cy += q.y; } cx /= n; cy /= n;
      for (const q of L) { a += (q.x - cx) * q.ox + (q.y - cy) * q.oy; b += (q.y - cy) * q.ox - (q.x - cx) * q.oy; }
      const l = Math.hypot(a, b) || 1, c = a / l, s = b / l;
      for (const q of L) { q.x = cx + c * q.ox - s * q.oy; q.y = cy + s * q.ox + c * q.oy; }
    }
    lose(why) { if (!this.result) { this.result = 'lose'; this.reason = why; this.king.alive = false; this.events.push({ type: 'dead', x: this.king.x, y: this.king.y }); } }

    step() {
      if (!this.started) return;
      this.time += DT;
      const k = this.king, L = this.line, rocks = this.rocks.filter(r => r.live);
      for (const r of this.rocks) if (!r.live && this.time > r.t) { r.live = true; rocks.push(r); }
      if (k.alive) this.fall(k);
      L.forEach(q => this.fall(q)); rocks.forEach(r => this.fall(r));
      for (const b of this.bees) {
        b.turn += (this.rand() - 0.5) * 0.7;
        const dx = k.x - b.x, dy = k.y - b.y, d = Math.hypot(dx, dy) || 1;
        b.vx += (dx / d * 15 + Math.cos(b.turn) * 9) * DT; b.vy += (dy / d * 15 + Math.sin(b.turn) * 9) * DT;
        const v = Math.hypot(b.vx, b.vy); if (v > 3.8) { b.vx *= 3.8 / v; b.vy *= 3.8 / v; }
        b.px = b.x; b.py = b.y; b.x += b.vx * DT; b.y += b.vy * DT;
      }
      for (let it = 0; it < 4; it++) {
        L.forEach(q => this.ground(q, 0.3)); this.stiffen();
        if (k.alive) { this.ground(k, 0.008); for (const q of L) this.apart(k, q, 0.35); }
        for (const r of rocks) { this.ground(r, 0.01); for (const q of L) this.apart(r, q, 0.4); }
      }
      for (let i = 0; i < rocks.length; i++) for (let j = 0; j < i; j++) this.apart(rocks[i], rocks[j], 0.5);
      for (let i = 0; i < this.bees.length; i++) {
        const b = this.bees[i], x = b.x, y = b.y;
        this.ground(b, 0); for (const q of L) this.apart(b, q, 0.06);
        for (let j = 0; j < i; j++) this.apart(b, this.bees[j], 0.5);
        b.vx += (b.x - x) / DT * 0.5; b.vy += (b.y - y) / DT * 0.5;
        if (k.alive && Math.hypot(b.x - k.x, b.y - k.y) < b.r + k.r) this.lose('Bee. Several, actually.');
      }
      for (const r of rocks) if (k.alive && Math.hypot(r.x - k.x, r.y - k.y) < r.r + k.r) this.lose('Rock beats king.');
      const over = list => list.some(([a, b, y]) => k.x > a && k.x < b && k.y - k.r < y);
      if (over(this.spikes)) this.lose('He found the spikes.');
      if (over(this.lava)) this.lose('The floor was, in fact, lava.');
      if (k.y < -1) this.lose('He left the building.');
      if (!this.result && this.time > SURVIVE) this.result = 'win';
    }
  }
  const api = { DrawSim, DRAW_SCENES: SCENES, drawLevel, DRAW_DT: DT, DRAW_TIME: SURVIVE };
  if (typeof module !== 'undefined') module.exports = api; else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
