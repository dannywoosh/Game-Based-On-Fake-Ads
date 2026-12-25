// Plays every pin order of a room. Orders share their common start.
const { PinSim } = require('../js/pins-sim.js');
const clone = s => Object.setPrototypeOf(structuredClone({ ...s }), PinSim.prototype);
const run = (s, sec) => { for (let i = 0; i < sec * 120 && !s.result; i++) s.step(); };

function solve(room) {
  const wins = [], fails = {};
  let lost = 0;
  const fail = k => { fails[k] = (fails[k] || 0) + 1; lost++; };
  const start = new PinSim(room);
  run(start, 0.5);
  if (start.result) fail('EARLY ' + start.result);
  else (function explore(sim, order) {
    if (sim.result === 'win') return void wins.push(order.join(''));
    if (sim.result) return fail(sim.reason);
    const left = sim.pins.map((_, i) => i).filter(i => !sim.pins[i].pulled);
    if (!left.length) {
      run(sim, 8);
      return sim.result === 'win' ? void wins.push(order.join('')) : fail(sim.result ? sim.reason : 'STUCK');
    }
    for (const i of left) { const next = clone(sim); next.pull(i); run(next, 4); explore(next, [...order, i]); }
  })(start, []);
  if (wins.length && !wins.some(w => replay(room, w, 2.5))) fail('STUCK when played faster');
  const ok = wins.length > 0 && (start.pins.length === 1 || lost > 0) && !Object.keys(fails).some(k => /EARLY|STUCK/.test(k));
  return { ok, wins, fails, lost };
}
// Same answer with a different pace?
function replay(room, order, gap) {
  const s = new PinSim(room); run(s, 0.5);
  for (const i of order) { s.pull(+i); run(s, gap); }
  run(s, 12);
  return s.result === 'win';
}
module.exports = { solve, replay };
