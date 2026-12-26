// Lanci di precisione (gt71): dove stanno i bersagli e le sfere. A mano c'è solo l'idea del posto (tetto, spiazzo, zattera) e quanto in alto e a che distanza sta la
// sfera; lo strumento cerca lì attorno il punto più sgombro e più piano, poi prova ogni lancio con la caduta e la vela vere (js/para.js): da un elicottero fermo, da un
// aereo lento e da uno veloce, in otto direzioni, e con la tuta. Da ognuno si deve poter arrivare entro tre metri dal centro, vivi. Il pilota di prova sta solo qui.
// Un bersaglio già pubblicato resta dov'è finché il posto è buono; RIFAI=1 lo ricerca, SOLO=id uno solo.
import { prepara, vuota, buttati, tetto, Tuta, inR, hyp, cl, wrap } from './aria.mjs';
export const POSTI = [];
const D = (id, n, dove, tipo, x, z, su, off, x1 = {}) => POSTI.push({ id, n, dove, tipo, x, z, su, off, ...x1 });   // su: metri della sfera sopra il bersaglio; off: [verso, metri] di quanto è spostata
D('priamar', 'Il piazzale del castellano', 'Priamar, Savona', 'suolo', -2124, 3672, 420, [2.4, 160]);
D('deposito', 'Il tetto del deposito', 'Porto di Savona', 'tetto', -1440, 3075, 380, [-2.2, 150]);
D('palazzetto', 'Canestro da fuori area', 'Corso Ricci, Savona', 'tetto', -3221, 2756, 340, [0.3, 130]);
D('foce', 'La foce del Letimbro', 'Savona', 'suolo', -2824, 4076, 460, [1.2, 190]);
D('fornaci', 'Asciugamano prenotato', 'Spiaggia delle Fornaci', 'suolo', -4372, 4934, 520, [1.9, 210]);
D('luceto', 'In mezzo alla pista', 'Campo di volo di Luceto', 'suolo', -640, -100, 480, [0.2, 200]);
D('marina', 'Terza fila, ombrellone sette', 'Spiaggia di Albissola', 'suolo', 16, 936, 400, [-1.2, 170]);
D('isolotto', 'Lo scoglio dei signori', 'Isolotto di Albissola', 'suolo', -572, 1188, 360, [-0.9, 120], { molo: 1 });
D('celle', 'La battigia di Celle', 'Celle Ligure', 'suolo', 2636, -428, 440, [2.6, 160]);
D('terrazza', 'Aperitivo in terrazza', 'Colline di Celle', 'tetto', 3859, -1289, 320, [2.2, 120]);
D('sardina', 'La zattera Sardina', 'Al largo di Albissola', 'zattera', 330, 1130, 560, [1.6, 220]);
D('cotoletta', 'La zattera Cotoletta', 'Al largo delle Fornaci', 'zattera', -3650, 4760, 600, [-1.4, 240]);
export const ZATTERA = { r: 9, su: 0.3 };   // metri: raggio e altezza del piano (js/lanci.js la disegna così)

export default async (M, prima) => {
  const W = await prepara(M), out = []; prima = Array.isArray(prima) ? prima : [];
  for (const d of POSTI) {
    const v = prima.find((q) => q.id === d.id); if (process.env.SOLO && process.env.SOLO !== d.id) { if (v) out.push(v); continue; }
    vuota(M); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) M.carica(Math.floor((d.x - W.x0) / W.TILE) + a, Math.floor((d.z - W.z0) / W.TILE) + b);
    W.tetti = []; const E = []; let P = null, libero = 0;
    const bordo = (x, z, r) => { let m = 1e9; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const ax = r[j * 2], az = r[j * 2 + 1], dx = r[i * 2] - ax, dz = r[i * 2 + 1] - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, hyp(ax + dx * t - x, az + dz * t - z)); } return m; };
    // metri sgombri attorno, sopra la quota y: pali, alberi, muri, palazzi
    const sgombro = (x, z, y) => { let m = 40; for (const c of W.nearColliders(x, z, 40)) { if (c.c) { if (c.y1 !== undefined && c.y1 < y + 0.4) continue; m = Math.min(m, hyp(c.c[0] - x, c.c[1] - z) - c.c[2]); } else if (c.r && !(c.y1 !== undefined && (c.yr ?? c.y1) < y + 0.4)) m = inR(x, z, c.r) ? 0 : Math.min(m, bordo(x, z, c.r)); if (m < 6) break; } return m; };
    const piano = (x, z, y) => { let f = 0; for (let a = 0; a < 16; a++) for (const q of [4, 8]) f = Math.max(f, Math.abs(W.surfaceAt(x + Math.sin(a * 0.3927) * q, z + Math.cos(a * 0.3927) * q, y + 3) - y)); return f; };
    const voto = (x, z) => {   // quota, spazio, voto; null se non va
      if (d.tipo === 'zattera') { const g = W.groundAt(x, z); let m = -1e9; for (let a = 0; a < 16; a++) m = Math.max(m, W.surfaceAt(x + Math.sin(a * 0.3927) * 45, z + Math.cos(a * 0.3927) * 45)); return g < -3 && m < -1.6 ? [ZATTERA.su, 45, 0] : null; }
      if (d.tipo === 'tetto') { const c = tetto(W, x, z, 1e4); if (!c || (c.yr ?? c.y1) - c.y1 > 1.3) return null; const y = c.y1, m = Math.min(sgombro(x, z, y + 0.5), bordo(x, z, c.r)); return m < 11 ? null : [y, m, Math.min(m, 30)]; }
      const y = W.surfaceAt(x, z); if (y < 0.4 || (!d.molo && W.groundAt(x, z) < y - 1.5)) return null; const m = sgombro(x, z, y); if (m < 13 && !d.molo) return null; const f = piano(x, z, y), r = W.nearestRoad(x, z, 30); if ((f > 0.9 && !d.molo) || (r && hyp(r.x - x, r.z - z) < (r.hw || 3) + 5)) return null; return [y, m, Math.min(m, 25) - (d.molo ? Math.min(f, 1) : f) * 8];
    };
    if (v && !process.env.RIFAI) { const q = voto(v.x, v.z); P = q && [v.x, q[0], v.z]; libero = q ? q[1] : 0; if (!q) E.push('il posto non va più bene'); }
    else { let b = -1e9; for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) { const x = d.x + i * 3, z = d.z + j * 3, q = voto(x, z); if (!q) continue; const k = q[2] - hyp(i, j) * 0.25; if (k > b) { b = k; P = [x, +q[0].toFixed(2), z]; libero = q[1]; } } if (!P) E.push('nessun posto buono'); }
    if (!P) { console.error(`ERRORE lanci ${d.id}: ${E.join(', ')}`); process.exitCode = 1; continue; }
    if (d.tipo === 'zattera') W.tetti = [zattera(P)];
    const S = [P[0] + Math.sin(d.off[0]) * d.off[1], P[1] + d.su, P[2] + Math.cos(d.off[0]) * d.off[1]]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) M.carica(Math.floor((S[0] - W.x0) / W.TILE) + a, Math.floor((S[2] - W.z0) / W.TILE) + b);
    const L = [], male = []; const prove = []; for (let a = 0; a < 8; a++) for (const vv of [0, 30, 55]) if (vv || !a) prove.push([a * Math.PI / 4, vv, false]); if (Tuta.pronta) for (let a = 0; a < 8; a += 2) prove.push([a * Math.PI / 4, 45, true]);
    for (const [a, vv, ali] of prove) {
      let b = null; for (const q of STRADE) { const f = scendi(M, S, a, vv, P, q, ali); if (f && (!b || f.d < b.d)) b = f; if (b && b.d < 2) break; }
      if (!b || b.d > 3) male.push(`${ali ? 'tuta' : vv + ' m/s'} da ${Math.round(a * 57.3)}: ${b ? b.d.toFixed(1) + ' m' : 'mai vivo'}`); else L.push(b);
    }
    if (male.length) E.push('non si arriva al centro ' + male.join('; ')); const md = (k) => (L.reduce((s, f) => s + f[k], 0) / (L.length || 1)).toFixed(1);
    console.log(`${d.id}: ${d.tipo} in ${P.join(' ')}, sgombro ${libero.toFixed(0)} m, sfera a ${d.su} m; ${L.length} lanci su ${prove.length} al centro, in media ${md('d')} m, tocco a ${md('v')} m/s, ${md('t')} s, vela aperta a ${md('q')} m`);
    if (E.length) { console.error(`ERRORE lanci ${d.id}: ${E.join(', ')}`); if (!process.env.LASCIA) process.exitCode = 1; }
    out.push({ id: d.id, n: d.n, dove: d.dove, x: +P[0].toFixed(1), y: +P[1].toFixed(2), z: +P[2].toFixed(1), s: S.map((q) => +q.toFixed(1)), ...(d.tipo === 'zattera' && { zat: 1 }) });
  }
  return out;
};
const zattera = (P) => { const r = []; for (let i = 0; i < 12; i++) r.push(P[0] + Math.sin(i * Math.PI / 6) * ZATTERA.r, P[2] + Math.cos(i * Math.PI / 6) * ZATTERA.r); return { r, top: P[1], bb: [P[0] - 9, P[2] - 9, P[0] + 9, P[2] + 9] }; };
// modi di scendere: a che altezza si apre, quanto largo si gira sopra il bersaglio, quando si smette di girare e si va dritti
const STRADE = []; for (const q of [130, 95, 170, 230]) for (const r of [16, 24]) for (const e of [6, 12, 20]) STRADE.push([q, r, e]);
function scendi(M, S, a, v, B, [quota, giro, resto], conAli) {
  const W = M.world, dt = 1 / 60, ali = conAli ? new Tuta({}) : null; if (ali) { ali.R = { ha: 1 }; ali.pronta = true; } const [P, h] = buttati(M, S[0], S[1], S[2], a, v, ali), T0 = W.tetti.slice(); let t = 0, qa = 0, f = null, ix = 0, iy = 0;
  for (; t < 200 && !f; t += dt) {
    const dx = B[0] - h.x, dz = B[2] - h.z, d = hyp(dx, dz), H = h.y - B[1], verso = Math.atan2(dx, dz); let e;
    if (!P.fase) {
      if (ali && !ali.aperte && !ali.volo && t > (resto > 10 ? 1 : 3)) { ali.aperte = ali.volo = true; }
      if (ali && ali.aperte) {   // ad ali aperte si gira largo sopra il bersaglio finché si è bassi, poi si apre
        const g = verso + Math.PI / 2, k = cl((d - 110) / 90, -1, 1); e = d > 200 ? wrap(verso - P.ha) : wrap(g - Math.PI / 2 * Math.max(0, k) - Math.min(0, k) * 0.8 - P.ha); ix = cl(-e * 1.6, -0.85, 0.85); iy = 0; if (H < quota + 80 && d < 200) { P.apri(); qa = P.suolo; }
      } else { e = wrap(verso - P.ha); ix = cl(-e * 1.5, -1, 1); iy = d > 25 ? cl(d / Math.max(20, H - quota) * 4 - 0.2, 0, 1) : -0.3; if (H < Math.max(quota, d * 0.62 + 40, P.serve() + 14)) { P.apri(); qa = P.suolo; } }
    } else {
      const serve = d / 1.93, alto = H - serve > resto + (P.fase < 2 ? 1e3 : 0) * 0; let g = verso;
      if (alto && H > 14) { const k = cl((d - giro) / giro, -1, 1); g = verso + Math.PI / 2 * (1 - Math.max(0, k)) - Math.min(0, k) * 0.7; iy = H - serve > 45 ? 0.8 : 0; } else iy = H < 3.2 ? -1 : d < 1.93 * H * 0.86 ? -0.75 : d > 1.93 * H ? 0.15 : 0;
      ix = cl(-wrap(g - P.ha) * 1.8, -1, 1);
    }
    const G = P.step(dt, h, W, ix, iy); if (G) f = G;
  }
  W.tetti = T0; return !f || (f.acqua) || f.v > 6 || !f.vela || Math.abs(h.y - B[1]) > 2.5 ? null : { d: hyp(h.x - B[0], h.z - B[2]), v: f.v, t, q: qa };
}
