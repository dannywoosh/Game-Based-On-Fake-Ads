// Every room must be winnable, at two paces; rooms with a choice must be losable.
// Usage: node tests/pins.test.js [room numbers]
const { Worker, isMainThread, parentPort } = require('worker_threads');
const { PIN_ROOMS } = require('../js/pins-sim.js');
const { solve } = require('./pin-solver.js');

if (isMainThread) {
  const only = process.argv.slice(2).map(Number);
  const rooms = only.length ? only : PIN_ROOMS.map((_, i) => i);
  // biggest rooms first, so no core is left with a long one at the end
  const queue = rooms.slice().sort((a, b) => PIN_ROOMS[b].pins.length - PIN_ROOMS[a].pins.length);
  const total = queue.length, results = [];
  for (let i = 0; i < Math.min(total, require('os').availableParallelism()); i++) {
    const w = new Worker(__filename);
    const next = () => queue.length ? w.postMessage(queue.shift()) : w.terminate();
    w.on('message', r => {
      results.push(r); next();
      if (results.length < total) return;
      results.sort((a, b) => a.room - b.room);
      results.forEach(x => (only.length || !x.ok) && console.log(x.ok ? 'ok  ' : 'FAIL', 'room', x.room, 'wins:', x.wins.join(' ') || 'none', JSON.stringify(x.fails)));
      const bad = results.filter(x => !x.ok).length;
      console.log(bad ? `${bad} of ${total} rooms broken` : `ok: ${PIN_ROOMS.length} rooms, all winnable and losable`);
      process.exitCode = bad ? 1 : 0;
    });
    w.on('error', e => { console.error(e); process.exit(1); });
    next();
  }
} else parentPort.on('message', room => parentPort.postMessage({ room, ...solve(room) }));
