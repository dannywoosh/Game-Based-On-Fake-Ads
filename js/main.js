// Screens, buttons, game loop, and the fake ad inside the fake ad.
(function () {
  const $ = id => document.getElementById(id);
  const canvas = $('stage');
  const NAMES = { runner: 'Gate Rush', pins: 'Pull the Pin', tower: 'Number Tower', draw: 'Draw to Save', parking: 'Parking Panic', hole: 'Hungry Hole' };
  const WIN = ['You did it. The hand in the ad could never.', 'Only 1% can do this. We counted you twice.', 'IQ: 200. Source: this pop-up.', 'Actual gameplay. Actually.', 'Your mum would be proud. Show her this screen.'];
  const LOSE = ['99% fail here. We made that number up.', 'Exactly how the ad ends.', 'The hand would have done that too.', 'So close. Not really, but so close.'];
  const any = a => a[Math.floor(Math.random() * a.length)];
  let mode = null, name = 'house', level = 1, paused = false, wait = 0, sinceAd = 0, handled = false;

  const show = (id, on) => { $(id).toggleAttribute('hidden', !on); };
  const coins = () => { $('coins').textContent = G.save.coins.toLocaleString('en'); };

  function load(n, lv, room = 0) {
    if (mode) G.dispose(mode.scene);
    canvas.style.cursor = '';
    name = n; level = lv; wait = 0; handled = false; paused = false;
    mode = G.cur = G.modes[n](lv, room);
    mode.resize(); mode.update(0);
    const hub = n === 'house';
    show('hub', hub); show('hud', !hub); show('result', false); show('ad', false); show('shop', false);
    show('hand', !hub && lv === 1);
    if (hub) return drawHub();
    $('lvl').textContent = `${NAMES[n]} ${lv}`;
    $('hint').textContent = mode.hint; $('hint').classList.remove('gone');
    $('hand').setAttribute('class', 'hand ' + n);
    const tip = mode.pinAt ? mode.pinAt(0) : null;
    $('hand').style.cssText = tip ? `left:${tip[0]}px;top:${tip[1]}px;bottom:auto` : '';
  }

  function drawHub() {
    coins();
    for (const k in NAMES) $('go-' + k).querySelector('small').textContent = 'Level ' + G.save.level[k];
    const next = G.REPAIRS[G.save.house.length];
    $('fix').classList.toggle('ready', !!next && G.save.coins >= next.cost);
    $('fix').innerHTML = next ? `<b>${next.name}</b><span>${G.save.coins >= next.cost ? 'Fix it' : 'Fix for'} <i class="coin"></i>${next.cost}</span>` : '<b>The king is warm</b><span>The ad ended ages ago. You can go.</span>';
    $('fix').disabled = !next;
  }

  function finish() {
    handled = true;
    const won = mode.st.done === 'win';
    G.sfx(won ? 'win' : 'lose');
    const bonus = mode.st.bonus || 0, prize = (won ? 80 + level * 10 : 10) + bonus;
    G.save.coins += prize;
    if (won) { G.save.level[name] = Math.max(G.save.level[name], level + 1); G.save.wins++; }
    G.persist(); coins(); sinceAd++;
    $('result').className = 'sheet ' + (won ? 'won' : 'lost');
    $('r-title').textContent = won ? 'You won' : 'You failed';
    $('r-why').textContent = won ? any(WIN) : mode.st.reason || any(LOSE);
    $('r-sub').textContent = won ? (bonus ? `Includes ${bonus} coins you picked up` : '') : any(LOSE);
    spin(won ? prize : 0);
    $('r-coins').textContent = '+' + prize;
    $('next').textContent = won ? 'Next level' : 'Try again';
    show('hand', false); show('result', true); $('next').focus({ preventScroll: true });
  }

  // ---------- win meter: stop the needle to multiply the coins ----------
  const ZONES = [2, 3, 5, 3, 2]; let needle = 0, owed = 0;
  const swing = now => {
    if (!owed) return;
    needle = (Math.sin(now / 430) + 1) / 2; $('needle').style.left = needle * 100 + '%'; requestAnimationFrame(swing);
  };
  function spin(prize) { owed = prize; show('meter', !!prize); show('stop', !!prize); if (prize) requestAnimationFrame(swing); }
  function stopMeter() {
    if (!owed) return;
    const k = ZONES[Math.min(4, Math.floor(needle * 5))]; G.save.coins += owed * (k - 1); $('r-coins').textContent = `+${owed * k}`; $('r-sub').textContent = k === 5 ? 'Five times! Nobody has ever hit that in an ad.' : `Times ${k}. The ad promised 5.`;
    owed = 0; show('stop', false); G.persist(); coins(); G.sfx('good'); G.sfx('coin'); $('next').focus({ preventScroll: true });
  }

  // ---------- the ad for the boring game you would normally be tricked into installing ----------
  let adTimer = 0, dodges = 0, after = null;
  function ad(then) {
    after = then; dodges = 0; paused = true; let left = 5; sinceAd = 0;
    show('result', false); show('ad', true); $('ad-x').style.cssText = ''; $('ad-x').disabled = true; $('ad-x').textContent = left; $('ad-x').setAttribute('aria-label', 'Close, available soon');
    $('ad-msg').textContent = 'Collect wood. Wait. Collect wood.'; clearInterval(adTimer);
    adTimer = setInterval(() => {
      left--; $('ad-x').textContent = left > 0 ? left : '×';
      if (left <= 0) { clearInterval(adTimer); $('ad-x').disabled = false; $('ad-x').setAttribute('aria-label', 'Close'); }
    }, 1000);
  }
  function closeAd() {
    if (dodges++ < 1) {
      $('ad-x').style.cssText = 'right:auto;left:14px;width:44px;font-size:15px';
      $('ad-msg').textContent = 'So close! The X moved. They do that.'; G.sfx('bad'); return;
    }
    show('ad', false); G.save.coins += 50; G.persist(); coins(); G.sfx('coin'); paused = false; after && after();
  }

  // ---------- buttons ----------
  const click = (id, fn) => $(id).addEventListener('click', () => { G.unlockAudio(); G.sfx('tap'); fn(); });
  for (const k in NAMES) click('go-' + k, () => load(k, G.save.level[k]));
  const move = then => sinceAd >= 3 ? ad(then) : then();
  click('home', () => load('house'));
  click('again', () => load(name, level, mode.st.stage || 0));
  // in games with rooms, losing only costs you the current one
  click('next', () => { const n = name, won = mode.st.done === 'win', lv = won ? level + 1 : level, room = won ? 0 : mode.st.stage || 0; owed = 0; move(() => load(n, lv, room)); });
  click('stop', stopMeter);
  click('r-home', () => { owed = 0; move(() => load('house')); });
  click('ad-x', closeAd);
  click('ad-get', () => { $('ad-msg').textContent = 'This game is not real. You are already in the good one.'; });
  click('fix', () => {
    const next = G.REPAIRS[G.save.house.length]; if (!next) return;
    const poor = G.save.coins < next.cost;
    $('s-title').textContent = next.name;
    $('s-note').textContent = poor ? `You need ${next.cost - G.save.coins} more coins. Go play an ad.` : `Costs ${next.cost} coins. Choose wisely, or don't.`;
    ['pick0', 'pick1'].forEach((id, i) => { $(id).textContent = next.picks[i]; $(id).disabled = poor; });
    show('shop', true);
  });
  [0, 1].forEach(i => click('pick' + i, () => {
    const next = G.REPAIRS[G.save.house.length]; if (!next || G.save.coins < next.cost) return;
    G.save.coins -= next.cost; show('shop', false); mode.repair(i); G.persist(); drawHub();
    G.pop(next.said[i], new THREE.Vector3(0, 4.2, 0), mode.cam, 'say');
  }));
  click('s-close', () => show('shop', false));
  const mute = () => { $('mute').textContent = G.save.mute ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', !G.save.mute); };
  $('mute').addEventListener('click', () => { G.save.mute = !G.save.mute; G.persist(); mute(); G.unlockAudio(); G.sfx('tap'); });

  // ---------- input ----------
  const live = () => mode && !paused && !mode.st.done;
  canvas.addEventListener('pointerdown', e => {
    G.unlockAudio(); if (!live()) return;
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ }
    mode.down(e); if (name !== 'house') { show('hand', false); $('hint').classList.add('gone'); }
  });
  canvas.addEventListener('pointermove', e => { if (live()) mode.move(e); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (live()) mode.up(e); });
  addEventListener('keydown', e => {
    if (/^Arrow/.test(e.key) && (name === 'runner' || name === 'hole')) { e.preventDefault(); show('hand', false); $('hint').classList.add('gone'); }
    if (e.key === 'Escape' && $('ad').hidden) { if (!$('shop').hidden) show('shop', false); else if (name !== 'house') load('house'); }
    mode?.key?.(e.key, true);
  });
  addEventListener('keyup', e => mode?.key?.(e.key, false));
  const size = () => { G.renderer.setSize(innerWidth, innerHeight, false); mode?.resize(); };
  addEventListener('resize', size);

  // ---------- loop ----------
  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; G.clock.value += dt;
    if (G.hold) return;          // tests drive the game themselves
    if (!paused) mode.update(dt);
    after_update(dt);
    G.renderer.render(mode.scene, mode.cam);
  }
  function after_update(dt) {
    if (name === 'house') return;
    if (mode.st.tip) { $('hint').textContent = mode.st.tip; $('hint').classList.remove('gone'); mode.st.tip = ''; }
    const s = mode.status(); if ($('status').textContent !== s) $('status').textContent = s;
    if (mode.st.done && !handled && (wait += dt) > 1.1) finish();
  }
  G.load = load; G.ad = ad;

  async function boot() {
    try { G.initRenderer(canvas); } catch (e) { $('boot').textContent = 'This game needs WebGL, and this browser has it switched off.'; return; }
    // canvas text needs the font first, but never wait long for it
    await Promise.race([document.fonts.load('40px "Lilita One"').catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    size(); mute(); load('house'); size(); $('boot').remove(); requestAnimationFrame(tick);
  }
  boot();
})();
