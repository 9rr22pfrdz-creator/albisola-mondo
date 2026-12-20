// Officine e gommisti col portone aperto (gt42): dove sta, dentro il palazzo, la stanza col ponte sollevatore.
// Solo conti sui dati di un riquadro, senza dipendenze: li usa il mondo (porta nella facciata, stanza, ingombri)
// e li usa tools/garages.mjs per l'elenco delle mappe (data/garages.json), così le icone stanno dove ci sono le porte.
export const GKIND = { car_repair: 'Officina', tyres: 'Gommista' };
export const WT = 0.25;   // spessore del muro di facciata (stipiti del portone)

function inPoly(x, z, r) {
  let ins = false; const n = r.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) { const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; }
  return ins;
}
function bbox(r) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a, b, c, d]; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// quota del terreno letta dal riquadro stesso (gli stessi triangoli di World.groundAt; oltre il bordo resta sul bordo)
export function tileHeight(d, gs) {
  const n = Math.round(Math.sqrt(d.h.length)), C = n - 1, h = d.h;
  return (x, z) => {
    const i = clamp((x - d.ox) / gs, 0, C - 1e-6), j = clamp((z - d.oz) / gs, 0, C - 1e-6);
    const i0 = Math.floor(i), j0 = Math.floor(j), fi = i - i0, fj = j - j0;
    const a = h[j0 * n + i0], b = h[j0 * n + i0 + 1], c = h[(j0 + 1) * n + i0], e = h[(j0 + 1) * n + i0 + 1];
    return (fi + fj <= 1 ? a + (b - a) * fi + (c - a) * fj : e + (c - e) * (1 - fi) + (b - e) * (1 - fj)) / 20;
  };
}

// Regola: un'officina (o un gommista) segnata su un lato di un palazzo ha l'ingresso se dietro quel lato ci sta tutta
// una stanza di almeno 4,2 × 7,6 m (di solito 6 × 8,6), senza altri corpi di fabbrica in mezzo, col pavimento
// quasi alla quota della strada e il portone (alto almeno 2,1 m) sotto la fascia delle insegne. Una per palazzo.
export function findGarages(d, gs) {
  const H = tileHeight(d, gs), out = [], B = d.b || [], bbs = B.map((b) => bbox(b.r));
  for (let bi = 0; bi < B.length; bi++) {
    const b = B[bi], n = b.r.length / 2;
    if (n < 3 || b.pz || b.lf || b.k === 'torre' || !b.ed) continue;
    for (let q = 0; q < n; q++) {
      const e = b.ed[q]; if (!e || !e[3] || e[5]) continue;
      const sh = e[3].find((s) => GKIND[String(s[3] || '')]); if (!sh) continue;
      const g = fitRoom(B, bbs, bi, q, H, GAR, sh[1]); if (g) { g.sh = sh; g.kind = String(sh[3]); g.name = String(sh[0] || '') || GKIND[g.kind]; out.push(g); break; }
    }
  }
  return out;
}
// misure delle stanze: larghezza massima, profondità da provare, porta, altezza massima della porta e del soffitto sul pavimento
const GAR = { RW: 6.2, RDs: [8.6, 7.6], DW: 3.3, minL: 4.9, top: 3.0, ceil: 4.2, minTop: 2.1 };
export const GUN = { RW: 5.4, RDs: [6.6, 6.0, 5.4], DW: 1.3, minL: 5.4, top: 2.45, ceil: 3.4, minTop: 2.12 };

// Armerie (gt44): non ci sono sulla mappa, le sceglie tools/armerie.mjs tra le vetrine senza negozio (data/armerie.json).
// gunSpots: per ogni lato di negozio senza attività mappata, una stanza di negozio (porta a vetri da 1,3 m) che ci sta
// tutta lontano dai negozi veri dello stesso lato; findGunShops rifà la stessa stanza per le armerie scelte.
export function gunSpots(d, gs) {
  const H = tileHeight(d, gs), out = [], B = d.b || [], bbs = B.map((b) => bbox(b.r)), garB = new Set(findGarages(d, gs).map((g) => g.bi));
  for (let bi = 0; bi < B.length; bi++) {
    const b = B[bi], r = b.r, n = r.length / 2;
    if (n < 3 || b.pz || b.lf || b.k === 'torre' || !b.ed || garB.has(bi)) continue;
    let best = null;
    for (let q = 0; q < n; q++) {
      const e = b.ed[q], gf = e ? e[0] | 0 : 0; if (!e || e[5] || (gf !== 1 && gf !== 4)) continue;
      const L = Math.hypot(r[((q + 1) % n) * 2] - r[q * 2], r[((q + 1) % n) * 2 + 1] - r[q * 2 + 1]); if (L < GUN.minL) continue;
      const shops = (e[3] || []).map((s) => (+s[1] || 0.5) * L).sort((x, y) => x - y);
      // il tratto libero più lungo del lato, lontano dai negozi veri
      let a0 = 0, bestS = null; for (const s of [...shops, L + 1e3]) { const lo = a0 === 0 ? 0 : a0 + 2.0, hi = Math.min(L, s - 2.0); if (hi - lo > (bestS ? bestS[1] - bestS[0] : 0)) bestS = [lo, hi]; a0 = s; }
      if (!bestS || bestS[1] - bestS[0] < 4.9) continue;
      const g = fitRoom(B, bbs, bi, q, H, GUN, ((bestS[0] + bestS[1]) / 2) / L, shops);
      if (g && (!best || g.RW * g.RD > best.RW * best.RD)) best = g;
    }
    if (best) { best.id = b.id; out.push(best); }
  }
  return out;
}
// list: [{ b: id del palazzo, q: lato, f: posto lungo il lato (frazione), n: nome }] per questo riquadro
export function findGunShops(d, gs, list) {
  if (!list || !list.length) return [];
  const H = tileHeight(d, gs), out = [], B = d.b || [], bbs = B.map((b) => bbox(b.r));
  for (const it of list) {
    const bi = B.findIndex((b) => b.id === it.b); if (bi < 0) continue;
    const e = B[bi].ed && B[bi].ed[it.q]; const r = B[bi].r, n = r.length / 2, q = it.q;
    const L = Math.hypot(r[((q + 1) % n) * 2] - r[q * 2], r[((q + 1) % n) * 2 + 1] - r[q * 2 + 1]);
    const g = fitRoom(B, bbs, bi, q, H, GUN, it.f, ((e && e[3]) || []).map((s) => (+s[1] || 0.5) * L));
    if (g) { g.kind = 'armeria'; g.name = it.n; g.sh = null; out.push(g); }
  }
  return out;
}

// la stanza o: dietro il lato q del palazzo bi, attorno al posto f (frazione del lato); avoid: posti dei negozi da lasciare liberi
function fitRoom(B, bbs, bi, q, H, o, f, avoid = []) {
  const b = B[bi], r = b.r, n = r.length / 2;
  let area = 0; for (let k = 0; k < n; k++) { const a = k * 2, c = ((k + 1) % n) * 2; area += r[a] * r[c + 1] - r[c] * r[a + 1]; }
  const sgn = area > 0 ? 1 : -1;
  const xa = r[q * 2], za = r[q * 2 + 1], xb = r[((q + 1) % n) * 2], zb = r[((q + 1) % n) * 2 + 1], L = Math.hypot(xb - xa, zb - za);
  if (L < o.minL) return null;
  const ux = (xb - xa) / L, uz = (zb - za) / L, ox = sgn > 0 ? uz : -uz, oz = sgn > 0 ? -ux : ux;   // lungo il lato; normale esterna
  const fh = b.fh, ge = Math.max(b.y0, (H(xa + ox * 0.6, za + oz * 0.6) + H(xb + ox * 0.6, zb + oz * 0.6)) / 2);
  const RW = Math.min(o.RW, L - 0.7), DW = Math.min(o.DW, RW - 1.0);
  const lo = RW / 2 + 0.35, hi = L - RW / 2 - 0.35, pref = clamp((+f || 0.5) * L, lo, hi);
  const P = (s, dd) => [xa + ux * s - ox * dd, za + uz * s - oz * dd];   // punto a s lungo il lato e dd verso l'interno
  const loc = (x, z) => { const ex = x - xa, ez = z - za; return [ex * ux + ez * uz, -(ex * ox + ez * oz)]; };
  const cands = [pref]; for (let k = 0.5; k < 10 && cands.length < 41; k += 0.5) for (const c of [pref - k, pref + k]) if (c >= lo && c <= hi) cands.push(c);
  for (const RD of o.RDs) for (const c of cands) {
    if (avoid.some((s) => Math.abs(s - c) < RW / 2 + 0.6)) continue;
    const s0 = c - RW / 2, s1 = c + RW / 2;
    // 1) la stanza con 20 cm di muro attorno tutta dentro la pianta (campioni ogni 60 cm o meno)
    const ns = Math.ceil((RW + 0.4) / 0.6), nd = Math.ceil((RD + 0.15) / 0.6); let ok = true, hIn = -1e9;
    for (let i = 0; i <= ns && ok; i++) for (let k = 0; k <= nd; k++) {
      const s = s0 - 0.2 + (RW + 0.4) * i / ns, dd = 0.05 + (RD + 0.15) * k / nd, [x, z] = P(s, dd);
      if (!inPoly(x, z, r)) { ok = false; break; }
      if (s > s0 && s < s1 && dd < RD) hIn = Math.max(hIn, H(x, z));
    }
    if (!ok) continue;
    // 2) nessuno spigolo della pianta dentro (rientranze più strette dei campioni)
    for (let v = 0; v < n && ok; v++) { if (v === q || v === (q + 1) % n) continue; const [s, dd] = loc(r[v * 2], r[v * 2 + 1]); if (s > s0 - 0.2 && s < s1 + 0.2 && dd > 0.02 && dd < RD + 0.2) ok = false; }
    if (!ok) continue;
    // 3) nessun altro corpo di fabbrica che entri nella stanza
    const cs = [P(s0, 0), P(s1, 0), P(s0, RD), P(s1, RD)], rb = [Math.min(...cs.map((p) => p[0])), Math.min(...cs.map((p) => p[1])), Math.max(...cs.map((p) => p[0])), Math.max(...cs.map((p) => p[1]))];
    for (let k = 0; k < B.length && ok; k++) {
      const bb = bbs[k]; if (k === bi || bb[2] < rb[0] || bb[0] > rb[2] || bb[3] < rb[1] || bb[1] > rb[3]) continue;
      const r2 = B[k].r;
      for (let v = 0; v < r2.length / 2 && ok; v++) { const [s, dd] = loc(r2[v * 2], r2[v * 2 + 1]); if (s > s0 && s < s1 && dd > 0.05 && dd < RD) ok = false; }
      for (let i = 0; i <= 4 && ok; i++) for (let j = 0; j <= 4; j++) { const [x, z] = P(s0 + RW * (0.05 + 0.9 * i / 4), RD * (0.05 + 0.9 * j / 4)); if (inPoly(x, z, r2)) { ok = false; break; } }
    }
    if (!ok) continue;
    // 4) pavimento in piano alla quota della strada davanti (una rampa corta se dentro il terreno sale un poco)
    const [qx, qz] = P(c, -0.8), hOut = H(qx, qz), fl = Math.max(hOut + 0.02, hIn + 0.04);
    if (fl - hOut > 0.4) continue;
    // 5) porta sotto la fascia delle insegne, soffitto sotto il primo piano
    const yTop = Math.min(ge + fh * 0.785, fl + o.top), yC = Math.min(ge + fh - 0.12, fl + o.ceil, b.y1 - 0.3);
    if (yTop - fl < o.minTop || yC < yTop + 0.25) continue;
    return { bi, q, xa, za, ux, uz, ox, oz, L, c, RW, RD, DW, s0: c - DW / 2, s1: c + DW / 2, fl, ge, yTop, yC,
      x: xa + ux * c, z: za + uz * c, a: Math.atan2(-ox, -oz) };
  }
  return null;
}

// punto (x, z) nella stanza g: [s di traverso dal centro, dd verso l'interno dalla facciata] o null se è fuori
export function garLocal(g, x, z) {
  const ex = x - g.xa, ez = z - g.za, s = ex * g.ux + ez * g.uz - g.c, dd = -(ex * g.ox + ez * g.oz);
  if (dd < -0.05 || dd > g.RD + 0.05 || Math.abs(s) > (dd < WT ? g.DW : g.RW) / 2 + 0.05) return null;
  return [s, dd];
}
