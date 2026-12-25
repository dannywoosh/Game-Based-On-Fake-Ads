// Pull-the-pin physics + levels. No rendering in here, so Node can test it.
(function (root) {
  const R = 0.17;          // particle radius
  const WALL = 0.12;       // half thickness of walls and pins
  const DT = 1 / 120;
  const MAX_MOVE = 0.15;   // per step; stops particles tunnelling through walls
  const CELL = R * 2;

  // World is x -4..4, y 0..11.
  // walls: [x1,y1,x2,y2]   pins: same, the handle sits on the second point
  // fill:  [type, x1, y1, x2, y2] a box packed with particles
  const LEVELS = [
    { // 1. one pin, zero excuses
      tip: 'Pull the pin. That is the whole level.',
      walls: [[-1.7, 0, -1.7, 9], [1.7, 0, 1.7, 9], [-1.7, 0, 1.7, 0]],
      pins: [[-1.7, 4, 1.9, 4]],
      fill: [['gold', -1.3, 4.4, 1.3, 7]],
      king: [0, 0.6], mobs: [],
    },
    { // 2. water beats lava
      tip: 'Lava is bad for kings. Water is bad for lava.',
      walls: [[-1.7, 0, -1.7, 10.6], [1.7, 0, 1.7, 10.6], [-1.7, 0, 1.7, 0]],
      pins: [[-1.7, 2.8, 1.9, 2.8], [1.7, 5.2, -1.9, 5.2], [-1.7, 8, 1.9, 8]],
      fill: [['lava', -1.3, 3.2, 1.3, 4.3], ['water', -1.3, 5.6, 1.3, 7.5], ['gold', -1.3, 8.4, 1.3, 10.2]],
      king: [0, 0.6], mobs: [],
    },
    { // 3. goblin next door
      tip: 'The goblin has to go. Do not introduce him to the king.',
      walls: [[-3.7, 0, 3.7, 0], [-3.7, 0, -3.7, 8.5], [3.7, 0, 3.7, 8.5],
        [-1.2, 3, -1.2, 8.5], [1, 3, 1, 8.5], [-1.2, 3, 1, 3]],
      pins: [[-1.2, 4, -3.9, 4], [1, 4, 3.9, 4], [-0.1, 0.15, -0.1, 3.9]],
      fill: [['gold', -3.3, 4.4, -1.6, 7.6], ['lava', 1.4, 4.4, 3.3, 6]],
      king: [-2.6, 0.6], mobs: [[2.4, 0.6]],
    },
    { // 4. the slide
      tip: 'Send the lava somewhere else first.',
      walls: [[-2.8, 0, -2.8, 10.6], [0.2, 0, 0.2, 3.1], [-2.8, 0, 0.2, 0], [0.2, 0, 3.6, 0], [3.6, 0, 3.6, 5],
        [0.2, 5, 0.2, 10.6], [0.2, 5, 3.6, 5]],
      pins: [[0.2, 3.2, -3, 4.2], [-2.8, 5.4, 0.4, 5.4], [0.2, 7.6, -3, 7.6]],
      fill: [['lava', -2.4, 5.8, -0.2, 7.1], ['gold', -2.4, 8, -0.2, 10.2]],
      king: [-1.3, 0.6], mobs: [],
    },
    { // 5. goblin slide
      tip: 'Goblins are 80% wheel.',
      walls: [[2.8, 0, 2.8, 10.6], [-0.2, 0, -0.2, 3.1], [2.8, 0, -0.2, 0], [-0.2, 0, -3.6, 0], [-3.6, 0, -3.6, 5],
        [-0.2, 5, -0.2, 10.6], [-0.2, 5, -3.6, 5]],
      pins: [[-0.2, 3.2, 3, 4.4], [2.8, 5.6, -0.4, 5.6], [-0.2, 7.6, 3, 7.6]],
      fill: [['lava', -3.2, 0.4, -0.6, 1.3], ['gold', 0.2, 8, 2.4, 10.2]],
      king: [1.3, 0.6], mobs: [[1.6, 6.3]],
    },
    { // 6. three chutes, one goblin, order matters
      tip: 'Goblin, then lava, then gold. Clean up as you go.',
      walls: [[-3.7, 0, -3.7, 3.4], [-3.7, 0, -1.6, 0], [-1.6, 0, 3.7, 0.9], [3.7, 0.9, 3.7, 9],
        [-3.7, 3.4, -1, 3.4], [-1, 3.4, -1, 9], [0.55, 4.2, 0.55, 9], [2.15, 4.2, 2.15, 9]],
      pins: [[0.55, 4.6, -1.2, 4.6], [2.15, 5.4, 0.55, 5.4], [2.15, 4.6, 3.9, 4.6], [-1.3, 4.2, -1.3, -0.1]],
      fill: [['gold', -0.65, 5, 0.2, 8.6], ['water', 0.9, 5.8, 1.8, 8.8], ['lava', 2.5, 5, 3.35, 6.9]],
      king: [-2.7, 0.6], mobs: [[1, 1.2]],
    },
    { // 7. lava delivery
      tip: 'Two problems. One of them solves the other.',
      walls: [[-3.2, 0, -3.2, 10.6], [-3.2, 0, 3.7, 0], [3.7, 0, 3.7, 5], [-0.3, 2.5, -0.3, 3.1],
        [-0.3, 5, -0.3, 10.6], [-0.3, 5, 3.7, 5]],
      pins: [[-0.3, 3.2, -3.4, 4.2], [-3.2, 5.4, -0.1, 5.4], [-0.3, 7.6, -3.4, 7.6], [-0.3, 2.5, -0.3, -0.1]],
      fill: [['lava', -2.8, 5.8, -0.7, 7.1], ['gold', -2.8, 8, -0.7, 10.2]],
      king: [-1.8, 0.6], mobs: [[1.4, 0.6], [2.8, 0.6]],
    },
    { // 8. the one from the ad that nobody ever finishes
      tip: 'This is the one the hand always gets wrong.',
      walls: [[-3.2, 0, -3.2, 10.8], [-3.2, 0, 3.7, 0], [3.7, 0, 3.7, 9], [-0.3, 0, -0.3, 2.9],
        [-0.3, 5, -0.3, 10.8], [-0.3, 5, 1.6, 5], [1.6, 5, 1.6, 9]],
      pins: [[-0.3, 3, -3.4, 4], [-3.2, 5, -0.1, 5], [-0.3, 6.8, -3.4, 6.8], [-3.2, 8.8, -0.1, 8.8], [1.6, 5.4, 3.9, 5.4]],
      fill: [['lava', -2.8, 5.4, -0.7, 6.3], ['gold', -2.8, 9.2, -0.7, 10.6], ['lava', 2, 5.8, 3.3, 7.4]],
      king: [-1.8, 0.6], mobs: [[-1.8, 7.4], [2.6, 0.6]],
    },
  ];

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Closest point on a segment, returned as [x, y].
  function closest(s, x, y) {
    const dx = s[2] - s[0], dy = s[3] - s[1];
    const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1)));
    return [s[0] + dx * t, s[1] + dy * t];
  }
  const side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  function crosses(s, ax, ay, bx, by) {
    return side(ax, ay, bx, by, s[0], s[1]) * side(ax, ay, bx, by, s[2], s[3]) < 0 &&
      side(s[0], s[1], s[2], s[3], ax, ay) * side(s[0], s[1], s[2], s[3], bx, by) < 0;
  }

  class PinSim {
    // Past the last level the set repeats, flipped left to right.
    constructor(levelNo) {
      const def = LEVELS[(levelNo - 1) % LEVELS.length];
      const m = Math.floor((levelNo - 1) / LEVELS.length) % 2 ? -1 : 1;
      const flip = s => [s[0] * m, s[1], s[2] * m, s[3]];
      const rand = rng(levelNo * 77);
      this.def = def;
      this.tip = def.tip;
      this.walls = def.walls.map(flip);
      this.pins = def.pins.map(p => ({ seg: flip(p), pulled: false }));
      this.parts = [];
      for (const [type, x1, y1, x2, y2] of def.fill) {
        for (let y = y1; y <= y2; y += R * 2.02)
          for (let x = x1; x <= x2; x += R * 2.02) {
            const px = (x + (rand() - 0.5) * 0.03) * m;
            this.parts.push({ type, x: px, y, px, py: y, z: (rand() - 0.5) * 0.5, dead: false });
          }
      }
      const actor = (kind, [x, y]) => ({ kind, x: x * m, y, px: x * m, py: y, r: 0.45, alive: true, walk: 0 });
      this.king = actor('king', def.king);
      this.mobs = def.mobs.map(p => actor('mob', p));
      this.goldTotal = this.parts.filter(p => p.type === 'gold').length;
      this.need = Math.ceil(this.goldTotal * 0.6);
      this.got = 0;
      this.time = 0;
      this.lastEvent = 0;
      this.result = null;     // 'win' | 'lose'
      this.reason = '';
      this.events = [];       // drained by the renderer
    }

    pull(i) {
      const p = this.pins[i];
      if (!p || p.pulled || this.result) return false;
      p.pulled = true;
      this.lastEvent = this.time;
      return true;
    }

    segments() { return this.walls.concat(this.pins.filter(p => !p.pulled).map(p => p.seg)); }
    emit(type, x, y) { this.events.push({ type, x, y }); }
    end(result, reason) { if (!this.result) { this.result = result; this.reason = reason; } }

    integrate(o, damp) {
      let vx = (o.x - o.px) * damp, vy = (o.y - o.py) * damp - 22 * DT * DT;
      const v = Math.hypot(vx, vy);
      if (v > MAX_MOVE) { vx *= MAX_MOVE / v; vy *= MAX_MOVE / v; }
      o.px = o.x; o.py = o.y;
      o.x += vx; o.y += vy;
    }

    collide(o, r, segs) {
      for (const s of segs) {
        const [cx, cy] = closest(s, o.x, o.y);
        const dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy), min = r + WALL;
        if (d < min && d > 1e-6) { o.x += dx / d * (min - d); o.y += dy / d * (min - d); }
      }
    }

    react(a, b) {
      const kinds = a.type + b.type;
      if (kinds === 'waterlava' || kinds === 'lavawater') {
        a.dead = b.dead = true;
        this.emit('steam', (a.x + b.x) / 2, (a.y + b.y) / 2);
        return true;
      }
      if (kinds === 'goldlava' || kinds === 'lavagold') {
        (a.type === 'gold' ? a : b).type = 'ash';
        this.emit('burn', a.x, a.y);
      }
      return false;
    }

    step() {
      this.time += DT;
      const segs = this.segments(), parts = this.parts;
      for (const p of parts) this.integrate(p, p.type === 'gold' || p.type === 'ash' ? 0.997 : 0.999);

      for (let it = 0; it < 3; it++) {
        const grid = new Map();
        for (const p of parts) {
          if (p.dead) continue;
          const gx = Math.floor(p.x / CELL), gy = Math.floor(p.y / CELL);
          for (let i = -1; i <= 1 && !p.dead; i++)
            for (let j = -1; j <= 1 && !p.dead; j++) {
              const cell = grid.get((gx + i) * 1000 + gy + j);
              if (!cell) continue;
              for (const q of cell) {
                if (q.dead) continue;
                const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy);
                if (d >= R * 2 || d < 1e-6) continue;
                if (p.type !== q.type && this.react(p, q)) break;
                const push = (R * 2 - d) / d / 2;
                p.x += dx * push; p.y += dy * push;
                q.x -= dx * push; q.y -= dy * push;
              }
            }
          const key = gx * 1000 + gy;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(p);
        }
        for (const p of parts) if (!p.dead) this.collide(p, R, segs);
      }

      this.stepActors(segs);
      for (const p of parts) {
        if (p.dead) continue;
        if (p.y < -3) p.dead = true;
        const k = this.king;
        if (k.alive && Math.hypot(p.x - k.x, p.y - k.y) < k.r + R + 0.06) {
          if (p.type === 'gold') { p.dead = true; this.got++; this.lastEvent = this.time; this.emit('coin', p.x, p.y); }
          if (p.type === 'lava') this.killKing('The king is now soup.');
        }
        if (p.type === 'lava') for (const mob of this.mobs)
          if (mob.alive && Math.hypot(p.x - mob.x, p.y - mob.y) < mob.r + R) {
            mob.alive = false; this.lastEvent = this.time; this.emit('mobdead', mob.x, mob.y);
          }
      }
      this.parts = parts.filter(p => !p.dead);
      this.judge();
    }

    killKing(why) {
      if (!this.king.alive || this.result) return;
      this.king.alive = false;
      this.emit('kingdead', this.king.x, this.king.y);
      this.end('lose', why);
    }

    stepActors(segs) {
      const k = this.king;
      for (const a of [k, ...this.mobs]) {
        if (!a.alive) continue;
        this.integrate(a, 0.995);
        a.walk = 0;
        if (a.kind === 'mob' && k.alive && Math.abs(a.y - k.y) < 0.9 &&
          !segs.some(s => crosses(s, a.x, a.y, k.x, k.y))) {
          a.walk = Math.sign(k.x - a.x);
          a.px = a.x; a.x += a.walk * 1.8 * DT;
        }
        for (let i = 0; i < 3; i++) this.collide(a, a.r, segs);
        if (a.kind === 'king') a.px = a.x;
        if (a.kind === 'mob' && k.alive && Math.hypot(a.x - k.x, a.y - k.y) < 0.95) this.killKing('The goblin introduced himself.');
      }
    }

    judge() {
      if (this.result) return;
      const mobsLeft = this.mobs.some(m => m.alive);
      if (this.got >= this.need && !mobsLeft) { this.end('win', ''); return; }
      const gold = this.parts.reduce((n, p) => n + (p.type === 'gold'), 0);
      if (this.got + gold < this.need) { this.end('lose', 'You melted the money.'); return; }
      if (this.pins.every(p => p.pulled) && this.time - this.lastEvent > 5)
        this.end('lose', mobsLeft ? 'The goblin lives. Awkward.' : 'Out of pins. Out of ideas.');
    }
  }

  const api = { PinSim, PIN_LEVELS: LEVELS, PIN_R: R, PIN_WALL: WALL, PIN_DT: DT, rng };
  if (typeof module !== 'undefined') module.exports = api;
  else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
