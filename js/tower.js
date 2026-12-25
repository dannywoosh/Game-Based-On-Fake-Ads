// NUMBER TOWER: 7 beats 5. It does not beat 12. It never has.
(function () {
  const T = THREE, S = G.shape, p = G.part, W = 2.9, H = 1.95, GAP = 5.4;
  const FOES = ['goblin', 'orc', 'skeleton', 'mage', 'grunt'], BOSSES = [['dragon', 0.62], ['boss', 0.44], ['demon', 0.66], ['golem', 0.5]];
  const LANDS = [
    { sky: 0xffc27a, grass: 0x7ac943, path: 0xe3bd7c, hill: [0xe58d62, 0xd97b5c], leaf: [0x3f9e3c, 0x55b848] },
    { sky: 0x8fd8ff, grass: 0x8ed94f, path: 0xf0d8a0, hill: [0x7fb8e0, 0x6aa6d4], leaf: [0x2f8f58, 0x46aa6c] },
    { sky: 0xbfd8f4, grass: 0xf2f8ff, path: 0xc4d2e6, hill: [0xa8c0e0, 0x94b0d6], leaf: [0x3f8f88, 0xf2f8ff] },
    { sky: 0x3b2f78, grass: 0x3f6a5c, path: 0x8a7fae, hill: [0x54459a, 0x4a3c8a], leaf: [0x2f5f68, 0x3f7a7c] },
  ];

  G.modes.tower = level => {
    const rand = G.rng(level * 313 + 9);
    const data = G.makeTowers(level, rand);
    const L = LANDS[Math.floor((level - 1) / 2) % 4];
    const scene = G.makeScene(L.sky, 15, [34, 80]);
    const cam = new T.PerspectiveCamera(30, 1, 0.1, 120);
    const fx = G.bursts(scene);
    const st = { P: data.start, keys: 0, shield: 0, done: null, reason: '', at: 0, moves: 0, bonus: 0 };
    const v3 = (x, y, z) => new T.Vector3(x, y, z);

    // ----- scenery -----
    const land = [p(S.raw(120, 1, 40), L.grass, [10, -0.62, -6]), p(S.raw(120, 0.12, 5), L.path, [10, -0.12, 0.6])];
    for (let i = 0; i < 26; i++) {
      const x = -22 + i * 2.7 + rand(), z = -5 - rand() * 9, s = 0.8 + rand() * 0.8;
      land.push(p(S.tube(0.16, 0.22, 1.2, 7), 0x8a5a32, [x, 0.4 * s, z], [0, 0, 0], s), p(S.cone(0.95, 1.8, 8), L.leaf[0], [x, 1.7 * s, z], [0, 0, 0], s), p(S.cone(0.7, 1.4, 8), L.leaf[1], [x, 2.6 * s, z], [0, 0, 0], s));
    }
    for (let i = 0; i < 9; i++) land.push(p(S.cone(7, 9 + rand() * 6, 5), L.hill[i % 2], [-26 + i * 9, 2, -24], [0, rand() * 3, 0]));
    scene.add(G.model(land));

    // ----- towers -----
    const roomGeo = c => G.bake([p(S.box(W, 0.2, 2, 0.05), 0xfff0d8, [0, 0, 0]), p(S.raw(W - 0.3, H - 0.2, 0.15), c, [0, H / 2, -0.88]),
      p(S.box(W + 0.06, 0.09, 0.1, 0.02), G.metal(0xffc21a), [0, 0.02, 1]), p(S.box(1.5, 0.03, 1, 0.01), 0x8a5a9a, [0, 0.11, 0.15]),
      p(S.box(0.2, H, 1.9, 0.04), 0xb9a6d6, [-W / 2 + 0.1, H / 2, 0]), p(S.box(0.2, H, 1.9, 0.04), 0xb9a6d6, [W / 2 - 0.1, H / 2, 0]),
      p(S.box(0.5, 0.75, 0.08, 0.03), 0x54427c, [0.75, 1.15, -0.8]), p(S.box(0.36, 0.6, 0.1, 0.03), 0xffe08a, [0.75, 1.15, -0.79])]);
    const roofGeo = c => G.bake([p(S.box(W + 0.4, 0.22, 2.3, 0.06), 0xfff0d8), p(S.cone(1.9, 1.8, 4), c, [0, 1, 0], [0, Math.PI / 4, 0], [1, 1, 0.8]),
      p(S.tube(0.04, 0.04, 1, 6), 0x6b4424, [0, 2.2, 0]), p(S.box(0.6, 0.35, 0.04, 0.01), 0xffe23d, [0.3, 2.5, 0])]);
    const blueRoom = roomGeo(0x3f7fd0), redRoom = roomGeo(0xb8455c);
    const GOLD = G.metal(0xffc21a), SILVER = G.metal(0xe4ecf8);
    const potion = (glass, light, extra = []) => [p(S.lathe([[0.02, 0.04], [0.32, 0.12], [0.37, 0.4], [0.14, 0.72], [0.13, 0.92]], 20), glass), p(S.tube(0.17, 0.15, 0.08), light, [0, 0.93, 0]), p(S.tube(0.11, 0.13, 0.17), 0x8a5a32, [0, 1.04, 0]), p(S.ball(0.07, 10), 0xffffff, [-0.16, 0.52, 0.27], [0, 0, 0.4], [0.7, 1.5, 0.4]), ...extra];
    const chest = [p(S.box(0.95, 0.42, 0.62, 0.05), 0x9a5a2a, [0, 0.25, 0]), p(S.tube(0.31, 0.31, 0.93, 18), 0xb06a32, [0, 0.46, 0], [0, 0, 1.57]), ...[-0.36, 0.36].map(x => p(S.tube(0.33, 0.33, 0.1, 18), GOLD, [x, 0.46, 0], [0, 0, 1.57])), ...[-0.36, 0.36].map(x => p(S.box(0.1, 0.44, 0.66, 0.02), GOLD, [x, 0.25, 0])), p(S.box(0.2, 0.24, 0.08, 0.03), GOLD, [0, 0.42, 0.33]), p(S.box(0.05, 0.1, 0.03, 0.01), 0x1c1420, [0, 0.41, 0.38])];
    const items = {
      '+': [p(S.box(0.15, 0.95, 0.05, 0.02), SILVER, [0, 0.98, 0]), p(S.box(0.035, 0.85, 0.07, 0.01), 0xffffff, [0, 0.95, 0]), p(S.cone(0.1, 0.18, 4), SILVER, [0, 1.52, 0], [0, 0.785, 0], [1, 1, 0.5]), p(S.box(0.5, 0.11, 0.15, 0.04), GOLD, [0, 0.47, 0]), p(S.tube(0.06, 0.06, 0.28), 0x8a3a2a, [0, 0.29, 0]), p(S.ball(0.09), GOLD, [0, 0.12, 0])],
      x: potion(0xff4fc3, 0xffc4ec, [p(S.ball(0.06, 8), 0xffd4f2, [0.1, 0.3, 0.32]), p(S.ball(0.04, 8), 0xffd4f2, [0.02, 0.6, 0.24])]),
      '/': potion(0x7bd23a, 0xd6ffb0, [...[-0.12, 0.12].map(x => p(S.ball(0.085, 10), 0x1c1420, [x, 0.42, 0.33], [0, 0, 0], [1, 1.2, 0.6])), p(S.box(0.16, 0.05, 0.05, 0.01), 0x1c1420, [0, 0.24, 0.35])]),
      '-': [p(S.ball(0.4, 20), G.metal(0x2f3347), [0, 0.42, 0]), p(S.tube(0.11, 0.12, 0.16), G.metal(0x8b90a6), [0, 0.84, 0]), p(S.pill(0.025, 0.16), 0xe8d8b0, [0.05, 1.0, 0], [0, 0, -0.5]), p(S.rock(0.1), 0xff7a1a, [0.12, 1.12, 0]), p(S.rock(0.06), 0xffe07a, [0.12, 1.12, 0.06])],
      key: [p(S.ring(0.2, 0.065), GOLD, [0, 1.0, 0]), p(S.tube(0.06, 0.06, 0.62), GOLD, [0, 0.52, 0]), p(S.box(0.22, 0.08, 0.08, 0.02), GOLD, [0.12, 0.28, 0]), p(S.box(0.16, 0.08, 0.08, 0.02), GOLD, [0.09, 0.44, 0]), p(S.ball(0.08, 10), 0xff3f7a, [0, 1.0, 0])],
      chest,
      shield: [p(S.tube(0.46, 0.46, 0.1, 6), 0x2f8bff, [0, 0.62, 0], [1.57, 0, 0], [0.9, 1, 1.1]), p(S.tube(0.5, 0.5, 0.06, 6), SILVER, [0, 0.62, -0.03], [1.57, 0, 0], [0.9, 1, 1.1]), p(S.box(0.1, 0.62, 0.05, 0.02), GOLD, [0, 0.62, 0.07]), p(S.box(0.5, 0.1, 0.05, 0.02), GOLD, [0, 0.7, 0.07])],
    };
    const home = new T.Group(); home.add(G.mesh(blueRoom)); const homeRoof = G.model([]); homeRoof.geometry = roofGeo(0x2f8bff); homeRoof.position.y = H; home.add(homeRoof); scene.add(home);

    const towers = data.towers.map((rooms, t) => {
      const x = (t + 1) * GAP, g = new T.Group(); g.position.x = x; scene.add(g);
      const roof = G.mesh(roofGeo(0xff3f55)); roof.position.y = rooms.length * H; g.add(roof);
      return { x, roof, rooms: rooms.map((r, i) => {
        const box = new T.Group(); box.position.y = i * H; box.add(G.mesh(redRoom)); g.add(box);
        const big = BOSSES[(level - 1) % 4], who = r.op === 'foe' ? G.char(r.boss ? big[0] : FOES[Math.floor(rand() * FOES.length)]) : G.model(items[r.op]);
        const base = r.boss ? big[1] : r.op === 'foe' ? 0.84 : r.op === 'chest' ? 1.05 : 0.95; who.scale.setScalar(base);
        who.position.set(r.op === 'foe' ? 0.55 : 0.3, 0.1, 0.25); if (r.op === 'foe') who.rotation.y = -0.6; box.add(who);
        const good = !/^[-/]$/.test(r.op);
        const l = G.label(G.roomText(r), { size: 0.66, color: r.op === 'foe' ? '#ff5a5a' : r.op === 'key' || r.op === 'chest' ? '#ffe23d' : r.op === 'shield' ? '#8fd4ff' : good ? '#7dff6a' : '#d48aff' });
        l.position.set(r.op === 'foe' ? 0.5 : 0.3, 1.62, 1); box.add(l);
        return { r, box, who, l, i, cleared: false };
      }) };
    });

    const hero = G.char('knight'); scene.add(hero);
    const tag = G.label(st.P, { size: 0.72, color: '#8fd4ff' }); scene.add(tag);
    const bag = G.label('', { size: 0.5, color: '#ffe23d' }); scene.add(bag);
    const spot = v3(-0.2, 0.1, 0.5); hero.position.copy(spot); hero.rotation.y = 0.5;
    const glow = new T.Mesh(new T.PlaneGeometry(W - 0.4, H - 0.25), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false })); glow.visible = false; scene.add(glow);

    let time = 0, busy = null, drag = null, shake = 0;
    const tweens = [];
    const tween = (len, fn, end) => tweens.push({ t: 0, len, fn, end });
    const focus = v3(GAP / 2, 0, 0), look = focus.clone();
    let span = 1;
    const frame = () => {
      const n = Math.max(2, towers[st.at] ? towers[st.at].rooms.length : 2);
      look.set(st.at * GAP + GAP / 2, (n * H + 1.7) / 2, 0); span = n * H + 2.9;
    };
    frame(); focus.copy(look); let spanNow = span;

    const power = P => { st.P = P; tag.set(String(P)); tag.scale.set(2.2, 1.1, 1); };
    const go = room => {
      if (busy || st.done || room.cleared) return;
      if (room.r.op === 'chest' && !st.keys) { G.sfx('bad', 0.3); G.pop('NEEDS A KEY', v3(towers[st.at].x, room.box.position.y + 1, 1), cam, 'bad'); return; }
      busy = room; st.moves++; glow.visible = false; G.sfx('tap');
      const tw = towers[st.at], from = hero.position.clone(), to = v3(tw.x - 0.65, room.box.position.y + 0.1, 0.5);
      const peak = Math.max(from.y, to.y) + 1.1;
      tween(0.42, k => {
        hero.position.lerpVectors(from, to, k); hero.position.z = 0.5 + Math.sin(k * Math.PI) * 1.7;
        hero.position.y = G.lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * (peak - Math.max(from.y, to.y)); hero.rotation.set(0, 1, -Math.sin(k * Math.PI) * 0.6); hero.walk(k < 1);
      }, () => fight(room));
    };
    const fight = room => {
      const { r, who } = room, at = v3(towers[st.at].x + 0.4, room.box.position.y + 0.9, 0.6), next = G.enterRoom(st, r), after = next && next.P, blocked = next && next.shield < st.shield;
      if (next) { st.keys = next.keys; st.shield = next.shield; }
      if (r.op !== 'foe') {
        const good = blocked || !/^[-/]$/.test(r.op);
        G.sfx(good ? 'good' : r.op === '-' ? 'boom' : 'bad'); fx.add(at, good ? 0x7dff6a : 0xb04cff, 26, { speed: 5 }); who.visible = room.l.visible = false;
        G.pop(blocked ? 'BLOCKED' : G.roomText(r), at, cam, good ? 'good' : 'bad'); if (r.op === 'chest') st.bonus += 15;
        if (!after) return die('That was a bomb. It said so on the bomb.');
        power(after); return clear(room);
      }
      tween(0.34, k => { hero.rotation.set(0, 1.1 + Math.sin(k * 9) * 0.7, 0); hero.position.x += Math.sin(k * Math.PI * 4) * 0.02; who.position.x = 0.55 + Math.sin(k * 40) * 0.05; }, () => {
        G.sfx('hit'); shake = 0.25;
        if (!after) { fx.add(hero.position.clone().add(v3(0, 0.6, 0.3)), 0x2f8bff, 40, { speed: 6 }); return die(`${st.P} is not more than ${r.v}.`); }
        fx.add(at, 0xffe23d, 30, { speed: 6 }); room.l.visible = false; G.pop('+' + r.v, at, cam, 'good'); power(after);
        const s = who.scale.x;
        tween(0.5, k => { who.position.set(0.55 + k * 5, 0.1 + Math.sin(k * 2.6) * 2.4, 0.25 + k * 3); who.rotation.z = -k * 9; who.scale.setScalar(s * (1 - k)); }, () => { who.visible = false; });
        G.sfx(r.boss ? 'boom' : 'good'); clear(room);
      });
    };
    const die = why => { hero.visible = tag.visible = false; st.done = 'lose'; st.reason = why; };
    const clear = room => {
      const tw = towers[st.at]; room.cleared = true;
      room.box.children[0].geometry = blueRoom;
      if (tw.rooms.every(q => q.cleared)) {
        tw.roof.geometry.dispose(); tw.roof.geometry = roofGeo(0x2f8bff);
        fx.add(v3(tw.x, tw.roof.position.y + 1, 1), 0xffe23d, 50, { speed: 8, size: 0.22, life: 1 });
        st.keys = st.shield = 0; st.bonus += 10;
        if (st.at === towers.length - 1) { st.done = 'win'; busy = null; return; }
        tween(0.45, () => {}, () => {
          const from = hero.position.clone(), to = v3(tw.x - 0.2, 0.1, 0.5); st.at++; frame();
          tween(0.5, k => { hero.position.lerpVectors(from, to, k); hero.position.z = 0.5 + Math.sin(k * Math.PI) * 1.6; }, () => { busy = null; hero.rotation.set(0, 0.5, 0); });
        });
      } else busy = null;
    };

    const update = dt => {
      time += dt;
      for (const q of tweens.slice()) { q.t += dt / q.len; q.fn(Math.min(1, q.t)); if (q.t >= 1) { tweens.splice(tweens.indexOf(q), 1); q.end && q.end(); } }
      if (!busy && !drag) { hero.position.y += (st.done === 'win' ? Math.abs(Math.sin(time * 8)) * 0.3 : Math.abs(Math.sin(time * 3)) * 0.05) + 0.1 + Math.round((hero.position.y - 0.1) / H) * H - hero.position.y; }
      towers.forEach(t => t.rooms.forEach((q, i) => { if (!q.cleared && busy !== q) { if (q.r.op === 'foe') q.who.position.y = 0.1 + Math.abs(Math.sin(time * 3 + i)) * 0.05; else q.who.rotation.y = time * 1.4; } }));
      const s = G.lerp(tag.scale.y, 0.72, G.ease(9, dt)); tag.scale.set(s * 2, s, 1); tag.position.copy(hero.position).add(v3(0, 1.62, 0.6));
      const held = [st.keys && 'KEY', st.shield && 'SHIELD'].filter(Boolean).join(' + '); bag.visible = !!held && hero.visible; bag.set(held); bag.position.copy(tag.position).add(v3(0, 0.55, 0));
      focus.lerp(look, G.ease(5, dt)); spanNow = G.lerp(spanNow, span, G.ease(5, dt)); view();
      shake = Math.max(0, shake - dt); if (!G.calm) cam.position.x += Math.sin(time * 70) * shake * 0.4;
      scene.sun.position.set(focus.x - 5, 15, 12); scene.sun.target.position.set(focus.x, 3, 0); fx.update(dt);
    };
    const view = () => G.fit(cam, focus, 9, spanNow, v3(-0.12, 0.16, 1), 0.1, 0.05);

    const ray = new T.Raycaster(), nd = new T.Vector2(), plane = new T.Plane(v3(0, 0, 1), -0.6), hitAt = v3(0, 0, 0);
    const world = e => { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(nd, cam); return ray.ray.intersectPlane(plane, hitAt); };
    const roomAt = e => {
      const w = world(e), tw = towers[st.at]; if (!w || !tw || Math.abs(w.x - tw.x) > W / 2 + 0.2) return null;
      return tw.rooms.find(q => !q.cleared && w.y > q.box.position.y - 0.05 && w.y < q.box.position.y + H) || null;
    };
    const show = e => { const q = !busy && !st.done && roomAt(e); glow.visible = !!q; if (q) glow.position.set(towers[st.at].x, q.box.position.y + H / 2, 1); };
    return {
      scene, cam, st, data, towers, go, update, resize: view,
      hint: 'Drag the knight to a room, or tap it. Clear every room. Order matters.',
      status: () => `Tower ${Math.min(st.at + 1, towers.length)}/${towers.length}`,
      down(e) { const w = world(e); if (!busy && !st.done && w && Math.hypot(w.x - hero.position.x, w.y - hero.position.y - 0.6) < 1) drag = hero.position.clone(); show(e); },
      move(e) { if (drag) { const w = world(e); if (w) hero.position.set(w.x, w.y - 0.5, 1.4); } show(e); },
      up(e) { const q = roomAt(e); if (q) { drag = null; go(q); } else if (drag) { hero.position.copy(drag); drag = null; } glow.visible = false; },
    };
  };
})();
