// Ruote di chi si muove senza che lo guidi io (gt66): traffico, auto smosse, lasciate andare o ammaccate. Una regola sola per tutti: la
// ruota gira della strada fatta davvero diviso il suo raggio, davanti sterza di quanto vuole la curva che il veicolo sta facendo.
// Nel traffico le ruote sono un pezzo solo con la scocca (un disegno per tipo di veicolo): ogni vertice sa di che ruota è (attributo
// ruota: centro in millimetri e un 1; zero per tutto il resto) e lo shader lo gira (js/models.js, carMaterial). Il centro sta alto quanto
// il raggio, davanti è z > 0. Chi sta in sosta usa le stesse geometrie senza quell'attributo: per lui non cambia niente.
import * as THREE from 'three';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), GIRO = Math.PI * 2;

// ---- quello che si vede di una ruota veloce
// Un fotogramma dura un sessantesimo di secondo: se intanto la ruota fa più di mezza razza, l'occhio la vede ferma o all'indietro. Il passo
// mostrato è quello vero finché è piccolo, poi cresce sempre meno e non arriva mai a max: chi va forte ha le razze che scorrono in avanti
export function passoVisto(d, max) {
  const a = Math.abs(d), s = max * 0.6; if (a <= s) return d;
  return Math.sign(d) * (s + (max - s) * (1 - Math.exp((s - a) / (max - s))));
}
// il passo più lungo di una ruota: una frazione della distanza fra una razza e l'altra. Le razze si contano dal disegno: quante volte, in un
// giro, si ripete il chiaro e scuro del cerchio. V: vertici delle ruote (segnaRuota), e si guarda la prima; senza, geo è una ruota sola centrata
// nell'origine. 0: liscia, girando non si vede niente
const QUOTA = 0.38, LISCIA = 0.45, _z = new Float64Array(42), raggio = (p) => { let R = 0; for (let i = 1; i < p.length; i += 3) R = Math.max(R, p[i]); return R; };
// min: quanto deve spiccare il disegno per contare
function razze(geo, V, min, c = geo.attributes.color.array) {
  const p = geo.attributes.position.array, I = geo.index && geo.index.array, N = I ? I.length : p.length / 3; let q0 = 0; if (V) { while (q0 < V.length && !V[q0 + 3]) q0 += 4; if (q0 >= V.length) return 0; }
  const X = V ? V[q0] : 0, Y = V ? V[q0 + 1] / 1000 : 0, Z = V ? V[q0 + 2] / 1000 : 0, R = V ? Y : raggio(p); _z.fill(0); let tot = 0;
  for (let q = 0; q < N; q += 3) {
    const a = I ? I[q] : q, b = I ? I[q + 1] : q + 1, d = I ? I[q + 2] : q + 2; if (V && !(V[a * 4 + 3] && V[a * 4] === X && V[a * 4 + 2] === V[q0 + 2])) continue;
    const ay = p[a * 3 + 1] - Y, az = p[a * 3 + 2] - Z, by = p[b * 3 + 1] - Y - ay, bz = p[b * 3 + 2] - Z - az, dy = p[d * 3 + 1] - Y - ay, dz = p[d * 3 + 2] - Z - az;
    const w = Math.abs(by * dz - bz * dy) * (0.02 + c[a * 3 + 1] + c[b * 3 + 1] + c[d * 3 + 1]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7 - 2 * i; j++) {   // a pezzetti: un disco tutto uguale, che sia fatto di 12 o di 16 spicchi, non ha razze
      const e = j & 1 ? 2 / 3 : 1 / 3, u = (i + e) / 4, v = ((j >> 1) + e) / 4, y = ay + by * u + dy * v, z = az + bz * u + dz * v, r = Math.hypot(y, z);
      if (r > R * 0.66 || r < R * 0.14) continue;   // la gomma e il mozzo no: sono tondi
      const co = z / r, si = y / r; let x = co, s = si; tot += w;
      for (let k = 1; k < 21; k++) { if (k > 2) { _z[k * 2] += w * x; _z[k * 2 + 1] += w * s; } const t = x * co - s * si; s = s * co + x * si; x = t; }
    }
  }
  const F = (k) => Math.hypot(_z[k * 2], _z[k * 2 + 1]); let m = 0; for (let k = 3; k < 21; k++) m = Math.max(m, F(k));
  if (m > tot * min) for (let k = 3; k < 21; k++) if (F(k) > m * 0.65) return k;
  return 0;
}
const SPICCA = 0.12, passoDi = (n) => (n ? Math.min(LISCIA, QUOTA * GIRO / n) : LISCIA);
export function passoMax(geo) { if (!geo || !geo.attributes || !geo.attributes.color) return LISCIA; const U = geo.userData; return U.passo || (U.passo = passoDi(razze(geo, null, 0.02))); }   // ruote fatte di pezzi: poche razze

// ---- i vertici delle ruote
// una ruota messa al centro (x, y, z) nei vertici da a a b: si segna in V (quattro numeri per vertice)
export function segnaRuota(V, a, b, x, y, z) { x = Math.round(x * 1000); y = Math.round(y * 1000); z = Math.round(z * 1000); for (let i = a * 4; i < b * 4; i += 4) { V[i] = x; V[i + 1] = y; V[i + 2] = z; V[i + 3] = 1; } }
// Una coppa liscia o un disco tutto uguale (autobus, furgoni, scooter) gira e non si vede: nel traffico i suoi spicchi si fanno, uno sì e uno
// no, più scuri verso il bordo (più chiari se il disco è scuro). Stessi triangoli, solo il colore; chi sta in sosta o si guida resta com'è
function petali(geo, V) {
  const p = geo.attributes.position.array, c0 = geo.attributes.color.array, c = c0.slice(), R = V ? 0 : raggio(p);
  for (let i = 0; i < p.length / 3; i += 3) {
    if (V && !V[i * 4 + 3]) continue; const Y = V ? V[i * 4 + 1] / 1000 : 0, Z = V ? V[i * 4 + 2] / 1000 : 0, r = V ? Y : R; let m = -1, D = 9;
    for (let k = 0; k < 3; k++) { const d = Math.hypot(p[(i + k) * 3 + 1] - Y, p[(i + k) * 3 + 2] - Z); if (d < 0.004) m = k; else D = Math.min(D, d); }
    if (m < 0 || D < r * 0.3 || D > r * 0.8 || Math.abs(p[i * 3] - p[i * 3 + 3]) + Math.abs(p[i * 3] - p[i * 3 + 6]) > 0.004) continue;   // solo gli spicchi di un disco
    const a = (i + (m + 1) % 3) * 3, b = (i + (m + 2) % 3) * 3, n = Math.round(Math.PI / Math.asin(Math.min(1, Math.hypot(p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]) / 2 / D)));   // n: quanti spicchi ha il disco
    if (Math.floor((Math.atan2(p[a + 2] + p[b + 2] - 2 * Z, p[a + 1] + p[b + 1] - 2 * Y) / GIRO + 1) * n + 1e-3) % 2) continue;
    const q = c0[a + 1] > 0.2 ? 0.22 : 3.2; for (const v of [a, b]) for (let k = 0; k < 3; k++) c[v + k] = Math.min(0.5, c0[v + k] * q);
  }
  return c;
}
// quello che serve al disegno del traffico, dalla geometria di un veicolo intero: { ruota, color: attributi, passo }
export function perTraffico(geo) {
  const U = geo.userData; if (U.traffico) return U.traffico; const V = U.ruota || new Int16Array(geo.attributes.position.count * 4);
  let c, color = geo.attributes.color; if (U.ruota && !geo.index && !razze(geo, V, SPICCA)) { c = petali(geo, V); color = new THREE.BufferAttribute(c, 3); }
  const n = U.ruota ? razze(geo, V, 0.02, c) : 0;
  return (U.traffico = { ruota: new THREE.BufferAttribute(V, 4), color, passo: passoDi(n) });
}
// lo stesso, per le ruote staccate di un veicolo del traffico che prende il suo modello
function ruotaTraffico(geo) {
  if (!geo || !geo.attributes || !geo.attributes.color || geo.index) return geo; const U = geo.userData; if (U.traffico) return U.traffico; U.traffico = geo;
  if (!razze(geo, null, SPICCA)) { const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setAttribute('color', new THREE.BufferAttribute(petali(geo), 3)); g.computeBoundingSphere(); g.userData.traffico = g; U.traffico = g; }
  return U.traffico;
}
export function vestiRuote(M) { for (const w of M.wheels) if (!w.prop && w.spin.geometry) w.spin.geometry = ruotaTraffico(w.spin.geometry); }

// ---- chi si muove
// strada fatta nel verso del muso da prev a qui; chi è stato spostato di peso (rimesso in corsia, chiamato altrove) non ha fatto strada
export function strada(c, prev) { const dx = c.x - prev.x, dz = c.z - prev.z; return dx * dx + dz * dz > 36 ? 0 : dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw); }
// un veicolo del traffico dopo il suo passo: c.ra angolo delle ruote, c.st sterzo. V: veicolo del catalogo, max: il passo più lungo (perTraffico). Se poi prende il suo
// modello, o lo lascia, gli angoli restano questi
export function rotola(c, V, max, dt) {
  const P = V.P, pv = c.prev; if (c.ra === undefined) { c.ra = Math.random() * GIRO; c.st = 0; }
  let d;
  if (c.fly || c.fallen || c.rib) d = (c.vr || 0) * (1 - Math.min(1, 0.7 * dt));   // per aria, o su un fianco: gira ancora, sempre meno
  else {
    const s = pv ? strada(c, pv) : 0; d = s / P.wr; if (c.ap < -6.6 && !c.free && s > 0) d *= 0.12;   // inchiodata: quasi bloccate
    let y = pv ? c.yaw - pv.yaw : 0; y -= GIRO * Math.round(y / GIRO);
    // sterzo: l'angolo che con questo passo fra gli assi dà la curva fatta. Quasi fermo resta com'è, chi striscia di traverso va a ruote dritte
    if (c.gs !== undefined && !c.free && !c.man && !c.park) c.st = clamp(-c.gs, -0.6, 0.6); else {   // (gt72) nel traffico lo sterzo è quello con cui sta guidando
    const v = Math.abs(s) / Math.max(dt, 1e-3); let a = c.st;
    if (c.free || c.park) a = c.free && v > 0.5 ? 0 : a; else if (v > 0.35) a = clamp(Math.atan((P.L - P.fa - P.ra) * y / s), -0.5, 0.5);
    c.st += clamp((a - c.st) * Math.min(1, dt * 7), -1.8 * dt, 1.8 * dt); }   // il volante non scatta
  }
  c.vr = d; c.ra = (c.ra + passoVisto(d, max)) % GIRO;
}
// le ruote di un modello: angolo e sterzo
export function posaRuote(M, ra, st) { for (const w of M.wheels) { if (w.prop) continue; w.spin.rotation.x = ra; if (w.front) w.steer.rotation.y = st * (M.two ? 0.5 : 1); } }
// un veicolo lasciato o smosso (js/main.js, updateLeft): gira di quanto si è spostato
export function rotolaModello(M, V, ds) { if (ds) for (const w of M.wheels) if (!w.prop) w.spin.rotation.x = (w.spin.rotation.x + passoVisto(ds / V.P.wr, passoMax(w.spin.geometry))) % GIRO; }
