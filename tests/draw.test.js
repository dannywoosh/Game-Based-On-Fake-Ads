// Every Draw to Save scene, on its first and hardest lap: doing nothing loses, some simple line wins.
const { Worker, isMainThread, parentPort } = require('worker_threads');
const { DRAW_SCENES } = require('../js/draw-sim.js');
const { solve, play } = require('./draw-solver.js');
if (isMainThread) {
  const jobs = DRAW_SCENES.flatMap((_, i) => [[i, 0], [i, 3]]), total = jobs.length, out = [];
  for (let i = 0; i < require('os').availableParallelism(); i++) {
    const w = new Worker(__filename), next = () => jobs.length ? w.postMessage(jobs.shift()) : w.terminate();
    w.on('message', r => { out.push(r); next(); if (out.length < total) return;
      out.sort((a, b) => a.i - b.i || a.lap - b.lap).forEach(r => (!r.ok || process.argv[2]) && console.log(r.ok ? 'ok  ' : 'FAIL', 'scene', r.i, 'lap', r.lap, 'nothing:', r.idle, 'line:', r.line && r.line.length));
      const bad = out.filter(r => !r.ok).length; console.log(bad ? bad + ' broken' : `ok: ${DRAW_SCENES.length} scenes savable, none by doing nothing`); process.exitCode = bad ? 1 : 0; });
    w.on('error', e => { console.error(e); process.exit(1); }); next();
  }
} else parentPort.on('message', ([i, lap]) => { const idle = play(i, lap, []).result, line = solve(i, lap); parentPort.postMessage({ i, lap, idle, line, ok: idle === 'lose' && !!line }); });
