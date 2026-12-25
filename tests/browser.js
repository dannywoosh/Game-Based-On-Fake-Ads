// Drives the real game in Chromium. Usage: node tests/browser.js <job> [shotDir]
// Jobs: runner-smart, runner-lazy, pins, tower, ui
const path = require('path');
const { chromium } = require('playwright');
const [job, dir] = process.argv.slice(2);
const url = 'file://' + path.join(__dirname, '../index.html');

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  const open = async (w, h) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    p.setDefaultTimeout(10000);
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text()));
    await p.goto(url); await p.waitForSelector('#boot', { state: 'detached' });
    return p;
  };
  const shot = (p, n) => dir && p.screenshot({ path: path.join(dir, n + '.png') });
  const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) errors.push(msg); };

  if (job.startsWith('runner')) {
    const p = await open(480, 800);
    const res = await p.evaluate(smart => {
      G.hold = true; const out = [];
      for (let lv = 1; lv <= 14; lv++) {
        G.load('runner', lv); const g = G.cur, { st, items, boss } = g; let t = 0;
        while (!st.done && t < 150) {
          const next = items.find(e => !e.gone && -st.d - e.z > -1.5), r = Math.min(2.6, 0.34 * Math.sqrt(Math.min(st.n, 130)) + 0.2);
          if (smart && boss.on) st.tx = Math.abs(boss.slam - 2.1) < 0.45 ? (st.x > 0 ? -3.5 : 3.5) : boss.x;
          else if (smart && next) {
            if (next.type === 'gates') { const v = next.pair.map(q => G.applyGate(st.n, q)); st.tx = v[0] > v[1] ? -2 : 2; }
            else if (next.type === 'saw') { if (-st.d - next.z < 9) st.tx = next.sx > 0 ? -3.5 : 3.5; }
            else st.tx = next.x;
          }
          g.update(1 / 60); t += 1 / 60;
        }
        out.push(`L${lv} ${st.done || 'TIMEOUT'} army ${st.n} ${Math.round(t)}s ${st.reason}`);
      }
      return out;
    }, job === 'runner-smart');
    console.log(job + '\n  ' + res.join('\n  '));
    const wins = res.filter(x => / win /.test(x)).length;
    check(!res.some(x => /TIMEOUT/.test(x)), 'every run ends');
    if (job === 'runner-smart') check(wins >= 12, `careful play wins ${wins}/14`);
    else check(wins <= 7, `never steering wins only ${wins}/14`);
  }

  if (job === 'pins' || job === 'tower') {
    const p = await open(480, 800);
    await p.click('#go-' + job);
    await p.waitForTimeout(700); await shot(p, job + '-1');
    if (job === 'pins') {
      const c = await p.evaluate(() => G.cur.pinAt(0)); await p.mouse.click(c[0], c[1]);
      await p.waitForSelector('#result:not([hidden])', { timeout: 40000 }); await shot(p, 'pins-won');
      check(await p.textContent('#r-title') === 'You won', 'pin level 1 won with a real tap');
      for (const lv of [3, 6, 7]) { await p.evaluate(l => G.load('pins', l), lv); await p.waitForTimeout(1200); await shot(p, 'pins-' + lv); }
    } else {
      const lost = await p.evaluate(() => {
        // solve through the game itself, choosing the order with a full search
        G.hold = true; const out = [];
        for (let lv = 1; lv <= 8; lv++) {
          G.load('tower', lv); const g = G.cur; let t = 0;
          while (!g.st.done && t < 200) {
            const left = g.towers[g.st.at].rooms.filter(q => !q.cleared);
            let pick, top = 0;
            for (const q of left) { const P = G.enterRoom(g.st.P, q.r); const v = P && G.bestPower(P, left.filter(x => x !== q).map(x => x.r)); if (v > top) { top = v; pick = q; } }
            if (pick) g.go(pick);
            for (let i = 0; i < 30; i++) g.update(1 / 30); t++;
          }
          if (g.st.done !== 'win') out.push(lv + ':' + g.st.done);
        }
        G.hold = false; G.load('tower', 5); return out;
      });
      check(!lost.length, 'perfect play wins tower levels 1-8 ' + lost.join(' '));
      await p.waitForTimeout(1500); await shot(p, 'tower-5');
    }
  }

  if (job === 'ui') {
    const p = await open(480, 800);
    await p.waitForTimeout(600); await shot(p, 'hub-phone');
    await p.click('#go-runner'); await p.waitForTimeout(600); await shot(p, 'runner-1');
    await p.evaluate(() => { G.hold = true; for (const [n, lv, d, k] of [['runner', 5, 40, 60]]) { G.load(n, lv); const g = G.cur; g.st.n = k; g.st.d = d - 12; for (let i = 0; i < 25; i++) g.update(1 / 60); } G.hold = false; });
    await p.waitForTimeout(150); await shot(p, 'runner-5');
    await p.evaluate(() => { G.load('runner', 5); const g = G.cur; g.items.forEach(e => { e.gone = true; e.g.visible = false; }); g.st.n = 90; g.boss.hp = 9999; g.st.d = g.track.bossAt - 20; });
    await p.waitForTimeout(2500); await shot(p, 'runner-boss');
    await p.evaluate(() => { G.ad(() => { window.adClosed = true; }); });
    await p.waitForTimeout(300); await shot(p, 'ad');
    await p.waitForSelector('#ad-x:not([disabled])', { timeout: 15000 });
    await p.click('#ad-x'); check(await p.isVisible('#ad'), 'the X dodges once'); await p.click('#ad-x');
    check(await p.evaluate(() => window.adClosed === true), 'second X closes the ad');
    await p.evaluate(() => { G.save.coins = 5000; G.load('house'); });
    for (const k of [1, 1, 0, 1, 1]) { await p.click('#fix'); await p.click('#pick' + k); }
    check(await p.isDisabled('#fix') && await p.evaluate(() => G.save.coins === 3200), 'all repairs bought, coins charged');
    await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(3500); await shot(p, 'house-silly');
    await p.evaluate(() => { G.save.house = [0, 0, 0, 0, 0]; G.load('house'); }); await p.waitForTimeout(500); await shot(p, 'house-proper');
    for (const m of ['runner', 'pins', 'tower']) { await p.evaluate(n => G.load(n, 4), m); await p.waitForTimeout(700); await shot(p, 'wide-' + m); }
    await p.reload(); await p.waitForSelector('#boot', { state: 'detached' });
    check(await p.evaluate(() => G.save.house.length === 5), 'progress survives a reload');
  }
  await b.close();
  if (errors.length) console.log('ERRORS', [...new Set(errors)].slice(0, 8));
  process.exit(errors.length ? 1 : 0);
})();
