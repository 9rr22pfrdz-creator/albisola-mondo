// Anelli in volo (gt71): percorsi bassi fra i tetti, calcolati sulle collisioni vere. A mano c'è solo il disegno: per dove si passa, con quale mezzo, quanto
// ci si può scostare. Lo strumento cerca attorno a ogni punto il posto in cui si passa più bassi e curvando più largo, mette l'anello alla quota più bassa
// che lascia libera una sfera attorno alla linea, dal primo all'ultimo anello (più la rincorsa e l'uscita), poi fa volare il pilota di prova con ogni mezzo adatto:
// tutti devono passare in tutti gli anelli senza toccare niente. Le medaglie vengono dal suo tempo.
// Un percorso già pubblicato resta com'è finché è libero e volabile (i record salvati lo ricordano). RIFAI=1 lo ricalcola; SOLO=id un percorso solo.
import { Campo, prepara, vuota, linea, raggioMin, lunga, vola, plana, Tuta, caso, hyp, cl } from './aria.mjs';
export const CLASSI = {   // r anello; sf sfera libera lungo la linea; mezzi del pilota, con le velocità che prova (altri: si prova e si dice, ma il bimotore e il caccia girano largo); giro: raggio minimo della curva
  aereo: { r: 12, sf: 13, giro: 95, sale: 0.13, prove: { rondine: [36, 42, 48, 54], saetta_a: [42, 50, 58, 66], albatro: [36, 42] }, altri: { gabbiano_a: [50, 58], falco_a: [76, 90] }, par: ['saetta_a', 'rondine'] },
  elicottero: { r: 9, sf: 11.5, giro: 34, sale: 0.22, prove: { libellula: [30, 36, 44, 52, 60], calabrone: [28, 34, 44, 52] }, par: ['libellula'] },
  tuta: { r: 10, sf: 12, giro: 90, sale: 0.9, prove: { tuta: [0] }, par: ['tuta'] },   // solo giù, con le ali vere (js/tuta.js): le quote sono quelle del disegno, più alte dove serve
};
// p: [x, z, quanto può spostarsi, quota minima]; il primo e l'ultimo non sono anelli ma la rincorsa e l'uscita
export const DISEGNI = [];
const D = (id, n, cl, dove, p, x = {}) => DISEGNI.push({ id, n, cl, dove, p, ...x });
D('porto', 'Fra le torri del porto', 'aereo', 'Porto di Savona', [[-1620, 2790, 0], [-1850, 2880, 20], [-2020, 2975, 20], [-2190, 3095, 12], [-2330, 3250, 25], [-2372, 3415, 14], [-2320, 3560, 25], [-2170, 3655, 30], [-2020, 3580, 30], [-1935, 3440, 30], [-1870, 3290, 25], [-1800, 3130, 20], [-1730, 2960, 20], [-1700, 2790, 0]]);
D('letimbro', 'Contromano sul Letimbro', 'elicottero', 'Dalla foce ai viadotti dell\'autostrada', [[-2740, 4460, 0], [-2815, 4260, 25], [-2875, 4080, 30], [-2905, 3920, 30], [-2935, 3750, 30], [-2965, 3580, 30], [-2990, 3400, 30], [-3010, 3220, 30], [-3040, 3040, 30], [-3085, 2860, 30], [-3150, 2680, 30], [-3225, 2510, 30], [-3290, 2360, 15], [-3328.5, 2211, 3], [-3390, 2060, 25], [-3470, 1910, 30], [-3570, 1770, 0]], { sotto: 40 });
D('centro', 'Coppi e campanili', 'elicottero', 'Centro storico di Savona', [[-2040, 3800, 0], [-2170, 3700, 20], [-2300, 3610, 25], [-2390, 3530, 25], [-2490, 3460, 25], [-2560, 3360, 30], [-2530, 3240, 30], [-2430, 3170, 30], [-2320, 3150, 25], [-2220, 3090, 20], [-2190, 2980, 20], [-2270, 2890, 25], [-2390, 2860, 30], [-2500, 2920, 30], [-2580, 3020, 30], [-2690, 3080, 30], [-2800, 3130, 0]]);
D('lungomare', 'Panni stesi sul lungomare', 'aereo', 'Da Albissola Marina a Capo Torre', [[-1440, 1790, 0], [-1240, 1600, 30], [-1085, 1420, 30], [-920, 1265, 25], [-750, 1140, 25], [-566, 1186, 6], [-390, 1070, 25], [-215, 940, 20], [-20, 930, 30], [180, 850, 20], [390, 905, 30], [590, 850, 25], [790, 840, 25], [970, 690, 25], [1130, 540, 0]]);
D('sansobbia', 'Giù per il Sansobbia', 'aereo', 'Dalla valle di Ellera al mare', [[-2760, -1860, 0], [-2600, -1710, 20], [-2390, -1650, 25], [-2210, -1500, 25], [-2080, -1290, 30, 40], [-1910, -1090, 25], [-1690, -1020, 25], [-1470, -990, 25], [-1260, -930, 25], [-1080, -780, 25], [-930, -590, 25], [-820, -390, 25], [-740, -180, 25], [-670, 30, 25], [-600, 240, 25], [-535, 450, 20], [-475, 660, 20], [-400, 870, 20], [-330, 1080, 25], [-260, 1300, 0]]);
D('celle', 'Sotto il viadotto di Celle', 'elicottero', 'Piani di Celle e dintorni', [[3390, -560, 0], [3290, -680, 20], [3190, -790, 20], [3110, -910, 25], [3062, -1030, 12], [3053, -1149, 4], [3050, -1270, 25], [2990, -1390, 30], [2870, -1450, 35], [2740, -1410, 35], [2640, -1310, 35], [2570, -1190, 30], [2540, -1060, 30], [2530, -930, 30], [2540, -800, 30], [2590, -680, 30], [2670, -570, 25], [2790, -490, 20], [2920, -430, 0]], { sotto: 45 });
D('crinali', 'Il giro dei crinali', 'aereo', 'Colline fra Albisola e Celle', [[430, 900, 0], [500, 690, 30], [570, 470, 40], [600, 250, 40], [580, 30, 40], [600, -190, 40], [650, -410, 40], [740, -620, 40], [920, -760, 40], [1140, -770, 40], [1350, -730, 40], [1540, -620, 40], [1670, -440, 40], [1750, -240, 40], [1810, -30, 40], [1860, 180, 30], [1930, 400, 30], [2010, 620, 0]], { sale: 0.17 });
D('valle', 'A capofitto sulla valle', 'tuta', 'Dalla cresta alla piana di Luceto', [[-2760, -600, 0, 470], [-2560, -620, 30, 402], [-2390, -630, 30, 340], [-2230, -640, 30, 282], [-2080, -660, 40, 215], [-1930, -685, 40, 155], [-1770, -700, 40, 114], [-1610, -715, 40, 84], [-1460, -765, 0, 50]]);
D('torri', 'Giù fra i grattacieli', 'tuta', 'Dalle colline al porto di Savona', [[-1985, 2040, 0, 498], [-2045, 2230, 30, 428], [-2105, 2410, 30, 362], [-2150, 2590, 30, 298], [-2180, 2760, 30, 236], [-2205, 2920, 20, 178], [-2213, 3080, 12, 122], [-2120, 3240, 20, 78], [-1990, 3330, 0, 45]]);

export default async (M, prima) => {
  const W = await prepara(M), out = []; prima = Array.isArray(prima) ? prima : [];
  for (const d of DISEGNI) {
    const C = CLASSI[d.cl], v = prima.find((q) => q.id === d.id); if (process.env.SOLO && process.env.SOLO !== d.id) { if (v) out.push(v); continue; }
    vuota(M); const F = new Campo(M, d.p, 160, d.sotto || 1e4), N = d.p.length, R = caso(d.p[0][0] * 7 + d.p[0][1]), sf = d.sf || C.sf;
    const quote = (P) => {   // quota di ogni punto: la più bassa che lascia libera la sfera su tutta la linea, senza salite più ripide di così
      const Q = P.map((p, i) => [p[0], p[1], F.serve(p[0], p[1], sf, d.p[i][3] || 0)]);
      for (let g = 0; g < 60; g++) {
        let ok = true; for (let i = 0; i < N - 1; i++) { const l = hyp(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]) * (d.sale || C.sale); if (Q[i][2] < Q[i + 1][2] - l) { Q[i][2] = Q[i + 1][2] - l; ok = false; } if (Q[i + 1][2] < Q[i][2] - l) { Q[i + 1][2] = Q[i][2] - l; ok = false; } }
        const S = linea(Q, 16), su = new Float32Array(N); for (const s of S) { const m = F.serve(s[0], s[1], sf, s[2]) - s[2]; if (m > 0.05) { ok = false; const i = Math.min(N - 2, Math.floor(s[3])), t = s[3] - i; su[i] = Math.max(su[i], m * (t < 0.5 ? 1 : 0.35)); su[i + 1] = Math.max(su[i + 1], m * (t >= 0.5 ? 1 : 0.35)); } }
        for (let i = 0; i < N; i++) Q[i][2] += su[i]; if (ok) break;
      } return Q;
    };
    const costo = (P, Q) => { const S = linea(Q, 16); let y = 0; for (const s of S) y += s[2]; const r = raggioMin(S, 8)[0]; let dv = 0; P.forEach((p, i) => { dv += hyp(p[0] - d.p[i][0], p[1] - d.p[i][1]); }); return y / S.length + Math.max(0, (d.giro || C.giro) - r) * 0.8 + dv / N * 0.1; };
    let Q, A;
    if (v && !process.env.RIFAI) { A = v.a; Q = null; }
    else {
      let P = d.p.map((p) => [p[0], p[1]]); Q = quote(P); let c = costo(P, Q);
      for (let g = 0, passo = 1; g < 700; g++) { passo = 1 - g / 800; const i = Math.floor(R() * N), m = d.p[i][2]; if (!m) continue; const T = P.map((p) => p.slice()); T[i][0] = d.p[i][0] + cl(P[i][0] - d.p[i][0] + (R() - 0.5) * 2 * m * passo, -m, m); T[i][1] = d.p[i][1] + cl(P[i][1] - d.p[i][1] + (R() - 0.5) * 2 * m * passo, -m, m); const q = quote(T), k = costo(T, q); if (k < c) { P = T; Q = q; c = k; } }
      Q = Q.map((q) => q.map((w) => +w.toFixed(1)));
    }
    const S = Q ? linea(Q) : linea([v.i, ...v.a.map((a) => [a[0], a[2], a[1]]), v.f]); if (Q) A = Q.slice(1, -1).map((q, i) => { const s = S[(i + 1) * 24 - 2], t = S[(i + 1) * 24 + 2], l = hyp(t[0] - s[0], t[1] - s[1]); return [q[0], q[2], q[1], +Math.atan2(t[0] - s[0], t[1] - s[1]).toFixed(3), +Math.atan2(t[2] - s[2], l).toFixed(3)]; });
    const [rg, dove] = raggioMin(S, 12), r = d.r || C.r; let mm = [1e9]; for (const s of S) { const m = F.margine(s[0], s[2], s[1], 40); if (m < mm[0]) mm = [m, s[3]]; }
    // l'anello non entra in niente: il suo bordo, tutto attorno
    let bordo = 1e9; for (const a of A) for (let k = 0; k < 32; k++) { const t = k / 32 * 2 * Math.PI, u = Math.cos(t) * r, y = a[1] + Math.sin(t) * r * Math.cos(a[4]), x = a[0] + Math.cos(a[3]) * u, z = a[2] - Math.sin(a[3]) * u; bordo = Math.min(bordo, y - F.cima(x, z)); }
    let sop = 0; for (const s of S) sop += s[2] - F.cima(s[0], s[1]);
    console.log(`${d.id}: ${A.length} anelli, ${Math.round(lunga(S))} m, curva ${rg.toFixed(0)} m (${dove.toFixed(1)}), sfera libera ${mm[0].toFixed(1)} m (${(mm[1] ?? 0).toFixed(1)}), bordo degli anelli libero di ${bordo.toFixed(1)} m, quote ${A.map((a) => Math.round(a[1])).join(' ')}, in media ${(sop / S.length).toFixed(0)} m sopra quello che c'è sotto`);
    if (Q) console.log('   ' + JSON.stringify(Q)); const E = []; if (d.cl === 'tuta' && !Tuta.pronta) { console.log('   la tuta non è ancora pronta: resta quello che c\'era'); if (v) out.push(v); continue; } if (mm[0] < sf - 2.5) E.push('corridoio stretto'); if (bordo < 1) E.push('un anello tocca qualcosa');
    const T = {}; for (const [k, L] of Object.entries({ ...C.prove, ...C.altri })) { let b = null; const esce = []; for (const vm of L) { const f = k === 'tuta' ? plana(M, S, A) : vola(M, k, S, A, vm, 6), ok = f.preso === A.length && !f.urto && Math.max(...f.scarti) < r - 1.5; esce.push(`${vm}: ${f.preso}/${A.length} ${f.tempo.toFixed(1)} s, scarto ${Math.max(0, ...f.scarti).toFixed(0)}${f.urto ? ' ' + f.urto : ''}`); if (ok && (!b || f.tempo < b)) b = f.tempo; } T[k] = b; console.log(`   ${k} ${b ? b.toFixed(1) + ' s' : 'NON CE LA FA'}   ${esce.join(' | ')}`); if (!b && C.prove[k]) E.push(k + ' non ce la fa'); }
    const par = Math.min(...C.par.map((k) => T[k] || 1e9)); if (par > 1e8) E.push('nessun tempo di riferimento'); if (E.length) { console.error(`ERRORE anelli ${d.id}: ${E.join(', ')}`); if (!process.env.LASCIA) process.exitCode = 1; }
    out.push({ id: d.id, n: d.n, cl: d.cl, ...(d.cl === 'tuta' && { tuta: 1 }), dove: d.dove, r, x: A[0][0], z: A[0][2], len: Math.round(lunga(S)), m: [1.6, 1.25, 1.05].map((q) => +(par * q).toFixed(1)), a: A, i: Q ? Q[0] : v.i, f: Q ? Q[N - 1] : v.f });
  }
  return out;
};
