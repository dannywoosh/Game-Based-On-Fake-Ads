// GATE RUSH: drag the army, shoot the gates, regret the red one.
(function () {
  const T = THREE, ROAD = 4, SHOW = 130, HORDE_SHOW = 70, BULLETS = 220;
  const S = G.shape, p = G.part;

  G.modes.runner = level => {
    const rand = G.rng(level * 991 + 5);
    const track = G.makeTrack(level, rand);
    const scene = G.makeScene(0x7fd4ff, 17, [38, 85]);
    const cam = new T.PerspectiveCamera(55, 1, 0.1, 160);
    const fx = G.bursts(scene);
    const st = { n: G.START, weapon: 0, x: 0, tx: 0, d: 0, done: null, reason: '', time: 0, speed: 8 };
    const len = track.bossAt + 60;

    // ----- world -----
    const water = new T.Mesh(new T.PlaneGeometry(300, len + 260), G.mat(0x1fa7e8, { roughness: 0.25 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, -2.2, -len / 2); water.receiveShadow = true; scene.add(water);
    const road = [p(S.raw(ROAD * 2 + 0.6, 0.6, len + 30), 0xc3bbd6, [0, -0.3, -len / 2 + 15])];
    for (const x of [-ROAD - 0.35, ROAD + 0.35]) road.push(p(S.raw(0.35, 0.95, len + 30), 0xff5a4d, [x, -0.1, -len / 2 + 15]));
    for (let z = 10; z > -len; z -= 4) road.push(p(S.raw(0.16, 0.02, 1.8), 0xf4f0ff, [0, 0.01, z]));
    for (let z = 5; z > -len; z -= 12) road.push(p(S.tube(0.7, 0.9, 6, 10), 0xb9b0cc, [-3, -3.4, z]), p(S.tube(0.7, 0.9, 6, 10), 0xb9b0cc, [3, -3.4, z]));
    scene.add(G.model(road));
    const isle = G.bake([p(S.tube(3, 3.6, 1.6, 9), 0xf3d58a, [0, -2, 0]), p(S.tube(2.6, 3, 0.7, 9), 0x59c23d, [0, -1, 0]),
      p(S.tube(0.22, 0.34, 2.6, 7), 0x94633a, [0.3, 0.5, 0], [0, 0, 0.12]), ...[0, 1, 2, 3, 4, 5].map(i => p(S.cone(0.4, 2, 5), 0x2f9e3a, [0.1 + Math.sin(i * 1.05) * 0.85, 1.75, Math.cos(i * 1.05) * 0.85], [Math.cos(i * 1.05) * 1.9, 0, -Math.sin(i * 1.05) * 1.9], [1, 1, 0.4])),
      p(S.ball(0.6, 7), 0x9d94ad, [-1.4, -0.5, 0.6])]);
    const isles = G.crowd(isle, 40); scene.add(isles);
    const o = new T.Object3D();
    for (let i = 0; i < 40; i++) {
      o.position.set((i % 2 ? 1 : -1) * (9 + rand() * 13), 0, 8 - i * len / 38); o.rotation.y = rand() * 6; o.scale.setScalar(0.8 + rand() * 0.9);
      o.updateMatrix(); isles.setMatrixAt(i, o.matrix);
    }
    isles.count = 40;

    // ----- army and bullets -----
    const men = G.crowd(G.geo.soldier(), SHOW); scene.add(men);
    const foes = G.crowd(G.geo.grunt(), HORDE_SHOW * 5); scene.add(foes);
    const shots = G.crowd(S.pill(0.07, 0.35).rotateX(Math.PI / 2), BULLETS, new T.MeshBasicMaterial({ color: 0xffe23d })); shots.castShadow = false; scene.add(shots);
    const bullets = []; let shotClock = 0;
    const tag = G.label(st.n, { size: 1, bg: '#1668e8', stroke: null }); scene.add(tag);
    const spot = i => { const r = 0.34 * Math.sqrt(i), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const shown = () => Math.min(st.n, SHOW);
    const radius = () => Math.min(2.6, 0.34 * Math.sqrt(shown()) + 0.2);

    // ----- obstacles -----
    const gateMat = good => new T.MeshBasicMaterial({ color: good ? 0x1f8dff : 0xff3344, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false });
    const paneGeo = new T.PlaneGeometry(ROAD - 0.25, 2.3);
    const isGood = g => g.op === '+' || g.op === 'x';
    const barrelGeo = () => G.bake([p(S.tube(0.85, 0.85, 1.7, 18), 0xb8692c, [0, 0.85, 0]), p(S.tube(0.95, 0.95, 0.9, 18), 0xcf7d38, [0, 0.85, 0]),
      ...[0.35, 1.35].map(y => p(S.tube(0.94, 0.94, 0.16, 18), 0x5b5f70, [0, y, 0]))]);
    const gunGeo = () => G.bake([p(S.box(0.2, 0.28, 1.1, 0.04), 0x2b2f42, [0, 0, 0]), p(S.tube(0.08, 0.08, 0.6), 0xffc21a, [0, 0.04, 0.8], [1.57, 0, 0]), p(S.box(0.14, 0.4, 0.2, 0.04), 0xffc21a, [0, -0.28, -0.2], [0.3, 0, 0])]);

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
        e.g.add(G.model([-ROAD, 0, ROAD].map(x => p(S.tube(0.12, 0.12, 2.7), 0xffffff, [x, 1.3, 0]))));
      } else if (e.type === 'horde') {
        e.hw = e.narrow ? 1.5 : 2.3; e.x0 = e.x; e.shown0 = Math.min(e.n, HORDE_SHOW);
        e.spots = Array.from({ length: HORDE_SHOW }, () => [(rand() * 2 - 1) * e.hw, -rand() * Math.min(5, 1.2 + e.shown0 * 0.07)]);
        e.l = G.label(e.n, { size: 1, bg: '#d81f36', stroke: null }); e.l.position.set(e.x, 2.1, 0.3); e.g.add(e.l);
      } else if (e.type === 'barrel') {
        const b = e.body = G.mesh(barrelGeo()); b.position.x = e.x;
        e.l = G.label(e.hp, { size: 1.1, flat: true }); e.l.position.set(e.x, 0.9, 1);
        e.prize = e.loot === 'gun' ? G.mesh(gunGeo()) : G.char('soldier');
        e.prize.position.set(e.x, 2.4, 0); e.g.add(b, e.l, e.prize);
      } else {
        const teeth = Array.from({ length: 12 }, (_, i) => p(S.cone(0.22, 0.5, 4), 0xdfe5f0, [Math.cos(i * Math.PI / 6) * 1.1, Math.sin(i * Math.PI / 6) * 1.1, 0], [0, 0, i * Math.PI / 6 - Math.PI / 2]));
        e.body = G.model([p(S.tube(1.1, 1.1, 0.16, 24), 0xb8c0d0, [0, 0, 0], [1.57, 0, 0]), p(S.tube(0.35, 0.35, 0.3), 0xff3344, [0, 0, 0], [1.57, 0, 0]), ...teeth]);
        e.body.position.y = 0.55; e.g.add(e.body, G.model([p(S.raw(ROAD * 2, 0.03, 0.4), 0x43405a, [0, 0.02, 0])])); e.tick = 0;
      }
      return e;
    });

    const boss = { z: -track.bossAt, x: 0, hp: track.bossHp, max: track.bossHp, on: false, slam: 2.2, m: G.char('boss') };
    boss.m.scale.setScalar(1.5); boss.m.position.set(0, 0, boss.z); scene.add(boss.m);
    boss.l = G.label(boss.hp, { size: 1.6, color: '#ffe23d' }); scene.add(boss.l);
    const zone = new T.Mesh(new T.CircleGeometry(1.7, 32), new T.MeshBasicMaterial({ color: 0xff1f3a, transparent: true, opacity: 0.5, depthWrite: false }));
    zone.rotation.x = -Math.PI / 2; zone.position.y = 0.04; zone.visible = false; scene.add(zone);
    let slamT = 0, shake = 0;

    const at = (x, y, z) => new T.Vector3(x, y, z);
    const setN = (n, why) => {
      const diff = Math.round(n) - st.n; st.n = Math.max(0, Math.round(n));
      if (st.n <= 0 && !st.done) { st.done = 'lose'; st.reason = why || 'You ran out of army.'; }
      return diff;
    };
    const hurt = (k, why) => { if (k > 0) { fx.add(at(st.x, 0.6, -st.d), 0x2f8bff, Math.min(14, 3 + k)); setN(st.n - k, why); G.sfx('hit', 0.09); } };

    // A bullet hit something at (x, z)? Deal damage and say yes.
    const strike = b => {
      for (const e of items) {
        if (e.gone || Math.abs(b.z - e.z) > 1.1) continue;
        if (e.type === 'gates') {
          const i = b.x < 0 ? 0 : 1, g = e.pair[i], v = e.views[i];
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
        if (e.type === 'barrel' && Math.abs(b.x - e.x) < 1.05) {
          e.hp -= b.dmg; e.body.scale.setScalar(1.06); fx.add(at(b.x, 1, b.z), 0xffb35a, 1, { speed: 3 });
          if (e.hp <= 0) loot(e);
          return true;
        }
      }
      if (boss.on && Math.abs(b.z - boss.z) < 1.2 && Math.abs(b.x - boss.x) < 1.7) {
        boss.hp -= b.dmg; fx.add(at(b.x, 1.6, b.z + 0.8), 0xffe23d, 1, { speed: 4 });
        boss.m.scale.setScalar(1.55);
        return true;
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
      let drawn = 0;
      for (const e of items) {
        if (e.gone) continue;
        const gap = -st.d - e.z;            // distance still ahead of us
        if (gap < -9) { e.gone = true; e.g.visible = false; continue; }
        if (e.type === 'gates') {
          e.views.forEach(q => { const s = G.lerp(q.l.scale.x, 1.55, G.ease(12, dt)); q.l.scale.set(s, s, 1); });
          if (run && gap <= 0) {
            const g = e.pair[st.x < 0 ? 0 : 1], diff = setN(G.applyGate(st.n, g), 'You subtracted yourself out of existence.');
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
          if (gap < 60) {
            const c = Math.min(Math.ceil(e.n / e.n0 * e.shown0) || 0, e.shown0, HORDE_SHOW);
            for (let i = 0; i < c && drawn < HORDE_SHOW * 5; i++) {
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
        } else {
          e.sx = Math.sin(st.time * e.speed + e.phase) * (ROAD - 1); e.body.position.x = e.sx; e.body.rotation.z -= dt * 9;
          e.tick -= dt;
          if (run && gap < R + 0.2 && gap > -R - 0.2 && e.tick <= 0) {
            let hit = 0; const c = shown();
            for (let i = 0; i < c; i++) { const [a, b] = spot(i); if (Math.abs(st.x + a - e.sx) < 1.05 && Math.abs(-st.d + b - e.z) < 0.4) hit++; }
            if (hit) { e.tick = 0.12; hurt(Math.ceil(hit * st.n / c), 'You walked into the saw. It was not hiding.'); shake = 0.15; }
          }
        }
      }
      foes.count = drawn; foes.instanceMatrix.needsUpdate = true;

      // ----- boss -----
      const bossGap = -st.d - boss.z;
      if (bossGap < 21 && !boss.on && run) { boss.on = true; G.pop('BOSS!', at(0, 3, boss.z), cam, 'bad'); G.sfx('boom'); }
      if (boss.on && run) {
        v = 0;
        boss.z += dt * 1.35; boss.x += G.clamp(st.x - boss.x, -1, 1) * dt * 0.7;
        slamT -= dt; boss.slam -= dt;
        if (boss.slam <= 0) { boss.slam = 2.6; slamT = 1; zone.visible = true; zone.position.set(st.x, 0.04, -st.d); }
        if (zone.visible) {
          zone.material.opacity = 0.3 + 0.35 * (1 - slamT);
          if (slamT <= 0) {
            zone.visible = false; shake = 0.4; G.sfx('boom'); fx.add(zone.position, 0xff5533, 24, { speed: 7, size: 0.22 });
            const c = shown(); let hit = 0;
            for (let i = 0; i < c; i++) { const [a, b] = spot(i); if (Math.hypot(st.x + a - zone.position.x, b) < 1.7) hit++; }
            hurt(Math.ceil(hit * st.n / c * 0.4), 'Red circle means move.');
          }
        }
        if (bossGap < R + 1.3) { boss.tick = (boss.tick || 0) - dt; if (boss.tick <= 0) { boss.tick = 0.25; hurt(Math.ceil(st.n * 0.2 + 1), 'Flattened by the guy from the thumbnail.'); shake = 0.2; } boss.z = -st.d - R - 1.3; }
        if (boss.hp <= 0 && !st.done) { st.done = 'win'; G.sfx('boom'); shake = 0.6; fx.add(at(boss.x, 2, boss.z), 0xffc21a, 90, { speed: 10, size: 0.28, life: 1.2 }); boss.m.visible = boss.l.visible = zone.visible = false; }
      }
      boss.m.position.set(boss.x, Math.abs(Math.sin(st.time * 4)) * 0.12, boss.z); boss.m.rotation.z = Math.sin(st.time * 4) * 0.06;
      boss.m.scale.setScalar(G.lerp(boss.m.scale.x, 1.5, G.ease(12, dt)));
      boss.l.position.set(boss.x, 5.9, boss.z); boss.l.set(String(Math.max(0, Math.ceil(boss.hp))));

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
      scene, cam, st, items, boss, track, resize,
      hint: 'Drag to steer. Bigger number good.',
      status: () => boss.on ? 'BOSS' : Math.min(100, Math.round(st.d / track.bossAt * 100)) + '%',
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
