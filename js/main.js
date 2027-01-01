// The page: the scroll position drives one timeline, the stage follows it with a little damping.
import { cable } from './model.js';
import { buildPlan } from './plan.js';
import { buildElectronics } from './electronics.js';
import { buildCharts } from './charts.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const query = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || query.has('reduced');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const steps = $$('.step');
for (const s of steps) if (s.dataset.len) s.style.setProperty('--len', s.dataset.len);

buildPlan($('#plan'), $('#angles tbody'), $('#modes'), $('#kap'), $('#kapv'), $('#modenote'), $('#kctl'), reduced);
buildElectronics($('#boards'), $('#can'), $('#estop'), $('#path'));
buildCharts($('#charts'));

// a number and its unit stay on one line
const walk = document.createTreeWalker($('main'), NodeFilter.SHOW_TEXT);
while (walk.nextNode()) walk.currentNode.data = walk.currentNode.data.replace(/(\d) (?=(mm|ms|s|kg|km|kbit|kHz|Hz|V|A|W|Wh|m|mΩ|Ω|°C|bits|cells|parts|layers)\b|Ω|mΩ|°C)/g, '$1\u00a0');

const nums = $('#nums');
steps.forEach((s, i) => { const a = document.createElement('a'); a.href = `#${s.id}`; a.setAttribute('aria-label', `${i + 1} ${s.dataset.name}`); nums.append(a); });

let metrics = [];
const measure = () => { metrics = steps.map((s) => ({ top: s.offsetTop, h: s.offsetHeight, vh: innerHeight })); };
// u = step + progress: 0 to 0.8 is the hold, 0.8 to 1 the change to the next step
function timeline(y) {
  for (let i = 0; i < metrics.length; i++) {
    const m = metrics[i];
    if (y < m.top + m.h || i === metrics.length - 1) {
      const hold = Math.max(m.h - m.vh, 1), d = y - m.top;
      return d <= hold ? i + 0.8 * clamp(d / hold) : i + 0.8 + 0.2 * clamp((d - hold) / m.vh);
    }
  }
  return 0;
}
const bleeds = $$('.bleed');
const onBleed = () => bleeds.some((b) => { const q = b.getBoundingClientRect(); return q.top < innerHeight * 0.5 && q.bottom > innerHeight * 0.5; });
let shown = -1;
function mark(u) {
  const dark = onBleed(), i = dark ? 0 : Math.min(steps.length - 1, Math.floor(u + 0.1));
  const light = !dark && steps[i].classList.contains('white');
  if (i !== shown) {
    shown = i; root.classList.toggle('light', light);
    $('#secname').textContent = steps[i].dataset.name; $('#pno').textContent = `//${String(i + 1).padStart(2, '0')}`;
    $$('a', nums).forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
  return light;
}

// the drum
const drum = $('#drum');
let stage = null;
function drumText() {
  const st = +drum.value, c = cable(st);
  $('#drumv').textContent = `${st > 0 ? '+' : st < 0 ? '−' : ''}${Math.abs(st)}°`;
  $('#dturn').textContent = c.turns.toFixed(2);
  $('#dlen').textContent = `${Math.round(c.len).toLocaleString('en-GB')} mm`;
  if (stage) stage.setDrum(st);
}
drum.addEventListener('input', drumText); drumText();

const stillSrc = (i) => `img/still-${i.closest('.step').id.slice(1)}${innerWidth / innerHeight < 0.9 ? '-p' : ''}.webp`;
const setStills = () => $$('.still').forEach((i) => { const f = stillSrc(i); if (i.getAttribute('src') !== f) i.src = f; });
function pictures() { root.classList.add('pictures'); setStills(); addEventListener('resize', setStills); mark(timeline(scrollY)); addEventListener('scroll', () => mark(timeline(scrollY)), { passive: true }); }

const hasGL = () => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } };
measure(); addEventListener('load', measure); document.fonts?.ready.then(measure);
new ResizeObserver(measure).observe(document.body);
mark(timeline(scrollY));

if (query.has('pictures') || !hasGL()) { pictures(); window.__ready = Promise.resolve(); } else {
  const first = $('#s1 .still'); first.src = stillSrc(first);
  window.__ready = import('./stage.js').then((m) => m.createStage({ canvas: $('#stage'), over: $('#over'), reduced })).then((s) => {
    stage = s; drumText(); root.classList.add('ready3d');
    addEventListener('resize', () => { measure(); s.resize(); });
    let u = timeline(scrollY), t0 = 0;
    const loop = (t) => {
      const dt = Math.min(0.1, (t - t0) / 1000); t0 = t;
      const want = timeline(scrollY);
      u = reduced || query.has('still') || Math.abs(want - u) > 1.2 ? want : u + (want - u) * (1 - Math.exp(-dt * 11));
      if (Math.abs(want - u) < 2e-5) u = want;
      s.frame(u, mark(want)); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    // drag to turn
    for (const el of $$('.drag')) {
      let x = null;
      el.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button,input')) return; x = e.clientX; });
      addEventListener('pointermove', (e) => { if (x === null) return; s.turn((x - e.clientX) * 0.35); x = e.clientX; });
      for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { x = null; });
    }
    addEventListener('keydown', (e) => { if (e.target.closest?.('input,button')) return; if (e.key === 'ArrowLeft') s.turn(12); if (e.key === 'ArrowRight') s.turn(-12); });
  }).catch((e) => { console.warn(e); pictures(); });
}
