import * as THREE from 'three';
import { makeTerrain, textures, buildGround, buildBuildings, buildGrid, buildVegetation, buildProps, buildParkedCars, buildFacadeCrops, carGeometry, mergeGeos, pip } from './world.js?v=t10';

const Q = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const $ = (s) => document.querySelector(s);
const status = (t) => { const e = $('#loadmsg'); if (e) e.textContent = t; };

const W = await (await fetch('data/world.json?v=t10')).json();
status('Costruisco le strade…');
const hAt = makeTerrain(W.terrain);

// ---------- renderer / scena
const renderer = new THREE.WebGLRenderer({ antialias: !isTouch, powerPreference: 'high-performance' });
const DPR = Math.min(window.devicePixelRatio || 1, isTouch ? 1.6 : 2);
renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = Q.get('shadows') !== '0'; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const SKY = new THREE.Color('#bcd6ea');
scene.background = SKY; scene.fog = new THREE.Fog(SKY, 70, 260); window.__fog = scene.fog;
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.2, 900);
scene.add(new THREE.HemisphereLight('#e6f1ff', '#9a8f80', 1.75));
const sun = new THREE.DirectionalLight('#fff4e0', 1.7); sun.position.set(-60, 110, 50); sun.castShadow = renderer.shadowMap.enabled;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048); const SC = 55;
Object.assign(sun.shadow.camera, { left: -SC, right: SC, top: SC, bottom: -SC, near: 1, far: 300 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// cielo: cupola a gradiente
{
  const g = new THREE.SphereGeometry(700, 24, 12); const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#5d9bd6') }, bot: { value: SKY } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vp; void main(){ float t = clamp(vp.y*2.2,0.0,1.0); gl_FragColor = vec4(mix(bot, top, t),1.0); }' });
  const sky = new THREE.Mesh(g, m); sky.renderOrder = -1; scene.add(sky); window.__sky = sky;
  // colline a nord (fuori area), sfumate dalla nebbia
  const hills = new THREE.Group(); const hm = new THREE.MeshLambertMaterial({ color: '#6f8a5c', flatShading: true });
  for (let i = 0; i < 16; i++) { const a = -Math.PI * 0.95 + i / 15 * Math.PI * 0.9; const r = 420 + (i % 3) * 60; const c = new THREE.Mesh(new THREE.ConeGeometry(120 + (i % 4) * 30, 90 + (i * 37 % 70), 7), hm); c.position.set(Math.cos(a) * r, 30, Math.sin(a) * r); hills.add(c); }
  scene.add(hills);
}
const TX = textures();
const grid = buildGrid(W);
scene.add(buildGround(W, hAt, TX));
status('Alzo i palazzi…');
const B = buildBuildings(W, hAt, TX, grid); scene.add(B.group); scene.add(buildFacadeCrops(W, hAt));
scene.add(buildVegetation(W, hAt));
scene.add(buildProps(W, hAt));
scene.add(buildParkedCars(W, hAt));

// ---------- collisioni
const play = W.play || W.core;
const colliders = []; // cerchi statici: alberi, auto parcheggiate
W.trees.forEach(([x, z, k]) => { if (k !== 'shrub' && k !== 'oleander') colliders.push([x, z, 0.45]); });
W.cars.forEach(([x, z, a]) => { const fx = Math.sin(a), fz = Math.cos(a); colliders.push([x + fx * 1.2, z + fz * 1.2, 1.0], [x - fx * 1.2, z - fz * 1.2, 1.0]); });
W.props.forEach(([x, z, a, k]) => { if (k === 'lamp' || k.startsWith('sign_')) colliders.push([x, z, 0.15]); if (k === 'roundabout') colliders.push([x, z, 4.0]); });
const segBlocks = W.hedges.filter(h => h.k !== 'flowerbed').map(h => h.p);
const cgrid = new Map(); const ck = (i, j) => i * 100000 + j;
colliders.forEach((c, i) => { const k = ck(Math.floor(c[0] / 8), Math.floor(c[1] / 8)); (cgrid.get(k) || cgrid.set(k, []).get(k)).push(c); });
function pushOut(x, z, r) {
  // edifici: spingi fuori dal poligono più vicino
  for (let it = 0; it < 2; it++) {
    for (const b of grid.near(x, z, r + 1)) {
      const [a, c, d, e] = b._bb; if (x < a - r || x > d + r || z < c - r || z > e + r) continue;
      const rr = b.r; let best = 1e9, bx = 0, bz = 0;
      for (let i = 0; i < rr.length; i++) {
        const [x1, z1] = rr[i], [x2, z2] = rr[(i + 1) % rr.length]; const dx = x2 - x1, dz = z2 - z1; const L2 = dx * dx + dz * dz || 1;
        let t = ((x - x1) * dx + (z - z1) * dz) / L2; t = Math.max(0, Math.min(1, t)); const px = x1 + dx * t, pz = z1 + dz * t; const dd = Math.hypot(x - px, z - pz);
        if (dd < best) { best = dd; bx = px; bz = pz; }
      }
      const inside = pip(x, z, rr);
      if (inside || best < r) {
        let nx = x - bx, nz = z - bz; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (inside) { nx = -nx; nz = -nz; }
        x = bx + nx * (r + 0.01); z = bz + nz * (r + 0.01);
      }
    }
  }
  for (let i = Math.floor((x - 3) / 8); i <= Math.floor((x + 3) / 8); i++) for (let j = Math.floor((z - 3) / 8); j <= Math.floor((z + 3) / 8); j++) for (const c of (cgrid.get(ck(i, j)) || [])) {
    const dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz), m = r + c[2]; if (d < m && d > 1e-4) { x = c[0] + dx / d * m; z = c[1] + dz / d * m; }
  }
  for (const [[x1, z1], [x2, z2]] of segBlocks) {
    if (Math.abs(x - x1) > 12 && Math.abs(x - x2) > 12) continue;
    const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1; let t = ((x - x1) * dx + (z - z1) * dz) / L2; t = Math.max(0, Math.min(1, t));
    const px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(x - px, z - pz), m = r + 0.35; if (d < m && d > 1e-4) { x = px + (x - px) / d * m; z = pz + (z - pz) / d * m; }
  }
  // limiti dell'area modellata
  if (!pip(x, z, play)) {
    let best = 1e9, bx = x, bz = z;
    for (let i = 0; i < play.length; i++) { const [x1, z1] = play[i], [x2, z2] = play[(i + 1) % play.length]; const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1; let t = ((x - x1) * dx + (z - z1) * dz) / L2; t = Math.max(0, Math.min(1, t)); const px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; bx = px; bz = pz; } }
    x = bx; z = bz; return [x, z, true];
  }
  return [x, z, false];
}

// ---------- auto del giocatore
const CAR = new THREE.Group();
{
  const cg = carGeometry();
  const body = new THREE.Mesh(cg.body, new THREE.MeshLambertMaterial({ color: '#c8102e' })); body.castShadow = true;
  const dark = new THREE.Mesh(cg.dark, new THREE.MeshLambertMaterial({ color: '#1b1e22' })); dark.castShadow = true;
  const lightG = mergeGeos([new THREE.BoxGeometry(0.3, 0.14, 0.05).translate(-0.6, 0.66, 2.01), new THREE.BoxGeometry(0.3, 0.14, 0.05).translate(0.6, 0.66, 2.01)]);
  const lights = new THREE.Mesh(lightG, new THREE.MeshBasicMaterial({ color: '#fff7d6' }));
  const tailG = mergeGeos([new THREE.BoxGeometry(0.34, 0.12, 0.05).translate(-0.6, 0.7, -2.01), new THREE.BoxGeometry(0.34, 0.12, 0.05).translate(0.6, 0.7, -2.01)]);
  const tails = new THREE.Mesh(tailG, new THREE.MeshBasicMaterial({ color: '#ff2a2a' }));
  CAR.add(body, dark, lights, tails); scene.add(CAR);
}
// ---------- personaggio
const HERO = new THREE.Group(); const limbs = {};
{
  const skin = new THREE.MeshLambertMaterial({ color: '#e0b896' }), shirt = new THREE.MeshLambertMaterial({ color: '#2f6db5' }), pants = new THREE.MeshLambertMaterial({ color: '#2b2f3a' }), shoe = new THREE.MeshLambertMaterial({ color: '#f2f2f2' }), hair = new THREE.MeshLambertMaterial({ color: '#3a2a20' });
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
  const torso = part(new THREE.BoxGeometry(0.46, 0.6, 0.26), shirt, 0, 1.22, 0);
  const head = part(new THREE.SphereGeometry(0.15, 12, 10), skin, 0, 1.7, 0); const hr = part(new THREE.SphereGeometry(0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hair, 0, 1.72, -0.01);
  const mkLimb = (w, len, mat, x, y, foot) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); const m = part(new THREE.BoxGeometry(w, len, w), mat, 0, -len / 2, 0); piv.add(m); if (foot) piv.add(part(new THREE.BoxGeometry(w + .02, 0.08, 0.26), shoe, 0, -len, 0.05)); HERO.add(piv); return piv; };
  limbs.la = mkLimb(0.12, 0.6, skin, -0.31, 1.5); limbs.ra = mkLimb(0.12, 0.6, skin, 0.31, 1.5);
  limbs.ll = mkLimb(0.16, 0.9, pants, -0.12, 0.92, true); limbs.rl = mkLimb(0.16, 0.9, pants, 0.12, 0.92, true);
  HERO.add(torso, head, hr); scene.add(HERO);
}

// ---------- stato
const S = {
  mode: 'foot', // 'foot' | 'car'
  hero: { x: W.spawn.x, z: W.spawn.z, a: W.spawn.a, v: 0, phase: 0 },
  car: { x: 0, z: 0, a: W.spawn.a, v: 0, steer: 0 },
  cam: 0, t: 0,
};
{ // auto parcheggiata accanto allo spawn (in carreggiata, 3 m avanti)
  const fx = Math.sin(W.spawn.a), fz = Math.cos(W.spawn.a);
  S.car.x = W.spawn.x + fx * 6; S.car.z = W.spawn.z + fz * 6; S.car.a = W.spawn.a;
  S.hero.x = W.spawn.x - fz * 0.0 - fx * 1; S.hero.z = W.spawn.z - fz * 1;
}
// rimuovi collisori delle auto parcheggiate troppo vicine allo spawn dell'auto
for (const [k, arr] of cgrid) for (let i = arr.length - 1; i >= 0; i--) { const c = arr[i]; if (Math.hypot(c[0] - S.car.x, c[1] - S.car.z) < 2.2 && c[2] === 1.0) arr.splice(i, 1); }

// ---------- input
const K = {}; addEventListener('keydown', (e) => { K[e.code] = true; if (e.code === 'KeyE') toggleCar(); if (e.code === 'KeyC') S.cam = (S.cam + 1) % 3; if (e.code === 'KeyM') $('#mini').classList.toggle('hide'); if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', (e) => { K[e.code] = false; });
const joy = { x: 0, y: 0, active: false, id: null };
let runToggle = false;
function setupTouch() {
  const base = $('#joy'), knob = $('#knob');
  const pos = (t) => { const r = base.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = t.clientX - cx, dy = t.clientY - cy; const m = r.width / 2; const L = Math.hypot(dx, dy); if (L > m) { dx = dx / L * m; dy = dy / L * m; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  base.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; joy.id = t.identifier; joy.active = true; pos(t); }, { passive: false });
  addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === joy.id) { e.preventDefault(); pos(t); } }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.active = false; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  const btn = (id, fn) => $(id).addEventListener('touchstart', (e) => { e.preventDefault(); fn(); }, { passive: false });
  btn('#bE', toggleCar); btn('#bC', () => S.cam = (S.cam + 1) % 3);
  btn('#bRun', () => { runToggle = !runToggle; $('#bRun').classList.toggle('on', runToggle); });
  // trascinare sul lato destro: ruota la camera
  let drag = null;
  renderer.domElement.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; if (t.clientX > innerWidth * 0.4) drag = { id: t.identifier, x: t.clientX }; }, { passive: true });
  addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (drag && t.identifier === drag.id) { camYaw -= (t.clientX - drag.x) * 0.008; drag.x = t.clientX; } }, { passive: true });
  addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (drag && t.identifier === drag.id) drag = null; });
}
let camYaw = 0; // offset manuale della camera
let mouseDrag = null;
renderer.domElement.addEventListener('mousedown', (e) => { mouseDrag = e.clientX; });
addEventListener('mousemove', (e) => { if (mouseDrag !== null) { camYaw -= (e.clientX - mouseDrag) * 0.006; mouseDrag = e.clientX; } });
addEventListener('mouseup', () => mouseDrag = null);
function toggleCar() {
  if (S.mode === 'foot') {
    if (Math.hypot(S.hero.x - S.car.x, S.hero.z - S.car.z) < 4.5) { S.mode = 'car'; camYaw = 0; }
    else flash('Avvicinati all\'auto rossa per salire');
  } else if (Math.abs(S.car.v) < 6) {
    S.car.v = 0; S.mode = 'foot'; const rx = Math.cos(S.car.a), rz = -Math.sin(S.car.a);
    let [x, z] = pushOut(S.car.x - rx * 2.0, S.car.z - rz * 2.0, 0.35); S.hero.x = x; S.hero.z = z; S.hero.a = S.car.a; camYaw = 0;
  } else flash('Rallenta per scendere');
}
let flashT = 0; function flash(t) { const e = $('#flash'); e.textContent = t; e.classList.add('show'); flashT = 2.2; }

function input() {
  let f = 0, s = 0;
  if (K.KeyW || K.ArrowUp) f += 1; if (K.KeyS || K.ArrowDown) f -= 1; if (K.KeyA || K.ArrowLeft) s -= 1; if (K.KeyD || K.ArrowRight) s += 1;
  const run = K.ShiftLeft || K.ShiftRight || runToggle;
  if (joy.active) { f = -joy.y; s = joy.x; }
  return { f, s, run, brake: K.Space };
}

// ---------- fisica
function stepFoot(dt, I) {
  const H = S.hero;
  // movimento relativo alla camera
  const camA = Math.atan2(camera.position.x - H.x, camera.position.z - H.z) + Math.PI; // direzione guardata
  let mx = 0, mz = 0; const mag = Math.min(1, Math.hypot(I.f, I.s));
  if (mag > 0.08) {
    const fx = Math.sin(camA), fz = Math.cos(camA), rx = -fz, rz = fx; // destra = (-fz, fx)
    mx = fx * I.f + rx * I.s; mz = fz * I.f + rz * I.s;
    const L = Math.hypot(mx, mz) || 1; mx /= L; mz /= L;
    const target = Math.atan2(mx, mz); let d = target - H.a; d = Math.atan2(Math.sin(d), Math.cos(d)); H.a += d * Math.min(1, dt * 12);
  }
  const sp = mag > 0.08 ? (I.run ? 6.0 : 2.4) * mag : 0; H.v += (sp - H.v) * Math.min(1, dt * 10);
  let x = H.x + Math.sin(H.a) * H.v * dt, z = H.z + Math.cos(H.a) * H.v * dt;
  [x, z] = pushOut(x, z, 0.35);
  // non passare attraverso l'auto del giocatore
  const dx = x - S.car.x, dz = z - S.car.z; const ca = Math.cos(S.car.a), sa = Math.sin(S.car.a);
  const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
  if (Math.abs(lx) < 1.25 && Math.abs(lz) < 2.45) { const px = Math.abs(lx) / 1.25, pz = Math.abs(lz) / 2.45; let nlx = lx, nlz = lz; if (px > pz) nlx = Math.sign(lx) * 1.26; else nlz = Math.sign(lz) * 2.46; x = S.car.x + nlx * ca + nlz * sa; z = S.car.z - nlx * sa + nlz * ca; }
  H.x = x; H.z = z; H.phase += H.v * dt * 2.2;
}
function stepCar(dt, I) {
  const C = S.car; const max = I.run ? 22 : 15; // m/s (Shift = turbo)
  const thr = I.f; let acc = 0;
  if (thr > 0.05) acc = C.v < 0 ? 14 : 6.5 * thr; else if (thr < -0.05) acc = C.v > 0.5 ? -14 : -4 * -thr; else acc = -Math.sign(C.v) * Math.min(Math.abs(C.v) / dt, 2.5);
  if (I.brake) acc = -Math.sign(C.v) * Math.min(Math.abs(C.v) / dt, 18);
  C.v += acc * dt; C.v = Math.max(-5, Math.min(max, C.v));
  const steerT = -I.s * (0.6 / (1 + Math.abs(C.v) * 0.06)); C.steer += (steerT - C.steer) * Math.min(1, dt * 8);
  C.a += C.v * Math.tan(C.steer) / 2.6 * dt;
  let x = C.x + Math.sin(C.a) * C.v * dt, z = C.z + Math.cos(C.a) * C.v * dt;
  // collisione: due cerchi (muso e coda)
  const fx = Math.sin(C.a), fz = Math.cos(C.a); let px = 0, pz = 0;
  for (const o of [1.3, -1.3]) {
    const cx = x + fx * o, cz = z + fz * o; const [nx, nz] = pushOut(cx, cz, 1.0);
    if (Math.hypot(nx - cx, nz - cz) > 1e-3) { x += nx - cx; z += nz - cz; px += nx - cx; pz += nz - cz; }
  }
  // smorza solo la componente di velocità che spinge contro l'ostacolo (si scivola lungo i muri)
  const pl = Math.hypot(px, pz);
  if (pl > 1e-3) { const into = -(fx * px + fz * pz) / pl * Math.sign(C.v); if (into > 0) C.v *= 1 - 0.55 * into; }
  C.x = x; C.z = z;
}

// ---------- HUD: minimappa e nome via
const mini = $('#mini'); const mctx = mini.getContext('2d'); const MS = 1.1; // px per metro
const miniBg = document.createElement('canvas');
{
  const xs = W.core.map(p => p[0]), zs = W.core.map(p => p[1]); const x0 = Math.min(...xs) - 20, z0 = Math.min(...zs) - 20, x1 = Math.max(...xs) + 20, z1 = Math.max(...zs) + 20;
  miniBg.width = (x1 - x0) * MS; miniBg.height = (z1 - z0) * MS; miniBg._x0 = x0; miniBg._z0 = z0; const g = miniBg.getContext('2d');
  const P = (x, z) => [(x - x0) * MS, (z - z0) * MS];
  g.fillStyle = '#d9d3c6'; g.fillRect(0, 0, miniBg.width, miniBg.height);
  const poly = (p, c) => { g.fillStyle = c; g.beginPath(); p.o.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...P(...q))); g.closePath(); (p.h || []).forEach(h => { h.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...P(...q))); g.closePath(); }); g.fill('evenodd'); };
  W.green.forEach(p => poly(p, '#9cc27a')); W.asphalt.forEach(p => poly(p, '#6d7075'));
  W.buildings.forEach(b => { g.fillStyle = b.d ? '#e8a88a' : '#b9b4ab'; g.beginPath(); b.r.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...P(...q))); g.closePath(); g.fill(); });
  g.strokeStyle = 'rgba(200,30,30,.8)'; g.lineWidth = 2; g.beginPath(); play.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...P(...q))); g.closePath(); g.stroke();
}
function drawMini(px, pz, a) {
  const w = mini.width, h = mini.height; mctx.save(); mctx.fillStyle = '#c9c3b6'; mctx.fillRect(0, 0, w, h);
  mctx.translate(w / 2, h / 2); mctx.rotate(Math.PI + a); // in alto = direzione di marcia
  mctx.drawImage(miniBg, -(px - miniBg._x0) * MS, -(pz - miniBg._z0) * MS);
  mctx.restore();
  mctx.fillStyle = S.mode === 'car' ? '#c8102e' : '#2f6db5'; mctx.beginPath(); mctx.moveTo(w / 2, h / 2 - 8); mctx.lineTo(w / 2 + 6, h / 2 + 6); mctx.lineTo(w / 2 - 6, h / 2 + 6); mctx.closePath(); mctx.fill();
  if (S.mode === 'foot') { // posizione dell'auto
    const dx = S.car.x - px, dz = S.car.z - pz; const c = Math.cos(Math.PI + a), s = Math.sin(Math.PI + a);
    const rx = dx * c - dz * s, rz = dx * s + dz * c; const X = w / 2 + rx * MS, Y = h / 2 + rz * MS;
    if (X > 0 && X < w && Y > 0 && Y < h) { mctx.fillStyle = '#c8102e'; mctx.fillRect(X - 3, Y - 3, 6, 6); }
  }
}
// etichette strade
const labelSegs = []; W.labels.forEach(l => { for (let i = 0; i < l.p.length - 1; i++) labelSegs.push([l.p[i], l.p[i + 1], l.n]); });
function streetAt(x, z) {
  let best = 14, name = ''; for (const [[x1, z1], [x2, z2], n] of labelSegs) { const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1; let t = ((x - x1) * dx + (z - z1) * dz) / L2; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(x - x1 - dx * t, z - z1 - dz * t); if (d < best) { best = d; name = n; } }
  return name;
}

// ---------- camera
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let camInit = false;
function updateCamera(dt) {
  if (window.__freeCam) { const f = window.__freeCam; camera.position.set(...f.pos); camera.lookAt(...f.look); if (f.fov) { camera.fov = f.fov; camera.updateProjectionMatrix(); } return; }
  const car = S.mode === 'car'; const P = car ? S.car : S.hero; const y0 = hAt(P.x, P.z);
  const dists = car ? [[7.5, 3.0], [13, 6], [0.01, 60]] : [[4.2, 2.1], [8, 4.5], [0.01, 45]];
  let [back, up] = dists[S.cam];
  if (!car && S.cam === 0) { /* spalla */ }
  const a = P.a + camYaw;
  const want = new THREE.Vector3(P.x - Math.sin(a) * back, y0 + up, P.z - Math.cos(a) * back);
  const look = new THREE.Vector3(P.x + Math.sin(a) * (car ? 4 : 1.5), y0 + (car ? 1.2 : 1.5), P.z + Math.cos(a) * (car ? 4 : 1.5));
  if (S.cam === 2) { want.set(P.x, y0 + up, P.z + 0.01); look.set(P.x, y0, P.z); }
  // evita che la camera entri nei palazzi: accorcia
  if (S.cam !== 2) { for (let k = 1; k <= 6; k++) { const t = k / 6; const cx = P.x + (want.x - P.x) * t, cz = P.z + (want.z - P.z) * t; if (grid.inside(cx, cz)) { want.x = P.x + (want.x - P.x) * (t - 0.2); want.z = P.z + (want.z - P.z) * (t - 0.2); want.y = Math.max(want.y, y0 + 1.6); break; } } }
  if (!camInit) { camPos.copy(want); camLook.copy(look); camInit = true; }
  const k = Math.min(1, dt * (car ? 5 : 7)); camPos.lerp(want, k); camLook.lerp(look, Math.min(1, dt * 10));
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (!car && !joy.active && !mouseDrag && Math.abs(S.hero.v) > 0.3) camYaw *= (1 - Math.min(1, dt * 1.5));
  if (car && Math.abs(S.car.v) > 1) camYaw *= (1 - Math.min(1, dt * 2.5));
}

// ---------- loop
const clock = new THREE.Clock(); let fpsAcc = 0, fpsN = 0;
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); S.t += dt;
  const I = input();
  if (S.mode === 'foot') stepFoot(dt, I); else stepCar(dt, I);
  // auto
  const C = S.car; const cy = hAt(C.x, C.z); CAR.position.set(C.x, cy, C.z); CAR.rotation.set(0, C.a, 0);
  { const fx = Math.sin(C.a), fz = Math.cos(C.a); const pitch = Math.atan2(hAt(C.x + fx * 1.5, C.z + fz * 1.5) - hAt(C.x - fx * 1.5, C.z - fz * 1.5), 3); CAR.rotation.x = -pitch; CAR.rotation.order = 'YXZ'; }
  // personaggio
  const H = S.hero; HERO.visible = S.mode === 'foot'; HERO.position.set(H.x, hAt(H.x, H.z) + 0.02, H.z); HERO.rotation.y = H.a;
  const sw = Math.sin(H.phase) * Math.min(1, H.v / 2) * (H.v > 4 ? 0.9 : 0.6);
  limbs.ll.rotation.x = sw; limbs.rl.rotation.x = -sw; limbs.la.rotation.x = -sw * 0.9; limbs.ra.rotation.x = sw * 0.9;
  HERO.children.forEach(c => { if (c.isMesh) c.position.y = c.userData.y0 ?? (c.userData.y0 = c.position.y); });
  HERO.position.y += Math.abs(Math.sin(H.phase)) * Math.min(1, H.v / 3) * 0.06;
  updateCamera(dt);
  const P = S.mode === 'car' ? S.car : S.hero;
  sun.position.set(P.x - 60, hAt(P.x, P.z) + 110, P.z + 50); sun.target.position.set(P.x, hAt(P.x, P.z), P.z);
  window.__sky.position.copy(camera.position);
  renderer.render(scene, camera);
  // HUD
  if ((fpsN & 7) === 0) {
    drawMini(P.x, P.z, P.a);
    const n = streetAt(P.x, P.z); const st = $('#street'); if (st.textContent !== n) st.textContent = n;
    $('#speed').textContent = S.mode === 'car' ? Math.round(Math.abs(S.car.v) * 3.6) + ' km/h' : '';
    const near = S.mode === 'foot' && Math.hypot(H.x - C.x, H.z - C.z) < 4.5;
    $('#bE').textContent = S.mode === 'car' ? 'Scendi' : 'Sali'; $('#bE').classList.toggle('hint', near);
    $('#hintE').classList.toggle('show', near && !isTouch);
  }
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) $('#flash').classList.remove('show'); }
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { window.__fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
document.body.classList.toggle('touch', isTouch);
if (isTouch) setupTouch();
$('#loading').classList.add('done');
requestAnimationFrame(frame);
// API di test
window.__game = { S, W, renderer, scene, camera, K, joy, hAt, toggleCar, info: () => renderer.info.render, setCam: (i) => S.cam = i, teleport: (x, z, a) => { const P = S.mode === 'car' ? S.car : S.hero; P.x = x; P.z = z; if (a !== undefined) P.a = a; camInit = false; } };
