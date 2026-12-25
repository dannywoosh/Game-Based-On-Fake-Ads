// Shared kit: renderer, models, labels, particles, sound, save data.
(function () {
  const G = window.G = window.G || {};
  const T = THREE;

  // ---------- save ----------
  const KEY = 'actual-gameplay-v1';
  const fresh = () => ({ coins: 0, level: { runner: 1, pins: 1, tower: 1, draw: 1, parking: 1, hole: 1 }, house: [], mute: false, wins: 0 });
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
    // small studio to reflect: sky above, warm ground, two bright windows
    const room = new T.Scene(), add = (g, c, x, y, z) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); room.add(m); };
    room.background = new T.Color(0x8fa6c8);
    add(new T.BoxGeometry(20, 0.2, 20), 0x6a5a58, 0, -5, 0); add(new T.BoxGeometry(20, 0.2, 20), 0xdfeaff, 0, 7, 0);
    for (const [x, z] of [[-6, 5], [7, 3]]) add(new T.BoxGeometry(3, 5, 0.2), new T.Color(5, 4.8, 4.4), x, 3, z);
    const pm = new T.PMREMGenerator(r); G.env = pm.fromScene(room, 0.03).texture; pm.dispose();
  };

  // Scene with sky, fog and a sun whose shadow covers `reach` units.
  G.makeScene = (sky, reach, fog) => {
    const s = new T.Scene();
    s.background = new T.Color(sky);
    s.environment = G.env;
    if (fog) s.fog = new T.Fog(sky, fog[0], fog[1]);
    s.hemi = new T.HemisphereLight(0xffffff, 0x9a8fb0, 0.6);
    s.add(s.hemi);
    const sun = s.sun = new T.DirectionalLight(0xfff1d6, 2.1);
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
  // Colours can be plain, or metal(colour) for shiny parts. A part can also
  // swing (legs, arms): { swing: amount, hip: pivot height }, done on the GPU.
  const tint = new T.Color();
  const metal = G.metal = c => ({ metal: c });
  G.part = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, { swing = 0, hip = 0 } = {}) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const sc = Array.isArray(scale) ? new T.Vector3(...scale) : new T.Vector3(scale, scale, scale);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), sc));
    const shiny = color && color.metal !== undefined;
    tint.set(shiny ? color.metal : color);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), l = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { c[i * 3] = tint.r; c[i * 3 + 1] = tint.g; c[i * 3 + 2] = tint.b; l[i * 2] = swing; l[i * 2 + 1] = hip; }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setAttribute('limb', new T.BufferAttribute(l, 2));
    g.setAttribute('shine', new T.BufferAttribute(new Float32Array(n).fill(shiny ? 1 : 0), 1));
    return g;
  };
  G.bake = parts => {
    const out = new T.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['limb', 2], ['shine', 1]]) {
      const arr = new Float32Array(parts.reduce((n, p) => n + p.attributes[name].array.length, 0));
      let o = 0;
      for (const p of parts) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
      out.setAttribute(name, new T.BufferAttribute(arr, size));
    }
    return out;
  };

  G.clock = { value: 0 };
  const LIMB = `float ph = 0.0;
    #ifdef USE_INSTANCING
      ph = float(gl_InstanceID) * 1.7;
    #endif
    float la = limb.x * uSwing * sin(uTime * 11.0 + ph), lc = cos(la), ls = sin(la), ly = transformed.y - limb.y;
    transformed.yz = vec2(limb.y + ly * lc - transformed.z * ls, ly * ls + transformed.z * lc);`;
  const paint = swing => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
    m.userData.keep = true;
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = G.clock; sh.uniforms.uSwing = { value: swing };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 limb; attribute float shine; varying float vShine; uniform float uTime, uSwing;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShine = shine;\n' + LIMB);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShine;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vShine * 0.85; roughnessFactor = mix(roughnessFactor, 0.24, vShine);');
    };
    m.customProgramCacheKey = () => 'paint';
    return m;
  };
  G.paint = paint(0); G.paintIdle = paint(0.12); G.paintRun = paint(1);
  // Dark shell pushed out along the normals: a cartoon outline.
  const inks = [0, 0.12, 1].map(swing => {
    const m = new T.MeshBasicMaterial({ color: 0x1c1430, side: T.BackSide });
    m.userData.keep = true;
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = G.clock; sh.uniforms.uSwing = { value: swing };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 limb; attribute vec3 push; uniform float uTime, uSwing;')
        .replace('#include <begin_vertex>', 'vec3 transformed = position + push * 0.02;\n' + LIMB);
    };
    m.customProgramCacheKey = () => 'ink';
    return m;
  });
  // Smooth normals across hard edges so the outline has no gaps.
  const addPush = geo => {
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, sum = new Map(), keys = [];
    for (let i = 0; i < P.length; i += 3) {
      const k = Math.round(P[i] * 500) + ',' + Math.round(P[i + 1] * 500) + ',' + Math.round(P[i + 2] * 500); keys.push(k);
      const v = sum.get(k) || [0, 0, 0]; v[0] += N[i]; v[1] += N[i + 1]; v[2] += N[i + 2]; sum.set(k, v);
    }
    const out = new Float32Array(P.length);
    keys.forEach((k, i) => { const v = sum.get(k), l = Math.hypot(...v) || 1; for (let j = 0; j < 3; j++) out[i * 3 + j] = v[j] / l; });
    geo.setAttribute('push', new T.BufferAttribute(out, 3));
  };

  G.mesh = (geo, mat = G.paint) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
  G.model = parts => G.mesh(G.bake(parts));
  G.mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, ...o });
  G.crowd = (geo, max, mat = G.paint) => {
    const m = new T.InstancedMesh(geo, mat, max);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    return m;
  };

  let detail = 1;     // crowds are built with fewer triangles
  const seg = n => Math.max(5, Math.round(n * detail));
  const S = G.shape = {
    ball: (r, d = 16) => new T.SphereGeometry(r, seg(d), seg(d * 0.7)),
    pill: (r, l) => new T.CapsuleGeometry(r, l, Math.max(2, seg(5) - 2), seg(12)),
    tube: (r1, r2, h, n = 16) => new T.CylinderGeometry(r1, r2, h, seg(n)),
    cone: (r, h, n = 14) => new T.ConeGeometry(r, h, n < 7 ? n : seg(n)),
    ring: (r, t) => new T.TorusGeometry(r, t, seg(8), seg(20)),
    raw: (w, h, d) => new T.BoxGeometry(w, h, d),
    rock: r => new T.IcosahedronGeometry(r, 0),
    // spin a list of [radius, height] points into a smooth body
    lathe: (pts, n = 18) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(seg(14)), seg(n)),
    // box with soft edges
    box: (w, h, d, r = 0.06) => {
      if (detail < 1) return new T.BoxGeometry(w, h, d);
      r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
      const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
      s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 2 });
      g.translate(0, 0, -(d / 2 - r));
      return g;
    },
  };

  // Characters are built once and shared. Shapes live in models.js.
  const cache = {};
  G.char = name => {
    if (!cache[name]) { const g = cache[name] = G.geo[name](); addPush(g); g.userData.keep = true; }
    const m = G.mesh(cache[name], G.paintIdle), ink = new T.Mesh(cache[name], inks[1]);
    m.add(ink);
    m.walk = on => { m.material = on ? G.paintRun : G.paintIdle; ink.material = inks[on ? 2 : 1]; };
    return m;
  };
  G.crowdGeo = name => { detail = 0.55; const g = G.geo[name](); detail = 1; return g; };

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
    scene.traverse(o => {
      if (o.geometry && !o.geometry.userData.keep && !o.isSprite) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      for (const m of [].concat(o.material || [])) if (!m.userData.keep) { m.map?.dispose(); m.dispose(); }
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
    honk: () => { tone(330, 0.16, { vol: 0.05 }); tone(415, 0.16, { vol: 0.05 }); },
    engine: () => tone(90, 0.4, { to: 210, type: 'sawtooth', vol: 0.06 }),
    gulp: () => tone(420, 0.12, { to: 110, type: 'sine', vol: 0.16 }),
    draw: () => noise(0.05, 3000, 0.03),
    buzz: () => tone(190, 0.22, { to: 170, type: 'sawtooth', vol: 0.022 }),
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
