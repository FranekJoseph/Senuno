// Three charts, drawn as SVG. Point at or tab to a mark to read its value.
const B = '#0077FF', K = '#1D1D1F', G = '#C9DCF5';
const W = 400, H = 330, X0 = 46, X1 = 388, Y0 = 282, Y1 = 34;
const sx = (v, a, b) => X0 + (v - a) / (b - a) * (X1 - X0), sy = (v, a, b) => Y0 - (v - a) / (b - a) * (Y0 - Y1);
const axis = (ys, a, b, unit) => ys.map((v) => `<line x1="${X0}" x2="${X1}" y1="${sy(v, a, b)}" y2="${sy(v, a, b)}" stroke="${v === a ? K : G}"/><text x="${X0 - 8}" y="${sy(v, a, b) + 5}" text-anchor="end" class="d">${v}</text>`).join('') + `<text x="${X0 - 8}" y="16" text-anchor="end" class="d">${unit}</text>`;

// brake current of three driven wheels: m = 191.3 kg, wheel 0.1 m, 0.392 Nm/A, hub drag 0.2 Nm, rolling resistance 0.02
export const brakeCurrent = (a, m = 191.3) => ((a - 0.02 * 9.81 * m / (m + 4)) * (m + 4) - 8) * 0.1 / (3 * 0.392);

function chart(box, title, svg, text, label) {
  const f = document.createElement('figure');
  f.innerHTML = `<h3>${title}</h3><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${svg}<text class="tip b" x="${X1}" y="16" text-anchor="end" aria-live="polite"></text></svg><p>${text}</p>`;
  box.append(f);
  const tip = f.querySelector('.tip');
  f.querySelectorAll('[data-v]').forEach((m) => {
    const on = () => { tip.textContent = m.dataset.v; }, off = () => { tip.textContent = ''; };
    m.addEventListener('pointerenter', on); m.addEventListener('focus', on); m.addEventListener('pointerleave', off); m.addEventListener('blur', off);
  });
  return f;
}
export function buildCharts(box) {
  const bar = (i, n, v, a, b, c, lab, tip) => { const w = 62, x = X0 + (i + 0.5) * (X1 - X0) / n - w / 2, y = sy(v, a, b); return `<g tabindex="0" data-v="${tip}"><rect x="${x}" y="${y}" width="${w}" height="${Y0 - y}" fill="${c}"/><text x="${x + w / 2}" y="${y - 8}" text-anchor="middle" class="h">${v}</text><text x="${x + w / 2}" y="${Y0 + 21}" text-anchor="middle" class="d">${lab}</text></g>`; };
  const lim = (v, a, b, t, x = X0 + 6, anc = 'start') => `<line x1="${X0}" x2="${X1}" y1="${sy(v, a, b)}" y2="${sy(v, a, b)}" stroke="${K}" stroke-width="1.5" stroke-dasharray="6 5"/><text x="${x}" y="${sy(v, a, b) - 7}" text-anchor="${anc}" class="h">${t}</text>`;

  chart(box, 'Cable drum', axis([0, 100, 200, 300], 0, 340, '°')
    + bar(0, 3, 181, 0, 340, G, 'hub Ø100', '181°, 59° too little') + bar(1, 3, 238, 0, 340, G, 'hub Ø90', '238°, 2° too little') + bar(2, 3, 305, 0, 340, B, 'hub Ø80', '305°, 65° in reserve')
    + lim(240, 0, 340, '240° needed'),
  'The hard stops allow 240° of steering. A hub of 80 mm lets the cable turn 305° before it lies tight, so the drum keeps its outer size. Calculated.', 'Rotation of the cable drum for three hub diameters');

  chart(box, 'Power switch', axis([0, 50, 100, 150], 0, 175, '°C')
    + bar(0, 2, 151.9, 0, 175, G, 'without Q3', '151.9 °C, above the limit') + bar(1, 2, 76.2, 0, 175, B, 'with Q3', '76.2 °C, 73.8 °C below the limit')
    + lim(150, 0, 175, '150 °C limit', X1, 'end'),
  'Switching off and on again quickly left the soft-start capacitor charged. Transistor Q3 empties it at switch-off. Peak temperature in the MOSFET, simulated.', 'Peak temperature of the power switch with and without transistor Q3');

  const a0 = 0.4, a1 = 2.0, p = (a) => `${sx(a, a0, a1).toFixed(1)} ${sy(brakeCurrent(a), 0, 30).toFixed(1)}`;
  const marks = [0.6, 0.8, 1.0, 1.2, 1.4, 1.6].map((a) => `<g tabindex="0" data-v="${a.toFixed(1)} m/s², ${brakeCurrent(a).toFixed(1)} A"><circle cx="${sx(a, a0, a1)}" cy="${sy(brakeCurrent(a), 0, 30)}" r="16" fill="transparent"/><circle cx="${sx(a, a0, a1)}" cy="${sy(brakeCurrent(a), 0, 30)}" r="${a === 1.6 ? 7 : 4}" fill="${B}"/></g>`).join('');
  chart(box, 'Electric brake', axis([0, 10, 20, 30], 0, 30, 'A')
    + `<path d="M${p(a0)}L${p(1.7)}" stroke="${B}" stroke-width="2.5" fill="none"/>` + lim(23, 0, 30, '23 A limit') + marks
    + [0.4, 0.8, 1.2, 1.6, 2].map((v) => `<text x="${sx(v, a0, a1)}" y="${Y0 + 21}" text-anchor="middle" class="d">${v.toFixed(1)}</text>`).join('') + `<text x="${X1}" y="${Y0 + 42}" text-anchor="end" class="d">deceleration, m/s²</text>`,
  `The hub motors are the brake. At 191 kg, vehicle and rider, a stop with 1.6 m/s² takes ${brakeCurrent(1.6).toFixed(1)} A in each of three motors. Calculated.`, 'Motor current against deceleration');
}
