// Autostrada dal vero: guardrail alti dei ponti, New Jersey col tubo, barriere antirumore verdi e sabbia, muri di
// controripa in cemento e in pietra, coperture di tralicci, imbocchi in pietra, colonnine SOS e portali segnaletici.
// Tipi e posizioni vengono dal costruttore del mondo (tools/autostrada.py, dagli indizi di tools/indizi_a10.py): qui c'è
// solo la forma. Tutto finisce nella geometria a colori dei muri del riquadro: nessuna draw call e nessun materiale in più.
const STILI = 'gGnNpcsvtxkbwujramod';   // lo stesso ordine sta in tools/autostrada.py
const ZINC = [0.35, 0.37, 0.38], ZINCt = [0.43, 0.45, 0.46], PALO = [0.24, 0.26, 0.27], CEM = [0.46, 0.42, 0.34], CEMt = [0.56, 0.52, 0.44], NJ = [0.52, 0.44, 0.33], NJt = [0.60, 0.52, 0.41];
const VERDE = [0.12, 0.26, 0.115], VERDEc = [0.17, 0.34, 0.16], VERDEp = [0.05, 0.13, 0.06], SABBIA = [0.42, 0.33, 0.16], SABBIAc = [0.52, 0.42, 0.22], SABBIAp = [0.40, 0.32, 0.20], GRIGIO = [0.42, 0.42, 0.40], GRIGIOc = [0.52, 0.52, 0.49];
const TUBO = [0.17, 0.12, 0.09], BRUNO = [0.22, 0.15, 0.10], VETRO = [0.20, 0.29, 0.27], VETROb = [0.20, 0.15, 0.11], PIETRA = [0.34, 0.31, 0.27], RETE = [0.10, 0.16, 0.13], FOGLIE = [0.055, 0.13, 0.04];
const FUORI = [0.46, 0.48, 0.23], FUORIp = [0.56, 0.52, 0.32];   // dal paese le barriere mostrano il rovescio: doghe verde-giallo pallido e montanti crema (foto dal corso, gt62)
const tinta = (c, v) => [c[0] * v, c[1] * v, c[2] * v];
const caso = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

// w = [11, altezza, punti x z y, _, _, stile, segni] | [12, altezza libera, asse, semilarghezza destra, _, tipo, semilarghezza sinistra dm] | [13, ...]
export function buildAutostrada(world, t, w, { quad, prism, post }) {
  if (w[0] === 12) return copertura(world, t, w, { quad, prism, post });
  if (w[0] === 13) return oggetto(world, t, w, { quad, prism, post });
  const S = STILI[w[5]], H = w[1], p = w[2], np = p.length / 3, ferma = w[6] & 1, sospeso = w[6] & 2; let acc = 0;
  for (let q = 0; q + 1 < np; q++) {
    const ax = p[q * 3], az = p[q * 3 + 1], ya = p[q * 3 + 2], bx = p[q * 3 + 3], bz = p[q * 3 + 4], yb = p[q * 3 + 5], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) continue;
    // piede del pezzo: sul ponte (o sopra un muro) alla sua quota, altrimenti fino al terreno
    const ga = sospeso ? ya - 0.12 : Math.max(ya - 4, Math.min(ya, world.groundAt(ax, az)) - 0.4), gb = sospeso ? yb - 0.12 : Math.max(yb - 4, Math.min(yb, world.groundAt(bx, bz)) - 0.4);
    const nx = -(bz - az) / L, nz = (bx - ax) / L;   // verso fuori: la strada è alla sinistra della linea, cioè dalla parte di -n
    const at = (s, o = 0) => [ax + (bx - ax) * s / L + nx * o, az + (bz - az) * s / L + nz * o], y = (s) => ya + (yb - ya) * s / L, g = (s) => ga + (gb - ga) * s / L;
    // trave lungo il pezzo fra s0 e s1: scarto o, semispessore hw, quote sopra la strada h0-h1
    const trave = (o, hw, h0, h1, c, ct = c, s0 = 0, s1 = L, cap = false) => { const [x0, z0] = at(s0, o), [x1, z1] = at(s1, o), y0 = y(s0), y1 = y(s1); prism(x0, z0, x1, z1, hw, y0 + h0, y0 + h1, y1 + h0, y1 + h1, c, ct, cap, cap); };
    const muro = (hw, h1, c, ct, s0 = 0, s1 = L, o = 0) => { const [x0, z0] = at(s0, o), [x1, z1] = at(s1, o); prism(x0, z0, x1, z1, hw, g(s0), y(s0) + h1, g(s1), y(s1) + h1, c, ct, true, true); };
    const ogni = (d, f, k0 = 0) => { for (let s = (d - (acc % d)) % d, k = k0; s <= L + 1e-3; s += d, k++) f(Math.min(s, L), k); };
    const pali = (d, r, h1, c, o = 0) => ogni(d, (s) => { const [x, z] = at(s, o); post(x, z, r, g(s), y(s) + h1, c); });
    // faccia sottile verso la strada (e una dietro): per pannelli e finestre
    const lastra = (s0, s1, h0, h1, c, hw = 0.05) => trave(0, hw, h0, h1, c, c, s0, s1, false);
    // passi regolari lungo tutta la linea, spezzati ai vertici
    const moduli = (d, f) => { let s = 0; while (s < L - 0.02) { const k = Math.floor((acc + s) / d + 1e-4), e = Math.min(L, (k + 1) * d - acc); f(s, e, k); s = Math.max(e, s + 0.02); } };
    if (S === 'g' || S === 'd') {
      for (const o of S === 'd' ? [-0.42, 0.42] : [0]) { trave(o, 0.06, 0.42, 0.58, ZINC, ZINCt); trave(o, 0.05, 0.58, 0.74, ZINCt, ZINCt); }
      pali(S === 'd' ? 3 : 2, 0.06, 0.7, PALO);
      if (S === 'd') ogni(3, (s) => { const [x0, z0] = at(s, -0.4), [x1, z1] = at(s, 0.4); prism(x0, z0, x1, z1, 0.05, y(s) + 0.52, y(s) + 0.64, y(s) + 0.52, y(s) + 0.64, PALO, PALO, false, false); });
    } else if (S === 'G') {   // bordo ponte: nastro a tripla onda, montanti alti, corrente tondo in cima
      for (const h of [0.36, 0.56, 0.76]) { trave(-0.1, 0.05, h, h + 0.11, ZINCt, ZINCt); trave(-0.07, 0.03, h + 0.11, h + 0.2, ZINC, ZINC); }
      trave(-0.02, 0.05, H - 0.16, H - 0.04, ZINC, ZINCt); pali(2, 0.065, H, PALO, 0.06);
      if (sospeso) trave(0.02, 0.3, -0.12, 0.14, CEM, CEMt);
    } else if (S === 'n' || S === 'N') {
      const c = NJ, ct = NJt;
      trave(0, 0.3, -0.3, 0.12, c, c, 0, L, true); trave(0, 0.22, 0.12, 0.3, c, c, 0, L, true); trave(0, 0.1, 0.3, 0.82, c, ct, 0, L, true);
      if (S === 'N') { trave(0, 0.075, H - 0.15, H, TUBO, tinta(TUBO, 1.5)); ogni(2, (s) => { const [x, z] = at(s); post(x, z, 0.05, y(s) + 0.8, y(s) + H - 0.1, TUBO); }); }
    } else if (S === 'p') {   // parapetto di viadotto: cemento alto e fascia scura arrugginita sopra
      muro(0.17, H * 0.62, CEM, CEMt); moduli(3, (s, e, k) => trave(0.02, 0.06, H * 0.62, H, tinta(BRUNO, 0.85 + 0.4 * caso(k, 3)), BRUNO, s, e)); pali(3, 0.07, H, tinta(BRUNO, 0.7), -0.05);
    } else if (S === 'c') {   // controripa in cemento: getti di 5 m di tono un poco diverso, piede scuro e colature
      moduli(5, (s, e, k) => { const v = 0.86 + 0.2 * caso(k, ax * 0.01 | 0), c = tinta(CEM, v); muro(0.2, H, c, CEMt, s, e);
        trave(-0.205, 0.006, 0, 0.35, tinta(c, 0.72), c, s, e); trave(-0.205, 0.006, 0, H, tinta(c, 0.6), c, s, Math.min(e, s + 0.06));
        if (H > 2.4) { trave(-0.205, 0.006, H * 0.5 - 0.02, H * 0.5 + 0.02, tinta(c, 0.7), c, s, e); if (caso(k, 7) > 0.45 && e - s > 3) { const u = s + 0.6 + caso(k, 8) * 1.6; trave(-0.205, 0.006, H * (0.3 + 0.3 * caso(k, 9)), H, tinta(c, 0.8), c, u, u + 0.35 + caso(k, 5) * 0.5); } } });
      trave(0, 0.26, H - 0.02, H + 0.12, CEMt, CEMt, 0, L, true);
    } else if (S === 's') {   // muro di pietra: conci sfalsati, copertina chiara
      muro(0.2, H, tinta(PIETRA, 0.7), PIETRA); const hc = H / Math.max(1, Math.round(H / 0.45));
      for (let r = 0; r * hc < H - 0.05; r++) moduli(1.3, (s, e, k) => { const o = (r % 2) * 0.5, a = Math.max(0, s + 0.02 - o * (s > 0 ? 1 : 0)), b = Math.max(a + 0.05, e - 0.02 - o * (e < L ? 1 : 0)), v = 0.75 + 0.55 * caso(k + r * 31, r); trave(-0.21, 0.012, r * hc + 0.02, (r + 1) * hc - 0.02, tinta(PIETRA, v), PIETRA, a, b); });
      trave(0, 0.25, H, H + 0.12, tinta(CEM, 0.9), CEMt, 0, L, true);
    } else if (S === 'k' || S === 'j') {   // telaio senza pannelli: montanti e tre correnti
      const c = S === 'k' ? VERDEc : SABBIAp; pali(3, 0.06, H, c); for (const f of [0.34, 0.64, 0.985]) trave(-0.05, 0.03, H * f - 0.05, H * f + 0.03, c, c);
    } else if ('vtxbwua'.includes(S)) barriera(S, H, { trave, lastra, pali, moduli, ga, gb, ya, yb, sospeso, L });
    else if (S === 'r') {   // lamiera ondulata per il lungo, montanti sabbia verso la strada e tubo tondo in cima; ogni tanto una finestra bruna
      const PAN = [0.36, 0.32, 0.24], n = Math.max(3, Math.round(H / 0.3)), dh = (H - 0.1) / n;
      moduli(3, (s, e, k) => { const fin = caso(k, 11) > 0.86, v = 0.92 + 0.16 * caso(k, 2); for (let i = 0; i < n; i++) trave(i % 2 ? 0.03 : -0.01, 0.03, i * dh, (i + 1) * dh, tinta(fin ? VETROb : PAN, v * (i % 2 ? 0.8 : 1.12)), PAN, s, e); });
      pali(3, 0.07, H, SABBIAc, -0.08); trave(-0.04, 0.13, H - 0.18, H + 0.1, tinta(SABBIAc, 0.85), SABBIAc, 0, L, true);
    } else if (S === 'm') {   // rete: montanti sottili, fili e telo rado (strisce)
      pali(3, 0.04, H, RETE); for (let h = 0.3; h < H; h += 0.3) trave(0, 0.012, h, h + 0.035, RETE, RETE); trave(0, 0.03, H - 0.05, H, RETE, RETE);
    } else if (S === 'o') {   // oleandri: cespugli in fila, qualche fiore
      moduli(1.1, (s, e, k) => { const v = 0.75 + 0.6 * caso(k, 1), h = H * (0.7 + 0.4 * caso(k, 2)), c = tinta(FOGLIE, v), ct = tinta(FOGLIE, v * 1.45), r = 0.3 + 0.2 * caso(k, 4);
        trave(0, r * 0.7, -0.1, h * 0.35, tinta(c, 0.7), c, s, e, true); trave((caso(k, 6) - 0.5) * 0.12, r, h * 0.3, h * 0.8, c, ct, s, e, true); trave(0, r * 0.6, h * 0.75, h, ct, tinta(ct, 1.2), s + (e - s) * 0.12, e - (e - s) * 0.12, true);
        if (caso(k, 5) > 0.45) for (let f = 0; f < 3; f++) { const u = s + (e - s) * (0.15 + 0.6 * caso(k, 20 + f)), hh = h * (0.45 + 0.35 * caso(k, 30 + f)); trave(0, r + 0.03, hh, hh + 0.13, f % 2 ? [0.72, 0.25, 0.36] : [0.8, 0.68, 0.7], [0.75, 0.3, 0.4], u, Math.min(e, u + 0.16)); } });
    }
    if (ferma) t.coll.push({ seg: [ax, az, bx, bz], y: Math.min(ya, yb), h: S === 'g' || S === 'd' ? 0.74 : S === 'n' ? 0.82 : H + ('cst'.includes(S) ? 0.12 : 0), ya, yb, hw: S === 'd' ? 0.47 : 0.15 });   // (gt60) altezza vera
    else if (S !== 'o') (t.pie = t.pie || []).push({ seg: [ax, az, bx, bz], y: Math.min(ya, yb), h: H, ya, yb, hw: 0.15, pie: true });   // barriere e reti dietro il guardrail: l'auto non ci arriva, chi cammina sì (ci passava attraverso)
    acc += L;
  }
}

// barriere antirumore: moduli di 3 m fra montanti a H, pannelli a doghe; la parte trasparente è una lastra chiara e sottile
function barriera(S, H, { trave, pali, moduli, ga, gb, ya, yb, sospeso, L }) {
  const verde = 'vtx'.includes(S), A = verde ? VERDE : S === 'a' ? GRIGIO : SABBIA, B = verde ? VERDEc : S === 'a' ? GRIGIOc : SABBIAc, PA = verde ? VERDEp : S === 'a' ? PALO : SABBIAp, V = verde ? VETRO : S === 'w' ? VETROb : VETRO;
  if (!sospeso) trave(0, 0.09, Math.min(ga - ya, gb - yb), 0.25, CEM, CEMt, 0, L, true);   // cordolo di cemento fino al terreno
  const doghe = (h0, h1, s, e, k) => { const n = Math.max(1, Math.round((h1 - h0) / 0.5)), d = (h1 - h0) / n; for (let i = 0; i < n; i++) trave(i % 2 ? 0.012 : 0, 0.05, h0 + i * d, h0 + (i + 1) * d, tinta(i % 2 ? A : B, 0.88 + 0.24 * caso(k, i)), B, s, e); if (!verde && S !== 'a') trave(0.075, 0.008, h0, h1, tinta(FUORI, 0.92 + 0.16 * caso(k, 5)), FUORI, s, e); };
  const vetro = (h0, h1, s, e) => { if (!sospeso) trave(0, 0.012, h0 + 0.06, h1 - 0.06, V, V, s, e);   // sui ponti la lastra è trasparente davvero: resta il telaio, dietro si vede il cielo
    trave(0, 0.04, h0 - 0.02, h0 + 0.06, PA, PA, s, e); trave(0, 0.04, h1 - 0.06, h1 + 0.02, PA, PA, s, e); };
  const b0 = sospeso ? 0 : 0.2;
  moduli(3, (s, e, k) => {
    if (S === 't') { doghe(b0, H * 0.42, s, e, k); vetro(H * 0.42, H * 0.72, s, e); doghe(H * 0.72, H, s, e, k + 9); }
    else if (S === 'x' || S === 'u') { doghe(b0, H * 0.5, s, e, k); vetro(H * 0.5, H * 0.98, s, e); }
    else if (S === 'w') { if (k % 3 === 1) { doghe(b0, H * 0.35, s, e, k); vetro(H * 0.35, H * 0.8, s, e); doghe(H * 0.8, H, s, e, k + 9); } else doghe(b0, H, s, e, k); }
    else doghe(b0, H, s, e, k);
  });
  pali(3, 0.08, H + 0.05, PA); if (!verde && S !== 'a') pali(3, 0.045, H + 0.04, FUORIp, 0.1); trave(0, 0.075, H - 0.02, H + 0.08, PA, B, 0, L, true);
}

// copertura della carreggiata: tetto dal bordo destro alla mezzeria, travi reticolari di traverso, sostegni sul bordo destro
function copertura(world, t, w, { quad, prism, post }) {
  const H = w[1], p = w[2], R = w[3], tipo = w[5], Lf = w[6] / 10, lati = w[7] ?? 3, np = p.length / 3;
  const FE = tipo === 3 ? [0.44, 0.42, 0.36] : tipo === 2 ? CEM : [0.085, 0.10, 0.095], SOTTO = tipo === 1 ? [0.17, 0.18, 0.175] : tipo === 2 ? [0.40, 0.39, 0.36] : [0.40, 0.38, 0.32], TETTO = [0.30, 0.31, 0.30], LUCE = [0.80, 0.86, 0.88];
  let acc = 0; const N = [];
  for (let k = 0; k < np; k++) { const a = Math.max(0, k - 1), b = Math.min(np - 1, k + 1), dx = p[b * 3] - p[a * 3], dz = p[b * 3 + 1] - p[a * 3 + 1], l = Math.hypot(dx, dz) || 1; N.push([-dz / l, dx / l]); }   // destra
  for (let k = 0; k + 1 < np; k++) {
    const P = (f, o, h) => { const x = p[k * 3] + (p[k * 3 + 3] - p[k * 3]) * f, z = p[k * 3 + 1] + (p[k * 3 + 4] - p[k * 3 + 1]) * f, y = p[k * 3 + 2] + (p[k * 3 + 5] - p[k * 3 + 2]) * f, nx = N[k][0] + (N[k + 1][0] - N[k][0]) * f, nz = N[k][1] + (N[k + 1][1] - N[k][1]) * f; return [x + nx * o, y + h, z + nz * o]; };
    const L = Math.hypot(p[k * 3 + 3] - p[k * 3], p[k * 3 + 4] - p[k * 3 + 1]); if (L < 0.05) continue;
    const alt = tipo === 2 ? 0.5 : 1.25, h1 = H + alt, luce = tipo === 1 ? 1.6 : 0;   // striscia di lucernari accanto alla mezzeria
    const piano = (o0, o1, h, c) => quad(P(0, o0, h), P(1, o0, h), P(1, o1, h), P(0, o1, h), c);
    piano(-Lf + luce, R, h1, SOTTO); piano(-Lf + luce, R, h1 + 0.15, TETTO); if (luce) piano(-Lf, -Lf + luce, h1 + 0.1, LUCE);
    if (tipo === 2) piano(-Lf, R, H, SOTTO);
    quad(P(0, R, H - 0.1), P(1, R, H - 0.1), P(1, R, h1 + 0.15), P(0, R, h1 + 0.15), tinta(FE, 1.25));   // fascia sul bordo
    const barra = (a, b, r, c) => prism(a[0], a[2], b[0], b[2], r, a[1] - r, a[1] + r, b[1] - r, b[1] + r, c, tinta(c, 1.4), false, false);
    const d = 5;
    for (let s = (d - (acc % d)) % d; s < L; s += d) {
      const f = s / L;
      if (tipo !== 2) {   // capriata: correnti sopra e sotto, diagonali a zig zag
        barra(P(f, -Lf, H + 0.08), P(f, R, H + 0.08), 0.09, FE); barra(P(f, -Lf, h1 - 0.1), P(f, R, h1 - 0.1), 0.08, FE);
        const n = Math.round((R + Lf) / 1.5); for (let i = 0; i < n; i++) barra(P(f, -Lf + (R + Lf) * i / n, i % 2 ? H + 0.08 : h1 - 0.1), P(f, -Lf + (R + Lf) * (i + 1) / n, i % 2 ? h1 - 0.1 : H + 0.08), 0.045, FE);
      }
      if (lati & 1) { const q = P(f, R, 0), gd = Math.min(q[1], world.groundAt(q[0], q[2])) - 0.4; post(q[0], q[2], tipo === 2 ? 0.35 : 0.16, gd, q[1] + H + 0.1, tipo === 2 ? CEM : FE); t.coll.push({ c: [q[0], q[2], 0.4], y1: q[1] + H }); }
      if (Lf > 6.4 && lati & 2) { const m = P(f, -Lf, 0); post(m[0], m[2], 0.18, Math.min(m[1], world.groundAt(m[0], m[2])) - 0.4, m[1] + H + 0.1, FE); }   // sostegno in mezzeria
    }
    if (tipo === 3) for (const [o, si] of [[R + 0.18, lati & 1], [-Lf - 0.18, lati & 2]]) if (si) {   // fianchi chiusi: cemento in basso, lamiera ondulata fino al tetto
      quad(P(0, o, -0.4), P(1, o, -0.4), P(1, o, 1.4), P(0, o, 1.4), CEM);
      const n = 12, dh = (H - 1.4) / n; for (let i = 0; i < n; i++) { const a = 1.4 + i * dh, u = i % 2 ? 0.05 : -0.05; quad(P(0, o + u, a), P(1, o + u, a), P(1, o - u, a + dh), P(0, o - u, a + dh), i % 2 ? [0.50, 0.46, 0.36] : [0.36, 0.33, 0.26]); }
      const [ea, eb] = [P(0, o, 0), P(1, o, 0)]; t.coll.push({ seg: [ea[0], ea[2], eb[0], eb[2]], y: Math.min(ea[1], eb[1]), h: H, ya: ea[1], yb: eb[1] });
    }
    acc += L;
  }
}

function oggetto(world, t, w, { quad, prism, post }) {
  const [x, z, y, x2, z2] = w[2], tx = x2 - x, tz = z2 - z, l = Math.hypot(tx, tz) || 1, fx = tx / l, fz = tz / l, sx = fz, sz = -fx;   // f = verso di marcia, s = verso la strada (sinistra)
  const g = Math.min(y, world.groundAt(x, z)) - 0.4, at = (s, f) => [x + sx * s + fx * f, z + sz * s + fz * f];
  if (w[5] === 1) {   // colonnina SOS: cassetta arancione e cartello sul palo
    post(x, z, 0.16, g, y + 1.35, [0.75, 0.22, 0.03]); post(x, z, 0.05, y + 1.3, y + 2.9, PALO); post(x, z, 0.17, y + 1.35, y + 1.5, [0.8, 0.8, 0.78]);
    const [a0, b0] = at(-0.35, 0), [a1, b1] = at(0.35, 0); prism(a0, b0, a1, b1, 0.03, y + 2.2, y + 2.9, y + 2.2, y + 2.9, [0.02, 0.10, 0.36], [0.02, 0.10, 0.36], true, true);
    const [c0, e0] = at(-0.2, -0.035), [c1, e1] = at(0.2, -0.035); prism(c0, e0, c1, e1, 0.004, y + 2.42, y + 2.7, y + 2.42, y + 2.7, [0.85, 0.85, 0.85], [0.85, 0.85, 0.85], true, true);
    t.coll.push({ c: [x, z, 0.25] });
  } else {   // portale segnaletico: due ritti, traliccio e pannelli (2 messaggio variabile, 3 verde con le indicazioni di corsia)
    const W = w[6] / 10, H = w[1], [bx, bz] = at(W, 0), gb = Math.min(y, world.groundAt(bx, bz)) - 0.4;
    post(x, z, 0.2, g, y + H + 1, ZINC); post(bx, bz, 0.2, gb, y + H + 1, ZINC);
    for (const h of [H, H + 0.9]) for (const f of [-0.35, 0.35]) { const [a0, b0] = at(0, f), [a1, b1] = at(W, f); prism(a0, b0, a1, b1, 0.06, y + h, y + h + 0.12, y + h, y + h + 0.12, ZINC, ZINCt, true, true); }
    for (let s = 0; s < W - 0.5; s += 1.2) { const [a0, b0] = at(s, -0.35), [a1, b1] = at(Math.min(W, s + 1.2), -0.35), k = Math.round(s / 1.2) % 2; prism(a0, b0, a1, b1, 0.03, y + H + (k ? 0.05 : 0.85), y + H + (k ? 0.12 : 0.92), y + H + (k ? 0.85 : 0.05), y + H + (k ? 0.92 : 0.12), ZINC, ZINC, false, false); }
    const tavola = (s0, s1, f, h0, h1, c) => { const [a0, b0] = at(W * s0, f), [a1, b1] = at(W * s1, f); prism(a0, b0, a1, b1, 0.05, y + h0, y + h1, y + h0, y + h1, c, PALO, true, true); };
    if (w[5] === 2) tavola(0.12, 0.88, -0.6, H - 0.35, H + 1.45, [0.03, 0.035, 0.035]);   // messaggio variabile, spento
    else for (const [s0, s1] of [[0.12, 0.49], [0.51, 0.88]]) {   // indicazioni di corsia: due pannelli verdi col bordo bianco e la freccia in giù
      const m = (s0 + s1) / 2, u = 1 / W, B = [0.8, 0.8, 0.78]; tavola(s0, s1, -0.55, H - 0.45, H + 1.55, B); tavola(s0 + 0.08 * u, s1 - 0.08 * u, -0.61, H - 0.37, H + 1.47, [0.015, 0.16, 0.055]);
      tavola(s0 + 0.5 * u, s1 - 0.5 * u, -0.67, H + 0.95, H + 1.15, B); tavola(m - 0.08 * u, m + 0.08 * u, -0.67, H + 0.05, H + 0.6, B); for (let i = 0; i < 4; i++) tavola(m - (0.32 - i * 0.08) * u, m + (0.32 - i * 0.08) * u, -0.67, H + 0.05 - i * 0.09, H + 0.14 - i * 0.09, B);
    }
    t.coll.push({ c: [x, z, 0.3], y1: y + H }, { c: [bx, bz, 0.3], y1: y + H });
  }
}

// faccia dell'imbocco di una galleria: apertura ad arco (sta tutta dentro la sagoma del tubo) con l'anello in rilievo.
// Fa(o, h, f) = punto del portale: o lungo la larghezza, h sopra la strada, f metri più fuori della bocca del tubo.
// stile 1 pietra scura con l'anello chiaro, 2 cemento chiaro, 3 cemento con l'anello bianco, 4 pietra scura coi merli in cima (galleria verso Celle)
export function imbocco(stile, push, Fa, { hw, HR, W2, TOP, wL, wR }) {
  const pietra = stile === 1 || stile === 4, base = pietra ? [0.36, 0.32, 0.26] : [0.52, 0.48, 0.40], anello = pietra ? [0.62, 0.60, 0.54] : stile === 3 ? [0.86, 0.86, 0.84] : [0.66, 0.62, 0.54];
  const X = W2 + 1.6, Y = TOP + 0.5, f = 0.12, SPR = 2.4, R = HR - SPR, rnd = Math.abs(Math.round(Fa(0, 0, 0)[0])) % 97;
  const mezza = (h) => h <= SPR ? hw : h >= HR ? 0 : hw * Math.sqrt(1 - ((h - SPR) / R) ** 2);   // mezza apertura all'altezza h
  // rivestimento a conci (pietra) o a pannelli (cemento), solo fuori dall'arco e dalla parte dove il muro esiste
  const dh = pietra ? 0.55 : 0.8, dl = pietra ? 1.1 : 3.2, nr = Math.ceil((Y + 0.6) / dh), fuga = pietra ? 0.03 : 0;
  for (let r = 0; r < nr; r++) {
    const h0 = -0.6 + r * dh, h1 = Math.min(Y, h0 + dh - fuga), ha = h0 + dh, m0 = mezza(h0) && mezza(h0) + 0.15, m1 = mezza(h1) && mezza(h1) + 0.15;   // il bordo resta sotto l'anello
    const X1 = X - (pietra ? Math.floor(Math.max(0, h0 - 4.6) / 1.1) * 0.35 : 0);
    for (let sg = -1; sg <= 1; sg += 2) {
      if (!(sg > 0 ? wL : wR) && h0 < HR) continue;
      if (pietra) push(Fa(sg * m0, h0, f - 0.04), Fa(sg * X1, h0, f - 0.04), Fa(sg * X1, Math.min(Y, ha), f - 0.04), Fa(sg * m1, Math.min(Y, ha), f - 0.04), tinta(base, 0.45));   // la malta fra i conci
      for (let a = -(r % 2) * dl / 2; a < X1; a += dl) {
        const o1 = Math.min(X1, a + dl - fuga); if (o1 <= Math.min(m0, m1) + 0.02) continue;
        const a0 = Math.min(o1, Math.max(0, a, m0)), a1 = Math.min(o1, Math.max(0, a, m1)), k = Math.round(a / dl * 2);
        push(Fa(sg * a0, h0, f), Fa(sg * o1, h0, f), Fa(sg * o1, h1, f), Fa(sg * a1, h1, f), tinta(base, pietra ? 0.72 + 0.5 * caso(r * 17 + sg, k + rnd) : 0.9 + 0.14 * caso((r >> 1) + sg * 3, k)));
      }
    }
  }
  // anello: ritti e arco a 14 spicchi
  const e = 0.5, L = [];
  if (wR) L.push([-hw, -0.4]); const n = 14; for (let k = 0; k <= n; k++) { const t = Math.PI * (1 - k / n); L.push([hw * Math.cos(t), SPR + R * Math.sin(t)]); } if (wL) L.push([hw, -0.4]);
  const fuori = ([o, h]) => h <= SPR ? [o + Math.sign(o) * e, h] : (() => { const c = o / hw, s = (h - SPR) / R; return [o + c * e, h + s * e]; })();
  for (let k = 0; k + 1 < L.length; k++) {
    const a = L[k], b = L[k + 1], c = fuori(b), d = fuori(a); if ((!wR && a[0] < 0 && a[1] < HR - 0.8) || (!wL && b[0] > 0 && b[1] < HR - 0.8)) continue;
    push(Fa(a[0], a[1], f + 0.16), Fa(b[0], b[1], f + 0.16), Fa(c[0], c[1], f + 0.16), Fa(d[0], d[1], f + 0.16), anello);
    push(Fa(d[0], d[1], f), Fa(c[0], c[1], f), Fa(c[0], c[1], f + 0.16), Fa(d[0], d[1], f + 0.16), tinta(anello, 0.8)); push(Fa(a[0], a[1], -0.3), Fa(b[0], b[1], -0.3), Fa(b[0], b[1], f + 0.16), Fa(a[0], a[1], f + 0.16), tinta(anello, 0.7));
  }
  // cornice in cima, con spessore
  const xc = X - (pietra ? 0.7 : 0) + 0.15;
  push(Fa(-xc, Y, 0.45), Fa(xc, Y, 0.45), Fa(xc, Y + 0.35, 0.45), Fa(-xc, Y + 0.35, 0.45), tinta(anello, 0.95)); push(Fa(-xc, Y + 0.35, -0.5), Fa(xc, Y + 0.35, -0.5), Fa(xc, Y + 0.35, 0.45), Fa(-xc, Y + 0.35, 0.45), anello); push(Fa(-xc, Y, 0), Fa(xc, Y, 0), Fa(xc, Y, 0.45), Fa(-xc, Y, 0.45), tinta(anello, 0.6));
  push(Fa(-xc, Y, -0.5), Fa(xc, Y, -0.5), Fa(xc, Y + 0.35, -0.5), Fa(-xc, Y + 0.35, -0.5), tinta(anello, 0.8));
  if (stile === 4) for (let n = Math.floor((xc * 2 + 0.8) / 1.7), i = 0; i < n; i++) {   // merli: larghi 0,9, uno ogni 1,7 metri
    const o = -xc + (xc * 2 - (n * 1.7 - 0.8)) / 2 + i * 1.7, p = o + 0.9, b = Y + 0.35, t = b + 1, c = tinta(base, 0.85 + 0.35 * caso(i, rnd)), F1 = 0.42, F0 = -0.2;
    push(Fa(o, b, F1), Fa(p, b, F1), Fa(p, t, F1), Fa(o, t, F1), c); push(Fa(o, b, F0), Fa(p, b, F0), Fa(p, t, F0), Fa(o, t, F0), tinta(c, 0.8)); push(Fa(o, t, F0), Fa(p, t, F0), Fa(p, t, F1), Fa(o, t, F1), tinta(c, 1.15));
    push(Fa(o, b, F0), Fa(o, b, F1), Fa(o, t, F1), Fa(o, t, F0), tinta(c, 0.7)); push(Fa(p, b, F0), Fa(p, b, F1), Fa(p, t, F1), Fa(p, t, F0), tinta(c, 0.7));
  }
}
