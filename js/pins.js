// PULL THE PIN: draws the rooms simulated in pins-sim.js. A level is a row of
// rooms side by side; winning one slides the camera to the next.
(function () {
  const T = THREE, S = G.shape, p = G.part, R = G.PIN_R, M = G.metal, STEP = 17;
  const LOOK = {
    water: [0x2aa8ff, { roughness: 0.08, transparent: true, opacity: 0.88 }, 1.35],
    lava: [0xff5a14, { emissive: 0xff3a00, emissiveIntensity: 0.9 }, 1.35],
    gold: [0xffc21a, { metalness: 0.75, roughness: 0.22, emissive: 0x7a4a00, emissiveIntensity: 0.55 }, 1.08],
    ash: [0x4a4450, {}, 1],
  };
  const PIN_COLORS = [0xffd21f, 0xff4fa0, 0x3ddc6a, 0x43b6ff, 0xff8a2a];
  const DUNGEONS = [
    { back: 0x3c2c5c, brick: [0x4e3b75, 0x57427f, 0x483569, 0x5d4888], wall: 0xd9cdf0, sky: 0x33244f },
    { back: 0x1f4a52, brick: [0x2c6670, 0x34737c, 0x285c66, 0x3b7f88], wall: 0xd8f0e4, sky: 0x1a3d46 },
    { back: 0x5a2a2a, brick: [0x7a3b36, 0x86443c, 0x6e342f, 0x914c42], wall: 0xf4dcc4, sky: 0x4a2020 },
    { back: 0x2c3f70, brick: [0x3f5a96, 0x4967a6, 0x38508a, 0x5474b4], wall: 0xe8f4ff, sky: 0x24345e },
  ];

  G.modes.pins = (level, startRoom = 0) => {
    const D = DUNGEONS[Math.floor((level - 1) / 2) % DUNGEONS.length];
    const plan = G.pinLevel(level), scene = G.makeScene(D.sky, 11), cam = new T.PerspectiveCamera(32, 1, 0.1, 100), fx = G.bursts(scene, 320);
    const st = { done: null, reason: '', bonus: 0, stage: startRoom }, o = new T.Object3D(), rand = G.rng(level);

    // ----- dungeon -----
    const X1 = (plan.length - 1) * STEP + 14, bricks = [p(S.raw(X1 + 50, 60, 0.3), D.back, [X1 / 2 - 7, 5, -1.05])];
    for (let y = -1.4, r = 0; y < 13.2; y += 0.72, r++)
      for (let x = -14 + (r % 2) * 0.7; x < X1; x += 1.4) bricks.push(p(S.raw(1.32, 0.64, 0.2), D.brick[Math.floor(rand() * 4)], [x, y, -0.85 + rand() * 0.06]));
    for (let k = -0.5; k < plan.length; k++) {   // pillars between the rooms
      const x = k * STEP;
      bricks.push(p(S.box(1.5, 15, 0.9, 0.1), D.wall, [x, 5.5, -0.5]), p(S.box(2.1, 0.7, 1.3, 0.1), D.wall, [x, 11.6, -0.4]), p(S.box(2.1, 0.8, 1.3, 0.1), D.wall, [x, -0.7, -0.4]), p(S.box(0.9, 3.4, 0.06, 0.02), 0xb3202e, [x, 8, 0]), p(S.cone(0.64, 0.6, 4), 0xb3202e, [x, 6.1, 0], [Math.PI, Math.PI / 4, 0], [1, 1, 0.05]), p(S.ball(0.24), M(0xffc21a), [x, 8.3, 0.05], [0, 0, 0], [1, 1, 0.3]));
    }
    const back = G.model(bricks); back.castShadow = false; scene.add(back);
    const flames = [], lights = [-1, 1].map(() => { const l = new T.PointLight(0xff9a3c, 24, 11); scene.add(l); return l; });
    const bar = ([x1, y1, x2, y2], thick, depth, color) => {
      const len = Math.hypot(x2 - x1, y2 - y1) + thick, bits = [p(S.box(len, thick, depth, 0.05), color)];
      for (let x = -len / 2 + 0.5; x < len / 2 - 0.2; x += 1) bits.push(p(S.box(0.07, thick + 0.03, depth + 0.03, 0.01), 0x9a8fb4, [x, 0, 0]));
      const m = G.model(bits); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); return m;
    };
    const cracked = seg => {
      const [x1, y1, x2, y2] = seg, len = Math.hypot(x2 - x1, y2 - y1), n = Math.round(len / 0.42), bits = [];
      for (let i = 0; i < n; i++) bits.push(p(S.box(len / n - 0.04, 0.34, 1.3, 0.05), i % 2 ? 0xc96f4a : 0xb35f3e, [(i + 0.5) * len / n - len / 2, (i % 2 - 0.5) * 0.06, 0], [0, 0, (rand() - 0.5) * 0.12]), p(S.box(0.04, 0.2, 1.34, 0.01), 0x3a1a14, [(i + 0.3) * len / n - len / 2, 0.05, 0], [0, 0, 0.6]));
      const m = G.model(bits); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); return m;
    };
    const bombGeo = () => [p(S.ball(0.31, 18), M(0x2f3347)), p(S.tube(0.1, 0.11, 0.12), M(0x8b90a6), [0, 0.32, 0]), p(S.pill(0.022, 0.12), 0xe8d8b0, [0.04, 0.44, 0], [0, 0, -0.5]), p(S.ball(0.055, 8), 0xff7a1a, [0.09, 0.52, 0]), p(S.box(0.2, 0.05, 0.02, 0.005), 0xffffff, [0, 0.03, 0.31])];

    // ----- one room -----
    const build = ({ room, flip }, index) => {
      const sim = new G.PinSim(room), m = flip ? -1 : 1, ox = index * STEP;
      const g = new T.Group(); g.position.x = ox; scene.add(g);
      const f = s => [s[0] * m, s[1], s[2] * m, s[3]];
      sim.walls.forEach(w => g.add(bar(f(w), G.PIN_WALL * 2, 1.5, D.wall)));
      const crumble = sim.crumble.map(c => { const k = cracked(f(c.seg)); g.add(k); return k; });
      for (const s of [-1, 1]) {
        g.add(G.model([p(S.tube(0.12, 0.07, 0.8), 0x6b4424, [s * 5.1, 7.6, -0.4], [0.3, 0, 0]), p(S.ring(0.14, 0.04), M(0x8b90a6), [s * 5.1, 7.95, -0.3], [1.57, 0, 0])]));
        [[0.24, 0.75, 0xff7a1a], [0.13, 0.45, 0xffe07a]].forEach(([r, h, c], k) => { const q = new T.Mesh(new T.ConeGeometry(r, h, 9), new T.MeshBasicMaterial({ color: c })); q.position.set(s * 5.1, 8.32 - k * 0.1, -0.28 + k * 0.14); g.add(q); flames.push(q); });
      }
      const pins = sim.pins.map((pin, i) => {
        const [x1, y1, x2, y2] = f(pin.seg), len = Math.hypot(x2 - x1, y2 - y1), q = new T.Group();
        const mat = new T.MeshStandardMaterial({ color: PIN_COLORS[i % 5], metalness: 0.45, roughness: 0.25, emissive: PIN_COLORS[i % 5], emissiveIntensity: 0.22 });
        const rod = G.mesh(S.pill(G.PIN_WALL * 0.95, len), mat); rod.rotation.z = -Math.PI / 2; rod.position.x = len / 2;
        const deep = rod.clone(); rod.position.z = 0.3; deep.position.z = -0.3;
        const ring = G.mesh(S.ring(0.34, 0.11), mat); ring.position.set(len + 0.42, 0, 0.95);
        const cross = G.mesh(S.pill(0.11, 0.6), mat); cross.rotation.x = Math.PI / 2; cross.position.set(len + 0.02, 0, 0.6);
        q.add(rod, deep, ring, cross); q.position.set(x1, y1, 0); q.rotation.z = Math.atan2(y2 - y1, x2 - x1); g.add(q);
        const dir = new T.Vector3((x2 - x1) / len, (y2 - y1) / len, 0);
        return { g: q, ring, dir, out: 0, pin, a: [ox + x1, y1], b: [ox + x2 + dir.x * 0.42, y2 + dir.y * 0.42] };
      });
      const king = G.char('king'); g.add(king);
      const mobs = sim.mobs.map(q => { const c = G.char(q.type === 'ogre' ? 'ogre' : 'goblin'); g.add(c); return c; });
      const bombs = sim.bombs.map(() => { const c = G.model(bombGeo()); g.add(c); return c; });
      const goal = G.label('0/' + sim.need, { size: 0.85, color: '#ffe23d' }); g.add(goal);
      return { sim, m, ox, pins, king, mobs, bombs, crumble, goal, coinT: 0 };
    };
    const rooms = plan.map(build);
    let cur = rooms[startRoom], camX = cur.ox, acc = 0, time = 0, leave = 0;

    const fluids = {};
    for (const k in LOOK) { const [c, opt, s] = LOOK[k]; fluids[k] = G.crowd(new T.SphereGeometry(R * s, 12, 9), 900, G.mat(c, opt)); scene.add(fluids[k]); }
    fluids.water.castShadow = false;

    const handle = (q, e) => {
      const at = new T.Vector3(q.ox + e.x * q.m, e.y, 0.5);
      if (e.type === 'steam') { fx.add(at, 0xe8f2ff, 3, { speed: 1.5, gravity: -5, size: 0.2, life: 0.8 }); G.sfx('sizzle', 0.1); }
      if (e.type === 'burn') fx.add(at, 0x3a3440, 2, { speed: 1.5, gravity: -4 });
      if (e.type === 'coin') { fx.add(at, 0xffe23d, 2, { speed: 2.5, size: 0.1 }); G.sfx('coin', 0.07); q.coinT = 0.15; }
      if (e.type === 'boom') { fx.add(at, 0xff7a1a, 40, { speed: 9, size: 0.3 }); fx.add(at, 0xffe07a, 20, { speed: 6, size: 0.24 }); G.sfx('boom'); G.pop('BOOM', at, cam, 'cash'); }
      if (e.type === 'dud') { fx.add(at, 0xe8f2ff, 14, { speed: 2, gravity: -4, size: 0.2 }); G.sfx('sizzle'); G.pop('SOGGY', at, cam, 'bad'); }
      if (e.type === 'crumble') fx.add(at, 0xc96f4a, 50, { speed: 7, size: 0.28 });
      if (e.type === 'mobdead') { fx.add(at, 0x6cc23a, 30, { speed: 5, size: 0.2 }); G.sfx('hit'); G.pop('ROASTED', at, cam, 'good'); }
      if (e.type === 'kingdead') { fx.add(at, 0xb3202e, 40, { speed: 6, size: 0.2 }); G.sfx('boom'); G.pop('OH NO', at, cam, 'bad'); }
    };
    const draw = (q, dt) => {
      const { sim, m } = q, won = sim.result === 'win';
      q.pins.forEach(k => {
        if (k.pin.pulled) { k.out += dt * (6 + k.out * 9); k.g.position.addScaledVector(k.dir, dt * (6 + k.out * 5)); k.g.visible = k.out < 9; }
        else k.ring.scale.setScalar(1 + (q === cur ? Math.sin(time * 4) * 0.07 : 0));
      });
      sim.crumble.forEach((c, i) => { q.crumble[i].visible = !c.broken; });
      q.coinT -= dt;
      const scared = sim.parts.some(k => k.type === 'lava') || sim.mobs.some(k => k.alive);
      q.king.visible = q.goal.visible = sim.king.alive;
      q.king.position.set(sim.king.x * m, sim.king.y - 0.46 + (won ? Math.abs(Math.sin(time * 9)) * 0.4 : 0), 0);
      q.king.rotation.z = scared && !won ? Math.sin(time * 32) * 0.035 : 0; q.king.scale.setScalar(q.coinT > 0 ? 1.1 : 1);
      sim.mobs.forEach((k, i) => {
        const c = q.mobs[i]; c.visible = k.alive; c.position.set(k.x * m, k.y - k.r - 0.01 + Math.abs(Math.sin(time * (k.walk ? 14 : 4))) * 0.06, 0); c.walk(k.walk !== 0);
        c.rotation.y = G.lerp(c.rotation.y, k.walk ? k.walk * m * 1.1 : 0, G.ease(10, dt));
      });
      sim.bombs.forEach((k, i) => { q.bombs[i].visible = k.alive; q.bombs[i].position.set(k.x * m, k.y, 0.1); });
      q.goal.position.set(sim.king.x * m, sim.king.y + 1.35, 1); q.goal.set(sim.got + '/' + sim.need);
    };

    const update = dt => {
      time += dt; acc = Math.min(acc + dt, 0.05);
      while (acc >= G.PIN_DT) { cur.sim.step(); acc -= G.PIN_DT; }
      cur.sim.events.splice(0).forEach(e => handle(cur, e));
      const res = cur.sim.result;
      if (res && !st.done) {
        const next = rooms[st.stage + 1];
        if (res === 'win' && next) {
          if (!leave) { G.sfx('good'); G.pop('ROOM CLEAR', new T.Vector3(cur.ox, 6.5, 1), cam, 'good'); st.bonus += 15; }
          if ((leave += dt) > 1.1) { leave = 0; st.stage++; cur = next; st.tip = cur.sim.tip; }
        } else { st.done = res; st.reason = cur.sim.reason; }
      }
      const count = { water: 0, lava: 0, gold: 0, ash: 0 };
      for (const q of rooms) {
        if (Math.abs(q.ox - camX) > STEP * 1.2) continue;
        draw(q, dt);
        for (const k of q.sim.parts) { if (count[k.type] >= 900) continue; o.position.set(q.ox + k.x * q.m, k.y, k.z); o.updateMatrix(); fluids[k.type].setMatrixAt(count[k.type]++, o.matrix); }
      }
      for (const k in fluids) { fluids[k].count = count[k]; fluids[k].instanceMatrix.needsUpdate = true; }
      fluids.lava.material.emissiveIntensity = 0.8 + Math.sin(time * 5) * 0.2;
      flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(time * 13 + i * 2) * 0.18, 1));
      if (Math.abs(cur.ox - camX) > 0.002) { camX = G.lerp(camX, cur.ox, G.ease(4, dt)); view(); }
      fx.update(dt);
    };
    const view = () => {
      G.fit(cam, new T.Vector3(camX, 5.3, 0), 9.8, 11.6, new T.Vector3(0, 0.06, 1), 0.13, 0.09);
      lights.forEach((l, i) => l.position.set(camX + (i ? 5.1 : -5.1), 8.3, 1.2)); scene.sun.position.set(camX - 6, 14, 9); scene.sun.target.position.set(camX, 3, 0);
    };

    // nearest pin to the finger, measured in screen pixels
    const v = new T.Vector3();
    const px = (x, y) => { v.set(x, y, 0.6).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
    const find = e => {
      let best = -1, bd = 42;
      cur.pins.forEach((q, i) => {
        if (q.pin.pulled) return;
        const a = px(...q.a), b = px(...q.b), dx = b[0] - a[0], dy = b[1] - a[1];
        const t = G.clamp(((e.clientX - a[0]) * dx + (e.clientY - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
        const d = Math.hypot(a[0] + dx * t - e.clientX, a[1] + dy * t - e.clientY) - (t > 0.9 ? 12 : 0);
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    };
    const still = () => Math.abs(cur.ox - camX) < 0.5;
    return {
      scene, cam, st, rooms, update, resize: view, hint: cur.sim.tip,
      get sim() { return cur.sim; },
      pinAt: i => px(...cur.pins[i].b),
      status: () => `Room ${st.stage + 1}/${rooms.length}`,
      down(e) { const i = still() ? find(e) : -1; if (i >= 0 && cur.sim.pull(i)) G.sfx('pin'); },
      move(e) { G.renderer.domElement.style.cursor = e.pointerType === 'mouse' && find(e) >= 0 ? 'pointer' : ''; },
      up() {},
    };
  };
})();
