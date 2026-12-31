// Abitacoli dei veicoli chiusi (gt56): sedili coi poggiatesta, cruscotto, volante, tappeto, divano dietro, cappelliera, paratia
// dei furgoni, file di sedili di pulmini e corriere, nelle misure di ogni forma. Finiscono dentro la geometria della scocca (tipo 8
// dell'attributo pm, js/models.js): si vedono attraverso i vetri senza costare chiamate in più. Qui sta anche dove siede chi guida.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lin = (hex) => new THREE.Color(hex);
const BUST = 0.92;   // dall'anca alla cima dei capelli, col busto dritto
// posto di guida di una forma P (js/vehicles.js, SHAPES): x di lato (+x lato guida), z dell'anca, h altezza dell'anca, zb/zf vano
// della portiera, rec quanto è sdraiato lo schienale (nelle auto basse ci si sdraia, se no la testa esce dal tetto), roof tetto utile, piedi quanto possono andare avanti le caviglie (dall'anca)
export function seatFit(P) {
  if (P.fit) return P.fit;
  const F = P.F ?? P.L / 2, R = P.R ?? -F;
  const zb = P.bz ?? F - (P.dB + (P.L - P.eC - P.dB) * (P.van ? (P.bus ? 0.06 : 0.2) : P.bed ? 0.9 : 0.42)), zf = P.zf ?? F - P.dA - 0.12;
  const h = clamp(Math.min(P.hb - 0.42, P.hr - 0.98), P.y0 + 0.13, 1.6), room = P.hr - 0.05 - h;
  const rec = clamp(Math.acos(clamp(room / BUST, 0.7, 1)), 0.1, 0.62);
  return (P.fit = { x: P.W * (P.bus ? 0.62 : 0.45), z: zb + 0.3 * (zf - zb), h, zb, zf, rec, F, R, roof: P.hr, piedi: P.sola ? 0.7 * (zf - zb) - 0.22 : 9 });   // sola: davanti alla portiera c'è il vano della ruota, i piedi stanno sotto il sedile
}
// volante: centro e raggio (sistema del veicolo); lo impugnano le mani di chi guida
export function wheelAt(P) {
  const S = seatFit(P), yd = dashY(P);
  return { x: S.x, y: Math.min(yd + (P.bus ? 0.1 : 0), S.h + 0.42 - 0.2 * Math.max(0, Math.sin(S.rec) - 0.1)), z: Math.min(S.zf - 0.3, S.z + Math.max(0.3, 0.56 - 0.6 * Math.sin(S.rec))), r: P.bus || P.cargo ? 0.23 : 0.175, tilt: P.bus || P.cargo ? 0.85 : P.van ? 0.6 : 0.42 };   // tilt: quanto la corona è coricata, la cima più lontana da chi guida (gt89: era al contrario, col piantone che le entrava di traverso)
}
// (gt89) pomello della leva del cambio e specchio in cima al parabrezza (null: furgoni, camion e corriere hanno solo quelli di fuori)
export function levaAt(P) { const S = seatFit(P), alto = P.van || P.bus || P.cargo; return { x: alto ? S.x - 0.4 : Math.max(0, S.x - 0.42), y: S.h + (alto ? 0.3 : 0.2), z: S.z + (alto ? 0.5 : 0.4), l: alto ? 0.3 : 0.2 }; }
export function specchioAt(P) {
  if (P.van || P.panel || P.bus || P.cargo) return null; const S = seatFit(P), z0 = S.F - P.dB, z = Math.max(z0 + 0.12, S.z + 0.56), t = clamp((z + 0.07 - z0) / (P.dB - P.dA), 0, 0.6), yc = P.hc ?? P.hb;
  return { x: 0, y: Math.max(P.hr + (yc - P.hr) * t - 0.045, S.h + 0.66), z };   // attaccato al vetro, mezzo metro davanti agli occhi
}
const dashY = (P) => Math.min(P.hb - 0.04, (P.hc ?? Math.max(P.hh + 0.04, P.hb - 0.035)) - 0.03, P.hr - 0.3);

// colori degli interni (gt64): antracite, come quasi tutte; una su cinque ha i sedili grigi o cuoio [sedili, cruscotto e fianchi, fondo]
const TONES = [['#25272b', '#1b1c1f', '#131416'], ['#2c2d30', '#1e1f22', '#141517'], ['#6b665d', '#2a2826', '#181716'], ['#2a2c33', '#1c1e22', '#131417'], ['#303236', '#212226', '#151618']];
// geometria (posizioni, normali, colori) dell'abitacolo; tone sceglie i colori
const DONE = new Map();
export function cabinGeo(P, tone = 0) {
  const key = P.k_ || (P.k_ = Symbol('forma')), D = DONE.get(key); if (D && D[tone]) return D[tone];
  const S = seatFit(P), W = P.W * 0.92, F = S.F, R = S.R, parts = [], [SEAT, DARK, TRIM] = TONES[tone % TONES.length].map(lin), RIM = lin('#141517'), GAUGE = lin('#9fb6c4');
  // scatola con la faccia di sopra ristretta (kx, kz): bw larghezza, h altezza, d profondità, base in y = 0; poi inclinata di rx e spostata
  const box = (w, h, d, x, y, z, col, rx = 0, kx = 1, kz = 1) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position; g.translate(0, h / 2, 0);
    if (kx !== 1 || kz !== 1) { for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.5) p.setXYZ(i, p.getX(i) * kx, p.getY(i), p.getZ(i) * kz); }
    if (rx) g.rotateX(rx); g.translate(x, y, z); g.computeVertexNormals(); parts.push([g, col]);
  };
  const seat = (x, y, z, w, rec, col = SEAT, head = true) => {   // anca in (x, y, z): cuscino, schienale, poggiatesta
    const s = Math.sin(rec), c = Math.cos(rec), H = 0.56;
    const b = Math.max(y - 0.17, P.y0 + 0.03); box(w, y - 0.04 - b, 0.5, x, b, z + 0.04, col, -0.08, 0.94, 0.96);   // nelle auto basse più sottile: non spunta sotto la scocca (gt60)
    box(w, H, 0.12, x, y - 0.1, z - 0.2, col, -rec, 0.8, 0.75);
    if (head) box(Math.min(0.26, w * 0.6), 0.17, 0.09, x, y - 0.1 + (H + 0.03) * c, z - 0.2 - (H + 0.03) * s, col, -rec, 0.86, 0.9);
  };
  const yd = dashY(P), yf = Math.max(P.y0 + 0.1, S.h - 0.3), Wh = wheelAt(P);
  // fino a dove arriva l'abitacolo dietro e cosa c'è: paratia (furgoni), parete della cabina (cassoni), cappelliera o ripiano
  const zBack = S.z - 0.2 - 0.6 * Math.sin(S.rec) - 0.1, zEnd = P.bed ? R + P.eC + 0.03 : R + ((P.eC ?? 0.4) + (P.eD ?? 0.2)) / 2;
  const wall = P.panel || P.bed && !P.doppia, zr = wall ? Math.max(zEnd, Math.min(zBack, S.zb - (P.panel ? 0.04 : 0))) : zEnd, bench = !wall && !P.bus && zBack - zr > 0.62 && P.hr > 1.25 && P.eC < 1.8;
  box(W * 2, 0.05, S.zf + 0.24 - zr, 0, yf - 0.05, (S.zf + 0.24 + zr) / 2, TRIM);                                   // tappeto
  box(W * 2, yd - yf - 0.02, 0.05, 0, yf, S.zf + 0.2, TRIM);                                                        // paratia del motore
  box(W * 1.98, 0.17, 0.44, 0, yd - 0.17, S.zf - 0.0, DARK, 0, 1, 0.8);                                             // cruscotto
  const s0 = parts.length;
  box(0.4, 0.075, 0.18, S.x, yd - 0.02, Math.max(Wh.z + 0.13, S.zf - 0.2), DARK, 0, 0.8, 0.6);                      // palpebra degli strumenti
  box(0.3, 0.05, 0.012, S.x, yd - 0.05, S.zf - 0.226, GAUGE);                                                       // strumenti
  if (!P.bus) { box(0.24, 0.15, 0.03, 0, yd - 0.1, S.zf - 0.2, RIM, -0.15); box(0.2, S.h - yf + 0.02, 0.8, 0, yf, S.zf - 0.55, DARK, 0, 0.8, 0.9); }   // schermo e tunnel centrale
  const r0 = parts.length;   // strumenti (s0) e volante (r0): in prima persona li disegna js/abitacolo.js, che si muovono
  { const t = new THREE.TorusGeometry(Wh.r, 0.017, 5, 16).toNonIndexed().rotateX(Wh.tilt).translate(Wh.x, Wh.y, Wh.z); t.computeVertexNormals(); parts.push([t, RIM]); }
  let r1 = 0; { const g = new THREE.BoxGeometry(Wh.r * 1.9, 0.06, 0.02).toNonIndexed().rotateX(Wh.tilt).translate(Wh.x, Wh.y, Wh.z); g.computeVertexNormals(); parts.push([g, RIM]); r1 = parts.length;
    const L = Math.max(0.12, S.zf - Wh.z - 0.05), a = new THREE.BoxGeometry(0.06, 0.06, L).toNonIndexed().translate(0, 0, L / 2).rotateX(0.35).translate(Wh.x, Wh.y - 0.01, Wh.z); a.computeVertexNormals(); parts.push([a, RIM]); }
  const sw = clamp(P.W * 0.56, 0.4, 0.52);
  seat(S.x, S.h, S.z, sw, S.rec);
  if (P.bus) {   // corriera: due file di coppie di sedili col corridoio in mezzo, su un pavimento rialzato
    const y0 = P.y0 + 0.5, hs = Math.max(P.hb - 0.12, y0 + 0.42), z0 = S.zb - 0.7;
    box(W * 2, 0.06, z0 + 0.35 - (R + 0.15), 0, y0 - 0.06, (z0 + 0.35 + R + 0.15) / 2, TRIM); box(W * 0.7, P.hb - yf + 0.05, 0.05, W * 0.6, yf, S.zb - 0.12, DARK);
    for (let z = z0 - 0.1; z > R + 0.7; z -= 0.92) for (const x of [0.62, -0.62]) { box(W * 0.74, 0.16, 0.46, x * P.W, hs - 0.18, z, SEAT); box(W * 0.74, 0.68, 0.11, x * P.W, hs - 0.08, z - 0.25, SEAT, -0.2, 0.94, 0.8); }
  } else {
    seat(-S.x, S.h, S.z, sw, S.rec);
    if (wall) box(W * 1.96, P.hr - 0.1 - yf, 0.04, 0, yf, zr, P.panel ? DARK : TRIM, 0, (P.tw || 0.72) * 0.98 / 0.92, 1);   // paratia fino al tetto
    else if (P.van) { let k = 0; for (let z = S.z - 0.95; z > zr + 0.45; z -= 0.9, k++) { box(W * 1.5, 0.13, 0.48, 0, S.h - 0.19, z, SEAT); box(W * 1.5, 0.56, 0.11, 0, S.h - 0.1, z - 0.24, SEAT, -0.16, 0.96, 0.8); for (const x of [0.5, 0, -0.5]) box(0.24, 0.15, 0.08, x * P.W, S.h + 0.47, z - 0.34, SEAT, -0.16); } }
    else if (bench) {
      const zq = clamp(zBack - 0.45, zr + 0.42, zBack - 0.3), hq = Math.min(S.h + 0.02, P.hr - 0.98);
      box(W * 1.7, 0.13, 0.48, 0, hq - 0.17, zq, SEAT, -0.08, 0.97, 0.96); box(W * 1.7, 0.54, 0.12, 0, hq - 0.1, zq - 0.24, SEAT, -0.24, 0.9, 0.8);
      for (const x of [1, -1]) box(0.24, 0.14, 0.08, x * S.x, hq + 0.43, zq - 0.38, SEAT, -0.24, 0.9);
      const zs = zq - 0.34; if (zs - zr > 0.12) box(W * 1.86, 0.03, zs - zr, 0, Math.min(P.hb - 0.1, hq + 0.36), (zs + zr) / 2, DARK);   // cappelliera
    } else if (zBack - zr > 0.1) box(W * 1.86, 0.03, zBack - zr, 0, Math.min(P.hb - 0.12, S.h + 0.42), (zBack + zr) / 2, DARK);      // ripiano dietro i due posti
  }
  let n = 0, q = 0; const mobili = [0, 0, 0, 0]; for (const [g] of parts) { if (q === s0) mobili[0] = n; if (q === s0 + 2) mobili[1] = n; if (q === r0) mobili[2] = n; if (q++ === r1) mobili[3] = n; n += g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); for (let i = 0; i < g.attributes.position.count; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; } o += g.attributes.position.count; g.dispose(); }
  const out = { pos, nor, col, n, mobili, tinte: TONES[tone % TONES.length] }; DONE.set(key, Object.assign(D || {}, { [tone]: out })); return out;
}
// lo stesso come geometria a sé (la Maestrale, che ha la scocca di più materiali)
export function cabinMesh(P, tone = 0) {
  const c = cabinGeo(P, tone), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(c.pos.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.nor.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(c.col.slice(), 3));
  g.setAttribute('pm', new THREE.BufferAttribute(new Float32Array(c.n).fill(8), 1)); g.computeBoundingSphere(); return g;
}
// misure della Maestrale (la sua scocca è in js/models.js) nella stessa forma delle altre
export const HERO_P = { L: 4.22, W: 0.89, F: 2.115, R: -2.105, hh: 0.9, hc: 1.0, hb: 1.0, hr: 1.46, y0: 0.18, dA: 1.27, dB: 2.0, eC: 0.68, eD: 0.3, bz: -0.13, zf: 0.9, tw: 0.7 };
