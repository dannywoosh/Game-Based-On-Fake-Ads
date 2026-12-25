// Tries simple drawings (domes, boxes, planks, walls) until one saves the king.
const { DrawSim, DRAW_SCENES } = require('../js/draw-sim.js');
const length = s => s.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - s[i][0], q[1] - s[i][1]), 0);
function play(scene, lap, stroke) { const s = new DrawSim(scene, lap); s.start(stroke); for (let i = 0; i < 1000 && !s.result; i++) s.step(); return s; }

function* ideas(scene) {
  const [kx, ky] = DRAW_SCENES[scene].king, foot = ky - 0.36;
  for (const h of [1, 1.3, 1.7]) for (const w of [0.85, 1.05, 1.3, 1.6]) for (const dx of [0, 0.25, -0.25]) {
    yield Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (1 - i / 24); return [kx + dx + Math.cos(a) * w, foot + Math.sin(a) * h]; });
    yield [[kx + dx - w, foot], [kx + dx - w, foot + h], [kx + dx + w, foot + h], [kx + dx + w, foot]];
  }
  for (let y = 2.5; y < 7; y += 0.4) for (const w of [1.8, 2.3, 2.8]) for (const tilt of [0, 0.3]) yield [[-w, y - tilt * w], [w, y + tilt * w]];
  for (let y = 3; y < 7; y += 0.4) for (const w of [2, 2.6]) yield [[-w, y + 0.6], [-w + 0.4, y], [w - 0.4, y], [w, y + 0.6]];
  for (let dx = -3; dx <= 3; dx += 0.4) for (const h of [1.5, 2.6]) for (const lean of [0, 0.5, -0.5, 1.2, -1.2]) yield [[kx + dx, foot], [kx + dx + lean, foot + h]];
  for (let x = -3; x <= 2; x += 0.5) for (let y = 2; y < 7; y += 0.6) yield [[x, y], [x, y + 1.5], [x + 1.6, y + 1.5], [x + 1.6, y]];
  for (let dx = 0.6; dx < 3.4; dx += 0.3) for (const s of [1, -1]) for (const h of [1.2, 1.9, 2.5]) for (const w of [0.7, 1.4]) yield [[kx + s * dx, foot], [kx + s * dx, foot + h], [kx + s * (dx - w), foot + h]];
  for (let x = -4; x < 1; x += 0.4) for (let y = 3; y < 8; y += 0.5) for (const w of [2, 3.5]) yield [[x, y], [x + w, y], [x + w, y + 1.4]];
}
function solve(scene, lap = 0) {
  const base = new DrawSim(scene, lap);
  for (const s of ideas(scene)) {
    if (length(s) > base.ink || !s.slice(1).every((q, i) => base.canDraw(s[i], q))) continue;
    if (play(scene, lap, s).result === 'win') return s;
  }
  return null;
}
module.exports = { solve, play };
