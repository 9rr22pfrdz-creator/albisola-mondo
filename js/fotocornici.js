// Cornici della modalità foto (gt71). Una cornice è la forma del ritaglio (ar: larghezza su altezza; null: come lo schermo), i margini di carta
// attorno (m: sinistra, sopra, destra, sotto, in parti della larghezza del ritaglio) e una funzione che ci disegna sopra. La stessa funzione disegna
// l'anteprima sopra lo schermo e la foto finita: quello che si vede è quello che esce.
export const CORNICI = [
  { id: 'intera', t: 'Intera', ar: null },
  { id: 'quadrata', t: 'Quadrata', ar: 1 },
  { id: 'verticale', t: 'Verticale', ar: 4 / 5 },
  { id: 'alta', t: 'Da telefono', ar: 9 / 16 },
  { id: 'cinema', t: 'Cinema', ar: 2.39 },
  { id: 'istantanea', t: 'Istantanea', ar: 1.02, m: [0.062, 0.075, 0.062, 0.235], testo: true, disegna: istantanea },
  { id: 'cartolina', t: 'Cartolina', ar: 1.5, m: [0.034, 0.034, 0.034, 0.034], testo: true, disegna: cartolina },
  { id: 'pellicola', t: 'Pellicola', ar: 1.5, m: [0.026, 0.108, 0.026, 0.108], testo: true, disegna: pellicola },
];

// dove stanno carta e ritaglio dentro un rettangolo W×H; bordo: quanto si resta lontani dai lati quando c'è la carta
export function posto(C, W, H, bordo = 0) {
  if (!C.ar) return { carta: { x: 0, y: 0, w: W, h: H }, foto: { x: 0, y: 0, w: W, h: H } };
  const m = C.m || [0, 0, 0, 0], b = C.m ? bordo : 0, kw = 1 + m[0] + m[2], kh = 1 / C.ar + m[1] + m[3], w = Math.min((W - 2 * b) / kw, (H - 2 * b) / kh), cw = w * kw, ch = w * kh, x = (W - cw) / 2, y = (H - ch) / 2;
  return { carta: { x, y, w: cw, h: ch }, foto: { x: x + m[0] * w, y: y + m[1] * w, w, h: w / C.ar } };
}

const caso = (n) => { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };   // sempre uguale: l'anteprima e la foto hanno le stesse macchie
// foglio col buco: tutto quello che è carta, senza la foto
function foglio(g, P, F, col, r = 0) { g.fillStyle = col; g.beginPath(); if (r && g.roundRect) g.roundRect(P.x, P.y, P.w, P.h, r); else g.rect(P.x, P.y, P.w, P.h); g.moveTo(F.x, F.y); g.lineTo(F.x, F.y + F.h); g.lineTo(F.x + F.w, F.y + F.h); g.lineTo(F.x + F.w, F.y); g.closePath(); g.fill('evenodd'); }
function riga(g, t, max, font, px) { let p = px; do { g.font = font.replace('#', p.toFixed(1)); p *= 0.94; } while (g.measureText(t).width > max && p > px * 0.35); }
function ruga(g, P, F, n, col, k) { const R = caso(7331); g.save(); g.beginPath(); g.rect(P.x, P.y, P.w, P.h); g.rect(F.x, F.y, F.w, F.h); g.clip('evenodd'); g.fillStyle = col; for (let i = 0; i < n; i++) { const s = P.w * (0.0006 + 0.0016 * R()) * k; g.globalAlpha = 0.03 + 0.09 * R(); g.fillRect(P.x + R() * P.w, P.y + R() * P.h, s * (1 + 3 * R()), s); } g.restore(); }

function istantanea(g, P, F, I) {
  foglio(g, P, F, '#f4f1e8', P.w * 0.008); ruga(g, P, F, 900, '#8a7f68', 1);
  const l = F.w * 0.004; g.strokeStyle = 'rgba(40,34,24,.28)'; g.lineWidth = l; g.strokeRect(F.x - l / 2, F.y - l / 2, F.w + l, F.h + l);
  if (!I.scritta) return; g.save(); g.fillStyle = '#26345c'; g.textBaseline = 'middle'; g.translate(P.x + P.w / 2, F.y + F.h + (P.y + P.h - F.y - F.h) * 0.5); g.rotate(-0.018); g.textAlign = 'center'; riga(g, I.luogo + ', ' + I.quando, F.w * 0.9, "700 #px Caveat, 'Dancing Script', cursive", F.w * 0.108); g.fillText(I.luogo + ', ' + I.quando, 0, 0); g.restore();
}
function cartolina(g, P, F, I) {
  foglio(g, P, F, '#f6efdc', P.w * 0.004); ruga(g, P, F, 500, '#7d6a45', 1);
  if (!I.scritta) return; const s = F.w * 0.042; g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip(); g.translate(F.x + F.w * 0.045, F.y + F.h * 0.93); g.rotate(-0.055); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const due = (t, f, px, x, y, max) => { riga(g, t, max, f, px); const q = parseFloat(g.font.match(/([\d.]+)px/)[1]) * 0.052; g.strokeStyle = g.fillStyle = 'rgba(150,26,20,1)'; g.lineWidth = q * 1.5; g.fillText(t, x + q, y + q); g.strokeText(t, x + q, y + q); g.fillStyle = '#fff6df'; g.fillText(t, x, y); return q; };
  due('Saluti da', "400 #px Lobster, Pacifico, cursive", s, F.w * 0.004, -F.w * 0.096, F.w * 0.4); due(I.citta, "400 #px Lobster, Pacifico, cursive", s * 2.25, 0, 0, F.w * 0.7); g.restore();
}
function pellicola(g, P, F, I) {
  foglio(g, P, F, '#14100d'); const h = (P.h - F.h) / 2, n = 12, p = P.w / n, a = h * 0.4, b = p * 0.42; g.fillStyle = '#efe9dc'; g.globalAlpha = 0.93;
  for (let i = 0; i < n; i++) for (const y of [P.y + h * 0.2, P.y + P.h - h * 0.2 - a]) { g.beginPath(); if (g.roundRect) g.roundRect(P.x + (i + 0.5) * p - b / 2, y, b, a, a * 0.22); else g.rect(P.x + (i + 0.5) * p - b / 2, y, b, a); g.fill(); }
  g.globalAlpha = 1; if (!I.scritta) return; g.fillStyle = '#f0a03a'; riga(g, 'MACCAIA 400 · ' + I.luogo.toUpperCase() + '   ' + I.quando, F.w * 0.95, "700 #px 'Roboto Condensed', 'Arial Narrow', sans-serif", h * 0.2); g.textBaseline = 'middle'; const y0 = P.y + h * 0.8, y1 = P.y + P.h - h * 0.8; g.textAlign = 'left'; g.fillText('MACCAIA 400 · ' + I.luogo.toUpperCase(), F.x + F.w * 0.02, y0); g.textAlign = 'right'; g.fillText(I.quando, F.x + F.w * 0.98, y0); g.textAlign = 'left'; g.fillText('▸ ' + I.numero, F.x + F.w * 0.02, y1); g.fillText('▸ ' + I.numero + 'A', F.x + F.w * 0.52, y1);
}

// l'anteprima: fuori dalla cornice si abbuia, dentro c'è lo schermo del gioco
export function anteprima(cv, C, W, H, dpr, bordo, info) {
  const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  const q = posto(C, W, H, bordo); if (!C.ar) return q; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = 'rgba(5,9,18,.88)'; g.beginPath(); g.rect(0, 0, W, H); g.rect(q.carta.x, q.carta.y, q.carta.w, q.carta.h); g.fill('evenodd'); if (C.disegna) C.disegna(g, q.carta, q.foto, info); return q;
}
// la foto finita: img è il ritaglio sviluppato; quando non c'è carta è già la foto
export function incornicia(C, img, info) {
  if (!C.disegna) return img; const m = C.m, w = img.width, c = document.createElement('canvas'); c.width = Math.round(w * (1 + m[0] + m[2])); c.height = Math.round(img.height + w * (m[1] + m[3])); const g = c.getContext('2d'); if (!g) return img;
  const F = { x: Math.round(m[0] * w), y: Math.round(m[1] * w), w, h: img.height }; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, F.x, F.y); C.disegna(g, { x: 0, y: 0, w: c.width, h: c.height }, F, info); return c;
}
