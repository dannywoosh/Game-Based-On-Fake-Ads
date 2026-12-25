// DRAW TO SAVE: draws the scenes simulated in draw-sim.js. One line, one king, many bees.
(function () {
  const T = THREE, S = G.shape, p = G.part, STEP = 17;
  const LANDS = [
    { sky: 0x8fdcff, hill: [0x6cc4e8, 0x59b4dc], grass: 0x6fd04a, dirt: 0xb0764a, leaf: 0x3fae4e },
    { sky: 0xffcf94, hill: [0xf0a070, 0xe48c60], grass: 0xf0c850, dirt: 0xa8623c, leaf: 0xd8783a },
    { sky: 0xc6b8ff, hill: [0xa48ee8, 0x927ad8], grass: 0x7ad0a8, dirt: 0x7a5a9a, leaf: 0x4aa08c },
    { sky: 0xd2ecff, hill: [0xb4d2f0, 0xa0c2e6], grass: 0xf6faff, dirt: 0x8090b8, leaf: 0x5aa0a0 },
  ];
  G.modes.draw = (level, startRoom = 0) => {
    const L = LANDS[Math.floor((level - 1) / 2) % 4], plan = G.drawLevel(level), rand = G.rng(level * 91 + 4);
    const scene = G.makeScene(L.sky, 11), cam = new T.PerspectiveCamera(32, 1, 0.1, 120), fx = G.bursts(scene), o = new T.Object3D();
    const st = { done: null, reason: '', bonus: 0, stage: startRoom };
    const land = [], X1 = plan.length * STEP;
    for (let i = 0; i < X1 / 4 + 10; i++) land.push(p(S.ball(5, 14), L.hill[i % 2], [-20 + i * 5 + rand() * 2, -3 + rand() * 3, -13 - (i % 2) * 4], [0, 0, 0], [1.25, 0.7 + rand() * 0.35, 0.4]));
    for (let i = 0; i < X1 / 5 + 8; i++) { const x = -20 + i * 6 + rand() * 3, y = 8 + rand() * 4.5; for (const [a, b, r] of [[0, 0, 0.8], [0.9, -0.1, 0.6], [-0.9, -0.1, 0.55]]) land.push(p(S.ball(r, 12), 0xffffff, [x + a, y + b, -9], [0, 0, 0], [1.1, 0.8, 0.5])); }
    const back = G.model(land); back.castShadow = back.receiveShadow = false; scene.add(back);

    const bar = ([x1, y1, x2, y2]) => {
      const len = Math.hypot(x2 - x1, y2 - y1) + 0.24, up = Math.abs(x2 - x1) < 0.1, bits = [p(S.box(len, 0.24, 1.7, 0.08), up ? L.dirt : L.grass)];
      if (!up) { bits.push(p(S.box(len - 0.1, 0.5, 1.5, 0.1), L.dirt, [0, -0.32, 0])); for (let x = -len / 2 + 0.3; x < len / 2 - 0.2; x += 0.42) bits.push(p(S.cone(0.17, 0.32, 5), L.grass, [x, -0.2, 0.8], [Math.PI, 0, 0], [1.2, 1, 0.5])); }
      const m = G.model(bits); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); return m;
    };
    const build = ({ scene: n, lap }, index) => {
      const sim = new G.DrawSim(n, lap), m = lap % 2 ? -1 : 1, ox = index * STEP, g = new T.Group(); g.position.x = ox; scene.add(g);
      sim.segs.forEach(s => g.add(bar([s[0] * m, s[1], s[2] * m, s[3]])));
      for (const [a, b, y] of sim.spikes) { const bits = [p(S.box(b - a, 0.3, 1.7, 0.05), G.metal(0x6a7088), [0, y - 0.75, 0])]; for (let x = a + 0.3; x < b; x += 0.5) for (const z of [-0.4, 0.35]) bits.push(p(S.cone(0.2, 0.75, 8), G.metal(0xdce4f2), [x, y - 0.25, z])); g.add(G.model(bits)); }
      const lava = sim.lava.map(([a, b, y]) => { const q = new T.Mesh(new T.BoxGeometry(b - a, 1.4, 1.7), G.mat(0xff5a14, { emissive: 0xff3a00, emissiveIntensity: 0.9 })); q.position.y = y - 0.7; g.add(q);
        const crust = [p(S.raw(b - a, 0.08, 1.72), 0xffc24a, [0, y, 0])]; for (let x = a + 0.4; x < b; x += 0.7) crust.push(p(S.ball(0.1 + rand() * 0.16, 10), rand() < 0.5 ? 0xffd86a : 0xff8a2a, [x + rand() * 0.3, y, 0.5 + rand() * 0.3]), p(S.rock(0.2), 0x6a2420, [x, y - 0.5 - rand() * 0.5, 0.82], [0, 0, 0], [1.4, 0.7, 0.3])); g.add(G.model(crust)); return q; });
      sim.def.bees.forEach(([x, y]) => { const h = G.char('hive'); h.position.set(x * m, y, -0.9); h.scale.setScalar(1.15); g.add(h); });
      const marks = sim.rocks.filter((r, i, a) => a.findIndex(q => Math.abs(q.x - r.x) < 0.5) === i).map(r => { const l = G.label('!', { size: 1.1, color: '#ff5a66' }); l.position.set(r.x * m, 10.4, 1); g.add(l); return l; });
      const king = G.char('king'); g.add(king);
      const rocks = sim.rocks.map(() => { const q = G.mesh(G.bake([p(S.rock(0.42), 0x7d7890), p(S.rock(0.25), 0x9a94b0, [0.12, 0.16, 0.16])])); g.add(q); return q; });
      return { sim, m, ox, king, rocks, marks, lava, seed: [n, lap] };
    };
    const rooms = plan.map(build);
    let cur = rooms[startRoom], camX = cur.ox, acc = 0, time = 0, leave = 0, pen = null, used = 0;
    const ink = G.crowd(new T.SphereGeometry(0.12, 12, 9), 700, G.mat(0x2a2140, { roughness: 0.35 })); scene.add(ink);
    const bees = G.crowd(G.crowdGeo('bee'), 60); scene.add(bees);
    const place = (mesh, i, x, y, z) => { o.position.set(x, y, z); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); };

    const view = () => {
      G.fit(cam, new T.Vector3(camX, 5.4, 0), 9.8, 11.4, new T.Vector3(0, 0.05, 1), 0.13, 0.05);
      scene.sun.position.set(camX - 6, 16, 10); scene.sun.target.position.set(camX, 3, 0);
    };
    const update = dt => {
      time += dt; acc = Math.min(acc + dt, 0.05);
      while (acc >= G.DRAW_DT) { cur.sim.step(); acc -= G.DRAW_DT; }
      const { sim, m, ox } = cur;
      for (const e of sim.events.splice(0)) { const at = new T.Vector3(ox + e.x * m, e.y, 0.5); fx.add(at, 0xb3202e, 40, { speed: 6, size: 0.2 }); G.sfx('boom'); G.pop('OH NO', at, cam, 'bad'); }
      if (sim.started && !sim.result && sim.bees.length) G.sfx('buzz', 0.2);
      if (sim.result && !st.done) {
        const next = rooms[st.stage + 1];
        if (sim.result === 'win') {
          if (!leave) { const left = Math.max(0, Math.round((1 - used / sim.ink) * 20)); st.bonus += left; G.sfx('good'); G.pop(next ? 'SAVED' : 'SAVED!', new T.Vector3(ox, 7, 1), cam, 'good'); if (left) G.pop(`+${left} for spare ink`, new T.Vector3(ox, 5.8, 1), cam, 'cash'); }
          if ((leave += dt) > 1.1) { if (next) { leave = 0; used = 0; st.stage++; cur = next; st.tip = cur.sim.tip; } else st.done = 'win'; }
        } else { st.done = 'lose'; st.reason = sim.reason; }
      }
      let nb = 0, ni = 0;
      for (const q of rooms) {
        if (Math.abs(q.ox - camX) > STEP * 1.2) continue;
        const { sim: s, m: f } = q, won = s.result === 'win', scared = q === cur && s.started && !won;
        q.king.visible = s.king.alive; q.king.position.set(s.king.x * f, s.king.y - 0.46 + (won ? Math.abs(Math.sin(time * 9)) * 0.25 : 0), 0); q.king.rotation.z = scared ? Math.sin(time * 34) * 0.05 : 0;
        s.rocks.forEach((r, i) => { q.rocks[i].visible = r.live; q.rocks[i].position.set(r.x * f, r.y, 0); q.rocks[i].rotation.z = -r.x * 2 * f; });
        q.marks.forEach(l => { l.visible = !s.started || s.rocks.some(r => !r.live); l.scale.y = 1.1 + Math.sin(time * 7) * 0.12; });
        q.lava.forEach(l => { l.material.emissiveIntensity = 0.8 + Math.sin(time * 5) * 0.2; });
        s.bees.forEach((b, i) => {
          const calm = !s.started, a = time * 3 + i * 1.9;
          o.rotation.set(0, calm ? a : Math.atan2(b.vx * f, 1.2), Math.sin(time * 40 + i) * 0.12); o.scale.setScalar(1.15);
          place(bees, nb++, q.ox + (b.x + (calm ? Math.cos(a) * 0.35 : 0)) * f, b.y + (calm ? Math.sin(a * 1.3) * 0.3 : 0), 0.25);
        });
        o.rotation.set(0, 0, 0); o.scale.setScalar(1);
        s.line.forEach((k, i) => { for (let j = 0; j < 3 && ni < 700; j++) { const b = s.line[i + 1] || k; place(ink, ni++, q.ox + G.lerp(k.x, b.x, j / 3) * f, G.lerp(k.y, b.y, j / 3), 0); } });
      }
      if (pen) for (let i = 1; i < pen.length; i++) { const a = pen[i - 1], b = pen[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.055); for (let j = 0; j < n && ni < 700; j++) place(ink, ni++, ox + G.lerp(a[0], b[0], j / n) * m, G.lerp(a[1], b[1], j / n), 0); }
      ink.count = ni; bees.count = nb; ink.instanceMatrix.needsUpdate = bees.instanceMatrix.needsUpdate = true;
      if (Math.abs(cur.ox - camX) > 0.002) { camX = G.lerp(camX, cur.ox, G.ease(4, dt)); view(); }
      fx.update(dt);
    };

    const ray = new T.Raycaster(), nd = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), at = new T.Vector3();
    const world = e => { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(nd, cam); return ray.ray.intersectPlane(plane, at) ? [G.clamp((at.x - cur.ox) * cur.m, -4.6, 4.6), G.clamp(at.y, 0.3, 11)] : null; };
    // Follow the finger as far as the ink and the scenery allow.
    const trace = q => {
      if (!q) return; if (!pen.length) { if (cur.sim.canDraw(q, q)) pen.push(q); return; }
      const a = pen[pen.length - 1], d = Math.hypot(q[0] - a[0], q[1] - a[1]); if (d < 0.08) return;
      const k = Math.min(1, (cur.sim.ink - used) / d), b = [G.lerp(a[0], q[0], k), G.lerp(a[1], q[1], k)];
      if (k <= 0 || !cur.sim.canDraw(a, b)) return;
      pen.push(b); used += d * k; G.sfx('draw', 0.06);
    };
    const v = new T.Vector3();
    return {
      scene, cam, st, rooms, update, resize: view, hint: cur.sim.tip,
      get sim() { return cur.sim; }, get seed() { return cur.seed; },
      screen: (x, y) => { v.set(cur.ox + x * cur.m, y, 0).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
      status: () => (rooms.length > 1 ? `Scene ${st.stage + 1}/${rooms.length} · ` : '') + (cur.sim.started ? `Hold on ${Math.max(0, Math.ceil(G.DRAW_TIME - cur.sim.time))}` : `Ink ${Math.round((1 - used / cur.sim.ink) * 100)}%`),
      down(e) { if (cur.sim.started || Math.abs(cur.ox - camX) > 0.5) return; pen = []; used = 0; trace(world(e)); },
      move(e) { if (pen) trace(world(e)); },
      up() { if (!pen) return; const s = pen; pen = null; if (used < 0.4) { used = 0; return; } cur.sim.start(s); G.sfx('pin'); },
    };
  };
})();
