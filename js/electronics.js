// The boards at one scale, one cycle of the CAN bus, the emergency stop and the signal path.
const B = '#0077FF', K = '#1D1D1F', L = '#C9DCF5';
const BOARDS = [
  ['mb', 100, 130, 'Main board', '100 × 130 mm, 2 layers, 93 parts. ESP32-S3 on sockets. Decides 50 times a second and holds the brake-energy clamp: on at 45.0 V, 2.7 Ω.'],
  ['wb', 100, 100, 'Wheel board, 4 ×', '100 × 100 mm, 2 layers. Two BTN8962TA half-bridges at 20 kHz drive the gearmotor. An AS5047P reads the wheel angle with 14 bits.'],
  ['sw1b', 60, 45, 'Power switch', '60 × 45 mm, 19 parts. One 1.7 mΩ MOSFET switches the battery. Its gate rises over 0.07 to 0.35 s, so the capacitors draw at most 3.2 A.'],
];
export function buildElectronics(boards, can, estop, path) {
  boards.innerHTML = BOARDS.map(([id, w, h, n, t]) => `<figure style="--w:${w + 28}"><img src="img/board-${id}.webp" alt="${n} from above" loading="lazy" decoding="async" style="aspect-ratio:${w + 28}/${h + 28}"><figcaption><b>${n}</b>${t}</figcaption></figure>`).join('');

  // 11-bit frame with 8 bytes: 111 bits, 29-bit frame with 4 bytes: 99 bits (without stuff bits), at 2 µs a bit
  const X = (ms) => 20 + ms * 28, std = 0.222, ext = 0.198;
  let s = '', t = 0.15;
  const bar = (x, d, y, c) => `<rect x="${X(x).toFixed(1)}" y="${y}" width="${Math.max(3, d * 28).toFixed(1)}" height="42" fill="${c}"/>`;
  const sent = [['0x020', std], ['0x021', std], ['', ext], ['', ext], ['', ext], ['', ext]];
  for (const [, d] of sent) { s += bar(t, d, 50, B); t += d + 0.06; }
  s += `<text x="${X(t) + 8}" y="66" class="b">Main board, 6 frames</text><text x="${X(t) + 8}" y="86" class="d">state, four wheel angles, 4 × motor current</text>`;
  let r = 4; for (let i = 0; i < 4; i++) { s += bar(r, std, 130, K); r += 0.45; }
  s += `<text x="${X(r) + 8}" y="146" class="h">Wheel boards, 4 frames</text><text x="${X(r) + 8}" y="166" class="d">angle, motor current, state</text>`;
  r = 9; for (let i = 0; i < 4; i++) { s += bar(r, std, 210, K); r += 0.45; }
  s += `<text x="${X(r) + 8}" y="226" class="h">Motor controllers</text><text x="${X(r) + 8}" y="246" class="d">speed, current, duty</text>`;
  let ax = `<line x1="${X(0)}" y1="280" x2="${X(20)}" y2="280" stroke="${K}"/>`;
  for (const m of [0, 5, 10, 15, 20]) ax += `<line x1="${X(m)}" y1="280" x2="${X(m)}" y2="287" stroke="${K}"/><text x="${X(m)}" y="305" text-anchor="middle">${m}${m === 20 ? ' ms' : ''}</text>`;
  can.innerHTML = `<svg viewBox="0 20 620 292" role="img" aria-label="Frames on the CAN bus in one 20 ms cycle">${s}${ax}</svg>`;

  // the emergency stop: not to scale between the three events, so the axis is broken
  const E = [[40, '0 ms', 'Button pressed', 'main board in reset'], [215, '150 ms', 'No commands', 'motors brake'], [400, '2.35 to 4.65 s', 'Switch opens', '36 V bus is off']];
  estop.innerHTML = `<svg viewBox="0 20 620 292" role="img" aria-label="Sequence of the emergency stop">
    <rect x="215" y="116" width="185" height="42" fill="${B}"/><rect x="40" y="116" width="175" height="42" fill="${L}"/><rect x="400" y="116" width="110" height="42" fill="${K}"/>
    <text x="127" y="142" text-anchor="middle">last command</text><text x="307" y="142" text-anchor="middle" style="fill:#fff;font-weight:600">braking</text><text x="455" y="142" text-anchor="middle" style="fill:#fff;font-weight:600">timer range</text>
    ${E.map(([x, a, b, c]) => `<line x1="${x}" y1="84" x2="${x}" y2="206" stroke="${B}"/><circle cx="${x}" cy="84" r="4" fill="${B}"/><text x="${x}" y="66" class="b" style="font-size:20px">${a}</text><text x="${x}" y="228" class="h">${b}</text><text x="${x}" y="248" class="d">${c}</text>`).join('')}</svg>`;

  const box = (x, y, w, h, a, b, own) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="${own ? B : K}" stroke-width="${own ? 2 : 1.2}"/><text x="${x + 12}" y="${y + 24}" class="${own ? 'b' : 'h'}">${a}</text><text x="${x + 12}" y="${y + 43}" class="d">${b}</text>`;
  const sig = (d) => `<path d="${d}" fill="none" stroke="${B}" stroke-width="2"/>`, pow = (d) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="3"/>`;
  const tip = (x, y, c = B, r0 = 0) => `<path d="M${x} ${y}l-9 -5v10z" fill="${c}" transform="rotate(${r0} ${x} ${y})"/>`;
  path.innerHTML = `<svg viewBox="0 0 1200 300" role="img" aria-label="Signal and power path">
    ${sig('M170 48H250')}${tip(250, 48)}${sig('M440 48H520')}${tip(520, 48)}${sig('M710 48H780')}${tip(780, 48)}${sig('M745 48V138H780')}${tip(780, 138)}
    ${sig('M970 48H1030')}${tip(1030, 48)}${pow('M970 138H1030')}${tip(1030, 138, K)}
    ${pow('M170 238H250M440 238H520')}${tip(250, 238, K)}${tip(520, 238, K)}${pow('M710 238H870V168')}${tip(870, 168, K, -90)}${sig('M345 78V208')}${tip(345, 208, B, 90)}
    ${box(10, 18, 160, 60, 'Yoke', 'angle, two levers')}${box(250, 18, 190, 60, 'Main board', 'ESP32-S3, 50 Hz', 1)}${box(520, 18, 190, 60, 'CAN bus', '500 kbit/s, one cable')}
    ${box(780, 18, 190, 60, 'Wheel board, 4 ×', 'H-bridge, angle sensor', 1)}${box(1030, 18, 160, 60, 'Gearmotor', '12 V, 169:1')}
    ${box(780, 108, 190, 60, 'Motor controller, 4 ×', 'Flipsky 75100')}${box(1030, 108, 160, 60, 'Hub motor', '36 V, 250 W')}
    ${box(10, 208, 160, 60, 'Battery', '36 V, 432 Wh')}${box(250, 208, 190, 60, 'Power switch', 'MOSFET 1.7 mΩ', 1)}${box(520, 208, 190, 60, 'Fuses and bus bars', '36 V, converter 12 V')}
  </svg>`;
}
