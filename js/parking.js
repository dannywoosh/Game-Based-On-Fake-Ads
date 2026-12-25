// PARKING PANIC: tap a car and it drives off the way it faces. Granny has right of way.
(function () {
  const T = THREE, S = G.shape, p = G.part, M = G.metal;
  const PAINTS = [0xff4a55, 0x2f8bff, 0xffc21a, 0x3ccf6a, 0xb45fff, 0xff8a2a, 0xffffff, 0x25c4c4];
  // Vehicles face +z, centred on x and z. Also used by the hole.
  G.vehicle = (kind, color, arrow = false) => {
    const long = kind === 'bus' || kind === 'truck', L = long ? 2.65 : 1.7, W = 0.82, glass = 0x2b3a55, bits = [];
    const wheel = z => [-1, 1].forEach(s => bits.push(p(S.tube(0.17, 0.17, 0.14, 14), 0x23202e, [s * W * 0.46, 0.17, z], [0, 0, 1.57]), p(S.tube(0.08, 0.08, 0.16, 10), M(0xd8dde8), [s * W * 0.46, 0.17, z], [0, 0, 1.57])));
    wheel(L * 0.31); wheel(-L * 0.31);
    let top = 0.82;
    if (kind === 'bus') { top = 1.05; bits.push(p(S.box(W, 0.82, L, 0.12), color, [0, 0.58, 0]), p(S.box(W + 0.02, 0.28, L * 0.8, 0.03), glass, [0, 0.74, -0.05]), p(S.box(W * 0.84, 0.36, 0.05, 0.02), glass, [0, 0.72, L / 2]), p(S.box(W + 0.03, 0.06, L * 0.96, 0.02), 0xffffff, [0, 0.42, 0])); for (let z = -0.8; z < 1; z += 0.42) bits.push(p(S.box(W + 0.04, 0.3, 0.06, 0.01), color, [0, 0.74, z])); }
    else if (kind === 'truck') { top = 1.17; bits.push(p(S.box(W, 0.2, L, 0.05), 0x3a3a4c, [0, 0.27, 0]), p(S.box(W, 0.62, 0.72, 0.12), color, [0, 0.62, L / 2 - 0.38]), p(S.box(W * 0.84, 0.28, 0.05, 0.02), glass, [0, 0.72, L / 2]), p(S.box(W + 0.02, 0.24, 0.3, 0.02), glass, [0, 0.72, L / 2 - 0.36]), p(S.box(W + 0.04, 0.84, L - 0.86, 0.05), 0xf2f0fa, [0, 0.75, -0.42]), p(S.box(W + 0.06, 0.16, L - 0.84, 0.03), color, [0, 0.55, -0.42])); }
    else {
      bits.push(p(S.box(W, 0.34, L, 0.13), color, [0, 0.36, 0]), p(S.box(W * 0.86, 0.34, L * 0.5, 0.12), glass, [0, 0.62, -0.08]), p(S.box(W * 0.8, 0.08, L * 0.42, 0.03), color, [0, 0.78, -0.08]), ...[-1, 1].map(s => p(S.ball(0.06, 8), color, [s * W * 0.54, 0.55, 0.3])));
      if (kind === 'taxi') bits.push(p(S.box(0.34, 0.14, 0.16, 0.03), 0x23202e, [0, 0.88, 0.2]), p(S.box(W + 0.02, 0.08, L * 0.8, 0.02), 0x23202e, [0, 0.38, 0]));
      if (kind === 'police') bits.push(p(S.box(0.24, 0.12, 0.14, 0.03), 0xff3344, [-0.13, 0.87, 0.2]), p(S.box(0.24, 0.12, 0.14, 0.03), 0x2f8bff, [0.13, 0.87, 0.2]), p(S.box(W + 0.02, 0.2, 0.6, 0.02), 0xffffff, [0, 0.37, -0.05]));
    }
    bits.push(p(S.box(W * 0.9, 0.1, 0.08, 0.03), M(0xc4cad8), [0, 0.22, L / 2]), p(S.box(W * 0.9, 0.1, 0.08, 0.03), M(0xc4cad8), [0, 0.22, -L / 2]));
    [-1, 1].forEach(s => bits.push(p(S.ball(0.075, 10), 0xfff6c0, [s * 0.27, 0.4, L / 2 - 0.01], [0, 0, 0], [1, 1, 0.5]), p(S.box(0.16, 0.09, 0.04, 0.01), 0xd81f36, [s * 0.27, 0.42, -L / 2])));
    if (arrow) { const w = color === 0xffffff || kind === 'truck' ? 0x2a2140 : 0xffffff, z = kind === 'truck' ? -0.4 : -0.08; bits.push(p(S.raw(0.13, 0.03, 0.34), w, [0, top + 0.01, z - 0.1]), p(new T.ConeGeometry(0.22, 0.3, 3), w, [0, top + 0.01, z + 0.18], [Math.PI / 2, 0, 0], [1, 1, 0.1])); }
    return G.bake(bits);
  };

  G.modes.parking = level => {
    const rand = G.rng(level * 517 + 3), lot = G.makeLot(level, rand), { w, h } = lot, any = a => a[Math.floor(rand() * a.length)];
    const night = level % 4 === 0, sky = night ? 0x2f2a63 : [0x9adcf0, 0xffcf9a, 0xb9e08a][level % 3];
    const scene = G.makeScene(sky, Math.max(w, h) * 0.75 + 4), cam = new T.PerspectiveCamera(30, 1, 0.1, 140), fx = G.bursts(scene);
    const st = { done: null, reason: '', bonus: 0, hearts: 3, taps: 0 };
    // Grid cell (0, 0) is the far left; world origin is the middle of the lot.
    const X = x => x - (w - 1) / 2, Z = y => y - (h - 1) / 2, STRIP = 1.05, RING = 2.3;
    const hx = w / 2 + RING, hz = h / 2 + RING;

    // ----- lot, pavement, ring road, scenery -----
    const g = [p(S.raw(90, 0.2, 90), night ? 0x3a5a6a : 0x86cf5a, [0, -0.2, 0]), p(S.raw(w + 6.1, 0.1, h + 6.1), 0x5a5870, [0, -0.09, 0]), p(S.raw(w + 3.1, 0.12, h + 3.1), 0xb4acc8, [0, -0.05, 0]), p(S.raw(w + 0.9, 0.12, h + 0.9), 0x6a6884, [0, -0.02, 0]), p(S.raw(1.7, 0.1, 30), 0x5a5870, [0, -0.085, -hz - 14.5])];
    for (let x = 0; x <= w; x++) g.push(p(S.raw(0.05, 0.02, h), 0x8683a0, [x - w / 2, 0.045, 0]));
    for (let y = 0; y <= h; y++) g.push(p(S.raw(w, 0.02, 0.05), 0x8683a0, [0, 0.045, y - h / 2]));
    for (let t = -hx; t < hx; t += 1) for (const s of [-1, 1]) g.push(p(S.raw(0.5, 0.02, 0.07), 0xffe07a, [t + 0.3, -0.03, s * hz]));
    for (let t = -hz; t < hz; t += 1) for (const s of [-1, 1]) g.push(p(S.raw(0.07, 0.02, 0.5), 0xffe07a, [s * hx, -0.03, t + 0.3]));
    const tree = (x, z, s = 1) => g.push(p(S.tube(0.1, 0.14, 0.7, 8), 0x8a5a32, [x, 0.3 * s, z], [0, 0, 0], s), p(S.ball(0.5, 12), 0x3fa84a, [x, 1.0 * s, z], [0, 0, 0], s), p(S.ball(0.36, 12), 0x5cc45c, [x + 0.18 * s, 1.35 * s, z + 0.1], [0, 0, 0], s));
    lot.trees.forEach(t => { g.push(p(S.box(0.92, 0.16, 0.92, 0.05), 0xe8e2f0, [X(t.x), 0.08, Z(t.y)]), p(S.box(0.76, 0.18, 0.76, 0.04), 0x6fbf4a, [X(t.x), 0.09, Z(t.y)])); tree(X(t.x), Z(t.y), 0.85); });
    for (let i = 0; i < 46; i++) { const a = rand() * 6.28, r = 1.35 + rand() * 1.1, x = Math.cos(a) * (hx + 1) * r * 1.2, z = Math.sin(a) * (hz + 1) * r; if (Math.abs(x) > hx + 1.6 || Math.abs(z) > hz + 1.6) if (Math.abs(x) > 2) tree(x, z, 1 + rand() * 0.7); }
    for (const s of [-1, 1]) g.push(p(S.box(0.3, 2.2, 0.3, 0.05), 0xff4a55, [s * 1.2, 1, -hz - 1.3])); g.push(p(S.box(3, 0.6, 0.3, 0.08), 0xff4a55, [0, 2.2, -hz - 1.3]));
    const ground = G.model(g); scene.add(ground);
    const sign = G.label('EXIT', { size: 0.6, stroke: null, flat: true }); sign.scale.set(0.8, 0.8, 1); sign.position.set(0, 2.18, -hz - 1.13); scene.add(sign);

    // ----- cars -----
    const cars = lot.cars.map((c, i) => {
      const kind = c.len === 3 ? any(['bus', 'truck']) : any(['car', 'car', 'car', 'taxi', 'police']), color = kind === 'taxi' ? 0xffc21a : kind === 'police' ? 0x2a3f8a : any(PAINTS);
      const [dx, dz] = G.CAR_DIRS[c.dir], m = G.mesh(G.vehicle(kind, color, true));
      const x = X(c.x) - dx * (c.len - 1) / 2, z = Z(c.y) - dz * (c.len - 1) / 2;
      m.position.set(x, 0.04, z); m.rotation.y = Math.atan2(dx, dz); m.userData.i = i; scene.add(m);
      const car = { c, m, x, z, dx, dz, half: c.len / 2, state: 'parked', t: 0, shake: 0 };
      if (c.bomb) { car.fuse = c.bomb; car.tag = G.label(c.bomb, { size: 0.95, color: '#fff', bg: '#d81f36', stroke: null }); car.tag.position.set(x, 1.9, z); scene.add(car.tag); }
      return car;
    });
    // ----- grannies patrol the pavement between the lot and the road -----
    const gx = w / 2 + STRIP, gz = h / 2 + STRIP, around = s => {
      const a = 2 * gx, b = 2 * gz, P = 2 * (a + b); s = ((s % P) + P) % P;
      if (s < a) return [-gx + s, -gz, 1, 0]; if ((s -= a) < b) return [gx, -gz + s, 0, 1]; if ((s -= b) < a) return [gx - s, gz, -1, 0]; return [-gx, gz - (s - a), 0, -1];
    };
    const grannies = Array.from({ length: lot.grannies }, (_, i) => { const m = G.char('granny'); m.scale.setScalar(1.05); m.walk(true); scene.add(m); return { m, s: i * (gx + gz) * 2 + rand() * 4, cross: 0, x: 0, z: 0 }; });

    // Way out: straight over the pavement, round the ring the short way, through the gate.
    const route = car => {
      const pts = [[car.x, car.z]], ends = car.dx ? [car.dx * hx, car.z] : [car.x, car.dz * hz]; pts.push(ends);
      const side = ends[0] >= 0 ? 1 : -1;
      if (car.dz === 1) pts.push([side * hx, hz], [side * hx, -hz]); else if (car.dx) pts.push([side * hx, -hz]);
      pts.push([0, -hz], [0, -hz - 22]);
      return pts;
    };
    const along = (pts, d) => {
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, Math.atan2(b[0] - a[0], b[1] - a[1])]; d -= l; }
      return null;
    };
    let time = 0, end = 0;
    const v3 = (x, y, z) => new T.Vector3(x, y, z);
    const hurt = (why, at) => { st.hearts--; G.sfx('hit'); G.pop(why, at, cam, 'bad'); if (st.hearts <= 0 && !st.done) { st.done = 'lose'; st.reason = 'No hearts left. The insurance company has questions.'; } };
    const tap = car => {
      if (st.done || end || car.state !== 'parked') return false;
      const { free, hit } = G.lookAhead(lot, car.c); st.taps++;
      if (hit) { Object.assign(car, { state: 'bump', t: 0, reach: free + 0.12, hit, told: false }); G.sfx('engine'); }
      else { car.c.gone = true; car.state = 'leaving'; car.t = 0; car.pts = route(car); if (car.tag) car.tag.visible = false; G.sfx('engine'); G.sfx('honk', 0.5); }
      for (const q of cars) if (q.fuse && !q.c.gone) {
        q.fuse--; q.tag.set(String(q.fuse), q.fuse < 4 ? '#ffe23d' : '#fff');
        if (q.fuse <= 0) { end = 1; st.done = 'lose'; st.reason = 'That car had a timer on it. A big one.'; const at = v3(q.x, 0.8, q.z); fx.add(at, 0xff7a1a, 70, { speed: 10, size: 0.35 }); fx.add(at, 0xffe07a, 40, { speed: 7, size: 0.28 }); G.sfx('boom'); G.pop('BOOM', at, cam, 'bad'); q.m.visible = q.tag.visible = false; }
      }
      return true;
    };
    const update = dt => {
      time += dt;
      for (const q of grannies) {
        if (q.cross > 0) { q.cross -= dt; q.m.rotation.z = Math.sin(time * 26) * 0.2; q.m.walk(false); }
        else { q.m.rotation.z = 0; q.m.walk(true); q.s += dt * (0.9 + Math.min(0.5, level * 0.03)); const [x, z, a, b] = around(q.s); q.x = x; q.z = z; q.m.position.set(x, 0.02, z); q.m.rotation.y = Math.atan2(a, b); }
      }
      for (const c of cars) {
        c.t += dt; c.shake = Math.max(0, c.shake - dt);
        if (c.state === 'parked') c.m.rotation.z = c.shake ? Math.sin(time * 40) * 0.09 : 0;
        if (c.tag && c.state === 'parked') c.tag.scale.setScalar(1).multiply(v3(1.9, 0.95, 1)).multiplyScalar(1 + (c.fuse < 4 ? Math.sin(time * 10) * 0.12 : 0));
        if (c.state === 'bump') {
          const k = c.t * 9 < c.reach ? c.t * 9 : Math.max(0, c.reach - (c.t - c.reach / 9) * 4);
          if (!c.told && c.t * 9 >= c.reach) {
            c.told = true; const at = v3(c.x + c.dx * (c.reach + c.half), 0.7, c.z + c.dz * (c.reach + c.half)); fx.add(at, 0xffe23d, 14, { speed: 4 });
            const o = cars.find(q => q.c === c.hit); if (o) o.shake = 0.7; hurt(c.hit.tree ? 'TREE' : 'CRUNCH', at);
          }
          c.m.position.set(c.x + c.dx * k, 0.04, c.z + c.dz * k); if (c.told && k <= 0) c.state = 'parked';
        }
        if (c.state === 'leaving') {
          const d = c.t < 0.5 ? 9 * c.t * c.t : 2.25 + (c.t - 0.5) * 9, q = along(c.pts, d); if (!q) { c.state = 'gone'; c.m.visible = false; continue; }
          const [x, z, a] = q; c.m.position.set(x, 0.04, z); let da = a - c.m.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); c.m.rotation.y += da * G.ease(14, dt);
          if (Math.random() < dt * 14) fx.add(v3(x, 0.2, z), 0xe8e6f4, 1, { speed: 0.8, gravity: -2, size: 0.16 });
          if (d < Math.abs(c.pts[1][0] - c.x) + Math.abs(c.pts[1][1] - c.z) - 0.6) for (const n of grannies) if (n.cross <= 0) {   // only on the way over the pavement
            const ax = (n.x - x) * c.dx + (n.z - z) * c.dz, side = Math.abs((n.x - x) * c.dz) + Math.abs((n.z - z) * c.dx);
            if (Math.abs(ax) < c.half + 0.2 && side < 0.62 && !c.scolded) { c.scolded = true; n.cross = 2; fx.add(v3(n.x, 1, n.z), 0xc4202f, 16, { speed: 4 }); hurt('HANDBAG!', v3(n.x, 1.6, n.z)); }
          }
        }
      }
      if (!st.done && cars.every(c => c.c.gone)) { if (!end) { end = 1e-6; G.sfx('good'); } end += dt; if (end > 1.2) { st.bonus = st.hearts * 10; st.done = 'win'; } }
      fx.update(dt);
    };
    const view = () => G.fit(cam, v3(0, 0.2, -0.2), w + 6.2, (h + 6.4) * 0.92, v3(0, 1, 0.52), innerWidth > innerHeight ? 0.2 : 0.15, 0.03);
    const ray = new T.Raycaster(), nd = new T.Vector2(), v = v3(0, 0, 0);
    const pick = e => {
      nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(nd, cam);
      const hit = ray.intersectObjects(cars.filter(c => c.state === 'parked').map(c => c.m), false)[0]; return hit ? cars[hit.object.userData.i] : null;
    };
    return {
      scene, cam, st, lot, cars, grannies, tap, update, resize: view,
      hint: ['Tap a car. It drives the way it points.', 'Granny is on the pavement. Do not hurry granny.', 'The red number counts taps. Get that car out first.'][Math.min(level, 3) - 1],
      pinAt: () => { const c = cars.find(q => q.state === 'parked' && !G.lookAhead(lot, q.c).hit); v.copy(c.m.position).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
      status: () => `${'♥'.repeat(Math.max(0, st.hearts))} ${cars.filter(c => !c.c.gone).length} cars left`,
      down(e) { const c = pick(e); if (c) tap(c); },
      move(e) { if (e.pointerType === 'mouse') G.renderer.domElement.style.cursor = pick(e) ? 'pointer' : ''; },
      up() {},
    };
  };
})();
