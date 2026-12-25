// PULL THE PIN: draws the simulation from pins-sim.js.
(function () {
  const T = THREE, S = G.shape, p = G.part, R = G.PIN_R;
  const LOOK = {
    water: [0x35b4ff, { roughness: 0.15, transparent: true, opacity: 0.9 }, 1.35],
    lava: [0xff5a14, { emissive: 0xff3a00, emissiveIntensity: 0.9 }, 1.35],
    gold: [0xffc928, { emissive: 0x8a5200, emissiveIntensity: 0.6, roughness: 0.25 }, 1.05],
    ash: [0x4a4450, {}, 1],
  };
  const PIN_COLORS = [0xffd21f, 0xff4fa0, 0x3ddc6a, 0x43b6ff, 0xff8a2a];

  G.modes.pins = level => {
    const sim = new G.PinSim(level);
    const scene = G.makeScene(0x33244f, 11);
    const cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
    const fx = G.bursts(scene);
    const st = { done: null, reason: '' };
    const o = new T.Object3D();

    // dungeon wall: rows of bricks
    const bricks = [p(S.raw(60, 60, 0.3), 0x3c2c5c, [0, 5, -1.05])];
    const shades = [0x4e3b75, 0x57427f, 0x483569, 0x5d4888];
    const rand = G.rng(level);
    for (let y = -1.4, r = 0; y < 12.6; y += 0.72, r++)
      for (let x = -7.6 + (r % 2) * 0.7; x < 7.6; x += 1.4)
        bricks.push(p(S.raw(1.32, 0.64, 0.2), shades[Math.floor(rand() * 4)], [x, y, -0.85 + rand() * 0.05]));
    const back = G.model(bricks); back.castShadow = false; scene.add(back);
    const torch = x => { const l = new T.PointLight(0xff9a3c, 26, 11); l.position.set(x, 8.3, 1.2); scene.add(l);
      scene.add(G.model([p(S.tube(0.1, 0.06, 0.8), 0x6b4424, [x, 7.6, -0.4], [0.3, 0, 0])]));
      const f = G.mesh(new T.ConeGeometry(0.2, 0.6, 8), new T.MeshBasicMaterial({ color: 0xffb02e })); f.position.set(x, 8.25, -0.28); scene.add(f); return f; };
    const flames = [torch(-5.1), torch(5.1)];

    const bar = ([x1, y1, x2, y2], thick, depth, color) => {
      const m = G.mesh(S.box(Math.hypot(x2 - x1, y2 - y1) + thick, thick, depth, 0.05), G.mat(color));
      m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); return m;
    };
    sim.walls.forEach(w => scene.add(bar(w, G.PIN_WALL * 2, 1.5, 0xd9cdf0)));

    const pins = sim.pins.map((pin, i) => {
      const [x1, y1, x2, y2] = pin.seg, len = Math.hypot(x2 - x1, y2 - y1), g = new T.Group();
      const mat = G.mat(PIN_COLORS[i % 5], { roughness: 0.25, emissive: PIN_COLORS[i % 5], emissiveIntensity: 0.18 });
      const rod = G.mesh(S.pill(G.PIN_WALL * 0.95, len), mat); rod.rotation.z = -Math.PI / 2; rod.position.x = len / 2;
      const deep = rod.clone(); rod.position.z = 0.3; deep.position.z = -0.3;
      const ring = G.mesh(S.ring(0.34, 0.11), mat); ring.position.set(len + 0.42, 0, 0.95);
      const cross = G.mesh(S.pill(0.11, 0.6), mat); cross.rotation.x = Math.PI / 2; cross.position.set(len + 0.02, 0, 0.6);
      g.add(rod, deep, ring, cross); g.position.set(x1, y1, 0); g.rotation.z = Math.atan2(y2 - y1, x2 - x1); scene.add(g);
      return { g, ring, dir: new T.Vector3((x2 - x1) / len, (y2 - y1) / len, 0), out: 0, pin, end: [x2 + (x2 - x1) / len * 0.42, y2 + (y2 - y1) / len * 0.42] };
    });

    const fluids = {};
    for (const k in LOOK) { const [c, opt, s] = LOOK[k]; fluids[k] = G.crowd(new T.SphereGeometry(R * s, 10, 8), 260, G.mat(c, opt)); scene.add(fluids[k]); }
    fluids.water.castShadow = false;

    const king = G.char('king'); scene.add(king);
    const mobs = sim.mobs.map(() => { const m = G.char('goblin'); scene.add(m); return m; });
    const goal = G.label('0/' + sim.need, { size: 0.85, color: '#ffe23d' }); scene.add(goal);
    let acc = 0, time = 0, coinT = 0;

    const pos = (x, y, z = 0.5) => new T.Vector3(x, y, z);
    const update = dt => {
      time += dt; acc = Math.min(acc + dt, 0.05);
      while (acc >= G.PIN_DT) { sim.step(); acc -= G.PIN_DT; }
      for (const e of sim.events.splice(0)) {
        const at = pos(e.x, e.y);
        if (e.type === 'steam') { fx.add(at, 0xe8f2ff, 3, { speed: 1.5, gravity: -5, size: 0.2, life: 0.8 }); G.sfx('sizzle', 0.1); }
        if (e.type === 'burn') fx.add(at, 0x3a3440, 2, { speed: 1.5, gravity: -4 });
        if (e.type === 'coin') { fx.add(at, 0xffe23d, 2, { speed: 2.5, size: 0.1 }); G.sfx('coin', 0.07); coinT = 0.15; }
        if (e.type === 'mobdead') { fx.add(at, 0x6cc23a, 30, { speed: 5, size: 0.2 }); G.sfx('hit'); G.pop('ROASTED', at, cam, 'good'); }
        if (e.type === 'kingdead') { fx.add(at, 0xb3202e, 40, { speed: 6, size: 0.2 }); G.sfx('boom'); G.pop('OH NO', at, cam, 'bad'); }
      }
      if (sim.result && !st.done) { st.done = sim.result; st.reason = sim.reason; }

      const count = { water: 0, lava: 0, gold: 0, ash: 0 };
      for (const q of sim.parts) {
        const m = fluids[q.type]; if (count[q.type] >= 260) continue;
        o.position.set(q.x, q.y, q.z); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(count[q.type]++, o.matrix);
      }
      for (const k in fluids) { fluids[k].count = count[k]; fluids[k].instanceMatrix.needsUpdate = true; }
      fluids.lava.material.emissiveIntensity = 0.8 + Math.sin(time * 5) * 0.2;

      pins.forEach(q => {
        if (q.pin.pulled) { q.out += dt * (6 + q.out * 9); q.g.position.addScaledVector(q.dir, dt * (6 + q.out * 5)); q.g.visible = q.out < 14; }
        else q.ring.scale.setScalar(1 + Math.sin(time * 4) * 0.07);
      });

      coinT -= dt;
      const scared = sim.parts.some(q => q.type === 'lava') || sim.mobs.some(m => m.alive);
      king.visible = sim.king.alive;
      king.position.set(sim.king.x, sim.king.y - 0.46 + (st.done === 'win' ? Math.abs(Math.sin(time * 9)) * 0.4 : 0), 0);
      king.rotation.z = scared && !st.done ? Math.sin(time * 32) * 0.035 : 0; king.scale.setScalar(coinT > 0 ? 1.1 : 1);
      sim.mobs.forEach((m, i) => {
        mobs[i].visible = m.alive; mobs[i].position.set(m.x, m.y - 0.46 + Math.abs(Math.sin(time * (m.walk ? 14 : 4))) * 0.07, 0);
        mobs[i].rotation.y = G.lerp(mobs[i].rotation.y, m.walk ? m.walk * 1.1 : 0, G.ease(10, dt));
      });
      goal.visible = sim.king.alive; goal.position.set(sim.king.x, sim.king.y + 1.25, 1); goal.set(sim.got + '/' + sim.need);
      flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(time * 13 + i * 2) * 0.18, 1));
      fx.update(dt);
    };

    // nearest pin to the finger, measured in screen pixels
    const v = new T.Vector3();
    const px = (x, y) => { v.set(x, y, 0.6).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
    const find = e => {
      let best = -1, bd = 42;
      pins.forEach((q, i) => {
        if (q.pin.pulled) return;
        const a = px(q.pin.seg[0], q.pin.seg[1]), b = px(...q.end), dx = b[0] - a[0], dy = b[1] - a[1];
        const t = G.clamp(((e.clientX - a[0]) * dx + (e.clientY - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
        const d = Math.hypot(a[0] + dx * t - e.clientX, a[1] + dy * t - e.clientY) - (t > 0.9 ? 12 : 0);
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    };
    return {
      scene, cam, st, sim, update, hint: sim.tip,
      pinAt: i => px(...pins[i].end),
      status: () => (sim.mobs.some(m => m.alive) ? 'Roast the goblin' : 'Feed him gold'),
      resize() { G.fit(cam, new T.Vector3(0, 5.3, 0), 9.8, 11.6, new T.Vector3(0, 0.06, 1), 0.13, 0.09); },
      down(e) { const i = find(e); if (i >= 0 && sim.pull(i)) { G.sfx('pin'); pins[i].ring.scale.setScalar(1.3); } },
      move(e) { G.renderer.domElement.style.cursor = e.pointerType === 'mouse' && find(e) >= 0 ? 'pointer' : ''; },
      up() {},
    };
  };
})();
