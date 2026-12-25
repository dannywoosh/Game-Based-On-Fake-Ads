// HUNGRY HOLE: draws the city simulated in hole-sim.js, then spits it at a boss.
(function () {
  const T = THREE, S = G.shape, p = G.part, M = G.metal;
  const TOWNS = [
    { sky: 0xa6e3ff, grass: 0x86d45a, block: 0xe4dccb, leaf: [0x3fae4e, 0x62c860], walls: [0xffe2a8, 0xffb8a0, 0xb8dcff], roofs: [0xe2513f, 0x3f7fd0, 0x8a4fc4] },
    { sky: 0xffc9a0, grass: 0xe8b860, block: 0xf4dcb0, leaf: [0xc8702a, 0xe89a3a], walls: [0xfff0d8, 0xf8d0a0, 0xe8b890], roofs: [0x2f9a8a, 0xc4503a, 0x9a6a3a] },
    { sky: 0xd8ecff, grass: 0xcfdcf0, block: 0xa4b4d4, leaf: [0x3f8f88, 0xe8f4ff], walls: [0xffd8d8, 0xd8e8ff, 0xfff2c8], roofs: [0xffffff, 0xf0f6ff, 0xe4eefc] },
    { sky: 0x352c70, grass: 0x4a4a8a, block: 0x6a62a8, leaf: [0xff5fb0, 0xb45fff], walls: [0x3a3f7a, 0x5a3a7a, 0x2f5a7a], roofs: [0xff4fa0, 0x3de0d0, 0xffd21f] },
  ];
  const BOSSES = [['boss', 1.5], ['golem', 1.55], ['dragon', 2.1], ['demon', 2.2]];

  G.modes.hole = level => {
    const C = TOWNS[Math.floor((level - 1) / 2) % 4], sim = G.holeLevel(level, G.rng), { me, rival } = sim, { BLOCK, ROAD, PITCH } = G.HOLE_CITY;
    const scene = G.makeScene(C.sky, 17, [45, 120]), cam = new T.PerspectiveCamera(34, 1, 0.1, 200), fx = G.bursts(scene), o = new T.Object3D(); o.rotation.order = 'YXZ';
    const st = { done: null, reason: '', bonus: 0 }, v3 = (x, y, z) => new T.Vector3(x, y, z);

    // ----- ground, with the holes cut out in the shader -----
    const holes = { value: [v3(0, 0, 0), v3(0, 0, 0)] }, cut = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    cut.onBeforeCompile = sh => {
      sh.uniforms.holes = holes;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlat = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlat; uniform vec3 holes[2];').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor (int i = 0; i < 2; i++) if (distance(vFlat, holes[i].xy) < holes[i].z) discard;');
    };
    const W = sim.w, H = sim.h, FAR = -H - 11, g = [p(S.raw(W * 2 + 90, 0.02, H * 2 + 110), C.grass, [0, -0.04, -10]), p(S.raw(W * 2 + 0.6, 0.02, H * 2 + 0.6), 0x605e78, [0, -0.02, 0]), p(S.tube(6.5, 6.5, 0.02, 40), 0x605e78, [0, -0.015, FAR]), p(S.raw(5, 0.02, 12), 0x605e78, [0, -0.018, -H - 5])];
    for (let i = 0; i < sim.nx; i++) for (let j = 0; j < sim.nz; j++) { const x = -W + ROAD + BLOCK / 2 + i * PITCH, z = -H + ROAD + BLOCK / 2 + j * PITCH; g.push(p(S.raw(BLOCK + 0.5, 0.02, BLOCK + 0.5), C.block, [x, -0.01, z]), p(S.raw(BLOCK - 0.6, 0.02, BLOCK - 0.6), C.grass, [x, 0, z])); }
    for (let i = 0; i <= sim.nx; i++) for (let z = -H + 0.8; z < H; z += 1.7) g.push(p(S.raw(0.12, 0.02, 0.8), 0xf4f0ff, [-W + ROAD / 2 + i * PITCH, -0.005, z]));
    const ground = G.mesh(G.bake(g), cut); ground.castShadow = false; scene.add(ground);
    // hills and trees outside the city, so the edge is not a void
    const rand = G.rng(level * 7 + 1), out = [], tree = [p(S.tube(0.13, 0.18, 0.9, 7), 0x8a5a32, [0, 0.4, 0]), p(S.cone(0.75, 1.3, 8), C.leaf[0], [0, 1.35, 0]), p(S.cone(0.55, 1, 8), C.leaf[1], [0, 2, 0])];
    for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = s * (W + 3 + rand() * 9), z = -H - 14 + rand() * (H * 2 + 18), k = 1.2 + rand(); out.push(p(S.tube(0.13, 0.18, 0.9, 7), 0x8a5a32, [x, 0.4 * k, z], [0, 0, 0], k), p(S.cone(0.75, 1.3, 8), C.leaf[0], [x, 1.35 * k, z], [0, 0, 0], k), p(S.cone(0.55, 1, 8), C.leaf[1], [x, 2 * k, z], [0, 0, 0], k)); }
    for (let i = 0; i < 9; i++) out.push(p(S.cone(9, 10 + rand() * 8, 6), i % 2 ? C.leaf[0] : C.block, [-48 + i * 12, 3, FAR - 26], [0, rand() * 3, 0]));
    scene.add(G.model(out));
    const pit = (rim, inside) => {
      const q = new T.Group(), wall = new T.Mesh(new T.CylinderGeometry(1, 0.8, 1, 40, 1, true), new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false })), floor = new T.Mesh(new T.CircleGeometry(0.82, 32), new T.MeshBasicMaterial({ color: 0x0c0816, fog: false }));
      const top = new T.Color(inside), low = new T.Color(0x0c0816), P = wall.geometry.attributes.position, col = [], c = new T.Color(); for (let i = 0; i < P.count; i++) { c.copy(low).lerp(top, P.getY(i) + 0.5); col.push(c.r, c.g, c.b); } wall.geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      wall.position.y = -0.5; floor.rotation.x = -Math.PI / 2; floor.position.y = -0.98;
      const ring = new T.Mesh(new T.TorusGeometry(1.02, 0.05, 8, 48), new T.MeshBasicMaterial({ color: rim, fog: false })); ring.rotation.x = Math.PI / 2;
      q.add(wall, floor, ring); scene.add(q); return q;
    };
    const mine = pit(0xffffff, 0x8a68e0), theirs = rival ? pit(0xff3f55, 0xd84a5a) : null;

    // ----- models for everything edible -----
    const win = (x, y, z, w = 0.4, h = 0.5) => p(S.raw(w, h, 0.06), level % 8 > 5 ? 0xffe98a : 0x4a6a9a, [x, y, z]);
    const house = i => G.bake([p(S.raw(2.5, 1.5, 2.3), C.walls[i], [0, 0.75, 0]), p(S.cone(2.05, 1.3, 4), C.roofs[i], [0, 2.12, 0], [0, Math.PI / 4, 0], [1, 1, 0.94]), p(S.raw(0.5, 0.95, 0.08), 0x7a4a28, [0, 0.48, 1.16]), win(-0.8, 0.9, 1.15), win(0.8, 0.9, 1.15), p(S.raw(0.3, 0.8, 0.3), 0xa8604a, [0.7, 2.3, -0.3]), p(S.raw(0.8, 0.1, 0.4), 0xe8e2f0, [0, 0.05, 1.35])]);
    const shop = i => { const b = [p(S.raw(3, 2.2, 2.6), C.walls[(i + 1) % 3], [0, 1.1, 0]), p(S.raw(3.15, 0.25, 2.75), 0xffffff, [0, 2.3, 0]), p(S.raw(2.2, 1, 0.08), 0x6ab4e8, [-0.2, 0.75, 1.3]), p(S.raw(0.55, 1.15, 0.1), 0x7a4a28, [1.15, 0.58, 1.3]), p(S.raw(2.2, 0.5, 0.15), C.roofs[i], [0, 2.7, 1.1])]; for (let k = 0; k < 6; k++) b.push(p(S.raw(0.5, 0.08, 0.8), k % 2 ? 0xffffff : C.roofs[i], [-1.25 + k * 0.5, 1.5, 1.6], [0.45, 0, 0])); return G.bake(b); };
    const tower = i => { const b = [p(S.raw(3.6, 7, 3.4), C.walls[i], [0, 3.5, 0]), p(S.raw(3.8, 0.3, 3.6), 0xffffff, [0, 7.1, 0]), p(S.raw(1.2, 0.8, 1.2), 0xb8b4cc, [0.6, 7.6, 0]), p(S.tube(0.05, 0.05, 1.6, 6), M(0xc4cad8), [-0.9, 7.9, 0]), p(S.raw(1, 1.2, 0.1), 0x3a3a5a, [0, 0.6, 1.72])]; for (let y = 1.9; y < 6.8; y += 1.05) for (let x = -1.2; x <= 1.3; x += 0.8) b.push(win(x, y, 1.71, 0.5, 0.65), p(S.raw(0.06, 0.65, 0.5), 0x4a6a9a, [1.81, y, x])); return G.bake(b); };
    const stall = i => { const b = [p(S.raw(1.3, 0.55, 0.8), 0xa8703c, [0, 0.28, 0]), ...[-0.6, 0.6].map(x => p(S.raw(0.07, 1.4, 0.07), 0x7a4a28, [x, 0.7, 0.35]))]; for (let k = 0; k < 5; k++) b.push(p(S.raw(0.3, 0.07, 1.2), k % 2 ? 0xffffff : C.roofs[i], [-0.6 + k * 0.3, 1.45, 0.05], [0.25, 0, 0])); for (let k = 0; k < 6; k++) b.push(p(S.rock(0.13), [0xff4a3a, 0xff9a2a, 0x6cc23a][k % 3], [-0.5 + k * 0.2, 0.63, (k % 2) * 0.24])); return G.bake(b); };
    const cars = [0xff4a55, 0x2f8bff, 0xffc21a].map(c => G.vehicle('car', c).scale(1.25, 1.25, 1.25)), buses = [0xff8a2a, 0x3ccf6a, 0xff4a55].map(c => G.vehicle('bus', c).scale(1.25, 1.25, 1.25));
    const three = f => [0, 1, 2].map(f), one = b => [G.bake(b)];
    const GEO = {
      person: [G.crowdGeo('recruit')], cone: one([p(S.cone(0.16, 0.5, 10), 0xff7a1a, [0, 0.27, 0]), p(S.tube(0.105, 0.125, 0.1, 10), 0xffffff, [0, 0.27, 0]), p(S.raw(0.38, 0.05, 0.38), 0xff7a1a, [0, 0.03, 0])]),
      bush: one([p(S.ball(0.36, 10), C.leaf[0], [0, 0.26, 0]), p(S.ball(0.26, 10), C.leaf[1], [0.25, 0.22, 0.12]), ...[[0.05, 0.6, 0.1], [-0.2, 0.42, 0.24], [0.28, 0.44, 0.24]].map(q => p(S.rock(0.07), 0xff6fa8, q))]),
      bench: one([p(S.raw(1, 0.08, 0.35), 0xb8743c, [0, 0.36, 0]), p(S.raw(1, 0.3, 0.07), 0xb8743c, [0, 0.62, -0.18]), ...[-0.4, 0.4].map(x => p(S.raw(0.08, 0.36, 0.34), 0x3a3a4c, [x, 0.18, 0]))]),
      tree: [G.bake(tree)], stall: three(stall), house: three(house), shop: three(shop), tower: three(tower), car: cars, bus: buses,
      bomb: one([p(S.ball(0.42), M(0x2f3347), [0, 0.45, 0]), p(S.tube(0.12, 0.13, 0.16), M(0x8b90a6), [0, 0.88, 0]), p(S.rock(0.14), 0xff7a1a, [0.08, 1.08, 0]), p(S.box(0.3, 0.07, 0.03, 0.01), 0xff3344, [0, 0.5, 0.42])]),
      magnet: one([p(new T.TorusGeometry(0.32, 0.12, 10, 20, Math.PI), 0xff3344, [0, 0.55, 0], [0, 0, Math.PI]), ...[-0.32, 0.32].map(x => p(S.tube(0.12, 0.12, 0.3), 0xff3344, [x, 0.7, 0])), ...[-0.32, 0.32].map(x => p(S.tube(0.125, 0.125, 0.16), M(0xe4ecf8), [x, 0.9, 0]))]),
      clock: one([p(S.tube(0.42, 0.42, 0.16, 24), M(0xffc21a), [0, 0.6, 0], [1.57, 0, 0]), p(S.tube(0.35, 0.35, 0.18, 24), 0xffffff, [0, 0.6, 0], [1.57, 0, 0]), p(S.raw(0.05, 0.26, 0.03), 0x1c1420, [0, 0.7, 0.1]), p(S.raw(0.2, 0.05, 0.03), 0x1c1420, [0.08, 0.6, 0.1])]),
    };
    const groups = [];
    for (const type in GEO) GEO[type].forEach((geo, look) => { const list = sim.things.filter(t => t.type === type && (t.look || 0) % GEO[type].length === look); if (!list.length) { geo.dispose(); return; } const m = G.crowd(geo, list.length, type === 'person' ? G.paintRun : G.paint); m.count = list.length; scene.add(m); groups.push({ m, list, type }); });

    // ----- boss -----
    const [bossName, bossSize] = BOSSES[(level - 1) % 4], boss = G.char(bossName); boss.scale.setScalar(bossSize); boss.position.set(0, 0, FAR); scene.add(boss);
    const hp = G.label(sim.need, { size: 1.8, color: '#ffe23d' }); hp.position.set(0, 6.2, FAR); scene.add(hp);
    const shots = G.crowd(G.bake([p(S.rock(0.4), 0xffb52e), p(S.raw(0.4, 0.4, 0.4), 0xff5f7a, [0.15, 0.1, 0])]), 60); scene.add(shots); const fly = [];
    const label = G.label('0', { size: 1 }); scene.add(label);
    const foeLabel = rival && G.label('RIVAL', { size: 0.8, color: '#ff8a94' }); if (rival) scene.add(foeLabel);

    let time = 0, phase = 0, pt = 0, stick = null, eaten = 0, grow = me.r, zoom = me.r; const keys = {}, push = [0, 0], focus = v3(me.x, 0, me.z);
    const NAMES = { bomb: ['BOOM', 'bad'], magnet: ['MAGNET', 'good'], clock: ['+6 SECONDS', 'good'], rival: ['HOLE EATEN', 'cash'] };
    const update = dt => {
      time += dt;
      if (!phase) {
        let [dx, dz] = push; const kx = (keys.right || 0) - (keys.left || 0), kz = (keys.down || 0) - (keys.up || 0); if (kx || kz) { const l = Math.hypot(kx, kz); dx = kx / l; dz = kz / l; }
        const was = sim.left; sim.step(dt, dx, dz); if (sim.left < 6 && Math.ceil(was) !== Math.ceil(sim.left)) G.sfx('tap');
        for (const e of sim.events.splice(0)) {
          const at = v3(e.x, 0.6, e.z), n = NAMES[e.type];
          if (n) { G.pop(n[0], at, cam, n[1]); G.sfx(e.type === 'bomb' ? 'boom' : 'good'); fx.add(at, e.type === 'bomb' ? 0xff7a1a : 0xffe23d, 30, { speed: 7, size: 0.25 }); }
          else { G.sfx('gulp', 0.05); eaten++; if (e.v >= 9) G.pop('+' + e.v, at, cam, 'cash'); if (e.v >= 26) fx.add(at, 0xe8e2d8, 18, { speed: 5, size: 0.3 }); }
        }
        if (me.r > grow * 1.25) { grow = me.r; G.pop('BIGGER', v3(me.x, 1.5, me.z), cam, 'good'); G.sfx('good'); }
        if (sim.over === 'eaten') { phase = 9; st.done = 'lose'; st.reason = 'A bigger hole ate your hole. Think about that.'; G.sfx('gulp'); }
        if (sim.over === 'time') { phase = 1; pt = 0; stick = null; push[0] = push[1] = 0; G.pop('TIME! SPIT IT OUT', v3(me.x, 1, me.z), cam, 'cash'); }
      } else if (phase === 1) {         // slide over to the boss and fire
        pt += dt; me.x = G.lerp(me.x, 0, G.ease(3, dt)); me.z = G.lerp(me.z, FAR + 9, G.ease(3, dt)); me.r = G.lerp(me.r, 2, G.ease(3, dt));
        const k = G.clamp((pt - 1.4) / 2.6, 0, 1), dealt = Math.round(Math.min(me.score, sim.need) * k); hp.set(sim.need - dealt);
        if (k > 0 && k < 1 && fly.length < 60 && Math.random() < dt * 28) { fly.push({ t: 0, x: (Math.random() - 0.5) * 2.4, y: 1.5 + Math.random() * 2.5, z: me.z, a: Math.random() * 6 }); G.sfx('shoot', 0.05); }
        if (k >= 1 && !fly.length) {
          if (me.score >= sim.need) { phase = 2; boss.visible = hp.visible = false; fx.add(v3(0, 2.5, FAR), 0xff7a1a, 90, { speed: 11, size: 0.45 }); fx.add(v3(0, 2.5, FAR), 0xffe23d, 70, { speed: 8, size: 0.35 }); G.sfx('boom'); G.pop('SPLAT', v3(0, 3, FAR), cam, 'good'); st.bonus = Math.min(60, Math.round((me.score - sim.need) / sim.need * 40)); st.done = 'win'; }
          else { phase = 3; G.sfx('hit'); G.pop('HA', v3(0, 4, FAR), cam, 'bad'); st.reason = `${sim.need - me.score} points short. Eat bigger things.`; st.done = 'lose'; }
        }
      }
      if (phase === 3) boss.position.y = Math.abs(Math.sin(time * 9)) * 0.7;
      for (let i = fly.length - 1; i >= 0; i--) { const q = fly[i]; if ((q.t += dt * 2) >= 1) { fx.add(v3(q.x * 0.5, q.y, FAR + 1), 0xffb52e, 5, { speed: 4 }); G.sfx('hit', 0.08); fly.splice(i, 1); } }
      shots.count = fly.length; fly.forEach((q, i) => { o.position.set(q.x * q.t, q.y * q.t + Math.sin(q.t * Math.PI) * 2.4, G.lerp(q.z, FAR + 1, q.t)); o.rotation.set(q.a + time * 9, q.a, 0); o.scale.setScalar(1); o.updateMatrix(); shots.setMatrixAt(i, o.matrix); }); shots.instanceMatrix.needsUpdate = true;
      boss.scale.y = bossSize * (1 + Math.sin(time * 3) * 0.03);

      for (const { m, list, type } of groups) {
        list.forEach((t, i) => {
          const float = type === 'magnet' || type === 'clock' ? 0.25 + Math.sin(time * 3) * 0.12 : 0; o.scale.setScalar(1); o.rotation.set(0, float ? time * 1.6 : t.turn, 0); o.position.set(t.x, float, t.z);
          if (t.gone) {                 // tip over, drop, vanish
            const w = t.by, k = Math.min(1, t.gone / 0.55); if (k >= 1) o.scale.setScalar(0); else { o.position.set(G.lerp(t.x, w.x, k), -k * k * (1 + w.r * 1.2 + t.r), G.lerp(t.z, w.z, k)); o.rotation.x = k * 1.4; o.scale.setScalar(1 - k * 0.45); }
          } else if (type !== 'bomb' && t.r <= me.r * 0.95 && Math.hypot(t.x - me.x, t.z - me.z) < me.r + 0.5) o.rotation.z = Math.sin(time * 30) * 0.06;
          o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }
      const seat = (q, w, i) => { const r = w.dead ? 0 : w.r; q.visible = r > 0; q.position.set(w.x, 0.03, w.z); q.scale.set(r, 1.2 + r * 1.3, r); holes.value[i].set(w.x, w.z, r); };
      seat(mine, me, 0); if (rival) { seat(theirs, rival, 1); foeLabel.visible = !rival.dead; foeLabel.position.set(rival.x, 1.6 + rival.r * 0.4, rival.z); }
      mine.children[2].material.color.set(sim.magnet > 0 ? 0xff5f7a : 0xffffff);
      label.position.set(me.x, 0.9, me.z + me.r + 0.9); label.scale.set(1.2 + me.r * 0.7, 0.6 + me.r * 0.35, 1); label.set(String(me.score)); label.visible = !phase;
      view(dt); fx.update(dt);
    };
    const view = (dt = 1) => {
      const boss = phase && phase < 9, e = G.ease(boss ? 2.5 : 7, dt); zoom = G.lerp(zoom, me.r, G.ease(2, dt));
      focus.x = G.lerp(focus.x, boss ? 0 : me.x, e); focus.z = G.lerp(focus.z, boss ? FAR + 3.5 : me.z - 1, e);
      const span = boss ? 13 : 9.5 + zoom * 3.2;
      G.fit(cam, focus, span, span, boss ? v3(0, 0.55, 1) : v3(0, 1, 0.62), 0.05, 0);
      scene.sun.position.set(focus.x - 8, 20, focus.z + 9); scene.sun.target.position.copy(focus);
    };
    const KEY = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
    return {
      scene, cam, st, sim, update, resize: () => view(0),
      hint: level === 1 ? 'Drag to move the hole. Eat small things, then bigger things.' : level === 4 ? 'The red hole eats smaller holes. So do you.' : `Eat ${sim.need} points before the boss.`,
      drawn: () => groups.reduce((n, q) => n + q.m.count, 0),
      status: () => phase ? 'BOSS' : `${Math.ceil(sim.left)}s · ${me.score}/${sim.need}`,
      key(k, on) { const n = KEY[k.length === 1 ? k.toLowerCase() : k]; if (n) keys[n] = on ? 1 : 0; },
      down(e) { stick = [e.clientX, e.clientY]; },
      move(e) {
        if (!stick) return; const dx = e.clientX - stick[0], dy = e.clientY - stick[1], d = Math.hypot(dx, dy), R = 46;
        if (d > R) { stick[0] += dx * (1 - R / d); stick[1] += dy * (1 - R / d); }        // the stick follows the thumb
        const k = d < 5 ? 0 : 1 / Math.max(d, R); push[0] = dx * k; push[1] = dy * k;
      },
      up() { stick = null; push[0] = push[1] = 0; },
    };
  };
})();
