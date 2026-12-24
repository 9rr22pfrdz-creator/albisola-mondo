// Soccorso: l'ambulanza arriva solo dopo una strage (gt60): più di STRAGE morti in strada per mano del giocatore, vicini nel tempo
// e nello spazio. Per meno non viene nessuno. La sirena si sente solo da vicino (main.js) e tace appena il mezzo resta fermo.
// La manda il traffico (Traffic.dispatch) da fuori vista, a sirena accesa; si ferma accostata vicino al corpo coi lampeggianti,
// scendono due soccorritori in divisa (pedoni veri della folla, in modo 'job': js/peds.js), uno si inginocchia accanto al corpo,
// l'altro apre i portelloni e porta fuori la barella; lo girano, lo caricano, lo coprono, lo portano dentro, chiudono, risalgono
// e l'ambulanza riparte a sirena spenta. Più corpi vicini: una sola ambulanza ne prende fino a tre; un'altra strage, un'altra ambulanza.
// Se l'ambulanza resta bloccata, viene rubata o esplode, se il giocatore si teletrasporta o se ne va, o se i soccorritori vengono
// colpiti (diventano pedoni qualunque), la missione si chiude senza errori.
import * as THREE from 'three';
import { VEHICLES } from './vehicles.js?v=gt64';
import { polyPush } from './car.js?v=gt64';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const MAXM = 1, MAXB = 3, JOIN = 35;           // missioni insieme, corpi per ambulanza, raggio entro cui un corpo si aggiunge
const STRAGE = 10, ST_T = 300, ST_R = 300;     // si parte dal morto dopo il decimo, contando quelli degli ultimi 5 minuti entro 300 m
const TOP = 0.84, SL = 1.9, SH = SL / 2;        // barella: altezza del materasso, lunghezza
const HX = 0.62, DW = 0.615, DY0 = 0.47, DY1 = 2.17;   // portelloni: cerniere, larghezza di un'anta, da terra fino a

// ---------------------------------------------------------------- disegni (tela): portellone e interno del vano
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// fuori: bianco, finestrino, fascia arancione all'altezza di quella sulle fiancate, bande rifrangenti rosse e gialle in basso,
// maniglia sul bordo interno (mirror: anta destra)
function doorTex(mirror) {
  return canvasTex(128, 256, (g, w, h) => {
    if (mirror) { g.translate(w, 0); g.scale(-1, 1); }
    const v = (y) => h * (1 - (y - DY0) / (DY1 - DY0));   // quota (m) -> riga
    g.fillStyle = '#f3f3ef'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, v(2.02), 0, v(1.5)); gr.addColorStop(0, '#2c3846'); gr.addColorStop(1, '#141a21');
    g.fillStyle = '#0e1114'; g.fillRect(14, v(2.05), w - 22, v(1.47) - v(2.05)); g.fillStyle = gr; g.fillRect(18, v(2.02), w - 30, v(1.5) - v(2.02));
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(26, v(2.0)); g.lineTo(50, v(2.0)); g.lineTo(30, v(1.55)); g.lineTo(20, v(1.55)); g.fill();
    g.fillStyle = '#e8641b'; g.fillRect(0, v(1.04), w, v(0.86) - v(1.04));
    g.save(); g.beginPath(); g.rect(0, v(0.75), w, v(0.5) - v(0.75)); g.clip();
    for (let x = -h; x < w + h; x += 26) { g.fillStyle = (x / 26) % 2 ? '#d81e1e' : '#f2c21a'; g.beginPath(); g.moveTo(x, v(0.75)); g.lineTo(x + 13, v(0.75)); g.lineTo(x + 13 + 40, v(0.5)); g.lineTo(x + 40, v(0.5)); g.fill(); }
    g.restore();
    g.fillStyle = '#5a6068'; g.fillRect(w - 12, v(1.3), 6, v(1.16) - v(1.3));   // maniglia
    const px = w * (1 - 0.26 / DW);   // targa: metà per anta, la banda blu sulla metà di sinistra
    g.fillStyle = '#f4f4f0'; g.fillRect(px, v(0.82), w - px, v(0.71) - v(0.82)); g.strokeStyle = '#30343a'; g.lineWidth = 1.5; g.strokeRect(px, v(0.82), w - px + 2, v(0.71) - v(0.82));
    if (!mirror) { g.fillStyle = '#1f3c9a'; g.fillRect(px, v(0.82), 6, v(0.71) - v(0.82)); }
    g.fillStyle = '#26292e'; for (let k = 0; k < 3; k++) g.fillRect(px + (mirror ? 4 : 11) + k * 9, v(0.8), 6, v(0.73) - v(0.8));
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(w - 2, 0, 2, h); g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2);
  });
}
// dentro: il vano sanitario visto da dietro (pareti chiare, armadietti, la luce sul soffitto, il pavimento scuro)
function roomTex() {
  return canvasTex(256, 352, (g, w, h) => {
    const cx = w * 0.5, cy = h * 0.47, bw = w * 0.36, bh = h * 0.3, x0 = cx - bw / 2, x1 = cx + bw / 2, y0 = cy - bh / 2, y1 = cy + bh / 2;
    g.fillStyle = '#dfe4e7'; g.fillRect(0, 0, w, h);
    const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
    poly([0, 0, w, 0, x1, y0, x0, y0], '#eef1f2');                       // soffitto
    poly([0, h, w, h, x1, y1, x0, y1], '#4a5058');                       // pavimento
    poly([0, 0, x0, y0, x0, y1, 0, h], '#d3d9dc'); poly([w, 0, x1, y0, x1, y1, w, h], '#cbd1d5');   // fianchi
    g.fillStyle = '#c4ccd1'; g.fillRect(x0, y0, bw, bh);                 // parete della cabina, con un oblò
    g.fillStyle = '#28323c'; g.fillRect(cx - bw * 0.25, y0 + bh * 0.18, bw * 0.5, bh * 0.28);
    poly([w * 0.38, h * 0.06, w * 0.62, h * 0.06, w * 0.56, h * 0.2, w * 0.44, h * 0.2], '#ffffff');   // luce
    for (let k = 0; k < 3; k++) {                                         // armadietti in alto a sinistra, in prospettiva
      const a = 1 - (0.08 + k * 0.28), b = a - 0.24;                      // a, b: quanto sono vicini (1 = sul bordo del portellone)
      poly([x0 * (1 - a) + 2, y0 * (1 - a) + h * 0.04 * a, x0 * (1 - b) + 2, y0 * (1 - b) + h * 0.04 * b, x0 * (1 - b) + 2, y0 + (h * 0.36 - y0) * b, x0 * (1 - a) + 2, y0 + (h * 0.36 - y0) * a], k % 2 ? '#aebdc8' : '#b8c6d0');
    }
    poly([w * 0.86, h * 0.62, w, h * 0.66, w, h * 0.78, w * 0.86, h * 0.71], '#e8641b');   // sedile
    poly([x1 + 4, y1 - bh * 0.55, x1 + 14, y1 - bh * 0.6, x1 + 14, y1 + 4, x1 + 4, y1], '#2b7a43');   // bombola
    g.strokeStyle = '#e8641b'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(x0, y0 + bh * 0.62); g.moveTo(w, h * 0.5); g.lineTo(x1, y0 + bh * 0.62); g.stroke();   // fascia
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  });
}

// ---------------------------------------------------------------- dove si passa a piedi attorno al posto
// griglia di mezzo metro attorno al furgone e al corpo: per ogni cella se ci passa un soccorritore (bit 1) e se ci passa la barella
// (bit 2, più larga); bloccano le cose ferme del mondo (muri, pali, alberi, panchine, veicoli lasciati) e il furgone; i gradini
// alti e l'acqua si scoprono strada facendo (quota delle celle, calcolata quando serve). plan(): la strada più breve (A*),
// già tirata (solo i punti dove si gira); los(): si va dritti?
const CS = 0.5;
class Walk {
  constructor(world, c, V, x0, z0, x1, z1, extra = []) {
    const pad = 8, n = this.n = Math.min(230, Math.ceil((Math.max(x1 - x0, z1 - z0) + 2 * pad) / CS));
    this.world = world; this.y = c.y; this.x0 = (x0 + x1) / 2 - n * CS / 2; this.z0 = (z0 + z1) / 2 - n * CS / 2;
    const F = this.f = new Uint8Array(n * n).fill(3); this.h = new Float32Array(n * n).fill(NaN);
    const RA = [0.3, 0.55];   // spazio che serve: a piedi, con la barella
    const mark = (bx0, bz0, bx1, bz1, test) => {
      const i0 = Math.max(0, Math.floor((bx0 - 0.6 - this.x0) / CS)), i1 = Math.min(n - 1, Math.floor((bx1 + 0.6 - this.x0) / CS));
      const j0 = Math.max(0, Math.floor((bz0 - 0.6 - this.z0) / CS)), j1 = Math.min(n - 1, Math.floor((bz1 + 0.6 - this.z0) / CS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * n + i; if (!F[k]) continue; const x = this.x0 + (i + 0.5) * CS, z = this.z0 + (j + 0.5) * CS;
        for (let b = 0; b < 2; b++) if (F[k] & (1 << b) && test(x, z, RA[b])) F[k] &= ~(1 << b);
      }
    };
    const cx = this.x0 + n * CS / 2, cz = this.z0 + n * CS / 2, y = c.y;
    for (const q of world.nearColliders(cx, cz, n * CS * 0.72, [])) {
      if (q.veh) continue;
      if (q.c) {
        if ((q.b && q.b.dead) || (q.y1 !== undefined && q.y1 < y + 0.3)) continue;
        const [qx, qz, qr] = q.c, r0 = Math.min(qr, 1.2) + 0.05; mark(qx - r0, qz - r0, qx + r0, qz + r0, (x, z, r) => (x - qx) ** 2 + (z - qz) ** 2 < (r + r0) ** 2);
      } else if (q.r) {
        if ((q.y1 !== undefined && q.y1 < y + 0.3) || (q.y0 !== undefined && q.y0 > y + 2.0)) continue;
        let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; for (let k = 0; k < q.r.length; k += 2) { ax = Math.min(ax, q.r[k]); bx = Math.max(bx, q.r[k]); az = Math.min(az, q.r[k + 1]); bz = Math.max(bz, q.r[k + 1]); }
        mark(ax, az, bx, bz, (x, z, r) => !!polyPush(x, z, r, q.r));
      } else if (q.seg) {
        if (y > q.y + 2.5 || y < q.y - 2.3 || (q.w && q.w.dead)) continue;
        const [sx, sz, ex, ez] = q.seg, dx = ex - sx, dz = ez - sz, L2 = dx * dx + dz * dz || 1;
        mark(Math.min(sx, ex), Math.min(sz, ez), Math.max(sx, ex), Math.max(sz, ez), (x, z, r) => { const t = clamp(((x - sx) * dx + (z - sz) * dz) / L2, 0, 1); return (x - sx - dx * t) ** 2 + (z - sz - dz * t) ** 2 < (r + 0.12) ** 2; });
      }
    }
    // il furgone (fermo lì per tutto il soccorso)
    const cars = [[c, V]]; for (const o of extra) cars.push([o, VEHICLES[o.k]]);   // e le auto ferme da cui si tira fuori qualcuno
    for (const [c, V] of cars) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), hw = V.W / 2, hl = V.L / 2, e = hl + hw + 1;
    mark(c.x - e, c.z - e, c.x + e, c.z + e, (x, z, r) => { const dx = x - c.x, dz = z - c.z; return Math.abs(dx * fz - dz * fx) < hw + r && Math.abs(dx * fx + dz * fz) < hl + r; }); }
  }
  cell(x, z) { const i = Math.floor((x - this.x0) / CS), j = Math.floor((z - this.z0) / CS); return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i; }
  ht(k) { let h = this.h[k]; if (h !== h) { const n = this.n; h = this.h[k] = this.world.surfaceAt(this.x0 + (k % n + 0.5) * CS, this.z0 + ((k / n | 0) + 0.5) * CS, this.y + 1.5); } return h; }
  ok(k, b) { return k >= 0 && (this.f[k] & b) !== 0 && this.ht(k) > -0.25; }
  // dritti da A a B senza toccare celle bloccate né gradini alti (b: 1 a piedi, 2 con la barella)
  los(ax, az, bx, bz, b) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CS * 0.5)); let k0 = this.cell(ax, az), h0 = k0 >= 0 ? this.ht(k0) : 0;
    const kt = this.cell(bx, bz);   // la cella della meta non conta: ci si può avvicinare a un muro o al furgone
    for (let i = 1; i <= n; i++) { const t = i / n, k = this.cell(ax + (bx - ax) * t, az + (bz - az) * t); if (k === k0) continue; if (k === kt && !this.ok(k, b)) return true; if (!this.ok(k, b)) return false; const h = this.ht(k); if (k0 >= 0 && Math.abs(h - h0) > 0.6) return false; k0 = k; h0 = h; }
    return true;
  }
  // la cella libera più vicina a (x, z) entro 3 m (o -1)
  free(x, z, b) {
    const k = this.cell(x, z); if (this.ok(k, b)) return k;
    let best = -1, bd = 1e9; const n = this.n, i0 = Math.floor((x - this.x0) / CS), j0 = Math.floor((z - this.z0) / CS);
    for (let j = j0 - 6; j <= j0 + 6; j++) for (let i = i0 - 6; i <= i0 + 6; i++) { if (i < 0 || j < 0 || i >= n || j >= n) continue; const q = j * n + i, d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd && this.ok(q, b)) { bd = d; best = q; } }
    return best;
  }
  plan(ax, az, bx, bz, b) {
    const n = this.n, s = this.free(ax, az, b), t = this.free(bx, bz, b); if (s < 0 || t < 0) return null;
    const N = n * n, g = this.g || (this.g = new Float32Array(N)), from = this.fr || (this.fr = new Int32Array(N)), seen = this.sn || (this.sn = new Uint32Array(N));
    const tag = this.tag = (this.tag || 0) + 1, ti = t % n, tj = t / n | 0, H = (k) => { const di = Math.abs(k % n - ti), dj = Math.abs((k / n | 0) - tj); return CS * (Math.max(di, dj) + 0.414 * Math.min(di, dj)); };
    const hk = [], hv = [];
    const push = (key, v) => { let i = hk.length; hk.push(key); hv.push(v); while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= key) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = key; hv[i] = v; };
    const pop = () => { const v = hv[0], key = hk.pop(), w = hv.pop(), m = hk.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && hk[c + 1] < hk[c]) c++; if (hk[c] >= key) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = key; hv[i] = w; } return v; };
    seen[s] = tag; g[s] = 0; from[s] = -1; push(H(s), s); let it = 0, done = false;
    while (hk.length && it++ < 40000) {
      const k = pop(); if (k === t) { done = true; break; }
      const i = k % n, j = k / n | 0, hk0 = this.ht(k);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
        const q = jj * n + ii; if (!this.ok(q, b)) continue;
        if (di && dj && (!this.ok(j * n + ii, b) || !this.ok(jj * n + i, b))) continue;   // niente angoli tagliati
        if (Math.abs(this.ht(q) - hk0) > 0.6) continue;
        const ng = g[k] + (di && dj ? 1.414 : 1) * CS;
        if (seen[q] === tag && ng >= g[q]) continue;
        seen[q] = tag; g[q] = ng; from[q] = k; push(ng + H(q), q);
      }
    }
    if (!done) return null;
    const P = []; for (let k = t; k >= 0; k = from[k]) P.push([this.x0 + (k % n + 0.5) * CS, this.z0 + ((k / n | 0) + 0.5) * CS]);
    P.reverse(); P.push([bx, bz]);
    const out = []; let cx = ax, cz = az, i = 0;   // tirata: da dove si è, il punto più lontano che si vede dritto
    while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !this.los(cx, cz, P[j][0], P[j][1], b)) j--; out.push(P[j]); cx = P[j][0]; cz = P[j][1]; i = j; }
    return out;
  }
}

export class Rescue {
  // VEHI: indice dell'ambulanza in VEHICLES; O: { scene, world, crowd, traffic }
  constructor(O, VEHI) {
    Object.assign(this, O); this.k = VEHI; this.V = VEHICLES[VEHI]; this.list = []; this.vitt = []; this.tv = 0; this.props = []; this.events = []; this.n = 0;   // vitt: i morti recenti { p, x, z, t }, per contare la strage
    this.st = { calls: 0, arrived: 0, loaded: 0, aborted: 0, why: {} };   // conteggi (e perché si è lasciato perdere)
    const L = this.V.L;
    this.R = -L / 2;   // coda del furgone (z del modello)
    // materiali e geometrie condivisi
    this.mDoor = [new THREE.MeshStandardMaterial({ map: doorTex(false), roughness: 0.45, metalness: 0.1 }), new THREE.MeshStandardMaterial({ map: doorTex(true), roughness: 0.45, metalness: 0.1 })];
    this.mSide = new THREE.MeshStandardMaterial({ color: '#e9e9e4', roughness: 0.5 });
    this.mIn = new THREE.MeshStandardMaterial({ color: '#b9bec4', roughness: 0.7 });
    this.mRoom = new THREE.MeshBasicMaterial({ map: roomTex(), toneMapped: false });
    this.gDoor = new THREE.BoxGeometry(DW, DY1 - DY0, 0.06);
    this.gRoom = new THREE.PlaneGeometry(2 * HX - 0.02, DY1 - DY0 - 0.02).rotateY(Math.PI);
    // barella: materasso, cuscino, telaio, gambe a X che si richiudono, ruote; la coperta compare col corpo sopra
    const metal = new THREE.MeshStandardMaterial({ color: '#a7adb4', roughness: 0.35, metalness: 0.7 }), dark = new THREE.MeshStandardMaterial({ color: '#202326', roughness: 0.8 });
    this.mat = { mattress: new THREE.MeshStandardMaterial({ color: '#2f3c52', roughness: 0.6 }), pillow: new THREE.MeshStandardMaterial({ color: '#eef0f1', roughness: 0.9 }),
      blanket: new THREE.MeshStandardMaterial({ color: '#cfd8df', roughness: 0.95 }), metal, dark };
    this.gS = { mattress: new THREE.BoxGeometry(0.56, 0.1, SL), pillow: new THREE.BoxGeometry(0.42, 0.07, 0.3), rail: new THREE.BoxGeometry(0.035, 0.035, SL + 0.06), bar: new THREE.BoxGeometry(0.66, 0.03, 0.03),
      base: new THREE.BoxGeometry(0.03, 0.03, 1.5), leg: new THREE.BoxGeometry(0.03, 0.03, 1.38), wheel: new THREE.CylinderGeometry(0.065, 0.065, 0.04, 12).rotateZ(Math.PI / 2),
      blanket: new THREE.CylinderGeometry(0.31, 0.31, 1.42, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.72, 1) };   // mezzo cilindro, la pancia in su
  }

  // ---------------------------------------------------------------- pezzi in scena
  makeDoors() {
    const g = new THREE.Group(), R = this.R, mk = (sx) => {
      const piv = new THREE.Group(); piv.position.set(sx * HX, 0, R + 0.015); g.add(piv);
      const mats = [this.mSide, this.mSide, this.mSide, this.mSide, this.mIn, this.mDoor[sx > 0 ? 0 : 1]];   // +z dentro, -z fuori
      const d = new THREE.Mesh(this.gDoor, mats); d.position.set(-sx * DW / 2, (DY0 + DY1) / 2, -0.012); d.castShadow = true; piv.add(d); return piv;
    };
    const room = new THREE.Mesh(this.gRoom, this.mRoom.clone()); room.position.set(0, (DY0 + DY1) / 2, R - 0.004); room.visible = false; g.add(room);
    const D = { g, l: mk(1), r: mk(-1), room, o: 0, want: 0 }; this.scene.add(g); return D;
  }
  makeStretcher() {
    const G = this.gS, M = this.mat, g = new THREE.Group(), mesh = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; return o; };
    g.add(mesh(G.mattress, M.mattress, 0, TOP - 0.05, 0), mesh(G.pillow, M.pillow, 0, TOP + 0.02, SH - 0.22));
    for (const sx of [1, -1]) g.add(mesh(G.rail, M.metal, sx * 0.3, TOP - 0.12, 0));
    for (const sz of [1, -1]) g.add(mesh(G.bar, M.metal, 0, TOP - 0.1, sz * (SH + 0.03)));
    const und = new THREE.Group(); und.position.y = TOP - 0.13; g.add(und);   // carrello: si richiude schiacciandosi sotto il materasso
    const y0 = 0.17 - (TOP - 0.13), a = Math.atan2(TOP - 0.13 - 0.17, 1.2);
    for (const sx of [1, -1]) { und.add(mesh(G.base, M.metal, sx * 0.24, y0, 0)); und.add(mesh(G.leg, M.metal, sx * 0.25, y0 / 2, 0, a), mesh(G.leg, M.metal, sx * 0.23, y0 / 2, 0, -a)); }
    for (const sx of [1, -1]) for (const sz of [1, -1]) und.add(mesh(G.wheel, M.dark, sx * 0.24, 0.065 - (TOP - 0.13), sz * 0.72));
    const blanket = mesh(G.blanket, M.blanket, 0, TOP + 0.02, -0.24); blanket.visible = false; g.add(blanket);
    g.visible = false; this.scene.add(g);
    return { g, und, blanket, x: 0, y: 0, z: 0, yaw: 0, fold: 1, body: null, vis: false };
  }
  dropProp(o) { this.scene.remove(o.g); }

  // ---------------------------------------------------------------- dal gioco
  // un morto (evento 'dead' della folla). C: { inside, traffic: traffico acceso, subito: senza contare (modalità sviluppatore) }
  dead(e, C) {
    const p = e.p, W = this.world;
    if (e.killer !== 'player' || e.sunk || !p || p.gone || p.inCar || (C && (C.inside || !C.traffic)) || !this.traffic.net) return false;
    const g = W.groundAt(p.x, p.z); if (g < -0.4) return false;   // in mare
    if (!(W.roadAt(p.x, p.z) > 0.3 || W.paveAt(p.x, p.z) > 0.42) && Math.abs(p.y - g) > 1.2) return false;   // in strada, sul marciapiede o comunque a terra all'aperto (un prato, la spiaggia), non su un tetto
    this.vitt = this.vitt.filter((v) => this.tv - v.t < ST_T && Math.hypot(v.x - p.x, v.z - p.z) < ST_R); this.vitt.push({ p, x: p.x, z: p.z, t: this.tv });
    for (const m of this.list) {
      if (m.st === 'leave' || m.st === 'end' || m.bodies.length + m.loaded >= MAXB || Math.hypot(m.x - p.x, m.z - p.z) > JOIN) continue;
      if (m.st === 'scene' && (m.ph === 'close' || m.ph === 'board' || !this.healthy(m))) continue;
      m.bodies.push(p); p.keep = true; m.T += 40; return true;
    }
    if (!(C && C.subito) && this.vitt.length <= STRAGE) return false;   // non è una strage: non arriva nessuno
    if (this.busy() >= MAXM) return false;   // una è già in giro: si riprova col prossimo morto
    const m = { id: ++this.n, st: 'call', t: 0, tt: 0, wait: 2.5 + Math.random() * 2, x: p.x, z: p.z, bodies: [p, ...this.vitt.map((v) => v.p).filter((q) => q !== p && q.dead && !q.gone && !q.sunk && !q.inCar && Math.hypot(q.x - p.x, q.z - p.z) < JOIN)].slice(0, MAXB), loaded: 0, c: null, med: [], ph: '', pt: 0, S: null, D: null, T: 160, tries: 0, cur: null };
    m.T += 40 * (m.bodies.length - 1); for (const q of m.bodies) q.keep = true;
    this.vitt.length = 0; this.list.push(m); return true;   // il conto riparte
  }
  busy() { let n = 0; for (const m of this.list) if (m.st !== 'leave' && m.st !== 'end') n++; return n; }
  // tutto via (traffico spento, partita nuova)
  clear() { for (const m of this.list.slice()) this.abort(m, 'clear', true); this.list.length = 0; this.vitt.length = 0; for (const o of this.props) this.dropProp(o); this.props.length = 0; }
  // per la minimappa: dove sono le ambulanze in missione
  blips() { const L = []; for (const m of this.list) if (m.c && (m.st === 'drive' || m.st === 'scene')) L.push({ x: m.c.x, z: m.c.z, on: m.st === 'drive' }); return L; }
  // luci vere dei lampeggianti di sera (cityLights in main.js): add(x, y, z, R, I, [r, g, b], priorità)
  lights(add, t, cam) {
    for (const m of this.list) {
      const c = m.c; if (!c || !(c.call || c.beacon) || c.dead || c.fly) continue;
      const d = Math.hypot(c.x - cam.x, c.z - cam.z); if (d > 90) continue;
      const ph = (t * 2.2) % 1, on = ph < 0.25 || (ph > 0.5 && ph < 0.75);
      add(c.x, c.y + 2.6, c.z, 15, on ? 2.1 : 0.15, [0.25, 0.45, 1.0], d * 0.5);
    }
  }

  // ---------------------------------------------------------------- ogni fotogramma
  // C: { x, z (giocatore), cam: { x, z, dx, dz }, t, night (0..1), traffic }
  update(dt, C) {
    this.events.length = 0; this.lastC = C; this.night = C.night || 0; this.tv += dt;
    if (C.traffic === false && this.list.length) this.clear();   // traffico spento dalle opzioni: l'ambulanza non c'è più, si chiude tutto in silenzio
    for (const m of this.list) {
      m.t += dt; m.tt += dt;
      if (Math.hypot(m.x - C.x, m.z - C.z) > 260 && m.st !== 'leave') { this.abort(m, 'far', true); continue; }   // il giocatore se n'è andato
      if (m.st === 'call') this.call(m, C);
      else if (m.st === 'drive') this.drive(m, C, dt);
      else if (m.st === 'scene') this.onScene(m, C, dt);
      else if (m.st === 'leave') { const c = m.c; if (!c || c.dead || !this.traffic.cars.includes(c) || (Math.hypot(c.x - C.cam.x, c.z - C.cam.z) > 120 && !this.see(C, c.x, c.z)) || m.tt > 90) this.end(m); }
      if (m.D) this.placeDoors(m, dt);
      if (m.S) this.placeStretcher(m.S);
    }
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].st === 'end') this.list.splice(i, 1);
    // barelle lasciate lì (missione interrotta): spariscono quando nessuno guarda
    for (let i = this.props.length - 1; i >= 0; i--) { const o = this.props[i]; o.t = (o.t || 0) + dt; if ((o.t > 20 && !this.see(C, o.x, o.z)) || Math.hypot(o.x - C.cam.x, o.z - C.cam.z) > 90) { this.dropProp(o); this.props.splice(i, 1); } }
  }
  see(C, x, z) { const dx = x - C.cam.x, dz = z - C.cam.z, d = Math.hypot(dx, dz) || 1; return d < 140 && (dx * C.cam.dx + dz * C.cam.dz) / d > 0.4; }
  live(c) { return c && !c.dead && !c.wreck && !c.fly && !c.burn && this.traffic.cars.includes(c); }

  // ---- chiamata: il corpo si assesta, poi si cerca dove fermarsi e si manda l'ambulanza (riprovando ogni 2 s, per mezzo minuto)
  call(m, C) {
    m.bodies = m.bodies.filter((p) => !p.gone && !p.sunk); if (!m.bodies.length) { this.end(m); return; }
    if (m.tt < m.wait) return;
    m.wait = m.tt + 2; if (++m.tries > 15) { this.abort(m, 'nocar'); return; }
    const p = m.bodies[0], net = this.traffic.net, D = net.nearestLane(p.x, p.z, p.y, 110);   // anche in una zona pedonale (una passeggiata): poi si va a piedi
    if (!D) { this.abort(m, 'noroad'); return; }
    // dove fermarsi: col portellone a un paio di metri dal corpo; se il corpo è proprio nella corsia, poco prima di lui
    const A = D.A, L = this.V.L, inLane = Math.abs(D.lat - A.lane) < 1.6 && Math.abs(D.lat) < A.hw + 0.3;
    const s0 = clamp(inLane ? D.sb - L / 2 - 3 : D.sb + L / 2 + 2.2, A.c0 + 4.5, A.L - A.c1 - 4.5), dest = m.dest || (m.dest = this.spot(A, s0));
    const c = this.traffic.dispatch(this.k, dest); if (!c) return;
    m.c = c; m.st = 'drive'; m.tt = 0; m.x = p.x; m.z = p.z; m.D = this.makeDoors(); this.st.calls++;
    this.events.push({ t: 'call', x: p.x, z: p.z, d: c.len0 });
  }
  // dove fermarsi davvero, vicino a s0: accostati al bordo se lì non c'è niente (auto in sosta, pali, alberi, panchine),
  // se no in corsia (noPull: gli altri girano attorno); prima i posti più vicini
  spot(A, s0) {
    const W2 = this.V.W / 2, offP = Math.max(A.lane, A.hw - W2 + 0.7), lo = A.c0 + 4.5, hi = A.L - A.c1 - 4.5;
    const tries = [[offP, 0, 8], [A.lane, 0, 4], [offP, 9, 14]];
    for (const [off, k0, k1] of tries) for (let k = k0; k <= k1; k++) for (const sg of k ? [1, -1] : [1]) {
      const s = clamp(s0 + sg * k, lo, hi); if (this.clearAt(A, s, off)) return { A, s, noPull: off !== offP };
    }
    return { A, s: s0, noPull: true };
  }
  clearAt(A, s, off) {
    const o = this.traffic.net.pos(A, s, off, {}), W = this.world, W2 = this.V.W / 2, h = this.V.L / 2 - W2, r0 = W2 + 0.12, y = W.surfaceAt(o.x, o.z, o.y + 1.5);
    const Q = W.nearColliders(o.x, o.z, this.V.L / 2 + 3, []);
    for (const [t, r] of [[-1, r0], [-0.5, r0], [0, r0], [0.5, r0], [1, r0], [-(this.V.L / 2 + 1.3) / h, 0.55], [-(this.V.L / 2 + 2.5) / h, 0.55]]) {   // e dietro, lo spazio per la barella
      const px = o.x + o.tx * h * t, pz = o.z + o.tz * h * t;
      for (const q of Q) {
        if (q.veh || (q.y1 !== undefined && q.y1 < y + 0.3) || (q.y0 !== undefined && q.y0 > y + 2.4) || (q.b && q.b.dead) || (q.w && q.w.dead)) continue;
        if (q.c) { if (Math.hypot(q.c[0] - px, q.c[1] - pz) < q.c[2] + r) return false; }
        else if (q.r) { if (polyPush(px, pz, r, q.r)) return false; }
        else if (q.seg) { if (Math.abs(q.y - y) > 2.4) continue; const [sx, sz, ex, ez] = q.seg, dx = ex - sx, dz = ez - sz, L2 = dx * dx + dz * dz || 1, u = clamp(((px - sx) * dx + (pz - sz) * dz) / L2, 0, 1); if (Math.hypot(px - sx - dx * u, pz - sz - dz * u) < r) return false; }
      }
    }
    return true;
  }
  // ---- in viaggio a sirena accesa
  drive(m, C, dt) {
    const c = m.c;
    m.bodies = m.bodies.filter((p) => !p.gone && !p.sunk);
    if (!this.live(c) || c.lost || (c.free && c.stall) || m.tt > 75 || m.still > 25) { this.abort(m, !this.live(c) ? 'lost' : 'stuck'); return; }
    if (!m.bodies.length) { this.abort(m, 'nobody'); return; }
    // fermo da un pezzo (un ingorgo, un'auto messa di traverso): se il corpo è a poche decine di metri si accosta lì e si va a piedi;
    // altrimenti, appena nessuno lo vede, lo si porta oltre l'intoppo lungo il suo percorso
    // (fermo: non ha fatto un metro e mezzo, anche se ogni tanto prova a muoversi; in mezzo a un incrocio aspetta un po' di più)
    if (!m.stl || Math.hypot(c.x - m.stl[0], c.z - m.stl[1]) > 1.5) { m.stl = [c.x, c.z]; m.still = 0; } else m.still += dt;
    c.zitta = m.still > 3;   // piantata nel traffico: restano i lampeggianti, la sirena no; oltre i 25 s rinuncia e torna un'ambulanza qualunque
    if (m.still > (c.turn ? 14 : 8) && !c.park && Math.hypot(c.x - m.x, c.z - m.z) < 40) { c.park = true; c.call = false; c.beacon = true; c.v = 0; }
    else if (m.still > 10 && (m.hopT = (m.hopT || 0) - dt) <= 0 && !this.see(C, c.x, c.z)) { m.hopT = 2; if (this.traffic.hop(c, 14)) m.still = 0; }   // se non si può, si riprova fra un po'
    if (c.park) { for (const q of m.bodies) m.T += 3 * Math.hypot(c.x - q.x, c.z - q.z); m.st = 'scene'; m.tt = 0; m.ph = 'park'; m.pt = 0; this.st.arrived++; this.events.push({ t: 'arrive', x: c.x, z: c.z }); }
  }

  // ---------------------------------------------------------------- sul posto
  // un punto nel riferimento del furgone (lx: verso il lato guida, a sinistra; lz: avanti) -> mondo
  at(c, lx, lz) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); return [c.x + fz * lx + fx * lz, c.z - fx * lx + fz * lz]; }
  loc(c, x, z) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = x - c.x, dz = z - c.z; return [dx * fz - dz * fx, dx * fx + dz * fz]; }   // il contrario
  // la meta di un soccorritore (fx, fz: dove deve arrivare; x, z: dove va adesso, la meta o un angolo del furgone, vedi route)
  job(p, x, z, v, a, r) { const J = p.job || (p.job = {}); J.x = J.fx = x; J.z = J.fz = z; J.v = v; J.a = J.fa = a; J.r = r || 0.25; J.vx = J.vz = 0; J.wp = false; if (!p.rag && p.mode !== 'job' && p.mode !== 'dodge') p.mode = 'job'; }   // (a terra resta a terra: si rialza da solo)
  near(p, r = 0.35) { const J = p.job; if (!J) return false; const fx = J.fx ?? J.x, fz = J.fz ?? J.z; return Math.hypot(fx - p.x, fz - p.z) < r || (p.meh && Math.hypot(fx - p.mx, fz - p.mz) < 0.5); }
  // a piedi verso la meta: dritti se si può, se no per la strada della griglia (Walk), attorno al furgone e alle cose ferme;
  // di lato per un po' se qualcosa lo blocca e non c'è una strada (p.det, da unstick). J.pl: strada che manca
  route(m, p, dt) {
    const J = p.job; if (!J || J.fx === undefined) return;
    let wx = J.fx, wz = J.fz; const d = Math.hypot(J.fx - p.x, J.fz - p.z);
    if (p.det && (p.det.t -= dt) > 0 && Math.hypot(p.det.x - p.x, p.det.z - p.z) > 0.3) { wx = p.det.x; wz = p.det.z; }
    else if (d > 1.2) {
      p.det = null; const G = this.walk(m);
      if (G.los(p.x, p.z, J.fx, J.fz, 1)) p.path = null;
      else {
        if (!p.path || (p.pathT -= dt) <= 0 || Math.hypot(p.pf[0] - J.fx, p.pf[1] - J.fz) > 0.8) { p.path = G.plan(p.x, p.z, J.fx, J.fz, 1); p.pf = [J.fx, J.fz]; p.pathT = 2.5; }
        const P = p.path;
        if (P) { while (P.length > 1 && (Math.hypot(P[0][0] - p.x, P[0][1] - p.z) < 0.35 || G.los(p.x, p.z, P[1][0], P[1][1], 1))) P.shift(); [wx, wz] = P[0]; }
        else [wx, wz] = this.via(m.c, p.x, p.z, J.fx, J.fz, 0.32, 0.38);
      }
    } else { p.det = null; p.path = null; }
    J.wp = wx !== J.fx || wz !== J.fz; J.x = wx; J.z = wz; J.a = J.wp ? undefined : J.fa; if (J.wp) J.vx = J.vz = 0;
    J.pl = Math.hypot(wx - p.x, wz - p.z) + (J.wp ? Math.hypot(J.fx - wx, J.fz - wz) : 0);
  }
  // la griglia del posto, fatta quando serve la prima volta (e rifatta se un corpo nuovo cade fuori)
  walk(m, x, z) {
    const c = m.c;
    if (m.W && x !== undefined && m.W.cell(x, z) < 0) m.W = null;
    if (!m.W) { let x0 = c.x, z0 = c.z, x1 = c.x, z1 = c.z; for (const p of m.bodies.concat(x !== undefined ? [{ x, z }] : [])) { x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); x1 = Math.max(x1, p.x); z1 = Math.max(z1, p.z); } m.W = new Walk(this.world, c, this.V, x0, z0, x1, z1, m.bodies.map((p) => p.cabCar).filter((o) => o && !o.own?.dead)); }
    return m.W;
  }
  // la barella verso (tx, tz): dritta se c'è spazio, se no per la strada della griglia larga quanto lei (o, se non c'è, attorno al furgone)
  way(m, S, tx, tz, dt) {
    if (Math.hypot(tx - S.x, tz - S.z) < 1.6) { S.path = null; return [tx, tz]; }
    const G = this.walk(m, tx, tz);
    if (G.los(S.x, S.z, tx, tz, 2)) { S.path = null; return [tx, tz]; }
    if (!S.path || (S.pathT -= dt) <= 0 || Math.hypot(S.pf[0] - tx, S.pf[1] - tz) > 0.8) { S.path = G.plan(S.x, S.z, tx, tz, 2) || G.plan(S.x, S.z, tx, tz, 1); S.pf = [tx, tz]; S.pathT = 3; }
    const P = S.path; if (!P) return this.via(m.c, S.x, S.z, tx, tz);
    while (P.length > 1 && (Math.hypot(P[0][0] - S.x, P[0][1] - S.z) < 0.3 || G.los(S.x, S.z, P[1][0], P[1][1], 2))) P.shift();
    return P[0];
  }
  // un soccorritore ancora al suo posto (non colpito, non investito, non sparito)
  ok(p) { return p && !p.gone && p.keep && !p.dead && !p.rag && (p.mode === 'job' || p.mode === 'dodge' || p.mode === 'idle'); }
  healthy(m) { return m.med.length < 2 || m.med.every((p) => p && (p.boarded || this.ok(p) || this.down(p))); }   // boarded: già risalito
  // urtato da un'auto del traffico (non dal giocatore) e vivo: cade, si rialza e torna al lavoro
  down(p) { return p && !p.gone && p.keep && !p.dead && p.job && p.blame === 'traffic' && (p.rag || p.mode === 'flee' || p.mode === 'walk' || p.mode === 'cower'); }
  // il corpo a terra: anca, verso della testa, lato
  frame(p) { const k = p.rx >= 0 ? 1 : -1, hx = Math.sin(p.a) * k, hz = Math.cos(p.a) * k; return { x: p.x, z: p.z, hx, hz, nx: hz, nz: -hx }; }
  // da che lato del corpo mettere la barella: libero, sul selciato, verso l'ambulanza
  side(m, p) {
    const F = this.frame(p), c = m.c, [rx, rz] = this.at(c, 0, -this.V.L / 2), W = this.world; let best = 1, bs = 1e9;
    for (const s of [1, -1]) {
      let sc = 0;
      for (const e of [-0.8, 0, 0.8]) {
        const x = F.x + F.nx * s * 1.05 + F.hx * e, z = F.z + F.nz * s * 1.05 + F.hz * e, t = { x, z, y: W.surfaceAt(x, z, p.y + 0.6), cache: [], cx: 1e9, cz: 1e9, ct: 0 };
        this.crowd.colliders(t); if (this.crowd.blocked(t, x, z)) sc += 10; if (!(W.paveAt(x, z) > 0.42) && !(W.roadAt(x, z) > 0.3)) sc += 4; if (Math.abs(t.y - p.y) > 0.5) sc += 6;
      }
      const [lx, lz] = this.loc(c, F.x + F.nx * s, F.z + F.nz * s);
      if (Math.abs(lx) < this.V.W / 2 + 0.45 && Math.abs(lz) < this.V.L / 2 + 0.3) sc += 8;   // non dentro l'ambulanza
      sc += 0.15 * Math.hypot(F.x + F.nx * s - rx, F.z + F.nz * s - rz);
      if (sc < bs) { bs = sc; best = s; }
    }
    return best;
  }
  newMedic(m, lx, lz, C) {
    const c = m.c, [x, z] = this.at(c, lx, lz), p = this.crowd.addForced(x, z, 'medic', Math.random() < 0.75 ? 'm' : 'f', C);
    if (!p) return null;
    p.keep = true; p.tough = false; p.cash = 0; p.a = p.ta = c.yaw + (lx > 0 ? 1.2 : -1.2); p.mode = 'job'; p.job = { x, z, v: 1.5, r: 0.3 }; p.lead = null;
    this.events.push({ t: 'door', x, z, v: 0.9 }); return p;
  }
  onScene(m, C, dt) {
    const c = m.c, L = this.V.L, R = L / 2;
    m.pt += dt;
    if (!this.live(c)) { this.abort(m, 'lost'); return; }   // rubata, esplosa, sparita
    if (!m.px) m.px = [c.x, c.z]; else if (c.free || Math.hypot(c.x - m.px[0], c.z - m.px[1]) > 1.2) { this.abort(m, 'lost'); return; }   // speronata e spostata: si scappa
    if (m.tt > m.T && m.ph !== 'close' && m.ph !== 'board') { this.abort(m, 'time'); return; }   // (chiudere e risalire hanno i loro tempi massimi)
    if (m.med.length && !this.healthy(m)) { this.abort(m, 'hurt'); return; }
    for (const p of m.med) if (p.mode === 'idle' || (this.down(p) && !p.rag)) { p.mode = 'job'; p.cower = false; }   // dopo una schivata (o rialzato dopo un urto) si torna al lavoro
    m.bodies = m.bodies.filter((p) => !p.gone && !p.sunk);
    const [A, B] = m.med, S = m.S, yaw = c.yaw;
    // il corpo di turno (il primo a terra)
    if (!m.cur || m.cur.gone || (!m.cur.carried && m.bodies.indexOf(m.cur) < 0)) { m.cur = m.bodies[0] || null; m.sd = m.cur ? this.side(m, m.cur) : 1; }
    const body = m.cur;
    if (m.inCar && (m.inCar !== body || (!body.held && !body.rag) || body.mode === 'dead')) { if (m.inCar === body) m.sd = this.side(m, body); m.inCar = null; if (A) { A.push = 0; A.kt0 = 0; } }   // tirato fuori dall'auto, a terra: adesso si vede da che lato stare
    if (A && B && this.unstick(m, C, dt)) return;
    this.phase(m, C, dt, c, L, R, A, B, S, yaw, body);
    for (const p of m.med) if (p && !p.gone && p.job && this.ok(p)) this.route(m, p, dt);   // attorno al furgone, mai attraverso
  }
  // le fasi del soccorso, una dopo l'altra (m.ph, m.pt: da quanto si è in quella fase)
  phase(m, C, dt, c, L, R, A, B, S, yaw, body) {
    switch (m.ph) {
      case 'park':   // motore spento, poi si scende
        if (m.pt > 0.9) {
          const sb = body && this.loc(c, body.x, body.z)[0] > 0 ? 1 : -1;   // chi va dal corpo scende dal suo lato
          m.med = [this.newMedic(m, sb * (this.V.W / 2 + 0.5), R - 1.45, C), this.newMedic(m, -sb * (this.V.W / 2 + 0.5), R - 1.45, C)];
          if (!m.med[0] || !m.med[1]) { this.abort(m, 'slots'); return; }
          m.S = this.makeStretcher(); this.inside(m); this.go(m, 'out');
        }
        break;
      case 'out': {   // uno va dal corpo, l'altro dietro, ai portelloni
        const [x, z] = this.at(c, 0, -(R + 0.62));
        this.job(B, x, z, 1.6, yaw, 0.3);
        if (body) this.tend(m, A, body, dt); else this.job(A, ...this.at(c, -0.9, -(R + 0.9)), 1.4, yaw);
        if (this.near(B, 0.4) || m.pt > 14) this.go(m, 'open');
        break;
      }
      case 'open':   // apre i portelloni
        m.D.want = 1; B.push = 1; if (body) this.tend(m, A, body, dt);
        if (m.pt > 1.0) { B.push = 0; this.go(m, 'pull'); }
        break;
      case 'pull': {   // tira fuori la barella camminando all'indietro; le gambe si aprono
        if (body) this.tend(m, A, body, dt); else if (!this.near(A, 2)) this.job(A, ...this.at(c, -0.95, -(R + 0.7)), 1.4, yaw);
        const z1 = -(R + SH + 0.35); S.vis = true; S.yaw = yaw;
        const u = this.local(c, S); const nz = Math.max(z1, u - 0.9 * dt * (this.near(B, 1.2) ? 1 : 0.25));
        this.setLocal(c, S, nz); S.fold = clamp((nz + R + 0.25) / 0.5, 0, 1);
        const [bx, bz] = this.at(c, 0, Math.min(nz - SH - 0.45, -(R + 0.5))); this.job(B, bx, bz, 1.2, yaw, 0.3); B.push = 1;
        if (nz <= z1 + 1e-3) {
          B.push = 0; if (body && m.inCar === body) { if (m.pt > 25) { body.pull = true; A.push = 0; } break; }   // si aspetta che sia a terra
          this.go(m, body ? 'push' : 'close');
        }
        break;
      }
      case 'push': {   // la porta accanto al corpo, parallela, con la testa dal lato della testa
        if (!body) { this.go(m, 'carry'); break; }
        this.tend(m, A, body, dt);
        const F = this.frame(body), tx = F.x + F.nx * m.sd * 1.05 + F.hx * 0.02, tz = F.z + F.nz * m.sd * 1.05 + F.hz * 0.02;
        const ya = Math.atan2(F.hx, F.hz); if (!m.rs) { m.rs = true; this.rollStart(m, S, tx, tz, ya, B, null); }
        if (this.roll(m, S, tx, tz, ya, 1.3, dt)) { B.push = 0; this.go(m, 'tend'); }
        break;
      }
      case 'tend': {   // tutti e due in ginocchio: uno al torace, l'altro alla testa
        if (!body) { this.go(m, 'carry'); break; }
        this.tend(m, A, body, dt);
        const F = this.frame(body), h = body.h || 1, G = this.walk(m, body.x, body.z);
        if (!m.hs) {   // dove inginocchiarsi alla testa: oltre la testa o, se lì c'è qualcosa, di fianco (dal lato della barella o dall'altro)
          const cand = [[0.95 * h + 0.45, 0], [0.8 * h, m.sd * 0.62], [0.8 * h, -m.sd * 0.62]].map(([u, v]) => [F.x + F.hx * u + F.nx * v, F.z + F.hz * u + F.nz * v, v]);
          m.hs = cand.find(([x, z]) => G.ok(G.cell(x, z), 1)) || cand[0];
        }
        const [x, z, v] = m.hs; this.job(B, x, z, 1.2, v ? Math.atan2(F.x + F.hx * 0.8 * h - x, F.z + F.hz * 0.8 * h - z) : Math.atan2(-F.hx, -F.hz), 0.2);
        if (this.near(B, 0.3)) { B.kneel = 4; m.kn = (m.kn || 0) + dt; } else B.kneel = 0;
        if (m.kn > 3.6 || m.pt > 16) { m.kn = 0; A.kneel = B.kneel = 0; this.go(m, 'lift0'); }
        break;
      }
      case 'lift0': {   // alle due estremità, dal lato della barella; si accovacciano
        if (!body) { this.go(m, 'carry'); break; }
        const F = this.frame(body), h = body.h || 1, G = this.walk(m, body.x, body.z), P = (u, v) => [F.x + F.hx * u + F.nx * v, F.z + F.hz * u + F.nz * v];
        if (!m.hs) {   // ai piedi e alla testa, verso la barella; se lì c'è qualcosa, di fianco dall'altro lato
          const pick = (L) => L.map(([u, v]) => P(u, v)).find(([x, z]) => G.ok(G.cell(x, z), 1)) || P(...L[0]);
          m.hs = [pick([[-(1.02 * h + 0.42), m.sd * 0.5], [-0.7 * h, -m.sd * 0.62]]), pick([[0.95 * h + 0.5, m.sd * 0.5], [0.72 * h, -m.sd * 0.62]])];
        }
        const [fa, ha] = m.hs, to = (q) => Math.atan2(F.x - q[0], F.z - q[1]);   // si guarda verso il corpo
        this.job(A, fa[0], fa[1], 1.3, to(fa), 0.2); this.job(B, ha[0], ha[1], 1.3, to(ha), 0.2);
        const both = this.near(A, 0.3) && this.near(B, 0.3);
        if (both || m.pt > 9) { A.kneel = B.kneel = 3; m.kn = (m.kn || 0) + dt; }
        if (m.kn > 0.6) { m.kn = 0; m.lift = { x: body.x, z: body.z, by: body.by, prone: body.rx >= 0, a: body.a }; body.carried = true; this.go(m, 'lift'); }
        break;
      }
      case 'lift': {   // lo sollevano, lo girano sulla schiena e lo posano sulla barella
        const u = sm(m.pt / 1.5), Lf = m.lift, ax = Math.sin(S.yaw), az = Math.cos(S.yaw), x1 = S.x + ax * 0.02, z1 = S.z + az * 0.02, by1 = S.y + TOP + 0.11;
        body.x = Lf.x + (x1 - Lf.x) * u; body.z = Lf.z + (z1 - Lf.z) * u; body.by = Lf.by + (by1 - Lf.by) * u + 0.3 * Math.sin(Math.PI * u);
        if (Lf.prone) body.roll = Math.PI * u; body.laid = u > 0.4; body.mode = 'dead';
        if (m.pt > 1.5) { S.body = body; S.blanket.visible = true; A.kneel = B.kneel = 0; this.go(m, 'carry'); }
        break;
      }
      case 'carry': {   // spinta fino al portellone: uno spinge dietro, l'altro tira davanti
        const [tx, tz] = this.at(c, 0, -(R + SH + 0.32)); if (!m.rs) { m.rs = true; this.rollStart(m, S, tx, tz, yaw, A, B); }
        if (this.roll(m, S, tx, tz, yaw, 1.2, dt)) { B.push = 0; A.push = 0; this.go(m, 'load'); }
        break;
      }
      case 'load': {   // dentro: la barella scorre nel vano, le gambe si richiudono, chi è davanti si scosta
        if (!m.rs) { m.rs = true; const [, la] = this.loc(c, A.x, A.z), [, lb] = this.loc(c, B.x, B.z); m.P = la < lb ? A : B; m.Q = la < lb ? B : A; }   // spinge chi è più indietro
        const P = m.P, Q = m.Q, [ax, az] = this.at(c, -(this.V.W / 2 + 0.8), -(R + 0.5)); this.job(Q, ax, az, 1.2, yaw - 0.8, 0.3); Q.push = 0;
        const zi = -(R - SH - 0.3), u = this.local(c, S), stop = -(R + 0.45), pz = u - SH - 0.42;
        const [bx, bz] = this.at(c, 0, Math.min(stop, pz)); this.job(P, bx, bz, 1.0, yaw, 0.25); P.push = 1;
        const go = this.near(P, 0.55) || pz > stop - 0.05 || m.pt > 12;   // chi spinge non ci arriva: la barella va lo stesso (gt60)
        const nz = Math.min(zi, u + (go ? 0.8 : 0) * dt); this.setLocal(c, S, nz); S.yaw = yaw; S.fold = clamp((nz + R + 0.25) / 0.5, 0, 1);
        if (nz >= zi - 1e-3) {
          P.push = 0; S.vis = false; const p = S.body; S.body = null; S.blanket.visible = false;
          if (p) { m.bodies = m.bodies.filter((q) => q !== p); this.crowd.remove(p); m.loaded++; this.st.loaded++; this.events.push({ t: 'loaded', x: c.x, z: c.z }); }
          m.cur = m.bodies[0] || null; this.go(m, m.cur ? 'pull' : 'close');
        }
        break;
      }
      case 'close': {   // chiude i portelloni chi ha spinto dentro la barella (è lì dietro); l'altro va già alla cabina
        const two = m.P && m.Q, P = two ? m.P : B, Q = two ? m.Q : A, [x, z] = this.at(c, 0, -(R + 0.62)); this.job(P, x, z, 1.3, yaw, 0.3);
        if (!Q.cab) Q.cab = this.loc(c, Q.x, Q.z)[0] > 0 ? 1 : -1; this.job(Q, ...this.at(c, Q.cab * (this.V.W / 2 + 0.45), R - 1.45), 1.4, yaw, 0.3);
        if (this.near(P, 0.45) || m.pt > 10) { m.D.want = 0; P.push = 1; }
        if (m.D.o <= 0 && m.D.want === 0) { P.push = 0; this.events.push({ t: 'door', x, z, v: 1.4 }); this.go(m, 'board'); }
        break;
      }
      case 'board': {   // risalgono davanti, ognuno dal suo lato
        const two = m.P && m.Q, q = two ? m.Q : A, p0 = two ? m.P : B, qs = q.cab || -1, sp = [[q, qs * (this.V.W / 2 + 0.45)], [p0, -qs * (this.V.W / 2 + 0.45)]];
        for (const [p, lx] of sp) {
          if (p.gone) continue; const [x, z] = this.at(c, lx, R - 1.45); this.job(p, x, z, 1.4, yaw, 0.3);
          if (this.near(p, 0.4) || (m.pt > 8 && Math.hypot(x - p.x, z - p.z) < 2.5) || (m.pt > 15 && !this.see(C, p.x, p.z)) || m.pt > 30) { this.events.push({ t: 'door', x, z, v: 0.9 }); p.boarded = true; this.crowd.remove(p); }
        }
        if (A.gone && B.gone) { if ((m.wt = (m.wt || 0) + dt) > 1) { this.traffic.release(c); m.st = 'leave'; m.tt = 0; this.removeStretcher(m); this.events.push({ t: 'leave', x: c.x, z: c.z }); } }
        break;
      }
    }
  }
  go(m, ph) { m.ph = ph; m.pt = 0; m.kn = 0; m.rs = false; m.hs = null; }
  // il soccorritore al torace: va, si inginocchia, controlla, poi il massaggio
  tend(m, A, p, dt) {
    if (p.held && p.held.cab) {   // ancora al volante: prima alla sua portiera, poi lo si tira giù (js/drivers.js)
      const o = p.held.c, [x, z] = p.door || [p.x, p.z]; m.inCar = p; this.job(A, x, z, 1.9, Math.atan2(o.x - x, o.z - z), 0.3);
      if (this.near(A, 0.45)) { A.push = 1; if ((A.kt0 = (A.kt0 || 0) + dt) > 0.7) { p.pull = true; A.push = 0; A.kt0 = 0; } } else { A.push = 0; A.kt0 = 0; }
      return;
    }
    const F = this.frame(p), s = -(m.sd || 1), h = p.h || 1, tx = F.x + F.hx * 0.32 * h, tz = F.z + F.hz * 0.32 * h;
    const x = tx + F.nx * s * 0.62, z = tz + F.nz * s * 0.62;
    this.job(A, x, z, 1.9, Math.atan2(tx - x, tz - z), 0.2);
    if (this.near(A, 0.3)) { A.kt0 = (A.kt0 || 0) + dt; A.kneel = A.kt0 < 2.5 ? 1 : 2; } else { A.kneel = 0; A.kt0 = 0; }
  }
  // all'inizio di un tratto in barella: quale capo va avanti (S.e, fisso per tutto il tratto, così nessuno salta da un capo
  // all'altro): quello che la fa girare meno, tra adesso, la strada e come deve stare all'arrivo (ya). Chi è più vicino al
  // capo che andrà avanti tira (Q), l'altro spinge (P); da solo, si mette dove già è
  rollStart(m, S, tx, tz, ya, A, B) {
    m.rT = Math.max(30, 14 + 1.5 * Math.hypot(tx - S.x, tz - S.z));   // quanto può durare il tratto: un corpo a 40 m non si raggiunge in 30 s (gt60)
    const [wx, wz] = this.way(m, S, tx, tz, 0), dir = Math.hypot(wx - S.x, wz - S.z) > 0.05 ? Math.atan2(wx - S.x, wz - S.z) : ya;
    const turn = (h) => Math.abs(ang(h - S.yaw)) + Math.abs(ang(ya - h));
    S.e = turn(dir) <= turn(dir + Math.PI) ? 1 : -1;
    const ux = Math.sin(dir) * SH, uz = Math.cos(dir) * SH, fx = S.x + ux, fz = S.z + uz, bx = S.x - ux, bz = S.z - uz;
    const dF = (p) => Math.hypot(p.x - fx, p.z - fz), dB = (p) => Math.hypot(p.x - bx, p.z - bz);
    if (!B) { m.P = dF(A) < dB(A) ? null : A; m.Q = m.P ? null : A; return; }
    const a = dF(A) + dB(B) < dF(B) + dB(A); m.Q = a ? A : B; m.P = a ? B : A;
  }
  // la barella su rotelle verso (tx, tz) e poi girata su ya: va al passo di chi spinge (P, dietro) e di chi tira (Q, davanti, se c'è);
  // se in mezzo c'è il furgone ci gira attorno (via). true quando è arrivata e girata
  roll(m, S, tx, tz, ya, v, dt) {
    const P = m.P, Q = m.Q, e = S.e || 1; let k = 1;
    const D = Math.hypot(tx - S.x, tz - S.z), [wx, wz] = this.way(m, S, tx, tz, dt), dx = wx - S.x, dz = wz - S.z, d = Math.hypot(dx, dz), dir = d > 1e-3 ? Math.atan2(dx, dz) : S.yaw;
    const want = D < 1.6 ? ya : e > 0 ? dir : dir + Math.PI;   // per strada col capo giusto avanti, negli ultimi metri come serve
    const ax = Math.sin(S.yaw), az = Math.cos(S.yaw), fa = Math.atan2(ax * e, az * e);
    // una maniglia che finisce contro il furgone (arrivando ai portelloni, chi tira davanti): si lascia e ci si fa da parte
    const c = m.c, inVan = (x, z) => { const [lx, lz] = this.loc(c, x, z); return Math.abs(lx) < this.V.W / 2 + 0.35 && Math.abs(lz) < this.V.L / 2 + 0.35; };
    const aside = (p) => { const sd = this.loc(c, p.x, p.z)[0] >= 0 ? 1 : -1; this.job(p, ...this.at(c, sd * (this.V.W / 2 + 0.8), -(this.V.L / 2 + 0.35)), 1.4, c.yaw - sd * 0.8, 0.3); p.push = 0; };
    if (P) { const px = S.x - ax * e * (SH + 0.42), pz = S.z - az * e * (SH + 0.42); if (inVan(px, pz)) aside(P); else { this.job(P, px, pz, 1.7, fa, 0.25); P.push = 1; if (!(P.meh && this.near(P))) k = clamp((1.35 - Math.hypot(P.x - px, P.z - pz)) / 0.6, 0, 1); } }
    if (Q) { const qx = S.x + ax * e * (SH + 0.4), qz = S.z + az * e * (SH + 0.4); if (inVan(qx, qz)) aside(Q); else { this.job(Q, qx, qz, 1.7, fa, 0.25); Q.push = 2; if (!(Q.meh && this.near(Q))) k = Math.min(k, clamp((1.7 - Math.hypot(Q.x - qx, Q.z - qz)) / 0.6, 0, 1)); } }
    const x0 = S.x, z0 = S.z, y0 = S.yaw;
    // chi spinge resta indietro (un ostacolo, un palo): dopo un po' la barella va lo stesso e lui la raggiunge
    if (m.pt > (this.lastC && this.see(this.lastC, S.x, S.z) ? 16 : 8)) k = 1;
    const dy = ang(want - S.yaw), tw = D < 1.6 ? 1 : clamp(1 - Math.abs(dy) / 1.2, 0.15, 1);   // prima si gira, poi si va
    const st = Math.min(d, v * dt * k * tw * clamp(D / 0.8, 0.35, 1)); if (d > 1e-3) { S.x += dx / d * st; S.z += dz / d * st; }
    S.yaw += clamp(dy, -1, 1) * Math.min(1, 1.3 * dt * Math.max(k, 0.45));
    // a che velocità vanno le due maniglie: chi spinge e chi tira ci camminano accanto invece di rincorrerle
    for (const [p, r] of [[P, -(SH + 0.42)], [Q, SH + 0.4]]) {
      if (!p || !p.job || !p.push) continue; const J = p.job, re = r * e;
      J.vx = (S.x - x0 + re * (Math.sin(S.yaw) - Math.sin(y0))) / dt; J.vz = (S.z - z0 + re * (Math.cos(S.yaw) - Math.cos(y0))) / dt;
      if (Math.hypot(J.vx, J.vz) > 2.5) J.vx = J.vz = 0;
    }
    if (m.pt > (m.rT || 30)) { S.x = tx; S.z = tz; S.yaw = ya; return true; }   // proprio non ci si arriva: ci si accontenta (mai una missione ferma)
    return D < 0.04 && Math.abs(ang(ya - S.yaw)) < 0.04;
  }
  // per andare da (x, z) a (tx, tz) senza passare dentro il furgone (allargato di mg): se il tratto lo taglia, il primo angolo
  // (allargato ancora di co) della strada più corta attorno; se uno dei due punti è già dentro, dritto (non c'è di meglio)
  via(c, x, z, tx, tz, mg = 0.45, co = 0.55) {
    const ex = this.V.W / 2 + mg, ez = this.V.L / 2 + mg, a = this.loc(c, x, z), b = this.loc(c, tx, tz);
    if ((Math.abs(a[0]) < ex && Math.abs(a[1]) < ez) || (Math.abs(b[0]) < ex && Math.abs(b[1]) < ez)) return [tx, tz];
    const hit = (A, B) => {   // il tratto A-B entra nel rettangolo |lx| < ex, |lz| < ez? (Liang-Barsky)
      let t0 = 0, t1 = 1; const dx = B[0] - A[0], dz = B[1] - A[1];
      for (const [p, q] of [[-dx, A[0] + ex], [dx, ex - A[0]], [-dz, A[1] + ez], [dz, ez - A[1]]]) {
        if (Math.abs(p) < 1e-9) { if (q <= 0) return false; continue; }
        const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
        if (t0 >= t1) return false;
      }
      return true;
    };
    if (!hit(a, b)) return [tx, tz];
    const X = ex + co, Z = ez + co, K = [[X, Z], [-X, Z], [-X, -Z], [X, -Z]], dd = (A, B) => Math.hypot(A[0] - B[0], A[1] - B[1]);
    const cb = K.map((k) => (hit(k, b) ? Infinity : dd(k, b)));   // da ogni angolo alla meta: dritto, o girando per gli angoli vicini
    for (let it = 0; it < 2; it++) for (let i = 0; i < 4; i++) for (const j of [(i + 1) % 4, (i + 3) % 4]) cb[i] = Math.min(cb[i], dd(K[i], K[j]) + cb[j]);
    let best = Infinity, bk = null;
    for (let i = 0; i < 4; i++) { const k = K[i], d = dd(a, k); if (d < 0.25 || hit(a, k)) continue; if (d + cb[i] < best) { best = d + cb[i]; bk = k; } }
    return bk ? this.at(c, bk[0], bk[1]) : [tx, tz];
  }
  // barella lungo l'asse del furgone (coordinata avanti del suo centro)
  local(c, S) { return (S.x - c.x) * Math.sin(c.yaw) + (S.z - c.z) * Math.cos(c.yaw); }
  setLocal(c, S, lz) { [S.x, S.z] = this.at(c, 0, lz); }
  inside(m) { const S = m.S, c = m.c; this.setLocal(c, S, -(this.V.L / 2 - SH - 0.3)); S.y = c.y; S.yaw = c.yaw; S.vis = false; S.fold = 1; }
  removeStretcher(m) { if (m.S) { this.scene.remove(m.S.g); m.S = null; } }
  // chi resta incastrato: prima prova a girare di lato (p.det); fuori vista lo si mette dov'era diretto; sotto gli occhi e a due passi
  // dalla meta, dopo un po', si accontenta di dov'è (p.meh: near() lo dà per arrivato finché la meta non cambia).
  // Mai si interrompe per questo: ci pensa il tempo massimo
  unstick(m, C, dt) {
    for (const p of m.med) {
      const J = p.job; if (!J || p.gone || p.rag) continue; const fx = J.fx ?? J.x, fz = J.fz ?? J.z, d = J.pl ?? Math.hypot(fx - p.x, fz - p.z);
      if (p.meh && Math.hypot(fx - p.mx, fz - p.mz) > 0.5) p.meh = false;
      if (!p.stF || Math.hypot(fx - p.stF[0], fz - p.stF[1]) > 0.5) { p.stF = [fx, fz]; p.stD = d; p.stT = 0; }   // meta nuova: si riparte da qui
      if (d < (J.r || 0.25) + 0.02 || d < p.stD - 0.1) { p.stD = Math.min(p.stD, d); p.stT = 0; continue; }   // arrivato, o si avvicina
      p.stT = (p.stT || 0) + dt;
      if (p.stT > 5 && d > 1 && !this.see(C, p.x, p.z) && !this.see(C, fx, fz)) { p.x = fx; p.z = fz; p.y = this.world.surfaceAt(fx, fz, p.y + 0.6); p.cx = 1e9; p.stT = 0; p.stD = 0; p.det = null; }
      else if (!p.meh && d < 1.5 && (p.stT > 3.5 || (p.stT > 1.2 && d < 0.8))) { p.meh = true; p.mx = fx; p.mz = fz; }
      else if (d >= 1.5 && p.stT > 1.6 && !p.det && !p.path) {   // senza una strada: di lato, un passo e mezzo, una volta per parte
        const ux = J.x - p.x, uz = J.z - p.z, l = Math.hypot(ux, uz) || 1, sd = (p.dside = -(p.dside || 1));
        p.det = { x: p.x + (-uz / l * sd * 1.6 - ux / l * 0.4), z: p.z + (ux / l * sd * 1.6 - uz / l * 0.4), t: 1.8 }; p.stT = 0.4; p.stD = d;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- fine
  // si lascia perdere: i soccorritori tornano pedoni qualunque (scappano se c'è stato un motivo), il corpo resta a terra,
  // la barella resta lì se era fuori, l'ambulanza chiude e riparte. now: niente attese (teletrasporto, giocatore lontano)
  abort(m, why, now = false) {
    if (m.st === 'end' || m.st === 'leave') { if (now) this.end(m); return; }
    this.st.aborted++; this.st.why[why] = (this.st.why[why] || 0) + 1; this.events.push({ t: 'abort', why, x: m.x, z: m.z });
    for (const p of m.med) {
      if (!p || p.gone) continue; p.keep = false; p.job = null; p.kneel = 0; p.push = 0;
      if (p.mode === 'job' || p.mode === 'idle') { if (why === 'lost' || why === 'hurt') this.crowd.scare(p, m.c ? m.c.x : p.x, m.c ? m.c.z : p.z); else { p.mode = 'walk'; p.steerT = 0; } }
    }
    for (const p of m.bodies) { p.keep = false; p.dT = Math.min(p.dT || 0, 60); if (p.carried) this.drop(p); }   // il corpo resta lì ancora un po' (poi le regole solite della folla)
    const S = m.S;
    if (S) { if (S.body) { this.drop(S.body); S.body = null; S.blanket.visible = false; } if (S.vis && !now) { S.t = 0; this.props.push(S); } else this.scene.remove(S.g); m.S = null; }
    const c = m.c;
    if (c && this.live(c)) { if (m.D) m.D.want = 0; if (c.dest || c.park || c.call) this.traffic.release(c); }
    if (now || !c || !this.live(c)) this.end(m); else { m.st = 'leave'; m.tt = 0; }
  }
  // un corpo sollevato rimesso a terra
  drop(p) { p.carried = false; p.keep = false; const g = this.world.surfaceAt(p.x, p.z, p.by + 0.5); p.y = g; p.by = g + 0.12; p.mode = 'dead'; }
  end(m) {
    if (m.D) { this.scene.remove(m.D.g); m.D = null; }
    this.removeStretcher(m);
    for (const p of m.bodies) if (!p.gone) { p.keep = false; if (p.carried) this.drop(p); }
    m.st = 'end';
  }

  // ---------------------------------------------------------------- pose dei pezzi
  placeDoors(m, dt) {
    const D = m.D, c = m.c;
    if (!c || c.dead || c.fly) { D.g.visible = false; return; }
    const was = D.o; D.o = clamp(D.o + (D.want ? dt / 0.95 : -dt / 0.75), 0, 1);
    if (was > 0 && D.o === 0) this.events.push({ t: 'door', x: c.x, z: c.z, v: 1.3 });   // sbattuti
    // apertura: veloce all'inizio, poi rallenta; in chiusura accelera e sbatte, con un piccolo rimbalzo
    const k = D.want ? 1 - (1 - D.o) ** 2.2 : D.o ** 1.6 - 0.04 * Math.sin(D.o * Math.PI) * (D.o < 0.2 ? 1 : 0), a = 2.5 * k;
    D.l.rotation.y = -a; D.r.rotation.y = a; D.room.visible = D.o > 0.01;
    D.g.visible = true; D.g.position.set(c.x, c.y + (c.fy || 0), c.z); D.g.rotation.set(-c.pitch, c.yaw, c.roll || 0, 'YXZ');
    D.room.material.color.setScalar(0.62 + 0.38 * (this.night || 0));
  }
  placeStretcher(S) {
    const g = S.g; g.visible = S.vis; if (!S.vis) return;
    S.y = this.world.surfaceAt(S.x, S.z, (S.y || 0) + 0.6);
    g.position.set(S.x, S.y, S.z); g.rotation.set(0, S.yaw, 0);
    S.und.scale.y = 1 - 0.86 * S.fold;
    const p = S.body;
    if (p && !p.gone) {   // il corpo sopra, la testa verso il cuscino
      const ax = Math.sin(S.yaw), az = Math.cos(S.yaw); p.x = S.x + ax * 0.02; p.z = S.z + az * 0.02; p.by = S.y + TOP + 0.11; p.y = S.y;
      p.a = p.rx >= 0 ? S.yaw : S.yaw + Math.PI; p.laid = true;
    }
  }
}
