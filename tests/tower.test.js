// Every Number Tower level must be beatable, and later ones must punish bad orders.
const { makeTowers, enterRoom, bestPower, freshPower } = require('../js/tower-gen.js');
const { rng } = require('../js/pins-sim.js');
let bad = 0, hard = 0;
for (let lv = 1; lv <= 200; lv++) {
  const d = makeTowers(lv, rng(lv * 313 + 9));
  let P = d.start;
  for (const t of d.towers) P = bestPower(P, t);
  if (!(P > 0) || P !== d.best || d.towers.some(t => t.length > 7 || t.some(r => r.v !== undefined && !(r.v > 0)))) { bad++; console.log('FAIL level', lv, P, JSON.stringify(d)); }
  // random player who never picks a fight they can see they will lose
  const r = rng(lv); let won = 0;
  for (let k = 0; k < 40; k++) {
    let p = d.start;
    for (const t of d.towers) { let s = freshPower(p); const left = t.slice(); while (p && left.length) { const ok = left.filter(x => enterRoom(s, x)); if (!ok.length) { p = 0; break; } const x = ok[Math.floor(r() * ok.length)]; s = enterRoom(s, x); p = s.P; left.splice(left.indexOf(x), 1); } }
    won += p > 0;
  }
  if (lv <= 12) console.log('level', lv, 'start', d.start, 'rooms', d.towers.map(t => t.length).join('+'), 'random wins', won + '/40', 'max', d.best);
  if (lv > 3 && won < 30) hard++;
}
console.log(bad ? bad + ' broken' : 'ok: 200 levels beatable;', hard, 'of 197 later levels punish careless order');
process.exit(bad ? 1 : 0);
