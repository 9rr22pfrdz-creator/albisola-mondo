// Paracadute (gt59) e caduta libera (gt63): ci si lancia da un velivolo in volo e si cade; la vela si apre solo quando lo decide chi gioca, mai da sola:
// chi non la apre si schianta. In caduta la levetta di lato vira inclinandosi, avanti è picchiata, indietro ci si allarga e si frena. Sotto la vela (un'ala di
// stoffa a cassoni, con le funi) di lato gira, avanti fa scendere e correre di più, indietro frena: tirandola poco prima di toccare si arriva in punta di
// piedi. Si evitano i palazzi (il corpo resta fuori dai muri), sui tetti piani ci si posa. Le pose sono in js/lancio.js.
import * as THREE from 'three';
import { Corpo, zaino } from './lancio.js?v=gt102';
import { manca, tagliaLontano } from './contatto.js?v=gt102';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, G = 9.81, AL = [];
// minH: quota sotto cui da un velivolo si scende e basta; attesa: secondi dal lancio prima che la maniglia risponda; vt: velocità limite a pancia in giù, frena e picchia quanto
// cambia a braccia larghe e di testa; sink, fwd: discesa e avanzamento della vela a levetta ferma (m/s)
export const PARA = { minH: 3.5, attesa: 0.35, vt: 55, frena: 10, picchia: 20, sink: 4.4, fwd: 8.5 };
const lin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => Math.pow(v / 255, 2.2));
// vela: 9 cassoni in un arco largo 8,4 m, profondi 2,7; faccia di sopra, di sotto, centine e il bordo d'attacco scuro (le bocche)
function velaGeo() {
  const Ps = [], C = [], W = 8.4, D = 2.7, N = 9, sub = 2, R = 6.1, tint = [lin(0xe8562a), lin(0xf4f1e8), lin(0x1f5f8f)], dark = lin(0x3a3f46);
  const prof = [[1.35, 0.1], [1.1, 0.34], [0.45, 0.42], [-0.5, 0.28], [-1.35, 0.02]], und = [[1.2, 0], [0.4, 0.02], [-0.5, 0.01], [-1.35, 0]];
  const at = (u, z, y) => { const a = u * W / R, r = R + y; return [Math.sin(a) * r, Math.cos(a) * r - R, z]; };
  const quad = (a, b, c, d, col) => { for (const p of [a, b, c, a, c, d]) { Ps.push(...p); C.push(...col); } };
  for (let i = 0; i < N * sub; i++) {
    const u0 = i / (N * sub) - 0.5, u1 = (i + 1) / (N * sub) - 0.5, gonf = (q) => 1 + 0.16 * Math.sin((q % 1) * Math.PI), h0 = gonf(i / sub), h1 = gonf((i + 1) / sub - 1e-6), ce = Math.floor(i / sub), col = tint[ce === 4 ? 2 : (ce + (ce > 4 ? 1 : 0)) % 2], sh = 0.86 + 0.14 * (i % sub ? 1 : 0.6), c1 = col.map((v) => v * sh), c2 = col.map((v) => v * 0.62);
    for (let k = 0; k + 1 < prof.length; k++) quad(at(u0, prof[k][0], prof[k][1] * h0), at(u1, prof[k][0], prof[k][1] * h1), at(u1, prof[k + 1][0], prof[k + 1][1] * h1), at(u0, prof[k + 1][0], prof[k + 1][1] * h0), c1);
    for (let k = 0; k + 1 < und.length; k++) quad(at(u0, und[k + 1][0], und[k + 1][1]), at(u1, und[k + 1][0], und[k + 1][1]), at(u1, und[k][0], und[k][1]), at(u0, und[k][0], und[k][1]), c2);
    quad(at(u0, 1.2, 0), at(u1, 1.2, 0), at(u1, 1.35, 0.1 * h1), at(u0, 1.35, 0.1 * h0), dark);
  }
  for (const u of [-0.5, 0.5]) for (let k = 0; k + 1 < prof.length; k++) quad(at(u, prof[k][0], 0), at(u, prof[k + 1][0], 0), at(u, prof[k + 1][0], prof[k + 1][1]), at(u, prof[k][0], prof[k][1]), tint[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Ps, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  // funi: quattro file per lato che si raccolgono sulle spalle (che stanno 5,4 m sotto)
  const Ls = []; for (let i = 0; i <= N; i += 1) for (const z of [0.95, 0.1, -0.8]) { const u = i / N - 0.5, s = u < 0 ? -1 : 1, a = at(u, z, 0); Ls.push(...a, s * 0.22, -5.4 + 0.45, z * 0.08); }
  for (const s of [-1, 1]) for (const z of [0.06, -0.06]) Ls.push(s * 0.22, -4.95, z, s * 0.17, -5.45, z);
  const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(Ls, 3)); l.computeBoundingSphere(); return [g, l];
}
// il sistema: fase 0 si cade (vira, picchiata, frena), 1 si apre (maniglia, funi tese, gonfiaggio), 2 si plana. stato: 'vola' coi comandi, 'molle' morto a
// mezz'aria, 'schianto' e 'acqua' dopo l'urto (fino a che si è a terra); con questi tre non è più on, resta solo la posa (js/lancio.js)
export class Paracadute {
  constructor(scene) { this.scene = scene; this.g = null; this.ali = null; this.da = this.sA = -1; this.on = false; this.t = 0; this.open = 0; this.roll = 0; this.pit = 0; this.giu = -1; this.k = 0; this.br = 0; this.fase = 0; this.ta = 0; this.e = 0; this.u = 0; this.stato = ''; this.ts = 0; this.vx = this.vy = this.vz = this.ha = 0; this.suolo = 0; this.urto = 0; this.pend = 0; this.guarda = this.alzo = 0; this.scossa = 0; this.su = 0; this.botta = 0; this.corpo = new Corpo(this); }
  // la vela in scena già dall'inizio, nascosta: così il suo materiale si compila col resto (progs) e lanciarsi non blocca
  prepara() {
    if (this.g) return; const [a, b] = velaGeo(); this.g = new THREE.Group(); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); const m = new THREE.Mesh(a, this.mat); m.castShadow = true;
    this.funi = new THREE.LineSegments(b, new THREE.LineBasicMaterial({ color: 0x2c2f33 })); this.vela = m; this.g.add(m, this.funi); this.g.visible = false; this.g.rotation.order = 'YXZ'; this.scene.add(this.g); this.sacca = zaino(this.mat);
  }
  // via: h eroe (Walker), con la velocità del velivolo
  lancia(h, vx, vy, vz) {
    this.prepara(); this.on = true; this.stato = 'vola'; this.t = this.ta = 0; this.fase = 0; this.vuole = false; this.open = this.e = this.u = 0; this.roll = this.pit = this.k = this.br = 0; this.giu = -1; this.g.visible = false; this.vx = vx; this.vy = vy; this.vz = vz; if (Math.hypot(vx, vz) > 5) h.a = Math.atan2(vx, vz); this.ha = h.a; this.y0 = h.y; this.da = this.sA = -1; if (this.ali) this.ali.via(); this.cad = 0; this.suolo = 99; this.scossa = 0; this.sulT = 0; this.botta = this.tr = 0; this.albero = false;
    h.ground = false; h.swim = false; h.stun = 0; h.down = 0; h.rise = -1; h.capriola = -1; this.corpo.via(); h.lancio = this.corpo;
  }
  // la maniglia: torna true se adesso si apre. Il doppio colpetto di chi si è appena lanciato non vale; se però si è bassi viene ricordato e si apre appena si può (js/velivoli.js)
  apri() { if (!this.on || this.fase) return false; if (this.t < PARA.attesa) { this.vuole = true; return false; } if (this.ali) this.ali.aperte = false; this.sA = this.suolo; this.fase = 1; this.ta = 0; this.cad = this.y0 - this.y; this.va = Math.hypot(this.vx, this.vy, this.vz); return true; }
  // metri che servono ad aprire e trovarsi appesi, alla velocità di adesso: le funi, poi si frena a circa cinque volte il peso
  serve() { if (this.ali && this.ali.aperte) return 10 + Math.max(0, -this.vy); const v = Math.hypot(this.vx, this.vy, this.vz); return 18 + v * 0.42 + v * v * 0.0048; }
  // w: mondo; ix, iy levetta (iy + = avanti). Torna null, o { v: velocità verso il basso, vo: in piano, acqua, vela } quando si tocca
  step(dt, h, w, ix, iy) {
    this.t += dt; if (this.fase) this.ta += dt; const F = this.fase, R = F ? 3 : 2.6; this.k += (ix - this.k) * Math.min(1, dt * R); this.br += (clamp(-iy, -1, 1) - this.br) * Math.min(1, dt * (F ? 3.2 : 2.2)); const br = this.br, tk = Math.abs(this.k), V = Math.hypot(this.vx, this.vy, this.vz);
    // si gonfia: prima le funi si tendono, poi l'aria riempie i cassoni; piano se si va piano (chi si lancia da basso deve prima prendere velocità)
    if (F === 1) { const p = this.u; if (this.ta > 0.34) this.u = Math.min(1, p + dt * clamp(V / 24, 0.45, 1) / 1.05); if (this.u >= 1) this.fase = 2; }
    const u = this.u, op = this.open = F ? u : 0, e = this.e = op * op * (3 - 2 * op), pl = sst(0.6, 1, u);
    if (!F && this.ali && this.ali.aperte) { this.scossa = 0; this.ali.passo(this, dt, ix, iy, h, w); }   // (gt71) tuta alare aperta: vx, vy, vz e rotta li fa js/tuta.js
    else if (pl < 1) {   // aria sul corpo: la velocità limite è 55 m/s a pancia in giù, 75 di testa, 45 a braccia larghe; in piano ci si sposta poco, di più in picchiata, all'indietro appena
      const L = PARA.vt - (br > 0 ? PARA.frena : PARA.picchia) * br, kd = G / (L * L), n = Math.max(1, Math.ceil(dt * 60)), d = dt / n, ar = sst(6, 30, -this.vy) * (1 - e); this.ha -= this.k * Math.max(ar, e * 1.15) * dt;
      const fw = (br > 0 ? 3.5 - 6 * br : 3.5 - 14 * br) * (1 - e), sn = Math.sin(this.ha), cs = Math.cos(this.ha), lt = this.k * 7 * (1 - e), tx = sn * fw - cs * lt, tz = cs * fw + sn * lt, kv = 0.5 * u * u, am = 70 * sst(0, 0.5, u); let fr = 0;
      for (let i = 0; i < n; i++) {
        const v = Math.hypot(this.vx, this.vy, this.vz) || 1e-3, q = Math.min(1, d * (kd * v + 0.42 * ar)); this.vx += (tx - this.vx) * q; this.vz += (tz - this.vz) * q; this.vy += (-G * (1 - pl) - kd * v * this.vy) * d;
        if (u > 0) { const a = Math.min(am, kv * Math.max(0, v - 4) ** 2), f = Math.max(0, 1 - a * d / v); this.vx *= f; this.vy *= f; this.vz *= f; fr = a; }
      }
      this.scossa = fr / 70;
    } else this.scossa = 0;
    if (F) {   // voluta: avanti lungo la rotta, giù piano; frenando si rallenta, spingendo si picchia un po'
      const fw = br > 0 ? PARA.fwd * (1 - 0.62 * br) : PARA.fwd * (1 - 0.5 * br), sk = br > 0 ? PARA.sink * (1 - 0.5 * br) : PARA.sink * (1 - (0.7 + 0.9 * sst(20, 45, this.suolo)) * br);   // in quota spingendo si scende davvero in fretta; vicino a terra la picchiata si addolcisce da sola
      if (pl >= 1) this.ha -= this.k * 1.15 * dt;
      const q = Math.min(1, dt * 1.9 * pl); this.vx += (Math.sin(this.ha) * fw - this.vx) * q; this.vz += (Math.cos(this.ha) * fw - this.vz) * q; this.vy += (-(sk + tk * 1.3) - this.vy) * q;
    }
    // piccoli passi vicino ai palazzi: il corpo resta fuori dai muri; su un tetto piano si posa, su uno a falde scivola giù. In alto non c'è niente da urtare
    const alto = h.y - Math.max(0, w.groundAt(h.x, h.z)) > 170, v = Math.hypot(this.vx, this.vz, this.vy), n = alto ? 1 : Math.max(1, Math.ceil(v * dt / 0.4)), d = dt / n; let fine = null; const rami = !F && this.ali && this.ali.volo && this.suolo < 16; if (rami) { AL.length = 0; w.nearColliders(h.x, h.z, 5 + v * dt, AL); } const lon = !alto && this.ali && this.ali.volo && manca(w, h.x, h.z);
    for (let i = 0; i < n && !fine; i++) {
      let nx = h.x + this.vx * d, nz = h.z + this.vz * d; if (alto) { h.x = nx; h.z = nz; h.y += this.vy * d; break; } const roof = tetto(w, nx, nz, h.y);
      if (!roof) { const [px, pz] = h.pushOut(nx, nz), l = Math.hypot(px - nx, pz - nz); if (l > 0.002) { const ux = (px - nx) / l, uz = (pz - nz) / l, vn = this.vx * ux + this.vz * uz; if (vn < 0) { if (vn < -11 && this.ali && this.ali.volo) this.sbatte(-vn); this.vx -= ux * vn * 1.3; this.vz -= uz * vn * 1.3; } if (l < 2.5) { nx = px; nz = pz; } if (h.murato(nx, nz) && !h.murato(h.x, h.z)) { nx = h.x; nz = h.z; } } }   // la spinta di un muro non porta dentro quello accanto (come in js/foot.js)
      if (lon && tagliaLontano(w, h.x, h.y + 0.4, h.z, nx + this.vx / (v || 1) * 0.6, h.y + 0.4 + this.vy * d, nz + this.vz / (v || 1) * 0.6)) { this.sbatte(Math.hypot(this.vx, this.vz)); nx = h.x; nz = h.z; this.vx *= -0.2; this.vz *= -0.2; }   // un palazzo non ancora caricato è duro lo stesso
      if (rami) { this.alberi(d, nx, h.y, nz, w); nx = h.x + this.vx * d; nz = h.z + this.vz * d; }
      const x0 = h.x, z0 = h.z, y0 = h.y; h.x = nx; h.z = nz; h.y += this.vy * d; let g = w.surfaceAt(nx, nz, y0 + 1);
      if (roof && roof.y1 > g) {
        if ((roof.yr ?? roof.y1) - roof.y1 < 1.3 || this.vy < -14) { g = roof.y1; if (h.y <= g) posaSuTetto(w, roof); }
        else if (h.y <= roof.y1 + 0.4 && (this.sulT += d) > 5) { g = h.y; posaSuTetto(w, roof, g); }   // chiuso fra palazzi più alti: ci si posa lì, non si resta appesi per sempre
        else if (h.y <= roof.y1 + 0.4) { const [ox, oz] = bordo(nx, nz, roof.r, w, h.y); h.x += ox * 3 * d; h.z += oz * 3 * d; h.y = Math.max(h.y, roof.y1 + 0.4); this.vy = Math.max(this.vy, -1); g = -99; }
      }
      if (g < -1.1) { if (h.y <= -1) fine = this.tocca(true); }
      else if (h.y <= g) { h.y = g; fine = this.tocca(false, w, h); }
      else if (g > y0 + 0.6) { if (this.ali && this.ali.volo) this.sbatte(Math.hypot(this.vx, this.vz) * 0.85); h.x = x0; h.z = z0; this.vx *= -0.2; this.vz *= -0.2; }
      this.suolo = h.y - Math.max(-1, g > -99 ? g : roof ? roof.y1 : 0);
    }
    if (alto) this.suolo = h.y - Math.max(0, w.groundAt(h.x, h.z));
    if (this.da < 0) this.da = this.suolo;
    this.y = h.y; h.a = this.ha; h.vx = this.vx; h.vz = this.vz; h.vy = this.vy; h.speed = 0; h.ground = false; h.airT = 0;
    this.roll += (this.k * (0.42 * e) - this.roll) * Math.min(1, dt * 3); this.pit += ((br > 0 ? -br * 0.28 : -br * 0.2) * e - this.pit) * Math.min(1, dt * 3);
    this.posa(h, e); if (fine) this.arriva(h, w, fine); return fine;
  }
  tocca(acqua, w, h) {
    let v = -this.vy; if (w && this.ali && this.ali.volo && this.u < 0.55) { const q = 1.2, a = (w.surfaceAt(h.x + q, h.z, h.y + 2) - w.surfaceAt(h.x - q, h.z, h.y + 2)) / (2 * q), b = (w.surfaceAt(h.x, h.z + q, h.y + 2) - w.surfaceAt(h.x, h.z - q, h.y + 2)) / (2 * q); if (Math.hypot(a, b) < 2.5) v = Math.max(0, (this.vx * a + this.vz * b - this.vy) / Math.hypot(a, 1, b)); }   // (gt71) con la tuta conta il pendio: radendo una discesa si striscia, contro una salita ci si stampa
    return { v, vo: Math.hypot(this.vx, this.vz), acqua, vela: this.u > 0.55 };
  }
  // (gt71) contro un muro con la velocità della tuta: le ali si chiudono e js/velivoli.js conta il danno
  sbatte(v) { this.ali.aperte = false; this.botta = Math.max(this.botta, v); }
  // (gt71) gli alberi, come per gli aerei (js/volo.js): il tronco è un muro; tra le fronde si perde velocità, si prende qualche botta e le ali si scompongono
  alberi(d, x, y, z, w) {
    for (let i = 0; i < AL.length; i++) {
      const c = AL[i], b = c.b; if (!c.c || !b || b.dead || b.mode !== 'topple') continue; const g = c.y0 ?? (c.y0 = w.groundAt(c.c[0], c.c[1])), H = Math.max(1.5, b.len); if (y > g + H || y + 0.6 < g) continue;
      const dx = x - c.c[0], dz = z - c.c[1], l = Math.hypot(dx, dz) || 1e-3; if (l > H * 0.24 + 0.5) continue; const vn = -(this.vx * dx + this.vz * dz) / l;
      if (l < c.c[2] + 0.4 && y < g + H * 0.8) { if (vn > 0) { if (vn > 6) { this.sbatte(vn); this.albero = true; } this.vx += dx / l * vn * 1.25; this.vz += dz / l * vn * 1.25; } }
      else if (H > 3.5 && y > g + H * 0.3) { const v = Math.hypot(this.vx, this.vy, this.vz), k = Math.exp(-d * 2.6); this.vx *= k; this.vy *= k; this.vz *= k; if (v > 14 && this.t - (this.tr || 0) > 0.35) { this.tr = this.t; this.botta = Math.max(this.botta, 11.6 + v * 0.03); this.ali.fronde(dx * this.vz - dz * this.vx); } }
    }
  }
  // toccato: la vela si sgancia; con la velocità che resta si corre via, si fa la capriola o ci si schianta (lo decide js/velivoli.js)
  arriva(h, w, f) {
    this.on = false; if (this.ali) this.ali.aperte = false; this.cad = this.cad || this.y0 - h.y; this.giu = this.fase ? 0 : -1; h.lancio = null; this.stato = ''; h.vy = 0; const k = Math.min(1, 6.5 / Math.max(0.1, f.vo)); h.vx = this.vx * k; h.vz = this.vz * k; h.speed = f.vo * k; if (!f.acqua) { h.ground = true; h.airT = 0; if (chiuso(h, h.x, h.z)) fuori(h, w); } else { h.swim = true; h.y = -1.28; h.vx *= 0.3; h.vz *= 0.3; }
  }
  // steso dopo l'urto: a pancia in giù dove è caduto, sul pendio che c'è
  schianto(h, w, f) { h.lancio = this.corpo; this.stato = f.acqua ? 'acqua' : 'schianto'; this.ts = this.su = 0; this.corpo.ts = 0; this.urto = Math.hypot(f.v, f.vo); const s = Math.sin(this.ha), c = Math.cos(this.ha), q = (k) => clamp(w.surfaceAt(h.x + s * k, h.z + c * k, h.y + 1) - h.y, -0.8, 0.8); this.pend = f.acqua ? 0 : -Math.atan2(q(0.8) - q(-0.8), 1.6); this.vx = this.vy = this.vz = 0; this.k = this.br = 0; }
  posa(h, e) {
    const g = this.g, s = this.fase ? sst(0.12, 0.36, this.ta) : 0; g.visible = s > 0; if (!g.visible) return; this.funi.visible = true;
    // la vela esce verso dove scappa l'aria (contro la velocità), poi, gonfia, torna sopra la testa. Mentre si gonfia sbatte
    const av = this.vx * Math.sin(this.ha) + this.vz * Math.cos(this.ha), lat = this.vx * Math.cos(this.ha) - this.vz * Math.sin(this.ha), m = 1 - sst(0.35, 1, this.u), gi = Math.max(3, -this.vy), t = this.ta, sb = m * s, osc = Math.sin(this.t * 1.9) * 0.035 * e;
    g.position.set(h.x, h.y + 1.38, h.z); g.rotation.set(this.pit + osc - Math.atan2(av, gi) * m + sb * 0.07 * Math.sin(t * 23), this.ha + sb * 0.25 * Math.sin(t * 9), this.roll + Math.atan2(lat, gi) * m + sb * 0.06 * Math.sin(t * 19 + 1));
    const b = sst(0, 0.55, this.u), a = 0.10 + 0.90 * e + (e > 0.02 && e < 0.98 ? 0.05 * Math.sin(t * 31) * (1 - e) : 0); this.vela.position.set(0, 5.4 * (0.12 + 0.88 * s), 0); this.vela.scale.set(a, 0.45 + 0.55 * b + 0.35 * Math.sin(Math.PI * clamp(this.u, 0, 1)), 0.30 + 0.70 * b); this.funi.position.copy(this.vela.position); this.funi.scale.set(this.vela.scale.x, 0.12 + 0.88 * s, this.vela.scale.z);
  }
  // a terra: la vela si sgonfia dietro e sparisce
  update(dt) {
    if (this.sacca) this.sacca.visible = this.on || !!this.stato; if (!this.on && this.corpo.u) this.corpo.u.x = 0; if (this.on || this.giu < 0 || !this.g) return; this.giu += dt; const k = clamp(this.giu / 1.05, 0, 1), g = this.g; if (this.giu > 5) { g.visible = false; this.giu = -1; return; }
    this.funi.visible = k < 0.4; this.vela.position.y = 5.4 * (1 - k) ** 1.5 + 0.12 - 1.25 * k; this.vela.position.z = -3.4 * k; this.vela.scale.set(1 - 0.35 * k, 1 - 0.86 * k, 1 - 0.1 * k); if (this.giu > 3.6) this.vela.scale.multiplyScalar(Math.max(0.02, (5 - this.giu) / 1.4));
    if (this.funi.visible) { this.funi.position.copy(this.vela.position); this.funi.scale.set(this.vela.scale.x, Math.max(0.05, this.vela.position.y / 5.4), this.vela.scale.z); }   // le funi scendono con la vela
    if (k >= 1) g.rotation.set(0, this.ha, 0); else g.rotation.set(this.pit * (1 - k), this.ha, this.roll * (1 - k));
  }
  // interrompe: teletrasporto (tutto via) o morte (morto: a mezz'aria il corpo resta molle; se è morto dell'urto resta steso com'è)
  // chi muore a mezz'aria: la vela se ne va e il corpo, molle, cade col Walker; toccando terra resta steso. Chiamata a ogni fotogramma da js/velivoli.js
  dopo(dt, h, w, morto) {
    if (this.on || !this.stato) return; this.ts += dt; this.su = morto ? 0 : clamp((1.15 - h.down) / 1.1, 0, 1); if (!(h.down > 0) || (!morto && this.stato === 'molle')) { this.stato = ''; if (h.lancio === this.corpo) h.lancio = null; return; }
    if (this.stato === 'molle') { this.vx = h.vx; this.vy = h.vy; this.vz = h.vz; h.vy = Math.max(-PARA.vt, h.vy); if (h.ground || h.swim) this.schianto(h, w, { v: -this.vy, vo: 0, acqua: h.swim }); }
  }
  via(h, morto) { if (morto && !this.on && this.stato) return; const su = this.on && morto && this.suolo > 1.5; this.on = false; if (this.ali) this.ali.aperte = false; this.giu = -1; if (this.g) { this.g.visible = false; this.funi.visible = true; } if (h) { h.lancio = null; this.stato = ''; if (su) { this.stato = 'molle'; this.ts = 0; this.fase = 0; this.u = this.e = 0; this.corpo.gv = 0; h.lancio = this.corpo; h.down = h.downT = 1.6; } } }
}
const dentro = (x, z, r) => { let k = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const zi = r[i * 2 + 1], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (r[j * 2] - r[i * 2]) * (z - zi) / (zj - zi) + r[i * 2]) k = !k; } return k; };
export function tetto(w, x, z, y) { let b = null; for (const c of w.nearColliders(x, z, 1)) if (c.r && c.y1 !== undefined && c.y1 < y + 1 && (!b || c.y1 > b.y1) && dentro(x, z, c.r)) b = c; return b; }
// caduti in un buco da cui a piedi non si esce (fra quattro pini, nell'intercapedine fra due palazzi): si tocca terra nel posto libero più vicino
const pieno = (h, x, z) => { if (h.murato(x, z)) return true; const p = h.pushOut(x, z); return Math.hypot(p[0] - x, p[1] - z) > 0.06; };
const chiuso = (h, x, z) => { if (h.murato(x, z)) return true; for (let i = 0; i < 12; i++) { const s = Math.sin(i * Math.PI / 6), c = Math.cos(i * Math.PI / 6); let k = 0.35; while (k < 1.5 && !pieno(h, x + s * k, z + c * k)) k += 0.35; if (k > 1.4) return false; } return true; };
function fuori(h, w) { for (let r = 0.5; r < 25; r *= 1.25) for (let i = 0, n = Math.ceil(r * 5 + 6); i < n; i++) { const a = i / n * 2 * Math.PI, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r, y = w.surfaceAt(x, z, h.y + 1); if (Math.abs(y - h.y) < 1.2 && !pieno(h, x, z) && !chiuso(h, x, z)) { h.x = x; h.z = z; h.y = y; return; } } }
// verso il bordo più vicino da cui si scende davvero: non quello appoggiato a un palazzo più alto (lì si restava incastrati)
function bordo(x, z, r, w, y) {
  let b = 1e9, o = [0, 0], b1 = 1e9, o1 = o; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const ax = r[j * 2], az = r[j * 2 + 1], dx = r[i * 2] - ax, dz = r[i * 2 + 1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = ax + dx * t - x, pz = az + dz * t - z, d = Math.hypot(px, pz) || 1e-3; if (d < b1) { b1 = d; o1 = [px / d, pz / d]; } if (d < b && !w.nearColliders(x + px, z + pz, 1).some((c) => c.r && c.r !== r && c.y1 > y - 0.6 && !(c.y0 > y + 2) && dentro(x + px / d * (d + 0.6), z + pz / d * (d + 0.6), c.r))) { b = d; o = [px / d, pz / d]; } }
  return b < 1e9 ? o : o1;
}
// un tetto su cui si è arrivati dall'alto diventa un piano calpestabile (world.tetti, letto da surfaceAt): gli ultimi quattro
export function posaSuTetto(w, c, top = c.y1) { const L = w.tetti || (w.tetti = []), q0 = L.find((q) => q.r === c.r); c.yt = top; if (q0) { q0.top = top; return; } L.push({ r: c.r, top, bb: c.bb || box(c.r), c }); if (L.length > 4) L.shift().c.yt = undefined; }   // yt: a piedi il palazzo finisce lì, anche se i muri attorno sono più alti (Walker.pushOut, gt71)
export function viaTetti(w) { for (const q of w.tetti) q.c.yt = undefined; w.tetti.length = 0; }
const box = (r) => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); } return b; };
