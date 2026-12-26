// Autovelox al contrario (gt71): colonnine arancioni a bordo strada che premiano chi ci passa più forte. Non si accetta niente: si passa, scatta un lampo,
// e resta il record di ognuna, nei due versi, con qualunque veicolo a ruote. Tre soglie a testa (tools/sfide/vel.mjs: calcolate con la fisica del gioco su
// un'auto qualunque e sulla Maestrale), un premio la prima volta per ogni stella. Sulla mappa vanno solo quelle già trovate: cercarle è metà del gioco.
// Dati: data/sfide.json, vel: { id, n nome, x, z, y, a verso della strada, s [soglie km/h], w zona, v via }.
import * as THREE from 'three';
const GRANDE = 1.35, TESTA0 = 2.2, TESTA = TESTA0 * GRANDE;   // quanto è più grande del vero (si deve vedere da lontano), a che altezza stanno gli occhi
const PREMI = [100, 250, 500], TROVATE = 1500, TUTTE = 5000;   // ogni stella; tutte trovate; tutte a tre stelle
const VEDI = 420, LEGGE = 13, LARGO = 12.5, MINIMA = 20, POOL = 3, LAMPO = 0.16;   // metri da cui si disegna; metri in cui misura, e di quanto si può passare larghi (il ciglio opposto sì, l'altra carreggiata dell'autostrada no); km/h sotto cui non scatta; quante se ne disegnano insieme; secondi
const euro = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, '.') + ' €', stelle = (n) => (n === 1 ? '1 stella' : n + ' stelle'), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), AX = new THREE.Vector3(), SU = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), VIA = new THREE.Matrix4().makeScale(0, 0, 0);

// ---- il disegno: pezzi con un colore per vertice, uniti
function unisci(L) {
  const p = [], n = [], c = [], k = new THREE.Color(); for (const [g0, col] of L) { const g = g0.index ? g0.toNonIndexed() : g0, A = g.attributes; k.set(col); p.push(...A.position.array); n.push(...A.normal.array); for (let i = 0; i < A.position.count; i++) c.push(k.r, k.g, k.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); return g;
}
const scatola = (w, h, d, y, x = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), tubo = (r, h, y, seg = 14) => new THREE.CylinderGeometry(r, r, h, seg).translate(0, y, 0);
// un palo a strisce e in cima una testa quadrata con due occhi tondi per faccia. Alta tre metri e mezzo: spunta sopra le auto in sosta e si nota da lontano
function forme() {
  const AR = '#ff6200', CH = '#f6f1e6', NE = '#14161b', GI = '#ffd21f';
  const corpo = [[new THREE.SphereGeometry(0.27, 16, 10), '#5c5e63']]; for (let k = 0; k < 6; k++) corpo.push([tubo(0.13, 0.28, 0.24 + k * 0.28), k % 2 ? CH : AR]);
  corpo.push([scatola(0.98, 0.7, 0.42, TESTA0), AR], [scatola(0.84, 0.5, 0.46, TESTA0 + 0.05), NE], [scatola(1.06, 0.06, 0.5, TESTA0 + 0.38), CH], [scatola(0.5, 0.12, 0.3, TESTA0 - 0.4), NE]);
  const luce = [[new THREE.SphereGeometry(0.11, 14, 7, 0, 7, 0, Math.PI / 2).translate(0, TESTA0 + 0.41, 0), GI]];
  for (const s of [1, -1]) for (const x of [-0.2, 0.2]) {
    corpo.push([new THREE.CylinderGeometry(0.16, 0.175, 0.07, 24).rotateX(s * Math.PI / 2).translate(x, TESTA0 + 0.05, s * 0.25), '#cfd3d8'], [new THREE.CircleGeometry(0.135, 24).rotateY(s > 0 ? 0 : Math.PI).translate(x, TESTA0 + 0.05, s * 0.287), '#8fc6ea'], [new THREE.CircleGeometry(0.066, 18).rotateY(s > 0 ? 0 : Math.PI).translate(x, TESTA0 + 0.035, s * 0.29), '#0d1118']);
    luce.push([new THREE.TorusGeometry(0.168, 0.016, 6, 24).translate(x, TESTA0 + 0.05, s * 0.285), GI]);
  }
  for (const s of [1, -1]) luce.push([scatola(0.98, 0.03, 0.03, TESTA0 - 0.33, 0, s * 0.21), GI]);
  return [unisci(corpo), unisci(luce)].map((g) => g.scale(GRANDE, GRANDE, GRANDE));
}

export class Velox {
  static ramo = 'vel'; static base = { rec: {}, stelle: {}, tutte: 0 }; static pronta = true;   // rec: id → km/h; stelle: id → 0-3 già pagate; tutte: 1 le ha trovate tutte, 2 le ha tutte a tre stelle
  constructor(H, D) {
    this.H = H; this.D = (Array.isArray(D) ? D : []).map((q) => ({ q, y: q.y, th: 0, om: 0, dx: 0, dz: 1, max: -1, via: true, conta: false })); this.vicine = []; this.t = 0; this.lampo = 0; this.fase = 0; this.chi = null;
    const [g, l] = forme(), M = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, VIA); H.scene.add(m); return m; };
    this.corpo = M(g, new THREE.MeshLambertMaterial({ vertexColors: true }), POOL); this.corpo.castShadow = true;
    this.luci = M(l, this.mL = new THREE.MeshBasicMaterial({ vertexColors: true }), POOL);
    this.spie = M(new THREE.SphereGeometry(0.058, 8, 6), new THREE.MeshBasicMaterial(), POOL * 6);   // tre lucine per faccia: le stelle prese
    for (let i = 0; i < POOL * 6; i++) this.spie.setColorAt(i, C.set('#000'));
    // aloni e lampo: macchie morbide rivolte alla camera, che si sommano a quello che c'è dietro
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,255,255,.62)'); r.addColorStop(0.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64);
    this.aloni = M(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), POOL + 1); this.aloni.renderOrder = 3; for (let i = 0; i <= POOL; i++) this.aloni.setColorAt(i, C.set('#000'));
  }
  // il ramo salvato, anche da una partita rovinata
  get R() { return this.r; }
  set R(r) { for (const k of ['rec', 'stelle']) if (!r[k] || typeof r[k] !== 'object' || Array.isArray(r[k])) r[k] = {}; r.tutte = +r.tutte || 0; this.r = r; }
  // le più vicine da disegnare, quattro volte al secondo: solo se il loro pezzo di mondo c'è
  cerca(S) {
    const V = this.vicine, w = this.H.world; V.length = 0;
    for (const o of this.D) { o.d = Math.hypot(o.q.x - S.x, o.q.z - S.z); if (o.d < VEDI && w.tileAt(o.q.x, o.q.z)) { o.y = w.surfaceAt(o.q.x, o.q.z, o.q.y + 1); V.push(o); } else o.max = -1; }
    if (V.length > 1) V.sort((a, b) => a.d - b.d); if (V.length > POOL) V.length = POOL; const si = V.length > 0; if (si !== this.corpo.visible) this.corpo.visible = this.luci.visible = this.spie.visible = this.aloni.visible = si; if (si) this.disegna();
  }
  disegna() {
    const V = this.vicine; let n = 0;
    for (let i = 0; i < POOL; i++) {
      const o = V[i]; if (!o) break;
      Q.setFromAxisAngle(SU, o.q.a); if (o.th) Q.premultiply(Q2.setFromAxisAngle(AX.set(o.dz, 0, -o.dx), o.th)); M4.compose(P.set(o.q.x, o.y, o.q.z), Q, S1); this.corpo.setMatrixAt(i, M4); this.luci.setMatrixAt(i, M4);
      const st = this.R.stelle[o.q.id] || 0; for (let k = 0; k < 6; k++) { const s = k < 3 ? 1 : -1; P.set((k % 3 - 1) * 0.15 * s, TESTA0 - 0.26, s * 0.215).multiplyScalar(GRANDE).applyQuaternion(Q); M4.makeTranslation(o.q.x + P.x, o.y + P.y, o.q.z + P.z); this.spie.setMatrixAt(n, M4); this.spie.setColorAt(n++, C.set(k % 3 < st ? '#ffd21f' : '#3a3d45')); }
    }
    this.corpo.count = this.luci.count = V.length; this.spie.count = n;
    this.corpo.instanceMatrix.needsUpdate = this.luci.instanceMatrix.needsUpdate = this.spie.instanceMatrix.needsUpdate = this.spie.instanceColor.needsUpdate = true;
  }
  update(dt, S) {
    if ((this.t -= dt) <= 0) { this.t = 0.25; this.cerca(S); } const V = this.vicine; if (!V.length) return;
    let mosse = false; const car = this.H.car, guida = S.mode === 'car' && !S.dead && !S.veh.dead && !S.veh.sea && !S.veh.volo && !S.salto;
    for (const o of V) {
      const dx = o.q.x - S.x, dz = o.q.z - S.z, d = o.d = Math.hypot(dx, dz), pari = Math.abs(S.y - o.y) < 3;
      if (guida && pari && o.via && d < LEGGE + S.speed * 0.12 && car.kmh > MINIMA && dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw) > 0 && Math.abs(dx * Math.cos(S.yaw) - dz * Math.sin(S.yaw)) < LARGO) { o.via = false; o.conta = true; this.scatta(o); }   // il lampo un attimo prima, che chi corre lo veda
      if (guida && pari && d < LEGGE) { const v = car.kmh; if (o.conta && v > MINIMA && v > o.max) o.max = v; }
      else { if (o.max >= 0) { if (guida) this.passato(o, Math.floor(o.max)); o.max = -1; o.conta = false; } if (d > 30) { o.via = true; o.conta = false; } }
      if (d < 4 && pari) this.tocca(o, S, dx, dz, dt);
      if (o.th || o.om) { o.om += (-120 * o.th - 5 * o.om) * dt; o.th += o.om * dt; if (Math.abs(o.th) > 1.45) { o.th = Math.sign(o.th) * 1.45; o.om *= -0.2; } if (Math.abs(o.th) + Math.abs(o.om) * 0.1 < 0.004) o.th = o.om = 0; mosse = true; }
    }
    if (mosse) this.disegna(); this.brilla(dt);
  }
  // è montata su una molla: chi la prende la piega, e lei torna su. Chi è a piedi le gira attorno
  tocca(o, S, dx, dz, dt) {
    const s = Math.sin(S.yaw), c = Math.cos(S.yaw);
    if (S.mode !== 'car') { const h = this.H.hero, d = Math.hypot(dx, dz); if (!S.aria && !S.dead && d < 0.55 && d > 0.01) { h.x -= dx / d * (0.55 - d); h.z -= dz / d * (0.55 - d); } return; }
    const X = this.H.car, a = dx * s + dz * c, b = dx * c - dz * s; if (Math.abs(a) > X.S.L / 2 + 0.2 || Math.abs(b) > X.S.W / 2 + 0.2 || S.aria) return;
    const v = X.speed; if (o.th < 0.5) { if (v > 2) this.H.audio.thud(Math.min(1.2, 0.3 + v * 0.03)); const g = Math.sign(X.u) || 1, l = Math.abs(b) > 0.3 ? Math.sign(b) * 0.4 : 0, n = Math.hypot(1, l); o.dx = (s * g + c * l) / n; o.dz = (c * g - s * l) / n; }
    o.th = Math.max(o.th, Math.min(1.4, 0.5 + v * 0.06)); o.om = Math.max(0, o.om);
  }
  scatta(o) { this.lampo = LAMPO; this.chi = o; this.H.audio.scatto(); }
  // un alone in cima: di notte resta acceso, di giorno dà un guizzo ogni secondo e mezzo; da lontano cresce, ed è quello che si nota. Sta un passo verso la camera, se no
  // la testa se lo mangia. Il lampo è bianco e dura un attimo
  alone(i, o, h, g, col, k) {
    const c = this.H.camera, a = Math.sin(o.th) * h; P.set(o.q.x + o.dx * a, o.y + h * Math.cos(o.th), o.q.z + o.dz * a); AX.copy(c.position).sub(P); P.addScaledVector(AX, Math.min(0.5, 0.8 / Math.max(1, AX.length())));
    M4.compose(P, c.quaternion, AX.set(g, g, g)); this.aloni.setMatrixAt(i, M4); this.aloni.setColorAt(i, C.set(col).multiplyScalar(k));
  }
  brilla(dt) {
    const A = this.aloni, notte = this.H.DN.lamps, V = this.vicine; if (this.lampo > 0) this.lampo -= dt; const L = this.lampo > 0 ? this.lampo / LAMPO : 0; this.fase = (this.fase + dt) % 1.5; const g0 = Math.max(0, 1 - this.fase / 0.4);
    for (let i = 0; i < POOL; i++) { const o = V[i], k = o ? Math.max(notte * 0.6, g0) * Math.min(1, 0.25 + o.d / 40) : 0; if (k < 0.01) A.setMatrixAt(i, VIA); else this.alone(i, o, TESTA + 0.58, 1.5 + Math.min(6, o.d * 0.035), '#ff9d0a', k * 1.3); }
    if (L && this.chi) this.alone(POOL, this.chi, TESTA, 6.5, '#fff6dc', 1.8 * L); else A.setMatrixAt(POOL, VIA);
    A.instanceMatrix.needsUpdate = A.instanceColor.needsUpdate = true;
  }
  // il conto di un passaggio: record, stelle nuove, premi. Una riga sola, di lato
  passato(o, v) {
    const { id, n, s } = o.q, R = this.R, H = this.H, prima = R.rec[id], nuova = prima === undefined, rec = nuova || v > prima, k = s.filter((x) => v >= x).length, gia = R.stelle[id] || 0; let soldi = 0;
    if (rec) R.rec[id] = v; for (let i = gia; i < k; i++) soldi += PREMI[i]; if (k > gia) R.stelle[id] = k;
    let t = `${v} km/h`; if (soldi) t += ` · ${stelle(k)} · + ${euro(soldi)}`; else if (rec && !nuova) t += ' · record'; else if (!nuova) t += ` · record ${prima}`;
    const su = s[Math.max(k, gia)]; if (su && !soldi) t += ` · ${Math.max(k, gia) + 1}ª stella a ${su}`; if (nuova) t = `${n}: ${t}`;
    const q = this.conta(); if (q.trovate === this.D.length && !(R.tutte & 1)) { R.tutte |= 1; soldi += TROVATE; t = `Autovelox trovati tutti! + ${euro(TROVATE)}`; } if (q.piene === this.D.length && !(R.tutte & 2)) { R.tutte |= 2; soldi += TUTTE; t = `Tre stelle a tutti gli autovelox! + ${euro(TUTTE)}`; }
    if (soldi) { H.money(soldi); H.audio.cash(); } H.flash(t); if (k > gia) this.disegna();
    if (nuova) H.help.tip('velox', `Autovelox al contrario: più forte ci passi davanti e meglio è, da una parte o dall'altra. Tre soglie, tre stelle, un premio per ognuna. In giro ce ne sono ${this.D.length}: quelli che trovi finiscono sulla mappa.`, 10);
  }
  conta() { let trovate = 0, st = 0, piene = 0; for (const { q } of this.D) { if (this.R.rec[q.id] !== undefined) trovate++; const k = this.R.stelle[q.id] || 0; st += k; if (k > 2) piene++; } return { trovate, st, piene }; }
  // ---- mappa e menu
  poi() { return this.D.filter((o) => this.R.rec[o.q.id] !== undefined).map(({ q }) => ({ k: 'velox', x: q.x, z: q.z, n: q.n, t: 'Autovelox al contrario', id: q.id })); }
  info(p) {
    const q = this.D.find((o) => o.q.id === p.id).q, r = this.R.rec[q.id], k = this.R.stelle[q.id] || 0;
    return ['Passaci davanti più forte che puoi, da una parte o dall\'altra: conta la velocità accanto alla colonnina.', `Il tuo record: ${r} km/h, ${k ? stelle(k) + ' su 3' : 'ancora senza stelle'}.`, `Stelle a ${q.s[0]}, ${q.s[1]} e ${q.s[2]} km/h.${k < 3 ? ` La prossima vale ${euro(PREMI[k])}.` : ''}`];
  }
  pagina() {
    const q = this.conta(), tot = this.D.length, righe = [], nuove = []; for (const { q: o } of this.D) { const r = this.R.rec[o.id], k = this.R.stelle[o.id] || 0; if (r === undefined) nuove.push(o.w); else righe.push([o.n, `${r} km/h · ${k} su 3`, k > 2]); }
    return { t: 'Autovelox', ico: 'velox', n: q.trovate, tot, cosa: 'Trovati', d: `Colonnine arancioni a bordo strada: passaci davanti più forte che puoi. Stelle: ${q.st} su ${tot * 3}.`, righe: nuove.length ? righe.concat([['Da trovare in zona: ' + [...new Set(nuove)].join(', ') + '.', '', false]]) : righe };
  }
}
