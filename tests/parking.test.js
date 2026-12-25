// 200 lots: all can be emptied without a crash, and every bomb car can be saved in time.
const { makeLot, lookAhead, mustLeave } = require('../js/parking-gen.js');
const { rng } = require('../js/pins-sim.js');
let bad = 0, stuck = 0;
for (let lv = 1; lv <= 200; lv++) {
  const make = () => makeLot(lv, rng(lv * 517 + 3)), lot = make(), n = lot.cars.length;
  if (lv <= 12) console.log('level', lv, lot.w + 'x' + lot.h, 'cars', n, 'blocked at start', lot.cars.filter(c => lookAhead(lot, c).hit).length, 'bomb', lot.cars.find(c => c.bomb)?.bomb || '-');
  stuck += lot.cars.filter(c => lookAhead(lot, c).hit).length / n;
  const bomb = lot.cars.find(c => c.bomb);
  if (bomb) {
    const need = mustLeave(lot, bomb); let taps = 0;
    while (!bomb.gone) { const c = [...need].find(c => !c.gone && !lookAhead(lot, c).hit); if (!c) break; c.gone = true; taps++; }
    if (!bomb.gone || taps > bomb.bomb) { bad++; console.log('FAIL bomb', lv); }
  }
  for (let c; (c = lot.cars.find(c => !c.gone && !lookAhead(lot, c).hit));) c.gone = true;
  if (lot.cars.some(c => !c.gone) || n < 5) { bad++; console.log('FAIL level', lv, n); }
}
console.log(bad ? bad + ' broken' : `ok: 200 lots can be emptied; ${Math.round(stuck / 2)}% of cars start blocked`);
process.exit(bad ? 1 : 0);
