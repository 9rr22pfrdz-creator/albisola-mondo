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
// giro, si ripete il chiaro e scuro del cerchio. geo: ruota centrata nell'origine, o (con ruota) una scocca intera, e si guarda la prima
const QUOTA = 0.38, LISCIA = 0.45, _z = new Float64Array(54);
export function passoMax(geo, ruota = null) {
  if (!geo || !geo.attributes || !geo.attributes.color) return LISCIA;   // ruote fatte di pezzi: poche razze
  const U = geo.userData, n0 = ruota ? 'passoS' : 'passoR'; if (U[n0]) return U[n0];
  const p = geo.attributes.position.array, c = geo.attributes.color.array, I = geo.index && geo.index.array, N = I ? I.length : p.length / 3;
  let X = 0, Y = 0, Z = 0, R = 0; if (ruota) { const i = ruota.findIndex((q, k) => k % 4 === 3 && q); if (i < 0) return LISCIA; X = ruota[i - 3]; Y = ruota[i - 2]; Z = ruota[i - 1]; }
  else for (let i = 1; i < p.length; i += 3) R = Math.max(R, p[i]);
  if (ruota) R = Y / 1000; _z.fill(0); let tot = 0;
  for (let q = 0; q < N; q += 3) {
    const a = I ? I[q] : q, b = I ? I[q + 1] : q + 1, d = I ? I[q + 2] : q + 2; if (ruota && !(ruota[a * 4 + 3] && ruota[a * 4] === X && ruota[a * 4 + 2] === Z)) continue;
    const ay = p[a * 3 + 1] - Y / 1000, az = p[a * 3 + 2] - Z / 1000, by = p[b * 3 + 1] - Y / 1000, bz = p[b * 3 + 2] - Z / 1000, dy = p[d * 3 + 1] - Y / 1000, dz = p[d * 3 + 2] - Z / 1000;
    const w = Math.abs((by - ay) * (dz - az) - (bz - az) * (dy - ay)) * (0.02 + c[a * 3 + 1] + c[b * 3 + 1] + c[d * 3 + 1]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7 - 2 * i; j++) {   // a pezzetti: un disco tutto uguale, che sia fatto di 12 o di 16 spicchi, non ha razze
      const u = (i + (j & 1 ? 2 : 1) / 3) / 4, v = ((j >> 1) + (j & 1 ? 2 : 1) / 3) / 4, y = ay + (by - ay) * u + (dy - ay) * v, z = az + (bz - az) * u + (dz - az) * v, r = Math.hypot(y, z);
      if (r > R * 0.66 || r < R * 0.14) continue;   // la gomma e il mozzo no: sono tondi
      const e = z / r, f = y / r; let x = e, s = f; tot += w;
      for (let k = 1; k < 27; k++) { if (k > 2) { _z[k * 2] += w * x; _z[k * 2 + 1] += w * s; } const q = x * e - s * f; s = s * e + x * f; x = q; }
    }
  }
  let m = 0; const F = (k) => Math.hypot(_z[k * 2], _z[k * 2 + 1]); for (let k = 3; k < 27; k++) m = Math.max(m, F(k));
  let g = 0; if (m > tot * 0.14) for (let k = 3; k < 27 && !g; k++) if (F(k) > m * 0.35) g = k;
  return (U[n0] = g ? Math.min(LISCIA, QUOTA * GIRO / g) : LISCIA);
}

// ---- i vertici delle ruote
// una ruota messa al centro (x, y, z) nei vertici da a a b: si segna in V (quattro numeri per vertice)
export function segnaRuota(V, a, b, x, y, z) { x = Math.round(x * 1000); y = Math.round(y * 1000); z = Math.round(z * 1000); for (let i = a * 4; i < b * 4; i += 4) { V[i] = x; V[i + 1] = y; V[i + 2] = z; V[i + 3] = 1; } }
// l'attributo per il disegno del traffico, dalla geometria che lo tiene da parte (geo.userData.ruota)
export function ruotaAttr(geo) { const U = geo.userData; return U.ruotaA || (U.ruotaA = new THREE.BufferAttribute(U.ruota || new Int16Array(geo.attributes.position.count * 4), 4)); }

// ---- chi si muove
// strada fatta nel verso del muso da prev a qui; chi è stato spostato di peso (rimesso in corsia, chiamato altrove) non ha fatto strada
export function strada(c, prev) { const dx = c.x - prev.x, dz = c.z - prev.z; return dx * dx + dz * dz > 36 ? 0 : dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw); }
// un veicolo del traffico dopo il suo passo: c.ra angolo delle ruote, c.st sterzo. V: veicolo del catalogo, max: passoMax. Se poi prende il suo
// modello, o lo lascia, gli angoli restano questi
export function rotola(c, V, max, dt) {
  const P = V.P, pv = c.prev; if (c.ra === undefined) { c.ra = Math.random() * GIRO; c.st = 0; }
  let d;
  if (c.fly || c.fallen) d = (c.vr || 0) * (1 - Math.min(1, 0.7 * dt));   // per aria, o su un fianco: gira ancora, sempre meno
  else {
    const s = pv ? strada(c, pv) : 0; d = s / P.wr; if (c.ap < -6.6 && !c.free && s > 0) d *= 0.12;   // inchiodata: quasi bloccate
    let y = pv ? c.yaw - pv.yaw : 0; y -= GIRO * Math.round(y / GIRO);
    // sterzo: l'angolo che con questo passo fra gli assi dà la curva fatta. Quasi fermo resta com'è, chi striscia di traverso va a ruote dritte
    const v = Math.abs(s) / Math.max(dt, 1e-3); let a = c.st;
    if (c.free || c.park) a = c.free && v > 0.5 ? 0 : a; else if (v > 0.35) a = clamp(Math.atan((P.L - P.fa - P.ra) * y / s), -0.5, 0.5);
    c.st += (a - c.st) * Math.min(1, dt * 7);
  }
  c.vr = d; c.ra = (c.ra + passoVisto(d, max)) % GIRO;
}
// le ruote di un modello: angolo e sterzo
export function posaRuote(M, ra, st) { for (const w of M.wheels) { if (w.prop) continue; w.spin.rotation.x = ra; if (w.front) w.steer.rotation.y = st * (M.two ? 0.5 : 1); } }
// un veicolo lasciato o smosso (js/main.js, updateLeft): gira di quanto si è spostato
export function rotolaModello(M, V, ds) { if (ds) for (const w of M.wheels) if (!w.prop) w.spin.rotation.x = (w.spin.rotation.x + passoVisto(ds / V.P.wr, passoMax(w.spin.geometry))) % GIRO; }
