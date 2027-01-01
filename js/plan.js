// Plan view of the steering: front is up. Screen x = -y of the vehicle, screen y = -x, in mm.
import { UNITS, targets, unitAngle, motorSign } from './model.js';

const MODES = {
  drive: ['Drive', 'Front and back wheels steer, the side wheels stay straight. The turning centre lies on the axis of the side wheels.'],
  turn: ['Turn on the spot', 'The turning centre lies between the side wheels. Yaw rate up to 60° per second.'],
  side: ['Sideways', 'All four wheels stand across the vehicle. Speed up to 3 km/h.'],
  park: ['Park', 'Neighbouring wheels stand at right angles, so the vehicle cannot roll in any direction. The worm gears hold the angles.'],
};
const num = (v, d = 1) => `${v < -0.049 ? '−' : ''}${Math.abs(v).toFixed(d)}`;

export function buildPlan(svg, body, modesEl, slider, out, note, ctl, reduced) {
  let mode = 'drive';
  const now = { F: 0, L: 0, B: 0, R: 0 };
  const buttons = Object.entries(MODES).map(([id, [name]]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name;
    b.addEventListener('click', () => { mode = id; update(); }); modesEl.append(b); return [id, b];
  });
  svg.innerHTML = `<defs><clipPath id="pc"><rect x="-760" y="-470" width="1520" height="940"/></clipPath></defs>
    <g clip-path="url(#pc)"><g id="pathg" fill="none" stroke="#0077FF" stroke-width="2.5" opacity=".55"></g>
    <circle r="340" fill="#FFFFFF" stroke="#1D1D1F" stroke-width="4"/>
    <path d="M-60 -340 A 345 345 0 0 1 60 -340" fill="none" stroke="#0077FF" stroke-width="14"/>
    <g id="radii" stroke="#0077FF" stroke-width="2" stroke-dasharray="10 9"></g>
    <g id="wheels"></g><g id="icr"></g></g>`;
  const wheels = svg.querySelector('#wheels'), radii = svg.querySelector('#radii'), icrG = svg.querySelector('#icr'), pathG = svg.querySelector('#pathg');
  const W = {};
  for (const u in UNITS) {
    const p = UNITS[u], g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = `<circle r="103" fill="none" stroke="#C9DCF5" stroke-width="3"/><g class="w"><rect x="-19" y="-100" width="38" height="200" rx="15" fill="#1D1D1F"/><path class="a" d="M0 -112V-178M-15 -156L0 -180L15 -156" fill="none" stroke="#0077FF" stroke-width="7"/></g><circle r="7" fill="#FFFFFF"/>`;
    g.setAttribute('transform', `translate(${-p.y} ${-p.x})`); wheels.append(g); W[u] = g;
    body.insertAdjacentHTML('beforeend', `<tr data-u="${u}"><td>${p.name}</td><td></td><td></td><td></td></tr>`);
  }
  function draw() {
    for (const u in UNITS) {
      W[u].querySelector('.w').setAttribute('transform', `rotate(${-now[u]})`);
    }
  }
  let raf = 0;
  function go(t) {
    cancelAnimationFrame(raf);
    const step = () => {
      let more = false;
      for (const u in t) { const d = t[u] - now[u]; if (Math.abs(d) > 0.05) { now[u] += reduced ? d : d * 0.16; more = true; } else now[u] = t[u]; }
      draw(); if (more) raf = requestAnimationFrame(step);
    };
    step();
  }
  function update() {
    const k = Math.abs(+slider.value) < 0.01 ? 0 : +slider.value, t = targets(mode, k);
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', id === mode ? 'true' : 'false');
    ctl.style.visibility = mode === 'drive' ? 'visible' : 'hidden'; slider.disabled = mode !== 'drive';
    out.textContent = k === 0 ? 'straight' : `${k > 0 ? 'left' : 'right'}, radius ${(1 / Math.abs(k)).toFixed(2)} m`;
    note.textContent = MODES[mode][1];
    // turning centre on the line of the side wheels, x = -12 mm
    const cy = mode === 'drive' ? (k ? 1000 / k : null) : mode === 'turn' ? 0 : null;
    radii.innerHTML = icrG.innerHTML = pathG.innerHTML = '';
    if (cy !== null) {
      for (const u in UNITS) radii.innerHTML += `<line x1="${-UNITS[u].y}" y1="${-UNITS[u].x}" x2="${-cy}" y2="12"/>`;
      icrG.innerHTML = Math.abs(cy) < 690 ? `<circle cx="${-cy}" cy="12" r="13" fill="#0077FF" stroke="#FFFFFF" stroke-width="4"/><text x="${Math.max(-590, Math.min(590, -cy))}" y="66" text-anchor="middle" class="b">turning centre</text>` : '';
      if (mode === 'drive') for (const u of ['F', 'L', 'R']) { const r = Math.hypot(UNITS[u].x + 12, UNITS[u].y - cy); pathG.innerHTML += `<circle cx="${-cy}" cy="12" r="${r}"/>`; }
    } else if (mode === 'drive') for (const u of ['L', 'F', 'R']) pathG.innerHTML += `<line x1="${-UNITS[u].y}" y1="-470" x2="${-UNITS[u].y}" y2="470"/>`;
    for (const u in UNITS) {
      const a = unitAngle(u, t[u], mode), s = mode === 'park' ? 0 : motorSign(u, t[u], mode), c = body.querySelector(`[data-u="${u}"]`).children;
      c[1].textContent = `${num(t[u])}°`; c[2].textContent = `${num(a.angle)}°`; c[3].textContent = s === 0 ? 'stands' : s > 0 ? 'forwards' : 'backwards';
      const arrow = W[u].querySelector('.a');
      // the arrow shows where the tyre rolls; in Turn two wheels roll against their drawn direction
      const roll = mode === 'turn' ? s * a.sign : 1;
      arrow.setAttribute('transform', roll < 0 ? 'rotate(180)' : ''); arrow.style.display = mode === 'park' ? 'none' : '';
    }
    go({ ...t });
  }
  slider.addEventListener('input', update); update();
}
