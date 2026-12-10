// Costruzione della scena 3D a partire da data/world.json (generato da tools/scene.py)
import * as THREE from 'three';

export function makeTerrain(T) {
  const h = T.h, nx = T.nx, nz = T.nz, s = T.step;
  return function hAt(x, z) {
    let i = (x - T.x0) / s, j = (z - T.z0) / s;
    let i0 = Math.max(0, Math.min(nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(nz - 2, Math.floor(j)));
    const fi = Math.min(1, Math.max(0, i - i0)), fj = Math.min(1, Math.max(0, j - j0));
    return h[j0 * nx + i0] * (1 - fi) * (1 - fj) + h[j0 * nx + i0 + 1] * fi * (1 - fj) + h[(j0 + 1) * nx + i0] * (1 - fi) * fj + h[(j0 + 1) * nx + i0 + 1] * fi * fj;
  };
}

// ---------- canvas textures
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function noise(g, w, h, base, amp, n, seed = 1) {
  const r = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = (r() - .5) * amp; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
}
export function textures() {
  const T = {};
  T.asphalt = canvasTex(256, 256, (g, w, h) => { noise(g, w, h, '#55575b', 0.22, 9000, 3); });
  T.pave = canvasTex(256, 256, (g, w, h) => { // marciapiede: piastrelle/autobloccanti
    noise(g, w, h, '#b9ab98', 0.12, 4000, 5);
    g.strokeStyle = 'rgba(90,70,60,.35)'; g.lineWidth = 2;
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x <= w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  });
  T.grass = canvasTex(256, 256, (g, w, h) => { noise(g, w, h, '#5f8a3f', 0.3, 12000, 7); });
  const bay = (g, x0, w, h, shutter, variant, r) => {
    // finestra con persiane liguri (verdi o marroni); il muro resta trasparente (=colore dell'edificio)
    const ww = w * 0.36, wh = h * 0.56, wx = x0 + (w - ww) / 2, wy = h * 0.2;
    g.fillStyle = 'rgba(255,250,240,.55)'; g.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); // cornice chiara
    g.fillStyle = 'rgba(255,250,240,.75)'; g.fillRect(wx - 8, wy + wh, ww + 16, 6); // davanzale
    if (variant === 2) { // persiane aperte: vetro scuro + ante ai lati
      g.fillStyle = '#2b2f33'; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(200,210,220,.25)'; g.fillRect(wx + 4, wy + 4, ww / 2 - 6, wh - 8);
      g.fillStyle = shutter; g.fillRect(wx - ww / 2 - 4, wy, ww / 2, wh); g.fillRect(wx + ww + 4, wy, ww / 2, wh);
    } else {
      g.fillStyle = shutter; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(0,0,0,.28)';
      for (let y = wy + 4; y < wy + wh; y += 6) g.fillRect(wx + 2, y, ww - 4, 2);
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      if (variant === 1) { g.fillStyle = '#2b2f33'; g.fillRect(wx + 3, wy + wh * 0.62, ww - 6, wh * 0.38 - 3); }
    }
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x0, h - 8, w, 8); // marcapiano
  };
  const upper = (shutter, seed) => canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rnd(seed);
    for (let i = 0; i < 4; i++) bay(g, i * 256, 256, h, shutter, Math.floor(r() * 3), r);
  });
  T.upGreen = upper('#3f6b46', 11); T.upBrown = upper('#6e4b35', 12);
  T.gfShop = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rnd(21);
    for (let i = 0; i < 4; i++) {
      const x = i * 256;
      g.fillStyle = 'rgba(70,64,58,.85)'; g.fillRect(x + 22, 58, 212, 184); // vetrina
      g.fillStyle = 'rgba(160,190,210,.35)'; g.fillRect(x + 30, 66, 90, 170);
      g.fillStyle = ['#2b5c9e', '#a33', '#2f7d4f', '#d9a520', '#444'][Math.floor(r() * 5)]; g.fillRect(x + 22, 26, 212, 26); // insegna
      g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 60, 35, 140, 8);
    }
  });
  T.gfArc = canvasTex(1024, 256, (g, w, h) => { // portici: ombra profonda + pilastri
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const x = i * 256; g.fillStyle = 'rgba(38,34,30,.92)'; g.fillRect(x + 40, 20, 176, 236); g.fillStyle = 'rgba(120,110,95,.5)'; g.fillRect(x + 70, 120, 110, 110); }
  });
  T.gfGarage = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rnd(31);
    for (let i = 0; i < 4; i++) {
      const x = i * 256; const c = r() < .5 ? '#a9a9a4' : (r() < .5 ? '#5f7f5a' : '#8a6d4c');
      g.fillStyle = c; g.fillRect(x + 30, 60, 196, 196); g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 64; y < 256; y += 9) g.fillRect(x + 30, y, 196, 2);
    }
  });
  T.gfPlain = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 150, w, 106); // zoccolo
    for (let i = 0; i < 4; i++) { const x = i * 256; if (i % 2) { g.fillStyle = 'rgba(60,50,40,.85)'; g.fillRect(x + 90, 70, 76, 186); } else { g.fillStyle = '#3f6b46'; g.fillRect(x + 92, 70, 72, 100); } }
  });
  return T;
}

// materiale facciata: colore del muro (vertex color) + texture con alpha (finestre, persiane)
function facadeMat(map) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec4 texel = texture2D( map, vMapUv );
        diffuseColor.rgb = mix( diffuseColor.rgb * vColor.rgb, texel.rgb, texel.a );
      #endif`)
      .replace('#include <color_fragment>', '');
  };
  return m;
}

// ---------- tessellazione per seguire il terreno
function tessellate(pos, idx, maxEdge) {
  const P = pos.slice(); const out = [];
  const mid = new Map();
  const m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; let v = mid.get(k); if (v === undefined) { v = P.length / 2; P.push((P[a * 2] + P[b * 2]) / 2, (P[a * 2 + 1] + P[b * 2 + 1]) / 2); mid.set(k, v); } return v; };
  const d2 = (a, b) => (P[a * 2] - P[b * 2]) ** 2 + (P[a * 2 + 1] - P[b * 2 + 1]) ** 2;
  const M2 = maxEdge * maxEdge; const stack = [];
  for (let i = 0; i < idx.length; i += 3) stack.push([idx[i], idx[i + 1], idx[i + 2], 0]);
  while (stack.length) {
    const [a, b, c, dep] = stack.pop();
    const ab = d2(a, b), bc = d2(b, c), ca = d2(c, a); const mx = Math.max(ab, bc, ca);
    if (mx <= M2 || dep > 10) { out.push(a, b, c); continue; }
    if (mx === ab) { const n = m(a, b); stack.push([a, n, c, dep + 1], [n, b, c, dep + 1]); }
    else if (mx === bc) { const n = m(b, c); stack.push([a, b, n, dep + 1], [a, n, c, dep + 1]); }
    else { const n = m(c, a); stack.push([a, b, n, dep + 1], [n, b, c, dep + 1]); }
  }
  return { pos: P, idx: out };
}
// poligono {o:[[x,z]], h:[[...]]} -> BufferGeometry orizzontale che segue il terreno
function flatPolys(list, hAt, lift, uvScale, maxEdge = 4, color = null) {
  const positions = [], uvs = [], indices = [], colors = []; let base = 0;
  for (const p of list) {
    if (p.o.length < 3) continue;
    const contour = p.o.map(([x, z]) => new THREE.Vector2(x, z));
    const holes = (p.h || []).filter(h => h.length >= 3).map(h => h.map(([x, z]) => new THREE.Vector2(x, z)));
    let tri;
    try { tri = THREE.ShapeUtils.triangulateShape(contour, holes); } catch (e) { continue; }
    const flat = []; contour.concat(...holes).forEach(v => flat.push(v.x, v.y));
    const idx = []; tri.forEach(t => idx.push(t[0], t[2], t[1]));
    const T = tessellate(flat, idx, maxEdge);
    for (let i = 0; i < T.pos.length; i += 2) {
      const x = T.pos[i], z = T.pos[i + 1];
      positions.push(x, hAt(x, z) + lift, z); uvs.push(x / uvScale, z / uvScale);
      if (color) colors.push(color.r, color.g, color.b);
    }
    // orientamento: normali verso l'alto
    for (let i = 0; i < T.idx.length; i += 3) {
      const a = T.idx[i], b = T.idx[i + 1], c = T.idx[i + 2];
      const ax = T.pos[a * 2], az = T.pos[a * 2 + 1], bx = T.pos[b * 2], bz = T.pos[b * 2 + 1], cx = T.pos[c * 2], cz = T.pos[c * 2 + 1];
      const cross = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (cross < 0) indices.push(base + a, base + b, base + c); else indices.push(base + a, base + c, base + b);
    }
    base += T.pos.length / 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}
// bordi (cordoli) lungo gli anelli dell'asfalto
function curbs(list, hAt, hgt) {
  const pos = [], idx = []; let n = 0;
  const ring = (r) => {
    for (let i = 0; i < r.length; i++) {
      const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length];
      const L = Math.hypot(x2 - x1, z2 - z1); const k = Math.max(1, Math.ceil(L / 3));
      for (let j = 0; j < k; j++) {
        const ax = x1 + (x2 - x1) * j / k, az = z1 + (z2 - z1) * j / k, bx = x1 + (x2 - x1) * (j + 1) / k, bz = z1 + (z2 - z1) * (j + 1) / k;
        const ha = hAt(ax, az), hb = hAt(bx, bz);
        pos.push(ax, ha - 0.05, az, bx, hb - 0.05, bz, bx, hb + hgt, bz, ax, ha + hgt, az);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2); n += 4;
      }
    }
  };
  for (const p of list) { ring(p.o); (p.h || []).forEach(ring); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- strisce (segnaletica)
function stripes(lines, zebras, hAt) {
  const pos = [], col = [], idx = []; let n = 0;
  const C = { white: new THREE.Color('#f2f2ee'), blue: new THREE.Color('#2f6fd6'), yellow: new THREE.Color('#e8c31f') };
  const quad = (ax, az, bx, bz, w, c) => {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1; const nx = -dz / L * w / 2, nz = dx / L * w / 2;
    const pts = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
    for (const [x, z] of pts) { pos.push(x, hAt(x, z) + 0.035, z); col.push(c.r, c.g, c.b); }
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2); n += 4;
  };
  for (const l of lines) {
    const c = C[l.c] || C.white; const p = l.p;
    for (let i = 0; i < p.length - 1; i++) {
      const [x1, z1] = p[i], [x2, z2] = p[i + 1]; const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.05) continue;
      if (!l.dash) { const k = Math.ceil(L / 3); for (let j = 0; j < k; j++) quad(x1 + (x2 - x1) * j / k, z1 + (z2 - z1) * j / k, x1 + (x2 - x1) * (j + 1) / k, z1 + (z2 - z1) * (j + 1) / k, l.w, c); }
      else { const [on, off] = l.dash; for (let s = 0; s < L; s += on + off) { const e = Math.min(L, s + on); quad(x1 + (x2 - x1) * s / L, z1 + (z2 - z1) * s / L, x1 + (x2 - x1) * e / L, z1 + (z2 - z1) * e / L, l.w, c); } }
    }
  }
  for (const [x, z, a, w] of zebras) { // strisce pedonali: barre parallele alla strada
    const fx = Math.sin(a), fz = Math.cos(a), rx = -fz, rz = fx;
    for (let o = -w / 2 + 0.3; o < w / 2 - 0.2; o += 1.0) quad(x + rx * o - fx * 1.6, z + rz * o - fz * 1.6, x + rx * o + fx * 1.6, z + rz * o + fz * 1.6, 0.5, C.white);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- edifici
const GF = 3.6, FLOOR = 3.0, BAY = 3.0;
function signedArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
function pip(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c; } return c; }
export { pip };
function distToRing(x, z, r) { let d = 1e9; for (let i = 0; i < r.length; i++) { const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length]; const dx = x2 - x1, dz = z2 - z1; const L2 = dx * dx + dz * dz || 1; let t = ((x - x1) * dx + (z - z1) * dz) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - x1 - dx * t, z - z1 - dz * t)); } return d; }

export function buildBuildings(W, hAt, TX, grid) {
  const groups = {}; // materiale -> arrays
  const G = (k) => groups[k] || (groups[k] = { pos: [], uv: [], col: [], idx: [], n: 0 });
  const roof = { pos: [], col: [], idx: [], n: 0 };
  const balc = [], awn = [];
  const tmpC = new THREE.Color();
  for (const b of W.buildings) {
    let r = b.r; if (r.length < 3) continue;
    if (signedArea(r) < 0) r = r.slice().reverse(); // senso: area positiva in (x,z)
    const top = b.b + b.h; const wallCol = new THREE.Color(b.c);
    const lowDetail = !b.d;
    if (lowDetail) wallCol.lerp(new THREE.Color('#b8b4ad'), 0.55);
    for (let i = 0; i < r.length; i++) {
      const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length]; const L = Math.hypot(x2 - x1, z2 - z1); if (L < 0.2) continue;
      // normale esterna (area positiva in x,z con z verso sud -> normale = (dz, -dx))
      const nx = (z2 - z1) / L, nz = -(x2 - x1) / L;
      const g1 = Math.min(hAt(x1, z1), hAt(x2, z2)) - 0.3;
      // esposta verso la strada? (non dentro un altro edificio)
      const mx = (x1 + x2) / 2 + nx * 1.5, mz = (z1 + z2) / 2 + nz * 1.5;
      const exposed = !grid.inside(mx, mz, b);
      const u1 = 0, u2 = Math.max(1, Math.round(L / BAY)) ; // ripetizioni intere di campata (texture 4 campate)
      const pushWall = (key, y0, y1, v0, v1, c) => {
        const g = G(key); const n = g.n;
        g.pos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y1, z1);
        g.uv.push(u1 / 4, v0, u2 / 4, v0, u2 / 4, v1, u1 / 4, v1);
        for (let k = 0; k < 4; k++) g.col.push(c.r, c.g, c.b);
        g.idx.push(n, n + 2, n + 1, n, n + 3, n + 2); g.n += 4;
      };
      if (lowDetail || !exposed || L < 2.2) { pushWall('plain', g1, top, 0, 1, wallCol); continue; }
      const gfKey = { shop: 'gfShop', arc: 'gfArc', garage: 'gfGarage', plain: 'gfPlain' }[b.gf] || 'gfPlain';
      const gTop = b.b + GF;
      // zoccolo/piano terra: colore leggermente diverso se rivestito in pietra
      const gfCol = b.gfc === 'stone' || b.gfc === 'mosaic' || b.gfc === 'diamond' ? new THREE.Color('#9c8a80') : b.gfc === 'teal' ? new THREE.Color('#5f9c8c') : b.gfc === 'slate' ? new THREE.Color('#7d7a74') : b.gfc === 'brick' ? new THREE.Color('#b0614a') : b.gfc === 'travertine' ? new THREE.Color('#e2d6bf') : b.gfc === 'checker' ? new THREE.Color('#a8825e') : wallCol.clone().multiplyScalar(0.92);
      pushWall(gfKey, g1, gTop, (g1 - b.b) / GF, 1, gfCol);
      const floors = Math.max(1, (top - gTop) / FLOOR);
      pushWall(b.sh ? 'upBrown' : 'upGreen', gTop, top, 0, floors, wallCol);
      // balconi
      if (b.bal && L > 5) {
        const nb = Math.round(L / BAY); const fl = Math.floor(floors);
        for (let f = 1; f < fl; f++) for (let k = 0; k < nb; k++) {
          if ((k + f) % 3 === 2 && nb > 2) continue;
          if (k % 2 === 1 && nb > 3) continue;
          const t = (k + 0.5) / nb; const bx = x1 + (x2 - x1) * t + nx * 0.5, bz = z1 + (z2 - z1) * t + nz * 0.5;
          balc.push([bx, gTop + (f - 1) * FLOOR + 0.05 + FLOOR * 0.0, bz, Math.atan2(nx, nz), Math.min(BAY * 1.6, L / nb * 1.6)]);
        }
      }
      if (b.awn && L > 3) {
        const nb = Math.max(1, Math.round(L / BAY));
        for (let k = 0; k < nb; k++) { const t = (k + 0.5) / nb; awn.push([x1 + (x2 - x1) * t + nx * 0.6, b.b + GF - 0.5, z1 + (z2 - z1) * t + nz * 0.6, Math.atan2(nx, nz), b.awn]); }
      }
    }
    // tetto: tessellato e sollevato con la distanza dal bordo (falde) se 'hip'
    const contour = r.map(([x, z]) => new THREE.Vector2(x, z));
    let tri; try { tri = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { continue; }
    const flat = []; r.forEach(([x, z]) => flat.push(x, z)); const idx = []; tri.forEach(t => idx.push(t[0], t[1], t[2]));
    const hip = b.roof === 'hip' && !lowDetail;
    const T = hip ? tessellate(flat, idx, 1.6) : { pos: flat, idx };
    const rc = new THREE.Color(b.rc); if (lowDetail) rc.lerp(new THREE.Color('#a29d96'), 0.5);
    const kmax = 3.2, slope = 0.42; const n0 = roof.n;
    for (let i = 0; i < T.pos.length; i += 2) {
      const x = T.pos[i], z = T.pos[i + 1]; let y = top;
      if (hip) y += Math.min(kmax, distToRing(x, z, r)) * slope;
      roof.pos.push(x, y, z); const shade = hip ? 1 : 0.95; roof.col.push(rc.r * shade, rc.g * shade, rc.b * shade);
    }
    for (let i = 0; i < T.idx.length; i += 3) {
      const a = T.idx[i], bb = T.idx[i + 1], c = T.idx[i + 2];
      const ax = T.pos[a * 2], az = T.pos[a * 2 + 1], bx = T.pos[bb * 2], bz = T.pos[bb * 2 + 1], cx = T.pos[c * 2], cz = T.pos[c * 2 + 1];
      const cr = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (cr < 0) roof.idx.push(n0 + a, n0 + bb, n0 + c); else roof.idx.push(n0 + a, n0 + c, n0 + bb);
    }
    roof.n += T.pos.length / 2;
    // gronda per tetti a falde
  }
  const group = new THREE.Group();
  const mats = { plain: new THREE.MeshLambertMaterial({ vertexColors: true }), upGreen: facadeMat(TX.upGreen), upBrown: facadeMat(TX.upBrown), gfShop: facadeMat(TX.gfShop), gfArc: facadeMat(TX.gfArc), gfGarage: facadeMat(TX.gfGarage), gfPlain: facadeMat(TX.gfPlain) };
  for (const [k, g] of Object.entries(groups)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
    geo.setIndex(g.idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mats[k]); m.castShadow = true; m.receiveShadow = true; group.add(m);
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(roof.pos, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(roof.col, 3)); rg.setIndex(roof.idx); rg.computeVertexNormals();
  const rm = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); rm.castShadow = true; rm.receiveShadow = true; group.add(rm);
  // balconi (instanced): soletta + ringhiera
  if (balc.length) {
    const slab = new THREE.BoxGeometry(1, 0.16, 1.0); slab.translate(0, 0, 0.5);
    const rail = new THREE.BoxGeometry(1, 1.0, 0.05); rail.translate(0, 0.58, 0.98);
    const im1 = new THREE.InstancedMesh(slab, new THREE.MeshLambertMaterial({ color: '#e9e4da' }), balc.length);
    const im2 = new THREE.InstancedMesh(rail, new THREE.MeshLambertMaterial({ color: '#3a3b3a', transparent: true, opacity: 0.85 }), balc.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    balc.forEach(([x, y, z, a, w], i) => { Q.setFromAxisAngle(Y, a); P.set(x, y, z); S.set(w, 1, 1); M.compose(P, Q, S); im1.setMatrixAt(i, M); im2.setMatrixAt(i, M); });
    im1.castShadow = true; group.add(im1, im2);
  }
  if (awn.length) {
    const g = new THREE.BoxGeometry(2.6, 0.06, 1.3); g.rotateX(0.35); g.translate(0, 0, 0.6);
    const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: '#ffffff' }), awn.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
    const AC = { green: '#2f7d4f', blue: '#2b5c9e', grey: '#8d9196', teal: '#2c8a86' };
    awn.forEach(([x, y, z, a, c], i) => { Q.setFromAxisAngle(Y, a); P.set(x, y, z); M.compose(P, Q, S); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color(AC[c] || '#2f7d4f')); });
    group.add(im);
  }
  return { group, stats: { balconies: balc.length, awnings: awn.length } };
}

// griglia spaziale per collisioni e test "dentro edificio"
export function buildGrid(W) {
  const cell = 10, map = new Map();
  const key = (i, j) => i * 100000 + j;
  const segs = [];
  W.buildings.forEach((b, bi) => {
    const r = b.r; let minx = 1e9, minz = 1e9, maxx = -1e9, maxz = -1e9;
    r.forEach(([x, z]) => { minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); });
    b._bb = [minx, minz, maxx, maxz];
    for (let i = Math.floor(minx / cell); i <= Math.floor(maxx / cell); i++) for (let j = Math.floor(minz / cell); j <= Math.floor(maxz / cell); j++) { const k = key(i, j); (map.get(k) || map.set(k, []).get(k)).push(bi); }
  });
  return {
    near(x, z, rad = 0) { const s = new Set(); for (let i = Math.floor((x - rad) / cell); i <= Math.floor((x + rad) / cell); i++) for (let j = Math.floor((z - rad) / cell); j <= Math.floor((z + rad) / cell); j++) (map.get(key(i, j)) || []).forEach(v => s.add(v)); return [...s].map(i => W.buildings[i]); },
    inside(x, z, except) { for (const b of this.near(x, z)) { if (b === except) continue; const [a, c, d, e] = b._bb; if (x < a || x > d || z < c || z > e) continue; if (pip(x, z, b.r)) return true; } return false; },
  };
}

// ---------- vegetazione e arredo (instanced)
function inst(geo, mat, list, fn) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, list.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  list.forEach((it, i) => { const o = fn(it, i); Q.setFromAxisAngle(Y, o.a || 0); P.set(o.x, o.y, o.z); S.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1); M.compose(P, Q, S); im.setMatrixAt(i, M); if (o.c) im.setColorAt(i, o.c); });
  im.castShadow = true; im.receiveShadow = false; return im;
}
export function buildVegetation(W, hAt) {
  const g = new THREE.Group(); const R = rnd(99);
  const by = {}; W.trees.forEach(t => (by[t[2]] || (by[t[2]] = [])).push(t));
  const trunkM = new THREE.MeshLambertMaterial({ color: '#6b5443' });
  const leaf = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const add = (m) => m && g.add(m);
  const trunk = new THREE.CylinderGeometry(0.16, 0.24, 1, 6); trunk.translate(0, 0.5, 0);
  const ball = new THREE.IcosahedronGeometry(1, 1);
  const T = (kind, trunkH, canopy, canopyY, sx, sy, color, trunkScale = 1) => {
    const L = by[kind] || []; if (!L.length) return;
    add(inst(trunk, trunkM, L, ([x, z, k, s]) => ({ x, y: hAt(x, z), z, sx: s * trunkScale, sy: trunkH * s, sz: s * trunkScale })));
    add(inst(canopy, leaf(color), L, ([x, z, k, s], i) => ({ x, y: hAt(x, z) + canopyY * s, z, sx: sx * s, sy: sy * s, sz: sx * s, a: i, c: new THREE.Color(color).offsetHSL(0, 0, (R() - .5) * 0.08) })));
  };
  T('plane', 4.2, ball, 6.0, 3.4, 2.9, '#76a64a', 0.9);
  T('linden', 3.8, ball, 5.6, 3.0, 3.0, '#82ad4e', 0.8);
  T('oak', 3.2, ball, 5.0, 3.4, 2.6, '#6b9844', 0.9);
  T('holm_oak', 2.6, ball, 4.3, 2.8, 2.4, '#557f3c', 0.85);
  T('olive', 1.6, ball, 2.8, 1.8, 1.4, '#9aab78');
  const pineCan = new THREE.SphereGeometry(1, 9, 5); pineCan.scale(1, 0.38, 1);
  T('pine', 8.5, pineCan, 9.6, 4.8, 4.8, '#56773b', 0.9);   // pino domestico: chioma a ombrello
  const cone = new THREE.ConeGeometry(1, 1, 8); cone.translate(0, 0.5, 0);
  T('cedar', 1.5, cone, 1.0, 3.0, 11, '#46694a', 0.9);
  const shrub = new THREE.IcosahedronGeometry(1, 1);
  T('shrub', 0.2, shrub, 1.0, 1.2, 1.0, '#6a9444');
  T('oleander', 0.3, shrub, 1.3, 1.4, 1.3, '#b8758a');
  // oleandri in fiore: puntini rosa
  // palme: tronco + fronde
  const palms = by.palm || [];
  if (palms.length) {
    add(inst(trunk, new THREE.MeshLambertMaterial({ color: '#7d6a55' }), palms, ([x, z, k, s]) => ({ x, y: hAt(x, z), z, sx: 1.4 * s, sy: 6 * s, sz: 1.4 * s })));
    const fr = new THREE.BufferGeometry(); const pos = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const c = Math.cos(a), s = Math.sin(a); pos.push(0, 0, 0, c * 3.2 - s * 0.5, -1.2, s * 3.2 + c * 0.5, c * 3.2 + s * 0.5, -1.2, s * 3.2 - c * 0.5); }
    fr.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fr.computeVertexNormals();
    add(inst(fr, new THREE.MeshLambertMaterial({ color: '#4d7a32', side: THREE.DoubleSide }), palms, ([x, z, k, s], i) => ({ x, y: hAt(x, z) + 6 * s, z, s, a: i })));
  }
  return g;
}

export function buildProps(W, hAt) {
  const g = new THREE.Group(); const by = {}; W.props.forEach(p => (by[p[3]] || (by[p[3]] = [])).push(p));
  const add = (m) => m && g.add(m);
  const dark = new THREE.MeshLambertMaterial({ color: '#2f3336' });
  const pole = new THREE.CylinderGeometry(0.06, 0.08, 1, 6); pole.translate(0, 0.5, 0);
  // lampioni
  const lamps = by.lamp || [];
  add(inst(pole, dark, lamps, ([x, z]) => ({ x, y: hAt(x, z), z, sy: 7 })));
  const head = new THREE.BoxGeometry(0.35, 0.18, 0.9); head.translate(0, 0, 0.35);
  add(inst(head, new THREE.MeshLambertMaterial({ color: '#d8d8d0', emissive: '#555544' }), lamps, ([x, z, a]) => ({ x, y: hAt(x, z) + 7, z, a: a + Math.PI / 2 })));
  // segnali stradali
  const signs = Object.keys(by).filter(k => k.startsWith('sign_'));
  const SC = { sign_noentry: '#d32020', sign_stop: '#d32020', sign_yield: '#f4f4f4', sign_crossing: '#1f5fbf', sign_parking: '#1f5fbf', sign_oneway: '#1f5fbf', sign_noparking: '#1f5fbf' };
  const sl = signs.flatMap(k => by[k]);
  add(inst(pole, new THREE.MeshLambertMaterial({ color: '#8d9196' }), sl, ([x, z]) => ({ x, y: hAt(x, z), z, sy: 2.4 })));
  const disc = new THREE.CylinderGeometry(0.33, 0.33, 0.04, 12); disc.rotateX(Math.PI / 2);
  add(inst(disc, new THREE.MeshLambertMaterial({ color: '#ffffff' }), sl, ([x, z, a, k]) => ({ x, y: hAt(x, z) + 2.35, z, a, c: new THREE.Color(SC[k] || '#1f5fbf') })));
  // panchine, cestini, moto, bici
  const bench = new THREE.BoxGeometry(1.8, 0.45, 0.5); bench.translate(0, 0.45, 0);
  add(inst(bench, new THREE.MeshLambertMaterial({ color: '#7a5a3a' }), by.bench || [], ([x, z, a]) => ({ x, y: hAt(x, z), z, a })));
  const bin = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8); bin.translate(0, 0.45, 0);
  add(inst(bin, new THREE.MeshLambertMaterial({ color: '#2a5fa8' }), by.bin || [], ([x, z, a]) => ({ x, y: hAt(x, z), z, a, sx: 1.6, sz: 1.2, sy: 1.4 })));
  const moto = new THREE.BoxGeometry(0.35, 0.9, 1.9); moto.translate(0, 0.55, 0);
  const MC = ['#1d1d1f', '#c9c9c9', '#b3202a', '#1f3f7a', '#e0b400'];
  add(inst(moto, new THREE.MeshLambertMaterial({ color: '#ffffff' }), [...(by.moto || []), ...(by.bike || [])], ([x, z, a, k], i) => ({ x, y: hAt(x, z), z, a, s: k === 'bike' ? 0.8 : 1, c: new THREE.Color(MC[i % MC.length]) })));
  // archi del parco (struttura ad arco color crema)
  const arch = new THREE.TorusGeometry(2.2, 0.35, 6, 12, Math.PI); arch.translate(0, 0.5, 0);
  add(inst(arch, new THREE.MeshLambertMaterial({ color: '#ece3cf' }), by.arch || [], ([x, z, a]) => ({ x, y: hAt(x, z), z, a })));
  // rotatorie: aiuola circolare con cordolo
  const ra = new THREE.CylinderGeometry(1, 1, 0.3, 20); ra.translate(0, 0.15, 0);
  add(inst(ra, new THREE.MeshLambertMaterial({ color: '#cfc8bb' }), by.roundabout || [], ([x, z]) => ({ x, y: hAt(x, z), z, sx: 4.2, sz: 4.2 })));
  const rg = new THREE.CylinderGeometry(1, 1, 0.34, 20); rg.translate(0, 0.17, 0);
  add(inst(rg, new THREE.MeshLambertMaterial({ color: '#5f8a3f' }), by.roundabout || [], ([x, z]) => ({ x, y: hAt(x, z), z, sx: 3.8, sz: 3.8 })));
  // ombrelloni dehors
  const umb = new THREE.ConeGeometry(1.6, 0.6, 8); umb.translate(0, 2.5, 0);
  add(inst(umb, new THREE.MeshLambertMaterial({ color: '#f2efe6' }), by.umbrella || [], ([x, z]) => ({ x, y: hAt(x, z), z })));
  // giochi
  const play = new THREE.BoxGeometry(3, 2.2, 2); play.translate(0, 1.1, 0);
  add(inst(play, new THREE.MeshLambertMaterial({ color: '#d9532c' }), by.playground || [], ([x, z, a]) => ({ x, y: hAt(x, z), z, a })));
  const font = new THREE.CylinderGeometry(0.25, 0.3, 1.0, 8); font.translate(0, 0.5, 0);
  add(inst(font, new THREE.MeshLambertMaterial({ color: '#4c6a5a' }), [...(by.fountain_small || []), ...(by.meter || []), ...(by.bollard || [])], ([x, z]) => ({ x, y: hAt(x, z), z, s: 0.8 })));
  // siepi, recinzioni, muretti: segmenti
  const seg = new THREE.BoxGeometry(1, 1, 1); seg.translate(0, 0.5, 0);
  const HK = { hedge: ['#3f6a2f', 1.3, 0.9], fence: ['#2f4a36', 1.3, 0.08], wall: ['#cbbfa9', 1.0, 0.3], railing: ['#7c8286', 1.0, 0.06], hoarding: ['#9aa0a3', 2.0, 0.06], flowerbed: ['#5d7f3d', 0.45, 1.6], barrier: ['#d8d6d0', 0.8, 0.5] };
  for (const [k, [c, h, w]] of Object.entries(HK)) {
    const L = W.hedges.filter(e => e.k === k); if (!L.length) continue;
    add(inst(seg, new THREE.MeshLambertMaterial({ color: c, flatShading: true }), L, (e) => {
      const [[x1, z1], [x2, z2]] = e.p; const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
      return { x, y: hAt(x, z), z, a: Math.atan2(x2 - x1, z2 - z1), sx: w, sy: h, sz: Math.hypot(x2 - x1, z2 - z1) };
    }));
  }
  return g;
}

// ---------- auto parcheggiate (low poly, colori casuali)
export function carGeometry() {
  const parts = [];
  const box = (w, h, l, x, y, z) => { const b = new THREE.BoxGeometry(w, h, l); b.translate(x, y, z); return b; };
  const taper = (g, ky, sx, sz, dz = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > ky) { p.setX(i, p.getX(i) * sx); p.setZ(i, p.getZ(i) * sz + dz); } g.computeVertexNormals(); return g; };
  const hood = taper(box(1.74, 0.6, 4.0, 0, 0.56, 0), 0.7, 0.97, 0.96);
  const cabin = taper(box(1.62, 0.52, 2.3, 0, 1.1, -0.2), 1.2, 0.84, 0.72, -0.05);
  const body = [hood, cabin, box(1.78, 0.18, 0.2, 0, 0.42, 2.0), box(1.78, 0.18, 0.2, 0, 0.42, -2.0)];
  const glass = [taper(box(1.64, 0.36, 2.2, 0, 1.12, -0.2), 1.2, 0.85, 0.74, -0.05)];
  const wheels = [];
  for (const [x, z] of [[-0.8, 1.25], [0.8, 1.25], [-0.8, -1.3], [0.8, -1.3]]) { const w = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10); w.rotateZ(Math.PI / 2); w.translate(x, 0.32, z); wheels.push(w); }
  return { body: mergeGeos(body), dark: mergeGeos([...glass, ...wheels]) };
}
export function mergeGeos(list) {
  const pos = [], nor = [], idx = []; let n = 0;
  for (const g0 of list) {
    const g = g0.index ? g0 : g0; const p = g.attributes.position.array, q = g.attributes.normal.array; const ix = g.index ? g.index.array : [...Array(p.length / 3).keys()];
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(q[i]); }
    for (let i = 0; i < ix.length; i++) idx.push(ix[i] + n); n += p.length / 3;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
export function buildParkedCars(W, hAt) {
  const g = new THREE.Group(); const cg = carGeometry();
  const KS = [[1, 1, 1], [1.04, 1.0, 1.12], [1.08, 1.35, 1.18]]; // utilitaria, berlina, furgone
  const fn = ([x, z, a, ci, k]) => ({ x, y: hAt(x, z), z, a, sx: KS[k][0], sy: KS[k][1], sz: KS[k][2], c: new THREE.Color(W.carcol[ci]) });
  const body = inst(cg.body, new THREE.MeshLambertMaterial({ color: '#ffffff' }), W.cars, fn);
  const dark = inst(cg.dark, new THREE.MeshLambertMaterial({ color: '#22262b' }), W.cars, (c) => { const o = fn(c); delete o.c; return o; });
  g.add(body, dark); return g;
}

export function buildGround(W, hAt, TX) {
  const g = new THREE.Group();
  const asph = new THREE.Mesh(flatPolys(W.asphalt, hAt, 0.0, 4, 4), new THREE.MeshLambertMaterial({ map: TX.asphalt }));
  const pave = new THREE.Mesh(flatPolys(W.pave, hAt, 0.14, 2, 4), new THREE.MeshLambertMaterial({ map: TX.pave }));
  const grass = new THREE.Mesh(flatPolys(W.green, hAt, 0.17, 3, 4), new THREE.MeshLambertMaterial({ map: TX.grass }));
  const curb = new THREE.Mesh(curbs(W.asphalt, hAt, 0.14), new THREE.MeshLambertMaterial({ color: '#c9c4ba' }));
  const marks = new THREE.Mesh(stripes(W.lines, W.zebras, hAt), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  [asph, pave, grass, marks].forEach(m => m.receiveShadow = true);
  g.add(asph, pave, grass, curb, marks);
  // terreno circostante neutro (fuori dall'area modellata) + mare a sud
  const T = W.terrain; const ext = 260;
  const tg = new THREE.PlaneGeometry(T.nx * T.step + ext * 2, T.nz * T.step + ext * 2, 60, 60); tg.rotateX(-Math.PI / 2);
  const cx = T.x0 + T.nx * T.step / 2, cz = T.z0 + T.nz * T.step / 2; tg.translate(cx, 0, cz);
  const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = hAt(x, z) - 0.3; if (z < T.z0 - 40) y += (T.z0 - 40 - z) * 0.18; p.setY(i, y); }
  tg.computeVertexNormals();
  const base = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: '#9b978c' })); base.receiveShadow = true; g.add(base);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 900), new THREE.MeshLambertMaterial({ color: '#2f6f9a' })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.4, 240 + 450); g.add(sea);
  return g;
}

// Ground-floor facade crops taken from the 2 facade photos (rectified, downscaled)
export function buildFacadeCrops(W, hAt) {
  const g = new THREE.Group(); const loader = new THREE.TextureLoader();
  for (const b of W.buildings) {
    if (!b.tex || !b.tw) continue;
    let r = b.r; if (signedArea(r) < 0) r = [...r].reverse();
    const i = r.findIndex(p => Math.abs(p[0] - b.tw[0]) < 0.05 && Math.abs(p[1] - b.tw[1]) < 0.05); if (i < 0) continue;
    const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length]; const L = Math.hypot(x2 - x1, z2 - z1);
    const nx = (z2 - z1) / L, nz = -(x2 - x1) / L;
    const base = Math.min(hAt(x1, z1), hAt(x2, z2)); const hgt = Math.min(b.texw * 0.5, (b.h || 9) * 0.45);
    const t = loader.load(b.tex); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    const pw = Math.min(L - 0.4, b.texw * 1.2); // un solo pannello, niente ripetizioni
    const geo = new THREE.PlaneGeometry(pw, hgt);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    m.position.set((x1 + x2) / 2 + nx * 0.06, base + 0.15 + hgt / 2, (z1 + z2) / 2 + nz * 0.06);
    m.rotation.y = Math.atan2(nx, nz); m.receiveShadow = true; g.add(m);
  }
  return g;
}
