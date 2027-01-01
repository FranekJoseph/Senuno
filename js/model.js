// The numbers of the vehicle and its two geometry models: wheel angles and cable spiral.
// Vehicle frame: x to the front, y to the left, angles counter-clockwise seen from above, mm and degrees.
export const UNITS = {
  F: { x: 228, y: 0, phi: 110.0, name: 'Front' },
  L: { x: -12, y: 228, phi: 203.0128, name: 'Left' },
  B: { x: -228, y: 0, phi: 290.0, name: 'Back' },
  R: { x: -12, y: -228, phi: 16.9872, name: 'Right' },
};
export const LIMIT = 110;
const deg = 180 / Math.PI;
export const wrap = (a) => { const r = ((a + 180) % 360 + 360) % 360 - 180; return r === -180 ? 180 : r; };

// wheel directions on the vehicle for each mode; kappa is the path curvature in 1/m
export function targets(mode, kappa = 0) {
  if (mode === 'turn') return { F: 90, L: 0, B: 90, R: 0 };
  if (mode === 'side') return { F: 90, L: 90, B: 90, R: 90 };
  if (mode === 'park') return { F: 45, L: -45, B: 45, R: -45 };
  return { F: Math.atan(0.240 * kappa) * deg, L: 0, B: Math.atan(-0.216 * kappa) * deg, R: 0 };
}

// a unit reaches ±110° from its own middle: of the angle and its opposite, take the one inside.
// In Drive the branch of the straight position is kept while the curve changes.
const STRAIGHT = { F: -1, L: -1, B: 1, R: 1 };
export function unitAngle(u, heading, mode) {
  const a = wrap(heading - UNITS[u].phi), b = wrap(a + 180);
  if (mode === 'drive') return STRAIGHT[u] > 0 ? { angle: a, sign: 1 } : { angle: b, sign: -1 };
  return Math.abs(a) <= Math.abs(b) ? { angle: a, sign: 1 } : { angle: b, sign: -1 };
}
// motor direction for a wheel that has to move along (vx, vy)
export function motorSign(u, heading, mode) {
  const s = unitAngle(u, heading, mode).sign;
  if (mode !== 'turn') return s;
  const p = UNITS[u], cx = -12, h = heading / deg; // turning counter-clockwise about the centre of the side wheels
  const vx = -p.y, vy = p.x - cx;
  return s * Math.sign(vx * Math.cos(h) + vy * Math.sin(h));
}

// the cable: a flat spiral of fixed length between the hub and the wall of the drum
const RH = 44.75, RW = 93.75, LEN = 1160, PSI = 226.4, TH0 = 1080 + 110 - PSI;
export const CABLE = { RH, RW, LEN };
function spiral(st, p, n) {
  const th = (TH0 - st) / deg, a0 = (PSI + st) / deg, out = new Float32Array(n * 2);
  let len = 0;
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1), r = RH + (RW - RH) * s ** p, a = a0 + th * s;
    out[i * 2] = r * Math.cos(a); out[i * 2 + 1] = r * Math.sin(a);
    if (i) len += Math.hypot(out[i * 2] - out[i * 2 - 2], out[i * 2 + 1] - out[i * 2 - 1]);
  }
  return { out, len };
}
export function cable(st, n = 260) {
  let lo = 0.2, hi = 6, r;
  for (let k = 0; k < 40; k++) { const p = (lo + hi) / 2; r = spiral(st, p, n); if (r.len > LEN) lo = p; else hi = p; }
  return { pts: r.out, len: r.len, turns: (TH0 - st) / 360 };
}
