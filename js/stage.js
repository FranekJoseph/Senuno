// The 3D stage: one model of the vehicle stays on the page while the scroll moves camera and parts.
// Metres; x to the front of the vehicle, y up, -z to its left.
import * as THREE from 'three';
import { GLTFLoader, MeshoptDecoder, RoomEnvironment } from 'three';
import { UNITS, cable, targets, unitAngle } from './model.js';

const BLUE = 0x0077ff, rad = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// colour, roughness, metal, clear coat
const MATS = {
  alu: [0xb0b5bb, 0.38, 1], aluD: [0x8d939a, 0.44, 1], steel: [0xc4c7cb, 0.24, 1], zinc: [0xb3b8bd, 0.38, 1],
  blk: [0x141518, 0.5, 0], blkst: [0x1b1c20, 0.58, 0.2], deck: [0x191a1d, 0.8, 0], skirt: [0xa7acb2, 0.4, 1], rubber: [0x0f1012, 0.84, 0],
  brass: [0xcda24e, 0.3, 1], gold: [0xd9b25c, 0.3, 1], blue: [BLUE, 0.4, 0], prt: [0x202226, 0.62, 0], pack: [0x15171b, 0.4, 0], grey: [0x55595f, 0.5, 0],
  red: [0xc8161d, 0.4, 0], lamp: [0xf4f7ff, 0.3, 0], glass: [0x050608, 0.08, 0], pcb: [0x10251b, 0.42, 0], screw: [0x2a2c30, 0.36, 0.8], white: [0xe9eaec, 0.5, 0],
  cap_a: [0xc3d3e6], cap_s: [0x6f87a3], cap_p: [0x3a424c], cap_b: [BLUE, 0.9, 0], man: [0xe4e8ed, 1, 0],
};
const ROT = ['spindle', 'pulley', 'nut', 'hub', 'fork', 'wheel'];

const BASE = {
  az: -41, el: 14, d: 4.2, ly: 0.72, lx: 0, lz: 0, fov: 24,
  ex: 0, solo: 0, cut: 0, ux: 0, lid: 0,
  key: 0.9, rim: 0, env: 0.9, canvas: 1, sx: 0.2, sy: 0, shadow: 1,
};
const P = (...o) => Object.assign({}, BASE, ...o);

// steps: 0 overview, 1 size, 2 assembly, 3 wheel unit, 4 drum, 5 steering, 6 boards, 7 charts, 8 end
function makeKeys(up) {
  const dark = { key: 0.7, rim: 0.25, env: 1.25, shadow: 0 };
  const hero = up ? { ...dark, d: 7.4, el: 9, ly: 0.78, sx: 0, sy: 0.19 } : { ...dark, d: 4.55, el: 9, ly: 0.8, sx: 0.2 };
  const side = { az: 0, el: 2.5, fov: 9, ly: 1.02, d: up ? 38 : 17.6, sx: up ? -0.03 : 0.17, sy: up ? 0.225 : 0 };
  const asm = up ? { d: 8, el: 14, ly: 0.8, sx: -0.12, sy: 0.2 } : { d: 4.7, el: 14, ly: 0.8, sx: 0.12 };
  const open = { ex: 1, ly: 1.27, d: up ? 13 : 7.3, el: 12 };
  const unit = { solo: 1, az: 12, el: 12, ly: 0.18, lx: 0.045, d: up ? 2.9 : 1.55, sx: up ? -0.12 : 0.09, sy: up ? 0.24 : 0 };
  const apart = { ly: 0.37, d: up ? 4.6 : 2.3, ux: 0.74 };
  const top = { solo: 1, az: 0, el: 82, ly: 0.3, lx: 0.02, d: up ? 1.75 : 1.0, sx: up ? -0.02 : 0.15, sy: up ? 0.25 : 0, lid: 1, shadow: 0 };
  return [
    [0.0, P(hero, { key: 0.3, env: 0.9 })],
    [0.8, P(hero, { az: -62 })],
    [0.89, P(hero, { az: -64, canvas: 0 })],
    [0.93, P(side, { canvas: 0 })],
    [1.0, P(side)], [1.8, P(side)],
    [2.1, P(asm, { az: -35 })],
    [2.3, P(asm, { az: -30 }, open)],
    [2.46, P(asm, { az: -18 }, open)],
    [2.58, P(asm, { az: 4 }, open, { ly: 1.34, d: up ? 7 : 3.9 })],
    [2.72, P(asm, { az: 24 }, open, { ly: 0.62, d: up ? 6.4 : 3.7, el: 20 })],
    [2.8, P(asm, { az: 30 }, open, { ly: 0.34, d: up ? 6 : 3.4, el: 16 })],
    [2.9, P(asm, { az: 30 }, open, { ly: 0.3, d: up ? 6 : 3.4, canvas: 0 })],
    [2.93, P(unit, { canvas: 0 })],
    [3.0, P(unit, { az: 20 })],
    [3.2, P(unit)],
    [3.34, P(unit, { cut: 1, az: 6, el: 6 })],
    [3.46, P(unit, { cut: 1, az: 6, el: 6 })],
    [3.68, P(unit, { cut: 1, az: 10, el: 9 }, apart)],
    [3.8, P(unit, { cut: 1, az: 14, el: 9 }, apart)],
    [3.9, P(unit, { cut: 1, az: 14, el: 9 }, apart, { canvas: 0 })],
    [3.93, P(top, { lid: 0, canvas: 0 })],
    [4.0, P(top, { el: 60, lid: 0.3 })],
    [4.25, P(top)], [4.8, P(top)],
    [4.9, P(top, { canvas: 0 })],
    [7.86, P(hero, { canvas: 0, az: 40 })],
    [8.0, P(hero, { az: 36 })], [9, P(hero, { az: 20 })],
  ];
}
function poseAt(keys, u, out) {
  let a = keys[0], b = keys[keys.length - 1];
  if (u <= a[0]) b = a; else if (u >= b[0]) a = b;
  else for (let i = 0; i < keys.length - 1; i++) if (u >= keys[i][0] && u <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
  const t = a === b ? 0 : ease((u - a[0]) / (b[0] - a[0]));
  for (const k in BASE) out[k] = a[1][k] + (b[1][k] - a[1][k]) * t;
  return out;
}

// how far each layer moves up when the vehicle is taken apart (m)
const LIFT = { platform: 0.36, elec: 0.52, skirt: 0.72, deck: 0.88, post: 0.98 };
const UNITLIFT = { wheel: 0, fork: 0, vesc: 0.14, plate: 0.14, motor: 0.04, drive: 0.2, brgL: 0.2, housing: 0.28, brgU: 0.4, nut: 0.47, shaft: 0.26, belt: 0.43, pulley: 0.43, spindle: 0.07, legs: 0.5, drum: 0.52, hub: 0.56, lid: 0.64, wb: 0.7 };
// part, name, second line, point in metres, [from, to] on the timeline
const LABELS = [
  ['post', 'Steering post', 'yoke, display, stop button', [0.3, 0.95, 0.0], 2.3, 2.7],
  ['deck', 'Deck', '10 mm aluminium 6082', [0.3, 0.386, 0.1], 2.3, 2.75],
  ['skirt', 'Skirt', '3 mm aluminium, rolled', [0.33, 0.27, 0.06], 2.3, 2.79],
  ['elec', 'Electronics plate', 'main board, fuses, bus bars', [0.11, 0.3, 0.03], 2.3, 2.85],
  ['platform', 'Platform and battery', '5 mm steel, 36 V 432 Wh', [0.3, 0.237, 0.09], 2.3, 2.85],
  ['units', 'Wheel units', 'four identical, 12.4 kg each', [0.26, 0.1, 0.04], 2.3, 2.85],
  ['lid', 'Lid with wheel board', 'angle sensor above the spindle', [0.09, 0.332, 0], 3.36, 3.85],
  ['drum', 'Cable drum', 'for 1,160 mm of cable', [0.1, 0.318, 0], 3.36, 3.85],
  ['belt', 'Toothed belt', 'AT5, 22 to 60 teeth', [0.08, 0.28, 0], 3.36, 3.85],
  ['brgU', 'Tapered bearings', '2 × SKF 32007 X, preloaded', [0.03, 0.26, 0], 3.36, 3.85],
  ['housing', 'Housing', 'aluminium 6082', [0.05, 0.243, 0], 3.36, 3.85],
  ['spindle', 'Hollow spindle', '42CrMo4, bore Ø20', [0.017, 0.3, 0], 3.36, 3.85],
  ['motor', 'Worm gearmotor', '12 V, 169:1', [0.2, 0.18, 0.02], 3.1, 3.85, 1],
  ['fork', 'Fork', 'laser-cut steel, 5 mm', [0.05, 0.211, 0.07], 3.1, 3.85, 1],
  ['wheel', 'Hub motor', '250 W, tyre 200 mm', [0.085, 0.06, 0.019], 3.1, 3.85, 1],
];

export async function createStage({ canvas, over, reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080a);
  const pm = new THREE.PMREMGenerator(renderer);
  const envLight = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  // the dark room: one large soft light from above left, a narrow one from the right, thin blue strips behind
  const studio = (az) => {
    const st = new THREE.Scene(); st.background = new THREE.Color(0x020305);
    const c = Math.cos(az * rad), n = Math.sin(az * rad);
    const panel = (w, h, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x * c + z * n, y, z * c - x * n); m.lookAt(0, 0, 0); st.add(m); };
    panel(4, 11, -7, 3, 4.5, 0xffffff, 7); panel(1.2, 11, 6.5, 2, 5, 0xffffff, 5); panel(7, 2.5, 0, 9, -2, 0xffffff, 4); panel(3, 3, 1, 6, 8, 0xffffff, 3); panel(5, 9, 8, 1, 0, 0xffffff, 1.5); panel(0.6, 9, 4.6, 1, -7, BLUE, 16); panel(0.5, 9, -5, 1, -7, BLUE, 9);
    return pm.fromScene(st, 0.015).texture;
  };
  const envDark = [studio(-52), studio(28)];
  scene.environment = envLight;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
  const key = new THREE.DirectionalLight(0xffffff, 1), rim = new THREE.DirectionalLight(BLUE, 1), rim2 = new THREE.DirectionalLight(BLUE, 1);
  scene.add(key, rim, rim2, key.target, rim.target, rim2.target);

  const mats = {};
  const mat = (n) => {
    const id = n.replace(/\.\d+$/, '');
    if (!mats[id]) { const m = MATS[id] || [0x888888, 0.5, 0]; mats[id] = id.startsWith('cap_') ? new THREE.MeshBasicMaterial({ color: m[0], side: THREE.DoubleSide, toneMapped: false }) : new THREE.MeshStandardMaterial({ color: m[0], roughness: m[1], metalness: m[2], side: THREE.DoubleSide }); if (id === 'lamp') { mats[id].emissive.set(0xf4f7ff); mats[id].emissiveIntensity = 1.2; } }
    return mats[id];
  };
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [veh, unit, cut, man] = await Promise.all(['vehicle', 'unit', 'cut', 'rider'].map((n) => loader.loadAsync(`models/${n}.glb`)));
  const parts = (g) => { const o = {}; g.scene.updateMatrixWorld(true); for (const c of [...(g.scene.children.length === 1 && !g.scene.children[0].name ? g.scene.children[0] : g.scene).children]) { c.traverse((m) => { if (m.isMesh) m.material = mat(m.material.name); }); o[c.name] = c; } return o; };
  const V = parts(veh), U = parts(unit), C = parts(cut), rider = parts(man).rider;

  // the boards carry their own picture on top
  const tl = new THREE.TextureLoader();
  const face = (file, w, h, x, y, z) => {
    const t = tl.load(file); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m;
  };

  const car = new THREE.Group(), units = {}, steer = {}, layers = {};
  for (const n of ['deck', 'skirt', 'post', 'platform', 'elec']) { layers[n] = new THREE.Group(); layers[n].add(V[n]); car.add(layers[n]); }
  layers.elec.add(face('img/face-mb.webp', 0.1, 0.13, 0.03, 0.2957, -0.055));
  const wbFace = face('img/face-wb.webp', 0.1, 0.1, 0, 0.3446, -0.005);
  for (const u in UNITS) {
    const g = new THREE.Group(), s = new THREE.Group();
    g.position.set(UNITS[u].x / 1000, 0, -UNITS[u].y / 1000); g.rotation.y = UNITS[u].phi * rad;
    for (const n in U) (ROT.includes(n) ? s : g).add(U[n].clone());
    g.add(wbFace.clone(), s); car.add(g); units[u] = g; steer[u] = s;
  }
  scene.add(car); car.add(rider);
  const straight = targets('drive', 0);
  for (const u in UNITS) steer[u].rotation.y = unitAngle(u, straight[u], 'drive').angle * rad;

  // one unit on its own: whole, and cut at its centre plane
  const solo = new THREE.Group(), S = {}, K = {}, srot = new THREE.Group();
  for (const n in U) {
    S[n] = new THREE.Group(); S[n].add(U[n].clone()); (ROT.includes(n) ? srot : solo).add(S[n]);
    const c = C[`${n}_cut`];
    if (c) { K[n] = new THREE.Group(); K[n].add(c); solo.add(K[n]); }
  }
  S.wb.add(wbFace.clone()); solo.add(srot);
  const shaftPivot = new THREE.Group(); shaftPivot.position.set(0.119, 0, 0); S.shaft.position.set(-0.119, 0, 0); solo.add(shaftPivot); shaftPivot.add(S.shaft);
  scene.add(solo);

  // the cable: a tube that is rebuilt when the steering angle changes
  const SEG = 260, SIDES = 10, cabG = new THREE.BufferGeometry();
  const pos = new Float32Array(SEG * SIDES * 3), nor = new Float32Array(SEG * SIDES * 3), idx = [];
  for (let i = 0; i < SEG - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES, c = a + SIDES, d = b + SIDES; idx.push(a, c, b, b, c, d); }
  cabG.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cabG.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); cabG.setIndex(idx);
  const cab = new THREE.Mesh(cabG, new THREE.MeshStandardMaterial({ color: 0x0066ee, roughness: 0.75, envMapIntensity: 0.35, side: THREE.DoubleSide }));
  cab.frustumCulled = false; S.drum.add(cab);
  let drumNow = null;
  function setDrum(st) {
    if (st === drumNow) return; drumNow = st;
    const { pts } = cable(st, SEG), R = 0.00475;
    for (let i = 0; i < SEG; i++) {
      const a = Math.max(0, i - 1), b = Math.min(SEG - 1, i + 1);
      let tx = pts[b * 2] - pts[a * 2], ty = pts[b * 2 + 1] - pts[a * 2 + 1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
      for (let j = 0; j < SIDES; j++) {
        const q = (j / SIDES) * Math.PI * 2, n = Math.cos(q), up = Math.sin(q), k = (i * SIDES + j) * 3;
        nor[k] = -ty * n; nor[k + 1] = up; nor[k + 2] = -tx * n;
        pos[k] = pts[i * 2] / 1000 + nor[k] * R; pos[k + 1] = 0.3166 + up * R; pos[k + 2] = -pts[i * 2 + 1] / 1000 + nor[k + 2] * R;
      }
    }
    cabG.attributes.position.needsUpdate = cabG.attributes.normal.needsUpdate = true;
    srot.rotation.y = st * rad; shaftPivot.rotation.y = st * rad * 60 / 22; dirty = true;
  }

  // soft contact shadow on the floor
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const g2 = sc.getContext('2d'), gr = g2.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, 'rgba(10,14,22,.42)'); gr.addColorStop(0.55, 'rgba(10,14,22,.22)'); gr.addColorStop(1, 'rgba(10,14,22,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.006; scene.add(shadow);

  let dirty = true, W = 0, H = 0, keys = makeKeys(false), up = false;
  function resize() {
    W = innerWidth; H = canvas.clientHeight || innerHeight; up = W / innerHeight < 0.9; keys = makeKeys(up);
    renderer.setSize(W, H, false); over.setAttribute('viewBox', `0 0 ${W} ${H}`); dirty = true;
  }
  resize();

  const pose = {}, v3 = new THREE.Vector3();
  let drag = 0, dragTo = 0, last = -1, light = null, lastSvg = '';
  const proj = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H]; };
  const inDrag = (u) => u > 1.9 && u < 3.88;

  function overlay(u) {
    if (pose.canvas < 0.6) return '';
    let s = '';
    if (u > 0.97 && u < 1.84) { // dimensions
      const g = -0.004, r = 0.34, z = 0, line = (a, b) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;
      const dimH = (y, a, b, t) => { const p = proj(a, y, z), q = proj(b, y, z); return `${line(p, q)}${line([p[0], p[1] - 7], [p[0], p[1] + 7])}${line([q[0], q[1] - 7], [q[0], q[1] + 7])}<text x="${(p[0] + q[0]) / 2}" y="${p[1] + 26}" text-anchor="middle">${t}</text>`; };
      const dimV = (x, a, b, t, side) => { const p = proj(x, a, z), q = proj(x, b, z); return `${line(p, q)}${line([p[0] - 7, p[1]], [p[0] + 7, p[1]])}${line([q[0] - 7, q[1]], [q[0] + 7, q[1]])}<text x="${p[0] + (side > 0 ? 12 : -12)}" y="${(p[1] + q[1]) / 2 + 6}" text-anchor="${side > 0 ? 'start' : 'end'}">${t}</text>`; };
      s += `<g class="dim">${dimH(g - 0.07, -r, r, '680 mm')}${dimV(r + 0.1, g, 1.56, '1,564 mm', 1)}${dimV(-r - 0.07, g, 0.386, '390 mm', -1)}</g>`;
      const hd = proj(0.1, 2.08, 0); s += `<text x="${hd[0] + 8}" y="${hd[1] + 5}">Rider, 1.80 m</text>`;
    }
    const L = LABELS.filter((l) => u > l[4] && u < l[5] && !(l[6] && u > 3.3 && u < 3.56));
    if (L.length) {
      const names = L.map((l) => {
        const m = l[3]; let y = m[1];
        if (l[4] < 3) { y += (LIFT[l[0]] || 0) * pose.ex; const a = pose.az * rad, r = Math.hypot(m[0], m[2]); return { l, p: l[0] === 'post' ? proj(m[0], y, m[2]) : proj(Math.cos(a) * r, y, -Math.sin(a) * r) }; }
        y += (UNITLIFT[l[0]] || 0) * pose.ux; return { l, p: proj(m[0], y, m[2]) };
      }).filter((n) => n.p[1] > H * 0.09 && n.p[1] < H * (up ? 0.56 : 0.97)).sort((a, b) => a.p[1] - b.p[1]);
      const gap = up ? 30 : Math.max(44, H * 0.056), edge = up ? W - 12 : W - Math.max(64, W * 0.045);
      let y = H * 0.1;
      for (const n of names) { n.y = Math.max(y, n.p[1]); y = n.y + gap; }
      const lim = H * (up ? 0.55 : 0.94);
      for (let i = names.length - 1, b = lim; i >= 0; i--) { names[i].y = Math.min(names[i].y, b); b = names[i].y - gap; }
      const wd = up ? 104 : Math.max(178, W * 0.135), x = edge - wd;
      for (const { l, p, y: ty } of names) {
        s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/><path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${(x - 30).toFixed(1)} ${ty.toFixed(1)}H${(x - 7).toFixed(1)}"/><text x="${x.toFixed(1)}" y="${(ty + 5).toFixed(1)}">${l[1]}</text>`;
        if (!up) s += `<text class="s" x="${x.toFixed(1)}" y="${(ty + 24).toFixed(1)}">${l[2]}</text>`;
      }
    }
    return s;
  }

  function frame(u, isLight) {
    if (Math.abs(dragTo - drag) > 0.05) { drag += (dragTo - drag) * (reduced ? 1 : 0.18); dirty = true; }
    if (!inDrag(u) && dragTo) { dragTo = 0; }
    if (!dirty && Math.abs(u - last) < 1e-5 && light === isLight) return;
    last = u; dirty = false;
    poseAt(keys, u, pose);
    pose.az += drag;
    canvas.style.opacity = pose.canvas.toFixed(3);
    canvas.style.visibility = pose.canvas < 0.01 ? 'hidden' : 'visible';
    if (light !== isLight) { light = isLight; scene.background.set(isLight ? 0xffffff : 0x07080a); renderer.toneMappingExposure = isLight ? 1.12 : 1.3; }
    const isSolo = pose.solo > 0.5;
    rider.visible = u > 0.93 && u < 1.9;
    car.visible = !isSolo; solo.visible = isSolo;
    for (const n in layers) layers[n].position.y = LIFT[n] * pose.ex;
    if (isSolo) {
      const c = pose.cut > 0.02;
      for (const n in UNITLIFT) {
        const y = UNITLIFT[n] * pose.ux;
        S[n].position.y = y; if (K[n]) K[n].position.y = y;
        // the front half slides away, then only the cut half stays
        const half = c && K[n];
        S[n].visible = !half; if (K[n]) K[n].visible = !!half;
      }
      S.shaft.position.set(-0.119, UNITLIFT.shaft * pose.ux, 0);
      cab.visible = !c;
      if (pose.lid > 0) { S.lid.visible = S.wb.visible = false; }
      if (!c && pose.lid === 0 && u > 3.2 && u < 3.9) cab.visible = false;
    }
    shadow.visible = pose.shadow > 0.05 && isLight; shadow.material.opacity = pose.shadow; shadow.scale.setScalar(isSolo ? 0.42 : 1.12);
    // narrow windows: step back and move the model clear of the text
    const nar = up ? 0 : clamp((1.6 - W / H) / 0.5);
    const a = pose.az * rad, e = pose.el * rad, d = pose.d * (1 + 0.42 * nar);
    camera.fov = pose.fov; camera.aspect = W / H;
    camera.near = Math.max(0.05, d - 4); camera.far = d + 8;
    camera.position.set(pose.lx + Math.sin(a) * Math.cos(e) * d, pose.ly + Math.sin(e) * d, pose.lz + Math.cos(a) * Math.cos(e) * d);
    camera.lookAt(pose.lx, pose.ly, pose.lz);
    scene.environment = isLight ? envLight : envDark[u < 4 ? 0 : 1];
    camera.setViewOffset(W, H, -(pose.sx + 0.05 * nar) * W, pose.sy * H, W, H);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const rel = (o, az, el) => { const A = a + az * rad; o.position.set(pose.lx + Math.sin(A) * Math.cos(el * rad) * 5, pose.ly + Math.sin(el * rad) * 5, Math.cos(A) * Math.cos(el * rad) * 5); o.target.position.set(pose.lx, pose.ly, 0); };
    rel(key, -38, 48); rel(rim, 142, -1); rel(rim2, -118, -3);
    key.intensity = pose.key * (isLight ? 2.1 : 2.4); rim.intensity = pose.rim; rim2.intensity = pose.rim * 0.9; scene.environmentIntensity = pose.env;
    if (pose.canvas > 0.01) renderer.render(scene, camera);
    const svg = overlay(u);
    if (svg !== lastSvg) { over.innerHTML = svg; lastSvg = svg; }
  }
  setDrum(0);
  return { frame, resize, setDrum, turn: (dx) => { dragTo += dx; dirty = true; }, touch: () => { dirty = true; }, tris: () => renderer.info.render.triangles };
}
