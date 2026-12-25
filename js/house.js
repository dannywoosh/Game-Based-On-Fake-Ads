// The freezing king's house. Repairs cost coins and there is always a worse option.
(function () {
  const T = THREE, S = G.shape, p = G.part;
  G.REPAIRS = [
    { name: 'The roof has a hole', cost: 150, picks: ['An actual roof', 'One umbrella'], said: ['Snow stays outside. Revolutionary.', 'It covers him if he never moves.'] },
    { name: 'The fire is out', cost: 250, picks: ['Light the fireplace', 'Hire a dragon'], said: ['He can feel his crown again.', 'Warm. Also terrifying.'] },
    { name: 'The window is smashed', cost: 350, picks: ['New glass', 'Painting of a window'], said: ['He can see outside. It is still snowing.', 'Always sunny in the painting.'] },
    { name: 'He sleeps on the floor', cost: 450, picks: ['Royal bed', 'Big pile of gold'], said: ['Eight hours, finally.', 'Bad for the back, great for the ego.'] },
    { name: 'There is no front door', cost: 600, picks: ['A sturdy door', 'Goblin bouncer'], said: ['Doors: they work.', 'You roasted his cousin. It is awkward.'] },
  ];

  G.modes.house = () => {
    const scene = G.makeScene(0x5b8fd0, 9), cam = new T.PerspectiveCamera(30, 1, 0.1, 100), fx = G.bursts(scene);
    const done = G.save.house, st = { done: null }, o = new T.Object3D();
    const wood = [0x9c6a40, 0xa87448, 0x8f5f38], stone = [0xb9b3c9, 0xaaa3bd, 0xc6c0d4], r = G.rng(7), any = a => a[Math.floor(r() * a.length)];
    const shell = [p(S.raw(80, 0.4, 60), 0xd3e2f4, [0, -0.52, -10])];
    for (let x = -3.75; x <= 3.8; x += 0.5) shell.push(p(S.raw(0.47, 0.3, 6), any(wood), [x, -0.15, 0]));
    const openBack = (x, y) => Math.abs(x + 0.1) < 0.9 && y > 1.5 && y < 3.2;      // window
    for (let y = 0.25, row = 0; y < 4.6; y += 0.5, row++)
      for (let x = -3.6 - (row % 2) * 0.4; x < 4.1; x += 0.8) if (!openBack(x, y)) shell.push(p(S.box(0.77, 0.47, 0.35, 0.04), any(stone), [x, y, -3.1]));
    for (let y = 0.25, row = 0; y < 4.6; y += 0.5, row++)
      for (let z = -2.7 + (row % 2) * 0.4; z < 3; z += 0.8) for (const sd of [-1, 1]) if (!(sd > 0 && z > -0.2 && z < 1.7 && y < 2.6)) shell.push(p(S.box(0.35, 0.47, 0.77, 0.04), any(stone), [sd * 4.1, y, z]));
    // roof, cut away at the front, with a hole
    const plank = (x, z) => p(S.box(1.02, 0.16, 1.05, 0.04), any([0xd8513f, 0xc94636, 0xe05e4a]), [x, 5.9 - Math.abs(x) * 0.33, z], [0, 0, x > 0 ? -0.32 : 0.32]);
    const patch = [];
    for (let x = -4.5; x <= 4.5; x += 1) for (const z of [-2.9, -1.9]) (Math.abs(x) < 1.6 ? patch : shell).push(plank(x, z));
    patch.push(p(S.box(0.25, 0.25, 2.3, 0.04), 0x6b4424, [0, 5.98, -2.4]));
    for (let i = 0; i < 12; i++) { const x = -20 + i * 3.6 + r(), z = -9 - r() * 8; shell.push(p(S.tube(0.2, 0.25, 1), 0x7a5232, [x, 0.2, z]), p(S.cone(1.2, 2.2, 8), 0x3f8f78, [x, 1.7, z]), p(S.cone(0.95, 1.7, 8), 0xf4f9ff, [x, 2.6, z])); }
    // fireplace, always there, not always lit
    shell.push(p(S.box(2, 0.3, 0.9, 0.05), 0x7d748f, [-2.55, 0.1, -2.5]), p(S.box(0.4, 1.7, 0.7, 0.05), 0x7d748f, [-3.35, 1, -2.55]), p(S.box(0.4, 1.7, 0.7, 0.05), 0x7d748f, [-1.75, 1, -2.55]),
      p(S.box(2.2, 0.35, 0.9, 0.05), 0x6b4424, [-2.55, 1.95, -2.5]), p(S.raw(1.3, 1.5, 0.1), 0x241d30, [-2.55, 1, -2.85]), p(S.tube(0.12, 0.12, 1), 0x7a5232, [-2.55, 0.35, -2.5], [0, 0, 1.57]), p(S.tube(0.12, 0.12, 0.9), 0x8a5f3a, [-2.5, 0.5, -2.45], [0, 0.4, 1.57]));
    shell.push(p(S.tube(1.25, 1.25, 0.04, 24), 0x7b3fc4, [0.2, 0.02, 0.6]), p(S.tube(1, 1, 0.05, 24), 0x9a5fe0, [0.2, 0.025, 0.6]));
    scene.add(G.model(shell));

    const king = G.char('king'); king.position.set(0.2, 0.03, 0.6); king.scale.setScalar(1.25); scene.add(king);
    const ice = G.char('king').clone(); ice.material = new T.MeshStandardMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.35 }); ice.scale.setScalar(1.04); king.add(ice); ice.position.y = -0.01;
    const fire = new T.PointLight(0xff8a2a, 0, 12); fire.position.set(-2.4, 1.2, -1.2); scene.add(fire);
    const flames = []; let dragon, goblin, time = 0, happy = 0;
    const flame = (x, y, z, s, c) => { const f = new T.Mesh(new T.ConeGeometry(0.2 * s, 0.75 * s, 7), new T.MeshBasicMaterial({ color: c })); f.position.set(x, y, z); scene.add(f); flames.push(f); };
    const add = parts => { const m = G.model(parts); scene.add(m); return m; };

    const BUILD = [
      [() => add(patch), () => { const parts = [p(S.tube(0.04, 0.04, 2.6), 0x6b4424, [0.75, 1.9, 0.5])]; for (let i = 0; i < 8; i++) parts.push(p(new T.ConeGeometry(1.35, 0.7, 3, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? 0xffffff : 0xff3f7a, [0.75, 3.4, 0.5])); const m = add(parts); m.material = G.mat(0xffffff, { vertexColors: true, side: T.DoubleSide }); }],
      [() => { flame(-2.8, 0.85, -2.45, 0.9, 0xff7a1a); flame(-2.35, 0.85, -2.45, 0.8, 0xff7a1a); flame(-2.55, 0.95, -2.35, 1.2, 0xffb52e); }, () => { dragon = G.char('dragon'); dragon.position.set(-2.4, 0, -0.9); dragon.rotation.y = 0.75; scene.add(dragon); flame(-1.5, 1.15, 0.02, 0.9, 0xffb52e); flames[0].rotation.set(Math.PI / 2, 0, -0.75); }],
      [() => { const g = new T.Mesh(new T.PlaneGeometry(1.7, 1.75), new T.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.4, roughness: 0.05 })); g.position.set(-0.05, 2.45, -3); scene.add(g); add([p(S.box(1.95, 0.14, 0.2), 0xffffff, [-0.05, 1.55, -2.9]), p(S.box(1.95, 0.14, 0.2), 0xffffff, [-0.05, 3.35, -2.9]), ...[-0.95, -0.05, 0.85].map(x => p(S.box(0.12, 1.8, 0.2), 0xffffff, [x, 2.45, -2.9]))]); },
        () => add([p(S.box(2.2, 2.1, 0.12), 0xffc21a, [-0.05, 2.45, -2.88], [0, 0, 0.07]), p(S.raw(1.8, 1.7, 0.1), 0x6fd0ff, [-0.05, 2.45, -2.83], [0, 0, 0.07]), p(S.raw(1.8, 0.6, 0.1), 0x59c23d, [-0.02, 1.92, -2.81], [0, 0, 0.07]), p(S.ball(0.25), 0xffe23d, [0.4, 2.9, -2.78], [0, 0, 0], [1, 1, 0.3]), p(S.raw(0.08, 1.7, 0.1), 0xffffff, [-0.05, 2.45, -2.79], [0, 0, 0.07])])],
      [() => add([p(S.box(1.7, 0.35, 2.5, 0.08), 0x7a4a28, [2.75, 0.35, -1.5]), p(S.box(1.6, 0.3, 2.3, 0.12), 0xffffff, [2.75, 0.62, -1.45]), p(S.box(1.66, 0.24, 1.5, 0.1), 0xb3202e, [2.75, 0.72, -1]), p(S.box(1.1, 0.25, 0.45, 0.1), 0xf0f4ff, [2.75, 0.88, -2.3]), p(S.box(1.8, 1.6, 0.18, 0.08), 0xffc21a, [2.75, 0.95, -2.8])]),
        () => { const parts = [p(S.cone(1.35, 1.1, 14), 0xffc21a, [2.6, 0.5, -1.6])]; for (let i = 0; i < 120; i++) { const a = r() * 6.28, q = r() * 1.35; parts.push(p(S.tube(0.15, 0.15, 0.05, 10), i % 3 ? 0xffd23d : 0xf0a812, [2.6 + Math.cos(a) * q, 1.06 - q * 0.75 + r() * 0.05, -1.6 + Math.sin(a) * q], [r() - 0.5, 0, r() - 0.5])); } add(parts); }],
      [() => add([p(S.box(0.2, 2.6, 1.7, 0.05), 0x8a5a32, [4, 1.3, 0.75]), ...[0.6, 2].map(y => p(S.box(0.26, 0.14, 1.6, 0.03), 0x4a4a58, [3.98, y, 0.75])), p(S.ball(0.1), 0xffc21a, [3.84, 1.3, 1.35])]),
        () => { goblin = G.char('goblin'); goblin.scale.setScalar(1.6); goblin.position.set(3.3, 0, 1.1); goblin.rotation.y = -0.7; scene.add(goblin); }],
    ];
    const place = (i, k) => { BUILD[i][k](); };
    done.forEach((k, i) => place(i, k));

    const snow = new T.InstancedMesh(new T.SphereGeometry(0.05, 6, 5), new T.MeshBasicMaterial({ color: 0xffffff }), 420); snow.frustumCulled = false; scene.add(snow);
    const flakes = Array.from({ length: 420 }, (_, i) => ({ in: i < 110, x: 0, y: Math.random() * 8, z: 0, s: 0.6 + Math.random() * 0.9 }));
    const reset = f => { if (f.in) { f.x = (Math.random() - 0.5) * 2.6 + 0.2; f.z = Math.random() * 3 - 1.4; } else { f.x = (Math.random() - 0.5) * 34; f.z = -4 - Math.random() * 14; } };
    flakes.forEach(reset);

    return {
      scene, cam, st,
      repair(k) {
        const i = done.length; done.push(k); place(i, k); happy = 2.5;
        const at = [[0, 4.5, -1], [-2.4, 1, -1.5], [0, 2.4, -2.4], [2.6, 1, -1], [3.6, 1.4, 1]][i];
        fx.add(new T.Vector3(...at), 0xffe23d, 60, { speed: 6, size: 0.2, life: 1 }); G.sfx('good'); G.sfx('boom');
      },
      update(dt) {
        time += dt; happy -= dt;
        const cold = 1 - done.length / 5, lit = done.length > 1;
        king.rotation.z = happy > 0 ? 0 : Math.sin(time * 38) * 0.05 * cold; king.position.y = 0.03 + (happy > 0 ? Math.abs(Math.sin(time * 9)) * 0.5 : 0); king.rotation.y = Math.sin(time * 0.6) * 0.25;
        ice.visible = !lit;
        fire.intensity = lit ? 60 + Math.sin(time * 14) * 9 : 0; scene.hemi.intensity = lit ? 0.6 : 0.4;
        flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(time * 12 + i * 2) * 0.22, 1));
        if (dragon) dragon.scale.y = 1 + Math.sin(time * 2.5) * 0.03;
        if (goblin) goblin.position.y = Math.abs(Math.sin(time * 2.5)) * 0.06;
        flakes.forEach((f, i) => {
          f.y -= dt * 1.7 * f.s; const dry = f.in && done.length > 0;
          if (f.y < (f.in && done[0] === 1 ? 3.4 : 0)) { f.y = 8; reset(f); }
          o.position.set(f.x + Math.sin(time + i) * 0.2, f.y, f.z); o.scale.setScalar(dry && done[0] === 0 ? 0 : f.s); o.updateMatrix(); snow.setMatrixAt(i, o.matrix);
        });
        snow.instanceMatrix.needsUpdate = true; fx.update(dt);
      },
      resize() {
        const wide = innerWidth > innerHeight * 1.15;
        G.fit(cam, new T.Vector3(0, 2.75, 0), 9.4, 7.2, new T.Vector3(0.12, 0.3, 1), wide ? 0.1 : 0.16, wide ? 0.34 : 0.36);
      },
      down() {}, move() {}, up() {},
    };
  };
})();
