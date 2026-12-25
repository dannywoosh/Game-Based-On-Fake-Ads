// GATE RUSH: drag the army, shoot the gates, regret the red one.
(function () {
  const T = THREE, ROAD = 4, SHOW = 130, HORDE_SHOW = 70, BULLETS = 220;
  const S = G.shape, p = G.part;

  // Each world: sky, sea, road, kerb, line, sand, ground, scenery
  const WORLDS = [
    { sky: 0x7fd4ff, sea: 0x1fa7e8, road: 0xc3bbd6, kerb: 0xff5a4d, line: 0xf4f0ff, sand: 0xf3d58a, turf: 0x59c23d, prop: 'palm' },
    { sky: 0xffc98a, sea: 0xe0a04e, road: 0xd9b98c, kerb: 0x2fa8a0, line: 0xfff0d0, sand: 0xc9803e, turf: 0xe8b060, prop: 'cactus' },
    { sky: 0xc4e4ff, sea: 0x5f9fd0, road: 0xaab8d4, kerb: 0x3f6fd8, line: 0xffffff, sand: 0xa9c4e0, turf: 0xf7fbff, prop: 'pine' },
    { sky: 0x4a2338, sea: 0xff5a1a, road: 0x6a5f78, kerb: 0xffb52e, line: 0xffd98a, sand: 0x3a2c3c, turf: 0x54404f, prop: 'spire', glow: true },
    { sky: 0xffc4e6, sea: 0xff8fc8, road: 0xf0dcc0, kerb: 0x5ad0c0, line: 0xff6fae, sand: 0xd9925a, turf: 0xfff2f8, prop: 'candy' },
  ];
  const PROPS = {
    palm: () => [p(S.tube(0.2, 0.34, 1.4, 8), 0x94633a, [0.12, 0, 0], [0, 0, 0.1]), p(S.tube(0.15, 0.2, 1.4, 8), 0xa87448, [-0.08, 1.3, 0], [0, 0, 0.2]),
      ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => { const a = i * 0.9, c = Math.cos(a), n = Math.sin(a); return [p(S.cone(0.34, 1.1, 5), 0x3fae45, [-0.2 + n * 0.55, 2.1, c * 0.55], [c * 1.35, 0, -n * 1.35], [1, 1, 0.35]), p(S.cone(0.3, 1, 5), 0x2f9238, [-0.2 + n * 1.25, 1.8, c * 1.25], [c * 2.1, 0, -n * 2.1], [1, 1, 0.35])]; }),
      ...[0, 2, 4].map(a => p(S.ball(0.15, 8), 0x6b4424, [-0.2 + Math.sin(a) * 0.2, 1.85, Math.cos(a) * 0.2]))],
    cactus: () => [p(S.pill(0.34, 1.7), 0x3f9e50, [0, 0.6, 0]), ...[-1, 1].flatMap(s => [p(S.pill(0.18, 0.4), 0x3f9e50, [s * 0.5, 0.6 + s * 0.25, 0], [0, 0, 1.57]), p(S.pill(0.18, 0.6), 0x4db560, [s * 0.75, 0.95 + s * 0.25, 0])]), p(S.ball(0.16, 8), 0xff5a9a, [0, 1.85, 0]), p(S.rock(0.5), 0xb56a3a, [1.4, -0.5, 0.6])],
    pine: () => [p(S.tube(0.2, 0.26, 1), 0x6b4424, [0, 0, 0]), ...[0, 1, 2].flatMap(i => [p(S.cone(1.25 - i * 0.3, 1.3, 10), 0x2f7f68, [0, 0.9 + i * 0.75, 0]), p(S.cone(1.0 - i * 0.26, 0.85, 10), 0xf7fbff, [0, 1.2 + i * 0.75, 0])]), p(S.ball(0.5, 10), 0xf7fbff, [1.5, -0.45, 0.4]), p(S.ball(0.34, 10), 0xf7fbff, [1.5, 0.15, 0.4]), p(S.cone(0.07, 0.3, 6), 0xff8a2a, [1.5, 0.15, 0.8], [1.57, 0, 0])],
    spire: () => [p(S.cone(0.9, 3.2, 6), 0x2b2030, [0, 0.8, 0]), p(S.cone(0.6, 2, 5), 0x3a2c40, [1.1, 0.2, 0.4], [0, 0, -0.2]), p(S.cone(0.5, 1.5, 5), 0x3a2c40, [-1, 0.1, 0.3], [0, 0, 0.25]), ...[0.2, 0.9, 1.5].map((y, i) => p(S.rock(0.2), 0xff7a1a, [Math.sin(i * 2) * 0.35, y, 0.65 - y * 0.25]))],
    candy: () => [p(S.tube(0.09, 0.09, 2.6), 0xffffff, [0, 0.6, 0]), p(S.tube(0.8, 0.8, 0.26, 24), 0xff4f8f, [0, 2.2, 0], [1.57, 0, 0]), p(S.ring(0.5, 0.09), 0xffffff, [0, 2.2, 0.1]), p(S.ring(0.2, 0.08), 0xffffff, [0, 2.2, 0.12]), p(S.ball(0.45, 14), 0x5ad0c0, [1.3, -0.4, 0.5]), p(S.ball(0.36, 14), 0xffd21f, [-1.2, -0.45, 0.7])],
  };

  G.modes.runner = level => {
    const rand = G.rng(level * 991 + 5);
    const track = G.makeTrack(level, rand);
    const W = WORLDS[Math.floor((level - 1) / 2) % WORLDS.length];
    const scene = G.makeScene(W.sky, 17, [42, 92]);
    const cam = new T.PerspectiveCamera(55, 1, 0.1, 160);
    const fx = G.bursts(scene);
    const st = { n: G.START, weapon: 0, x: 0, tx: 0, d: 0, done: null, reason: '', time: 0, speed: 8, bonus: 0 };
    const len = track.bossAt + 60;

    // ----- world -----
    const water = new T.Mesh(new T.PlaneGeometry(300, len + 260), G.mat(W.sea, W.glow ? { emissive: W.sea, emissiveIntensity: 0.7 } : { roughness: 0.2 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, -2.2, -len / 2); water.receiveShadow = true; scene.add(water);
    const road = [p(S.raw(ROAD * 2 + 0.6, 0.6, len + 30), W.road, [0, -0.3, -len / 2 + 15])];
    for (const x of [-ROAD - 0.35, ROAD + 0.35]) for (let z = 13, k = 0; z > -len; z -= 3, k++) road.push(p(S.raw(0.4, 0.95, 2.96), k % 2 ? 0xffffff : W.kerb, [x, -0.1, z]));
    for (let z = 10; z > -len; z -= 4) road.push(p(S.raw(0.16, 0.02, 1.8), W.line, [0, 0.01, z]));
    for (let z = 5; z > -len; z -= 12) road.push(p(S.tube(0.7, 0.9, 6, 10), W.road, [-3, -3.4, z]), p(S.tube(0.7, 0.9, 6, 10), W.road, [3, -3.4, z]), p(S.raw(ROAD * 2 + 1.4, 0.4, 0.8), W.kerb, [0, -0.75, z]));
    scene.add(G.model(road));
    const isle = G.bake([p(S.tube(3, 3.6, 1.6, 11), W.sand, [0, -2, 0]), p(S.tube(2.6, 3, 0.7, 11), W.turf, [0, -1, 0]), p(S.tube(1.5, 2, 0.4, 9), W.turf, [0.4, -0.6, -0.4]),
      p(S.rock(0.55), 0x9d94ad, [-1.6, -0.6, 0.8]), p(S.rock(0.3), 0xb5acc4, [-1.1, -0.65, 1.3]), ...PROPS[W.prop]()]);
    const isles = G.crowd(isle, 40); scene.add(isles);
    const o = new T.Object3D();
    for (let i = 0; i < 40; i++) {
      o.position.set((i % 2 ? 1 : -1) * (9 + rand() * 13), 0, 8 - i * len / 38); o.rotation.y = rand() * 6; o.scale.setScalar(0.8 + rand() * 0.9);
      o.updateMatrix(); isles.setMatrixAt(i, o.matrix);
    }
    isles.count = 40;

    // ----- army and bullets -----
    const men = G.crowd(G.crowdGeo('soldier'), SHOW, G.paintRun); scene.add(men);
    const foes = G.crowd(G.crowdGeo('grunt'), HORDE_SHOW * 4, G.paintRun); scene.add(foes);
    const shots = G.crowd(S.pill(0.07, 0.35).rotateX(Math.PI / 2), BULLETS, new T.MeshBasicMaterial({ color: 0xffe23d })); shots.castShadow = false; scene.add(shots);
    const folk = G.crowd(G.crowdGeo('recruit'), 60, G.paintRun); scene.add(folk);
    const money = G.crowd(G.bake([p(S.tube(0.3, 0.3, 0.09, 18), G.metal(0xffc21a), [0, 0, 0], [1.57, 0, 0]), p(S.box(0.1, 0.3, 0.12, 0.02), 0xfff0a0)]), 60); scene.add(money);
    const bullets = []; let shotClock = 0;
    const tag = G.label(st.n, { size: 1, bg: '#1668e8', stroke: null }); scene.add(tag);
    const spot = i => { const r = 0.34 * Math.sqrt(i), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const shown = () => Math.min(st.n, SHOW);
    const radius = () => Math.min(2.6, 0.34 * Math.sqrt(shown()) + 0.2);

    // ----- obstacles -----
    const gateMat = good => new T.MeshBasicMaterial({ color: good ? 0x1f8dff : 0xff3344, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false });
    const paneGeo = new T.PlaneGeometry(ROAD - 0.25, 2.3);
    const isGood = g => g.op === '+' || g.op === 'x';
    const barrelGeo = () => G.bake([p(S.lathe([[0.76, 0], [0.95, 0.5], [0.95, 1.2], [0.76, 1.7]], 20), 0xc27434, [0, 0, 0]), p(S.tube(0.74, 0.74, 0.06, 20), 0x9a5626, [0, 1.69, 0]),
      ...[0.28, 1.42].map(y => p(S.tube(0.9, 0.9, 0.16, 20), G.metal(0x7b8094), [0, y, 0])), ...Array.from({ length: 10 }, (_, i) => p(S.box(0.03, 1.1, 0.03, 0.005), 0x8a4a1e, [Math.sin(i * 0.628) * 0.965, 0.85, Math.cos(i * 0.628) * 0.965]))]);
    const gunGeo = () => G.bake([p(S.box(0.22, 0.3, 1, 0.05), G.metal(0x3b4260)), p(S.tube(0.1, 0.1, 0.7), G.metal(0xffc21a), [0, 0.04, 0.8], [1.57, 0, 0]), p(S.tube(0.14, 0.14, 0.16), 0xff5a1a, [0, 0.04, 1.1], [1.57, 0, 0]), p(S.box(0.14, 0.42, 0.2, 0.04), 0xffc21a, [0, -0.3, -0.2], [0.3, 0, 0]), p(S.tube(0.06, 0.06, 0.5), 0x2f8bff, [0, 0.24, 0.05], [1.57, 0, 0])]);
    const rockGeo = () => G.bake([p(S.rock(1.05), W.glow ? 0xff7a2a : 0x8a7f98), p(new T.IcosahedronGeometry(1.02, 1), W.glow ? 0x4a3444 : 0x9d94ad)]);
    const cannonGeo = () => G.bake([...[-1, 1].flatMap(q => [p(S.tube(0.5, 0.5, 0.18, 18), 0x7a4a28, [q * 0.5, 0.5, 0], [0, 0, 1.57]), p(S.tube(0.15, 0.15, 0.24), G.metal(0xffc21a), [q * 0.52, 0.5, 0], [0, 0, 1.57])]), p(S.box(0.7, 0.35, 1.2, 0.08), 0x9a6534, [0, 0.6, -0.2]),
      p(S.tube(0.32, 0.42, 1.6, 18), G.metal(0x4a4f63), [0, 1, 0.35], [1.35, 0, 0]), p(S.ring(0.33, 0.08), G.metal(0xffc21a), [0, 1.17, 1.12]), p(S.ball(0.42), G.metal(0x4a4f63), [0, 0.83, -0.42])]);
    const spikeGeo = () => { const a = []; for (let x = -1.7; x <= 1.71; x += 0.68) for (let z = -0.9; z <= 0.91; z += 0.6) a.push(p(S.cone(0.17, 0.75, 6), G.metal(0xdfe5f0), [x, 0.37, z])); return G.bake(a); };

    const items = track.items.map(it => {
      const e = { ...it, z: -it.d, gone: false, g: new T.Group() };
      e.g.position.z = e.z; scene.add(e.g);
      if (e.type === 'gates') {
        e.views = e.pair.map((g, i) => {
          const x = (i ? 1 : -1) * ROAD / 2, m = new T.Mesh(paneGeo, gateMat(isGood(g)));
          m.position.set(x, 1.25, 0);
          const l = G.label(G.gateText(g), { size: 1.55, flat: true, stroke: '#14102a' }); l.position.set(x, 1.3, 0.05);
          e.g.add(m, l); return { m, l, dmg: 0 };
        });
        e.shift = 0;
        e.g.add(G.model([-ROAD, 0, ROAD].flatMap(x => [p(S.tube(0.13, 0.16, 2.7), 0xffffff, [x, 1.3, 0]), p(S.ball(0.2), G.metal(0xffc21a), [x, 2.75, 0]), p(S.tube(0.26, 0.3, 0.2), W.kerb, [x, 0.1, 0])]).concat(p(S.box(ROAD * 2, 0.14, 0.16, 0.04), 0xffffff, [0, 2.5, 0]))));
      } else if (e.type === 'horde') {
        e.hw = e.narrow ? 1.5 : 2.3; e.x0 = e.x; e.shown0 = Math.min(e.n, HORDE_SHOW);
        e.spots = Array.from({ length: HORDE_SHOW }, () => [(rand() * 2 - 1) * e.hw, -rand() * Math.min(5, 1.2 + e.shown0 * 0.07)]);
        e.l = G.label(e.n, { size: 1, bg: '#d81f36', stroke: null }); e.l.position.set(e.x, 2.1, 0.3); e.g.add(e.l);
      } else if (e.type === 'barrel') {
        const b = e.body = G.mesh(barrelGeo()); b.position.x = e.x;
        e.l = G.label(e.hp, { size: 1.1, flat: true }); e.l.position.set(e.x, 0.9, 1);
        e.prize = e.loot === 'gun' ? G.mesh(gunGeo()) : G.char('soldier');
        e.prize.position.set(e.x, 2.4, 0); e.g.add(b, e.l, e.prize);
      } else if (e.type === 'recruits') {
        e.left = Array.from({ length: e.n }, (_, i) => ({ x: G.clamp(e.x + (i % 3 - 1) * 0.75, -3.4, 3.4), z: e.z - Math.floor(i / 3) * 0.95 }));
      } else if (e.type === 'coins') {
        e.left = Array.from({ length: 7 }, (_, i) => ({ x: G.clamp(e.x + Math.sin(i / 6 * Math.PI) * e.bend * 1.6, -3.3, 3.3), z: e.z - i * 1.25 }));
      } else if (e.type === 'boulders') {
        e.rocks = e.rocks.map(([x, back]) => { const m = G.mesh(rockGeo()); m.position.set(x, 1, -back); e.g.add(m); return { x, z: e.z - back, m, tick: 0 }; });
      } else if (e.type === 'cannon') {
        const b = e.body = G.mesh(cannonGeo()); b.position.x = e.x; b.scale.setScalar(1.15);
        e.l = G.label(e.hp, { size: 1, bg: '#d81f36', stroke: null }); e.l.position.set(e.x, 2.5, 0); e.g.add(b, e.l); e.shot = 0.4;
      } else if (e.type === 'spikes') {
        e.g.add(G.model([p(S.raw(ROAD * 2, 0.04, 2.6), 0x43405a, [0, 0.02, 0]), p(S.raw(0.1, 0.06, 2.6), 0xffd21f, [0, 0.03, 0])]));
        e.beds = [-1, 1].map(q => { const m = G.mesh(spikeGeo()); m.position.x = q * ROAD / 2; e.g.add(m); return m; }); e.tick = 0;
      } else if (e.type === 'boss') {
        Object.assign(e, { max: e.hp, x: 0, on: false, slam: 1.6, tick: 0, size: (e.kind === 'boss' ? 1.5 : e.kind === 'golem' ? 1.5 : 2.4) * (e.mini ? 0.68 : 1) });
        e.m = G.char(e.kind); e.m.scale.setScalar(e.size); e.m.position.z = e.z; scene.add(e.m); e.m.walk(true);
        e.l = G.label(e.hp, { size: e.mini ? 1.3 : 1.6, color: '#ffe23d' }); scene.add(e.l);
      } else {
        const teeth = Array.from({ length: 12 }, (_, i) => p(S.cone(0.22, 0.5, 4), 0xdfe5f0, [Math.cos(i * Math.PI / 6) * 1.1, Math.sin(i * Math.PI / 6) * 1.1, 0], [0, 0, i * Math.PI / 6 - Math.PI / 2]));
        e.body = G.model([p(S.tube(1.1, 1.1, 0.16, 24), 0xb8c0d0, [0, 0, 0], [1.57, 0, 0]), p(S.tube(0.35, 0.35, 0.3), 0xff3344, [0, 0, 0], [1.57, 0, 0]), ...teeth]);
        e.body.position.y = 0.55; e.g.add(e.body, G.model([p(S.raw(ROAD * 2, 0.03, 0.4), 0x43405a, [0, 0.02, 0])])); e.tick = 0;
      }
      return e;
    });

    const boss = items[items.length - 1];
    let shake = 0;
    // Red danger marks on the road, and cannonballs. Both hurt whoever stands there.
    const zones = [], balls = [];
    const markMat = () => new T.MeshBasicMaterial({ color: 0xff1f3a, transparent: true, opacity: 0.4, depthWrite: false });
    const warn = (shape, x, z, size, t) => {
      const m = new T.Mesh(shape === 'circle' ? new T.CircleGeometry(size, 32) : new T.PlaneGeometry(size, 14), markMat());
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, shape === 'circle' ? z : z - 4); scene.add(m); zones.push({ m, shape, x, z, size, t, len: t });
    };
    const drop = m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); };
    // how many real soldiers the drawn soldiers inside `test` stand for
    const inside = test => { const c = shown(); let hit = 0; for (let i = 0; i < c; i++) { const [a, b] = spot(i); if (test(G.clamp(st.x + a, -ROAD, ROAD), -st.d + b)) hit++; } return c ? hit * st.n / c : 0; };

    const at = (x, y, z) => new T.Vector3(x, y, z);
    const setN = (n, why) => {
      const diff = Math.round(n) - st.n; st.n = Math.max(0, Math.round(n));
      if (st.n <= 0 && !st.done) { st.done = 'lose'; st.reason = why || 'You ran out of army.'; }
      return diff;
    };
    const hurt = (k, why) => { if (k > 0) { fx.add(at(st.x, 0.6, -st.d), 0x2f8bff, Math.min(14, 3 + k)); setN(st.n - k, why); G.sfx('hit', 0.09); } };

    const earn = (k, where) => { st.bonus += k; G.pop('+' + k + ' coins', where, cam, 'cash'); G.sfx('coin'); };
    // A bullet hit something at (x, z)? Deal damage and say yes.
    const strike = b => {
      for (const e of items) {
        if (e.gone || Math.abs(b.z - e.z) > 1.1) continue;
        if (e.type === 'gates') {
          const i = b.x < e.shift ? 0 : 1, g = e.pair[i], v = e.views[i];
          if (Math.abs(b.z - e.z) > 0.6 || g.op === 'x' || g.op === '/') continue;
          v.dmg += b.dmg;
          while (v.dmg >= g.need) { v.dmg -= g.need; if (G.bumpGate(g)) v.l.scale.set(1.8, 1.8, 1); }
          v.l.set(G.gateText(g)); v.m.material.color.set(isGood(g) ? 0x1f8dff : 0xff3344);
          return true;
        }
        if (e.type === 'horde' && Math.abs(b.x - e.x) < e.hw + 0.25) {
          e.n -= b.dmg; fx.add(at(b.x, 0.7, b.z), 0xff4a4a, 1, { speed: 3 });
          if (e.n <= 0) { e.gone = true; e.g.visible = false; G.sfx('good'); }
          return true;
        }
        if (e.type === 'cannon' && Math.abs(b.x - e.x) < 1) {
          e.hp -= b.dmg; e.body.scale.setScalar(1.25); fx.add(at(b.x, 1, b.z), 0xc8ccd8, 1, { speed: 3 });
          if (e.hp <= 0) { e.gone = true; e.g.visible = false; earn(e.prize, at(e.x, 2, e.z)); fx.add(at(e.x, 1, e.z), 0x4a4f63, 26, { speed: 7, size: 0.25 }); G.sfx('boom'); shake = 0.25; }
          return true;
        }
        if (e.type === 'boss' && e.on && Math.abs(b.x - e.x) < 1.1 * (e.mini ? 1.2 : 1.6)) {
          e.hp -= b.dmg; fx.add(at(b.x, 1.4, b.z + 0.8), 0xffe23d, 1, { speed: 4 }); e.m.scale.setScalar(e.size * 1.04);
          return true;
        }
        if (e.type === 'barrel' && Math.abs(b.x - e.x) < 1.05) {
          e.hp -= b.dmg; e.body.scale.setScalar(1.06); fx.add(at(b.x, 1, b.z), 0xffb35a, 1, { speed: 3 });
          if (e.hp <= 0) loot(e);
          return true;
        }
      }
      return false;
    };
    const loot = e => {
      e.gone = true; e.g.visible = false; fx.add(at(e.x, 1, e.z), 0xcf7d38, 26, { speed: 7, size: 0.25 }); G.sfx('boom'); shake = 0.25;
      if (e.loot === 'gun') { st.weapon = Math.min(3, st.weapon + 1); G.pop('BIGGER GUNS!', at(e.x, 2, e.z), cam, 'good'); }
      else { setN(st.n + e.men); G.pop('+' + e.men, at(e.x, 2, e.z), cam, 'good'); }
    };

    const update = dt => {
      st.time += dt;
      const run = !st.done;
      let v = st.speed;
      const R = radius();
      st.x += (G.clamp(st.tx, -ROAD + R * 0.75, ROAD - R * 0.75) - st.x) * G.ease(14, dt);

      // ----- things on the road -----
      let drawn = 0, people = 0, cash = 0, fighting = null;
      for (const e of items) {
        if (e.gone) continue;
        const gap = -st.d - e.z;            // distance still ahead of us
        if (gap < (e.left ? -22 : e.type === 'boulders' ? -40 : -9)) { e.gone = true; e.g.visible = false; continue; }
        if (e.type === 'gates') {
          e.shift = e.slide ? Math.sin(st.time * e.slide) * 1.7 : 0; e.g.position.x = e.shift;
          e.views.forEach(q => { const s = G.lerp(q.l.scale.x, 1.55, G.ease(12, dt)); q.l.scale.set(s, s, 1); });
          if (run && gap <= 0) {
            const g = e.pair[st.x < e.shift ? 0 : 1], diff = setN(G.applyGate(st.n, g), 'You subtracted yourself out of existence.');
            e.gone = true; e.g.visible = false;
            G.pop(G.gateText(g), at(st.x, 2.2, -st.d), cam, diff >= 0 ? 'good' : 'bad'); G.sfx(diff >= 0 ? 'good' : 'bad');
            fx.add(at(st.x, 1.2, e.z), isGood(g) ? 0x5ab4ff : 0xff5a66, 20, { speed: 6 });
          }
        } else if (e.type === 'horde') {
          if (gap < 30 && gap > 0 && run) { e.z += dt * 1.6; e.x += G.clamp(st.x - e.x, -1, 1) * dt * 0.8; e.x = G.clamp(e.x, -ROAD + e.hw, ROAD - e.hw); }
          e.g.position.z = e.z; e.l.position.x = e.x; e.l.set(String(Math.ceil(e.n)));
          if (run && gap < R + 0.4 && gap > -3 && Math.abs(e.x - st.x) < e.hw + R * 0.6) {
            v *= 0.12;
            const k = Math.min(st.n, Math.ceil(e.n), Math.max(1, Math.ceil(e.n * dt * 5)));
            e.n -= k; hurt(k, 'The red team had more. That is the maths.'); fx.add(at(e.x, 0.7, e.z), 0xff4a4a, 3);
            if (e.n <= 0) { e.gone = true; e.g.visible = false; }
          }
          if (gap < 60 && !e.gone) {
            const c = Math.min(Math.ceil(e.n / e.n0 * e.shown0) || 0, e.shown0, HORDE_SHOW);
            for (let i = 0; i < c && drawn < HORDE_SHOW * 4; i++) {
              o.position.set(e.x + e.spots[i][0], Math.abs(Math.sin(st.time * 11 + i)) * 0.13, e.z + e.spots[i][1]);
              o.rotation.set(0.12, 0, Math.sin(st.time * 11 + i) * 0.1); o.scale.setScalar(1.05); o.updateMatrix(); foes.setMatrixAt(drawn++, o.matrix);
            }
          }
        } else if (e.type === 'barrel') {
          e.body.scale.setScalar(G.lerp(e.body.scale.x, 1, G.ease(14, dt)));
          e.l.set(String(Math.max(0, Math.ceil(e.hp)))); e.prize.rotation.y += dt * 2; e.prize.position.y = 2.4 + Math.sin(st.time * 3) * 0.12;
          if (run && gap < 0.9 && gap > -1 && Math.abs(st.x - e.x) < R + 0.6) {
            e.gone = true; e.g.visible = false; G.sfx('boom'); shake = 0.4; fx.add(at(e.x, 1, e.z), 0xff8a2a, 30, { speed: 8, size: 0.25 });
            hurt(Math.ceil(st.n * 0.35), 'You headbutted a barrel.');
          }
        } else if (e.type === 'recruits' || e.type === 'coins') {
          const men = e.type === 'recruits';
          for (let i = e.left.length - 1; i >= 0; i--) {
            const q = e.left[i];
            if (run && Math.abs(q.z + st.d) < R + 0.35 && Math.hypot(q.x - st.x, q.z + st.d) < R + 0.45) {
              e.left.splice(i, 1);
              if (men) { setN(st.n + 1); fx.add(at(q.x, 0.8, q.z), 0xffd21f, 5, { speed: 3 }); G.sfx('tap', 0.06); } else { st.bonus += 2; fx.add(at(q.x, 0.9, q.z), 0xffe23d, 4, { speed: 3 }); G.sfx('coin', 0.05); }
              if (!e.told) { e.told = true; G.pop(men ? 'JOIN US' : 'COINS', at(st.x, 2.4, -st.d), cam, men ? 'good' : 'cash'); }
              continue;
            }
            if (gap > 60) continue;
            o.position.set(q.x, men ? Math.abs(Math.sin(st.time * 6 + i)) * 0.15 : 0.75 + Math.sin(st.time * 3 + i) * 0.08, q.z); o.rotation.set(0, men ? 0 : st.time * 3 + i * 0.4, 0); o.scale.setScalar(1); o.updateMatrix();
            if (men && people < 60) folk.setMatrixAt(people++, o.matrix); else if (!men && cash < 60) money.setMatrixAt(cash++, o.matrix);
          }
        } else if (e.type === 'boulders') {
          for (const k of e.rocks) {
            if (gap < 34 && run) { k.z += dt * 6.5; k.m.rotation.x += dt * 6.5; }
            k.m.position.z = k.z - e.z; k.tick -= dt;
            if (run && k.tick <= 0 && Math.abs(k.z + st.d) < R + 1) {
              const n = Math.ceil(inside((x, z) => Math.hypot(x - k.x, z - k.z) < 1.1) * 0.6);
              if (n) { k.tick = 0.15; hurt(n, 'The boulder had right of way.'); shake = 0.2; }
            }
          }
        } else if (e.type === 'spikes') {
          const s = Math.sin(st.time * 1.9 + e.phase); e.up = [s > 0.12, s < -0.12]; e.tick -= dt;
          e.beds.forEach((m, i) => { m.position.y = G.lerp(m.position.y, e.up[i] ? 0 : -0.68, G.ease(16, dt)); });
          if (run && e.tick <= 0 && Math.abs(gap) < R + 1.4) {
            const n = Math.ceil(inside((x, z) => Math.abs(z - e.z) < 1.25 && (x < -0.1 ? e.up[0] : x > 0.1 && e.up[1])) * 0.35);
            if (n) { e.tick = 0.16; hurt(n, 'Spikes up means wait. Or the other side.'); }
          }
        } else if (e.type === 'cannon') {
          e.body.scale.setScalar(G.lerp(e.body.scale.x, 1.15, G.ease(12, dt))); e.l.set(String(Math.max(0, Math.ceil(e.hp))));
          e.body.rotation.y = Math.atan2(st.x - e.x, Math.max(2, gap)); e.shot -= dt;
          if (run && gap < 27 && gap > 5 && e.shot <= 0) {
            e.shot = 1.5; const m = G.mesh(S.ball(0.42), G.mat(0x2a2a38, { metalness: 0.6, roughness: 0.3 })); m.position.set(e.x, 1.2, e.z + 1.3); scene.add(m);
            balls.push({ m, vx: (st.x - e.x) / Math.max(1, gap) * 11, vz: 11 }); fx.add(m.position, 0xffffff, 10, { speed: 3, gravity: -2 }); G.sfx('hit');
          }
          if (run && gap < 0.9 && gap > -1 && Math.abs(st.x - e.x) < R + 0.6) { e.gone = true; e.g.visible = false; G.sfx('boom'); shake = 0.4; fx.add(at(e.x, 1, e.z), 0x4a4f63, 26, { speed: 7, size: 0.25 }); hurt(Math.ceil(st.n * 0.3), 'You hugged a cannon.'); }
        } else if (e.type === 'boss') {
          if (e.gap = gap, gap < 21 && !e.on && run) { e.on = true; G.pop(e.mini ? 'MINI BOSS!' : 'BOSS!', at(0, 3, e.z), cam, 'bad'); G.sfx('boom'); }
          if (e.on && run) {
            v = 0; fighting = e;
            e.z += dt * 1.35; e.x += G.clamp(st.x - e.x, -1, 1) * dt * 0.7; e.slam -= dt;
            if (e.slam <= 0) {
              e.slam = e.mini ? 3 : 2.6;
              if (e.kind === 'boss') warn('circle', st.x, -st.d, 1.7, 1);
              else if (e.kind === 'golem') { warn('circle', st.x, -st.d, 1.5, 1); warn('circle', st.x > 0 ? st.x - 3.2 : st.x + 3.2, -st.d, 1.1, 1.5); }
              else if (e.kind === 'dragon') warn('lane', st.x > 0 ? 2 : -2, -st.d, 3.9, 1.2);
              else { e.side = -(e.side || 1); [0, 1, 2].forEach(i => warn('lane', e.side * (3 - i * 2.7), -st.d, 2.3, 0.9 + i * 0.4)); e.slam += 0.8; }
            }
            if (gap < R + 1.3) { e.tick -= dt; if (e.tick <= 0) { e.tick = 0.25; hurt(Math.ceil(st.n * 0.2 + 1), 'Flattened by the guy from the thumbnail.'); shake = 0.2; } e.z = -st.d - R - 1.3; }
            if (e.hp <= 0) {
              e.gone = true; e.m.visible = e.l.visible = false; G.sfx('boom'); shake = 0.6; fx.add(at(e.x, 2, e.z), 0xffc21a, e.mini ? 50 : 90, { speed: 10, size: 0.28, life: 1.2 });
              zones.splice(0).forEach(q => drop(q.m));
              if (e.mini) { setN(st.n + e.men); G.pop('+' + e.men, at(st.x, 2.4, -st.d), cam, 'good'); earn(25, at(e.x, 3, e.z)); }
              else if (!st.done) st.done = 'win';
            }
          }
          const high = { boss: 3.3, dragon: 2.2, golem: 3, demon: 2.2 }[e.kind];
          e.m.position.set(e.x, Math.abs(Math.sin(st.time * 4)) * 0.12, e.z); e.m.rotation.z = Math.sin(st.time * 4) * 0.05;
          e.m.scale.setScalar(G.lerp(e.m.scale.x, e.size, G.ease(12, dt))); e.l.position.set(e.x, high * e.size + 0.7, e.z); e.l.set(String(Math.max(0, Math.ceil(e.hp))));
        } else {
          e.sx = Math.sin(st.time * e.speed + e.phase) * (ROAD - 1); e.body.position.x = e.sx; e.body.rotation.z -= dt * 9;
          e.tick -= dt;
          if (run && gap < R + 0.2 && gap > -R - 0.2 && e.tick <= 0) {
            const n = Math.ceil(inside((x, z) => Math.abs(x - e.sx) < 1.05 && Math.abs(z - e.z) < 0.4));
            if (n) { e.tick = 0.12; hurt(n, 'You walked into the saw. It was not hiding.'); shake = 0.15; }
          }
        }
      }
      st.fight = fighting;
      foes.count = drawn; foes.instanceMatrix.needsUpdate = true;
      folk.count = people; folk.instanceMatrix.needsUpdate = true; money.count = cash; money.instanceMatrix.needsUpdate = true;

      // ----- danger marks and cannonballs -----
      for (let i = zones.length - 1; i >= 0; i--) {
        const q = zones[i]; q.t -= dt; q.m.material.opacity = 0.25 + 0.4 * (1 - q.t / q.len);
        if (q.t > 0) continue;
        zones.splice(i, 1); drop(q.m); shake = 0.35; G.sfx('boom');
        for (let k = 0; k < 3; k++) fx.add(at(q.x + (q.shape === 'lane' ? (k - 1) * q.size * 0.3 : 0), 0.3, q.z - (q.shape === 'lane' ? k : 0)), k ? 0xffb52e : 0xff5533, 10, { speed: 7, size: 0.24 });
        if (run) hurt(Math.ceil(inside((x, z) => q.shape === 'circle' ? Math.hypot(x - q.x, z - q.z) < q.size : Math.abs(x - q.x) < q.size / 2) * 0.35), 'Red means move.');
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const q = balls[i]; q.m.position.x += q.vx * dt; q.m.position.z += q.vz * dt; q.m.position.y = Math.max(0.42, q.m.position.y - dt * 0.6);
        const n = run ? Math.ceil(inside((x, z) => Math.hypot(x - q.m.position.x, z - q.m.position.z) < 0.85) * 0.7) : 0;
        if (n) { hurt(n, 'Cannonball. Classic.'); fx.add(q.m.position, 0x4a4f63, 12, { speed: 5 }); shake = 0.2; }
        if (n || q.m.position.z > -st.d + 9) { drop(q.m); balls.splice(i, 1); }
      }

      if (run) st.d += v * dt;

      // ----- shooting -----
      const c = shown();
      shotClock -= dt;
      if (run && shotClock <= 0 && c) {
        const k = Math.min(c, 9), gapT = 0.13; shotClock += gapT; if (shotClock < 0) shotClock = 0;
        for (let i = 0; i < k && bullets.length < BULLETS; i++) {
          const [a, b] = spot(Math.floor(Math.random() * c));
          bullets.push({ x: st.x + a, z: -st.d + b - 0.5, dmg: st.n * G.WEAPONS[st.weapon] * gapT / k, far: -st.d - 24 });
        }
        G.sfx('shoot', 0.12);
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.z -= 32 * dt;
        if (b.z < b.far || (run && strike(b))) { bullets[i] = bullets[bullets.length - 1]; bullets.pop(); }
      }
      bullets.forEach((b, i) => { o.position.set(b.x, 0.62, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(1 + st.weapon * 0.35); o.updateMatrix(); shots.setMatrixAt(i, o.matrix); });
      shots.count = bullets.length; shots.instanceMatrix.needsUpdate = true;

      // ----- army -----
      const lean = G.clamp((st.tx - st.x) * 0.15, -0.3, 0.3);
      for (let i = 0; i < c; i++) {
        const [a, b] = spot(i), h = st.done === 'win' ? 7 : 12;
        o.position.set(G.clamp(st.x + a, -ROAD, ROAD), Math.abs(Math.sin(st.time * h + i * 1.7)) * (st.done === 'win' ? 0.5 : 0.12), -st.d + b);
        o.rotation.set(0, Math.PI - lean, Math.sin(st.time * h + i) * 0.08); o.scale.setScalar(1); o.updateMatrix(); men.setMatrixAt(i, o.matrix);
      }
      men.count = c; men.instanceMatrix.needsUpdate = true;
      tag.visible = c > 0; tag.set(String(st.n)); tag.position.set(st.x, 2, -st.d);

      // ----- camera -----
      shake = Math.max(0, shake - dt);
      const j = G.calm ? 0 : shake;
      cam.position.set(st.x * 0.35 + (Math.random() - 0.5) * j, 8.2 + (Math.random() - 0.5) * j, -st.d + 8.6);
      cam.lookAt(st.x * 0.35, 0, -st.d - 6.5);
      scene.sun.position.set(-7, 16, -st.d - 2); scene.sun.target.position.set(0, 0, -st.d - 9);
      fx.update(dt);
    };
    items.forEach(e => { if (e.type === 'horde') e.n0 = e.n; });

    const resize = () => {
      cam.aspect = innerWidth / innerHeight;
      cam.fov = cam.aspect < 1 ? Math.min(82, 2 * Math.atan(0.44 / cam.aspect) * 180 / Math.PI) : 55;
      cam.updateProjectionMatrix();
    };
    let grab = null; const keys = {};
    const perPx = () => 2 * ROAD * 1.25 / Math.min(innerWidth, 620);
    return {
      scene, cam, st, items, boss, zones, balls, track, resize,
      hint: 'Drag to steer. Bigger number good.',
      status: () => st.fight ? (st.fight.mini ? 'MINI BOSS' : 'BOSS') : Math.min(100, Math.round(st.d / track.bossAt * 100)) + '%',
      update(dt) {
        const dir = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
        if (dir) st.tx = G.clamp(st.tx + dir * 9 * dt, -ROAD, ROAD);
        update(dt);
      },
      down(e) { grab = { px: e.clientX, x: st.tx }; },
      move(e) { if (grab) st.tx = G.clamp(grab.x + (e.clientX - grab.px) * perPx(), -ROAD, ROAD); },
      up() { grab = null; },
      key(k, on) { keys[k.length === 1 ? k.toLowerCase() : k] = on; },
    };
  };
})();
