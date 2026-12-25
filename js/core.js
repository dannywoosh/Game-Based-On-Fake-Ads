// Shared kit: renderer, models, labels, particles, sound, save data.
(function () {
  const G = window.G = window.G || {};
  const T = THREE;

  // ---------- save ----------
  const KEY = 'actual-gameplay-v1';
  const fresh = () => ({ coins: 0, level: { runner: 1, pins: 1, tower: 1 }, house: [], mute: false, wins: 0 });
  G.save = fresh();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) G.save = { ...fresh(), ...s, level: { ...fresh().level, ...s.level } }; } catch (e) { /* storage blocked: play without saving */ }
  G.persist = () => { try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { /* same */ } };

  // ---------- maths ----------
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  G.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- renderer ----------
  G.initRenderer = canvas => {
    const r = G.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
  };

  // Scene with sky, fog and a sun whose shadow covers `reach` units.
  G.makeScene = (sky, reach, fog) => {
    const s = new T.Scene();
    s.background = new T.Color(sky);
    if (fog) s.fog = new T.Fog(sky, fog[0], fog[1]);
    s.hemi = new T.HemisphereLight(0xffffff, 0x9a8fb0, 2.1);
    s.add(s.hemi);
    const sun = s.sun = new T.DirectionalLight(0xfff1d6, 2.6);
    sun.position.set(-6, 14, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 60 });
    s.add(sun, sun.target);
    return s;
  };

  // Put the camera where a w x h box round `c` fits inside the screen, minus
  // the given fractions of height at top and bottom that the HUD covers.
  G.fit = (cam, c, w, h, dir, top = 0, bottom = 0) => {
    const W = innerWidth, H = innerHeight, free = 1 - top - bottom;
    cam.aspect = W / H;
    const tan = Math.tan(cam.fov * Math.PI / 360);
    const dist = Math.max(h / 2 / tan / free, w / 2 / tan / cam.aspect);
    cam.position.copy(c).addScaledVector(dir.clone().normalize(), dist);
    cam.lookAt(c);
    cam.setViewOffset(W, H, 0, H * (bottom - top) / 2, W, H);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
  };

  // ---------- models: many coloured shapes baked into one geometry ----------
  const tint = new T.Color();
  // part(geometry, colour, [x,y,z], [rx,ry,rz], scale)
  G.part = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const sc = Array.isArray(scale) ? new T.Vector3(...scale) : new T.Vector3(scale, scale, scale);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), sc));
    tint.set(color);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = tint.r; c[i * 3 + 1] = tint.g; c[i * 3 + 2] = tint.b; }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
  };
  G.bake = parts => {
    const out = new T.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3]]) {
      const arr = new Float32Array(parts.reduce((n, p) => n + p.attributes[name].array.length, 0));
      let o = 0;
      for (const p of parts) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
      out.setAttribute(name, new T.BufferAttribute(arr, size));
    }
    return out;
  };
  G.paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  G.mesh = (geo, mat = G.paint) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
  G.model = parts => G.mesh(G.bake(parts));
  G.mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, ...o });
  G.crowd = (geo, max, mat = G.paint) => {
    const m = new T.InstancedMesh(geo, mat, max);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    return m;
  };

  const S = G.shape = {
    ball: (r, d = 14) => new T.SphereGeometry(r, d, Math.ceil(d * 0.7)),
    pill: (r, l) => new T.CapsuleGeometry(r, l, 4, 12),
    tube: (r1, r2, h, n = 14) => new T.CylinderGeometry(r1, r2, h, n),
    cone: (r, h, n = 14) => new T.ConeGeometry(r, h, n),
    ring: (r, t) => new T.TorusGeometry(r, t, 8, 20),
    raw: (w, h, d) => new T.BoxGeometry(w, h, d),
    // box with soft edges
    box: (w, h, d, r = 0.06) => {
      r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
      const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
      s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 2 });
      g.translate(0, 0, -(d / 2 - r));
      return g;
    },
  };

  // ---------- characters. Feet at y=0, facing +z ----------
  const p = G.part, SKIN = 0xffc79a;
  const face = (y, r, skin) => [
    p(S.ball(r), skin, [0, y, 0]),
    p(S.ball(r * 0.14, 8), 0x1c1420, [-r * 0.36, y + r * 0.1, r * 0.9]),
    p(S.ball(r * 0.14, 8), 0x1c1420, [r * 0.36, y + r * 0.1, r * 0.9]),
  ];
  const legs = (color, x = 0.1, h = 0.12) => [-x, x].map(s => p(S.pill(0.075, h), color, [s, 0.13, 0]));

  G.geo = {
    soldier: () => G.bake([...legs(0x1c4f9c), p(S.pill(0.2, 0.2), 0x2f8bff, [0, 0.48, 0]), ...face(0.88, 0.19, SKIN),
      p(S.ball(0.215), 0x1c5fc4, [0, 0.94, -0.03], [0, 0, 0], [1, 0.8, 1]),
      p(S.box(0.09, 0.11, 0.55, 0.02), 0x2a2a38, [0.2, 0.52, 0.28]), p(S.ball(0.08, 8), SKIN, [0.2, 0.46, 0.2])]),
    grunt: () => G.bake([...legs(0x7d1220), p(S.pill(0.21, 0.2), 0xf03a3a, [0, 0.48, 0]), ...face(0.88, 0.2, 0xff9a86),
      p(S.cone(0.06, 0.2, 8), 0xfff0d8, [-0.15, 1.08, 0], [0, 0, 0.4]), p(S.cone(0.06, 0.2, 8), 0xfff0d8, [0.15, 1.08, 0], [0, 0, -0.4]),
      p(S.pill(0.055, 0.25), 0xf03a3a, [-0.25, 0.62, 0.2], [1.3, 0, 0]), p(S.pill(0.055, 0.25), 0xf03a3a, [0.25, 0.62, 0.2], [1.3, 0, 0])]),
    boss: () => G.bake([...[-0.3, 0.3].map(x => p(S.pill(0.2, 0.3), 0x5a1030, [x, 0.35, 0])),
      p(S.ball(0.85), 0xc4214a, [0, 1.35, 0], [0, 0, 0], [1, 0.95, 0.85]), p(S.ball(0.6), 0xffb08a, [0, 1.2, 0.36], [0, 0, 0], [1, 0.9, 0.7]),
      ...face(2.3, 0.48, 0xe8486a), p(S.box(0.75, 0.1, 0.1, 0.03), 0x3a0c1c, [0, 2.52, 0.42]),
      p(S.cone(0.15, 0.6, 10), 0xfff0d8, [-0.42, 2.75, 0], [0, 0, 0.5]), p(S.cone(0.15, 0.6, 10), 0xfff0d8, [0.42, 2.75, 0], [0, 0, -0.5]),
      p(S.cone(0.06, 0.18, 8), 0xffffff, [-0.16, 2.14, 0.44]), p(S.cone(0.06, 0.18, 8), 0xffffff, [0.16, 2.14, 0.44]),
      p(S.pill(0.2, 0.7), 0xc4214a, [-0.95, 1.45, 0.2], [0.5, 0, -0.4]), p(S.pill(0.2, 0.7), 0xc4214a, [0.95, 1.45, 0.2], [0.5, 0, 0.4]),
      p(S.tube(0.3, 0.14, 1.5, 9), 0x8a5a32, [1.25, 1.75, 0.75], [0.7, 0, 0])]),
    king: () => G.bake([p(S.tube(0.2, 0.4, 0.62), 0xb3202e, [0, 0.31, 0]), p(S.tube(0.41, 0.43, 0.12), 0xffffff, [0, 0.06, 0]),
      p(S.box(0.1, 0.6, 0.05, 0.02), 0xffffff, [0, 0.33, 0.31], [-0.32, 0, 0]),
      ...face(0.84, 0.27, SKIN), p(S.ball(0.21), 0xf4f0ea, [0, 0.7, 0.14], [0, 0, 0], [1, 1.05, 0.7]), p(S.ball(0.07, 8), 0xff9c7a, [0, 0.83, 0.28]),
      p(S.tube(0.23, 0.2, 0.14), 0xffc21a, [0, 1.09, 0]),
      ...[0, 1, 2, 3, 4, 5].map(i => p(S.cone(0.06, 0.15, 6), 0xffc21a, [Math.sin(i * 1.047) * 0.19, 1.22, Math.cos(i * 1.047) * 0.19])),
      p(S.pill(0.065, 0.24), 0xb3202e, [-0.3, 0.5, 0.1], [0.4, 0, -0.6]), p(S.pill(0.065, 0.24), 0xb3202e, [0.3, 0.5, 0.1], [0.4, 0, 0.6])]),
    goblin: () => G.bake([...legs(0x5a3a1e), p(S.pill(0.22, 0.14), 0x8a5a32, [0, 0.42, 0]), ...face(0.8, 0.26, 0x6cc23a),
      p(S.cone(0.09, 0.38, 8), 0x5aa82e, [-0.36, 0.86, 0], [0, 0, 1.25]), p(S.cone(0.09, 0.38, 8), 0x5aa82e, [0.36, 0.86, 0], [0, 0, -1.25]),
      p(S.cone(0.05, 0.16, 8), 0x5aa82e, [0, 0.78, 0.3], [1.5, 0, 0]), p(S.cone(0.03, 0.08, 6), 0xffffff, [0.08, 0.68, 0.24]),
      p(S.tube(0.1, 0.05, 0.6, 8), 0x6b4424, [0.34, 0.62, 0.16], [0.5, 0, -0.2])]),
    knight: () => G.bake([...legs(0x59657a), p(S.pill(0.22, 0.22), 0x2f8bff, [0, 0.5, 0]), p(S.box(0.36, 0.22, 0.4, 0.05), 0xc9d4e4, [0, 0.62, 0]),
      ...face(0.95, 0.23, SKIN), p(S.ball(0.26), 0xc9d4e4, [0, 1.02, -0.05], [0, 0, 0], [1, 0.9, 1]), p(S.ball(0.1, 8), 0xff3b3b, [0, 1.32, -0.08], [0, 0, 0], [0.7, 1.5, 1]),
      p(S.box(0.09, 0.8, 0.03, 0.01), 0xf2f7ff, [0.36, 0.95, 0.22], [0.3, 0, -0.15]), p(S.box(0.26, 0.06, 0.08, 0.02), 0xffc21a, [0.31, 0.58, 0.1], [0.3, 0, -0.15]),
      p(S.box(0.34, 0.42, 0.07, 0.03), 0xffc21a, [-0.32, 0.54, 0.16], [0, -0.3, 0])]),
    orc: () => G.bake([...legs(0x4a3524, 0.15), p(S.pill(0.32, 0.18), 0x4f8f3a, [0, 0.55, 0]), ...face(1.05, 0.27, 0x5fae45),
      p(S.cone(0.05, 0.15, 6), 0xffffff, [-0.1, 0.95, 0.25]), p(S.cone(0.05, 0.15, 6), 0xffffff, [0.1, 0.95, 0.25]),
      p(S.tube(0.24, 0.26, 0.14), 0x4a4a58, [0, 1.24, 0]), p(S.cone(0.06, 0.2, 6), 0xd8d8e4, [0, 1.4, 0]),
      p(S.tube(0.04, 0.04, 1), 0x6b4424, [0.45, 0.8, 0.2]), p(S.box(0.36, 0.3, 0.06, 0.02), 0xc8ccd8, [0.52, 1.2, 0.2])]),
    skeleton: () => G.bake([...legs(0xe8e4d4), p(S.pill(0.08, 0.35), 0xe8e4d4, [0, 0.5, 0]),
      ...[0.42, 0.54, 0.66].map(y => p(S.ring(0.15, 0.035), 0xf6f2e4, [0, y, 0], [1.57, 0, 0])), ...face(0.98, 0.23, 0xf6f2e4),
      p(S.box(0.07, 0.75, 0.03, 0.01), 0x9aa6b8, [0.34, 0.85, 0.2], [0.3, 0, -0.1])]),
    dragon: () => G.bake([p(S.ball(0.6), 0x8a3cff, [0, 0.62, 0], [0, 0, 0], [1, 0.95, 1.15]), p(S.ball(0.42), 0xffd98a, [0, 0.5, 0.36], [0, 0, 0], [0.9, 1, 0.8]),
      ...face(1.35, 0.38, 0x9a55ff), p(S.box(0.4, 0.24, 0.35, 0.1), 0x9a55ff, [0, 1.22, 0.4]),
      p(S.cone(0.09, 0.32, 8), 0xffd98a, [-0.2, 1.78, -0.05], [0, 0, 0.3]), p(S.cone(0.09, 0.32, 8), 0xffd98a, [0.2, 1.78, -0.05], [0, 0, -0.3]),
      p(S.cone(0.45, 1.1, 3), 0xc79aff, [-0.8, 1.05, -0.2], [0, 0.3, 1], [1, 1, 0.15]), p(S.cone(0.45, 1.1, 3), 0xc79aff, [0.8, 1.05, -0.2], [0, -0.3, -1], [1, 1, 0.15]),
      p(S.cone(0.25, 1, 8), 0x8a3cff, [0, 0.35, -0.9], [-1.4, 0, 0]), ...[-0.3, 0.3].map(x => p(S.ball(0.2), 0x7a2cf0, [x, 0.12, 0.4]))]),
  };
  const cache = {};
  G.char = name => G.mesh(cache[name] = cache[name] || G.geo[name]());

  // ---------- text in the world ----------
  G.FONT = '"Lilita One", "Arial Black", sans-serif';
  G.label = (text, { size = 1, color = '#fff', stroke = '#1c1430', bg = null, flat = false } = {}) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const cx = cv.getContext('2d'), tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const obj = flat
      ? new T.Mesh(new T.PlaneGeometry(2, 1), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
      : new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    obj.scale.set(flat ? size : size * 2, size, 1);
    if (!flat) obj.renderOrder = 10;
    let last;
    obj.set = (t, col = color) => {
      const key = t + col; if (key === last) return; last = key;
      cx.clearRect(0, 0, 256, 128);
      let px = 92; cx.font = px + 'px ' + G.FONT;
      const w = cx.measureText(t).width; if (w > 220) { px *= 220 / w; cx.font = px + 'px ' + G.FONT; }
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
      if (bg) { cx.fillStyle = bg; cx.beginPath(); cx.roundRect(8, 14, 240, 100, 30); cx.fill(); }
      if (stroke) { cx.lineWidth = 16; cx.strokeStyle = stroke; cx.strokeText(t, 128, 68); }
      cx.fillStyle = col; cx.fillText(t, 128, 68);
      tex.needsUpdate = true;
    };
    obj.set(String(text));
    return obj;
  };

  // ---------- particle bursts ----------
  G.bursts = (scene, max = 240) => {
    const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), max);
    m.frustumCulled = false; scene.add(m);
    const list = Array.from({ length: max }, () => ({ life: 0, v: new T.Vector3(), p: new T.Vector3(), s: 0, t: 1, g: 1 }));
    const o = new T.Object3D(), c = new T.Color(); let next = 0;
    list.forEach((_, i) => m.setColorAt(i, c));
    return {
      add(pos, color, n = 10, { speed = 4, size = 0.13, life = 0.6, gravity = 12 } = {}) {
        for (let k = 0; k < n; k++) {
          const i = next++ % max, q = list[i];
          q.p.copy(pos); q.v.randomDirection().multiplyScalar(speed * (0.4 + Math.random() * 0.8)); q.v.y += speed * 0.4;
          q.life = q.t = life * (0.6 + Math.random() * 0.6); q.s = size * (0.6 + Math.random() * 0.8); q.g = gravity;
          m.setColorAt(i, c.set(color));
        }
        m.instanceColor.needsUpdate = true;
      },
      update(dt) {
        list.forEach((q, i) => {
          if (q.life > 0) { q.life -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); }
          o.position.copy(q.p); o.rotation.set(q.life * 6, q.life * 4, 0); o.scale.setScalar(q.life > 0 ? q.s * Math.min(1, q.life / q.t * 2) : 0);
          o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      },
    };
  };

  // Free GPU memory of a finished level; shared models and materials stay.
  G.dispose = scene => {
    const keep = new Set(Object.values(cache));
    scene.traverse(o => {
      if (o.geometry && !keep.has(o.geometry) && !o.isSprite) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      for (const m of [].concat(o.material || [])) if (m !== G.paint) { m.map?.dispose(); m.dispose(); }
    });
    scene.sun?.shadow.map?.dispose();
  };

  // ---------- floating text over the scene ----------
  const v = new T.Vector3();
  G.pop = (text, pos, cam, cls = '') => {
    v.copy(pos).project(cam);
    const el = document.createElement('div');
    el.className = 'pop ' + cls; el.textContent = text;
    el.style.left = (v.x + 1) * 50 + '%'; el.style.top = (1 - v.y) * 50 + '%';
    document.getElementById('pops').append(el);
    setTimeout(() => el.remove(), cls === 'say' ? 3000 : 900);
  };

  // ---------- sound: all synthesised ----------
  let ac, noiseBuf;
  G.unlockAudio = () => {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    } catch (e) { /* no audio here */ }
  };
  const tone = (f, len, { type = 'square', to = f, vol = 0.08, at = 0 } = {}) => {
    if (!ac || G.save.mute) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  };
  const noise = (len, freq, vol = 0.15) => {
    if (!ac || G.save.mute) return;
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + len);
  };
  const lastAt = {};
  const SOUNDS = {
    tap: () => tone(520, 0.07, { to: 760 }),
    shoot: () => tone(880, 0.05, { to: 260, vol: 0.018 }),
    good: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'triangle', at: i * 0.05, vol: 0.14 })),
    bad: () => tone(220, 0.3, { type: 'sawtooth', to: 70 }),
    coin: () => { tone(990, 0.05, { vol: 0.04 }); tone(1480, 0.12, { at: 0.05, vol: 0.04 }); },
    pin: () => { noise(0.12, 5000, 0.12); tone(300, 0.15, { to: 900, type: 'triangle', vol: 0.14 }); },
    sizzle: () => noise(0.25, 7000, 0.05),
    boom: () => { noise(0.5, 1200, 0.35); tone(120, 0.4, { to: 30, type: 'sine', vol: 0.3 }); },
    hit: () => { noise(0.1, 2500, 0.2); tone(200, 0.1, { to: 80, vol: 0.1 }); },
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, { at: i * 0.11, type: 'triangle', vol: 0.16 })),
    lose: () => [392, 370, 349, 294].forEach((f, i) => tone(f, 0.35, { at: i * 0.24, type: 'sawtooth', to: f * 0.94, vol: 0.07 })),
  };
  G.sfx = (name, gap = 0.04) => {
    const now = performance.now() / 1000;
    if (now - (lastAt[name] || 0) < gap) return;
    lastAt[name] = now; SOUNDS[name]();
  };

  G.modes = {};
})();
