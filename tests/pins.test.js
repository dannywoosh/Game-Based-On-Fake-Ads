// Plays every pin order of every level. Each level must be winnable,
// and every level with a choice must also be losable.
// Orders share their common start, and levels are spread over the CPU cores.
const { Worker, isMainThread, parentPort } = require('worker_threads');
const { PinSim, PIN_LEVELS } = require('../js/pins-sim.js');

const clone = s => Object.setPrototypeOf(structuredClone({ ...s }), PinSim.prototype);
const run = (s, sec) => { for (let i = 0; i < sec * 120 && !s.result; i++) s.step(); };

function check(level) {
  const wins = [], fails = {};
  const fail = k => { fails[k] = (fails[k] || 0) + 1; };
  const start = new PinSim(level);
  run(start, 0.5);
  if (start.result) fail('EARLY ' + start.result);
  (function explore(sim, order) {
    if (sim.result === 'win') return void wins.push(order.join(''));
    if (sim.result) return fail(sim.reason);
    const left = sim.pins.map((_, i) => i).filter(i => !sim.pins[i].pulled);
    if (!left.length) {
      run(sim, 8);
      return sim.result === 'win' ? void wins.push(order.join('')) : fail(sim.result ? sim.reason : 'STUCK');
    }
    for (const i of left) { const next = clone(sim); next.pull(i); run(next, 4); explore(next, [...order, i]); }
  })(start, []);
  const ok = wins.length > 0 && (start.pins.length === 1 || Object.keys(fails).length > 0) &&
    !Object.keys(fails).some(k => /EARLY|STUCK/.test(k));
  return { level, ok, text: `${ok ? 'ok  ' : 'FAIL'} level ${level} wins: ${wins.join(' ') || 'none'} ${JSON.stringify(fails)}` };
}

if (isMainThread) {
  const only = process.argv.slice(2).map(Number);
  const queue = only.length ? only : Array.from({ length: PIN_LEVELS.length * 2 }, (_, i) => i + 1).reverse();
  const results = [];
  const total = queue.length;
  const workers = Math.min(total, require('os').availableParallelism());
  for (let i = 0; i < workers; i++) {
    const w = new Worker(__filename);
    const next = () => queue.length ? w.postMessage(queue.shift()) : w.terminate();
    w.on('message', r => {
      results.push(r); next();
      if (results.length === total) {
        results.sort((a, b) => a.level - b.level).forEach(x => console.log(x.text));
        process.exitCode = results.every(x => x.ok) ? 0 : 1;
      }
    });
    w.on('error', e => { console.error(e); process.exit(1); });
    next();
  }
} else parentPort.on('message', level => parentPort.postMessage(check(level)));
