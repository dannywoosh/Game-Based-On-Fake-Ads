// 40 cities: a slow, clumsy player usually wins and a tidy one nearly always; standing still or circling loses.
const { holeLevel } = require('../js/hole-sim.js'), { rng } = require('../js/pins-sim.js');
let bad = 0, clumsy = 0, neat = 0; const N = 40;
for (let lv = 1; lv <= N; lv++) {
  const play = f => { const s = holeLevel(lv, rng), r = rng(lv); let go = [0, 0], t = 0; while (!s.over) { if ((t -= 1 / 30) < 0) { t = 0.3; go = f(s, r); } s.step(1 / 30, ...go); } return s; };
  const hand = (speed, wobble) => play((s, r) => { const [x, z] = s.aim(s.me), d = Math.hypot(x, z) || 1, k = Math.min(1, d) * speed, a = (r() - 0.5) * wobble; return [(x * Math.cos(a) - z * Math.sin(a)) / d * k, (x * Math.sin(a) + z * Math.cos(a)) / d * k]; });
  const slow = hand(0.8, 0.9), tidy = hand(1, 0.3);
  const idle = play(() => [0, 0]), circle = play(s => [Math.cos(s.time), Math.sin(s.time)]);
  const won = s => s.over === 'time' && s.me.score >= s.need;
  if (won(slow)) clumsy++; if (won(tidy)) neat++;
  if (won(idle) || won(circle)) { bad++; console.log('FAIL too easy', lv); }
  if (lv <= 12) console.log('city', lv, slow.nx + 'x' + slow.nz, 'things', slow.things.length, 'boss', slow.need, 'tidy', tidy.me.score, tidy.over, 'clumsy', slow.me.score, slow.over, 'circling', circle.me.score, 'of', slow.total);
}
if (clumsy < N * 0.7 || neat < N * 0.9) bad++;
console.log(bad ? bad + ' broken' : 'ok', `tidy player wins ${neat}/${N}, clumsy ${clumsy}/${N}`); process.exit(bad ? 1 : 0);
