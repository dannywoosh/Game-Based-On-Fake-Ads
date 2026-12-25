// Hungry Hole: the city and what falls into it. No rendering, so Node can test it.
(function (root) {
  // r: how big the hole must be to swallow it, v: points
  const THINGS = {
    person: { r: 0.3, v: 1 }, cone: { r: 0.3, v: 1 }, bush: { r: 0.42, v: 2 }, bench: { r: 0.55, v: 3 }, tree: { r: 0.72, v: 5 },
    stall: { r: 0.95, v: 9 }, car: { r: 1.1, v: 12 }, bus: { r: 1.55, v: 26 }, house: { r: 1.75, v: 36 }, shop: { r: 2.1, v: 55 }, tower: { r: 2.7, v: 110 },
    bomb: { r: 0.45, v: 0 }, magnet: { r: 0.45, v: 0 }, clock: { r: 0.45, v: 0 },
  };
  const BLOCK = 9, ROAD = 3.4, PITCH = BLOCK + ROAD;
  const sizeFor = score => 0.75 * Math.pow(1 + score / 12, 0.3);

  class HoleSim {
    constructor(level, rand) {
      this.rand = rand; this.level = level;
      const nx = level < 3 ? 2 : level < 8 ? 3 : 4, nz = level < 2 ? 2 : level < 5 ? 3 : 4;
      this.nx = nx; this.nz = nz; this.w = (nx * PITCH + ROAD) / 2; this.h = (nz * PITCH + ROAD) / 2;
      this.left = Math.min(50, 32 + nx * nz * 1.5); this.time = 0; this.magnet = 0; this.over = ''; this.events = []; this.things = []; this.total = 0;
      this.me = { x: 0, z: this.h - ROAD / 2, score: 0, r: 0.75 }; this.rival = level > 3 ? { x: 0, z: -this.h + ROAD / 2, score: 10 + level * 3, r: 1, go: [0, 0], think: 0 } : null;
      const put = (type, x, z, o = {}) => { const t = { type, x, z, ...THINGS[type], turn: 0, gone: 0, ...o }; this.things.push(t); this.total += t.v; return t; };
      const R = (a, b) => a + rand() * (b - a);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const cx = -this.w + ROAD + BLOCK / 2 + i * PITCH, cz = -this.h + ROAD + BLOCK / 2 + j * PITCH, near = j === nz - 1;
        const kind = near ? (rand() < 0.5 ? 'park' : 'market') : ['homes', 'park', 'market', 'homes', 'city', 'city'][Math.floor(rand() * Math.min(6, 4 + level / 2))];
        if (kind === 'homes') for (const [a, b] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) { if (rand() < 0.8) put('house', cx + a, cz + b, { turn: b > 0 ? 0 : Math.PI, look: Math.floor(rand() * 3) }); else for (let k = 0; k < 3; k++) put('tree', cx + a + R(-1.3, 1.3), cz + b + R(-1.3, 1.3)); }
        if (kind === 'city') { put('tower', cx - 1.6, cz - 1.4, { look: Math.floor(rand() * 3) }); put('shop', cx + 2.2, cz + 2.2, { look: Math.floor(rand() * 3) }); for (let k = 0; k < 4; k++) put('tree', cx + R(1.4, 4), cz + R(-4, -1)); for (let k = 0; k < 3; k++) put('bench', cx + R(-4, -0.8), cz + R(2.6, 4)); }
        if (kind === 'park') { for (let k = 0; k < 9; k++) put('tree', cx + R(-4, 4), cz + R(-4, 4)); for (let k = 0; k < 7; k++) put('bush', cx + R(-4, 4), cz + R(-4, 4)); for (let k = 0; k < 3; k++) put('bench', cx + R(-3.5, 3.5), cz + R(-3.5, 3.5)); }
        if (kind === 'market') for (let a = -3; a <= 3; a += 3) for (let b = -2.6; b <= 3; b += 2.6) put(rand() < 0.75 ? 'stall' : 'bench', cx + a, cz + b, { look: Math.floor(rand() * 3) });
        for (let k = 0; k < (near ? 9 : 5); k++) put(rand() < 0.75 ? 'person' : 'cone', cx + R(-4.3, 4.3), cz + R(-4.3, 4.3), { turn: R(0, 6.28) });
      }
      for (let i = 0; i <= nx; i++) { const x = -this.w + ROAD / 2 + i * PITCH; for (let k = 0; k < nz; k++) { const s = rand() < 0.5 ? 1 : -1; put(rand() < 0.8 ? 'car' : 'bus', x + s * 0.8, R(-this.h + 3, this.h - 6), { dz: s * R(1.5, 3), turn: s > 0 ? 0 : Math.PI, look: Math.floor(rand() * 3) }); } }
      for (let k = 0; k < 14 + nz * 4; k++) put('cone', R(-this.w + 1, this.w - 1), this.h - ROAD / 2 + R(-1.3, 1.3));
      const road = () => [-this.w + ROAD / 2 + Math.floor(rand() * (nx + 1)) * PITCH, -this.h + ROAD / 2 + Math.floor(rand() * nz) * PITCH];
      const extra = (type, n) => { for (let k = 0; k < n; k++) { const [x, z] = road(); put(type, x + R(-1, 1), z + R(-1, 1)); } };
      extra('magnet', 1); extra('clock', level > 1 ? 1 : 0); extra('bomb', level > 1 ? Math.min(7, 1 + level) : 0);
    }
    swallow(t, who) {
      t.gone = 1e-6; t.by = who;
      if (who !== this.me) { who.score += t.v; return; }
      if (t.type === 'bomb') { who.score = Math.floor(who.score * 0.75); this.left -= 3; }
      else if (t.type === 'magnet') this.magnet = 6;
      else if (t.type === 'clock') this.left += 6;
      else who.score += t.v;
      this.events.push({ type: t.type, x: t.x, z: t.z, v: t.v });
    }
    // Somewhere worth going: value for distance, bombs and bigger holes avoided.
    aim(who) {
      let best = null, top = 0; const bombs = this.things.filter(t => t.type === 'bomb' && !t.gone);
      for (const t of this.things) {
        if (t.gone || t.r > who.r * 0.95 || t.type === 'bomb' || bombs.some(b => Math.hypot(b.x - t.x, b.z - t.z) < who.r + 0.4)) continue;
        const v = (t.v || 15) / (Math.hypot(t.x - who.x, t.z - who.z) + 1.2);
        if (v > top) { top = v; best = t; }
      }
      const foe = who === this.me ? this.rival : null;
      if (foe && !foe.dead && foe.r > who.r && Math.hypot(foe.x - who.x, foe.z - who.z) < foe.r + 1.5) return [who.x - foe.x, who.z - foe.z];
      if (!best) return [0, 0];
      let dx = best.x - who.x, dz = best.z - who.z;
      if (Math.hypot(dx, dz) < 0.15) return [0, 0];
      for (const t of bombs) { const bx = who.x - t.x, bz = who.z - t.z, d = Math.hypot(bx, bz); if (d < who.r + 1.2) { dx += -bz / d * 6 + bx / d * 5; dz += bx / d * 6 + bz / d * 5; } }
      return [dx, dz];
    }
    glide(who, dx, dz, speed, dt) {
      const d = Math.hypot(dx, dz); if (d > 1e-3) { const k = Math.min(1, d) * speed * dt / d; who.x += dx * k; who.z += dz * k; }
      who.x = Math.max(-this.w, Math.min(this.w, who.x)); who.z = Math.max(-this.h, Math.min(this.h, who.z));
    }
    // dx, dz: where the player pushes (length 0..1)
    step(dt, dx, dz) {
      if (this.over) return;
      this.time += dt; this.left -= dt; this.magnet -= dt;
      const { me, rival } = this;
      this.glide(me, dx, dz, 5.6 + me.r * 1.1, dt);
      if (rival && !rival.dead) { if ((rival.think -= dt) < 0) { rival.think = 0.4; rival.go = this.aim(rival); } this.glide(rival, ...rival.go, 3.1, dt); }
      for (const w of [me, rival]) if (w) w.r += (sizeFor(w.score) - w.r) * Math.min(1, dt * 6);
      for (const t of this.things) {
        if (t.gone) { t.gone += dt; continue; }
        if (t.dz) { t.z += t.dz * dt; if (Math.abs(t.z) > this.h - 1) { t.dz *= -1; t.z = Math.sign(t.z) * (this.h - 1); t.turn += Math.PI; } }
        for (const w of [me, rival]) {
          if (!w || w.dead) continue;
          const ax = w.x - t.x, az = w.z - t.z, d = Math.hypot(ax, az), fits = t.r <= w.r * 0.95;
          if (t.type === 'person' && w === me && d < w.r + 2 && d > w.r * 0.7) { t.x -= ax / d * 1.6 * dt; t.z -= az / d * 1.6 * dt; t.turn = Math.atan2(-ax, -az); }
          if (w === me && this.magnet > 0 && fits && t.type !== 'bomb' && d < w.r + 4 && d > 0.2) { t.x += ax / d * 5 * dt; t.z += az / d * 5 * dt; }
          if (fits && d < w.r * 0.8 && !(w === rival && !t.v)) { this.swallow(t, w); break; }
        }
      }
      if (rival && !rival.dead) {
        const d = Math.hypot(me.x - rival.x, me.z - rival.z);
        if (d < Math.max(me.r, rival.r) * 0.8) {
          if (me.r > rival.r * 1.08) { rival.dead = true; me.score += Math.round(rival.score * 0.6); this.events.push({ type: 'rival', x: rival.x, z: rival.z, v: Math.round(rival.score * 0.6) }); }
          else if (rival.r > me.r * 1.08) this.over = 'eaten';
        }
      }
      if (this.left <= 0 && !this.over) { this.left = 0; this.over = 'time'; }
    }
  }
  // The boss takes a fixed share of all the points in the city.
  function holeLevel(level, rng) {
    const sim = new HoleSim(level, rng(level * 733 + 5));
    sim.need = Math.round(sim.total * Math.min(0.4, 0.29 + level * 0.01));
    return sim;
  }
  const api = { HoleSim, holeLevel, HOLE_THINGS: THINGS, HOLE_CITY: { BLOCK, ROAD, PITCH } };
  if (typeof module !== 'undefined') module.exports = api; else Object.assign(root.G = root.G || {}, api);
})(typeof window === 'undefined' ? globalThis : window);
