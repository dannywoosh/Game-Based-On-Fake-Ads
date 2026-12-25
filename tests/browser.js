// Drives the real game in Chromium. Usage: node tests/browser.js <job> [shotDir]
// Jobs: runner-smart, runner-lazy, obstacles, pins, tower, draw, draw-looks, parking, hole, wide, ui
const path = require('path');
const { chromium } = require('playwright');
const { solve } = require('./draw-solver.js');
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

  if (job.startsWith('runner')) {     // runner-smart or runner-lazy, optionally :from-to levels
    const [kind, range = '1-20'] = job.split(':'), [from, to] = range.split('-').map(Number);
    const p = await open(480, 800);
    const res = await p.evaluate(([smart, from, to]) => {
      G.hold = true; const out = [];
      for (let lv = from; lv <= to; lv++) {
        G.load('runner', lv); const g = G.cur, { st, items, zones } = g; let t = 0, bad = '';
        while (!st.done && t < 240) {
          const r = Math.min(2.6, 0.34 * Math.sqrt(Math.min(st.n, 130)) + 0.2), zone = zones[0];
          const next = items.find(e => !e.gone && -st.d - e.z > -r - (e.type === 'boulders' ? 30 : 0.5));
          if (smart && zone) st.tx = zone.x > 0.2 ? -3.5 : zone.x < -0.2 ? 3.5 : st.x > 0 ? 3.5 : -3.5;
          else if (smart && next) {
            const gap = -st.d - next.z;
            if (next.type === 'gates') { const v = next.pair.map(q => G.applyGate(st.n, q)); st.tx = next.shift + (v[0] > v[1] ? -1.8 : 1.8); }
            else if (next.type === 'saw') { if (gap < 9) st.tx = next.sx > 0 ? -3.5 : 3.5; }
            else if (next.type === 'spikes') { if (gap < 9) { const s = Math.sin((st.time + Math.max(0, gap) / 8) * 1.9 + next.phase); st.tx = s > 0 ? 3 : -3; } }
            else if (next.type === 'boulders') { const k = next.rocks.find(q => -st.d - q.z > -r - 1); if (k) st.tx = k.x > 0 ? -3 : 3; else next.gone = true; }
            else if (next.type === 'recruits' || next.type === 'coins') { const q = next.left[0]; if (q && gap > -8) st.tx = q.x; else next.gone = true; }
            else st.tx = next.x;
          }
          g.update(1 / 40); t += 1 / 40;
          if (!Number.isFinite(st.n + st.x + st.d)) { bad = 'NaN'; break; }
        }
        out.push(`L${lv} ${bad || st.done || 'TIMEOUT'} army ${st.n} ${Math.round(t)}s coins ${st.bonus} ${st.reason}`);
      }
      return out;
    }, [kind === 'runner-smart', from, to]);
    console.log(job + '\n  ' + res.join('\n  '));
    const wins = res.filter(x => / win /.test(x)).length, n = res.length;
    check(!res.some(x => /TIMEOUT|NaN/.test(x)), 'every run ends');
    if (kind === 'runner-smart') check(wins >= n * 0.8, `careful play wins ${wins}/${n}`);
    else check(wins <= n * 0.4, `never steering wins only ${wins}/${n}`);
  }

  if (job === 'pins' || job === 'tower') {
    const p = await open(480, 800);
    await p.click('#go-' + job);
    await p.waitForTimeout(700); await shot(p, job + '-1');
    if (job === 'pins') {
      const c = await p.evaluate(() => G.cur.pinAt(0)); await p.mouse.click(c[0], c[1]);
      await p.waitForSelector('#result:not([hidden])', { timeout: 40000 }); await shot(p, 'pins-won');
      check(await p.textContent('#r-title') === 'You won', 'pin level 1 won with a real tap');
      const before = await p.evaluate(() => G.save.coins); await p.click('#stop');
      check(await p.evaluate(b => G.save.coins >= b + 90, before), 'the win meter pays out');
      await p.click('#next'); await p.waitForTimeout(400);
      // room 1 of level 2, by the solver's order; then the camera must move to room 2
      for (const i of [1, 0, 2]) { const q = await p.evaluate(k => G.cur.pinAt(k), i); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(2600); }
      await p.waitForFunction(() => G.cur.st.stage === 1, null, { timeout: 25000 }); check(true, 'winning a room moves on to the next');
      await p.waitForTimeout(1500); await shot(p, 'pins-2');
      for (const lv of [6, 9, 12, 16]) { await p.evaluate(l => G.load('pins', l, 1), lv); await p.waitForTimeout(1000); await shot(p, 'pins-' + lv); }
    } else {
      const lost = await p.evaluate(() => {
        // solve through the game itself, choosing the order with a full search
        G.hold = true; const out = [];
        for (let lv = 1; lv <= 10; lv++) {
          G.load('tower', lv); const g = G.cur; let t = 0;
          while (!g.st.done && t < 200) {
            const left = g.towers[g.st.at].rooms.filter(q => !q.cleared);
            let pick, top = 0;
            for (const q of left) { const P = G.enterRoom(g.st, q.r); const v = P && G.bestPower(P, left.filter(x => x !== q).map(x => x.r)); if (v > top) { top = v; pick = q; } }
            if (pick) g.go(pick);
            for (let i = 0; i < 30; i++) g.update(1 / 30); t++;
          }
          if (g.st.done !== 'win') out.push(lv + ':' + g.st.done);
        }
        G.hold = false; G.load('tower', 7); return out;
      });
      check(!lost.length, 'perfect play wins tower levels 1-10 ' + lost.join(' '));
      await p.waitForTimeout(1500); await shot(p, 'tower-7');
    }
  }

  if (job === 'obstacles') {
    const p = await open(480, 800);
    // one picture of each obstacle and each boss
    for (const [type, lv] of [['recruits', 1], ['spikes', 3], ['boulders', 5], ['cannon', 7], ['boss', 1], ['boss', 2], ['boss', 3], ['boss', 4]]) {
      const ok = await p.evaluate(([type, lv]) => {
        for (; lv < 40; lv += type === 'boss' ? 4 : 1) {
          G.load('runner', lv); const g = G.cur, e = type === 'boss' ? g.boss : g.items.find(x => x.type === type); if (!e) continue;
          g.items.forEach(x => { if (x !== e && x.z > e.z - 1) { x.gone = true; x.g.visible = false; if (x.m) x.m.visible = x.l.visible = false; } });
          g.st.n = 45; g.st.d = -e.z - (type === 'boulders' ? 22 : 17); if (e.type === 'boss') e.hp = 9999; return true;
        }
      }, [type, lv]);
      check(ok, 'found ' + type); await p.waitForTimeout(700); await shot(p, 'run-' + type + (type === 'boss' ? lv : ''));
    }
  }

  if (job === 'draw') {
    const p = await open(480, 800); await p.click('#go-draw'); await p.waitForTimeout(500); await shot(p, 'draw-1');
    const save = async () => {       // draw the solver's line with the real pointer
      const [n, lap] = await p.evaluate(() => G.cur.seed), line = solve(n, lap), px = await p.evaluate(l => l.map(q => G.cur.screen(...q)), line);
      await p.mouse.move(...px[0]); await p.mouse.down(); for (const q of px.slice(1)) await p.mouse.move(q[0], q[1], { steps: 6 }); await p.mouse.up();
      check(await p.evaluate(() => G.cur.sim.started), `scene ${n} accepts a drawn line`);
    };
    await save(); await p.waitForTimeout(2500); await shot(p, 'draw-bees');
    await p.waitForSelector('#result:not([hidden])', { timeout: 40000 }); check(await p.textContent('#r-title') === 'You won', 'draw level 1 won with a real line');
    await p.click('#next'); await p.waitForTimeout(500); await save();
    check(await p.evaluate(() => { G.hold = true; for (let i = 0; i < 400; i++) G.cur.update(1 / 40); G.hold = false; return G.cur.st.stage === 1; }), 'saving him moves on to the next scene');
  }

  if (job === 'draw-looks') {
    const p = await open(480, 800);
    for (const [lv, room] of [[2, 1], [3, 0], [4, 1], [5, 1], [6, 1]]) { await p.evaluate(a => G.load('draw', ...a), [lv, room]); await p.waitForTimeout(500); await shot(p, `draw-${lv}-${room}`); }
  }

  if (job === 'parking') {
    const p = await open(480, 800); await p.click('#go-parking'); await p.waitForTimeout(500); await shot(p, 'parking-1');
    const a = await p.evaluate(() => G.cur.pinAt(0)); await p.mouse.click(...a);
    check(await p.evaluate(() => G.cur.cars.filter(c => c.c.gone).length === 1 && G.cur.st.hearts === 3), 'a tapped car drives out');
    const res = await p.evaluate(() => {
      G.hold = true; const out = [];
      for (let lv = 1; lv <= 12; lv++) {   // sensible driver: bomb first, waits for granny
        G.load('parking', lv); const g = G.cur, bomb = g.cars.find(c => c.fuse); let t = 0;
        const need = bomb && G.mustLeave(g.lot, bomb.c);
        while (!g.st.done && t < 300) {
          const ok = g.cars.filter(c => c.state === 'parked' && !G.lookAhead(g.lot, c.c).hit && !g.grannies.some(n => Math.abs((n.x - c.x) * c.dz) + Math.abs((n.z - c.z) * c.dx) < 3.2 && (n.x - c.x) * c.dx + (n.z - c.z) * c.dz > 0));
          const c = (need && !bomb.c.gone ? ok.filter(c => need.has(c.c)) : ok)[0]; if (c) g.tap(c);
          for (let i = 0; i < 12; i++) g.update(1 / 40); t += 0.3;
        }
        out.push(lv + ':' + g.st.done + g.st.hearts);
      }
      G.load('parking', 5); const g = G.cur;   // now drive badly
      for (let k = 0; k < 200 && !g.st.done; k++) { const c = g.cars.find(c => c.state === 'parked' && G.lookAhead(g.lot, c.c).hit); if (c) g.tap(c); g.update(1 / 20); }
      out.push('bad:' + g.st.done); G.hold = false; return out;
    });
    check(res.slice(0, 12).every(r => /win3/.test(r)), 'a sensible driver clears levels 1-12 ' + res.join(' ')); check(res[12] === 'bad:lose', 'crashing three times loses');
    for (const lv of [3, 8, 12]) { await p.evaluate(l => G.load('parking', l), lv); await p.waitForTimeout(500); await shot(p, 'parking-' + lv); }
  }

  if (job === 'hole') {
    const p = await open(480, 800); await p.click('#go-hole'); await p.waitForTimeout(500); await shot(p, 'hole-1');
    check(await p.evaluate(() => G.cur.drawn() === G.cur.sim.things.length), 'every thing in the city is drawn');
    const z = await p.evaluate(() => G.cur.sim.me.z); await p.mouse.move(240, 600); await p.mouse.down(); await p.mouse.move(240, 500, { steps: 5 }); await p.waitForTimeout(700); await p.mouse.up();
    check(await p.evaluate(z => G.cur.sim.me.z < z - 1, z), 'dragging up moves the hole up');
    const run = (lv, until) => p.evaluate(([lv, until]) => {
      G.hold = true; G.load('hole', lv); const g = G.cur; let t = 0, keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
      while (!g.st.done && t < until) { const [x, z] = g.sim.aim(g.sim.me); keys.forEach((k, i) => g.key(k, [x < -0.1, x > 0.1, z < -0.1, z > 0.1][i])); g.update(1 / 30); t += 1 / 30; }
      G.hold = false; return { done: g.st.done, score: g.sim.me.score, need: g.sim.need };
    }, [lv, until]);
    const res = []; for (let lv = 1; lv <= 8; lv++) res.push(await run(lv, 120));
    check(res.filter(r => r.done === 'win').length >= 7, 'arrow-key play beats the boss ' + res.map(r => `${r.score}/${r.need}`).join(' '));
    for (const [lv, t] of [[1, 20], [4, 25], [6, 30], [8, 35]]) { await run(lv, t); await p.waitForTimeout(1000); await shot(p, 'hole-mid' + lv); }
    const boss = await p.evaluate(() => { G.hold = true; G.load('hole', 3); const g = G.cur; g.sim.left = 0.05; g.sim.me.score = 9999; for (let i = 0; i < 95; i++) g.update(1 / 30); G.renderer.render(g.scene, g.cam); G.hold = false; return g.status(); });
    check(boss === 'BOSS', 'boss fight starts when time is up'); await shot(p, 'hole-boss');
  }

  if (job === 'wide') {
    const p = await open(1280, 720);
    for (const m of ['runner', 'pins', 'tower', 'draw', 'parking', 'hole']) { await p.evaluate(n => G.load(n, 5), m); await p.waitForTimeout(500); await shot(p, 'wide-' + m); }
    check(await p.evaluate(() => Object.keys(G.save.level).length === 6), 'all six games load on a wide screen');
  }

  if (job === 'ui') {
    const p = await open(480, 800);
    await p.waitForTimeout(600); await shot(p, 'hub-phone');
    await p.click('#go-runner'); await p.waitForTimeout(600); await shot(p, 'runner-1');
    await p.evaluate(() => { G.ad(() => { window.adClosed = true; }); });
    await p.waitForTimeout(300); await shot(p, 'ad');
    await p.waitForSelector('#ad-x:not([disabled])', { timeout: 15000 });
    await p.click('#ad-x'); check(await p.isVisible('#ad'), 'the X dodges once'); await p.click('#ad-x');
    check(await p.evaluate(() => window.adClosed === true), 'second X closes the ad');
    await p.evaluate(() => { G.save.coins = 5000; G.load('house'); });
    for (const k of [1, 1, 0, 1, 1]) { await p.click('#fix'); await p.click('#pick' + k); }
    check(await p.isHidden('#hand'), 'no hand on the home screen');
    check(await p.isDisabled('#fix') && await p.evaluate(() => G.save.coins === 3200), 'all repairs bought, coins charged');
    await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(2000); await shot(p, 'house-silly');
    await p.evaluate(() => { G.save.house = [0, 0, 0, 0, 0]; G.load('house'); }); await p.waitForTimeout(500); await shot(p, 'house-proper');
    await p.reload(); await p.waitForSelector('#boot', { state: 'detached' });
    check(await p.evaluate(() => G.save.house.length === 5), 'progress survives a reload');
  }
  await b.close();
  if (errors.length) console.log('ERRORS', [...new Set(errors)].slice(0, 8));
  process.exit(errors.length ? 1 : 0);
})();
