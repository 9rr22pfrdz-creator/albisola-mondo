// Non si disegna quello che non si può vedere (gt74). Vale solo dentro disegna(), cioè per la camera del gioco: finestre di casa, specchi, mappa,
// foto e miniature restano come le fa three.js, che chiede lo stesso Frustum.intersectsObject per tutti.
//  - scatole: three.js guarda la sfera attorno all'oggetto; un riquadro è largo e basso, e la sua scatola esce di vista molto prima
//  - ombre: chi la fa cadere fuori vista non entra nella mappa delle ombre
//  - orizzonte: i palazzi pieni coprono quello che sta dietro. La vista è divisa in COL colonne; per ognuna e per ogni distanza di GIRI c'è la
//    pendenza sotto cui è tutto muro. Si rifà dalla posizione vera a ogni mossa della camera (costa poco), così niente può arrivare in ritardo
import * as THREE from 'three';
const COL = 512, GIRI = [4, 7, 11, 16, 22, 30, 40, 54, 72, 96, 130, 175, 235, 320], NG = GIRI.length, W1 = GIRI.map((d) => 1 / d);   // metri di profondità; W1: i loro inversi (lungo un muro è l'inverso che va dritto, non la distanza)
const LARGO = 0.3, ALONE = 6, VICINO = 1, LONTANO = 320, BASTA = 60000, POCHE = 64;   // agio attorno alle scatole, e attorno ai punti (gli aloni sono più larghi); un muro più vicino di così può tagliarlo il piano vicino della camera; oltre, i palazzi non contano; vertici da misurare per fotogramma; fin quante istanze si guardano una per una
const B = new THREE.Box3(), B2 = new THREE.Box3(), M = new THREE.Matrix4(), S = new THREE.Sphere(), V = new THREE.Vector3(), Lu = new THREE.Vector3(), UNA = new Float32Array(6);
const intero = THREE.Frustum.prototype.intersectsObject;

export class Vista {
  constructor(renderer, scene, camera, world, sun) {
    Object.assign(this, { r: renderer, s: scene, c: camera, w: world, sun }); this.on = false; this.F = new THREE.Frustum(); this.FS = sun.shadow.getFrustum(); this.O = new Float32Array(COL * NG); this.via = { vista: 0, ombre: 0, ms: 0 };
    this.px = new Float32Array(COL * 6);   // per colonna, i due mezzi pezzi di muro in attesa dell'altra metà: chi finisce qui e chi comincia qui (punto, inverso della distanza, pendenza)
    this.X = new Float32Array(256); this.Z = new Float32Array(256); this.fermo = []; this.qui = [1e9, 0]; this.suolo = 0; this.orizz = true; this.giro = 0;
    world.sosta.vista = this; const io = this; THREE.Frustum.prototype.intersectsObject = function (o) { return intero.call(this, o) && (!io.on || (this === io.FS ? io.ombra(o) : io.vede(o))); };
  }
  // al posto di renderer.render(scene, camera); si: false per disegnare tutto (foto)
  disegna(si = true) {
    const o = this.sun.shadow; if (!si) return this.r.render(this.s, this.c);
    // (gt90) fra il sole sotto e la luna non ancora su la luce diretta è zero: nessuna ombra da rifare
    if (this.sun.castShadow && o.autoUpdate && this.primaO && (this.sun.intensity < 0.01 || this.sun.shadow.intensity === 0)) {
      this.ombre = false; this.on = true; o.autoUpdate = false; try { this.prepara(); this.r.render(this.s, this.c); } finally { o.autoUpdate = true; this.on = false; if (this.traffico) this.traffico.semafori(null); this.w.fac.tutti(); } return;
    }
    // in quota la mappa delle ombre resta com'è (js/quota.js): l'ultima si fa intera, che poi la camera gira
    this.ombre = this.sun.castShadow && o.autoUpdate; if (!this.ombre && this.primaO) o.needsUpdate = true; this.primaO = this.ombre;
    this.on = true; try { this.prepara(); this.r.render(this.s, this.c); } finally { this.on = false; if (this.traffico) this.traffico.semafori(null); this.w.fac.tutti(); }
  }
  // (gt89) lo specchio dei veicoli: la stessa scelta, da un'altra camera e senza toccare le ombre
  specchio(k) {
    const c = this.c, om = this.ombre; this.c = k; this.ombre = false; this.on = true;
    try { this.prepara(); this.r.render(this.s, k); } finally { this.on = false; this.c = c; this.ombre = om; if (this.traffico) this.traffico.semafori(null); this.w.fac.tutti(); }
  }
  prepara() {
    const c = this.c, v = this.via, t0 = performance.now(); v.vista = v.ombre = 0; this.resta = BASTA; c.updateMatrixWorld(); this.F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    if (this.ombre) { const q = this.sun.target.position, S0 = this.sun.position; Lu.copy(q).sub(S0).normalize(); if (Math.hypot(q.x - this.qui[0], q.z - this.qui[1]) > 30) this.basso(q); }
    const E = c.matrixWorld.elements, P = c.projectionMatrix.elements, f = this.fermo; let uguale = f.cambi === this.w.cambi && !this.manca; for (let i = 0; i < 16; i++) { if (f[i] !== E[i] || f[i + 16] !== P[i]) uguale = false; f[i] = E[i]; f[i + 16] = P[i]; } f.cambi = this.w.cambi;
    if (!uguale) { this.giro++; this.orizzonte(); } if (this.traffico) this.traffico.semafori(this, this.ombre ? this.sun.target.position : null); v.ms = performance.now() - t0;
  }
  // il terreno più basso dove possono cadere le ombre: la loro mappa arriva a 200 m dal centro lungo la luce (js/main.js)
  basso(q) { this.qui = [q.x, q.z]; let m = Math.min(q.y, this.c.position.y) - 8; for (let x = -230; x <= 230; x += 23) for (let z = -230; z <= 230; z += 23) { const y = this.w.groundAt(q.x + x, q.z + z); if (y < m) m = y; } this.suolo = m - 6; }

  // ---- le scatole, nel mondo: si ricordano sull'oggetto (_vis) e si rifanno se cambia. null: non si sa, o si muove da sé (persone, pezzi d'auto): decide la
  // sfera di three.js
  scatola(o) {
    let q = o._vis; if (q === null) return null; const g = o.geometry, im = o.instanceMatrix;
    if (q === undefined) {   // le cose dei riquadri, il mondo lontano, e le istanze riscritte a ogni passo (traffico, bici)
      let p = o; while (p.parent && p.parent !== this.s) p = p.parent; if (!p.parent) return null;
      q = o._vis = !o.isSkinnedMesh && !o.isBatchedMesh && (p.name.startsWith('tile') || p === o && !o.matrixAutoUpdate && (im || o.name.includes('lontan'))) ? { b: null } : null; if (!q) return null;
    }
    const v = im ? im.version : g.attributes.position.version; if (q.b && q.v === v && q.n === o.count && q.g === g && q.s === g.boundingSphere) return q.b;
    if (this.resta < 0) return null; this.resta -= 500 + (im ? o.count * 4 : g.attributes.position.count); this.misura(o, q, g, im); q.v = v; q.n = o.count; q.g = g; q.s = g.boundingSphere; return q.b;
  }
  misura(o, q, g, im) {
    if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, L = o.isPoints ? ALONE : LARGO; B.makeEmpty();
    if (im) {
      const I = q.i = o.count > POCHE ? null : q.i || []; if (I) I.length = 0;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); S.copy(s).applyMatrix4(M).applyMatrix4(o.matrixWorld); if (S.radius > 0) { if (I) I.push(S.center.x, S.center.y, S.center.z, S.radius + L); B.union(S.getBoundingBox(B2)); } }
    } else {   // vale la scatola dei vertici solo se la sfera dichiarata è proprio la loro: chi li sposta nello shader ne dà una più grande
      if (!g.boundingBox) g.computeBoundingBox(); B.copy(g.boundingBox); const h = B.getSize(V).length() / 2; if (!(B.getCenter(V).distanceTo(s.center) < 0.1 && s.radius < h + 0.1)) s.getBoundingBox(B); B.applyMatrix4(o.matrixWorld);
    }
    const a = B.min, z = B.max; q.b = Float32Array.of(a.x - L, a.y - L, a.z - L, z.x + L, z.y + L, z.z + L);
  }
  static fuori(p, b, dx = 0, dy = 0, dz = 0) { const n = p.normal; return n.x * ((n.x > 0 ? b[3] : b[0]) + dx) + n.y * ((n.y > 0 ? b[4] : b[1]) + dy) + n.z * ((n.z > 0 ? b[5] : b[2]) + dz) + p.constant < 0; }
  // una scatola qualunque: sta nella vista (e non dietro i palazzi)? può farci ombra?
  inVista(b) { const P = this.F.planes; for (let i = 0; i < 6; i++) if (Vista.fuori(P[i], b)) return false; return !(this.orizz && this.pieno && this.coperta(b)); }
  // la scatola e la stessa scatola scesa lungo la luce fino al terreno più basso: se stanno tutte e due fuori da un lato della vista, anche l'ombra
  faOmbra(b) {
    const P = this.F.planes, t = Math.min(400, Math.max(0, b[4] - this.suolo) / Math.max(1e-3, -Lu.y)), x = Lu.x * t, y = Lu.y * t, z = Lu.z * t;
    for (let i = 0; i < 6; i++) if (Vista.fuori(P[i], b) && Vista.fuori(P[i], b, x, y, z)) return false; return true;
  }
  // chi ha pezzi suoi da scegliere (balconi, js/facciate.js) lo fa da sé
  vede(o) {
    if (o.soloOmbra) return false;   // (gt90) js/uniti.js, ombraDi
    if (o._prima !== undefined && o._prima === this.prima) return false;   // (gt89) già disegnato dal passaggio della prima persona: qui fa solo ombra
    if (o.scegli) return o.scegli(this, false); const b = this.scatola(o); if (!b) return true; if (!this.inVista(b)) { this.via.vista++; return false; } const P = this.F.planes, oz = this.orizz && this.pieno;
    const I = o._vis.i; if (!I) return true;   // poche cose sparse in un riquadro (auto in sosta, panchine, traffico): basta che se ne veda una
    for (let k = 0; k < I.length; k += 4) { const x = I[k], y = I[k + 1], z = I[k + 2], r = I[k + 3]; let i = 0; while (i < 6 && P[i].normal.x * x + P[i].normal.y * y + P[i].normal.z * z + P[i].constant > -r) i++; if (i < 6) continue; if (!oz) return true; UNA[0] = x - r; UNA[1] = y - r; UNA[2] = z - r; UNA[3] = x + r; UNA[4] = y + r; UNA[5] = z + r; if (!this.coperta(UNA)) return true; }
    this.via.vista++; return false;
  }
  ombra(o) {
    if (!this.ombre) return true; if (o.scegli) return o.scegli(this, true); const b = this.scatola(o); if (!b) return true; if (!this.faOmbra(b)) { this.via.ombre++; return false; } const P = this.F.planes;
    const I = o._vis.i; if (!I) return true;
    for (let k = 0; k < I.length; k += 4) { const r = I[k + 3], t = Math.min(400, Math.max(0, I[k + 1] + r - this.suolo) / Math.max(1e-3, -Lu.y)); let i = 0; for (; i < 6; i++) { const n = P[i].normal, d = n.x * I[k] + n.y * I[k + 1] + n.z * I[k + 2] + P[i].constant; if (d <= -r && d + t * (n.x * Lu.x + n.y * Lu.y + n.z * Lu.z) <= -r) break; } if (i === 6) return true; }
    this.via.ombre++; return false;
  }

  // ---- l'orizzonte
  // i palazzi pieni di un riquadro: pianta in senso orario, cima, cerchio attorno. Fuori chi non copre fino a terra (portici, passaggi, tettoie), chi ha una
  // stanza aperta sulla strada (officine), chi ha un lato più basso della cima, chi sta sopra una galleria, chi ha un lato così corto che il muro non c'è (js/world.js)
  pieni(t) {
    const w = this.w, L = [], Pv = [], gr = (x, z) => w.groundAt(Math.max(t.ox + 0.01, Math.min(t.ox + w.TILE - 0.01, x)), Math.max(t.oz + 0.01, Math.min(t.oz + w.TILE - 0.01, z))), si = new Set(); for (const c of t.coll) if (c.ed) si.add(c.ed);
    const gar = new Set((t.gar || []).map((g) => g.bi)); let i = -1;
    for (const b of t.b) {
      i++; const r = b.r, n = r.length / 2; if (n < 3 || n > 255 || b.pz || b.lf || b.k === 'serra' || gar.has(i) || !si.has(b)) continue; let y1 = b.y1, ok = true, A = 0, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let q = 0; q < n && ok; q++) { const x = r[q * 2], z = r[q * 2 + 1], j = (q + 1) % n, X = r[j * 2], Z = r[j * 2 + 1], e = b.ed[q]; A += x * Z - X * z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); if (e && e[5]) y1 = Math.min(y1, e[5] / 10); if (b.y0 - 0.4 > Math.min(gr(x, z), gr((x + X) / 2, (z + Z) / 2)) - 0.05 || Math.hypot(X - x, Z - z) < 0.05) ok = false; }
      if (!ok) continue; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = Math.hypot(x1 - x0, z1 - z0) / 2;
      for (const tu of t.tunnels) { const p = tu.p; for (let k = 0; k + 5 < p.length && ok; k += 3) { const ax = p[k], az = p[k + 2], dx = p[k + 3] - ax, dz = p[k + 5] - az, u = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(cx - ax - dx * u, cz - az - dz * u) < R + tu.w / 2 + 3) ok = false; } }
      if (!ok) continue; L.push(Pv.length / 2, n, y1, cx, cz, R); for (let q = 0; q < n; q++) { const k = A > 0 ? n - 1 - q : q; Pv.push(r[k * 2], r[k * 2 + 1]); }
    }
    return { L: Float32Array.from(L), P: Float32Array.from(Pv) };
  }
  // un pezzo di colonna tutto coperto: w l'inverso della distanza più lontana del muro lì, h la cima sopra la camera
  metti(c, w, p) { let g = 0; while (g < NG && W1[g] > w) g++; if (g < NG && this.O[c * NG + g] < p) this.O[c * NG + g] = p; }
  // mezzo pezzo: k 0 chi finisce nella colonna, 3 chi ci comincia. Con l'altra metà (il palazzo attaccato) la colonna è chiusa
  mezzo(c, k, u, w, p) {
    const X = this.px, o = c * 6 + k, a = c * 6 + 3 - k, wa = X[a + 1]; if (wa > 0 && (k ? X[a] - u : u - X[a]) > -0.01) this.metti(c, Math.min(w, wa), Math.min(p, X[a + 2]));
    if (w > X[o + 1]) { X[o] = u; X[o + 1] = w; X[o + 2] = p; }
  }
  orizzonte() {
    const c = this.c, e = c.matrixWorld.elements, w = this.w, T = w.TILE, O = this.O, X = this.X, Z = this.Z; this.pieno = false; this.manca = false; let fx = -e[8], fz = -e[10]; const l = Math.hypot(fx, fz); if (l < 0.35) return; fx /= l; fz /= l;   // a picco non c'è orizzonte
    const rx = -fz, rz = fx, cx = this.cx = e[12], cy = this.cy = e[13], cz = this.cz = e[14]; this.fx = fx; this.fz = fz;
    // fin dove arriva la vista ai lati: i quattro angoli dello schermo
    const ty = 1 / c.projectionMatrix.elements[5], tx = 1 / c.projectionMatrix.elements[0]; let U = 0; for (let i = 0; i < 4; i++) { const a = i & 1 ? tx : -tx, b = i & 2 ? ty : -ty, X0 = e[0] * a + e[4] * b - e[8], Z0 = e[2] * a + e[6] * b - e[10], z = X0 * fx + Z0 * fz; U = z < 0.05 ? 9 : Math.max(U, Math.abs(X0 * rx + Z0 * rz) / z); }
    this.oltre = U > 3; if (this.oltre) U = 3; U += 0.02; this.U = U; const K = this.K = COL / (2 * U), VIC = Math.max(VICINO, c.near * 3.4);
    O.fill(-1e9); this.px.fill(0); let nuovi = 1, n = 0;
    for (const t of w.tiles.values()) {
      if (!t.ready) continue; const x0 = t.ox - cx, z0 = t.oz - cz; if (x0 > LONTANO || z0 > LONTANO || x0 + T < -LONTANO || z0 + T < -LONTANO) continue;
      { const a = x0 * fx + z0 * fz + T / 2 * (fx + fz), b = x0 * rx + z0 * rz + T / 2 * (rx + rz), R = T * 0.75; if (a < -R || Math.abs(b) - R * 1.5 > U * (a + R)) continue; }
      let Q = t._pieni; if (!Q) { if (!nuovi--) { nuovi = 0; this.manca = true; continue; } Q = t._pieni = this.pieni(t); } const L = Q.L, P = Q.P;
      for (let i = 0; i < L.length; i += 6) {
        const h = L[i + 2] - cy; if (h < 0.5) continue; const dx = L[i + 3] - cx, dz = L[i + 4] - cz, R = L[i + 5], a = dx * fx + dz * fz; if (a + R < VIC || a - R > LONTANO) continue; const b = Math.abs(dx * rx + dz * rz); if (b - R * (1 + U) > U * a || R * 2 * K < a) continue;   // di lato, o più stretto di una colonna
        n++; const m = L[i + 1], o = L[i] * 2; for (let q = 0; q < m; q++) { const x = P[o + q * 2] - cx, z = P[o + q * 2 + 1] - cz; X[q] = x * rx + z * rz; Z[q] = x * fx + z * fz; }
        // i lati verso la camera, uno dopo l'altro, vanno da una parte all'altra della vista senza tornare indietro: si comincia dal primo di una fila
        let s = 0; const davanti = (q) => { const j = q + 1 < m ? q + 1 : 0; return X[j] * Z[q] - X[q] * Z[j] > 1e-6; }; while (s < m && davanti(s)) s++; if (s === m) continue;
        let col = -1, wc = 0, ini = 0, fin = 0, sx = false;   // la colonna in corso: l'inverso più piccolo visto lì, dove la fila comincia e dove è arrivata; sx: c'è dal bordo sinistro
        const chiudi = () => { if (col >= 0 && sx) this.mezzo(col, 0, fin, wc, h * wc); col = -1; };
        for (let k = 1; k <= m; k++) {
          const q = (s + k) % m, j = q + 1 < m ? q + 1 : 0; if (!davanti(q)) { chiudi(); continue; }
          let xa = X[q], za = Z[q], xb = X[j], zb = Z[j]; const taglia = za < VIC || zb < VIC; if (taglia) { if (za < VIC) chiudi(); if (za < VIC && zb < VIC) continue; const f = (VIC - za) / (zb - za), x = xa + (xb - xa) * f; if (za < VIC) { xa = x; za = VIC; } else { xb = x; zb = VIC; } }
          const wa = 1 / za, wb = 1 / zb, ua = (xa * wa + U) * K, ub = (xb * wb + U) * K; if (ub <= 0 || ua >= COL) { col = -1; continue; }
          const dw = ub - ua > 1e-6 ? (wb - wa) / (ub - ua) : 0, c1 = Math.min(COL - 1, Math.floor(ub));
          for (let g = Math.max(0, Math.floor(ua)); g <= c1; g++) {
            const w0 = ua > g ? wa : wa + (g - ua) * dw, w1 = ub < g + 1 ? wb : wa + (g + 1 - ua) * dw, wm = w0 < w1 ? w0 : w1;
            if (g !== col) { col = g; wc = wm; sx = ua <= g; ini = ua; } else if (wm < wc) wc = wm;
            if (ub < g + 1) fin = ub; else { if (sx) this.metti(g, wc, h * wc); else this.mezzo(g, 3, ini, wc, h * wc); col = -1; }
          }
          if (taglia) chiudi();
        }
        chiudi();
      }
    }
    for (let i = 0; i < O.length; i += NG) for (let g = 1; g < NG; g++) if (O[i + g] < O[i + g - 1]) O[i + g] = O[i + g - 1];
    this.pieno = n > 0; this.via.palazzi = n;
  }
  // tutta sotto l'orizzonte? Si guardano, colonna per colonna, le facce della scatola verso la camera
  coperta(b) {
    const { cx, cy, cz, fx, fz, U, K, O } = this, rx = -fz, rz = fx, x0 = b[0] - cx, z0 = b[2] - cz, x1 = b[3] - cx, z1 = b[5] - cz, h = b[4] - cy; if (x0 <= 0 && x1 >= 0 && z0 <= 0 && z1 >= 0) return false; let giu = 0;
    if (h < 0) giu = h / Math.max(1, Math.max(x0 * fx, x1 * fx) + Math.max(z0 * fz, z1 * fz));   // la cima sta sotto gli occhi: conta il bordo più lontano
    for (let i = 0; i < 2; i++) {
      let xa, za, xb, zb; if (i) { if (z0 <= 0 && z1 >= 0) continue; za = zb = z0 > 0 ? z0 : z1; xa = x0; xb = x1; } else { if (x0 <= 0 && x1 >= 0) continue; xa = xb = x0 > 0 ? x0 : x1; za = z0; zb = z1; }
      let A = xa * rx + za * rz, Za = xa * fx + za * fz, Bx = xb * rx + zb * rz, Zb = xb * fx + zb * fz; if (Za < 1 && Zb < 1) { if (this.oltre || Math.min(Math.abs(A), Math.abs(Bx)) < U + 0.5 || A * Bx < 0) return false; continue; }
      if (Za < 1 || Zb < 1) { const k = (Bx - A) / (Zb - Za), x = A + (1 - Za) * k, z = Math.max(0, Math.min(Za, Zb)), y = A + (z - Za) * k; if (Math.abs(x) < U + 0.5 || Math.abs(y) < U * z + 0.5 || x * y < 0) return false; if (Za < 1) { A = x; Za = 1; } else { Bx = x; Zb = 1; } }   // passa accanto alla camera: di lato, tutta fuori vista?
      let wa = 1 / Za, wb = 1 / Zb, ua = (A * wa + U) * K, ub = (Bx * wb + U) * K; if (ua > ub) { let q = ua; ua = ub; ub = q; q = wa; wa = wb; wb = q; } if (this.oltre && (ua < 0 || ub > COL)) return false; if (ub < 0 || ua > COL) continue;
      const dw = ub - ua > 1e-6 ? (wb - wa) / (ub - ua) : 0, c1 = Math.min(COL - 1, Math.floor(ub)); let g = 0;
      for (let c = Math.max(0, Math.floor(ua)); c <= c1; c++) {
        const p = ua > c ? wa : wa + (c - ua) * dw, q = ub < c + 1 ? wb : wa + (c + 1 - ua) * dw, w = p > q ? p : q;   // il punto più vicino della faccia in questa colonna
        if (w > W1[0]) return false; while (g + 1 < NG && W1[g + 1] >= w) g++; while (W1[g] < w) g--;
        if (O[c * NG + g] < (h < 0 ? giu : h * w)) return false;
      }
    }
    return true;
  }
}
